"use client";

import { RouteError } from "@/components/route-error";

export default function StudentsError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} />;
}
