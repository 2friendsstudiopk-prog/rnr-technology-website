import type { Metadata } from "next";

import { setBuyerStatusAction } from "@/lib/actions/admin-catalog";
import { listBuyers } from "@/lib/data/admin";
import { formatDate, userStatusLabel } from "@/lib/format";
import { marketFromCountry } from "@/lib/market";

export const metadata: Metadata = { title: "Buyer accounts" };
export const dynamic = "force-dynamic";

export default async function AdminBuyersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const buyers = await listBuyers(q);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Buyer accounts</h2>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Resellers and IT teams registered in the USA or UK. Suspend an account to block sign-in and
            quotation history.
          </p>
        </div>
        <form action="/admin/buyers" className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search company, name, email"
            className="field h-9 w-64 text-[12.5px]"
            aria-label="Search buyer accounts"
          />
          <button type="submit" className="btn btn-outline btn-sm">
            Search
          </button>
        </form>
      </div>

      {params.updated ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Account status updated.
        </div>
      ) : null}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[52rem] text-left text-[12.5px]">
          <thead className="border-b border-mist-200 bg-mist-50 text-[10px] uppercase tracking-[0.1em] text-mist-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Company</th>
              <th className="px-4 py-3 font-semibold">Market</th>
              <th className="px-4 py-3 font-semibold">Quotes</th>
              <th className="px-4 py-3 font-semibold">Seller profile</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-mist-100">
            {buyers.map((buyer) => {
              const market = marketFromCountry(buyer.country);
              return (
                <tr key={buyer.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-900">{buyer.company || "—"}</p>
                    <p className="text-[11.5px] text-mist-500">
                      {buyer.fullName} · {buyer.email}
                    </p>
                    <p className="text-[11px] text-mist-400">
                      {[buyer.city, buyer.region].filter(Boolean).join(", ")} · joined {formatDate(buyer.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3">{market?.country ?? buyer.country ?? "—"}</td>
                  <td className="px-4 py-3 tabular-nums">{buyer.quoteCount}</td>
                  <td className="px-4 py-3">
                    {buyer.vendorName ? (
                      <span>
                        {buyer.vendorName}
                        <span className="block text-[10.5px] uppercase tracking-[0.08em] text-mist-400">
                          {buyer.vendorStatus}
                        </span>
                      </span>
                    ) : (
                      <span className="text-mist-400">Buyer only</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-mist-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-mist-600">
                      {userStatusLabel(buyer.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <form action={setBuyerStatusAction} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={buyer.id} />
                      <select name="status" defaultValue={buyer.status} className="field h-8 w-28 text-[11.5px]">
                        <option value="active">Active</option>
                        <option value="pending">Pending</option>
                        <option value="suspended">Suspended</option>
                      </select>
                      <button type="submit" className="btn btn-outline btn-sm">
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {buyers.length === 0 ? (
          <p className="px-4 py-10 text-center text-[12.5px] text-mist-500">No buyer accounts match that search.</p>
        ) : null}
      </div>
    </div>
  );
}
