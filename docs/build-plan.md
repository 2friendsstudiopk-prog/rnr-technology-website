# Nexora IT Distribution — Phased Build Plan

A concrete delivery plan for the B2B hardware catalog brief, mapped onto the stack that
actually runs here: **Next.js 15 App Router + React 19 + TypeScript + Tailwind v4**, with
**Cloudflare D1** for relational data, **R2** for uploads, and cookie sessions for auth.

---

## 0. Where the build already stands

| Area | State |
| --- | --- |
| Project + tooling | `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs` committed |
| Design system | `app/globals.css` — navy/electric palette, Inter + Plus Jakarta, `.btn`, `.card`, `.field`, `.chip` |
| Hosting | Sites project created; preview env has D1 `DB` and R2 `FILES` provisioned (not deployed) |
| Schema | `lib/db/schema.ts` — all eleven tables + indexes, idempotent `ensureSchema()` |
| Data access | `lib/db/index.ts` — `getDb()`, `queryAll()`, `queryOne()`, `run()` |
| Seed content | brands (10) and categories (8) authored; 57 products outstanding |
| UI | none yet |

Everything below is written so each phase ends at a **demoable, non-broken state** — no phase
leaves a dead link or a button that does nothing.

---

## 1. Locked decisions

1. **Data layer is a repository, not a vendor SDK.** Pages call `lib/data/catalog.ts`
   (`listProducts`, `getProduct`, `listBrands`, …). Swapping D1 for Supabase/Postgres means
   reimplementing that module and the auth adapter; no JSX changes.
2. **Pricing is off by default.** `settings.pricing_enabled = 'false'`. When false, no price is
   rendered anywhere (cards, detail, filters) and `?minPrice`/`?maxPrice` are ignored server-side.
   When true, prices appear and the range filter activates. Reseller-tier pricing later hangs off
   the same flag plus `users.role`.
3. **Auth is first-party.** PBKDF2-SHA256 (120k iterations) via Web Crypto, random 256-bit session
   token stored as SHA-256 hash in `sessions`, delivered as `httpOnly` `SameSite=Lax` cookie.
   No third-party identity provider, so no `sites_enable_auth`.
4. **RBAC is enforced server-side**, in every admin layout/action — never only by hiding nav.
5. **Product imagery is generated** by a `<DeviceArt kind>` SVG component (eight device shapes with
   brand-accent gradients); admin-uploaded R2 images override it. This avoids hotlinking OEM
   photography and keeps the catalog legally clean.
6. **Catalog filtering is URL-driven and server-rendered** (`?q&category&brand&availability&sort&page`),
   so every filtered view is shareable, indexable and back-button correct.
7. **All mutations are Server Actions** with Zod validation and `revalidatePath`, so forms work
   without client JS and there is exactly one validation path.

---

## 2. Data model

SQLite/D1 types shown; the Postgres equivalent (`supabase/schema.sql`) uses `uuid`/`bigint`,
`timestamptz` and `jsonb` for the JSON columns.

### `brands`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER PK | |
| `slug` | TEXT UNIQUE | `/brands/hp` |
| `name`, `tagline`, `description` | TEXT | marketing copy |
| `accent` | TEXT | hex used by `DeviceArt` and brand chrome |
| `country`, `founded` | TEXT | brand page facts |
| `featured` | INTEGER | home showcase ordering |
| `created_at` | TEXT | |

### `categories`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER PK | |
| `slug` | TEXT UNIQUE | `/categories/networking-equipment` |
| `name`, `description` | TEXT | |
| `art` | TEXT | `laptop\|desktop\|server\|network\|storage\|monitor\|accessory\|component` |
| `icon` | TEXT | nav glyph key |
| `sort_order` | INTEGER | nav + tile order |

### `products`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER PK | |
| `slug` | TEXT UNIQUE | `/products/hp-elitebook-840-g10` |
| `sku` | TEXT UNIQUE | `NX-HP-840G10` |
| `name` | TEXT | display title |
| `brand_id` → `brands.id` | INTEGER | `ON DELETE RESTRICT` |
| `category_id` → `categories.id` | INTEGER | `ON DELETE RESTRICT` |
| `model` | TEXT | manufacturer part/model |
| `short_specs` | TEXT | one-line card summary |
| `description` | TEXT | long copy, paragraph split on newlines |
| `features` | TEXT (JSON) | `string[]` key features |
| `specs` | TEXT (JSON) | `{group,label,value}[]`, rendered as grouped tables |
| `warranty` | TEXT | |
| `availability` | TEXT | `in_stock\|low_stock\|pre_order\|backorder` |
| `condition` | TEXT | `New` / `Refurbished` |
| `stock` | INTEGER | admin-editable; drives badge + JSON-LD |
| `price` | REAL NULL | hidden unless pricing enabled |
| `featured` | INTEGER | home rail + "Featured" sort |
| `created_at` | TEXT | "Newest" sort |

