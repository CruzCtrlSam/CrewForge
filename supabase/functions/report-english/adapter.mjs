// A provider receives only one allowlisted text value, never the report envelope.
export function azure(key, region, request = fetch) {
  return async text => {
    if (!key || !region || !text || text.length > 3000 ||
        /@|https?:\/\/|(?:\d[ ()+.-]*){7}/i.test(text)) throw Error("Manual review required");
    const res = await request("https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=en", {
      method:"POST", redirect:"error", signal:AbortSignal.timeout(6500),
      headers:{"Content-Type":"application/json","Ocp-Apim-Subscription-Key":key,"Ocp-Apim-Subscription-Region":region},
      body:JSON.stringify([{Text:text}])
    });
    if (!res.ok) throw Error("Translation unavailable");
    const [item] = await res.json();
    const {language, score} = item.detectedLanguage;
    if (!(score >= .85) || !["es","en"].includes(language)) throw Error("Language uncertain");
    if (language === "en") return {language, text:null};
    const english = item.translations.find(t => t.to === "en")?.text;
    if (typeof english !== "string" || !english.trim() || english.length > 9000 ||
        String(text.match(/\d+/g)) !== String(english.match(/\d+/g))) throw Error("Review required");
    return {language, text:english};
  };
}

export async function processOne(rpc, company, translate) {
  if (!company || !translate) return "disabled";
  const job = await rpc("claim_report_english",{p_company:company});
  if (!job) return "idle";
  let result;
  try { result = await translate(job.text); } catch { result = {language:null,text:null}; }
  await rpc("finish_report_english",{p_lease:job.lease,p_language:result.language,p_text:result.text});
  return result.language ? "completed" : "untranslated";
}
