import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const styles = await readFile(new URL('../client/theme.css', import.meta.url), 'utf8');

test('Arabic sidebar is anchored at the right edge and slides out to the right', () => {
  const sidebar = [...styles.matchAll(/\.sidebar\s*\{([^}]+)\}/g)].find((match) =>
    /inset-inline-start:\s*0/.test(match[1]),
  );
  const rtlSidebar = styles.match(/\.shell\[dir="rtl"\] \.sidebar\s*\{([^}]+)\}/);
  assert.ok(sidebar, 'base sidebar rules should exist');
  assert.ok(rtlSidebar, 'RTL sidebar rules should exist');

  const base = sidebar[1].replace(/\s+/g, ' ');
  const rtl = rtlSidebar[1].replace(/\s+/g, ' ');
  assert.match(base, /inset-inline-start:\s*0/);
  assert.doesNotMatch(rtl, /inset-inline-(?:start|end):/);
  assert.match(rtl, /transform:\s*translateX\(105%\)/);
});
