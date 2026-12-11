import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function StudentNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <div className="space-y-1">
        <h1 className="text-lg font-semibold tracking-tight">Student not found</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          This student does not exist, or the link is wrong.
        </p>
      </div>
      <Link href="/students" className={buttonVariants({})}>
        Back to students
      </Link>
    </div>
  );
}