Indexes: `category_id`, `brand_id`, `availability`.

### `product_images`
`id`, `product_id` → `products.id` `ON DELETE CASCADE`, `url` (R2 key or external), `alt`,
`sort_order`. Absence means "use `DeviceArt`".

### `users`
`id`, `email` UNIQUE, `password_hash`, `full_name`, `company`, `phone`, `city`, `country`,
`role` (`reseller|admin`), `status` (`pending|active|suspended`), `created_at`.
Registration always writes `role='reseller'`, `status='pending'`; only an admin can elevate.

### `sessions`
`token_hash` PK, `user_id` → `users.id` CASCADE, `created_at`, `expires_at` (30 days).
Index on `user_id`. Logout deletes the row, so revocation is real.

### `saved_products`
`(user_id, product_id)` composite PK, both cascading, `created_at`. Doubles as the portal wishlist.

### `quote_requests`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER PK | |
| `reference` | TEXT UNIQUE | `RFQ-2026-000123` |
| `user_id` | INTEGER NULL | set when submitted while signed in |
| `full_name`, `company`, `email`, `phone`, `city`, `country` | TEXT | required per brief |
| `notes` | TEXT | additional requirements |
| `status` | TEXT | `new\|reviewing\|quoted\|won\|closed` |
| `created_at` | TEXT | |

### `quote_items`
`id`, `request_id` CASCADE, `product_id` NULL (SET NULL), `product_name`, `sku`, `quantity`,
`note`. Product name/SKU are denormalised so historical quotes survive catalogue edits.

### `contact_messages` *(added in Phase 4)*
`id`, `name`, `email`, `company`, `subject`, `message`, `status`, `created_at`.
The contact form needs a real destination; admin "Inquiries" shows both quote requests and
messages in one queue.

### `settings`
`key` PK, `value`. Keys: `pricing_enabled`, `company_email`, `quote_prefix`.

---

## 3. Route map

| Route | Render | Access | Purpose | Phase |
| --- | --- | --- | --- | --- |
| `/` | SSR | public | hero, 8 categories, featured products, value props, brands, CTA | 2 |
| `/products` | SSR + `searchParams` | public | grid/list, search, combined filters, sort, pagination | 3 |
| `/products/[slug]` | SSR + `generateMetadata` | public | gallery, specs, features, warranty, related, quote CTA | 3 |
| `/categories` | SSR | public | category index with live counts | 4 |
| `/categories/[slug]` | SSR | public | category description + filtered listing | 4 |
| `/brands` | SSR | public | brand index | 4 |
| `/brands/[slug]` | SSR | public | brand story, categories carried, own search/filter | 4 |
| `/about` | static | public | positioning, capability, service model | 4 |
| `/contact` | static + action | public | validated contact form → `contact_messages` | 4 |
| `/quote` | client basket + action | public | multi-product RFQ, basket editing, confirmation | 5 |
| `/login`, `/register` | SSR + action | guest | sign in / reseller onboarding | 6 |
| `/portal` | SSR | reseller | account summary, recent quotes, saved items | 6 |
| `/portal/profile` | SSR + action | reseller | company profile + account info | 6 |
| `/portal/saved` | SSR + action | reseller | saved products | 6 |
| `/portal/quotes` | SSR | reseller | quote history | 6 |
| `/portal/quotes/[reference]` | SSR | owner | request detail + status timeline | 6 |
| `/admin` | SSR | admin | KPI cards, latest inquiries, low stock | 7 |
| `/admin/products` | SSR | admin | searchable table, stock + status inline edit | 7 |
| `/admin/products/new`, `/admin/products/[id]/edit` | SSR + action | admin | full product editor, spec/feature rows, image upload | 7 |
| `/admin/categories`, `/admin/brands` | SSR + action | admin | CRUD with usage guards | 7 |
| `/admin/inquiries` | SSR + action | admin | quote requests + messages, status updates | 7 |
| `/admin/resellers` | SSR + action | admin | approve/suspend, view activity | 7 |
| `/admin/settings` | SSR + action | admin | pricing toggle, quote prefix, contact email | 7 |
| `/media/[...key]` | route handler | public | streams R2 objects with long cache headers | 7 |
| `/api/bootstrap` | route handler | token-guarded | idempotent schema + seed (replaces D1 console) | 1 |
| `sitemap.xml`, `robots.txt`, `opengraph-image` | metadata routes | public | SEO | 8 |
| `not-found.tsx`, `error.tsx`, `loading.tsx` | RSC | public | empty/error/loading states | 3+ |

## 4. Component inventory

Grouped by ownership. Anything in *Primitives* is used by at least two other groups; anything
specific to one screen stays beside that screen.

**Shared primitives — `components/ui/`**

