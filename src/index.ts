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
        redirect: request.redirect,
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

    return env.ASSETS.fetch(request);
  },
};