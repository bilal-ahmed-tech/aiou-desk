import { recordError } from "@/lib/error-log";

/**
 * One line in the server log for every error a page or action throws, so a problem can be found
 * without asking the person what they clicked. It records where it happened and the error's
 * message only. It never records the request's headers, body, cookies or form values, because
 * those can hold names, CNICs and passwords.
 */
export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
): Promise<void> {
  const err = error instanceof Error ? error : new Error(String(error));
  const digest = (error as { digest?: unknown } | null)?.digest;
  console.error(
    JSON.stringify({
      level: "error",
      at: new Date().toISOString(),
      method: request.method,
      // The route pattern, not the real address, so ids and search words are not logged.
      route: context.routePath,
      kind: context.routeType,
      name: err.name,
      message: err.message.slice(0, 300),
      digest: typeof digest === "string" ? digest : undefined,
    }),
  );
  await recordError({
    route: context.routePath,
    kind: context.routeType,
    message: `${err.name}: ${err.message}`,
    digest: typeof digest === "string" ? digest : undefined,
  });
}