| Component | Responsibility |
| --- | --- |
| `Button` / `buttonClass()` | variant × size matrix, renders `<button>`, `<Link>` or `<a>` |
| `Field`, `Input`, `Select`, `Textarea`, `Checkbox` | label + hint + error wiring, ids generated |
| `Badge`, `StockBadge` | availability, condition, role, request status |
| `Card` | bordered surface with optional hover lift |
| `Pagination` | page window with ellipsis, preserves all filters |
| `EmptyState` | icon, title, body, single action |
| `Alert` | inline success/error, `role="status"` / `role="alert"` |
| `Modal` | native `<dialog>`-based confirm (delete, approve) |
| `Table` | sticky header, zebra rows, responsive scroll wrapper |
| `Stat` | KPI figure + delta + caption |
| `Skeleton` | list/grid/detail placeholders |
| `Breadcrumbs` | with `BreadcrumbList` JSON-LD |
| `SectionHeading` | eyebrow + title + action slot |

**Layout — `components/layout/`**

`SiteHeader` (sticky, transparent-over-hero on home), `SearchBar` (submits to `/products?q=`),
`QuoteBasketButton` (live count), `AccountMenu` (signed-out CTA vs signed-in dropdown),
`MobileNav` (drawer, focus-trapped), `CategoryMenu` (mega panel), `SiteFooter` (4 columns,
contact block), `Logo`, `AdminSidebar`, `PortalNav`, `AnnouncementStrip`.

**Catalog — `components/catalog/`**

| Component | Notes |
| --- | --- |
| `DeviceArt` | deterministic SVG per `kind`, brand accent gradient, no network fetch |
| `ProductCard` | grid and list variants; brand, name, model/SKU, specs, stock, two actions |
| `ProductGrid` | responsive 1/2/3/4 columns, orchestrates skeletons |
| `ProductGallery` | main image + thumbnails, keyboard arrow support |
| `SpecTable` | groups `specs[]` into titled tables |
| `FeatureList` | check-marked key features |
| `PriceTag` | renders only when pricing enabled |
| `AddToQuoteButton` | basket mutation + inline confirmation |
| `SaveButton` | optimistic toggle, redirects guests to `/login?next=` |
| `CategoryTile` / `CategoryGrid` | 8-up home grid |
| `BrandMark` / `BrandCard` / `BrandStrip` | monogram lockup on brand accent |
| `FilterPanel` | category, brand, availability, price (conditional), applied-count, clear-all |
| `SortSelect`, `ViewToggle`, `ActiveFilters` | URL-param writers |
| `ProductRail` | related products, horizontal on mobile |

**Quote — `components/quote/`**

`QuoteBasketProvider` (context + `localStorage`, cross-tab sync), `QuoteBasketTable`
(quantity stepper, remove, per-line note), `QuoteForm` (`useActionState`, field-level errors,
summary card), `QuoteConfirmation` (reference, next steps, copy-link).

**Auth & portal — `components/auth/`, `components/portal/`**

`AuthCard`, `LoginForm`, `RegisterForm` (company, contact, password strength),
`LogoutButton`, `ProfileForm`, `AccountSummary`, `SavedProducts`, `QuoteHistoryTable`,
`QuoteStatusTimeline`.

**Admin — `components/admin/`**

`AdminShell`, `KpiRow`, `ProductTable` (inline stock/availability), `ProductForm`
(sectioned: identity, taxonomy, copy, specs row-editor, features, commerce, media),
`SpecEditor` (add/remove/reorder rows with group autocomplete), `ImageUploader`
(drag-drop → R2 → preview), `CategoryForm`, `BrandForm`, `InquiryTable`, `InquiryDetail`,
`StatusSelect` (auto-submit), `ResellerTable`, `DeleteButton` (confirm + cascade warning),
`PricingToggle`.

---

## 5. Phases

### Phase 0 — Foundation ✅ *(done)*
Tooling, design tokens, Sites project, D1 + R2 bindings, full schema, D1 query helpers,
brand and category seed. **Exit:** `ensureSchema()` runs clean against a local D1.

### Phase 1 — Catalog data & repository layer · S
- Remaining seed: 57 products across 8 category modules (~10 laptops, 7 desktops, 7 servers,
  7 networking, 6 storage, 7 monitors, 6 accessories, 7 components), each with model, SKU,
  6–10 spec rows, 4–5 features, warranty, stock and availability mix.
- `lib/db/seed.ts` — chunked batched inserts (brands → categories → products → images → users).
- `lib/data/catalog.ts` — `listProducts` (filters + sort + pagination + total), `getProduct`
  (brand, category, images, related), `listCategories` (with counts), `listBrands`,
  `getBrand`, `getCategory`, `featuredProducts`, `dashboardStats`.
- `lib/format.ts` — money (gated), availability labels, relative dates, quantity formatting.
- `components/catalog/DeviceArt.tsx` — all eight shapes.
- `POST /api/bootstrap` — idempotent schema+seed behind a header token.

