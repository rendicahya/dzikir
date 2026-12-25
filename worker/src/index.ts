import { WorkerEntrypoint } from 'cloudflare:workers';
import { APP_ORIGIN, APP_URL, VAPID_PUBLIC_KEY } from '../../src/lib/push-config';
import { base64urlDecode, base64urlEncode, sendPush, type PushTarget, type VapidKeys } from './webpush';

interface Env {
  DB: D1Database;
  /** JWK of the VAPID private key (secret). */
  VAPID_PRIVATE_JWK: string;
  /** Binding to this Worker's own Sender entrypoint. */
  SENDER: Service<Sender>;
}

type Session = 'pagi' | 'petang';
const SESSIONS: Session[] = ['pagi', 'petang'];

interface StoredTarget extends PushTarget {
  /** Primary key: SHA-256 of the endpoint. */
  id: string;
}

/** Reminder times as minutes after midnight UTC; null when that session is off. */
type Times = Record<Session, number | null>;

const MESSAGE: Record<Session, { title: string; body: string }> = {
  pagi: { title: 'Dzikir Pagi', body: 'Waktunya dzikir pagi. Ketuk untuk mulai membaca.' },
  petang: { title: 'Dzikir Petang', body: 'Waktunya dzikir petang. Ketuk untuk mulai membaca.' },
};

/** A reminder that has not arrived within two hours is no longer useful. */
const TTL_SECONDS = 2 * 3600;

const ALLOWED_ORIGINS = new Set([APP_ORIGIN, 'http://localhost:5173', 'http://localhost:4173']);

/**
 * The free plan allows 50 subrequests per invocation, so sending is split
 * across several Sender invocations.
 */
const BATCH_SIZE = 25;

function vapidKeys(env: Env): VapidKeys {
  return { publicKey: VAPID_PUBLIC_KEY, privateJwk: JSON.parse(env.VAPID_PRIVATE_JWK), subject: APP_URL };
}

async function targetId(endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return base64urlEncode(new Uint8Array(digest));
}

/** Checks the shape of a browser subscription; null when it is not valid. */
function parseSubscription(value: unknown): PushTarget | null {
  const sub = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (typeof endpoint !== 'string' || typeof p256dh !== 'string' || typeof auth !== 'string') return null;
  if (endpoint.length > 700 || !endpoint.startsWith('https://')) return null;
  try {
    new URL(endpoint);
    if (base64urlDecode(p256dh).length !== 65 || base64urlDecode(auth).length !== 16) return null;
  } catch {
    return null;
  }
  return { endpoint, p256dh, auth };
}

const isMinute = (v: unknown): v is number | null =>
  v === null || (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1440);

/** Times from the request body; undefined when absent, null when malformed. */
function parseTimes(body: Record<string, unknown>): Times | undefined | null {
  if (body.pagi === undefined && body.petang === undefined) return undefined;
  if (!isMinute(body.pagi) || !isMinute(body.petang)) return null;
  return { pagi: body.pagi, petang: body.petang };
}

async function storedTimes(env: Env, endpoint: unknown): Promise<Times | null> {
  if (typeof endpoint !== 'string') return null;
  return env.DB.prepare('SELECT pagi, petang FROM subscriptions WHERE id = ?')
    .bind(await targetId(endpoint))
    .first<Times>();
}

function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get('Origin');
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

async function handleSubscribe(request: Request, env: Env, ctx: ExecutionContext): Promise<number> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return 400;
  const target = parseSubscription(body.subscription);
  const parsed = parseTimes(body);
  if (!target || parsed === null) return 400;

  // Without times (e.g. from pushsubscriptionchange) the earlier choice is kept.
  const times = parsed ??
    (await storedTimes(env, target.endpoint)) ??
    (await storedTimes(env, body.replaces)) ?? { pagi: null, petang: null };

  const statements = [
    env.DB.prepare(
      `INSERT INTO subscriptions (id, endpoint, p256dh, auth, pagi, petang, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
       ON CONFLICT (id) DO UPDATE SET endpoint = ?2, p256dh = ?3, auth = ?4, pagi = ?5, petang = ?6, updated_at = ?7`,
    ).bind(await targetId(target.endpoint), target.endpoint, target.p256dh, target.auth, times.pagi, times.petang, Date.now()),
  ];
  if (typeof body.replaces === 'string' && body.replaces !== target.endpoint) {
    statements.push(env.DB.prepare('DELETE FROM subscriptions WHERE id = ?').bind(await targetId(body.replaces)));
  }
  await env.DB.batch(statements);

  if (body.confirm === true) {
    const payload = JSON.stringify({
      title: 'Pengingat dzikir aktif',
      body: 'Notifikasi akan muncul setiap hari pada jam dzikir pagi dan petang yang Anda pilih.',
      tag: 'dzikir-confirm',
      url: APP_URL,
    });
    ctx.waitUntil(
      sendPush(target, payload, vapidKeys(env), 3600)
        .then((res) => res.body?.cancel())
        .catch((error) => console.warn('Confirmation failed', error)),
    );
  }
  return 201;
}

