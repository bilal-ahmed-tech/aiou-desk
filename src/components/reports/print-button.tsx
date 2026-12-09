"use client";

import { Button } from "@/components/ui/button";

/** Opens the browser's print window, where "Save as PDF" is one of the choices. */
export function PrintButton() {
  return (
    <Button variant="outline" size="sm" onClick={() => window.print()}>
      Print or save as PDF
    </Button>
  );
}
