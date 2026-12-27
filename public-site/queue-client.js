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
    let failures = 0, interval = 2000;
    while (true) {
      let response;
      try {
        response = await fetch('/api/report-jobs/status', {
          headers: { authorization: `Bearer ${receipt}` },
          cache: 'no-store',
          signal,
        });
      } catch (error) {
        if (signal?.aborted || error.name === 'AbortError') throw error;
        if (error.name !== 'TypeError') throw error;
      }
      if (!response || response.status >= 500) {
        if (++failures > 3) throw new Error('connection_lost');
        await delay(1500 * 2 ** (failures - 1), signal);
        continue;
      }
      failures = 0;
      const body = await parse(response);
      if (body.status === 'completed') return body;
      if (body.status === 'failed') {
        const reasons = ['daily_limit', 'provider_busy', 'incomplete_report', 'report_not_configured'];
        const error = new Error(reasons.includes(body.error) ? body.error : 'report_failed');
        error.terminal = true;
        throw error;
      }
      if (!['queued', 'processing'].includes(body.status)) throw new Error('report_unavailable');
      onStatus(body.status);
      await delay(interval, signal);
      interval = Math.min(8000, interval + 1000);
    }
  }
  async function request(payload, options = {}) {
    const key = await keyFor(payload),
      cached = read(key);
    try {
      const current = cached?.receipt && new Date(cached.expiresAt).getTime() > Date.now();
      if (current) {
        // The original POST may have created the job before this browser lost its connection.
        try {
          return await poll(cached.receipt, options);
        } catch (error) {
          if (cached.submitted !== false || error.message !== 'not_found') throw error;
        }
      }
      const receipt =
        current && cached.submitted === false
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
      if (['queued', 'processing'].includes(body.status)) options.onStatus?.(body.status);
      return await poll(body.receipt, options);
    } catch (e) {
      if (e.terminal || ['not_found', 'invalid_request', 'request_too_large', 'daily_limit', 'rate_limited'].includes(e.message))
        remove(key);
      if (e.name === 'TypeError' && !options.signal?.aborted) throw new Error('connection_lost');
      throw e;
    }
  }
  async function hasPending(payload) {
    const cached = read(await keyFor(payload));
    return Boolean(cached?.receipt && new Date(cached.expiresAt).getTime() > Date.now());
  }
  window.RadverityQueue = { request, poll, hasPending };
})();
