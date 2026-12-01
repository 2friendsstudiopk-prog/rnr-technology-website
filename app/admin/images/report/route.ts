import { requireAdmin } from "@/lib/auth";
import { imageReportCsv, listImageReportRows } from "@/lib/images/report";

export const dynamic = "force-dynamic";

const REPORT_STATUSES = new Set(["verified", "review", "missing", "rejected", "published"]);

export async function GET(request: Request): Promise<Response> {
  await requireAdmin();
  const status = new URL(request.url).searchParams.get("status") ?? "";
  const allRows = await listImageReportRows();
  const rows = REPORT_STATUSES.has(status)
    ? allRows.filter((row) =>
        status === "published" ? Boolean(row.imageUrl) : row.status === status,
      )
    : allRows;
  const date = new Date().toISOString().slice(0, 10);
  const suffix = REPORT_STATUSES.has(status) ? `-${status}` : "";
  return new Response(`\uFEFF${imageReportCsv(rows)}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="rnrtechnology-product-images${suffix}-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
}
