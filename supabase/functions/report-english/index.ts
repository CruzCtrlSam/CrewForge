import { azure, processOne } from "./adapter.mjs";

const env = (key:string) => Deno.env.get(key) || "";
async function rpc(name:string, body:object) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(env("SUPABASE_URL") + "/rest/v1/rpc/" + name, {
    method:"POST", signal:AbortSignal.timeout(4000), redirect:"error",
    headers:{apikey:key, Authorization:"Bearer " + key, "Content-Type":"application/json"},
    body:JSON.stringify(body)
  });
  if (!response.ok) throw Error("Queue unavailable");
  return response.json();
}
Deno.serve(async req => {
  const secret = env("REPORT_EN_CRON_SECRET");
  if (req.method !== "POST" || secret.length < 32 || req.headers.get("x-cron-secret") !== secret)
    return new Response(null,{status:403});
  const since = Date.parse(env("REPORT_EN_APPROVED_FROM"));
  if (!Number.isFinite(since) || since > Date.now()) return new Response(null,{status:204});
  if (env("REPORT_EN_APPROVED_PROVIDER") !== "azure" || !env("REPORT_EN_AZURE_KEY") || !env("REPORT_EN_REGION"))
    return new Response(null,{status:204});
  try {
    return new Response(await processOne((name:string, args:object) => rpc(name, name === "claim_report_english" ? {...args,p_since:new Date(since).toISOString()} : args), env("REPORT_EN_COMPANY"), azure(env("REPORT_EN_AZURE_KEY"),env("REPORT_EN_REGION"))));
  } catch { return new Response(null,{status:503}); }
});