**Exit:** bootstrap returns counts; `listProducts({ brand: 'dell', sort: 'az', page: 2 })` returns
correct rows and totals; every product has ≥6 specs and a resolvable category/brand.

### Phase 2 — Shell & homepage · M
Header with working search, quote badge, auth-aware account menu, mobile drawer; footer;
homepage hero (exact headline and both CTAs), 8 category tiles with counts, featured rail,
five value props, brand strip, closing CTA. **Exit:** every link resolves to a real route or a
route shipped in the same phase; keyboard nav and focus states pass; Lighthouse a11y ≥ 95 on `/`.

### Phase 3 — Catalog browse & product detail · L
`/products` with combined, server-side filters, four sort modes, grid/list toggle, 12-per-page
pagination with preserved query string; `ProductCard` both variants; `/products/[slug]` with
gallery, spec tables, features, warranty, availability, related rail, quote CTA;
`generateMetadata`, `Product` JSON-LD, canonical URLs, `loading.tsx`, a no-results state, `not-found`.
**Exit:** `?category=networking-equipment&brand=cisco&availability=in_stock&sort=brand&page=2`
returns a coherent filtered page with no state loss; unknown slug 404s; price UI absent while
pricing is disabled.

### Phase 4 — Taxonomy & static content · M
`/categories`, `/categories/[slug]`, `/brands`, `/brands/[slug]` (brand story, categories carried,
own search/filter), `/about`, `/contact` + `contact_messages` table and validated action.
**Exit:** brand page filters compose with its own product set; contact submission appears in
`contact_messages`; zero placeholder copy.

### Phase 5 — RFQ & quote basket · M
Basket context with persistence, add-to-quote from cards/detail/home, editable quantities and
line notes, `/quote` two-column layout, Zod-validated RFQ action writing `quote_requests` +
`quote_items` in one `db.batch`, reference generation (`RFQ-2026-######`), confirmation screen,
basket cleared only after success. **Exit:** three products, one request, correct quantities and
denormalised names; invalid email blocks submit with field-level errors; refresh preserves basket.

### Phase 6 — Auth & reseller portal · M
PBKDF2 hashing, session create/destroy, `/login`, `/register` (pending status), guarded
`/portal/*`, profile edit, saved products, quote history filtered by `user_id`, status timeline.
Seeded demo accounts surfaced on the login screen. **Exit:** wrong password fails generically;
session cookie is `httpOnly`; a reseller cannot open `/admin` or another reseller's quote
(404, not 403-leak); logout invalidates the row.

### Phase 7 — Admin dashboard · L
RBAC guard on layout **and** each action; KPIs; product CRUD with spec/feature editors and
R2 image upload through `/admin/api/upload` → `/media/[...key]`; category/brand CRUD with
in-use guards; stock/availability/price editing; inquiries queue with status transitions;
reseller approval and suspension; pricing toggle. **Exit:** create → edit → publish → delete a
product end-to-end; uploading a 4 MB JPEG renders from R2; a non-admin POST to an admin action
is rejected server-side; deleting a category with products is refused with a clear message.

### Phase 8 — Hardening & release · M
SEO (sitemap, robots, OG images, metadata audit), a11y sweep (labels, contrast, focus order,
reduced motion), performance (query count per page, image dimensions, no layout shift),
validation matrix for every form, empty/error/loading states for every data surface,
seed idempotency, `wrangler dev` workers compatibility check, Supabase migration notes,
preview deployment. **Exit:** build + typecheck clean; all routes exercised signed-out,
as reseller and as admin; preview published and smoke-tested.

---

## 6. Verification matrix

| Surface | Signed out | Reseller | Admin |
| --- | --- | --- | --- |
| `/`, catalog, detail | full browse, quote without account | same + save | same |
| `/quote` | submits as guest (`user_id` null) | attaches to account | same |
| `/portal/*` | redirect to `/login?next=` | own data only | own data |
| `/admin/*` | redirect | 404/redirect | full CRUD |
| Server actions | public actions validated | ownership-checked | role-checked |

Failure modes explicitly covered: empty result set, invalid filter values (ignored, not 500),
missing product image (falls back to `DeviceArt`), duplicate SKU/slug on save, R2 upload of a
non-image, expired session mid-form, deleted product referenced by an old quote.

---

## 7. Risks and cut lines

| Risk | Mitigation |
| --- | --- |
| D1 has no arbitrary SQL console here | idempotent `/api/bootstrap` route is the seeding path |
| SQLite ≠ Postgres for the stated Supabase target | repository layer + parallel `supabase/schema.sql`, documented swap |
| OEM photography and logos are licensed | generated `DeviceArt` + typographic brand marks |
| Large catalog slows SSR | indexes on filter columns, 12-per-page, single joined query per listing |
| Pricing requirements are conditional | one `settings` flag gates every price surface |
| Scope creep into B2B ordering/checkout | out of scope: cart checkout, payments, live stock sync, invoicing |

