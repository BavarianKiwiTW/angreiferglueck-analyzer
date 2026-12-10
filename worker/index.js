const MAX_IDS = 25;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "*";
    const headers = {
      "Access-Control-Allow-Origin": allowed === "*" ? "*" : allowed,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };

    if (request.method === "OPTIONS") return new Response(null, { headers });

    const url = new URL(request.url);
    if (url.pathname !== "/api/analyze" || request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
    }
    if (allowed !== "*" && origin !== allowed) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), { status: 403, headers });
    }

    try {
      const body = await request.json();
      const world = String(body.world || "").trim().toLowerCase();
      if (!/^de\d+$/.test(world)) {
        return new Response(JSON.stringify({ error: "Ungültige Welt. Erlaubt sind deutsche Welten wie de258." }), { status: 400, headers });
      }
      const WORLD = `https://${world}.die-staemme.de`;
      const ids = [...new Set(body.ids || [])].slice(0, MAX_IDS);

      const reports = await Promise.all(ids.map(async id => {
        if (!/^[a-f0-9]{16,64}$/i.test(id)) return null;
        const response = await fetch(`${WORLD}/public_report/${id}`);
        if (!response.ok) return null;

        const html = await response.text();
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/\s+/g, " ");

        const luckMatch = text.match(/Angreiferglück\s*:?\s*([+-]?\d+(?:[.,]\d+)?)\s*%/i);
        if (!luckMatch) return null;

        const attacker = text.match(/(?:^|\s)Angreifer\s*:\s*([^:]+?)\s+(?:Herkunft|Dorf)\s*:/i);
        const defender = text.match(/\bVerteidiger\s*:\s*([^:]+?)\s+(?:Ziel|Dorf)\s*:/i);
        const date = text.match(/\b(\d{1,2}\.\d{1,2}\.\d{2,4})\b/);

        return {
          id,
          luck: Number(luckMatch[1].replace(",", ".")),
          attacker: attacker?.[1]?.trim() || "Unbekannt",
          defender: defender?.[1]?.trim() || "Unbekannt",
          date: date?.[1] || "Unbekannt"
        };
      }));

      return new Response(JSON.stringify({ reports: reports.filter(Boolean) }), { headers });
    } catch (error) {
      return new Response(JSON.stringify({ error: "Request failed", detail: String(error) }), { status: 400, headers });
    }
  }
};
