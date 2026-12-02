import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('sorting reveal remains visible long enough in solo and multiplayer',()=>{
  assert.match(html,/participants\.length<=1\?8000:12000/);
});
test('sorting reveal transition remains host-controlled and deduplicated',()=>{
  const fn=html.slice(html.indexOf('function renderOnlineSortingReveal()'),html.indexOf('function renderOnlineSortingResult()'));
  assert.match(fn,/if\(isHost&&lastTransition!==transitionKey\)/);
  assert.match(fn,/clearTimeout\(transitionJob\)/);
});
