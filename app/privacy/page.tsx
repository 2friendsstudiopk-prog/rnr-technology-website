import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How RNR Technology collects, uses and protects business contact and quotation data for trade customers in the USA and UK.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    title: "Who we are",
    body: [
      "RNR Technology is a business-to-business IT hardware distributor headquartered at 2771 Jerusalem Ave, North Bellmore, NY 11710, United States. We supply trade buyers in the United States and United Kingdom.",
      "This policy covers our website, trade accounts, quotation requests and order correspondence. It does not cover third-party manufacturer or carrier sites.",
    ],
  },
  {
    title: "Information we collect",
    body: [
      "Account and company details: contact name, business email, telephone, registered company name, business address, state or county, ZIP or postcode, country and time zone.",
      "Commercial data: quotation requests, product lines, quantities, delivery requirements, desk responses, prices, messages and order-related correspondence.",
      "Technical data: session cookie identifiers, security logs and aggregate usage needed to keep the service available and prevent abuse.",
    ],
  },
  {
    title: "How we use it",
    body: [
      "To verify that an account belongs to a business in the USA or UK, to prepare and issue quotations, maintain the catalogue and provide support.",
      "To send transactional notifications about quotation status, account changes and delivery updates. These are service messages, not marketing lists, and we do not sell contact data.",
      "To meet accounting, tax, fraud-prevention and legal obligations, and to enforce our terms where an account misuses pricing or catalogue access.",
    ],
  },
  {
    title: "Catalogue and fulfilment",
    body: [
      "Product information and specifications are published under the RNR Technology brand. Manufacturer names and model numbers identify the products; catalogue artwork is original RNR Technology illustration. Any licensed third-party image or description is published only where its licence permits public, white-label use. Internal sourcing and inventory records are kept private and are not displayed on the public catalogue.",
      "Where a logistics or configuration partner supports an order, only the operational details needed to prepare and dispatch it are shared. Partners may use buyer information only for that order, never for marketing or resale.",
    ],
  },
  {
    title: "Sharing and processors",
    body: [
      "We share data with infrastructure providers that host the site and database, email delivery providers used for transactional notifications, professional advisers and authorities where legally required.",
      "We do not sell personal data. Where a fulfilment partner supports an order, only the operational details needed to prepare and dispatch it are shared.",
    ],
  },
  {
    title: "Retention and security",
    body: [
      "Quotation and transaction records are retained for as long as needed to support the commercial relationship and meet legal requirements. Account data is deleted or anonymised when an account is closed, subject to those obligations.",
      "Access is role-based: buyers see their own quotations, and authorised operational staff manage the catalogue and quotation desk. Sessions are HTTP-only cookies and passwords are stored as salted hashes.",
    ],
  },
  {
    title: "Your rights",
    body: [
      "Depending on your location, you may request access, correction, deletion or a portable copy of your personal data, or object to certain processing. California residents may have additional rights under the CCPA/CPRA; UK residents may have rights under UK GDPR.",
      "Contact sales@rnrtechnologies.net or call +1 201-431-6433 with the business email on your account. We may need to verify your authority before acting on a request.",
    ],
  },
  {
    title: "Cookies",
    body: [
      "We use a session cookie to keep you signed in and a local browser list for your quotation and comparison selections. The quotation list is stored in your browser, not on our servers, until you submit a request.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-mist-50">
        <div className="container-x py-10 lg:py-12">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Privacy Policy</span>
          </nav>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-[12px] text-mist-500">Last updated 11 November 2026 · USA and UK customers</p>
        </div>
      </div>
      <div className="container-x grid max-w-4xl gap-8 py-10 lg:py-14">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="font-display text-lg font-bold tracking-tight">{section.title}</h2>
            <div className="mt-2 grid gap-2.5">
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="text-[13.5px] leading-relaxed text-mist-600">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
        <p className="border-t border-mist-200 pt-5 text-[12.5px] text-mist-500">
          Questions? Email{" "}
          <a href="mailto:sales@rnrtechnologies.net" className="font-semibold text-electric-600 hover:underline">
            sales@rnrtechnologies.net
          </a>{" "}
          or see our <Link href="/terms" className="font-semibold text-electric-600 hover:underline">Terms &amp; Conditions</Link>.
        </p>
      </div>
    </div>
  );
}