**Cut line if time-boxed:** drop `/about` long-form copy, saved products, and the brand-level
search (brand pages inherit global filters) before touching RFQ, admin CRUD or auth — those are
the brief's non-negotiables.

---

## 9. Marketplace extension (multi-vendor)

Added after the catalogue shipped: approved resellers list their own stock alongside house
inventory, under review, with inquiries routed to the owning seller.

### Architecture

One public read path. `public_catalog` is a SQL view that unions house `products` with
**approved** `vendor_products` from **approved** `vendors`, normalising brand, category and a
derived availability (`quantity <= 0 → backorder`, below threshold → low_stock). Listing and
detail queries, category/brand counts and the price filter all read the view, so there is no
second code path that can forget the approval filter. The view omits `asking_price` entirely.

Seller ids never travel from the browser. Every seller page/action resolves the vendor row from
the session (`getVendorByUserId`), then scopes SQL with that id — the cross-vendor test
expects a 404, not a 403 with data.

### Tables

| Table | Purpose |
| --- | --- |
| `vendors` | seller profile, one per user, `pending\|approved\|suspended`, approval reason |
| `vendor_products` | listing content, `pending\|approved\|rejected\|changes_requested\|suspended`, private `asking_price`, slug unique across house + seller listings |
| `vendor_inventory` | one row per listing: quantity + low-stock threshold, drives public availability |
| `vendor_product_images` | R2 URLs for seller photos, cascades with the listing |
| `vendor_inquiries` | routed inquiry: vendor id, listing id, quote request id, product snapshot, quantity, requirements, seller note/status |
| `vendor_payout_settings` | reserved for settlement; no money logic reads it yet |

`quote_items` gained nullable `vendor_id` and `vendor_product_id`, applied through idempotent
`ALTER TABLE` migrations so an existing D1 database upgrades in place.

### Lifecycle rules

- New listing → `pending`. Vendor content edits → back to `pending` (reason cleared).
- Inventory updates take effect immediately and do **not** trigger re-review.
- Suspended listings are frozen for the seller and hidden publicly; only an admin reinstates them.
- Admin decisions: approve, reject, request changes, suspend, reopen. Reject/changes require a reason.
- A suspended seller's listings disappear from the view even if the listings themselves are approved.

### Routes added

| Route | Access | Purpose |
| --- | --- | --- |
| `/portal` | reseller | overview, seller application when no profile exists |
| `/portal/products` | seller | listing table, status tabs, search, edit/delete |
| `/portal/products/new` | approved seller | full submission form + image upload |
| `/portal/products/[id]/edit` | owner only | content editor, review feedback, delete |
| `/portal/inventory` | seller | quantity + threshold per listing, derived availability |
| `/portal/inquiries` | seller | routed inquiries, requirements, private response note |
| `/portal/profile` | seller | trading details, account summary, settlement note |
| `/admin` | admin | marketplace KPIs, review queue, latest inquiries |
| `/admin/marketplace` | admin | all listings with status tabs, search, quick approve |
| `/admin/marketplace/[id]` | admin | seller + private price, decision panel, content editor, delete |
| `/admin/inquiries` | admin | all routed inquiries with buyer contact + status |
| `/admin/vendors` | admin | approve, reinstate, suspend sellers |
| `/media/[...key]` | public | streams `vendor/` objects from R2, immutable cache |

### Access control and privacy

D1 has no row-level security, so enforcement is layered:

1. **Page guards** — `requireUser` / `requireAdmin` in the portal and admin layouts.
2. **Action guards** — every mutation re-resolves the session and re-checks seller status; admin
actions call `requireAdmin`.
3. **Ownership in SQL** — `WHERE vendor_id = ?` on every seller read/write, with the id taken from
the session. Form ids are only used after the scoped lookup succeeds.
4. **Public projection** — the view has no asking-price column, so no public query can leak it.

For the Supabase/Postgres migration target, `supabase/marketplace.sql` contains the same tables
with RLS policies, ownership helper functions and triggers that stop a seller from self-approving
a profile or listing, plus a definer-rights public view granted to `anon`.

### Verification performed

- `tsc --noEmit` clean; catalogue and marketplace routes exercised in the cloud browser.
- Approved seller listing appears publicly with “Sold by”, R2 image and specs; pending and rejected
  listings 404. Asking price absent from listing HTML and search results.
- Seller submission → pending → admin approval → public page; image upload stored in R2, removed
  image deleted (404 with cache bypass).
- Inventory edit changed quantity while the listing stayed approved.
- Guest RFQ on a seller listing wrote `quote_items.vendor_id/vendor_product_id` and a
  `vendor_inquiries` row with the right seller and quantity; admin saw both inquiries, seller saw
  only their own and no buyer email/phone.
- Second seller opening another vendor's edit URL got a 404.


---

## USA/UK reseller marketplace and quotation workflow

