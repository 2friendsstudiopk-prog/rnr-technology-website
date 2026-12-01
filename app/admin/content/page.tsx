import type { Metadata } from "next";
import Link from "next/link";

import { saveContentAction } from "@/lib/actions/admin-catalog";
import { getContent } from "@/lib/data/admin";
import { emailProviderStatus } from "@/lib/email";
import { getSetting } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Website content" };
export const dynamic = "force-dynamic";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [content, provider, emailFrom] = await Promise.all([
    getContent(),
    emailProviderStatus(),
    getSetting("email_from", "RNR Technology <notifications@rnrtechnologies.net>"),
  ]);

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight">Website content</h2>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-500">
          Storefront copy and sales-desk details. Changes publish immediately and are used by the
          header, homepage and contact page.
        </p>
      </div>

      {params.saved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800" role="status">
          Content saved.
        </div>
      ) : null}

      <form action={saveContentAction} className="card grid gap-4 p-5">
        <div>
          <label htmlFor="announcement" className="label">
            Header announcement
          </label>
          <input id="announcement" name="announcement" defaultValue={content.announcement} className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hero_eyebrow" className="label">
              Homepage eyebrow
            </label>
            <input id="hero_eyebrow" name="hero_eyebrow" defaultValue={content.hero_eyebrow} className="field" />
          </div>
          <div>
            <label htmlFor="hero_title" className="label">
              Homepage headline
            </label>
            <input id="hero_title" name="hero_title" defaultValue={content.hero_title} className="field" />
          </div>
        </div>
        <div>
          <label htmlFor="hero_subtitle" className="label">
            Homepage subheading
          </label>
          <textarea id="hero_subtitle" name="hero_subtitle" defaultValue={content.hero_subtitle} rows={3} className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sales_email" className="label">
              Sales email
            </label>
            <input id="sales_email" name="sales_email" type="email" defaultValue={content.sales_email} className="field" />
          </div>
          <div>
            <label htmlFor="buyer_email" className="label">
              Buyer enquiries email
            </label>
            <input id="buyer_email" name="buyer_email" type="email" defaultValue={content.buyer_email} className="field" />
          </div>
          <div>
            <label htmlFor="sales_phone_us" className="label">
              Sales phone
            </label>
            <input id="sales_phone_us" name="sales_phone_us" defaultValue={content.sales_phone_us} className="field" />
          </div>
          <div>
            <label htmlFor="support_hours" className="label">
              Support hours
            </label>
            <input id="support_hours" name="support_hours" defaultValue={content.support_hours} className="field" />
          </div>
        </div>
        <div>
          <label htmlFor="hq_address" className="label">
            Headquarters address
          </label>
          <input id="hq_address" name="hq_address" defaultValue={content.hq_address} className="field" />
        </div>
        <div>
          <label htmlFor="email_from" className="label">
            Notification sender
          </label>
          <input id="email_from" name="email_from" defaultValue={emailFrom} className="field" />
          <p className="mt-1 text-[11px] text-mist-400">
            Must be a verified sender on your email provider. Notification emails are queued even when
            delivery is not configured.
          </p>
        </div>
        <div className="flex justify-end border-t border-mist-100 pt-4">
          <button type="submit" className="btn btn-primary btn-md">
            Save content
          </button>
        </div>
      </form>

      <section className="card p-5">
        <h3 className="text-sm font-semibold">Email notifications</h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-mist-500">
          Quote confirmations, seller inquiry alerts and buyer quotation notices are written to the
          outbox and delivered through Resend when <code className="rounded bg-mist-100 px-1">RESEND_API_KEY</code>{" "}
          is configured.
        </p>
        <dl className="mt-3 grid gap-2 text-[12.5px] sm:grid-cols-3">
          <div className="rounded-lg bg-mist-50 px-3 py-2">
            <dt className="text-[10px] uppercase tracking-[0.1em] text-mist-400">Provider</dt>
            <dd className="font-semibold">{provider.configured ? "Connected" : "Not configured"}</dd>
          </div>
          <div className="rounded-lg bg-mist-50 px-3 py-2">
            <dt className="text-[10px] uppercase tracking-[0.1em] text-mist-400">Queued</dt>
            <dd className="font-semibold">{provider.queued}</dd>
          </div>
          <div className="rounded-lg bg-mist-50 px-3 py-2">
            <dt className="text-[10px] uppercase tracking-[0.1em] text-mist-400">Failed</dt>
            <dd className="font-semibold">{provider.failed}</dd>
          </div>
        </dl>
        <Link href="/admin/emails" className="btn btn-outline btn-sm mt-4">
          Open email log
        </Link>
      </section>
    </div>
  );
}
