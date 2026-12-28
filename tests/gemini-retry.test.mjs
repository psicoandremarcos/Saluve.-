import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchGeminiWithFallback, geminiBackoffMs } from '../src/gemini-retry.ts';
const ok = (text) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const fail = (status) => new Response(JSON.stringify({ error: { message: 'busy' } }), { status });
for (const [language, greeting] of [['en', 'Hello!'], ['es', '¡Hola!']]) {
  test(`Lumi ${language}: retry 503 then fallback model`, async () => {
    const calls = []; const sleeps = [];
    const fetchFn = async (url, init) => { calls.push(String(url)); const body = JSON.parse(init.body); assert.match(JSON.stringify(body), new RegExp(language === 'en' ? 'inglês' : 'espanhol')); return calls.length < 3 ? fail(503) : ok(greeting); };
    const result = await fetchGeminiWithFallback({ apiKey: 'test', body: { systemInstruction: { parts: [{ text: language === 'en' ? 'responda em inglês' : 'responda em espanhol' }] } }, fetchFn, sleep: async (ms) => sleeps.push(ms) });
    assert.equal(result.response.status, 200);
    assert.equal(result.model, 'gemini-2.5-flash-lite');
    assert.deepEqual(result.attempts.map((a) => a.status), [503, 503, 200]);
    assert.equal(sleeps.length, 2); assert.ok(sleeps[1] > sleeps[0]);
  });
}
test('backoff grows and is capped with jitter', () => { assert.equal(geminiBackoffMs(0, () => 0), 400); assert.equal(geminiBackoffMs(10, () => 0), 4000); });
test('non-retryable status does not fallback', async () => { let calls = 0; const result = await fetchGeminiWithFallback({ apiKey: 'x', body: {}, fetchFn: async () => { calls += 1; return fail(400); }, sleep: async () => {} }); assert.equal(calls, 1); assert.equal(result.response.status, 400); });

test('404 model falls back to next model', async () => { let calls = 0; const result = await fetchGeminiWithFallback({ apiKey: 'x', body: {}, fetchFn: async () => { calls += 1; return calls === 1 ? fail(404) : ok('Hello!'); }, sleep: async () => {} }); assert.equal(result.response.status, 200); assert.equal(result.model, 'gemini-2.5-flash-lite'); });
