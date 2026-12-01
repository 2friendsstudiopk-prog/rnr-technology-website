import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms for trade accounts, catalogue use, quotation requests and delivery in the USA and UK.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  {
    title: "1. Trade accounts and eligibility",
    body: [
      "RNR Technology supplies businesses registered in the United States or United Kingdom. By opening an account you confirm that you act for a business in one of those markets and that the company and address details you provide are accurate.",
      "Accounts start as pending verification. We may suspend an account that provides false company details, attempts to obtain pricing for a business outside the supported markets, or misuses catalogue access.",
    ],
  },
  {
    title: "2. Quotations, not checkout",
    body: [
      "The catalogue is an invitation to request a quotation. It does not display public prices and does not accept online payment. A quotation is an offer valid for the period stated on it; an order exists only when RNR Technology confirms it in writing.",
      "Quotations are issued in USD for United States delivery and GBP for United Kingdom delivery, and may be withdrawn or adjusted if manufacturer pricing, stock or freight changes before acceptance.",
    ],
  },
  {
    title: "3. Catalogue and product information",
    body: [
      "RNR Technology publishes the catalogue under its own brand. Manufacturer names, model numbers and trademarks belong to their respective owners and are used to identify the products we supply.",
      "Product descriptions and catalogue artwork are original RNR Technology content unless a licensed third-party asset is expressly used. Manufacturer specification data helps describe compatible products, and any third-party image or description is published only where its licence permits public use. Availability, condition and lead times are maintained from our inventory records; we may correct errors, update specifications or withdraw a product without notice.",
      "All catalogue content is provided to help you request a quotation. It is not a public offer to sell at a displayed price, and all trade pricing is issued privately by our desk.",
    ],
  },
  {
    title: "4. Delivery and risk",
    body: [
      "Delivery is available within the United States and United Kingdom only. Estimated lead times are indicative until a quotation confirms stock and freight.",
      "Risk passes according to the delivery terms on the accepted quotation. Damage or shortage must be reported within five business days of delivery so we can raise the carrier or manufacturer case.",
    ],
  },
  {
    title: "5. Warranty and returns",
    body: [
      "Manufacturer warranty terms apply to new hardware. Refurbished and used stock carries the warranty stated on the listing or quotation. Returns require an RMA reference and, unless the goods are faulty on arrival, original packaging.",
      "Nothing in these terms limits rights that cannot be excluded under applicable US state or UK consumer law, where those rights apply to the transaction.",
    ],
  },
  {
    title: "6. Acceptable use",
    body: [
      "You may not scrape the catalogue, probe other accounts, attempt to access customer data, upload malicious files, or use the platform to offer counterfeit, stolen or misdescribed hardware.",
      "We may rate-limit, suspend or terminate access to protect the service and our customers, and may report suspected fraud to the relevant authorities.",
    ],
  },
  {
    title: "7. Liability",
    body: [
      "To the extent permitted by law, RNR Technology is not liable for indirect or consequential loss, loss of profit or loss of business arising from use of the catalogue or a quotation. Our aggregate liability for a supply is limited to the value of the affected order.",
      "We do not exclude liability for death, personal injury or fraud, or any liability that cannot lawfully be excluded.",
    ],
  },
  {
    title: "8. Governing law and contact",
    body: [
      "These terms are governed by the laws of the State of New York, United States, without affecting mandatory rights available to UK customers. Disputes will be handled in the courts of Nassau County, New York, unless applicable law requires otherwise.",
      "Questions about these terms: RNR Technology, 2771 Jerusalem Ave, North Bellmore, NY 11710, USA · sales@rnrtechnologies.net · +1 201-431-6433.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="bg-white">
      <div className="border-b border-mist-200 bg-mist-50">
        <div className="container-x py-10 lg:py-12">
          <nav aria-label="Breadcrumb" className="text-[11px] text-mist-400">
            <Link href="/" className="hover:text-navy-800">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-mist-600">Terms &amp; Conditions</span>
          </nav>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">Terms &amp; Conditions</h1>
          <p className="mt-2 text-[12px] text-mist-500">Effective 11 November 2026 · RNR Technology</p>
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
          See also our{" "}
          <Link href="/privacy" className="font-semibold text-electric-600 hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/shipping" className="font-semibold text-electric-600 hover:underline">
            shipping information
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
