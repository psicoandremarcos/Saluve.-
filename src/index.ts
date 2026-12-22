export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MERCADOPAGO_ACCESS_TOKEN: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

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