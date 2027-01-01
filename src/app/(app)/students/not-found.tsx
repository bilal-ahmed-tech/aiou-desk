import Link from "next/link";
import { StatusPanel } from "@/components/status-panel";
import { buttonVariants } from "@/components/ui/button";

export default function StudentNotFound() {
  return (
    <StatusPanel
      code="404"
      title="Student not found"
      message="This student does not exist, or the link is wrong."
      action={
        <Link href="/students" className={buttonVariants({})}>
          Back to students
        </Link>
      }
    />
  );
}
