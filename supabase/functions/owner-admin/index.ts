import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const allowedRoles = new Set(["Admin", "Safety", "Quality", "Foreman", "Management", "Payroll"]);
const allowedAreas = new Set(["rebarFab", "solarPiles", "skids", "rebarInstall"]);

function cleanJobIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((jobId) => String(jobId || "").trim()).filter(Boolean))].slice(0, 100);
}

function response(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

function cleanCode(value: unknown) {
  return String(value || "").trim().toUpperCase();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ ok: false, error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!supabaseUrl || !serviceRoleKey || !token) return response({ ok: false, error: "Authentication required" }, 401);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return response({ ok: false, error: "Invalid session" }, 401);

    const ownerAddress = (Deno.env.get("CREWFORGE_OWNER_EMAIL") || "sam@raicesadvisors.com").toLowerCase();
    const callerEmail = String(authData.user.email || "").toLowerCase();
    const isOwner = (callerEmail === ownerAddress && !!authData.user.email_confirmed_at) ||
      authData.user.app_metadata?.is_owner === true;
    const body = await req.json();
    const action = String(body?.action || "");
    const work = ["custom_read","check_create","check_edit","check_approve"].includes(action);
    if (!work && !isOwner) return response({ok:false,error:"Owner access required"},403);
    let verifiedAt = null;
    if (["create_user","update_role","role_save","role_delete","role_assign","role_remove"].includes(action)) {
      // Never accept a timestamp, token or user ID as proof of a fresh password.
      const password = body.ownerPassword;
      delete body.ownerPassword;
      if (typeof password !== "string" || !password || !callerEmail)
        return response({ok:false,error:"Enter your password / Ingrese su contraseña"},403);
      const start = Date.now();
      try {
        const isolated = createClient(supabaseUrl, serviceRoleKey, {
          auth: {persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
        });
        const proof = await isolated.auth.signInWithPassword({email:callerEmail,password});
        if (proof.error || !proof.data.session || proof.data.user?.id !== authData.user.id ||
            proof.data.session.user?.id !== authData.user.id) throw Error();
        const closed = await isolated.auth.signOut({scope:"local"});
        if (closed.error || Date.now()-start>60000) throw Error();
        verifiedAt = new Date(start).toISOString();
      } catch {
        return response({ok:false,error:"Password verification failed / No se pudo verificar la contraseña"},403);
      }
    }
    if (work || ["roles_list","role_save","role_delete","role_assign","role_remove"].includes(action)) {
      const {data,error} = await admin.rpc("crew_access_v1",{
        actor_id:authData.user.id, owner_address:ownerAddress, verified_at:verifiedAt, request:body
      });
      if (error) return response({ok:false,error:"Access denied or data changed. Check assignments and refresh. / Acceso denegado o datos modificados. Revise las asignaciones y actualice."},403);
      return response({ok:true,result:data});
    }


    if (action === "update_role" || action === "role_scope") {
      const id = String(body?.userId || "");
      const role = String(body?.role || "");
      if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || !allowedRoles.has(role)) {
        return response({ ok: false, error: "Select an account and a valid company role" }, 400);
      }
      const { data: target, error: targetError } = await admin.auth.admin.getUserById(id);
      if (targetError || !target.user) return response({ ok: false, error: "Account not found" }, 404);
      const metadata = target.user.app_metadata || {};
      if (metadata.is_owner === true || id === authData.user.id || target.user.email?.toLowerCase() === ownerAddress) {
        return response({ ok: false, error: "Platform Owner access is not edited here" }, 400);
      }

      const code = cleanCode(metadata.company_code);
      const { data: company, error: companyError } = await admin.from("companies").select("code,workspace_id").eq("code", code).eq("active", true).maybeSingle();
      if (companyError) throw companyError;
      if (!company) return response({ ok: false, error: "Account has no active company" }, 400);
      if (body.companyCode !== code || body.previousRole !== metadata.role)
        return response({ok:false,error:"Account changed. Refresh accounts and try again."},409);
      const area = role === "Foreman" ? String(body.area || "") : "";
      const jobIds = role === "Foreman" ? cleanJobIds(body.jobIds) : [];
      let employeeName = metadata.employee_name || "";
      if (role === "Foreman") {
        const {data: workspace,error} = await admin.from("app_state").select("data").eq("id",company.workspace_id).single();
        if (error) throw error;
        const {people = [], jobs = [], customDepartments = []} = workspace.data;
        const name = String(metadata.employee_name || metadata.display_name || "").trim().toLowerCase();
        const matches = people.filter((p) => name && p.role === "Foreman" && !p.archived && p.active !== false &&
          String(p.name).trim().toLowerCase() === name && (allowedAreas.has(p.area) ||
          customDepartments.some((d) => d.id === p.area && !d.archived && d.mode === "shift")));
        const eligible = matches.filter((p) => matches.filter((m) => m.area === p.area).length === 1);
        const activeJobs = jobs.filter((j) => j.id && j.area === "rebarInstall" && j.jobType === "Wind Farm" && (j.status || "Active") === "Active");
        if (action === "role_scope") return response({ok:true,
          areas:eligible.map((p) => ({id:p.area,label:customDepartments.find((d) => d.id === p.area)?.label})),
          jobs:activeJobs.map((j) => ({id:j.id,name:j.name}))});
        const employee = eligible.find((p) => p.area === area);
        if (!employee || (area === "rebarInstall" ? !jobIds.length || jobIds.some(id => !activeJobs.some((j) => j.id === id)) : jobIds.length))
          return response({ok:false,error:"Check the foreman employee record, department and jobs."},400);
        employeeName = employee.name;
      } else if (action === "role_scope") return response({ok:false,error:"Select Foreman"},400);
      const { error: updateError } = await admin.auth.admin.updateUserById(id, {
        app_metadata: { ...metadata, role, area, job_ids: jobIds, employee_name: employeeName }
      });
      if (updateError) throw updateError;
      const { error: memberError } = await admin.from("company_members").update({ role })
        .eq("user_id", id).eq("company_code", code).select("user_id").single();
      if (memberError) {
        const rollback = await admin.auth.admin.updateUserById(id, {
          app_metadata: {area:"",job_ids:[],employee_name:"",...metadata}
        });
        return response({ok:false,error:rollback.error ? "Access may be inconsistent. Check this account immediately." : "Company membership update failed. Access restored."},409);
      }
      return response({ ok: true });
    }

    if (action === "list") {
      const { data: companies, error: companiesError } = await admin
        .from("companies")
        .select("code,name,workspace_id,active,created_at")
        .eq("active", true)
        .order("name");
      if (companiesError) throw companiesError;

      const authUsers = [];
      let page = 1;
      while (true) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) throw error;
        authUsers.push(...data.users);
        if (data.users.length < 1000) break;
        page += 1;
      }
      const users = authUsers
        .filter((user) => user.app_metadata?.company_code)
        .map((user) => ({
          id: user.id,
          email: user.email || "",
          display_name: user.app_metadata?.display_name || user.email || "",
          company_code: cleanCode(user.app_metadata?.company_code),
          role: user.app_metadata?.role === "Custom" ? "Custom" : allowedRoles.has(user.app_metadata?.role) ? user.app_metadata.role : "Safety",
          employee_name: user.app_metadata?.employee_name || user.app_metadata?.display_name || "",
          area: String(user.app_metadata?.area || ""),
          job_ids: cleanJobIds(user.app_metadata?.job_ids),
          protected: user.id === authData.user.id || user.app_metadata?.is_owner === true || user.email?.toLowerCase() === ownerAddress,
          banned_until: user.banned_until || null,
          created_at: user.created_at
        }));
      return response({ ok: true, companies: companies || [], users });
    }

    if (action === "create_company") {
      const code = cleanCode(body?.company?.code);
      const name = String(body?.company?.name || "").trim();
      if (!/^[A-Z0-9-]{3,20}$/.test(code)) return response({ ok: false, error: "Company code must be 3-20 letters, numbers, or hyphens" }, 400);
      if (name.length < 2 || name.length > 120) return response({ ok: false, error: "Enter a valid company name" }, 400);
      const workspaceId = code === "VALOR" ? "crewforge-demo" : `crewforge-${code.toLowerCase()}`;
      const { data, error } = await admin
        .from("companies")
        .insert({ code, name, workspace_id: workspaceId, created_by: authData.user.id })
        .select("code,name,workspace_id,active,created_at")
        .single();
      if (error) {
        if (error.code === "23505") return response({ ok: false, error: "That company code already exists" }, 409);
        throw error;
      }
      return response({ ok: true, company: data }, 201);
    }

    if (action === "create_user") {
      const companyCode = cleanCode(body?.user?.companyCode);
      const displayName = String(body?.user?.displayName || "").trim();
      const email = String(body?.user?.email || "").trim().toLowerCase();
      const password = String(body?.user?.password || "");
      const role = String(body?.user?.role || "Safety");
      const area = role === "Foreman" ? String(body?.user?.area || "") : "";
      const jobIds = role === "Foreman" ? cleanJobIds(body?.user?.jobIds) : [];
      if (email === ownerAddress || !companyCode || !displayName || !email.includes("@") || password.length < 10 || (!allowedRoles.has(role) && role !== "Custom")) {
        return response({ ok: false, error: "Complete the company, name, valid email, role, and a 10-character initial password" }, 400);
      }
      if (role === "Foreman" && (!area || (area === "rebarInstall" && !jobIds.length))) {
        return response({ ok: false, error: "Foreman accounts require a department; installation also requires assigned jobs" }, 400);
      }
      const { data: company, error: companyError } = await admin
        .from("companies")
        .select("code,workspace_id")
        .eq("code", companyCode)
        .eq("active", true)
        .maybeSingle();
      if (companyError) throw companyError;
      if (!company) return response({ ok: false, error: "Company not found" }, 404);

      let employeeName = "";
      if (role === "Foreman") {
        const { data: workspace, error: workspaceError } = await admin.from("app_state").select("data").eq("id", company.workspace_id).maybeSingle();
        if (workspaceError) throw workspaceError;
        const people = Array.isArray(workspace?.data?.people) ? workspace.data.people : [];
        const departments = Array.isArray(workspace?.data?.customDepartments) ? workspace.data.customDepartments : [];
        if (!allowedAreas.has(area) && !departments.some(d => d.id === area && d.mode === "shift" && !d.archived)) return response({ok:false,error:"Select a valid department"},400);
        const matches = people.filter(p => p.area === area && p.role === "Foreman" && String(p.name).trim().toLowerCase() === displayName.toLowerCase());
        if (matches.length !== 1) return response({ok:false,error:"Add this foreman as an employee in the selected department first. Use their exact employee name."},400);
        employeeName = matches[0].name;
        const jobs = Array.isArray(workspace?.data?.jobs) ? workspace.data.jobs : [];
        if (area === "rebarInstall" && jobIds.some(id => !jobs.some(j => j.id === id && j.area === area && j.jobType === "Wind Farm" && (j.status || "Active") === "Active"))) return response({ok:false,error:"The assigned job must belong to the installation department"},400);
        if (area !== "rebarInstall" && jobIds.length) return response({ok:false,error:"Shop foremen do not need job assignments"},400);
      }
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { company_code: companyCode, role, display_name: displayName, area, job_ids: jobIds, employee_name: employeeName }
      });
      if (createError || !created.user) return response({ ok: false, error: createError?.message || "Account could not be created" }, 400);

      const { error: memberError } = await admin.from("company_members").insert({
        user_id: created.user.id,
        company_code: companyCode,
        email,
        display_name: displayName,
        role,
        created_by: authData.user.id
      });
      if (memberError) {
        await admin.auth.admin.deleteUser(created.user.id);
        throw memberError;
      }
      return response({ ok: true, user: { id: created.user.id, email, display_name: displayName, company_code: companyCode, role, area, job_ids: jobIds } }, 201);
    }

    return response({ ok: false, error: "Unknown owner action" }, 400);
  } catch (error) {

    return response({ ok: false, error: "Owner request failed" }, 500);
  }
});
