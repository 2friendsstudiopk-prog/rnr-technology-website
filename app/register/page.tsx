import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = {
  title: "Create a buyer account",
  description:
    "Register a USA or UK business account with RNR Technology to request multi-product quotations and track private desk responses.",
  alternates: { canonical: "/register" },
};

export const dynamic = "force-dynamic";

const BENEFITS = [
  {
    title: "Trade pricing after verification",
    body: "Pricing is released once your company details are checked — usually the same business day.",
  },
  {
    title: "Multi-product quotations",
    body: "One reference for a mixed order of laptops, servers and networking, with a single lead time.",
  },
  {
    title: "Saved hardware lists",
    body: "Keep standard configurations on file so repeat orders are a two-click request.",
  },
  {
    title: "Named account manager",
    body: "A direct contact for availability, configuration questions and RMA escalation.",
  },
];

export default function RegisterPage() {
  return (
    <div className="bg-mist-50">
      <div className="container-x grid max-w-6xl gap-8 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:py-20">
        <div className="card p-6 sm:p-8">
          <p className="eyebrow">Trade account</p>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Create a trade account
          </h1>
          <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-mist-500">
            Trade accounts for businesses in the United States and United Kingdom. Submit multi-product
            quotations, follow updates from our desk and keep your contact details on file. No checkout,
            no public pricing.
          </p>
          <div className="mt-7">
            <RegisterForm />
          </div>
          <p className="mt-5 text-[11px] leading-relaxed text-mist-400">
            By registering you agree to use trade pricing only for resale or internal deployment.
            Publicly listing distributor pricing is grounds for account suspension.
          </p>
        </div>

        <div className="grid gap-4">
          <div className="card p-6">
            <h2 className="font-display text-lg font-bold">What you get</h2>
            <ul className="mt-4 grid gap-4">
              {BENEFITS.map((benefit) => (
                <li key={benefit.title} className="flex gap-3">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-electric-500/10 text-electric-600">
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" aria-hidden="true">
                      <path d="M2.5 6.2l2.3 2.3 4.7-4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-[13px] font-semibold">{benefit.title}</span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-mist-500">
                      {benefit.body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-navy-900 p-6 text-white">
            <h2 className="text-sm font-semibold">Why RNR Technology</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-white/60">
              We hold and dispatch our own catalogue stock, configure hardware before delivery and
              manage every quotation from our US and UK desks.
            </p>
            <ul className="mt-4 grid gap-2 text-[12px] text-white/65">
              <li>Original manufacturer hardware</li>
              <li>Named account manager</li>
              <li>USA and UK delivery only</li>
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="text-sm font-semibold">Already registered?</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-mist-500">
              Sign in to view your quotation history and updates from the RNR Technology desk.
            </p>
            <Link href="/login" className="btn btn-outline btn-sm mt-4 w-full">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
