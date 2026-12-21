import { posts as starterPosts } from "../../data.js";
import { jwtVerify, createRemoteJWKSet } from "jose";
import { z } from "zod";
const line = z.string().trim().min(1).max(180);
const body = z.string().trim().min(1).max(40000);
const image = z.union([
  z.number().int().min(0).max(51),
  z.string().regex(/^\/api\/media\/[a-f0-9-]{36}$/),
]);
const index = z.number().int().nonnegative();
const schema = z
  .object({
    brand: line,
    headline: line,
    accent: line,
    intro: body,
    about: body,
    slides: z.array(z.tuple([image, line, index])).length(4),
    photos: z.array(z.tuple([line, image, line])).min(1),
    topics: z
      .array(
        z.tuple([
          line,
          image,
          line,
          image,
          line,
          image,
          body,
          body,
          body,
          body,
        ]),
      )
      .min(1),
    posts: z.array(
      z.tuple([
        index,
        line,
        line,
        image,
        body,
        z.boolean(),
        index,
        z.boolean(),
      ]),
    ),
    featured: z.array(index).length(3),
  })
  .refine(
    (d) =>
      [
        ...d.slides.map((s) => s[2]),
        ...d.posts.map((p) => p[0]),
        ...d.featured,
      ].every((n) => n < d.topics.length) &&
      new Set(d.posts.map((p) => p[6])).size === d.posts.length,
  );
