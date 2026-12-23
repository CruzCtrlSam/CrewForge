const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("the PWA installs a complete shell with matching production versions", async () => {
  const events = {};
  let install;
  const ctx = {
    self: { addEventListener: (event, fn) => { events[event] = fn; }, skipWaiting() {} },
    caches: { open: async name => ({
      addAll(urls) {
        const version = name.match(/^crewforge-v(\d+)$/)[1];
        for (const file of ["script.js", "styles.css"]) {
          const url = "./" + file + "?v=" + version;
          assert.ok(urls.includes(url));
          assert.ok(read("index.html").includes(url));
        }
        for (const url of urls) {
          const file = url.split("?")[0].replace(/\/$/, "/index.html");
          assert.doesNotMatch(file, /\/(tests|supabase)\//);
          assert.ok(fs.existsSync(path.join(root, file)), file);
        }
      }
    }) }
  };
  vm.runInNewContext(read("service-worker.js"), ctx);
  events.install({ waitUntil(promise) { install = promise; } });
  await install;
});

test("development fixtures are excluded from Pages and production scripts", () => {
  const config = read("_config.yml");
  for (const dir of ["tests", "supabase"]) assert.ok(config.includes("  - " + dir + "\n"));
  for (const file of ["index.html", "script.js", "worker-report/index.html", "worker-report/report.js"]) {
    assert.doesNotMatch(read(file), /mockTrialCrews|trialWindFarmJobs|trialTimesheetRow|defaultIraRostersByJob|defaultIraApprentices|philipWindTrialRows|rhoneTlinePierTrialRows|demoLogin|demo@example\.com|Solar Piles Demo Job|\/tests\//i);
  }
});
