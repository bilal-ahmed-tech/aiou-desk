import Link from "next/link";
import { StatusPanel } from "@/components/status-panel";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <StatusPanel
      code="404"
      title="Page not found"
      message="The page you are looking for does not exist or may have moved."
      action={
        <Link href="/dashboard" className={buttonVariants({})}>
          Back to the dashboard
        </Link>
      }
    />
  );
}
