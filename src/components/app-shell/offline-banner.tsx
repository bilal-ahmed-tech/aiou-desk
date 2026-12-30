"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";
import { WifiOff } from "lucide-react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/**
 * Tells the person when the connection drops, so a save that does not go through is not a mystery.
 * It floats over the page and only exists while offline, so it never moves anything.
 */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  const wasOffline = useRef(false);
  useEffect(() => {
    if (!online) wasOffline.current = true;
    else if (wasOffline.current) {
      wasOffline.current = false;
      toast.info("You are back online.");
    }
  }, [online]);
  if (online) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-md animate-in items-center gap-2 rounded-lg border border-warning-300 bg-card px-3 py-2.5 text-sm shadow-dropdown fade-in slide-in-from-top-2 duration-300 ease-spring print:hidden"
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0 text-warning-700" />
      <span>You are offline. Nothing will save until the connection is back.</span>
    </div>
  );
}
