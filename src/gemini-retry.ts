export const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'] as const;
export const RETRYABLE_GEMINI_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
export function geminiBackoffMs(attempt: number, random = Math.random): number {
  const base = Math.min(4000, 400 * 2 ** Math.max(0, attempt));
  return Math.round(base + random() * 250);
}
export type GeminiAttempt = { model: string; status: number };
export async function fetchGeminiWithFallback(options: {
  apiKey: string;
  body: unknown;
  fetchFn?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  models?: readonly string[];
  attemptsPerModel?: number;
}): Promise<{ response: Response; model: string; attempts: GeminiAttempt[] }> {
  const fetchFn = options.fetchFn ?? fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const models = options.models?.length ? options.models : GEMINI_MODELS;
  const attemptsPerModel = Math.max(1, options.attemptsPerModel ?? 2);
  const attempts: GeminiAttempt[] = [];
  let lastResponse: Response | null = null;
  let lastModel = models[0];
  for (const model of models) {
    for (let attempt = 0; attempt < attemptsPerModel; attempt += 1) {
      lastModel = model;
      try {
        const response = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.apiKey },
          body: JSON.stringify(options.body),
        });
        attempts.push({ model, status: response.status });
        if (response.ok) return { response, model, attempts };
        if (response.status === 404) { lastResponse = response; break; }
        if (!RETRYABLE_GEMINI_STATUS.has(response.status)) return { response, model, attempts };
        lastResponse = response;
      } catch {
        attempts.push({ model, status: 0 });
        lastResponse = null;
      }
      const isLast = model === models[models.length - 1] && attempt === attemptsPerModel - 1;
      if (!isLast) await sleep(geminiBackoffMs(attempts.length - 1));
    }
  }
  return { response: lastResponse ?? new Response(JSON.stringify({ error: { message: 'Gemini unavailable' } }), { status: 503, headers: { 'Content-Type': 'application/json' } }), model: lastModel, attempts };
}
