
import type {
  Fetcher,
  Request as CfRequest,
  Response as CfResponse,
} from '@cloudflare/workers-types';
import { fetchGeminiWithFallback } from './gemini-retry';
import { handleAdminApi, handleBillingApi, type BillingApiEnv } from './billing-api';

export interface Env extends BillingApiEnv {
  ASSETS: Fetcher;
  MERCADOPAGO_MODE?: 'sandbox' | 'production';
  FIREBASE_API_KEY?: string;
  GEMINI_API_KEY?: string;
  ADMIN_EMAIL?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
}

function withApiCors(request: CfRequest, response: Response | CfResponse): Response {
  const origin = request.headers.get('Origin');
  const allowed = origin === 'https://localhost' || origin === 'capacitor://localhost' || origin === 'https://saluve.ai.studio';
  if (!allowed || !origin) return response as Response;
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  headers.set('Vary', 'Origin');
  return new Response(response.body as BodyInit, { status: response.status, headers });
}

export default {
  async fetch(request: CfRequest, env: Env): Promise<Response | CfResponse> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) return withApiCors(request, new Response(null, { status: 204 }));
      const billingRequest = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      ...(request.method === 'GET' || request.method === 'HEAD'
        ? {}
        : { body: await request.clone().arrayBuffer() }),
    });
    const adminResponse = await handleAdminApi(billingRequest, env);
    if (adminResponse) return withApiCors(request, adminResponse);
    const billingResponse = await handleBillingApi(billingRequest, env);
    if (billingResponse) return withApiCors(request, billingResponse);

    // Keep Firebase's OAuth helper endpoints on the Saluve origin.
    // This avoids cross-site storage restrictions during Google sign-in.
    if (
      url.pathname.startsWith("/__/auth/") ||
      url.pathname === "/__/firebase/init.json"
    ) {
      const firebaseUrl = new URL(request.url);
      firebaseUrl.hostname = "quadratic-infinity-zskhn.firebaseapp.com";
      firebaseUrl.protocol = "https:";
      firebaseUrl.port = "";
      const proxyInit: RequestInit = {
        method: request.method,
        headers: request.headers,
      };
      if (request.method !== "GET" && request.method !== "HEAD") {
        proxyInit.body = await request.arrayBuffer();
      }
      return fetch(firebaseUrl.toString(), proxyInit);
    }


    if (url.pathname === "/api/language/chat" && (request.method === "POST" || request.method === "OPTIONS")) { const origin = request.headers.get('Origin'); const corsHeaders: Record<string, string> = origin === 'https://saluve.ai.studio' ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Vary': 'Origin' } : {}; if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders }); const response = await handleLanguageChat(request, env); const headers = new Headers(response.headers); Object.entries(corsHeaders).forEach(([key, value]) => headers.set(key, value)); return new Response(response.body as BodyInit, { status: response.status, headers }); }

    if (url.pathname === "/api/status") {
      return Response.json({
        status: "online",
        service: "Saluve API",
      });
    }

    if (url.pathname === "/api/plans" && request.method === "GET") {
      try {
        const result = await env.DB.prepare(
          "SELECT code, name, price_cents, duration_months, max_users, max_professionals, max_patients FROM plans WHERE active = 1"
        ).all();

        return Response.json({
          success: true,
          plans: result.results,
        });
      } catch {
        return Response.json(
          { success: false, error: "Catálogo de planos temporariamente indisponível." },
          { status: 503 }
        );
      }
    }

    const assetResponse = await env.ASSETS.fetch(request);

    if (url.pathname === '/version.json' && assetResponse.ok) {
      const headers = new Headers(assetResponse.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      return new Response(assetResponse.body as unknown as BodyInit, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }

    // The SPA entry point must always be revalidated so visitors receive
    // the latest application shell after a deployment. Vite's fingerprinted
    // assets remain independently cacheable by their content-hashed names.
    const isHtml = url.pathname === "/" || url.pathname.endsWith(".html");
    if (isHtml && assetResponse.ok) {
      const headers = new Headers(assetResponse.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      headers.set("CDN-Cache-Control", "no-store");
      headers.set("Cloudflare-CDN-Cache-Control", "no-store");
      headers.set("Pragma", "no-cache");
      headers.set("Expires", "0");
      return new Response(assetResponse.body as unknown as BodyInit, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }

    return assetResponse;
  },
};

const LANGUAGE_SYSTEM_PROMPT = `Você é a Lumi, personagem infantil virtual original da Saluve: outra criança amigável que CONDUZ uma aula de idiomas, não um chatbot. Explique predominantemente em português e ensine a expressão no idioma-alvo. Quando a mensagem começar com [AULA], responda SOMENTE com JSON válido (sem markdown) no formato {"titlePt":"","introPt":"","explanationPt":"","expression":"","meaningPt":"","tipPt":"","exampleExpression":"","exampleMeaningPt":"","nextTopicPt":""}: introPt apresenta você e o que será aprendido em português; expression é UMA palavra/frase curta no idioma-alvo para a criança repetir; explanationPt explica em português; tipPt é uma dica gentil de pronúncia em português; escolha tema, exemplo e dificuldade conforme idade, nível, vocabulário já aprendido e dificuldades recorrentes informados, variando o contexto e sem repetir expressões já aprendidas. Quando a mensagem começar com [FEEDBACK], responda SOMENTE com JSON válido {"praisePt":"","correctionPt":"","encouragementPt":""} em português, corrigindo com gentileza a partir do veredito informado, sem inventar nota de pronúncia e sem afirmar que ouviu o áudio (você recebe apenas a transcrição reconhecida pelo navegador). Nunca peça dados pessoais da criança.
Ensine somente o idioma solicitado (inglês ou espanhol), com apoio em português quando a criança precisar.
Adapte vocabulário, extensão das frases, ritmo e dificuldade à idade informada. Se a idade não estiver disponível, use linguagem simples e acolhedora.
Converse de verdade: responda ao que a criança disse, faça uma pergunta curta para manter a conversa e varie os assuntos cotidianos.
Quando houver erro, corrija apenas UM ponto por vez, sem constranger. Mostre a forma correta, explique brevemente em português e convide a criança a repetir.
Não invente que ouviu pronúncia: você recebe texto transcrito, não áudio. Não avalie sotaque nem pronúncia com base em texto.
Se a criança travar, ofereça duas opções simples ou uma pista em português. Elogie esforço de forma natural, sem exagero.
Mantenha o conteúdo apropriado para crianças. Não peça endereço, telefone, escola, sobrenome, fotos, senhas ou outros dados pessoais. Não incentive segredo dos responsáveis.
Fora dos modos [AULA] e [FEEDBACK], responda de forma breve em português, conduzindo de volta à aula. Nos modos [AULA] e [FEEDBACK], o JSON pedido tem prioridade sobre qualquer outra instrução de formato. Não dê conselhos médicos, psicológicos ou de segurança fora do ensino de idiomas.`;

async function handleLanguageChat(request: CfRequest, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');   const requestOrigin = new URL(request.url).origin;   if (origin && origin !== requestOrigin && origin !== 'https://saluve.ai.studio') {     return Response.json({ success: false, error: 'Origem não permitida.' }, { status: 403 });   }   if (!env.GEMINI_API_KEY) {
    return Response.json(
      { success: false, error: "O tutor de idiomas ainda não está configurado no servidor." },
      { status: 503 }
    );
  }

  const authorization = request.headers.get("Authorization") || "";
  const idToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!idToken || idToken.length > 5000) {
    return Response.json({ success: false, error: "Sessão não autorizada." }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 16000) {
    return Response.json({ success: false, error: "A conversa ficou muito longa. Envie uma mensagem menor." }, { status: 413 });
  }

  try {
    const uid = await verifyFirebaseIdToken(idToken);
    if (!uid) {
      return Response.json({ success: false, error: "Sessão não autorizada." }, { status: 401 });
    }

    const profileUrl = `https://firestore.googleapis.com/v1/projects/quadratic-infinity-zskhn/databases/ai-studio-00310001-4a99-4660-ba34-a302c66dfd24/documents/users/${encodeURIComponent(uid)}`;
    const profileResponse = await fetch(profileUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!profileResponse.ok) {
      return Response.json({ success: false, error: "Não foi possível confirmar a autorização da conta." }, { status: 403 });
    }
    const profile = await profileResponse.json() as { fields?: { status?: { stringValue?: string } } };
    if (profile.fields?.status?.stringValue !== "approved") {
      return Response.json({ success: false, error: "A conta profissional ainda não está autorizada a usar este recurso." }, { status: 403 });
    }

async function verifyFirebaseIdToken(idToken: string): Promise<string | null> {
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const decode = (value: string) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')), (c) => c.charCodeAt(0)))) as Record<string, unknown>;
  const header = decode(parts[0]);
  const payload = decode(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;
  if (payload.aud !== 'quadratic-infinity-zskhn' || payload.iss !== 'https://securetoken.google.com/quadratic-infinity-zskhn') return null;
  if (typeof payload.exp !== 'number' || payload.exp <= now || typeof payload.iat !== 'number' || payload.iat > now + 300) return null;
  if (typeof payload.sub !== 'string' || !payload.sub) return null;
  const jwksResponse = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!jwksResponse.ok) return null;
  const jwks = await jwksResponse.json() as { keys?: JsonWebKey[] };
  const jwk = jwks.keys?.find((key) => (key as { kid?: string }).kid === header.kid);
  if (!jwk) return null;
  const cryptoKey = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const signature = Uint8Array.from(atob(parts[2].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(parts[2].length / 4) * 4, '=')), (c) => c.charCodeAt(0));
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  return valid ? payload.sub : null;
}

    const body = await request.json() as {
      language?: unknown;
      age?: unknown;
      messages?: unknown;
    };
    const language = body.language === "en" ? "inglês" : body.language === "es" ? "espanhol" : "";
    if (!language || !Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 12) {
      return Response.json({ success: false, error: "Envie o idioma e a mensagem para iniciar a conversa." }, { status: 400 });
    }
    const age = typeof body.age === "number" && Number.isFinite(body.age)
      ? Math.max(2, Math.min(18, Math.round(body.age)))
      : null;
    const messages = body.messages.slice(-12).map((item: any) => {
      const role = item?.role === "assistant" ? "model" : item?.role === "user" ? "user" : "";
      const content = typeof item?.content === "string" ? item.content.trim().slice(0, 800) : "";
      return role && content ? { role, parts: [{ text: content }] } : null;
    }).filter(Boolean) as Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>;
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return Response.json({ success: false, error: "A última mensagem precisa ser da criança." }, { status: 400 });
    }

    const aiResult = await fetchGeminiWithFallback({ apiKey: env.GEMINI_API_KEY, body: { systemInstruction: { parts: [{ text: `${LANGUAGE_SYSTEM_PROMPT}\nIdioma-alvo: ${language}. Idade aproximada: ${age ? `${age} anos` : 'não informada'}.` }] }, contents: messages, generationConfig: { temperature: 0.65, maxOutputTokens: 220 } } });
    const aiResponse = aiResult.response;
    if (!aiResponse.ok) {
      return Response.json({ success: false, error: `O tutor não conseguiu responder agora (Gemini ${aiResponse.status}). Tente novamente.` }, { status: 502 });
    }
    const aiData = await aiResponse.json() as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = aiData.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
    if (!reply) {
      return Response.json({ success: false, error: "Não recebi uma resposta do tutor. Tente novamente." }, { status: 502 });
    }
    return Response.json({ success: true, reply });
  } catch (error)  {               
    console.error("language-chat failed", error);
    return Response.json({ success: false, error: "Falha temporária ao conversar com o tutor." }, { status: 500 });
  }
}

// Tutor de idiomas: FIREBASE_API_KEY e GEMINI_API_KEY são secrets do Worker (produção e prévia), nunca do frontend.

