import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../src/index.ts', import.meta.url), 'utf8');

test('Lumi: corpo original preservado para /api/language/chat', () => {
  // A leitura para admin/cobranca nao pode consumir o stream que a rota
  // de idiomas le depois com request.json() (causa do 500 relatado).
  assert.match(worker, /request\.clone\(\)\.arrayBuffer\(\)/);
  assert.doesNotMatch(worker, /await request\.arrayBuffer\(\)/);
  assert.match(worker, /\/api\/language\/chat/);
});

test('Lumi: falha registra causa e modelo configurado', () => {
  assert.match(worker, /language-chat failed/);
  assert.match(worker, /gemini-3\.5-flash-lite/);
  assert.match(worker, /GEMINI_API_KEY/);
});
