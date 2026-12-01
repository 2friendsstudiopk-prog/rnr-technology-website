import { NextResponse } from "next/server";

import { runImageMatchingBatch, syncIcecatImages } from "@/lib/images/service";

export const dynamic = "force-dynamic";

/**
 * Scheduled retry hook. Configure an external scheduler to POST here with
 * `Authorization: Bearer $CRON_SECRET`. Each call processes one bounded batch;
 * a 10,000-product catalogue is deliberately spread over multiple invocations.
 */
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured." },
      { status: 503 },
    );
  }

  const provided = request.headers.get("authorization");
  if (provided !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorised." }, { status: 401 });
  }

  try {
    let provider: Awaited<ReturnType<typeof syncIcecatImages>> | null = null;
    let providerError = "";
    try {
      provider = await syncIcecatImages({ limit: 5, trigger: "scheduled-icecat" });
    } catch (error) {
      // The retry endpoint must keep processing uploaded feeds even when the
      // optional Icecat connector has not been registered or configured yet.
      providerError = error instanceof Error ? error.message : "Icecat sync was not available.";
    }

    const result = await runImageMatchingBatch({
      limit: 25,
      trigger: "scheduled-retry",
      forceRetry: false,
    });
    return NextResponse.json({ ok: true, provider, providerError, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Image retry failed." },
      { status: 500 },
    );
  }
}
