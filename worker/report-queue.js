import { validateReport, validateReportInput } from './report.js';
const RETENTION = 7 * 86400000,
  LEASE = 20 * 60000;
const token = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, '0')).join('');
const hash = async (text) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');
const fail = (code) => {
  throw new Error(code);
};
export function queueStore(env, now = () => Date.now()) {
  if (!env.DB?.prepare) fail('report_unavailable');
  const query = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  // Receipt expiry limits visitor access; it must never delete the owner's archive.
  const cleanup = () => query('DELETE FROM market_review_rate_limits WHERE expires_at<=?', now()).run();
  const quota = async (key) => {
    const r = await query(
      `INSERT INTO market_review_rate_limits (bucket,request_count,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET request_count=request_count+1 RETURNING request_count AS count`,
      key,
      now() + 86400000,
    ).first();
    if (!Number.isFinite(r?.count)) fail('report_unavailable');
    return r.count;
  };
  return {
    async create(input, { ip, owner, report, receipt: providedReceipt } = {}) {
      input = validateReportInput(input);
      if (report !== undefined && !validateReport(report)) fail('incomplete_report');
      if (providedReceipt && !/^[a-f0-9]{64}$/.test(providedReceipt)) fail('invalid_request');
      const receipt = providedReceipt || token(),
        receiptHash = await hash(receipt);
      const existing = await query(
        'SELECT id,input_json,status,expires_at FROM report_jobs WHERE receipt_hash=?',
        receiptHash,
      ).first();
      if (existing) {
        if (existing.expires_at <= now() || existing.input_json !== JSON.stringify(input))
          fail('invalid_request');
        return {
          jobId: existing.id,
          receipt,
          status: existing.status,
          expiresAt: new Date(existing.expires_at).toISOString(),
        };
      }
      const anonymous = await hash(`${Math.floor(now() / 86400000)}:${owner || ip || 'local'}`);
      if ((await quota(`queue:${anonymous}:${Math.floor(now() / 600000)}`)) > 3) fail('rate_limited');
      if ((await quota(`queue:global:${Math.floor(now() / 86400000)}`)) > 50) fail('daily_limit');
      await cleanup();
      const id = crypto.randomUUID(),
        expiresAt = now() + RETENTION;
      await query(
        `INSERT INTO report_jobs (id,receipt_hash,owner_id,input_json,status,report_json,created_at,updated_at,expires_at,attempts) VALUES (?,?,?,?,?,?,?,?,?,0) ON CONFLICT(receipt_hash) DO NOTHING`,
        id,
        receiptHash,
        owner || null,
        JSON.stringify(input),
        report ? 'completed' : 'queued',
        report ? JSON.stringify(report) : null,
        now(),
        now(),
        expiresAt,
      ).run();
      const saved = await query(
        'SELECT id,input_json,status,expires_at FROM report_jobs WHERE receipt_hash=?',
        receiptHash,
      ).first();
      if (!saved || saved.input_json !== JSON.stringify(input)) fail('invalid_request');
      return {
        jobId: saved.id,
        receipt,
        status: saved.status,
        expiresAt: new Date(saved.expires_at).toISOString(),
      };
    },
    async status(receipt) {
      if (!/^[a-f0-9]{64}$/.test(receipt || '')) fail('not_found');
      const row = await query(
        'SELECT status,report_json,input_json,updated_at FROM report_jobs WHERE receipt_hash=? AND expires_at>?',
        await hash(receipt),
        now(),
      ).first();
      if (!row) fail('not_found');
      return {
        status: row.status,
        ...(row.status === 'completed'
          ? {
              report: JSON.parse(row.report_json),
              language: JSON.parse(row.input_json).language,
              generatedAt: new Date(row.updated_at).toISOString(),
            }
          : {}),
      };
    },
    async claim(owner) {
      await cleanup();
      await query(
        `UPDATE report_jobs SET status='failed',lease_token=NULL WHERE attempts>=3 AND status='processing' AND lease_until<=?`,
        now(),
      ).run();
      const leaseToken = token();
      const row = await query(
        `UPDATE report_jobs SET status='processing',lease_token=?,lease_until=?,claimed_by=?,attempts=attempts+1,updated_at=? WHERE id=(SELECT id FROM report_jobs WHERE expires_at>? AND attempts<3 AND (status='queued' OR (status='processing' AND lease_until<=?)) ORDER BY created_at LIMIT 1) RETURNING id,input_json`,
        leaseToken,
        now() + LEASE,
        owner,
        now(),
        now(),
        now(),
      ).first();
      return row
        ? {
            jobId: row.id,
            leaseToken,
            leaseExpiresAt: new Date(now() + LEASE).toISOString(),
            input: JSON.parse(row.input_json),
          }
        : { job: null };
    },
    async complete(owner, { jobId, leaseToken, report }) {
      if (!validateReport(report)) fail('incomplete_report');
      const row = await query(
        `UPDATE report_jobs SET status='completed',report_json=?,updated_at=?,lease_token=NULL WHERE id=? AND claimed_by=? AND lease_token=? AND lease_until>? AND expires_at>? AND status='processing' RETURNING id`,
        JSON.stringify(report),
        now(),
        jobId || '',
        owner,
        leaseToken || '',
        now(),
        now(),
      ).first();
      if (!row) fail('lease_expired');
      return { jobId: row.id, status: 'completed' };
    },
    async health() {
      const counts = await query(
        'SELECT status,COUNT(*) AS count FROM report_jobs WHERE expires_at>? GROUP BY status',
        now(),
      ).all();
      return {
        counts: counts.results,
        visitorLinkDays: 7,
        archiveRetention: 'until_deleted_by_owner',
        leaseMinutes: 20,
      };
    },
    async list({ limit, cursor }) {
      if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50 ||
        typeof cursor !== 'string' ||
        cursor.length > 200
      )
        fail('invalid_request');
      let before;
      if (cursor) {
        try {
          before = JSON.parse(cursor);
        } catch {
          fail('invalid_request');
        }
        if (
          !Array.isArray(before) ||
          before.length !== 2 ||
          !Number.isSafeInteger(before[0]) ||
          typeof before[1] !== 'string' ||
          before[1].length > 64
        )
          fail('invalid_request');
      }
      const rows = await query(
        `SELECT id,created_at,updated_at,expires_at,status,json_extract(input_json,'$.idea.title') AS title,json_extract(input_json,'$.language') AS language FROM report_jobs ${before ? 'WHERE (created_at < ? OR (created_at = ? AND id < ?))' : ''} ORDER BY created_at DESC,id DESC LIMIT ?`,
        ...(before ? [before[0], before[0], before[1]] : []),
        limit + 1,
      ).all();
      const total = await query('SELECT COUNT(*) AS total FROM report_jobs').first();
      const records = rows.results.slice(0, limit),
        last = records.at(-1);
      return {
        total: total.total,
        items: records.map((r) => ({
          jobId: r.id,
          title: r.title,
          language: r.language,
          status: r.status,
          createdAt: new Date(r.created_at).toISOString(),
          updatedAt: new Date(r.updated_at).toISOString(),
          visitorLinkExpired: r.expires_at <= now(),
        })),
        nextCursor: rows.results.length > limit ? JSON.stringify([last.created_at, last.id]) : null,
      };
    },
    async get(jobId) {
      if (typeof jobId !== 'string' || jobId.length > 64 || !jobId) fail('invalid_request');
      const r = await query(
        'SELECT id,status,input_json,report_json,created_at,updated_at,expires_at FROM report_jobs WHERE id=?',
        jobId,
      ).first();
      if (!r) fail('not_found');
      return {
        jobId: r.id,
        status: r.status,
        input: JSON.parse(r.input_json),
        report: r.report_json ? JSON.parse(r.report_json) : null,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
        visitorLinkExpired: r.expires_at <= now(),
      };
    },
  };
}
export async function reportStatus(request, env, now, json) {
  if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
  try {
    return json(
      await queueStore(env, now).status((request.headers.get('authorization') || '').replace(/^Bearer /, '')),
    );
  } catch (e) {
    return json(
      { error: e.message === 'not_found' ? 'not_found' : 'report_unavailable' },
      e.message === 'not_found' ? 404 : 503,
    );
  }
}
