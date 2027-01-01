const EVENTS = new Set(["visit", "tap", "copy-install", "copy-ai"]);

/** Adds one to today's total for an event. Nothing about the visitor is stored. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/count") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
    if (request.headers.get("Origin") !== url.origin) return new Response(null, { status: 403 });
    const event = url.searchParams.get("event");
    if (!EVENTS.has(event)) return new Response(null, { status: 400 });
    await env.DB.prepare(
      "INSERT INTO daily (day, event, total) VALUES (date('now'), ?, 1) ON CONFLICT (day, event) DO UPDATE SET total = total + 1",
    )
      .bind(event)
      .run();
    return new Response(null, { status: 204 });
  },
};
