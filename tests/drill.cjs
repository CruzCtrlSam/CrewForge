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
 await db.exec(fs.readFileSync("supabase/migrations/20261229170000_valor_muster_sites.sql","utf8"));
 const scan=async b=>(await db.query("select public.valor_arrive($1,$2,$3,$4,$5,$6) ok",[b.p_token,b.p_session,b.p_request,b.p_name,b.p_department,b.p_foreman])).rows[0].ok;
 return {db,id,as,call,scan};
}
module.exports=fixture;
if(require.main===module)(async()=>{
 const {db,id,as,call,scan}=await fixture();
 for(const i of [9,4,5,6]){await as(i);await assert.rejects(call("view"));await assert.rejects(call("site",{label:"X"}));await assert.rejects(db.query("select * from crewforge_drill.people"))}
 await as(0);
 const [a,b]=(await call("view")).sites;
 assert.equal(b.points.length,0);
 const setup={site:a.id,kind:"Drill",shift:"Day",rows:[2,3].map(i=>({name:"Worker "+i,crew:String(i),department:"Fab",lead:id(i),type:"Employee"}))};
 await assert.rejects(call("open",{...setup,kind:"Emergency"}));
 await call("open",setup);await assert.rejects(call("open",setup));
 await as(1);await call("point",{site:b.id,label:"Gate"});
 await call("open",{...setup,site:b.id,rows:[setup.rows[1]]});
 const d=await call("view"),e=d.events.find(t=>t.sid===a.id);
 const body={p_token:a.points[0].token,p_session:e.id,p_request:id(1),p_name:"Someone",p_department:"Fab",p_foreman:"2"};
 await as(9);await assert.rejects(db.query("select public.valor_drill_arrival('x','y')"));
 assert.equal(await scan({...body,p_token:d.sites[1].points[0].token}),false);
 assert((await Promise.all([scan(body),scan(body),scan({...body,p_request:id(2)})])).every(Boolean));
 await scan({...body,p_request:id(3),p_foreman:"Other"});
 await as(2);const v=await call("view");assert.equal(v.events.length,1);assert.equal(v.events[0].rows.length,3);
 await assert.rejects(call("point",{site:b.id,label:"New"}));
 const row=v.events[0].rows.find(p=>p.type==="Employee");
 const roll={event:e.id,id:row.id,rev:0,status:"confirmed",point:1,reason:"Visual"};
 await assert.rejects(call("roll",{...roll,point:d.sites[1].points[0].id}));
 await call("roll",roll);await assert.rejects(call("roll",roll));
 await as(1);assert.equal((await call("view")).events.find(t=>t.id===e.id).rows.length,5);
 await db.exec("reset role");
 await db.query("insert into crewforge_drill.people(event,name,kind,crew,arrival,received) select $1,'Test','Claim','Test',1,now() from generate_series(1,300)",[e.id]);
 await as(9);assert.equal(await scan({...body,p_request:id(7)}),false);
 await as(1);await call("close",{event:e.id});assert.equal(await scan(body),false);
 await db.close();console.log("Site isolation, receipts, roles, dedupe and roll passed");
})().catch(e=>{console.error(e.message,e.where);process.exit(1)});
