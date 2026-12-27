import type {
  D1Database,
  Fetcher,
  Request as CfRequest,
  Response as CfResponse,
} from '@cloudflare/workers-types';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MERCADOPAGO_ACCESS_TOKEN: string;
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