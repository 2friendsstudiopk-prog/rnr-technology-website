import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = {
  title: "Trade Account Login",
  description: "Sign in to your RNR Technology trade account for private quotations and saved hardware.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const justRegistered = params.registered === "1";

  return (
    <div className="bg-mist-50">
      <div className="container-x grid max-w-5xl gap-8 py-14 lg:grid-cols-2 lg:items-start lg:py-20">
        <div className="card p-6 sm:p-8">
          <p className="eyebrow">Trade account</p>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Trade account sign in
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-mist-500">
            Review your private quotations, follow updates from our desk and keep your contact details
            current.
          </p>
          <div className="mt-6">
            <LoginForm
              next={next}
              notice={justRegistered ? "Your account was created. Sign in to continue." : undefined}
            />
          </div>
        </div>

        <div className="grid gap-4">
          <div className="rounded-2xl bg-navy-900 p-6 text-white">
            <h2 className="font-display text-lg font-bold">A direct line to our desk</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-white/60">
              Trade accounts see private quotations, availability updates and delivery confirmations
              in one place. Pricing is never published on the website.
            </p>
            <ul className="mt-5 grid gap-3 text-[12px] text-white/65">
              <li>One reference for a multi-product requirement</li>
              <li>Named account manager for availability and configuration</li>
              <li>USA and UK delivery only</li>
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="text-sm font-semibold">Not registered yet?</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-mist-500">
              Trade accounts are verified before catalogue access is released. Registration takes two
              minutes and usually clears the same business day.
            </p>
            <Link href="/register" className="btn btn-outline btn-sm mt-4 w-full">
              Open a trade account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
