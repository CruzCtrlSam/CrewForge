const {PGlite}=require("@electric-sql/pglite"),fs=require("fs"),assert=require("node:assert/strict");
async function fixture(){
 const db=new PGlite();
 await db.exec(`create role anon; create role authenticated;create schema auth;
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
 create table auth.users(id uuid,raw_app_meta_data jsonb,deleted_at timestamptz,banned_until timestamptz);
 create table public.companies(code text,active boolean);
 insert into companies values('VALOR',true);
 create table public.company_members(user_id uuid,company_code text,active boolean,role text,display_name text);`);
 const id=i=>"10000000-0000-0000-0000-00000000000"+i;
 for(const [i,role] of ["Admin","Safety","Foreman","Management","Admin","Safety","Foreman"].entries()){
 const company=i===5?"OTHER":"VALOR";
 await db.query("insert into auth.users values($1,$2,null,null)",[id(i),{company_code:company,role,is_owner:i===0,area:"rebarFab"}]);
 if(i)await db.query("insert into company_members values($1,$2,$3,$4,$5)",[id(i),company,i!==6,role,"Test "+i]);
 }
 await db.exec(fs.readFileSync("supabase/migrations/20261229160000_valor_muster_drill.sql","utf8"));
 const as=async i=>db.exec("reset role;set test.uid='"+id(i)+"';set role "+(i===9?"anon":"authenticated"));
 const call=async(a,b={})=>(await db.query("select public.valor_drill($1,$2) d",[a,b])).rows[0].d;
 const scan=async(t,c)=>(await db.query("select public.valor_drill_arrival($1,$2) ok",[t,c])).rows[0].ok;
 return {db,id,as,call,scan};
}
module.exports=fixture;
if(require.main===module)(async()=>{
 const {db,id,as,call,scan}=await fixture();
 const tokens=["d548ad7a3ebf47c7a040a610684812fa","a84d9b8b71d041a9a31287f7cddd37e4"];
 const setup={site:"Fictional",kind:"Drill",shift:"Day",rows:[2,3].map(i=>({name:"Worker "+i,crew:String(i),lead:id(i),type:i===2?"Visitor":"Contractor"}))};
 for(const i of [9,4,5,6]){await as(i);await assert.rejects(call("view"));await assert.rejects(call("open",setup));await assert.rejects(db.query("select * from crewforge_drill.people"))}
 await as(0);assert((await call("view")).full);
 await assert.rejects(call("open",{...setup,kind:"Emergency"}));
 await assert.rejects(call("open",{...setup,rows:[setup.rows[0],setup.rows[0]]}));
 await call("open",setup);await assert.rejects(call("open",setup));
 await as(1);const e=(await call("view")).event;const [a,b]=e.rows;
 await as(9);assert.equal(await scan("wrong",a.code),false);
 assert((await Promise.all([scan(tokens[0],a.code),scan(tokens[0],a.code),scan(tokens[1],b.code)])).every(Boolean));
 await as(2);let scoped=(await call("view")).event;
 assert.equal(scoped.rows.length,1);assert.equal(scoped.rows[0].code,null);assert.equal(scoped.rows[0].history.length,1);
 const roll={event:e.id,id:a.id,rev:1,status:"confirmed",point:1,reason:"visual"};
 await assert.rejects(call("roll",{...roll,id:b.id}));await assert.rejects(call("close",{event:e.id}));
 await call("roll",roll);await assert.rejects(call("roll",roll));
 await scan(tokens[1],a.code);
 scoped=(await call("view")).event;assert.equal(scoped.rows[0].status,"reported");
 assert.equal(scoped.rows[0].history.length,3);
 await as(1);await call("close",{event:e.id});assert.equal(await scan(tokens[0],a.code),false);
 await db.close();console.log("Drill SQL authorization, dedupe, correction, stale write and close passed");
})().catch(e=>{console.error(e.message,e.where);process.exit(1)});
