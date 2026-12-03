/* Doimiy baza (PostgreSQL — masalan Neon bepul tarifi).
   DATABASE_URL berilmasa, hamma narsa faqat diskda saqlanadi.
   Holat bitta qatorda (JSON) saqlanadi, rasmlar alohida qatorlarda. */
import pg from "pg";

const RAW = process.env.DATABASE_URL || "";
let pool = null;

export const enabled = () => !!RAW;

function config() {
  const u = new URL(RAW);
  const local = /^(localhost|127\.0\.0\.1|::1)$/.test(u.hostname) || u.searchParams.get("sslmode") === "disable";
  // pg kutubxonasi tushunmaydigan parametrlarni olib tashlaymiz, SSL ni o'zimiz yoqamiz
  for (const k of ["sslmode", "channel_binding", "sslrootcert", "uselibpqcompat"]) u.searchParams.delete(k);
  return {
    connectionString: u.toString(),
    ssl: local ? false : { rejectUnauthorized: true },
    max: 2,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 20000,
    keepAlive: true,
  };
}

async function q(text, params, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await pool.query(text, params); }
    catch (e) {
      // Neon uxlab qolgan bo'lsa birinchi so'rov uziladi — qayta urinamiz
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

export async function init() {
  if (!RAW) return false;
  pool = new pg.Pool(config());
  pool.on("error", (e) => console.error("Baza ulanishi uzildi (qayta ulanadi):", e.message));
  await q(`create table if not exists kv (k text primary key, v text not null, updated timestamptz not null default now())`);
  return true;
}

export async function getKey(k) {
  const r = await q("select v from kv where k = $1", [k]);
  return r.rows[0]?.v ?? null;
}
export async function getPrefix(prefix) {
  const r = await q("select k, v from kv where k like $1", [prefix + "%"]);
  return r.rows;
}
export async function setKey(k, v) {
  await q("insert into kv (k, v, updated) values ($1, $2, now()) on conflict (k) do update set v = excluded.v, updated = now()", [k, v]);
}
export async function delKey(k) { await q("delete from kv where k = $1", [k]); }
export async function close() { try { await pool?.end(); } catch (e) {} }
