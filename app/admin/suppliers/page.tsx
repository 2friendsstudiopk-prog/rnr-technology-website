import type { Metadata } from "next";
import Link from "next/link";

import { importSupplierFeedAction } from "@/lib/actions/suppliers";
import { getEnvString } from "@/lib/db";
import {
  listSourcedProducts,
  listSupplierImportRuns,
  listSuppliers,
  supplierStats,
} from "@/lib/data/suppliers";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Supplier feeds", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ERROR_COPY: Record<string, string> = {
  "missing-url": "Add SUPPLIER_FEED_URL before running an import.",
  rights:
    "The import is blocked until SUPPLIER_FEED_RIGHTS_CONFIRMED is set to true after the written publication rights are in place.",
  url: "SUPPLIER_FEED_URL must be HTTPS. Plain HTTP is accepted only for localhost in development.",
  import: "The feed could not be imported.",
};

export default async function AdminSuppliersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [feedUrl, token, rights, configuredName, format, suppliers, runs, stats, sourced] =
    await Promise.all([
      getEnvString("SUPPLIER_FEED_URL"),
      getEnvString("SUPPLIER_FEED_TOKEN"),
      getEnvString("SUPPLIER_FEED_RIGHTS_CONFIRMED"),
      getEnvString("SUPPLIER_NAME"),
      getEnvString("SUPPLIER_FEED_FORMAT"),
      listSuppliers(),
      listSupplierImportRuns(),
      supplierStats(),
      listSourcedProducts(12),
    ]);

  const configured = Boolean(feedUrl);
  const rightsConfirmed = rights.trim().toLowerCase() === "true";
  const ready = configured && rightsConfirmed;
  const detail = typeof params.detail === "string" ? params.detail : "";

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Supplier feeds</h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
            Private sourcing console. Supplier names, costs, stock and part numbers stay here and in
            the sourcing tables; the storefront only ever shows RNR Technology-branded catalogue records.
          </p>
        </div>
        <Link href="/admin/products" className="btn btn-outline btn-sm">
          Manage public products
        </Link>
      </div>

      {params.imported === "1" ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Import complete: {params.created ?? 0} created, {params.updated ?? 0} updated,{" "}
          {params.skipped ?? 0} skipped.{" "}
          {Number(params.warnings ?? 0) > 0
            ? `${params.warnings} ${Number(params.warnings) === 1 ? "warning was" : "warnings were"} recorded below.`
            : "No warnings."}
        </div>
      ) : null}

      {params.error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {ERROR_COPY[String(params.error)] ?? "The import could not be completed."}
          {detail ? <span className="mt-1 block font-normal text-[12px]">{detail}</span> : null}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Private sources</p>
          <p className="mt-1 font-display text-2xl font-bold">{stats.suppliers}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Sourced products</p>
          <p className="mt-1 font-display text-2xl font-bold">{stats.sourcedProducts}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Last import</p>
          <p className="mt-1 text-sm font-semibold">
            {stats.lastImportAt ? formatDate(stats.lastImportAt) : "Not run yet"}
          </p>
        </div>
      </div>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold">Authorised feed import</h3>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
              Pulls JSON or CSV from the configured endpoint, creates or updates RNR Technology catalogue
              entries, and writes costs and supplier references only to the private sourcing tables.
              Feed images are not trusted directly: image URLs must arrive through an attested source
              under Product images before they can be matched, validated and published.
            </p>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${
              ready
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-700"
            }`}
          >
            {ready ? "Ready" : "Setup required"}
          </span>
        </div>

        <dl className="mt-4 grid gap-2 rounded-xl bg-mist-50 p-3 text-[12px] sm:grid-cols-2">
          <div className="flex justify-between gap-3">
            <dt className="text-mist-500">Feed endpoint</dt>
            <dd className="font-medium">{configured ? "Configured" : "Not configured"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-mist-500">Access token</dt>
            <dd className="font-medium">{token ? "Configured" : "Not configured"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-mist-500">Format</dt>
            <dd className="font-medium uppercase">{format || "Auto-detect"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-mist-500">Private label</dt>
            <dd className="font-medium">{configuredName || "From feed"}</dd>
          </div>
          <div className="flex justify-between gap-3 sm:col-span-2">
            <dt className="text-mist-500">Publication rights attested</dt>
            <dd className={`font-semibold ${rightsConfirmed ? "text-emerald-700" : "text-amber-700"}`}>
              {rightsConfirmed ? "Yes" : "No"}
            </dd>
          </div>
        </dl>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[12px] leading-relaxed text-amber-900">
          <p className="font-semibold">Agreement gate</p>
          <p className="mt-1">
            Set <code className="font-mono">SUPPLIER_FEED_RIGHTS_CONFIRMED=true</code> only after the
            supplier agreement expressly permits public white-label publication of product names,
            descriptions, specifications and images, and after the endpoint is authorised for our use.
            The importer refuses to run without that attestation.
          </p>
        </div>

        <form action={importSupplierFeedAction} className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-dark btn-sm" disabled={!ready}>
            Run supplier import
          </button>
          <p className="text-[11.5px] text-mist-500">
            {ready
              ? "The import may take a minute. Existing RNR Technology copy is preserved for products matched by manufacturer part number."
              : "Complete the feed URL and rights attestation, then reload this page."}
          </p>
        </form>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-mist-100 px-5 py-4">
          <h3 className="font-display text-lg font-bold">Private supplier register</h3>
          <p className="mt-1 text-[12px] text-mist-500">
            Visible to administrators only. None of these fields are selected by storefront queries.
          </p>
        </div>
        {suppliers.length === 0 ? (
          <p className="px-5 py-10 text-center text-[12.5px] text-mist-500">
            No supplier has been registered yet. The first authorised import creates one.
          </p>
        ) : (
          <ul className="divide-y divide-mist-100">
            {suppliers.map((supplier) => (
              <li key={supplier.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-[13px] font-semibold">{supplier.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-mist-500">
                    {supplier.productCount} sourced products · {supplier.feedFormat.toUpperCase()} ·{" "}
                    {supplier.active ? "Active" : "Inactive"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-mist-500">
                    {supplier.lastImportStatus ?? "No imports"}
                  </p>
                  <p className="text-[10.5px] text-mist-400">
                    {supplier.lastImportAt ? formatDate(supplier.lastImportAt) : "—"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-mist-100 px-5 py-4">
          <h3 className="font-display text-lg font-bold">Sourced product detail</h3>
          <p className="mt-1 text-[12px] text-mist-500">
            Private cost and supplier references for inventory management. These values never enter
            the public catalogue view.
          </p>
        </div>
        {sourced.length === 0 ? (
          <p className="px-5 py-8 text-center text-[12.5px] text-mist-500">
            No sourced product detail yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-[12px]">
              <thead className="bg-mist-50 text-[10px] uppercase tracking-[0.08em] text-mist-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Catalogue product</th>
                  <th className="px-4 py-2.5 font-semibold">Private source</th>
                  <th className="px-4 py-2.5 font-semibold">Source SKU</th>
                  <th className="px-4 py-2.5 font-semibold">Cost</th>
                  <th className="px-4 py-2.5 font-semibold">Stock</th>
                  <th className="px-4 py-2.5 font-semibold">Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-100">
                {sourced.map((item) => (
                  <tr key={`${item.productId}-${item.supplierSku}`}>
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/products/${item.productId}`} className="font-medium hover:text-electric-600">
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 font-mono text-[10.5px] text-mist-400">{item.sku}</p>
                    </td>
                    <td className="px-4 py-2.5">{item.supplierName}</td>
                    <td className="px-4 py-2.5 font-mono text-[10.5px]">{item.supplierSku}</td>
                    <td className="px-4 py-2.5">
                      {item.cost !== null ? formatMoney(item.cost, item.currency) : "—"}
                    </td>
                    <td className="px-4 py-2.5">{item.stock}</td>
                    <td className="px-4 py-2.5 text-mist-500">{formatDate(item.lastSeenAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-mist-100 px-5 py-4">
          <h3 className="font-display text-lg font-bold">Import history</h3>
        </div>
        {runs.length === 0 ? (
          <p className="px-5 py-10 text-center text-[12.5px] text-mist-500">No imports recorded.</p>
        ) : (
          <ul className="divide-y divide-mist-100">
            {runs.map((run) => (
              <li key={run.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold">
                    {run.supplierName} · {run.status}
                  </p>
                  <p className="text-[10.5px] text-mist-400">
                    {formatDate(run.finishedAt ?? run.startedAt)}
                  </p>
                </div>
                <p className="mt-1 text-[11.5px] text-mist-500">
                  {run.received} received · {run.created} created · {run.updated} updated ·{" "}
                  {run.skipped} skipped
                </p>
                {run.error ? (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[11px] font-semibold text-rose-700">
                      Warnings
                    </summary>
                    <p className="mt-1 break-words text-[11.5px] leading-relaxed text-mist-600">
                      {run.error}
                    </p>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5 text-[12px] leading-relaxed text-mist-600">
        <h3 className="font-display text-sm font-bold text-navy-900">Environment variables</h3>
        <p className="mt-2">
          Required: <code className="font-mono">SUPPLIER_FEED_URL</code>,{" "}
          <code className="font-mono">SUPPLIER_FEED_RIGHTS_CONFIRMED</code>. Optional:{" "}
          <code className="font-mono">SUPPLIER_FEED_TOKEN</code>,{" "}
          <code className="font-mono">SUPPLIER_NAME</code>,{" "}
          <code className="font-mono">SUPPLIER_KEY</code> and{" "}
          <code className="font-mono">SUPPLIER_FEED_FORMAT</code> (<code>json</code> or{" "}
          <code>csv</code>).
        </p>
        <p className="mt-2">
          The feed needs product name, manufacturer brand, category, supplier SKU and manufacturer
          part number. Optional fields include description, features, specifications, warranty,
          condition, stock, cost, currency, lead time and image URLs. Missing brands or categories are
          skipped rather than invented, so add taxonomy in{" "}
          <Link href="/admin/catalog" className="font-semibold text-electric-600 hover:underline">
            Categories and brands
          </Link>{" "}
          first.
        </p>
      </section>
    </div>
  );
}