This phase turns the catalogue and seller portal into the full brief: a US-headquartered,
quotation-only marketplace that serves buyers and sellers in **the United States and United
Kingdom only**, with no checkout and no public pricing.

### Market rules (`lib/market.ts`)

- Two markets are modelled centrally: `US` (USD, `America/New_York`, ZIP validation, San Jose /
  Dallas dispatch) and `GB` (GBP, `Europe/London`, UK postcode validation, London / Manchester
  dispatch). Country lists, address labels, phone hints and delivery copy all derive from this
  module, so free-text values cannot introduce a third market.
- Registration and seller applications require a country in that list and a valid ZIP/postcode.
- Quote submissions require a US or UK delivery address; currency follows the delivery market
  and is stored on the request.
- The catalogue, product pages and legal pages state the delivery restriction; shipping details
  are shown per product (`ships_from`, seller `lead_time`, seller shipping notes).

### Catalogue and search

- `public_catalog` unions Nexora-owned `products` with approved `vendor_products` belonging to
  approved sellers. It exposes no asking price, seller notes or review fields.
- Every product carries separate **model** and **MPN** fields, SKU, condition, warranty, stock,
  supplier country, dispatch location and lead time.
- Search matches name, brand, model, SKU, MPN and category. Filters cover category, brand,
  condition, availability, supplier type (Nexora vs marketplace) and supplier country, with
  sorting and pagination.
- Product cards support add-to-quote and compare. Compare takes up to four products and shows
  condition, warranty, stock, supplier and shipping side by side.

### Buyer account and multi-line quotations

- Buyers can browse and submit a quote without an account; an account is optional for history.
- One submission creates **one `quote_requests` row**, one `quote_items` row per product and one
  `vendor_inquiries` row per marketplace seller line. Seller responses therefore stay private
  and supplier-specific while the buyer keeps a single reference.
- The quote list is kept in browser `localStorage`; the form allows quantities, removal, notes
  and a US/UK delivery address. The delivery market determines USD or GBP.
- Guest history uses reference + matching email; signed-in buyers use their session. Supplier
  quotes, delivery details and messages appear in `/account`.
- Buyers can message the desk/seller from their history. Messages are stored in
  `quote_messages`; seller and buyer contact details are not published to the other side.

### Seller application and dashboard

- A reseller applies at `/become-a-reseller` with company, US/UK address, verification reference,
  dispatch markets, lead time and shipping notes. Applications start `pending`; admin approval is
  required before listings can go live.
- Approved sellers manage products, images, MPN, inventory, dispatch location and shipping notes
  from `/portal`. Listing edits return to `pending` for review; inventory changes do not.
- Seller inquiries are isolated by `vendor_id` resolved from the session. Each seller can submit a
  structured private quotation: unit price, USD/GBP, quantity, lead time, shipping cost, warranty,
  validity date, notes and a message to the buyer.
- Submitting a quotation marks the inquiry `quoted`, records the response and moves the buyer's
  single request to `quoted` when it was still `new` or `reviewing`. The buyer and admin can see
  the response; other sellers cannot.
- Sellers can mark inquiries reviewing/closed from their own dashboard only.

### Administration

Admin routes are protected by `requireAdmin` and cover:

| Route | Purpose |
| --- | --- |
| `/admin` | KPI overview, review queue, latest inquiries, rules |
| `/admin/products` | Nexora-owned products, add/edit/delete, feature/unfeature |
| `/admin/catalog` | categories and brands with live counts |
| `/admin/marketplace` | all seller listings, status tabs, search, approval links |
| `/admin/marketplace/[id]` | seller + private price + full review decision |
| `/admin/vendors` | approve/reinstate/suspend sellers, feature a seller on the homepage |
| `/admin/quotes` | every buyer request, items, delivery, supplier responses, messages, status |
| `/admin/inquiries` | all seller inquiries with buyer contact and status |
| `/admin/buyers` | buyer/reseller accounts, market, quote count, seller profile, suspension |
| `/admin/analytics` | demand, supply, response and category depth metrics |
| `/admin/content` | header announcement, homepage copy, sales email/phones, HQ, hours, sender |
| `/admin/emails` | notification outbox and delivery status |

Company products are labelled **COMPANY**; marketplace listings are labelled with the seller and
review state. Admin analytics keeps them separate.

### Data model additions

`users`: region, ZIP/postcode, address lines, timezone, market country.
`products`: MPN, currency, dispatch country.
`vendors`: contact name, address, verification, ships-to markets, lead time, shipping notes,
featured flag.
`vendor_products`: MPN, dispatch country, lead time, shipping notes, featured flag.
`quote_requests`: market, currency, structured delivery address.
`vendor_inquiries`: private quote price/currency/quantity/lead time/shipping/warranty/validity/
notes/quoted timestamp.
`quote_messages`: buyer/vendor/desk messages attached to a request (and optional inquiry).
`email_outbox`: queued transactional email with provider status.

