"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[page] render failed", error);
  }, [error]);

  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        We could not finish that request
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-mist-500">
        The page did not load because of a temporary server problem. Nothing was lost — try again, and
        if it keeps happening our desk can help.
      </p>
      {error.digest ? (
        <p className="mt-3 text-[11px] font-medium text-mist-400">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary btn-md">
          Try again
        </button>
        <Link href="/contact" className="btn btn-outline btn-md">
          Contact the desk
        </Link>
      </div>
      <p className="mt-6 text-[12px] text-mist-400">
        You can also email{" "}
        <a href="mailto:sales@rnrtechnologies.net" className="font-semibold text-electric-600 hover:underline">
          sales@rnrtechnologies.net
        </a>
        .
      </p>
    </section>
  );
}
