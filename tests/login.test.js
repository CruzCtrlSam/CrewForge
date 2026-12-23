const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const login = source.slice(source.indexOf("async function loginWithPassword"), source.indexOf("async function endCloudSession"));

test("trusted Valor ownership combines Admin access and Safety training permissions", () => {
  const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
  const state = { companyCode: "VALOR" };
  const context = vm.createContext({ state, areas: {}, ownerEmail: "owner@example.com" });
  vm.runInContext(section("function authFromSupabaseUser", "async function loginWithPassword") +
    section("function canManageTrainingResources", "function roleIsProductionVisible"), context);
  const user = { id: "test", email: "owner@example.com", app_metadata: { company_code: "VALOR", role: "Safety", is_owner: true } };
  const activate = (data) => {
    state.auth = context.authFromSupabaseUser(data);
    state.selectedRole = state.auth.role;
  };
  activate(user);
  assert.equal(state.selectedRole, "Admin");
  assert.equal(context.workspaceRoleLabel(), "Platform Owner");
  assert.equal(context.canManageTrainingResources(), true);
  assert.equal(context.canAccreditTraining(), true);
  state.companyCode = "OTHER";
  assert.equal(context.canAccreditTraining(), false);
  state.companyCode = "VALOR";
  activate({ ...user, app_metadata: { company_code: "VALOR", role: "Admin" }, user_metadata: { is_owner: true } });
  assert.equal(context.canManageTrainingResources(), true);
  assert.equal(context.workspaceRoleLabel(), "Admin");
});

function setup(signInWithPassword, persistLocalState = () => {}) {
  const events = [];
  const button = { disabled: false, isConnected: true };
  const state = { companyCode: "TEST", companyVerified: true };
  const fields = { loginButton: button, loginEmail: { value: "test@example.com" }, loginPassword: { value: "test-password" } };
  const context = vm.createContext({
    $: (id) => fields[id], navigator: { onLine: true }, cloud: { auth: { signInWithPassword } },
    state, authFromSupabaseUser: (user) => user, persistLocalState, console: { warn() {} },
    resolveCompanyCode: async (code) => code === "TEST" ? { code } : null,
    markExplicitSignOut() {},
    t: (label) => label, showToast: (message) => events.push(message),
    render: () => events.push("render"), syncHistory: () => events.push("history"),
    initCloud: () => { events.push("sync"); return new Promise(() => {}); }
  });
  vm.runInContext(login, context);
  return { context, events, button, state };
}

test("verified sign-in opens the workspace without waiting for sync or local cache", async () => {
  const user = { uid: "test", role: "Safety", companyCode: "TEST" };
  const { context, events, state } = setup(async () => ({ data: { user } }),
    () => { throw new Error("Storage quota"); });
  await context.loginWithPassword();
  assert.equal(state.auth, user);
  assert.deepEqual(events, ["render", "history", "sync"]);
});

test("both exit paths render immediately despite stalled realtime and failed auth cleanup", async () => {
  const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
  for (const [handler, destination] of [["logoutUser", "VALOR"], ["changeCompany", ""]]) {
    const state = { auth: { uid: "test" }, companyVerified: true, companyCode: "VALOR", selectedArea: "skids" };
    const events = [];
    const context = vm.createContext({
      state, cloudSessionGeneration: 0, cloudSaveTimer: undefined, pendingRemoteState: {}, lastCloudPush: "old",
      cloudChannel: {}, clearTimeout, clearInterval, workspacePolling: null, markExplicitSignOut: (value) => events.push(value),
      persistLocalState() { throw new Error("Storage quota"); },
      cleanCompanyState: (company) => ({ companyCode: company.code, companyName: company.name }), purgeWorkspaceCaches() {},
      cloud: {
        removeChannel: () => new Promise(() => {}),
        auth: { signOut: async ({ scope }) => { events.push(scope); return { error: new Error("Offline") }; } }
      },
      console: { warn() {} }, syncHistory() {},
      render: () => events.push("render")
    });
    vm.runInContext(section("function cacheWorkspaceForAccess", "function cleanCompanyState") +
      section("async function endCloudSession", "function renderIntro"), context);
    context[handler]();
    assert.equal(context.state.companyCode, destination);
    assert.equal(context.state.auth, null);
    assert.equal(context.pendingRemoteState, null);
    assert.deepEqual(events, [true, "local", "render"]);
  }
});

test("a connectivity failure makes sign-in retryable without blaming the password", async () => {
  const { context, button, state, events } = setup(async () => { throw new Error("Network unavailable"); });
  await context.loginWithPassword();
  assert.equal(button.disabled, false);
  assert.equal(state.auth, undefined);
  assert.match(events[0], /connection/);
});

test("the owner can enter Valor and select a department when browser storage is full", () => {
  const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
  const state = { companyCode: "VALOR", auth: { role: "Admin" }, activeTab: "ownerAdmin" };
  const screens = [];
  const context = vm.createContext({
    state, isOwnerAccount: () => true, isFieldEntryMode: () => false, ensureAreaForeman() {},
    visibleAreaEntries: () => [["rebarFab", { label: "Rebar Fabrication" }]], showToast() {},
    persistLocalState() { throw new Error("Storage quota"); }, pendingRemoteState: null,
    rememberArea() {}, forceAreaPicker: false,
    console: { warn() {} }, syncHistory() {},
    render: () => screens.push([state.selectedArea, state.activeTab])
  });
  vm.runInContext(section("function cacheWorkspaceForAccess", "function cleanCompanyState") +
    section("function setArea", "function routeFromState") +
    section("function openOwnerCompanyWorkspace", "function renderShell"), context);
  context.openOwnerCompanyWorkspace();
  context.setArea("rebarFab");
  assert.deepEqual(screens, [["", "training"], ["rebarFab", "dashboard"]]);
});

test("email, user metadata and missing roles cannot grant clearance", () => {
  const ctx = vm.createContext({ state: {}, areas: {}, ownerEmail: "staff@example.invalid" });
  vm.runInContext(source.slice(source.indexOf("function authFromSupabaseUser"), source.indexOf("async function loginWithPassword")), ctx);
  const user = {id: "staff", email: ctx.ownerEmail, user_metadata: {is_owner: true, role: "Admin"}};
  for (const meta of [{}, {role:"Admin"}, {company_code:"VALOR"}, {company_code:"VALOR",role:"unknown"}]) {
    assert.equal(ctx.authFromSupabaseUser({...user, app_metadata:meta}), null);
  }
  ctx.state.auth = ctx.authFromSupabaseUser({...user, app_metadata:{company_code:"OTHER", role:"Safety", is_owner:true}});
  assert.equal(ctx.isOwnerAccount(), false);
  assert.equal(ctx.state.auth.role, "Safety");
});
