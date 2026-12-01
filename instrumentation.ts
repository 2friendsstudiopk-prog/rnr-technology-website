type RequestErrorContext = {
  routerKind: "Pages Router" | "App Router";
  routePath: string;
  routeType: "render" | "route" | "action" | "proxy";
  renderSource?: "react-server-components" | "react-server-components-payload" | "server-rendering";
  revalidateReason: "on-demand" | "stale" | undefined;
};

/**
 * Emits one structured line for uncaught request errors so Cloudflare logs can
 * be searched and alerted on. Request headers and form values are deliberately
 * excluded; only routing metadata and the error digest are retained.
 */
export function onRequestError(
  error: unknown,
  request: Readonly<{ path: string; method: string }>,
  context: Readonly<RequestErrorContext>,
): void {
  const candidate = error as { digest?: unknown; message?: unknown; stack?: unknown };
  console.error(
    JSON.stringify({
      event: "request_error",
      path: request.path,
      method: request.method,
      route: context.routePath,
      routeType: context.routeType,
      routerKind: context.routerKind,
      digest: typeof candidate?.digest === "string" ? candidate.digest : undefined,
      message:
        error instanceof Error
          ? error.message
          : typeof candidate?.message === "string"
            ? candidate.message
            : "Unknown request error",
      stack: typeof candidate?.stack === "string" ? candidate.stack : undefined,
    }),
  );
}
