import { getCloudflareContext } from "@opennextjs/cloudflare";

import type { D1Database, R2Bucket, SiteEnv } from "./types";

/**
 * Cloudflare bindings are only available inside a request context. This helper
 * is the single place the rest of the app touches the platform, so swapping in
 * a different backend (for example Supabase) means reimplementing the query
 * layer in `lib/data` rather than rewriting UI code.
 */
async function readEnv(): Promise<SiteEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as SiteEnv;
}

export async function getDb(): Promise<D1Database> {
  const env = await readEnv();
  if (!env?.DB) {
    throw new Error(
      "D1 binding `DB` is missing. Run the app through the Freebuff preview or `wrangler dev` with the generated config so bindings are available.",
    );
  }
  return env.DB;
}

export async function getFiles(): Promise<R2Bucket | null> {
  const env = await readEnv();
  return env?.FILES ?? null;
}

/** Runtime secrets can arrive as Worker bindings or as process env locally. */
export async function getEnvString(key: string): Promise<string> {
  const fromProcess = typeof process !== "undefined" ? process.env?.[key] : undefined;
  if (fromProcess) return fromProcess;
  try {
    const env = await readEnv();
    const value = (env as unknown as Record<string, unknown>)[key];
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

export async function queryAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  const statement = db.prepare(sql);
  const bound = params.length ? statement.bind(...params) : statement;
  const result = await bound.all<T>();
  return result.results ?? [];
}

export async function queryOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
  const db = await getDb();
  const statement = db.prepare(sql);
  const bound = params.length ? statement.bind(...params) : statement;
  return bound.first<T>();
}

export async function run(sql: string, params: unknown[] = []) {
  const db = await getDb();
  const statement = db.prepare(sql);
  const bound = params.length ? statement.bind(...params) : statement;
  return bound.run();
}
