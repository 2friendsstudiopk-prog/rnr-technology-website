import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
        That page is not in the catalogue
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-mist-500">
        The link may be out of date, or the product could have been retired. Search the catalogue or
        start from a category to find the replacement part.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/products" className="btn btn-primary btn-md">
          Browse products
        </Link>
        <Link href="/contact" className="btn btn-outline btn-md">
          Ask the sales desk
        </Link>
      </div>
    </section>
  );
}
