const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../script.js"), "utf8");
const login = source.slice(source.indexOf("async function loginWithPassword"), source.indexOf("async function endCloudSession"));

test("the sign-in form asks for credentials only and keeps public reporting available", () => {
  const app = {};
  const fields = { app, loginForm: { addEventListener() {} }, loginEmail: { focus() {} } };
  const context = vm.createContext({ $: (id) => fields[id], state: { companyCode: "VALOR" }, escapeHtml: String, asset: String, t: (en) => en });
  vm.runInContext(source.slice(source.indexOf("function renderLogin"), source.indexOf("function authFromSupabaseUser")), context);
  context.renderLogin();
  assert.match(app.innerHTML, /id="loginEmail"/);
  assert.match(app.innerHTML, /id="loginPassword"/);
  assert.match(app.innerHTML, /href="\.\/worker-report\/"[^>]*>Worker reporting/);
  assert.doesNotMatch(app.innerHTML, /name="companyCode"|\?company=|VALOR/);
});

test("the initial-password visibility button preserves the typed value", () => {
  const fields = {
    ownerAccountPassword: { type: "password", value: "sample-value" },
    ownerPasswordSlash: { style: { display: "none" } },
    ownerPasswordVisibility: { setAttribute(key, value) { this[key] = value; } }
  };
  const context = vm.createContext({ $: (id) => fields[id] });
  vm.runInContext(source.slice(source.indexOf("function toggleOwnerPasswordVisibility"), source.indexOf("function renderOwnerConsole")), context);
  context.toggleOwnerPasswordVisibility();
  assert.equal(fields.ownerAccountPassword.type, "text");
  assert.match(fields.ownerPasswordVisibility["aria-label"], /^Hide password/);
  context.toggleOwnerPasswordVisibility();
  assert.equal(fields.ownerAccountPassword.type, "password");
  assert.equal(fields.ownerAccountPassword.value, "sample-value");
  assert.match(fields.ownerPasswordVisibility["aria-label"], /^Show password/);
});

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
    $: (id) => fields[id], navigator: { onLine: true },
    cloud: { auth: { signInWithPassword, signOut: async () => { events.push("sign-out"); } } },
    resolveCompanyCode: async (code) => ["TEST", "OTHER"].includes(code) ? { code } : null,
    stateForCompany: (company) => ({ companyCode: company.code, companyVerified: true }),
    state, authFromSupabaseUser: (user) => user, persistLocalState, console: { warn() {} },
    markExplicitSignOut() {},
    t: (label) => label, showToast: (message) => events.push(message),
    render: () => events.push("render"), syncHistory: () => events.push("history"),
    initCloud: () => { events.push("sync"); return new Promise(() => {}); }
  });
  vm.runInContext(login, context);
  return { context, events, button, state };
}

test("sign-in uses the authenticated account company, not the remembered workspace", async () => {
  const user = { uid: "worker", role: "Safety", companyCode: "OTHER" };
  const { context, state, events } = setup(async () => ({ data: { user } }));
  await context.loginWithPassword();
  assert.equal(state.companyCode, "TEST");
  assert.equal(context.state.companyCode, "OTHER");
  assert.equal(context.state.auth, user);
  assert.deepEqual(events, ["render", "history", "sync"]);
});

test("accounts without a usable company are signed back out without opening a workspace", async () => {
  for (const companyCode of ["", "UNKNOWN"]) {
    const { context, state, button, events } = setup(async () => ({ data: { user: { uid: "worker", companyCode } } }));
    await context.loginWithPassword();
    assert.equal(state.auth, undefined);
    assert.equal(button.disabled, false);
    assert.equal(events[0], "sign-out");
    assert.match(events[1], /Could not open the company assigned/);
    assert.equal(events.length, 2);
  }
});

test("a restored session routes by its assigned company without a browser company preference", async () => {
  const user = { uid: "worker", companyCode: "OTHER", role: "Foreman" };
  const events = [];
  const context = vm.createContext({
    state: { companyVerified: false, companyCode: "" }, publicTrainingId: "",
    explicitlySignedOut: () => false,
    cloud: { auth: { getSession: async () => ({ data: { session: { user } } }) } },
    authFromSupabaseUser: (account) => account, resolveCompanyCode: async (code) => ({ code }),
    stateForCompany: ({ code }) => ({ companyCode: code, companyVerified: true }),
    cacheWorkspaceForAccess() {}, render() { events.push("render"); }, syncHistory() {},
    initCloud() { events.push("sync"); }
  });
  vm.runInContext(source.slice(source.indexOf("async function bootstrapApp"), source.indexOf("\nbootstrapApp();")), context);
  await context.bootstrapApp();
  assert.equal(context.state.auth, user);
  assert.equal(context.state.companyCode, "OTHER");
  assert.deepEqual(events, ["render", "sync"]);
});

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
      state, forceAreaPicker: true, cloudSessionGeneration: 0, cloudSaveTimer: undefined, pendingRemoteState: {}, lastCloudPush: "old",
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
    assert.equal(context.forceAreaPicker, false);
    assert.deepEqual(events, [true, "local", "render"]);
  }
});

test("switching departments retains an available tab and rejects unassigned departments", () => {
  const state = { selectedArea: "rebarFab", activeTab: "setup", auth: { role: "Admin" } };
  const events = [];
  const context = vm.createContext({
    state, forceAreaPicker: false,
    visibleAreaEntries: () => [["rebarFab", {}], ["rebarInstall", {}], ["skids", {}]],
    availableTabs: () => state.selectedArea === "skids" ? [["training"]] : [["setup"]],
    isFieldEntryMode: () => false, ensureAreaForeman() {},
    rememberArea: (id) => events.push(id), renderWorkspaceNavigationChange() {},
    showToast: (message) => events.push(message)
  });
  vm.runInContext(source.slice(source.indexOf("function setArea("), source.indexOf("function changeTab(")), context);
  context.setArea("rebarInstall", { keepTab: true });
  assert.equal(state.selectedArea, "rebarInstall");
  assert.equal(state.activeTab, "setup");
  context.setArea("unassigned", { keepTab: true });
  assert.equal(state.selectedArea, "rebarInstall");
  assert.match(events[1], /not assigned/);
  context.setArea("skids", { keepTab: true });
  assert.equal(state.activeTab, "dashboard");
  context.openDepartmentPicker();
  assert.equal(state.selectedArea, "");
  assert.equal(context.forceAreaPicker, true);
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
