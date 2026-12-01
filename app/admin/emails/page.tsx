import type { Metadata } from "next";
import Link from "next/link";

import { listEmailOutbox } from "@/lib/data/admin";
import { emailProviderStatus } from "@/lib/email";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Email notifications" };
export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  sent: "border-emerald-200 bg-emerald-50 text-emerald-700",
  queued: "border-amber-200 bg-amber-50 text-amber-700",
  failed: "border-rose-200 bg-rose-50 text-rose-700",
};

export default async function AdminEmailsPage() {
  const [emails, provider] = await Promise.all([listEmailOutbox(), emailProviderStatus()]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Email notifications</h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
            Every quote confirmation, seller inquiry alert and buyer quotation notice is written here
            before delivery. {provider.configured ? "Resend delivery is connected." : "Delivery is not configured, so messages remain queued."}
          </p>
        </div>
        <Link href="/admin/content" className="btn btn-outline btn-sm">
          Notification settings
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Queued</p>
          <p className="mt-1 font-display text-2xl font-bold">{provider.queued}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Failed</p>
          <p className="mt-1 font-display text-2xl font-bold">{provider.failed}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-mist-400">Provider</p>
          <p className="mt-1 text-sm font-semibold">{provider.configured ? "Resend connected" : "Add RESEND_API_KEY"}</p>
        </div>
      </div>

      {emails.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-sm font-semibold">No notifications queued yet</p>
          <p className="mt-1 text-[12.5px] text-mist-500">
            Submitting a quotation or a supplier response creates notification records.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {emails.map((email) => (
            <li key={email.id} className="card overflow-hidden">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold">{email.subject}</p>
                    <p className="truncate text-[11px] text-mist-500">
                      {email.to} · {email.kind.replace(/_/g, " ")} {email.reference ? `· ${email.reference}` : ""} ·{" "}
                      {formatDate(email.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                      STATUS_STYLES[email.status] ?? STATUS_STYLES.queued
                    }`}
                  >
                    {email.status}
                  </span>
                </summary>
                <div className="border-t border-mist-100 px-4 py-3">
                  <pre className="whitespace-pre-wrap font-sans text-[12px] leading-relaxed text-mist-600">{email.body}</pre>
                  {email.error ? (
                    <p className="mt-2 rounded-md bg-rose-50 px-2 py-1 text-[11px] text-rose-700">{email.error}</p>
                  ) : null}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
