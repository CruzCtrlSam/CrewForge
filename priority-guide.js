"use strict";

const reportPriority = (() => {
  const levels = [
    ["Low", "Baja", "Minor scrape or clutter cleared with little risk.", "Raspón leve o desorden ya corregido con poco riesgo."],
    ["Medium", "Media", "Moderate cut, sprain or trip with little risk of serious harm.", "Cortada moderada, esguince o tropiezo sin riesgo grave."],
    ["High", "Alta", "Possible fracture or serious close call with a forklift, suspended load or crushing hazard.", "Posible fractura o casi accidente grave con un montacargas, una carga suspendida o riesgo de atrapamiento."],
    ["Critical", "Crítica", "Life-threatening injury or immediate danger of catastrophic injury or death.", "Lesión que pone en riesgo la vida o peligro inmediato de lesión catastrófica o muerte."]
  ];
  function rank({impact, incidentType, potential}) {
    let risk = -1;
    if (impact === "Medical treatment / recordable") risk = 1;
    if (["Lost time / serious", "Hospitalization"].includes(impact) ||
        ["Caught in / between", "Overhead or rigging load", "Forklift / equipment", "Rebar impalement / missing cap", "Electrical"].includes(incidentType)) risk = 2;
    return Math.max(risk, levels.findIndex(([key]) => key === potential));
  }
  function warning(report) {
    const i = rank(report);
    if (i < 0) return "";
    const selected = levels.findIndex(([key]) => key === report.priority);
    if (selected >= i) return "";
    const [en, es] = levels[i];
    return (selected >= 0 ? "Check priority / Revise la prioridad. " : "") +
      "Recommended minimum / Mínimo recomendado · " + en + " / " + es;
  }
  function render(legacy = false) {
    const examples = levels.map(([en, es, a, b]) => {
      const copy = '<strong>' + en + ' / ' + es + '</strong><small>' + a + '</small><small lang="es">' + b + '</small>';
      return legacy ? '<div><span>' + copy + '</span></div>' :
        '<label><input type="radio" required name="priority" value="' + en + '"><span>' + copy + '</span></label>';
    });
    return `<fieldset class="risk-guide"><legend>Priority / Prioridad</legend>
      <p>Consider actual harm and what could realistically have happened, even in a near miss. Urgency is how quickly help is needed.
      <small lang="es">Tome en cuenta el daño real y lo que pudo haber pasado, incluso en un casi accidente. La urgencia indica qué tan pronto se necesita ayuda.</small></p>
      <label>Potential harm (optional) / Daño posible (opcional)
        <select name="potential"><option value="">Unsure / No sé</option>
        <option value="Low">Minor / Leve</option><option value="Medium">Moderate / Moderado</option>
        <option value="High">Serious / Grave</option><option value="Critical">Life-threatening or imminent catastrophic danger / Riesgo de muerte o peligro catastrófico inmediato</option></select>
      </label>
      ${legacy ? '<p>Guide only. Priority is not saved here. / Solo como guía. Aquí no se guarda la prioridad.</p>' : ""}
      <div class="risk-options">${examples.join("")}</div>
      <div role="status" class="risk-message"></div>
      <p class="risk-alert">High or Critical? Call Safety now. Stop work in imminent danger and follow emergency procedures. A report never replaces a call for help.
      <small lang="es">¿Prioridad alta o crítica? Llame a Seguridad de inmediato. Si hay peligro inminente, detenga el trabajo y siga el procedimiento de emergencia. El reporte nunca sustituye la llamada de auxilio.</small></p>
    </fieldset>`;
  }
  function update(form) {
    const message = form.querySelector(".risk-message");
    if (!message) return;
    const report = Object.fromEntries(new FormData(form));
    message.textContent = warning(report);
    form.querySelector(".risk-alert").classList.toggle("urgent", rank(report) >= 2 || ["High", "Critical"].includes(report.priority));
  }
  return {render, update, warning};
})();