let keys, issuer;
async function authorized(env, r) {
  if (env.ACCESS_AUD && env.ACCESS_TEAM) {
    const iss = "https://" + env.ACCESS_TEAM + ".cloudflareaccess.com";
    const token =
      r.headers.get("Cf-Access-Jwt-Assertion") ||
      r.headers.get("Cookie")?.match(/(?:^|; *)CF_Authorization=([^;]+)/)?.[1];
    if (!token) return false;
    if (issuer !== iss) {
      keys = createRemoteJWKSet(new URL(iss + "/cdn-cgi/access/certs"));
      issuer = iss;
    }
    try {
      const { payload } = await jwtVerify(token, keys, {
        issuer: iss,
        audience: env.ACCESS_AUD,
        algorithms: ["RS256"],
        requiredClaims: ["exp", "email"],
      });
      return payload.email.toLowerCase() === env.ADMIN_EMAIL?.toLowerCase();
    } catch {
      return false;
    }
  }
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 32) return false;
  const hash = (s) =>
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return crypto.subtle.timingSafeEqual(
    await hash(r.headers.get("Authorization") || ""),
    await hash("Bearer " + env.ADMIN_KEY),
  );
}
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
// Initialize both tables on first access, including direct media requests.
const initialized = new WeakMap();
function ensureTables(db) {
  if (!initialized.has(db)) {
    initialized.set(
      db,
      db
        .batch([
          db.prepare(
            "CREATE TABLE IF NOT EXISTS blog_views (post_id INTEGER NOT NULL, day TEXT NOT NULL, views INTEGER NOT NULL, PRIMARY KEY(post_id,day))",
          ),
          db.prepare(
            "CREATE TABLE IF NOT EXISTS site (id INTEGER PRIMARY KEY, version INTEGER, data TEXT, activity TEXT)",
          ),
          db.prepare(
            "CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, body BLOB NOT NULL, created_at INTEGER NOT NULL)",
          ),
        ])
        .catch((err) => {
          initialized.delete(db);
          throw err;
        }),
    );
  }
  return initialized.get(db);
}
export async function onRequest({ request: r, env }) {
  const u = new URL(r.url),
    path = u.pathname.slice(5),
    get = r.method === "GET";
  const error = (error, status = 400) => reply({ error }, status);
  if (get && /^media\/[a-f0-9-]{36}$/.test(path)) {
    if (env.DB) await ensureTables(env.DB);
    const row = await env.DB?.prepare("SELECT body FROM images WHERE id=?")
      .bind(path)
      .first();
    // Preserve links to previously uploaded R2 images, if any.
    const file = row
      ? { body: new Uint8Array(row.body) }
      : await env.MEDIA?.get(path);
    return file
      ? new Response(file.body, {
          headers: {
            "Content-Type": "image/webp",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public,max-age=86400",
          },
        })
      : error("Missing photo", 404);
  }
  if (path === "views") {
    if (
      r.method !== "POST" ||
      r.headers.get("Origin") !== u.origin ||
      r.headers.get("Content-Type") !== "application/json"
    )
      return error("Invalid request", 403);
    if (!env.DB) return error("Storage unavailable", 503);
    if (Number(r.headers.get("Content-Length")) > 128)
      return error("Invalid request");
    const id = (await r.json().catch(() => null))?.id;
    if (!Number.isSafeInteger(id) || id < 0) return error("Invalid article");
    await ensureTables(env.DB);
    // The starter posts use their original indices until the first CMS save.
    const result = await env.DB.prepare(
      `
      INSERT INTO blog_views(post_id,day,views)
      SELECT ?1,date('now'),1 WHERE
        (NOT EXISTS (SELECT 1 FROM site WHERE id=1) AND ?1 < ?2)
        OR EXISTS (SELECT 1 FROM site s, json_each(s.data,'$.posts') p
          WHERE s.id=1 AND json_extract(p.value,'$[6]')=?1 AND json_extract(p.value,'$[5]')=1)
      ON CONFLICT(post_id,day) DO UPDATE SET views=views+1
    `,
    )
      .bind(id, starterPosts.length)
      .run();
    return result.meta.changes
      ? new Response(null, { status: 204 })
      : error("Article unavailable", 404);
  }
  const pub = get && path === "content";
  if (!pub) {
    if (!["admin", "upload", "analytics"].includes(path))
      return error("Unknown endpoint", 404);
    if (
      !env.DB ||
      !(
        env.ADMIN_KEY?.length >= 32 ||
        (env.ACCESS_TEAM && env.ACCESS_AUD && env.ADMIN_EMAIL)
      )
    )
      return error(
        "Setup required. " +
          (!env.DB
            ? "Connect the D1 binding DB."
            : env.ADMIN_KEY
              ? "The production ADMIN_KEY is too short. Replace it with a random secret of at least 32 characters and redeploy."
              : "Add ADMIN_KEY as a production secret of at least 32 random characters and redeploy."),
        503,
      );
    if (!(await authorized(env, r))) return error("Sign in required", 401);
    if (!get && r.headers.get("Origin") !== u.origin)
      return error("Invalid origin", 403);
  }
  if (path === "analytics") {
    if (!get) return error("Method not allowed", 405);
    await ensureTables(env.DB);
    const { results } = await env.DB.prepare(
      `SELECT post_id, SUM(views) AS total,
      SUM(CASE WHEN day=date('now') THEN views ELSE 0 END) AS today,
      SUM(CASE WHEN day>=date('now','-6 days') THEN views ELSE 0 END) AS week,
      SUM(CASE WHEN day>=date('now','-29 days') THEN views ELSE 0 END) AS month
      FROM blog_views GROUP BY post_id`,
    ).all();
    return reply({ results });
  }
  if (path === "upload") {
    if (
      r.method !== "POST" ||
      r.headers.get("Content-Type") !== "image/webp" ||
      Number(r.headers.get("content-length")) > 1000000
    )
      return error("Use WebP up to 1 MB");
    const buf = await r.arrayBuffer(),
      s = new TextDecoder().decode(buf.slice(0, 12));
    if (
      buf.byteLength > 1000000 ||
      !s.startsWith("RIFF") ||
      !s.endsWith("WEBP")
    )
      return error("Invalid image");
    const key = "media/" + crypto.randomUUID();
    await ensureTables(env.DB);
    await env.DB.prepare(
      "INSERT INTO images (id,body,created_at) VALUES (?,?,?)",
    )
      .bind(key, buf, Date.now())
      .run();
    return reply({ url: "/api/" + key });
  }
  if (!env.DB) return reply(null);
  const db = env.DB;
  await ensureTables(db);
  const row = await db.prepare("SELECT * FROM site WHERE id=1").first();
  const version = row?.version || 0,
    activity = JSON.parse(row?.activity || "[]");
  if (get) {
    const data = row ? JSON.parse(row.data) : null;
    if (pub) {
      if (data) data.posts = data.posts.filter((p) => p[5]);
      return reply(data);
    }
    return reply({ data, version, activity, access: !!env.ACCESS_AUD });
  }
  if (r.method !== "PUT" || Number(r.headers.get("content-length")) > 1500000)
    return error("Invalid request or content too large");
  const input = await r.json().catch(() => null);
  const parsed = schema.safeParse(input?.data);
  if (!parsed.success)
    return error(
      "Complete all fields. Titles and captions must be under 181 characters.",
    );
  if (input.version !== version)
    return error("Another editor saved changes. Reload before editing.", 409);
  activity.unshift({
    at: Date.now(),
    action: String(input.action || "Updated site").slice(0, 150),
  });
  activity.splice(20);
  const result = await db
    .prepare(
      "INSERT INTO site VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,data=excluded.data,activity=excluded.activity WHERE site.version=?",
    )
    .bind(
      version + 1,
      JSON.stringify(parsed.data),
      JSON.stringify(activity),
      version,
    )
    .run();
  return result.meta.changes
    ? reply({ version: version + 1, activity, data: parsed.data })
    : error("Reload to get the latest version.", 409);
}
