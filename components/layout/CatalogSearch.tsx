"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { asDeviceKind, DeviceArt } from "@/components/catalog/DeviceArt";
import { cx } from "@/lib/format";

interface Suggestion {
  slug: string;
  name: string;
  sku: string;
  mpn: string;
  brandName: string;
  categoryName: string;
  categoryArt: string;
  brandAccent: string;
}

export function CatalogSearch({
  className,
  inputClassName,
  placeholder = "Search products, brands, SKU or MPN",
}: {
  className?: string;
  inputClassName?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Search unavailable");
        const payload = (await response.json()) as { items: Suggestion[] };
        setItems(payload.items ?? []);
        setOpen(true);
        setActiveIndex(-1);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setItems([]);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function close(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  function submit() {
    const term = query.trim();
    if (!term) return;
    setOpen(false);
    router.push(`/products?q=${encodeURIComponent(term)}`);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, -1));
    } else if (event.key === "Enter" && activeIndex >= 0 && items[activeIndex]) {
      event.preventDefault();
      setOpen(false);
      router.push(`/products/${items[activeIndex].slug}`);
    } else if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div ref={wrapperRef} className={cx("relative", className)}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search the catalog
        </label>
        <div className="flex h-11 w-full items-stretch overflow-hidden rounded-md border border-mist-300 bg-white shadow-sm transition focus-within:border-electric-500 focus-within:ring-2 focus-within:ring-electric-500/15">
          <span className="grid w-10 shrink-0 place-items-center text-mist-500">
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          <input
            id={`${listId}-input`}
            name="q"
            type="search"
            value={query}
            autoComplete="off"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open && query.trim().length >= 2}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => {
              if (items.length) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cx(
              "h-full min-w-0 flex-1 bg-transparent pr-2 text-[13.5px] text-navy-900 placeholder:text-mist-400 focus:outline-none",
              inputClassName,
            )}
          />
          <button
            type="submit"
            className="my-1 mr-1 rounded-[4px] bg-electric-600 px-4 text-xs font-bold text-white transition hover:bg-electric-700"
          >
            Search
          </button>
        </div>
      </form>

      {open && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+7px)] z-[70] overflow-hidden rounded-md border border-mist-200 bg-white shadow-[0_20px_60px_-18px_rgba(8,17,32,0.35)]">
          <div className="flex items-center justify-between border-b border-mist-100 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-mist-400">
              {loading ? "Searching catalog" : `${items.length} catalog matches`}
            </p>
            <span className="text-[10px] text-mist-400">↵ to open</span>
          </div>
          {items.length === 0 && !loading ? (
            <div className="px-4 py-5">
              <p className="text-sm font-semibold text-navy-900">No matching products</p>
              <p className="mt-1 text-xs text-mist-500">
                Try a broader model name or send the part number to our desk.
              </p>
            </div>
          ) : (
            <ul id={listId} role="listbox" className="max-h-[22rem] overflow-y-auto py-1">
              {items.map((item, index) => (
                <li key={item.slug} role="option" aria-selected={index === activeIndex}>
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cx(
                      "flex items-center gap-3 px-3 py-2.5 transition",
                      index === activeIndex ? "bg-mist-50" : "hover:bg-mist-50",
                    )}
                  >
                    <span className="h-11 w-14 shrink-0 overflow-hidden rounded border border-mist-200 bg-mist-50">
                      <DeviceArt
                        kind={asDeviceKind(item.categoryArt)}
                        accent={item.brandAccent}
                        label={item.name}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-electric-700">
                        {item.brandName}
                        <span className="font-medium normal-case tracking-normal text-mist-400">
                          {item.categoryName}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] font-semibold text-navy-900">
                        {item.name}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10.5px] text-mist-400">
                        {item.mpn || item.sku}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={submit}
            className="flex w-full items-center justify-between border-t border-mist-100 bg-mist-50 px-3 py-2.5 text-left text-xs font-semibold text-electric-700 hover:bg-mist-100"
          >
            View all results for “{query.trim()}”
            <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
