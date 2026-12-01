import Link from "next/link";

import type { BrandSummary, CategorySummary, GenerationSummary } from "@/lib/data/catalog";
import { AVAILABILITY, cx } from "@/lib/format";

export interface ActiveFilterValues {
  category: string;
  brand: string;
  generation: string;
  availability: string;
  condition: string;
}

interface FilterPanelProps {
  categories: CategorySummary[];
  brands: BrandSummary[];
  generations: GenerationSummary[];
  q: string;
  sort: string;
  view: string;
  active: ActiveFilterValues;
  conditionOptions: string[];
}

function buildHref(props: FilterPanelProps, overrides: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  if (props.q) next.set("q", props.q);
  if (props.sort && props.sort !== "newest") next.set("sort", props.sort);
  if (props.view && props.view !== "grid") next.set("view", props.view);

  const current: Record<string, string | undefined> = {
    category: props.active.category || undefined,
    brand: props.active.brand || undefined,
    generation: props.active.generation || undefined,
    availability: props.active.availability || undefined,
    condition: props.active.condition || undefined,
  };

  const merged = { ...current, ...overrides };
  for (const [key, value] of Object.entries(merged)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }

  const qs = next.toString();
  return qs ? `/products?${qs}` : "/products";
}

function FilterLink({
  href,
  active,
  children,
  count,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <Link
      href={href}
      aria-pressed={active}
      className={cx(
        "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] transition",
        active
          ? "bg-electric-500/10 font-semibold text-electric-700"
          : "text-mist-600 hover:bg-mist-50 hover:text-navy-900",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span
          className={cx(
            "grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[4px] border",
            active ? "border-electric-500 bg-electric-500 text-white" : "border-mist-300 bg-white",
          )}
          aria-hidden="true"
        >
          {active ? (
            <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
              <path d="M2.5 6.2l2.3 2.3 4.7-4.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </span>
        <span className="truncate">{children}</span>
      </span>
      {typeof count === "number" ? (
        <span className="shrink-0 text-[11px] tabular-nums text-mist-400">{count}</span>
      ) : null}
    </Link>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-mist-400">
      {children}
    </h3>
  );
}

function FilterBody(props: FilterPanelProps) {
  const { categories, brands, generations, active, conditionOptions } = props;

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>Category</SectionTitle>
        <div className="space-y-0.5">
          <FilterLink href={buildHref(props, { category: undefined })} active={!active.category}>
            All categories
          </FilterLink>
          {categories.map((category) => (
            <FilterLink
              key={category.slug}
              href={buildHref(props, {
                category: active.category === category.slug ? undefined : category.slug,
              })}
              active={active.category === category.slug}
              count={category.productCount}
            >
              {category.name}
            </FilterLink>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>Brand</SectionTitle>
        <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
          <FilterLink href={buildHref(props, { brand: undefined })} active={!active.brand}>
            All brands
          </FilterLink>
          {brands.map((brand) => (
            <FilterLink
              key={brand.slug}
              href={buildHref(props, {
                brand: active.brand === brand.slug ? undefined : brand.slug,
              })}
              active={active.brand === brand.slug}
              count={brand.productCount}
            >
              {brand.name}
            </FilterLink>
          ))}
        </div>
      </div>

      {generations.length > 0 ? (
        <div>
          <SectionTitle>LTO generation</SectionTitle>
          <div className="space-y-0.5">
            <FilterLink href={buildHref(props, { generation: undefined })} active={!active.generation}>
              Any generation
            </FilterLink>
            {generations.map((item) => (
              <FilterLink
                key={item.generation}
                href={buildHref(props, {
                  generation: active.generation === item.generation ? undefined : item.generation,
                  category: "lto-tape-storage",
                })}
                active={active.generation === item.generation}
                count={item.productCount}
              >
                {item.generation}
              </FilterLink>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <SectionTitle>Condition</SectionTitle>
        <div className="space-y-0.5">
          <FilterLink href={buildHref(props, { condition: undefined })} active={!active.condition}>
            Any condition
          </FilterLink>
          {conditionOptions.map((condition) => (
            <FilterLink
              key={condition}
              href={buildHref(props, { condition: active.condition === condition ? undefined : condition })}
              active={active.condition === condition}
            >
              {condition}
            </FilterLink>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>Availability</SectionTitle>
        <div className="space-y-0.5">
          <FilterLink href={buildHref(props, { availability: undefined })} active={!active.availability}>
            Any availability
          </FilterLink>
          {Object.entries(AVAILABILITY).map(([value, meta]) => (
            <FilterLink
              key={value}
              href={buildHref(props, {
                availability: active.availability === value ? undefined : value,
              })}
              active={active.availability === value}
            >
              {meta.label}
            </FilterLink>
          ))}
        </div>
      </div>

      <Link
        href={buildHref(props, {
          category: undefined,
          brand: undefined,
          generation: undefined,
          availability: undefined,
          condition: undefined,
        })}
        className="btn btn-outline btn-sm w-full"
      >
        Clear all filters
      </Link>
    </div>
  );
}

function activeCount(active: ActiveFilterValues): number {
  let count = 0;
  if (active.category) count += 1;
  if (active.brand) count += 1;
  if (active.generation) count += 1;
  if (active.availability) count += 1;
  if (active.condition) count += 1;
  return count;
}

export function FilterPanel(props: FilterPanelProps) {
  const count = activeCount(props.active);

  return (
    <>
      <details className="card w-full min-w-0 max-w-full overflow-hidden lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-mist-500" fill="none" aria-hidden="true">
              <path d="M3 5h14M6 10h8M9 15h2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            Filters
          </span>
          <span className="flex items-center gap-2 text-[11px] font-medium text-mist-500">
            {count > 0 ? `${count} applied` : "None applied"}
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden="true">
              <path d="M3 4.5L6 7.5l3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
        </summary>
        <div className="min-w-0 border-t border-mist-200 p-4">
          <FilterBody {...props} />
        </div>
      </details>

      <aside className="hidden lg:block">
        <div className="sticky top-[9.5rem] card p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Filters</h2>
            {count > 0 ? (
              <span className="rounded-full bg-electric-500/10 px-2 py-0.5 text-[10px] font-bold text-electric-700">
                {count}
              </span>
            ) : null}
          </div>
          <FilterBody {...props} />
        </div>
      </aside>
    </>
  );
}

export function ActiveFilters(props: FilterPanelProps) {
  const chips: { label: string; href: string }[] = [];

  if (props.active.category) {
    const match = props.categories.find((category) => category.slug === props.active.category);
    chips.push({
      label: match?.name ?? props.active.category,
      href: buildHref(props, { category: undefined }),
    });
  }

  if (props.active.brand) {
    const match = props.brands.find((brand) => brand.slug === props.active.brand);
    chips.push({
      label: match?.name ?? props.active.brand,
      href: buildHref(props, { brand: undefined }),
    });
  }

  if (props.active.generation) {
    chips.push({
      label: props.active.generation,
      href: buildHref(props, { generation: undefined }),
    });
  }

  if (props.active.availability) {
    const meta = AVAILABILITY[props.active.availability as keyof typeof AVAILABILITY];
    chips.push({
      label: meta?.label ?? props.active.availability,
      href: buildHref(props, { availability: undefined }),
    });
  }

  if (props.active.condition) {
    chips.push({
      label: props.active.condition,
      href: buildHref(props, { condition: undefined }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          className="group inline-flex items-center gap-1.5 rounded-full border border-electric-200 bg-electric-100/50 px-3 py-1.5 text-[12px] font-semibold text-electric-700 transition hover:border-electric-300 hover:bg-electric-100"
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label}
          <svg viewBox="0 0 12 12" className="h-3 w-3 text-electric-500 transition group-hover:text-electric-700" fill="none" aria-hidden="true">
            <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </Link>
      ))}
      <Link
        href={buildHref(props, {
          category: undefined,
          brand: undefined,
          generation: undefined,
          availability: undefined,
          condition: undefined,
        })}
        className="text-[12px] font-semibold text-mist-500 underline-offset-2 transition hover:text-navy-900 hover:underline"
      >
        Clear all
      </Link>
    </div>
  );
}
