/**
 * PDF versions of the printed voucher, receipt and statement. Kept deliberately
 * simple: the same facts as the paper print, on one A4 page.
 *
 * Money is formatted here instead of with formatRupees because the PDF fonts
 * cannot draw the "−" sign that formatRupees uses for negative amounts.
 */
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { paymentMethodLabel } from "@/data/payment-methods";
import { formatDate } from "@/lib/format";
import {
  splitLabel,
  type Statement,
  type Voucher,
  type VoucherDetailGroup,
  type VoucherFeeLine,
  type VoucherPaymentLine,
} from "@/lib/voucher";

const nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function money(value: number): string {
  return `${value < 0 ? "-" : ""}Rs ${nf.format(Math.abs(value))}`;
}

const s = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "Helvetica", color: "#171717" },
  header: { alignItems: "center", borderBottomWidth: 2, borderBottomColor: "#171717", paddingBottom: 10 },
  org: { fontSize: 13, fontWeight: "bold" },
  title: { fontSize: 13, fontWeight: "bold", marginTop: 6 },
  subtitle: { fontSize: 9, color: "#404040", marginTop: 2 },
  badge: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#171717",
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 8,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  info: { marginTop: 12, gap: 3 },
  groups: { marginTop: 12, flexDirection: "row", gap: 10 },
  group: { flexGrow: 1, flexBasis: 0, borderWidth: 1, borderColor: "#a3a3a3", padding: 8, gap: 5 },
  groupTitle: { fontSize: 10, fontWeight: "bold" },
  groupLabel: { fontSize: 8, color: "#525252" },
  infoRow: { flexDirection: "row", gap: 12 },
  infoLabel: { width: 90, color: "#404040" },
  section: { marginTop: 14 },
  sectionTitle: { fontSize: 10, fontWeight: "bold", marginBottom: 4 },
  table: { borderTopWidth: 1, borderTopColor: "#a3a3a3" },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#d4d4d4",
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  headRow: { borderBottomWidth: 1, borderBottomColor: "#737373", color: "#404040", fontSize: 8 },
  colDesc: { flexGrow: 1, flexBasis: 0 },
  colRcpt: { width: 72 },
  colDate: { width: 64 },
  colMethod: { width: 62 },
  colToward: { width: 156 },
  colNum: { width: 80, textAlign: "right" },
  totals: { marginTop: 12, marginLeft: "auto", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  totalMain: { borderTopWidth: 2, borderTopColor: "#171717", marginTop: 3, paddingTop: 4, paddingHorizontal: 4, backgroundColor: "#f5f5f5", fontWeight: "bold", fontSize: 12 },
  office: { marginTop: 12, marginLeft: "auto", width: 220, borderTopWidth: 1, borderTopColor: "#a3a3a3", paddingTop: 4 },
  muted: { color: "#404040" },
  paidTo: { marginTop: 28, borderTopWidth: 1, borderTopColor: "#171717", paddingTop: 6 },
  footer: { position: "absolute", bottom: 24, left: 32, right: 32, fontSize: 8, color: "#525252", textAlign: "center" },
});

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={{ fontWeight: "bold" }}>{value}</Text>
    </View>
  );
}

