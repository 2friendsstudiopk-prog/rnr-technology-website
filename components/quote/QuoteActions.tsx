"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { cx } from "@/lib/format";

import {
  BASKET_EVENT,
  COMPARE_EVENT,
  addBasketItem,
  readBasket,
  readCompare,
  toggleCompare,
} from "./basket";

function useCount(event: string, read: () => number): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(read());
    update();
    window.addEventListener(event, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(event, update);
      window.removeEventListener("storage", update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  return count;
}

export function AddToQuoteButton({
  slug,
  name,
  sku,
  className,
}: {
  slug: string;
  name: string;
  sku: string;
  className?: string;
}) {
  const [added, setAdded] = useState(false);

  function add() {
    addBasketItem({ slug, name, sku });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  }

  return (
    <button type="button" onClick={add} className={cx("btn btn-outline btn-sm", className)}>
      {added ? "Added to list ✓" : "Add to quote"}
    </button>
  );
}

export function CompareButton({
  slug,
  className,
  compact = false,
}: {
  slug: string;
  className?: string;
  compact?: boolean;
}) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(readCompare().includes(slug));
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMPARE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [slug]);

  return (
    <button
      type="button"
      onClick={() => setActive(toggleCompare(slug).includes(slug))}
      aria-pressed={active}
      className={cx(
        compact
          ? "text-[11px] font-semibold transition hover:text-electric-600"
          : "btn btn-outline btn-sm",
        active && "text-electric-600",
        className,
      )}
    >
      {active ? "In comparison ✓" : "Compare"}
    </button>
  );
}

export function QuoteCountLink({ className }: { className?: string }) {
  const count = useCount(BASKET_EVENT, () => readBasket().length);
  return (
    <Link href="/quote" className={cx("relative", className)} aria-label={`Quotation list, ${count} items`}>
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
        <path
          d="M5 3h10a1 1 0 0 1 1 1v12l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M7 7h6M7 10h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {count > 0 ? (
        <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-electric-500 px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

export function CompareCountLink({ className }: { className?: string }) {
  const count = useCount(COMPARE_EVENT, () => readCompare().length);
  return (
    <Link
      href={count > 0 ? `/compare?items=${readCompare().join(",")}` : "/compare"}
      className={cx("relative", className)}
      aria-label={`Compare products, ${count} selected`}
    >
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
        <path d="M4 6h9M10 3l3 3-3 3M16 14H7M10 11l-3 3 3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {count > 0 ? (
        <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-electric-500 px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
