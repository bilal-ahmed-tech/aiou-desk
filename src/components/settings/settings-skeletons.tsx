import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";

const CARD =
  "max-w-xl space-y-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]";

function Card({ title, hint, children }: { title: string; hint: string; children?: React.ReactNode }) {
  return (
    <section aria-hidden="true" className={CARD}>
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, input = "w-full" }: { label: string; input?: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <Block className={`h-9 ${input}`} />
      <Block className="h-3 w-56 max-w-full" />
    </div>
  );
}

/** The two cards and the save button of the main settings form, with their real words. */
export function GeneralSettingsSkeleton() {
  return (
    <div className="max-w-xl space-y-4">
      <Card title="Business info" hint="Used on vouchers, reports and reminders.">
        <Field label="Your name" />
        <Field label="Name for the Paid to line" />
        <Field label="Phone (optional)" />
        <Field label="Days without news from AIOU" input="w-28" />
      </Card>
      <Card title="Assistant permissions" hint="What assistants are allowed to see.">
        <div className="flex items-start gap-2">
          <Block className="mt-0.5 size-4" />
          <div className="space-y-1">
            <p className="text-sm">Assistants can see the AIOU fee and the commission</p>
            <p className="text-xs text-muted-foreground">Off by default. The database enforces this setting.</p>
          </div>
        </div>
      </Card>
      <div className="pt-2">
        <span className={buttonVariants()}>Save settings</span>
      </div>
    </div>
  );
}

export function DeadlineSettingsSkeleton() {
  return (
    <Card
      title="AIOU last dates"
      hint="Type the dates from the AIOU notice. The dashboard shows a reminder when a date is 30 days away or less."
    >
      <Block className="h-16 w-full" />
      <Block className="h-16 w-full" />
    </Card>
  );
}

export function SecuritySettingsSkeleton() {
  return (
    <>
      <Card
        title="Two-step sign-in"
        hint="After the password, the app asks for a six-digit code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or similar). A stolen password alone is then not enough."
      >
        <Block className="h-9 w-40" />
      </Card>
      <Card
        title="Recovery codes"
        hint="If you forget your password, one of these codes lets you choose a new one without email. Print them and keep them somewhere safe. Making a new set cancels the old one."
      >
        <Block className="h-5 w-48" />
        <Block className="h-9 w-40" />
      </Card>
    </>
  );
}
