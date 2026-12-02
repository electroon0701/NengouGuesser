import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const history = JSON.parse(fs.readFileSync(new URL('../update-history.json', import.meta.url), 'utf8'));

test('host era filter has a collapsed custom year range and BCE signed-year guidance', () => {
  assert.match(html, /<details class="era-range-details"/);
  assert.match(html, /id="customEraRangeEnabled"/);
  assert.match(html, /id="customEraStart"/);
  assert.match(html, /id="customEraEnd"/);
  assert.match(html, /紀元前はマイナスで入力/);
  assert.match(html, /function questionHistoricalYear\(q\).*q\.era==="BCE"\?-year:year/);
  assert.match(html, /matchingQuestions\(categories,levels,periods,regions,yearRange\)/);
  assert.match(html, /customYearRange:yearRange/);
});

test('versioned update history and editable management page are included', () => {
  assert.equal(history.appVersion, '1.21.2');
  assert.equal(history.entries[0].version, history.appVersion);
  assert.ok(history.entries.length >= 3);
  assert.match(html, /id="openUpdateInfo"/);
  assert.match(html, /id="updateInfoDialog"/);
  assert.match(html, /fetch\("\.\/update-history\.json"/);
  const admin = fs.readFileSync(new URL('../update-info-admin.html', import.meta.url), 'utf8');
  assert.match(admin, /update-history\.json/);
  assert.match(admin, /JSON\.stringify\(data,null,2\)/);
});

test('newly earned badge cards show an individual first-view dot', () => {
  assert.match(html, /unseenBadgeIds\.has\(def\.id\)/);
  assert.match(html, /badge-new-dot/);
});

test('sorting mode is an online room mode and is removed from the home carousel', () => {
  assert.match(html, /option value="sorting">並び替え/);
  assert.match(html, /id="sortingDifficulty"/);
  assert.match(html, /id="onlineSortingCards"/);
  assert.match(html, /submitOnlineSortingAnswer/);
  assert.match(html, /renderOnlineSortingResult/);
  assert.doesNotMatch(html, /id="openSortingMode"/);
  assert.doesNotMatch(html, /id="sortingModeDialog"/);
});
