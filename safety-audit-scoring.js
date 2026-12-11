(function (root) {
  const choices = ["pass", "fail", "na"];
  const industrialChoices = ["10", "8", "2", "0", "na"];

  function responseChoices(section, policy) {
    if (section.mode === "industrial" && policy.industrial === "rubric") return industrialChoices;
    return choices;
  }

  function score(template, responses, excluded = []) {
    const policy = template.policy;
    const hidden = new Set(excluded);
    const problems = new Set();
    const missing = [];
    const totals = { compliance: 0, commitment: 0, overall: 0 };
    const possible = { ...totals };
    const complianceBySection = new Map();
    let complianceCount = 0;
    let complianceFailures = 0;
    for (const section of template.sections) {
      const applicable = section.items.filter((item) => item.band === "compliance" &&
        !hidden.has(item.id) && responses[item.id]?.answer !== "na");
      const failures = applicable.filter((item) => responses[item.id]?.answer === "fail").length;
      complianceBySection.set(section.id, { count: applicable.length, failures });
      complianceCount += applicable.length;
      complianceFailures += failures;
    }

    const results = template.sections.map((section) => {
      const detail = { earned: 0, possible: 0 };
      const notesOnly = section.mode === "regional" ||
        (section.mode === "industrial" && !["binary", "rubric"].includes(policy.industrial));
      const rows = section.items.filter((item) => !hidden.has(item.id)).map((item) => {
        const response = responses[item.id] || {};
        if (!responseChoices(section, policy).includes(response.answer)) {
          if (section.mode === "core") missing.push(item.id);
          return { id: item.id, earned: null, possible: null };
        }
        if (response.answer === "na" || notesOnly) return { id: item.id, earned: null, possible: 0 };
        const max = section.mode === "industrial" && policy.industrial === "rubric" ? 10 : 1;
        let earned = max === 10 ? Number(response.answer) : Number(response.answer === "pass");
        let held = false;
        if (item.band === "commitment") {
          const local = complianceBySection.get(section.id);
          const counts = policy.gate === "program" ? local : { count: complianceCount, failures: complianceFailures };
          if (policy.gate === "pending" && (Boolean(complianceFailures) !== Boolean(local.failures) ||
              ((!local.count || !complianceCount) && !local.failures))) {
            problems.add("Commitment gate scope needs review.");
            held = true;
          } else if (counts.failures) {
            earned = 0;
          } else if (!counts.count) {
            if (policy.emptyCompliance === "zero") earned = 0;
            else if (policy.emptyCompliance !== "allow") {
              problems.add("Commitment scoring needs review when all compliance items are N/A.");
              held = true;
            }
          }
        }
        let includeInSection = true;
        if (section.mode === "core") {
          const rail = section.id === "Rail Safety" && item.row >= 9 && item.row <= 12;
          const respirator = section.id === "Respirator Program" && item.band === "compliance";
          const medical = section.id === "Medical Records";
          if (policy.rollup === "pending" && (rail || respirator || medical)) {
            problems.add("Rail Safety, Respirator Program, and Medical Records rollups need review.");
            held = true;
          }
          if (!(policy.rollup === "legacy" && rail)) {
            possible[item.band] += max;
            totals[item.band] += earned;
            if (!(policy.rollup === "legacy" && respirator)) {
              possible.overall += max;
              totals.overall += earned;
            }
            if (policy.rollup === "legacy" && medical) {
              possible.commitment += max;
              totals.commitment += earned;
            }
          }
          includeInSection = !(policy.rollup === "legacy" && rail);
        }
        if (includeInSection) {
          detail.earned += earned;
          detail.possible += max;
        }
        return { id: item.id, earned: held ? null : earned, possible: max, held };
      });
      return { id: section.id, rows, ...detail, held: rows.some((row) => row.held) };
    });
    return { totals, possible, results, missing, problems: [...problems] };
  }

  const api = { score, responseChoices };
  if (typeof module !== "undefined") module.exports = api;
  else root.SafetyAuditScoring = api;
})(globalThis);