/** The longest a session can count as read: one dzikir day, with room for a clock that is off. */
const MAX_DONE_MS = 26 * 3600_000;

/** Marks sessions as read until the given moments, so remind() skips them. */
async function handleDone(request: Request, env: Env): Promise<number> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof body?.endpoint !== 'string') return 400;
  const latest = Date.now() + MAX_DONE_MS;
  const valid = (v: unknown): v is number | null => v === null || (Number.isInteger(v) && (v as number) > 0 && (v as number) <= latest);
  if (!valid(body.pagi) || !valid(body.petang)) return 400;
  await env.DB.prepare('UPDATE subscriptions SET pagi_done_until = ?, petang_done_until = ? WHERE id = ?')
    .bind(body.pagi, body.petang, await targetId(body.endpoint))
    .run();
  return 204;
}

async function handleUnsubscribe(request: Request, env: Env): Promise<number> {
  const body = (await request.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint !== 'string') return 400;
  await env.DB.prepare('DELETE FROM subscriptions WHERE id = ?').bind(await targetId(body.endpoint)).run();
  return 204;
}

/** Sends to a group of subscriptions; called through the binding so it gets its own subrequest allowance. */
export class Sender extends WorkerEntrypoint<Env> {
  async sendBatch(targets: StoredTarget[], payload: string, ttlSeconds: number) {
    const vapid = vapidKeys(this.env);
    const result = { sent: 0, failed: 0, gone: [] as string[] };
    await Promise.all(
      targets.map(async (target) => {
        try {
          const res = await sendPush(target, payload, vapid, ttlSeconds);
          await res.body?.cancel();
          if (res.ok) result.sent++;
          else if (res.status === 404 || res.status === 410) result.gone.push(target.id);
          else {
            result.failed++;
            console.warn('Push rejected', res.status, new URL(target.endpoint).host);
          }
        } catch (error) {
          result.failed++;
          console.warn('Push failed', error);
        }
      }),
    );
    return result;
  }
}

async function remind(env: Env, session: Session, now: number) {
  const minute = Math.floor(now / 60_000) % 1440;
  const { results: targets } = await env.DB.prepare(
    `SELECT id, endpoint, p256dh, auth FROM subscriptions
     WHERE ${session} = ? AND (${session}_done_until IS NULL OR ${session}_done_until <= ?)`,
  )
    .bind(minute, now)
    .all<StoredTarget>();
  if (targets.length === 0) return;

  // The same tag each day, so today's reminder replaces an unread one from yesterday.
  const payload = JSON.stringify({ ...MESSAGE[session], tag: `dzikir-${session}`, url: `${APP_URL}#/${session}` });
  const batches: StoredTarget[][] = [];
  for (let i = 0; i < targets.length; i += BATCH_SIZE) batches.push(targets.slice(i, i + BATCH_SIZE));

  const results = await Promise.allSettled(batches.map((batch) => env.SENDER.sendBatch(batch, payload, TTL_SECONDS)));
  const total = { sent: 0, removed: 0, failed: 0 };
  const gone: string[] = [];
  for (const [i, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      total.sent += result.value.sent;
      total.failed += result.value.failed;
      gone.push(...result.value.gone);
    } else {
      total.failed += batches[i].length;
      console.error('Batch failed', result.reason);
    }
  }
  if (gone.length) {
    await env.DB.batch(gone.map((id) => env.DB.prepare('DELETE FROM subscriptions WHERE id = ?').bind(id)));
    total.removed = gone.length;
  }
  console.log(`${session} @${minute}`, total);
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const { pathname } = new URL(request.url);
    let status = 404;
    if (request.method === 'POST' && pathname === '/subscribe') status = await handleSubscribe(request, env, ctx);
    else if (request.method === 'POST' && pathname === '/unsubscribe') status = await handleUnsubscribe(request, env);
    else if (request.method === 'POST' && pathname === '/done') status = await handleDone(request, env);
    else if (request.method === 'GET' && pathname === '/') {
      return new Response('Pengingat Dzikir Pagi & Petang', { headers: cors });
    }
    return new Response(null, { status, headers: cors });
  },

  async scheduled(controller, env) {
    await Promise.all(SESSIONS.map((session) => remind(env, session, controller.scheduledTime)));
  },
} satisfies ExportedHandler<Env>;
