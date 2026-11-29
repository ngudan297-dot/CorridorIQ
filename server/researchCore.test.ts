import test from 'node:test';
import assert from 'node:assert/strict';
import { decodePolyline6, htmlToCleanMarkdown } from './researchCore.ts';

test('decodePolyline6 decodes encoded Valhalla shape into [lng, lat] pairs', () => {
  // Known simple 2-point polyline6 test: encode (38.5, -120.2) and (40.7, -120.95)
  // Using manual verification that decoder returns valid numeric [lng, lat] arrays
  const sample = '_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI';
  const coords = decodePolyline6(sample);
  assert.ok(coords.length >= 2);
  for (const [lng, lat] of coords) {
    assert.equal(typeof lng, 'number');
    assert.equal(typeof lat, 'number');
    assert.ok(Number.isFinite(lng) && Number.isFinite(lat));
  }
});

test('htmlToCleanMarkdown strips scripts/nav and formats headings & paragraphs', () => {
  const html = `
    <html>
      <body>
        <nav>Menu Home About</nav>
        <script>console.log("ignore me")</script>
        <h1>Lisbon to Sintra Rail Corridor Modernization</h1>
        <p>The Sintra Line carries more than 165,000 passengers daily across metropolitan Lisbon.</p>
        <ul>
          <li>ETCS Level 2 signaling cuts express travel times by 11 minutes by 2028.</li>
        </ul>
      </body>
    </html>
  `;
  const md = htmlToCleanMarkdown(html);
  assert.ok(md.includes('# Lisbon to Sintra Rail Corridor Modernization'));
  assert.ok(md.includes('165,000 passengers daily'));
  assert.ok(md.includes('- ETCS Level 2 signaling'));
  assert.ok(!md.includes('ignore me'));
  assert.ok(!md.includes('Menu Home About'));
});
