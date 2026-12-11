"use client";

import { RouteError } from "@/components/route-error";

export default function TeamError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} />;
}
