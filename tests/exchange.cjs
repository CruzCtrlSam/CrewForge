const { PGlite } = require("@electric-sql/pglite"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
async function fixture() {
  const db = new PGlite();
  const source = fs.readFileSync("tests/installation-db.cjs", "utf8");
  const schema = source
    .split("await db.exec(`")[1]
    .split("`);")[0]
    .replaceAll("DEMO", "VALOR");
  await db.exec(schema + " create schema installation_private;");
  const ids = Array.from(
    { length: 7 },
    (_, i) => "00000000-0000-4000-8000-00000000000" + i,
  );
  for (const [i, role] of [
    "Foreman",
    "Safety",
    "Management",
    "Foreman",
    "Foreman",
    "Foreman",
    "Admin",
  ].entries()) {
    const company = i === 3 ? "SECOND" : "VALOR";
    await db.query("insert into auth.users values ($1,$2,null,null)", [
      ids[i],
      {
        role,
        area: i === 4 ? "skids" : "rebarInstall",
        employee_name: "Demo Lead",
        company_code: company,
        job_ids: ["jobA"],
        is_owner: i === 6,
      },
    ]);
    await db.query("insert into company_members values($1,$2,$3,$4,$5)", [
      ids[i],
      company,
      role,
      "Test " + i,
      i !== 5,
    ]);
  }
  await db.exec(
    fs.readFileSync(
      "supabase/migrations/20261230120000_installation_exchange.sql",
      "utf8",
    ),
  );
  if (process.env.ORIGINALS)
    await db.exec(
      require("child_process").execFileSync(
        "python3",
        ["tests/private-originals.py", process.env.ORIGINALS],
        { encoding: "utf8", maxBuffer: 3e6 },
      ),
    );
  const run = (i, req, role = "authenticated") =>
    db.transaction(async (tx) => {
      await tx.exec(
        "set local role " + role + ";set local fixture.uid='" + ids[i] + "'",
      );
      return (
        await tx.query("select public.installation_exchange_v1($1) r", [
          { company: "VALOR", job: "jobA", ...req },
        ])
      ).rows[0].r;
    });
  return { db, run };
}
module.exports = fixture;
if (require.main === module)
  (async () => {
    const { db, run } = await fixture();
    const req = {
      op: "upload",
      kind: "official",
      id: crypto.randomUUID(),
      category: "SSSP",
      filename: "file.pdf",
      previous: 0,
      bytes: Buffer.from("%PDF-1.4 synthetic").toString("base64"),
    };
    for (const i of [2, 3, 4, 5]) await assert.rejects(run(i, { op: "list" }));
    await assert.rejects(run(0, { op: "list" }, "anon"));
    await assert.rejects(run(0, req));
    await assert.rejects(run(0, { ...req, job: "jobB", kind: "incoming" }));
    await assert.rejects(run(1, { ...req, job: "skids" }));
    for (const bad of [
      { filename: "../x.pdf" },
      { filename: "x.png" },
      { bytes: Buffer.alloc(8388609).toString("base64") },
    ])
      await assert.rejects(run(1, { ...req, ...bad }));
    await run(6, req);
    const read = { op: "read", id: req.id };
    assert.equal((await run(0, read)).bytes, req.bytes);
    await assert.rejects(run(3, read));
    await assert.rejects(run(0, { ...read, job: "jobB" }));
    await assert.rejects(run(1, { ...req, id: crypto.randomUUID() }));
    await run(1, { ...req, id: crypto.randomUUID(), previous: 1 });
    await assert.rejects(run(0, read));
    assert.equal((await run(1, read)).bytes, req.bytes);
    await run(0, { ...req, id: crypto.randomUUID(), kind: "incoming" });
    assert.equal((await run(1, { op: "list" })).length, 3);
    if (process.env.ORIGINALS)
      for (const kind of ["fire-en", "fire-es", "sling", "hot", "trailer"]) {
        const file = await run(0, { op: "template", kind });
        assert.deepEqual(
          Buffer.from(file.bytes, "base64"),
          fs.readFileSync(process.env.ORIGINALS + "/" + file.name),
        );
      }
    const form = {
      op: "submit",
      kind: "trailer",
      id: crypto.randomUUID(),
      payload: {
        date: "2026-12-30",
        asset: "Test",
        type: "Trailer",
        location: "Demo",
        inspector: "Test",
        lang: "es",
        checks: Array.from({ length: 12 }, () => ({ answer: "Pass" })),
      },
    };
    form.payload.checks[0].answer = "Fail";
    await assert.rejects(run(0, form));
    Object.assign(form.payload.checks[0], {
      note: "Falla",
      action: "Retirado",
    });
    await run(0, form);
    await assert.rejects(run(0, { ...form, id: crypto.randomUUID() }));
    await assert.rejects(run(3, { op: "read", id: form.id }));
    await assert.rejects(run(0, { op: "seen", id: form.id }));
    await assert.rejects(
      db.exec(
        "set role authenticated; select content from installation_private.field_items",
      ),
    );
    await db.close();
    console.log(
      "Exchange access, revisions, limits and private downloads passed",
    );
  })().catch((e) => {
    console.error(e.message, e.where);
    process.exit(1);
  });
