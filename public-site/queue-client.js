(function () {
  'use strict';
  const memory = new Map();
  const keyFor = async (payload) =>
    'radverity-report:' +
    Array.from(
      new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload))),
      ),
      (v) => v.toString(16).padStart(2, '0'),
    ).join('');
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') || memory.get(key);
    } catch {
      return memory.get(key);
    }
  };
  const save = (key, value) => {
    memory.set(key, value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };
  const remove = (key) => {
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {}
  };
  const delay = (ms, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(signal.reason || new DOMException('Aborted', 'AbortError'));
      const done = () => {
        signal?.removeEventListener('abort', abort);
        resolve();
      };
      const timer = setTimeout(done, ms);
      const abort = () => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        reject(signal.reason || new DOMException('Aborted', 'AbortError'));
      };
      signal?.addEventListener('abort', abort, { once: true });
    });
  async function parse(response) {
    let body;
    try {
      body = await response.json();
    } catch {
      throw new Error('report_unavailable');
    }
    if (!response.ok) throw new Error(body.error || 'report_unavailable');
    return body;
  }
  async function poll(receipt, { signal, onStatus = () => {} } = {}) {
    if (!/^[a-f0-9]{64}$/.test(receipt)) throw new Error('not_found');
    while (true) {
      const body = await parse(
        await fetch('/api/report-jobs/status', {
          headers: { authorization: `Bearer ${receipt}` },
          cache: 'no-store',
          signal,
        }),
      );
      if (body.status === 'completed') return body;
      if (body.status === 'failed') throw new Error('report_failed');
      if (!['queued', 'processing'].includes(body.status)) throw new Error('report_unavailable');
      onStatus(body.status);
      await delay(8000, signal);
    }
  }
  async function request(payload, options = {}) {
    const key = await keyFor(payload),
      cached = read(key);
    try {
      if (
        cached?.receipt &&
        cached.submitted !== false &&
        new Date(cached.expiresAt).getTime() > Date.now()
      ) {
        options.onStatus?.('queued');
        return await poll(cached.receipt, options);
      }
      const receipt =
        cached?.submitted === false
          ? cached.receipt
          : Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
              v.toString(16).padStart(2, '0'),
            ).join('');
      save(key, { receipt, submitted: false, expiresAt: new Date(Date.now() + 7 * 86400000).toISOString() });
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-report-receipt': receipt },
        body: JSON.stringify(payload),
        signal: options.signal,
      });
      const body = await parse(response);
      if (response.status !== 202) {
        remove(key);
        return body;
      }
      save(key, { receipt: body.receipt, expiresAt: body.expiresAt, submitted: true });
      options.onStatus?.('queued');
      return await poll(body.receipt, options);
    } catch (e) {
      if (['report_failed', 'not_found', 'invalid_request'].includes(e.message)) remove(key);
      throw e;
    }
  }
  async function hasPending(payload) {
    const cached = read(await keyFor(payload));
    return Boolean(cached?.receipt && new Date(cached.expiresAt).getTime() > Date.now());
  }
  window.RadverityQueue = { request, poll, hasPending };
})();
