import type { Metadata } from "next";
import Link from "next/link";

import {
  approveImageCandidateAction,
  bulkApproveExactAction,
  createImageSourceAction,
  discoverImagesAction,
  registerIcecatSourceAction,
  rejectImageCandidateAction,
  retryImageMatchingAction,
  scanAllProductsAction,
  syncIcecatImagesAction,
  toggleImageSourceAction,
} from "@/lib/actions/images";
import { getImageDashboard } from "@/lib/images/service";
import { getIcecatConfigStatus, ICECAT_SOURCE_NAME } from "@/lib/images/icecat";
import { listImageReportRows } from "@/lib/images/report";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Product images" };
export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  manufacturer_feed: "Manufacturer feed",
  licensed_provider: "Licensed provider",
  approved_database: "Approved database",
};

function param(params: Record<string, string | string[] | undefined>, key: string): string {
  const value = params[key];
  return typeof value === "string" ? value : "";
}

export default async function AdminImagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [data, statusRows, icecat] = await Promise.all([
    getImageDashboard(24),
    listImageReportRows(),
    getIcecatConfigStatus(),
  ]);
  const icecatSource = data.sources.find((source) => source.name === ICECAT_SOURCE_NAME);
  const exactReady = statusRows.filter((row) => Boolean(row.mpn || row.gtin)).length;
  const error = param(params, "error");
  const imported = param(params, "imported") === "1";
  const retried = param(params, "retried") === "1";
  const icecatState = param(params, "icecat");
  const scanned = param(params, "scanned") === "1";
  const discovered = param(params, "discovered") === "1";
  const bulkDone = param(params, "bulk") === "1";

  const stats = [
    { label: "Total products", value: data.stats.totalProducts, note: "Catalogue records in scope", tone: "text-navy-900" },
    { label: "Published", value: data.stats.published, note: "Visible on storefront", tone: "text-emerald-700" },
    { label: "Verified", value: data.stats.verified, note: "Exact match with approved rights", tone: "text-emerald-700" },
    { label: "Review", value: data.stats.review, note: "Requires administrator approval", tone: "text-amber-700" },
    { label: "Missing", value: data.stats.missing, note: "Using category artwork", tone: "text-mist-600" },
    { label: "Rejected", value: data.stats.rejected, note: "Incorrect or invalid candidates", tone: "text-rose-700" },
    { label: "Failed imports", value: data.stats.failed, note: `${data.stats.pending} candidate${data.stats.pending === 1 ? "" : "s"} queued`, tone: "text-rose-700" },
    { label: "Match success", value: `${data.stats.successRate}%`, note: "Verified ÷ total products", tone: "text-electric-700" },
  ];

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Product images</h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
            Exact-identifier matching against authorised image feeds. Images are validated, rehosted
            and resized before publishing; uncertain matches wait for review.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={scanAllProductsAction}>
            <button type="submit" className="btn btn-outline btn-sm">
              Scan all products
            </button>
          </form>
          <form action={discoverImagesAction}>
            <input type="hidden" name="limit" value="10" />
            <button type="submit" className="btn btn-dark btn-sm">
              Discover images
            </button>
          </form>
          <form action={retryImageMatchingAction}>
            <button type="submit" className="btn btn-outline btn-sm">
              Retry failed
            </button>
          </form>
          <a href="/admin/images/report?status=missing" className="btn btn-outline btn-sm">
            Missing report
          </a>
          <a href="/admin/images/report" className="btn btn-outline btn-sm">
            Full report
          </a>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {error}
        </div>
      ) : null}

      {imported ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Feed accepted: {param(params, "queued")} candidates queued, {param(params, "skipped")} skipped.
          Batch processed {param(params, "processed")} products: {param(params, "verified")} verified,{" "}
          {param(params, "review")} review, {param(params, "missing")} missing.{" "}
          {Number(param(params, "warnings")) > 0
            ? `${param(params, "warnings")} warning${param(params, "warnings") === "1" ? "" : "s"} recorded.`
            : "No warnings."}
        </div>
      ) : null}

      {retried ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Batch complete: {param(params, "processed")} products processed, {param(params, "verified")} verified,{" "}
          {param(params, "review")} awaiting review, {param(params, "missing")} still missing.
        </div>
      ) : null}

      {scanned ? (
        <div className="rounded-xl border border-electric-200 bg-electric-50 px-4 py-3 text-[13px] leading-relaxed text-navy-900" role="status">
          Scan complete: {param(params, "total")} products checked, {param(params, "identifiers")} have an exact
          identifier, {param(params, "candidates")} have candidates, {param(params, "exact")} exact candidates,{" "}
          {param(params, "published")} published, {param(params, "review")} review, {param(params, "missing")} missing,{" "}
          {param(params, "rejected")} rejected. {param(params, "dryRun") === "1" ? "Dry run — nothing changed." : "Statuses recalculated."}
        </div>
      ) : null}

      {discovered ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] leading-relaxed text-emerald-800" role="status">
          Discovery processed {param(params, "processed")} products: {param(params, "found")} datasheets found,{" "}
          {param(params, "queued")} images queued, {param(params, "verified")} verified and published,{" "}
          {param(params, "review")} review, {param(params, "missing")} still missing.{" "}
          {Number(param(params, "warnings")) > 0
            ? `${param(params, "warnings")} warning${param(params, "warnings") === "1" ? "" : "s"} recorded.`
            : "No warnings."}
        </div>
      ) : null}

      {bulkDone ? (
        <div className="rounded-xl border border-mist-200 bg-mist-50 px-4 py-3 text-[13px] font-medium text-mist-700" role="status">
          Bulk approval: {param(params, "approved")} exact matches published, {param(params, "skipped")} skipped.
        </div>
      ) : null}

      {params.source === "saved" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Authorised image source registered.
        </div>
      ) : null}
      {params.source === "paused" ? (
        <div className="rounded-xl border border-mist-200 bg-mist-50 px-4 py-3 text-[13px] font-medium text-mist-700" role="status">
          Image source paused. Its candidates will not be fetched.
        </div>
      ) : null}
      {params.source === "activated" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Image source activated.
        </div>
      ) : null}
      {params.approved === "1" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Image approved and published.
        </div>
      ) : null}
      {params.rejected === "1" ? (
        <div className="rounded-xl border border-mist-200 bg-mist-50 px-4 py-3 text-[13px] font-medium text-mist-700" role="status">
          Image rejected. The product stays on its existing artwork.
        </div>
      ) : null}

      {icecatState === "registered" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Icecat Open Catalog registered as an authorised source. Set its credentials before syncing.
        </div>
      ) : null}

      {icecatState === "synced" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] leading-relaxed text-emerald-800" role="status">
          Icecat sync processed {param(params, "processed")} products: {param(params, "found")} datasheets found,{" "}
          {param(params, "queued")} images queued, {param(params, "verified")} verified and published,{" "}
          {param(params, "review")} awaiting review, {param(params, "missing")} still missing.{" "}
          {Number(param(params, "warnings")) > 0
            ? `${param(params, "warnings")} warning${param(params, "warnings") === "1" ? "" : "s"} recorded.`
            : "No warnings."}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">{stat.label}</p>
            <p className={`mt-2 font-display text-2xl font-bold tracking-tight ${stat.tone}`}>{stat.value}</p>
            <p className="mt-1 text-[11.5px] text-mist-500">{stat.note}</p>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <p className="font-semibold text-navy-900">Automatic publishing threshold</p>
          <p className="text-mist-500">{data.stats.verified} of {data.stats.totalProducts} products verified</p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-mist-100" aria-hidden="true">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, data.stats.successRate)}%` }} />
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-mist-500">
          Verified requires an active, attested source plus an exact brand + MPN or GTIN/UPC/EAN match.
          Brand + exact model is queued for review. Product-name similarity is never used.
        </p>
      </div>

      {data.sources.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-[12.5px] leading-relaxed text-amber-900">
          <p className="font-semibold">No authorised image source is registered.</p>
          <p className="mt-1">
            The matcher will not search the web, use supplier URLs directly or invent images. Register a
            manufacturer feed, licensed provider or approved database below, then upload its image feed.
            Every product currently uses RNR Technology&apos;s professional category artwork.
          </p>
        </div>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="card p-5">
          <h3 className="font-display text-lg font-bold tracking-tight">Register an authorised source</h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
            The attestation and licence are stored with every image candidate. Only hosts listed here
            can be fetched; Ingram Micro hosts are blocked.
          </p>
          <form action={createImageSourceAction} className="mt-4 grid gap-3">
            <div>
              <label htmlFor="source-name" className="label">Source name</label>
              <input id="source-name" name="name" className="field" required maxLength={120} placeholder="e.g. Manufacturer image API" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="source-kind" className="label">Source type</label>
                <select id="source-kind" name="kind" className="field" defaultValue="manufacturer_feed">
                  {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="source-license" className="label">Licence / agreement</label>
                <input id="source-license" name="licenseName" className="field" required maxLength={180} placeholder="Agreement name" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="source-license-url" className="label">Licence URL (optional)</label>
                <input id="source-license-url" name="licenseUrl" type="url" className="field" placeholder="https://" />
              </div>
              <div>
                <label htmlFor="source-attribution" className="label">Attribution (optional)</label>
                <input id="source-attribution" name="attribution" className="field" maxLength={300} placeholder="© Manufacturer" />
              </div>
            </div>
            <div>
              <label htmlFor="source-hosts" className="label">Approved image hosts</label>
              <input id="source-hosts" name="allowedHosts" className="field font-mono" required placeholder="images.manufacturer.com, cdn.provider.com" />
              <p className="mt-1 text-[11px] text-mist-400">Comma-separated. Subdomains are allowed; all redirects are re-checked.</p>
            </div>
            <label className="flex items-start gap-2.5 rounded-lg border border-mist-200 bg-mist-50 p-3 text-[12px] leading-relaxed text-mist-600">
              <input type="checkbox" name="rightsAttested" className="mt-0.5 h-4 w-4 shrink-0 accent-electric-500" required />
              <span>
                I confirm this source is authorised and its licence permits public white-label use of
                product images, including resized derivatives.
              </span>
            </label>
            <button type="submit" className="btn btn-primary btn-sm justify-self-start">
              Register source
            </button>
          </form>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-mist-200 px-5 py-4">
            <h3 className="font-display text-lg font-bold tracking-tight">Authorised sources</h3>
            <p className="mt-1 text-[12px] text-mist-500">Inactive, unattested or unlicensed sources are never fetched.</p>
          </div>
          {data.sources.length === 0 ? (
            <p className="px-5 py-10 text-center text-[12.5px] text-mist-500">
              No sources registered yet.
            </p>
          ) : (
            <ul className="divide-y divide-mist-100">
              {data.sources.map((source) => (
                <li key={source.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-semibold">{source.name}</p>
                      <p className="mt-0.5 text-[11.5px] text-mist-500">
                        {SOURCE_LABELS[source.kind] ?? source.kind} · {source.candidateCount} candidates ·{" "}
                        {source.verifiedCount} verified
                      </p>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] ${
                      source.active && source.rightsAttested
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                    }`}>
                      {source.active && source.rightsAttested ? "Active" : "Blocked"}
                    </span>
                  </div>
                  <p className="mt-2 text-[11.5px] leading-relaxed text-mist-500">
                    Licence: {source.licenseName || "Not recorded"} · Hosts:{" "}
                    <span className="font-mono text-[10.5px]">{source.allowedHosts || "None"}</span>
                  </p>
                  {source.licenseUrl ? (
                    <a href={source.licenseUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[11px] font-semibold text-electric-600 hover:underline">
                      Licence record
                    </a>
                  ) : null}
                  <form action={toggleImageSourceAction} className="mt-2">
                    <input type="hidden" name="sourceId" value={source.id} />
                    <input type="hidden" name="active" value={source.active ? "0" : "1"} />
                    <button type="submit" className="text-[10.5px] font-semibold text-mist-500 hover:text-electric-600">
                      {source.active ? "Pause source" : "Activate source"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-mist-200 bg-mist-50/60 p-5">
            <h4 className="text-[12.5px] font-semibold">Upload an authorised image feed</h4>
            <p className="mt-1 text-[11.5px] leading-relaxed text-mist-500">
              JSON or CSV, up to 5 files and 24 MB total. Required: image_url and one of brand + MPN,
              GTIN/UPC/EAN, or brand + exact model. Each upload queues the whole feed and processes a
              bounded batch; the retry button or scheduler continues the remainder.
            </p>
            <form action="/admin/images/feed" method="post" encType="multipart/form-data" className="mt-3 grid gap-2">
              <select name="sourceId" className="field" required defaultValue="" disabled={data.sources.length === 0}>
                <option value="" disabled>Select an authorised source</option>
                {data.sources.filter((source) => source.active && source.rightsAttested).map((source) => (
                  <option key={source.id} value={source.id}>{source.name}</option>
                ))}
              </select>
              <input
                type="file"
                name="feed"
                multiple
                accept=".csv,.json,text/csv,application/json"
                className="field file:mr-3 file:rounded file:border-0 file:bg-mist-100 file:px-2 file:py-1 file:text-[11px] file:font-semibold"
                required
                disabled={data.sources.length === 0}
              />
              <button type="submit" className="btn btn-dark btn-sm justify-self-start" disabled={data.sources.length === 0}>
                Import and match
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold tracking-tight">Icecat Open Catalog</h3>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
              Exact GTIN, UPC or brand + MPN lookups against a licensed product-data provider.
              Returned images still pass the same identifier, rights, duplicate and quality checks before publishing.
            </p>
          </div>
          <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${
            icecat.configured && icecatSource
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-amber-200 bg-amber-50 text-amber-700"
          }`}>
            {icecat.configured && icecatSource ? "Ready" : "Setup required"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 text-[12px] sm:grid-cols-3">
          <div className="rounded-lg border border-mist-200 bg-mist-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-mist-400">Exact identifiers</p>
            <p className="mt-1 font-semibold text-navy-900">
              {exactReady} of {statusRows.length} products
            </p>
            <p className="mt-1 text-[11px] text-mist-500">
              {exactReady === 0
                ? "No MPN or GTIN/UPC is stored yet; provider lookups will be skipped."
                : "Products with an exact MPN or GTIN/UPC can be looked up."}
            </p>
          </div>
          <div className="rounded-lg border border-mist-200 bg-mist-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-mist-400">Credentials</p>
            <p className="mt-1 font-semibold text-navy-900">
              {icecat.configured ? "Configured" : "Not configured"}
            </p>
            {!icecat.configured ? (
              <p className="mt-1 font-mono text-[10.5px] leading-relaxed text-amber-700">
                {icecat.missing.join(" · ")}
              </p>
            ) : null}
          </div>
          <div className="rounded-lg border border-mist-200 bg-mist-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-mist-400">Authorised source</p>
            <p className="mt-1 font-semibold text-navy-900">
              {icecatSource ? "Registered and attested" : "Not registered"}
            </p>
            <p className="mt-1 text-[11px] text-mist-500">
              Only <span className="font-mono">images.icecat.biz</span> is fetched. Tokens stay in Worker secrets.
            </p>
          </div>
        </div>

        {!icecatSource ? (
          <form action={registerIcecatSourceAction} className="mt-4 grid gap-3">
            <label className="flex items-start gap-2.5 rounded-lg border border-mist-200 bg-mist-50 p-3 text-[12px] leading-relaxed text-mist-600">
              <input type="checkbox" name="rightsAttested" className="mt-0.5 h-4 w-4 shrink-0 accent-electric-500" required />
              <span>
                I confirm RNR Technology has an Icecat channel-partner subscription and the manufacturer
                permissions needed to publish these images, including resized derivatives, and will display
                the required Icecat attribution and disclaimer.
              </span>
            </label>
            <button type="submit" className="btn btn-primary btn-sm justify-self-start">
              Register Icecat source
            </button>
          </form>
        ) : icecat.configured ? (
          <form action={syncIcecatImagesAction} className="mt-4 flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="icecat-limit" className="label">Products this run</label>
              <select id="icecat-limit" name="limit" className="field h-9 w-28 text-[12px]" defaultValue="10">
                <option value="10">10</option>
                <option value="25">25</option>
              </select>
            </div>
            <button type="submit" className="btn btn-dark btn-sm">
              Fetch and publish missing images
            </button>
          </form>
        ) : (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] leading-relaxed text-amber-900">
            Add the missing credentials as project secrets, redeploy, then run the sync. Without a content token
            Icecat images cannot be downloaded.
          </p>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-mist-500">
          Open Icecat requires the “Specs Icecat” attribution and AS IS disclaimer. Some manufacturers limit or
          revoke image reuse; the source attestation and per-image licence record are retained with every candidate.
        </p>
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mist-200 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold tracking-tight">Review queue</h3>
            <p className="mt-1 text-[12px] text-mist-500">
              Validated images with model-only evidence. Nothing here appears on the storefront until approved.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700">
              {data.stats.review} awaiting
            </span>
            <form action={bulkApproveExactAction}>
              <button type="submit" className="btn btn-outline btn-sm">
                Bulk approve exact
              </button>
            </form>
          </div>
        </div>

        {data.reviewItems.length === 0 ? (
          <p className="px-5 py-10 text-center text-[12.5px] text-mist-500">
            No images are waiting for review.
          </p>
        ) : (
          <ul className="divide-y divide-mist-100">
            {data.reviewItems.map((item) => (
              <li key={item.id} className="grid gap-4 px-5 py-4 sm:grid-cols-[7.5rem_1fr_auto] sm:items-center">
                <div className="h-28 w-32 overflow-hidden rounded-lg border border-mist-200 bg-mist-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.previewUrl} alt="" className="h-full w-full object-contain p-2" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-amber-700">Review</p>
                  <p className="mt-1 text-[13.5px] font-semibold">{item.productName}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-mist-500">
                    {item.brandName} · {item.mpn || "no MPN"} · {item.productSku}
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-mist-600">
                    Matched by <span className="font-semibold">{item.matchedBy.replaceAll("_", " + ")}</span>:{" "}
                    <span className="font-mono">{item.matchValue}</span>. {item.note}
                  </p>
                  <p className="mt-1 text-[10.5px] text-mist-400">
                    {item.sourceName} · {item.licenseName || "licence missing"}
                    {item.width > 0 ? ` · ${item.width}×${item.height}` : ""}
                  </p>
                </div>
                <div className="flex gap-2 sm:flex-col">
                  <form action={approveImageCandidateAction}>
                    <input type="hidden" name="candidateId" value={item.id} />
                    <button type="submit" className="btn btn-primary btn-sm w-full">Approve</button>
                  </form>
                  <form action={rejectImageCandidateAction}>
                    <input type="hidden" name="candidateId" value={item.id} />
                    <button type="submit" className="btn btn-outline btn-sm w-full">Reject</button>
                  </form>
                  <Link href={`/admin/products/${item.productId}`} className="text-center text-[10.5px] font-semibold text-mist-500 hover:text-electric-600">
                    Edit product
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mist-200 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold tracking-tight">Every product&apos;s image status</h3>
            <p className="mt-1 text-[12px] text-mist-500">
              One row per catalogue product. Published photographs, review items and category placeholders are all shown.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-mist-400">{statusRows.length} products</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-[12px]">
            <thead className="bg-mist-50 text-[10px] uppercase tracking-[0.08em] text-mist-400">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Preview</th>
                <th className="px-4 py-2.5 font-semibold">Product</th>
                <th className="px-4 py-2.5 font-semibold">Identifiers</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Evidence</th>
                <th className="px-4 py-2.5 font-semibold">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-100">
              {statusRows.map((item) => (
                <tr key={item.productId}>
                  <td className="px-4 py-3">
                    <div className="h-12 w-14 overflow-hidden rounded-md border border-mist-200 bg-mist-50">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.thumbnailUrl || item.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-[9px] font-semibold uppercase tracking-[0.08em] text-mist-400">
                          Art
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/products/${item.productId}`} className="font-semibold hover:text-electric-600">
                      {item.productName}
                    </Link>
                    <p className="mt-0.5 font-mono text-[10.5px] text-mist-400">
                      {item.brandName} · {item.sku}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-[10.5px] text-mist-500">
                    <p>MPN: {item.mpn || "—"}</p>
                    <p>GTIN: {item.gtin || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] ${
                      item.status === "verified"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : item.status === "review"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-mist-200 bg-mist-50 text-mist-600"
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-[11px] leading-relaxed text-mist-600">
                    <span className={`mb-1 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${
                      item.status === "verified"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : item.matchedBy === "brand_model"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-mist-200 bg-mist-50 text-mist-500"
                    }`}>
                      {item.status === "verified" ? "Exact" : item.matchedBy === "brand_model" ? "Model review" : "No match"}
                    </span>
                    {item.matchedBy ? (
                      <>
                        <span className="block font-semibold">{item.matchedBy.replaceAll("_", " + ")}</span>
                        {item.matchValue ? <span className="font-mono">: {item.matchValue}</span> : null}
                        {item.sourceName ? <span className="block text-[10.5px] text-mist-400">{item.sourceName}</span> : null}
                      </>
                    ) : (
                      <span className="text-mist-400">{item.imageUrl ? "Published" : "—"}</span>
                    )}
                  </td>
                  <td className="max-w-md px-4 py-3 text-[11px] leading-relaxed text-mist-500">
                    {item.imageUrl
                      ? "Verified photograph published."
                      : item.lastError || (item.status === "review" ? "Awaiting review." : "Category placeholder in use.")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-mist-200 px-5 py-4">
          <h3 className="font-display text-lg font-bold tracking-tight">Recent matching batches</h3>
          <p className="mt-1 text-[12px] text-mist-500">
            Scheduled runs call <code className="font-mono text-[10.5px]">POST /api/images/retry</code> with the
            <code className="ml-1 font-mono text-[10.5px]">CRON_SECRET</code> bearer token. When configured,
            the same run also pulls a small Icecat batch.
          </p>
        </div>
        {data.runs.length === 0 ? (
          <p className="px-5 py-8 text-center text-[12.5px] text-mist-500">No matching batches yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-[12px]">
              <thead className="bg-mist-50 text-[10px] uppercase tracking-[0.08em] text-mist-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Started</th>
                  <th className="px-4 py-2.5 font-semibold">Trigger</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Processed</th>
                  <th className="px-4 py-2.5 font-semibold">Verified / Review / Missing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-100">
                {data.runs.map((run) => (
                  <tr key={run.id}>
                    <td className="px-4 py-2.5 text-mist-500">{formatDate(run.startedAt)}</td>
                    <td className="px-4 py-2.5">{run.trigger}</td>
                    <td className="px-4 py-2.5">
                      <span className={`font-semibold ${run.status === "succeeded" ? "text-emerald-700" : "text-rose-700"}`}>
                        {run.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{run.processed}</td>
                    <td className="px-4 py-2.5">{run.verified} / {run.review} / {run.missing}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-mist-200 px-5 py-4">
          <h3 className="font-display text-lg font-bold tracking-tight">Image audit log</h3>
          <p className="mt-1 text-[12px] text-mist-500">
            Sources, scans, approvals, rejections and publications are recorded with the acting administrator.
          </p>
        </div>
        {data.audit.length === 0 ? (
          <p className="px-5 py-8 text-center text-[12.5px] text-mist-500">No image events recorded yet.</p>
        ) : (
          <ul className="divide-y divide-mist-100">
            {data.audit.map((event) => (
              <li key={event.id} className="grid gap-1 px-5 py-3 text-[12px] sm:grid-cols-[10rem_1fr_auto] sm:items-baseline">
                <span className="text-[10.5px] text-mist-400">{formatDate(event.createdAt)}</span>
                <span className="text-mist-600">
                  <span className="font-semibold text-navy-900">{event.action.replaceAll("_", " ")}</span>
                  {" · "}{event.entityType}{event.entityId ? ` #${event.entityId}` : ""}
                  {event.detail ? <span className="mt-0.5 block break-words text-[10.5px] text-mist-400">{event.detail}</span> : null}
                </span>
                <span className="font-mono text-[10px] text-mist-400">{event.actorEmail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5 text-[12px] leading-relaxed text-mist-600">
        <h3 className="font-display text-sm font-bold text-navy-900">Image rules enforced</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          <li>Only active, attested sources with a recorded licence and allow-listed host can be fetched.</li>
          <li>Exact brand + MPN or GTIN/UPC/EAN publishes automatically; exact model waits for review.</li>
          <li>Broken, non-image, undersized, extreme-ratio and duplicate files are rejected.</li>
          <li>Originals, resized detail and thumbnail versions all stay in RNR Technology-owned R2 storage.</li>
          <li>Images are updated only by a newly verified candidate; failed matches never replace approved art.</li>
          <li>Supplier names and costs never enter the public catalogue or image metadata.</li>
        </ul>
      </section>
    </div>
  );
}