All additions are applied through idempotent `ALTER TABLE` statements in `ensureSchema()` so an
existing D1 database upgrades in place.

### Notifications

`lib/email.ts` writes every notification to `email_outbox` first:

- quote confirmation to the buyer,
- new-request alert to `sales@nexora.example`,
- seller inquiry alert to the seller,
- buyer quotation notice when a seller responds.

If `RESEND_API_KEY` is set, the outbox is delivered through Resend and the status/error is stored.
Without a key, messages remain `queued`; that is expected and visible in `/admin/emails`.
`RESEND_FROM` and `RESEND_API_KEY` are the only provider settings. The from address must be a
verified sender.

### Access control

D1 has no row-level security. Protection is layered in code:

1. Layout/page guards (`requireBuyerAccount`, seller portal guard, `requireAdmin`).
2. Server actions re-resolve the session and re-check seller approval on every mutation.
3. Every seller query includes `vendor_id = ?` from the session; buyer queries match the session
   user id or email; admin-only queries call `requireAdmin`.
4. Public reads go through `public_catalog`, which omits private prices and seller notes.
5. Form ids are never trusted until a scoped lookup succeeds; cross-seller edit URLs return 404.

`supabase/marketplace.sql` remains the Postgres/RLS reference for the marketplace core. The running
application is D1; RLS must not be assumed there.

### Pages delivered

Home, All Products, Categories, Product Details, Compare, Request a Quote, About, Contact, Become a
Reseller, Reseller Login, Vendor Dashboard (`/portal` and subpages), Buyer Account, Admin Dashboard
(`/admin` and subpages), Privacy, Terms, plus Shipping & Delivery and quote status lookup.

### Verification for this phase

- `tsc --noEmit` clean and production build generated all routes.
- Local D1 reset and reseeded to 65 Nexora products across 13 categories and 14 brands, plus two
  sellers and four marketplace listings (one approved, two pending review, one rejected).
- Browser flow exercised: buyer sign-in → add marketplace and house products → one USD quote with
  delivery address → seller sees only the split inquiry → seller submits private quote → buyer sees
  price, shipping, warranty, validity and message in `/account`.
- Notification outbox contained buyer, admin, seller and buyer-quote messages.
- Admin approved a pending seller and confirmed the featured-seller toggle, quote list, buyer list,
  analytics, content settings and email log.
- UK quote submitted with GBP and a valid postcode; invalid/non-US-UK addresses are rejected by the
  shared market validation.

### Known limitations

- No checkout, invoice, payment or commission settlement; quotations are handled by the desk.
- Email delivery requires the owner's Resend key; until then notifications are queued only.
- The demo seed is sample data, not a production catalogue feed.
- The Sites deployment is prepared but not published; the D1/R2 preview instance is unverified for
  production traffic until deployed and smoke-tested.

---

## Independent company catalogue phase

### Product direction

The storefront now presents a single first-party IT hardware distributor. Supplier and seller
identity has been removed from every public surface; the public catalogue contains only
Nexora-owned `products` rows and never joins `vendor_products`, `vendors`, `suppliers`,
`supplier_products` or supplier costs.

This supersedes the earlier marketplace-facing presentation. Private seller and quoting tables
remain for operations and legacy quotation history, but they are not a public marketplace, a
seller signup path or a public product source.

### Public catalogue changes

- `public_catalog` was reduced to a house-products-only view; `p.price` is projected as `NULL`
  and `isPricingEnabled()` always returns false. There is no price, trade-price or price-filter
  control in the storefront.
- Product cards and detail pages no longer render vendor/seller names, supplier-country chips,
  marketplace labels or "sold by" text. The detail page shows Nexora as the fulfilment party.
- Supplier, marketplace-seller and supplier-country filters were removed from `/products`.
  Category, brand, condition and availability filters remain.
- The home page's featured-seller section and "Browse seller stock" path were removed. Hero,
  trust chips, about/registration/login/account copy, privacy, terms, shipping and footer copy
  now describe a first-party distributor.
- `/become-a-reseller` now redirects to `/register`; the public seller application and public
  seller-dashboard links are gone. Existing private seller users can still reach `/portal`
  directly for operations, but no customer navigation points there.
- Buyer quote views relabel seller responses as "Nexora quotations", hide vendor names and
  message authors, and show Nexora as the fulfilment party.
- The public login page no longer displays demo credentials or seller-account listings.

### Private supplier architecture

New D1 tables:

- `suppliers` — private source name, legal name, feed format, active state and notes.
- `supplier_products` — private supplier SKU, landed cost, currency, stock, lead time and
  last-seen timestamp linked to a public `products.id`.
- `supplier_import_runs` — received/created/updated/skipped counts, status, warnings and timing.

The admin-only console is `/admin/suppliers`. It shows the private supplier register, sourced
product detail and import history. Public queries never select these tables.

### Authorised feed importer

