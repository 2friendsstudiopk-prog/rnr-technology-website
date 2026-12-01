import { cx, inquiryStatusMeta, listingStatusMeta, vendorStatusMeta } from "@/lib/format";

type BadgeKind = "listing" | "vendor" | "inquiry";

export function StatusBadge({
  status,
  kind = "listing",
  className,
}: {
  status: string;
  kind?: BadgeKind;
  className?: string;
}) {
  const meta =
    kind === "vendor"
      ? vendorStatusMeta(status)
      : kind === "inquiry"
        ? inquiryStatusMeta(status)
        : listingStatusMeta(status);

  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        meta.chip,
        className,
      )}
    >
      {meta.label}
    </span>
  );
}