function Details({ groups }: { groups: readonly (VoucherDetailGroup | null)[] }) {
  const shown = groups.filter((group): group is VoucherDetailGroup => group !== null);
  if (shown.length === 0) return null;
  return (
    <View style={s.groups}>
      {shown.map((group) => (
        <View key={group.title} style={s.group}>
          <Text style={s.groupTitle}>{group.title}</Text>
          {group.rows.map((row) => (
            <View key={row.label}>
              <Text style={s.groupLabel}>{row.label}</Text>
              <Text style={{ fontWeight: "bold" }}>{row.value}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function FeesTable({ fees }: { fees: VoucherFeeLine[] }) {
  return (
    <View style={s.table}>
      <View style={[s.row, s.headRow]}>
        <Text style={s.colDesc}>Fee</Text>
        <Text style={s.colNum}>Amount</Text>
        <Text style={s.colNum}>Paid</Text>
        <Text style={s.colNum}>Remaining</Text>
      </View>
      {fees.map((line) => (
        <View key={line.description} style={s.row}>
          <View style={s.colDesc}>
            <Text>{line.description}</Text>
            {line.dueDate !== null ? <Text style={s.muted}>Pay the rest by {formatDate(line.dueDate)}</Text> : null}
          </View>
          <Text style={s.colNum}>{money(line.fee - line.discount)}</Text>
          <Text style={s.colNum}>{money(line.paid)}</Text>
          <Text style={[s.colNum, { fontWeight: "bold" }]}>{money(line.remaining)}</Text>
        </View>
      ))}
    </View>
  );
}

function PaymentsTable({ payments }: { payments: VoucherPaymentLine[] }) {
  return (
    <View style={s.table}>
      <View style={[s.row, s.headRow]}>
        <Text style={s.colRcpt}>Receipt</Text>
        <Text style={s.colDate}>Date</Text>
        <Text style={s.colMethod}>Method</Text>
        <Text style={s.colToward}>Paid toward</Text>
        <Text style={s.colNum}>Amount</Text>
        <Text style={s.colNum}>Balance after</Text>
      </View>
      {payments.map((p) => (
        <View key={p.receiptNo} style={s.row}>
          <Text style={[s.colRcpt, { fontFamily: "Courier" }]}>{p.receiptNo}</Text>
          <Text style={s.colDate}>{formatDate(p.paidOn)}</Text>
          <Text style={s.colMethod}>
            {paymentMethodLabel(p.method)}
            {p.hasProof ? " (proof)" : ""}
          </Text>
          <View style={s.colToward}>
            {p.splits.map((part) => (
              <Text key={part.fee}>
                {splitLabel(part)}: {money(part.amount)}{part.leftForFee > 0 ? ` (${money(part.leftForFee)} left)` : ""}
              </Text>
            ))}
            {p.credit > 0 ? <Text style={s.muted}>Credit kept: {money(p.credit)}</Text> : null}
          </View>
          <Text style={s.colNum}>{money(p.amount)}</Text>
          <Text style={s.colNum}>{money(p.balanceAfter)}</Text>
        </View>
      ))}
    </View>
  );
}

function TotalsBox({ totals }: { totals: NonNullable<Voucher["totals"]> }) {
  return (
    <View style={s.totals}>
      <View style={s.totalRow}><Text>Total fee</Text><Text>{money(totals.due)}</Text></View>
      <View style={s.totalRow}><Text>Paid</Text><Text>{money(totals.paid)}</Text></View>
      <View style={[s.totalRow, s.totalMain]}>
        <Text>Remaining fee</Text>
        <Text>{money(totals.remaining)}</Text>
      </View>
      {totals.credit > 0 ? (
        <View style={s.totalRow}><Text style={s.muted}>Credit kept</Text><Text style={s.muted}>{money(totals.credit)}</Text></View>
      ) : null}
    </View>
  );
}

function OfficeBox({ office }: { office: NonNullable<Voucher["office"]> }) {
  return (
    <View style={s.office}>
      <View style={s.totalRow}><Text style={s.muted}>AIOU fee total</Text><Text style={s.muted}>{money(office.aiouTotal)}</Text></View>
      {office.commission !== null ? (
        <View style={s.totalRow}><Text style={s.muted}>Commission</Text><Text style={s.muted}>{money(office.commission)}</Text></View>
      ) : null}
    </View>
  );
}

function Shell({
  title,
  date,
  duplicate,
  issuedBy,
  children,
}: {
  title: string;
  date: string;
  duplicate: boolean;
  issuedBy: string;
  children: React.ReactNode;
}) {
  return (
    <Page size="A4" style={s.page}>
      <View style={s.header}>
        <Text style={s.org}>Allama Iqbal Open University</Text>
        <Text style={s.title}>{title}</Text>
        {duplicate ? <Text style={s.badge}>Duplicate copy</Text> : null}
        <Text style={s.subtitle}>{date}</Text>
      </View>
      {children}
      <Text style={s.footer}>Issued by {issuedBy}</Text>
    </Page>
  );
}

export interface IssuedBy {
  teacherName: string;
  teacherPhone: string;
}

export function issuedByText({ teacherName, teacherPhone }: IssuedBy): string {
  const name = teacherName.trim() || "the teacher";
  const phone = teacherPhone.trim();
  return phone ? `${name}, ${phone}` : name;
}

export function ReceiptPdfDoc({
  receiptNo,
  paidOn,
  method,
  amount,
  remaining,
  studentName,
  programme,
  paidTo,
  date,
  duplicate,
  issuedBy,
}: {
  receiptNo: string;
  paidOn: string;
  method: string;
  amount: number;
  remaining: number | null;
  studentName: string;
  programme: string;
  paidTo: string | null;
  date: string;
  duplicate: boolean;
  issuedBy: IssuedBy;
}) {
  return (
    <Document>
      <Shell title="Payment receipt" date={date} duplicate={duplicate} issuedBy={issuedByText(issuedBy)}>
        <View style={s.info}>
          <InfoRow label="Receipt no." value={receiptNo} />
          <InfoRow label="Student" value={studentName} />
          <InfoRow label="Programme" value={programme} />
          <InfoRow label="Paid on" value={formatDate(paidOn)} />
          <InfoRow label="Method" value={paymentMethodLabel(method)} />
        </View>
        <View style={[s.totals, { marginTop: 16 }]}>
          <View style={[s.totalRow, s.totalMain]}>
            <Text>Amount received</Text>
            <Text>{money(amount)}</Text>
          </View>
          {remaining !== null ? (
            <View style={s.totalRow}><Text>Remaining fee</Text><Text>{money(remaining)}</Text></View>
          ) : null}
        </View>
        {paidTo !== null ? <Text style={s.paidTo}>Paid to: {paidTo}</Text> : null}
      </Shell>
    </Document>
  );
}

export function StatementPdfDoc({
  statement,
  date,
  duplicate,
  issuedBy,
}: {
  statement: Statement;
  date: string;
  duplicate: boolean;
  issuedBy: IssuedBy;
}) {
  return (
    <Document>
      <Shell title={statement.office ? "Statement, office copy" : "Statement"} date={date} duplicate={duplicate} issuedBy={issuedByText(issuedBy)}>
        <Details groups={[statement.student, statement.programme]} />
        <View style={s.section}>
          <Text style={s.sectionTitle}>Fees</Text>
          <FeesTable fees={statement.fees} />
        </View>
        <View style={s.section}>
          <Text style={s.sectionTitle}>Payments received</Text>
          {statement.payments.length === 0 ? (
            <Text style={s.muted}>No payments yet.</Text>
          ) : (
            <PaymentsTable payments={statement.payments} />
          )}
        </View>
        <TotalsBox totals={statement.totals} />
        {statement.office !== null ? <OfficeBox office={statement.office} /> : null}
      </Shell>
    </Document>
  );
}

export function VoucherPdfDoc({
  voucher,
  date,
  duplicate,
  issuedBy,
}: {
  voucher: Voucher;
  date: string;
  duplicate: boolean;
  issuedBy: IssuedBy;
}) {
  return (
    <Document>
      <Shell
        title={voucher.office ? "Fee voucher, office copy" : "Fee voucher"}
        date={date}
        duplicate={duplicate}
        issuedBy={issuedByText(issuedBy)}
      >
        <Details groups={[voucher.student, voucher.programme]} />
        {voucher.fees !== null ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Fees</Text>
            {voucher.fees.length === 0 ? (
              <Text style={s.muted}>Nothing is pending.</Text>
            ) : (
              <FeesTable fees={voucher.fees} />
            )}
          </View>
        ) : null}
        {voucher.payments !== null ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Payments received</Text>
            {voucher.payments.length === 0 ? (
              <Text style={s.muted}>No payments yet.</Text>
            ) : (
              <PaymentsTable payments={voucher.payments} />
            )}
          </View>
        ) : null}
        {voucher.totals !== null ? <TotalsBox totals={voucher.totals} /> : null}
        {voucher.office !== null ? <OfficeBox office={voucher.office} /> : null}
        {voucher.paidTo !== null ? <Text style={s.paidTo}>Paid to: {voucher.paidTo}</Text> : null}
      </Shell>
    </Document>
  );
}
