import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('home offers all three game modes before showing a loadout or match', async () => {
  const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  const home = html.match(/<section id="home"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.deepEqual([...home.matchAll(/data-mode="([^"]+)"/g)].map(([, mode]) => mode), ['local', 'computer', 'online']);
  assert.match(home, /<summary>How to play<\/summary>/);
  assert.doesNotMatch(home, /id="(?:loadouts|online-picker|ready-room|start)"/);
  for (const screen of ['setup', 'online', 'battle']) {
    assert.match(html, new RegExp(`<section id="${screen}"[^>]* hidden>`));
  }
  const setup = html.match(/<section id="setup"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.match(setup, /id="computer-difficulty"/);
  assert.equal([...setup.matchAll(/class="primary"/g)].length, 1);
});
