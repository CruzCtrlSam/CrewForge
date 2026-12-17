// Supabase Edge Function: notify-safety-report
// Fired by a Database Webhook on INSERT into public.worker_safety_inbox.
// Emails the company's Safety + Admin members (and the chosen foreman) via Resend,
// with the report's Priority in the subject line.
//
// Required function secrets:
//   RESEND_API_KEY        - from resend.com
//   SAFETY_FROM_EMAIL     - e.g. "CrewForge Safety <safety@crewforgeapp.com>" (verified Resend domain)
//   APP_URL               - optional, defaults to https://crewforgeapp.com
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.

import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const FROM_EMAIL = Deno.env.get("SAFETY_FROM_EMAIL") ?? "CrewForge Safety <safety@crewforgeapp.com>";
const APP_URL = Deno.env.get("APP_URL") ?? "https://crewforgeapp.com";

const KIND_LABELS: Record<string, string> = {
  "near-miss": "Near Miss",
  "accident": "Incident",
  "shop-inspection": "Shop Inspection",
  "field-audit": "Field Audit",
};
const PRIORITY_COLORS: Record<string, string> = { HIGH: "#b91c1c", MEDIUM: "#b45309", LOW: "#15803d" };
const PRIORITY_EMOJI: Record<string, string> = { HIGH: "🔴", MEDIUM: "🟡", LOW: "🟢" };
const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const row = body?.record ?? body;
    if (!row?.company_code || !row?.report) return new Response("ignored", { status: 200 });

    const report = (row.report ?? {}) as Record<string, unknown>;
    const supa = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: members, error } = await supa
      .from("company_members")
      .select("email, role, display_name")
      .eq("company_code", row.company_code)
      .eq("active", true);
    if (error) return new Response(`lookup failed: ${error.message}`, { status: 500 });

    const list = members ?? [];
    const recipients = new Set<string>(
      list.filter((m) => m.role === "Safety" || m.role === "Admin").map((m) => m.email),
    );
    const foreman = String(report.foreman ?? "");
    if (foreman) {
      const match = list.find((m) => m.role === "Foreman" && m.display_name === foreman);
      if (match?.email) recipients.add(match.email);
    }
    if (recipients.size === 0) return new Response("no recipients", { status: 200 });

    const priority = String(report.priority ?? "").toUpperCase();
    const pColor = PRIORITY_COLORS[priority] ?? "#475569";
    const kindLabel = KIND_LABELS[row.kind] ?? row.kind;
    const subject = `${PRIORITY_EMOJI[priority] ?? "⚪"} [${priority || "—"}] ${kindLabel} · ${report.location ?? row.area}`;

    const rows: [string, string][] = [
      ["Priority", priority || "—"],
      ["Type", kindLabel],
      ["Submitted by", String(report.reporter ?? "")],
      ["Foreman", foreman],
      ["Location", String(report.location ?? "")],
      ["Department", String(report.department ?? row.area ?? "")],
      ["Date", String(report.date ?? "")],
      ["Time", String(report.time ?? "")],
      ["Person involved", String(report.involved ?? "")],
      ["Type of incident", String(report.incidentType ?? "")],
      ["Injury or impact", String(report.impact ?? "")],
      ["Findings / notes", String(report.followUp ?? "")],
    ].filter(([, v]) => v);

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;color:#111827">
        <p style="margin:0 0 12px">
          <span style="background:${pColor};color:#fff;font-weight:800;border-radius:6px;padding:3px 10px">${esc(priority || "—")} PRIORITY</span>
        </p>
        <h2 style="margin:0 0 10px">${esc(kindLabel)} — ${esc(report.location ?? "")}</h2>
        <table style="border-collapse:collapse;width:100%">
          ${rows.map(([k, v]) =>
            `<tr><td style="padding:4px 8px;font-weight:700;color:#334155;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 8px">${esc(v)}</td></tr>`).join("")}
        </table>
        <p style="margin:16px 0 0">
          <a href="${esc(APP_URL)}" style="color:#1d4ed8;font-weight:700">Open CrewForge Safety Inbox</a>
          &middot; Reference ${esc(row.id)}
        </p>
      </div>`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM_EMAIL, to: [...recipients], subject, html }),
    });
    if (!res.ok) return new Response(`email failed: ${await res.text()}`, { status: 500 });
    return new Response("sent", { status: 200 });
  } catch (e) {
    return new Response(`error: ${e}`, { status: 500 });
  }
});
