// On-demand translation for Safety: translates a worker's free-text (e.g. Spanish)
// into English using Azure AI Translator. The Azure key never reaches the browser —
// it lives only in this edge function's secrets.
//
// Secrets required (set in Supabase → Edge Functions → translate-report → Secrets):
//   AZURE_TRANSLATOR_KEY     = KEY 1 from the Azure Translator resource
//   AZURE_TRANSLATOR_REGION  = global   (the resource's location)
//
// Deploy:  supabase functions deploy translate-report
// The function requires a signed-in CrewForge user (JWT verified by the gateway).

const AZURE_ENDPOINT = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0";
const KEY = Deno.env.get("AZURE_TRANSLATOR_KEY") ?? "";
const REGION = Deno.env.get("AZURE_TRANSLATOR_REGION") ?? "global";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// Read app_metadata.role from the (already gateway-verified) JWT without re-verifying.
function callerRole(authHeader: string | null): { role: string; company: string } | null {
  try {
    const token = (authHeader ?? "").replace(/^Bearer\s+/i, "");
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const meta = payload.app_metadata ?? {};
    return { role: String(meta.role ?? ""), company: String(meta.company_code ?? "") };
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const caller = callerRole(req.headers.get("Authorization"));
  if (!caller || !["Safety", "Admin", "Management", "Foreman"].includes(caller.role)) {
    return json({ error: "Not authorized" }, 403);
  }
  if (!KEY) return json({ error: "Translator is not configured." }, 500);

  let text = "";
  let to = "en";
  try {
    const body = await req.json();
    text = String(body?.text ?? "").slice(0, 45000);
    if (typeof body?.to === "string" && /^[a-zA-Z-]{2,10}$/.test(body.to)) to = body.to;
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (text.trim().length < 1) return json({ error: "Nothing to translate." }, 400);

  const headers: Record<string, string> = {
    "Ocp-Apim-Subscription-Key": KEY,
    "Content-Type": "application/json",
  };
  if (REGION && REGION.toLowerCase() !== "global") headers["Ocp-Apim-Subscription-Region"] = REGION;

  try {
    const res = await fetch(`${AZURE_ENDPOINT}&to=${encodeURIComponent(to)}`, {
      method: "POST",
      headers,
      body: JSON.stringify([{ Text: text }]),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return json({ error: "Translation service error." }, 502);
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    const translation = entry?.translations?.[0]?.text ?? "";
    const detected = entry?.detectedLanguage?.language ?? "";
    if (!translation) return json({ error: "No translation returned." }, 502);
    return json({ translation, detectedLanguage: detected, to });
  } catch {
    return json({ error: "Could not reach the translation service." }, 502);
  }
});
