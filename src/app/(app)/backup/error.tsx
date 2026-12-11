"use client";

import { RouteError } from "@/components/route-error";

export default function BackupError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} />;
}
