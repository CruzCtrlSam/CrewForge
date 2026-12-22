export function requireSafety(user, member, company) {
  const meta = user?.app_metadata;
  const owner = meta?.is_owner === true && company === "VALOR";
  // Platform owners can be provisioned outside the company member directory.
  // An explicit membership, if present, must still be active and match.
  if (owner && user?.id && meta.company_code === company && member === null) return;
  const safety = !meta?.is_owner && meta?.role === "Safety" && member?.role === "Safety";
  if (!user?.id || (!owner && !safety) || !company || meta?.company_code !== company ||
      member?.user_id !== user.id || member.active !== true || member.company_code !== company) {
    throw Error("Forbidden");
  }
}
export function check(ok) {
  if (!ok) throw Error("Invalid request");
}
function address(raw) {
  check(typeof raw === "string" && raw.length <= 254 &&
    /^[a-z0-9_+'%-]+(?:\.[a-z0-9_+'%-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(raw));
  return raw.toLowerCase();
}
export function recipients(input,company) {
  const result = {};
  const all = new Set();
  for (const field of ["to","cc","bcc"]) {
    check(Array.isArray(input[field]));
    result[field] = input[field].map(value => {
      const email = address(value);
      check(!all.has(email));
      all.add(email);
      return email;
    });
  }
  check(result.to.length && all.size <= 50);
  const external = [...all].filter(email => company !== "VALOR" ||
    !["valorsteelco.com","reliablerebar.com"].includes(email.split("@")[1]));
  return {result,external};
}
export function contact(c) {
  check(typeof c.name === "string" && c.name.trim() && c.name.length <= 120);
  check(["work","personal"].includes(c.preferred) && c[c.preferred]);
  check(Array.isArray(c.groups) && c.groups.length <= 30 && c.groups.every(g=>typeof g==="string" && g.length<=60));
  check(!c.employee || typeof c.employee==="string" && c.employee.length < 300);
  return {name:c.name.trim(),employee:c.employee||null,groups:c.groups,preferred:c.preferred,
    work:c.work ? address(c.work) : "",personal:c.personal ? address(c.personal) : ""};
}
export function supporting(files, ids) {
  check(Array.isArray(ids) && ids.length <= 12 && new Set(ids).size === ids.length);
  let size = 0;
  return ids.map(id => {
    const file = files.find(f=>f.id===id);
    const match = /^data:(image\/(?:jpeg|png|webp|heic)|application\/pdf);base64,([\w+/=]+)$/i.exec(file?.dataUrl||"");
    check(match && (size+=match[2].length)<=24000000);
    const ext = match[1].split("/")[1].toLowerCase();
    return {filename:file.name.replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,90)+"."+ext,content:match[2]};
  });
}
