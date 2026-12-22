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
        database: "connected",
      });
    }

    return env.ASSETS.fetch(request);
  },
};