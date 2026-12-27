import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const source = readFileSync(new URL('../public-site/report.js', import.meta.url), 'utf8');
const window = {};
vm.runInNewContext(source, { React, window });

function render(chartTab, language, stats) {
  return renderToStaticMarkup(
    React.createElement(window.RadverityReport.ChartsPanel, {
      chartTab,
      chartStats: stats,
      title: 'Cup return network',
      copy: window.RadverityReport.copy[language],
      selfScores: { product: 25, process: 75, position: 50, paradigm: 25 },
      report: {
        dims: {
          product: { score: 20 },
          process: { score: 60 },
          position: { score: 45 },
          paradigm: { score: 30 },
        },
      },
      savedIdeas: [],
      selectedIdeas: [],
    }),
  );
}

test('matrix places the idea using feasibility and adoption risk in either language', () => {
  for (const lang of ['en', 'ar']) {
    const html = render('matrix', lang, { feasibility: 80, adoptionRisk: 50 });
    assert.match(html, /<circle cx="406" cy="153"/);
    assert.match(html, /80\/100/);
    assert.match(html, /50\/100/);
  }
});

test('missing feasibility data is identified instead of plotting zeroes', () => {
  for (const stats of [undefined, {}, { feasibility: 60, adoptionRisk: null }, { feasibility: 40 }]) {
    const html = render('matrix', 'en', stats);
    assert.match(html, /rv-chart-empty/);
    assert.doesNotMatch(html, /<svg/);
  }
  const zeroes = render('matrix', 'ar', { feasibility: 0, adoptionRisk: 0 });
  assert.match(zeroes, /<circle cx="78" cy="274"/);
});

test('radar includes both the user and review series', () => {
  const html = render('radar', 'en');
  assert.equal(html.match(/class="rv-radar-series"/g).length, 2);
  assert.match(html, /Your ratings: Process 75\/100/);
});
