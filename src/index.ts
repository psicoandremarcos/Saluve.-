import type { D1Database, Fetcher, R2Bucket } from '@cloudflare/workers-types';

const FIREBASE_PROJECT_ID = 'quadratic-infinity-zskhn';
const FIRESTORE_DATABASE_ID = 'ai-studio-00310001-4a99-4660-ba34-a302c66dfd24';
const FOX_MODEL_KEY = 'fox/raposa_exploradora.glb';
const MAIN_ADMIN_EMAIL = 'andremarcos.am11@gmail.com';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MERCADOPAGO_ACCESS_TOKEN: string;
  FIREBASE_API_KEY?: string;
  FOX_ASSETS?: R2Bucket;
  FOX_ALLOWED_ORIGINS?: string;
}

function jsonError(message: string, status: number): Response {
  return Response.json({ success: false, error: message }, { status });
}

async function authorizeApprovedUser(request: Request, env: Env): Promise<boolean> {
  const authorization = request.headers.get('Authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !env.FIREBASE_API_KEY) return false;

  const idToken = match[1];
  try {
    // Firebase Identity Toolkit validates the ID token before we trust its identity.
    // Revocation checks beyond Firebase Auth's lookup are not claimed here.
    const lookup = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookup.ok) return false;

    const identity = (await lookup.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean; disabled?: boolean }>;
    };
    const user = identity.users?.[0];
    if (!user?.localId || user.emailVerified !== true || user.disabled === true) return false;

    const profileUrl = new URL(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/users/${encodeURIComponent(user.localId)}`
    );
    const profileResponse = await fetch(profileUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!profileResponse.ok) return false;

    const profile = (await profileResponse.json()) as {
      fields?: {
        uid?: { stringValue?: string };
        email?: { stringValue?: string };
        status?: { stringValue?: string };
        role?: { stringValue?: string };
      };
    };
    const fields = profile.fields;
    if (fields?.uid?.stringValue !== user.localId) return false;

    const email = (user.email || fields.email?.stringValue || '').trim().toLowerCase();
    const isMainAdmin = email === MAIN_ADMIN_EMAIL;
    const isApproved = fields.status?.stringValue === 'approved';
    const isAdmin = fields.role?.stringValue === 'admin';

    return isApproved && (isAdmin || fields.role?.stringValue === 'professional' || isMainAdmin);
  } catch {
    return false;
  }
}

async function serveFoxModel(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonError('Método não permitido.', 405);
  }

  if (!env.FIREBASE_API_KEY || !env.FOX_ASSETS) {
    return jsonError('Modelo 3D ainda não está configurado neste ambiente.', 503);
  }

  const authorized = await authorizeApprovedUser(request, env);
  if (!authorized) return jsonError('Acesso não autorizado.', 403);

  const object = await env.FOX_ASSETS.get(FOX_MODEL_KEY);
  if (!object) return jsonError('Modelo 3D ainda não foi publicado.', 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers as unknown as import('@cloudflare/workers-types').Headers);
  headers.set('Content-Type', 'model/gltf-binary');
  headers.set('Content-Length', String(object.size));
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Disposition', 'inline; filename="raposa_exploradora.glb"');

  return new Response(request.method === 'HEAD' ? null : (object.body as unknown as BodyInit), {
    status: 200,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/mascots/fox/model.glb') {
      const origin = request.headers.get('Origin');
      const allowedOrigins = ['https://localhost', ...(env.FOX_ALLOWED_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean)];
      const originAllowed = !origin || origin === url.origin || allowedOrigins.includes(origin);
      if (!originAllowed) return jsonError('Origem não autorizada.', 403);
      if (request.method === 'OPTIONS') {
        if (!origin) return jsonError('Preflight inválido.', 400);
        return new Response(null, { status: 204, headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        }});
      }
      const response = await serveFoxModel(request, env);
      if (!origin) return response;
      const headers = new Headers(response.headers);
      headers.set('Access-Control-Allow-Origin', origin);
      headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      headers.set('Vary', 'Origin');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    if (url.pathname === '/api/status') {
      return Response.json({
        status: 'online',
        service: 'Saluve API',
      });
    }

    if (url.pathname === '/api/plans' && request.method === 'GET') {
      try {
        const result = await env.DB.prepare(
          'SELECT code, name, price_cents, duration_months, max_users, max_professionals, max_patients FROM plans WHERE active = 1'
        ).all();

        return Response.json({
          success: true,
          plans: result.results,
        });
      } catch {
        return Response.json(
          { success: false, error: 'Erro ao consultar planos.' },
          { status: 500 }
        );
      }
    }

    return (await env.ASSETS.fetch(request as unknown as import('@cloudflare/workers-types').Request)) as unknown as Response;
  },
};
