-- AIOU Desk migration 0038: faster lists.
--
-- Three views asked "may this person see commission?" once for every row they looked at, and that question is a
-- small lookup of its own. With 800 admissions the AIOU fees list spent about 200 ms and the admissions list about
-- 220 ms on nothing else (1,500 admissions: about 700 ms and 400 ms). Written as (select ...), the database asks once
-- per query and reuses the answer. The views return exactly the same columns and rows as before.

begin;

create or replace view public.admission_money with (security_invoker = true) as
 SELECT b.admission_id,
    b.total_fees,
    b.total_discount,
    b.total_due,
        CASE
            WHEN (select private.can_see_commission()) THEN c.aiou_total
            ELSE NULL::integer
        END AS aiou_total,
        CASE
            WHEN NOT (select private.can_see_commission()) THEN NULL::integer
            WHEN a.status = 'cancelled'::public.admission_status THEN
            CASE
                WHEN held.net > 0 THEN kept.commission
                ELSE 0
            END
            WHEN c.fees_missing = 0 THEN b.total_due - c.aiou_total
            ELSE NULL::integer
        END AS commission,
        CASE
            WHEN (select private.can_see_commission()) THEN c.fees_missing
            ELSE NULL::integer
        END AS aiou_fee_missing,
        CASE
            WHEN (select private.can_see_commission()) THEN c.fees_unconfirmed
            ELSE NULL::integer
        END AS aiou_fee_unconfirmed
   FROM public.admission_balances b
     JOIN public.admissions a ON a.id = b.admission_id
     LEFT JOIN ( SELECT fi.admission_id,
            COALESCE(sum(sc.aiou_fee), 0::bigint)::integer AS aiou_total,
            count(*) FILTER (WHERE sc.aiou_fee IS NULL)::integer AS fees_missing,
            count(*) FILTER (WHERE sc.aiou_fee IS NOT NULL AND NOT sc.aiou_fee_confirmed)::integer AS fees_unconfirmed
           FROM public.fee_items fi
             LEFT JOIN public.semester_costs sc ON sc.fee_item_id = fi.id
          GROUP BY fi.admission_id) c ON c.admission_id = b.admission_id
     LEFT JOIN LATERAL ( SELECT COALESCE(( SELECT sum(p.amount) AS sum
                   FROM public.payments p
                  WHERE p.admission_id = b.admission_id AND p.status = 'posted'::public.payment_status AND NOT p.paid_direct_to_aiou), 0::bigint) - COALESCE(( SELECT sum(r.amount) AS sum
                   FROM public.refunds r
                  WHERE r.admission_id = b.admission_id AND r.status = 'posted'::public.payment_status), 0::bigint) AS net) held ON true
     LEFT JOIN LATERAL ( SELECT
                CASE
                    WHEN count(*) FILTER (WHERE sc.aiou_fee IS NULL) = 0 THEN COALESCE(sum(fb.amount_due - sc.aiou_fee), 0::bigint)::integer
                    ELSE NULL::integer
                END AS commission
           FROM public.fee_item_balances fb
             LEFT JOIN public.semester_costs sc ON sc.fee_item_id = fb.fee_item_id
          WHERE fb.admission_id = b.admission_id AND fb.remaining = 0 AND fb.amount_due > 0) kept ON true;

create or replace view public.attention_aiou_fees with (security_invoker = true) as
 SELECT m.admission_id,
    a.student_id,
    s.full_name AS student_name,
    a.programme_name,
    m.aiou_fee_missing,
    m.aiou_fee_unconfirmed
   FROM public.admission_money m
     JOIN public.admissions a ON a.id = m.admission_id
     JOIN public.students s ON s.id = a.student_id
  WHERE (select private.can_see_commission()) AND a.status <> 'cancelled'::public.admission_status AND (m.aiou_fee_missing > 0 OR m.aiou_fee_unconfirmed > 0);

create or replace view public.admission_commission_by_month with (security_invoker = true) as
 SELECT a.id AS admission_id,
    date_trunc('month'::text, d.counted_on::timestamp with time zone)::date AS month,
    min(d.counted_on) AS counted_on,
    sum(b.amount_due)::integer AS student_total,
    COALESCE(sum(sc.aiou_fee), 0::bigint)::integer AS aiou_total,
    count(*) FILTER (WHERE sc.aiou_fee IS NULL)::integer AS fees_missing,
        CASE
            WHEN count(*) FILTER (WHERE sc.aiou_fee IS NULL) = 0 THEN (sum(b.amount_due) - sum(sc.aiou_fee))::integer
            ELSE NULL::integer
        END AS commission
   FROM public.admissions a
     JOIN public.fee_item_balances b ON b.admission_id = a.id
     LEFT JOIN public.semester_costs sc ON sc.fee_item_id = b.fee_item_id
     LEFT JOIN LATERAL ( SELECT COALESCE(( SELECT sum(p.amount) AS sum
                   FROM public.payments p
                  WHERE p.admission_id = a.id AND p.status = 'posted'::public.payment_status AND NOT p.paid_direct_to_aiou), 0::bigint) - COALESCE(( SELECT sum(r.amount) AS sum
                   FROM public.refunds r
                  WHERE r.admission_id = a.id AND r.status = 'posted'::public.payment_status), 0::bigint) AS net) held ON true
     CROSS JOIN LATERAL ( SELECT GREATEST(a.confirmed_on, (b.created_at AT TIME ZONE 'Asia/Karachi'::text)::date) AS counted_on) d
  WHERE (select private.can_see_commission()) AND a.confirmed_on IS NOT NULL AND (a.status = 'confirmed'::public.admission_status OR a.status = 'cancelled'::public.admission_status AND b.remaining = 0 AND b.amount_due > 0 AND held.net > 0)
  GROUP BY a.id, (date_trunc('month'::text, d.counted_on::timestamp with time zone));

insert into public.app_migrations (version) values ('0038_faster_lists');

commit;
