import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { validateReport } from '../worker/report.js';

test('the local Cup Loop example follows the same schema as a generated report', () => {
  const data = JSON.parse(readFileSync(new URL('../examples/cup-loop.json', import.meta.url)));
  assert.equal(validateReport(data.report), true);
});