`lib/import/supplier-feed.ts` accepts JSON or RFC-4180 CSV. It normalises manufacturer brand,
category, model, MPN, supplier SKU, description, features, specifications, warranty, condition,
stock, cost, currency, lead time, ship-from and up to five image URLs.

`lib/import/supplier-import.ts`:

- matches existing supplier SKUs first, then manufacturer part numbers, otherwise creates a new
  first-party product;
- preserves existing Nexora copy when linking a feed row to an existing product by MPN;
- generates a public `NX-…` SKU and slug, never using the supplier SKU publicly;
- writes supplier cost and source SKU only to `supplier_products`;
- normalises ship-from to a USA/UK country and scrubs the configured supplier name from public
  copy;
- deliberately ignores supplier feed image URLs: images may enter only through an attested
  source in the Product images console, where exact identity matching, host allow-listing,
  licence metadata, validation, R2 rehosting and review controls apply;
- the media route serves both `catalog/` (authorised first-party product images) and `vendor/`
  (private portal uploads);
- caps a feed at 8 MB / 5,000 rows and records partial failures without discarding successful
  rows.

Admin setup:

```
SUPPLIER_FEED_URL=https://authorised.example/feed.json
SUPPLIER_FEED_TOKEN=...                 # optional bearer token
SUPPLIER_NAME=Private source label      # never rendered publicly
SUPPLIER_KEY=primary-supplier           # stable private record key
SUPPLIER_FEED_FORMAT=json|csv           # optional; otherwise auto-detect
SUPPLIER_FEED_RIGHTS_CONFIRMED=true     # explicit agreement attestation
```

The import button refuses to run without `SUPPLIER_FEED_RIGHTS_CONFIRMED=true`. That is a
technical safeguard, not legal permission: a written supplier agreement must independently
permit public, white-label publication of the product names, descriptions, specifications and
images, and must authorise the feed endpoint.

### Catalogue range

The first-party seed is now **79 products across 13 categories and 15 manufacturer brands**
(including HPE as a separate brand from HP), plus a verified three-product local feed import.
The live local storefront shows **82 products**. Added models include HP EliteBook 660 G11,
Dell Latitude 7350 Detachable, Lenovo ThinkPad X1 Carbon Gen 12, HP Elite Mini 800 G9,
Dell OptiPlex Micro Plus 7020, Lenovo ThinkCentre M90q Gen 5, Cisco Catalyst 9200L-24P-4G,
Cisco Meraki MS120-8, Dell UltraSharp U2724DE, Logitech Rally Bar Mini,
APC Smart-UPS SMT1500RM2UC, Intel Core i7-14700, NVIDIA L40S and Samsung 9100 PRO 4TB.

The 65 earlier products and the 14 additions use original Nexora copy. No supplier logos,
supplier-hosted image URLs or seller names are published.

### Verification for this phase

- TypeScript clean and the production build completed after the public de-branding, new schema,
  importer, admin console, expanded catalogue and responsive filter/pagination fixes.
- Public HTML checked across home, all products, categories, product detail, compare, quote,
  about, contact, register, login, privacy, terms and shipping: no "marketplace", supplier,
  vendor, "sold by" or trade-price strings. The only "seller" matches are buyer-facing
  "reseller" wording and schema.org's `seller` property naming Nexora itself.
- Imported product page checked: public SKU generated, MPN preserved, price `NULL`, supplier name
  and cost absent from HTML.
- Local feed import executed through `/admin/suppliers`: 3 created, 1 skipped for an unknown
  brand, 1 warning; private supplier record and sourced-product links created.
- Image rehost test returned HTTP 200 image/png from `/media/catalog/...`; the temporary test
  images were then removed so public cards use Nexora's original device artwork.
- `/api/bootstrap` reseeded 79 products / 15 brands / 13 categories after the extended range was
  added; the feed import then restored the three sourced products (82 total).

### Known limitations in this phase

- **No authorised supplier feed, API credentials or written publication agreements were supplied
  in the workspace.** The importer is ready, but the live catalog cannot be described as the
  "maximum available" supplier inventory until a real feed is connected. The three imported
  rows are a local verification fixture, not a claimed supplier relationship.
- The importer handles generic JSON/CSV; supplier-specific APIs with custom pagination or
  authentication need a thin adapter before production use.
- Product image processing is capped at 25 candidates per batch; the secured
  `POST /api/images/retry` endpoint must be scheduled externally for unattended retries.
- No authorised image source, image feed or licence was supplied, so all 82 local products
  currently use category artwork and no third-party image has been published.
- Manufacturer descriptions and images in the seed are original Nexora copy/illustrations. Any
  future feed must carry documented rights for third-party descriptions and imagery.
- The legacy seller portal, admin listing review and routed inquiries remain private operational
  code. They are not linked from customer pages, but they have not been removed from the database
  or routes.
- No deployment, publish or production smoke test was performed in this phase.
