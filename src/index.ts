import type {
  D1Database,
  Fetcher,
  R2Bucket,
  Request as CfRequest,
  Response as CfResponse,
} from '@cloudflare/workers-types';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MERCADOPAGO_ACCESS_TOKEN: string;
  FIREBASE_API_KEY?: string;
  FOX_ASSETS?: R2Bucket;
  FOX_ALLOWED_ORIGINS?: string;
}

export default {
  async fetch(request: CfRequest, env: Env): Promise<Response | CfResponse> {
    const url = new URL(request.url);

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


    if (url.pathname === "/api/mascots/fox/model.glb") {
      const origin = request.headers.get("Origin");
      const allowedOrigins = [
        "https://localhost",
        ...(env.FOX_ALLOWED_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean),
      ];
      const originAllowed = !origin || origin === url.origin || allowedOrigins.includes(origin);
      if (!originAllowed) return Response.json({ success: false, error: "Origem não autorizada." }, { status: 403 });

      if (request.method === "OPTIONS") {
        if (!origin) return new Response(null, { status: 400 });
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "Authorization, Content-Type",
            "Access-Control-Max-Age": "600",
            Vary: "Origin",
          },
        });
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return Response.json({ success: false, error: "Método não permitido." }, { status: 405 });
      }
      if (!env.FIREBASE_API_KEY || !env.FOX_ASSETS) {
        return Response.json({ success: false, error: "Modelo 3D ainda não configurado." }, { status: 503 });
      }

      const bearer = request.headers.get("Authorization") || "";
      const tokenMatch = bearer.match(/^Bearer\\s+(.+)$/i);
      if (!tokenMatch) return Response.json({ success: false, error: "Acesso não autorizado." }, { status: 401 });

      try {
        const identityResponse = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken: tokenMatch[1] }),
          }
        );
        if (!identityResponse.ok) return Response.json({ success: false, error: "Sessão inválida." }, { status: 401 });
        const identity = await identityResponse.json() as {
          users?: Array<{ localId?: string; email?: string; emailVerified?: boolean; disabled?: boolean }>;
        };
        const user = identity.users?.[0];
        if (!user?.localId || user.emailVerified !== true || user.disabled === true) {
          return Response.json({ success: false, error: "Conta não autorizada." }, { status: 403 });
        }

        const profileUrl = `https://firestore.googleapis.com/v1/projects/quadratic-infinity-zskhn/databases/ai-studio-00310001-4a99-4660-ba34-a302c66dfd24/documents/users/${encodeURIComponent(user.localId)}`;
        const profileResponse = await fetch(profileUrl, {
          headers: { Authorization: `Bearer ${tokenMatch[1]}` },
        });
        if (!profileResponse.ok) return Response.json({ success: false, error: "Perfil não aprovado." }, { status: 403 });
        const profile = await profileResponse.json() as {
          fields?: {
            uid?: { stringValue?: string };
            status?: { stringValue?: string };
            role?: { stringValue?: string };
          };
        };
        const fields = profile.fields;
        const role = fields?.role?.stringValue;
        const approved = fields?.status?.stringValue === "approved";
        const allowedRole = role === "admin" || role === "professional" ||
          (user.email || "").trim().toLowerCase() === "andremarcos.am11@gmail.com";
        if (fields?.uid?.stringValue !== user.localId || !approved || !allowedRole) {
          return Response.json({ success: false, error: "Perfil não aprovado." }, { status: 403 });
        }

        const object = await env.FOX_ASSETS.get("fox/raposa_exploradora.glb");
        if (!object) return Response.json({ success: false, error: "Modelo 3D não publicado." }, { status: 404 });
        const headers = new Headers();
        object.writeHttpMetadata(headers as unknown as import('@cloudflare/workers-types').Headers);
        headers.set("Content-Type", "model/gltf-binary");
        headers.set("Content-Length", String(object.size));
        headers.set("ETag", object.httpEtag);
        headers.set("Cache-Control", "private, no-store");
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("Content-Disposition", 'inline; filename="raposa_exploradora.glb"');
        if (origin) {
          headers.set("Access-Control-Allow-Origin", origin);
          headers.set("Vary", "Origin");
        }
        return new Response(request.method === "HEAD" ? null : (object.body as unknown as BodyInit), { status: 200, headers });
      } catch {
        return Response.json({ success: false, error: "Não foi possível validar o acesso ao modelo." }, { status: 502 });
      }
    }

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
          { success: false, error: "Erro ao consultar planos." },
          { status: 500 }
        );
      }
    }

    const assetResponse = await env.ASSETS.fetch(request);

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