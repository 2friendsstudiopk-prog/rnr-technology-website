import { NextResponse } from "next/server";

import { queryOne } from "@/lib/db";
import { ensureSchema } from "@/lib/db/schema";
import { seedCatalog, seedDemoUsers, seedMarketplace } from "@/lib/db/seed";

export const dynamic = "force-dynamic";

/**
 * Bootstraps the hosted database. There is no SQL console for the preview D1
 * instance, so schema creation and seeding happen through this route.
 *
 * - `POST` requires `BOOTSTRAP_TOKEN`; it only seeds demo data when
 *   `SEED_DEMO_DATA=true`. Production catalogues come from the authorised
 *   supplier importer, never from the demo fixture.
 * - `POST ?force=1` rebuilds the demo catalogue and still requires both the
 *   bootstrap token and the explicit demo-data flag.
 * - `GET` reports row counts so a deployment can be verified without writing.
 */
export async function GET() {
  await ensureSchema();
  const [products, brands, categories, images] = await Promise.all([
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM products"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM brands"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM categories"),
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM product_images"),
  ]);

  return NextResponse.json({
    ok: true,
    counts: {
      products: products?.total ?? 0,
      brands: brands?.total ?? 0,
      categories: categories?.total ?? 0,
      images: images?.total ?? 0,
    },
  });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const configuredToken = process.env.BOOTSTRAP_TOKEN;
  const providedToken = request.headers.get("x-bootstrap-token");

  if (!configuredToken || providedToken !== configuredToken) {
    return NextResponse.json(
      { ok: false, error: "A valid x-bootstrap-token header is required." },
      { status: 401 },
    );
  }

  if (force && process.env.SEED_DEMO_DATA !== "true") {
    return NextResponse.json(
      { ok: false, error: "Demo catalogue rebuilds are disabled. Set SEED_DEMO_DATA=true only in development." },
      { status: 403 },
    );
  }

  try {
    await ensureSchema();

    if (process.env.SEED_DEMO_DATA !== "true") {
      return NextResponse.json({
        ok: true,
        skipped: true,
        brands: 0,
        categories: 0,
        products: 0,
        users: 0,
        marketplace: { skipped: true, vendors: 0, listings: 0, inquiries: 0 },
        message: "Schema is ready. Demo seeding is disabled; import the authorised catalogue instead.",
      });
    }

    const result = await seedCatalog({ force });
    const users = await seedDemoUsers();
    const marketplace = await seedMarketplace();

    return NextResponse.json({
      ok: true,
      ...result,
      users,
      marketplace,
      message: result.skipped
        ? "Catalogue already populated — nothing to do. Use ?force=1 with a bootstrap token to rebuild."
        : `Seeded ${result.products} products across ${result.categories} categories and ${result.brands} brands.`,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Bootstrap failed." },
      { status: 500 },
    );
  }
}
