const STORAGE_KEY = "valor-ops-demo-v7";
const COMPANY_DIRECTORY_KEY = "crewforge-company-directory-v1";
const COMPANY_STATE_PREFIX = `${STORAGE_KEY}:company:`;

const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const coreDrugTestingDepartments = ["Rebar Fabrication", "Rebar Installation", "Solar Piles", "Skids"];
const drugTestingShifts = ["Day", "Night"];

const areas = {
  rebarFab: {
    label: "Rebar Fabrication",
    es: "Fabricacion de varilla",
    mode: "shift",
    roles: ["Foreman", "Machine Operator", "Helper", "Quality Control", "Cleaning", "Unassigned"],
    pto: true,
    sick: true,
    perDiem: false,
    dol: false
  },
  solarPiles: {
    label: "Solar Piles Fabrication",
    es: "Fabricacion de pilotes solares",
    mode: "shift",
    roles: ["Foreman", "Machine Operator", "Helper", "Quality Control", "Cleaning", "Unassigned"],
    pto: true,
    sick: true,
    perDiem: false,
    dol: false
  },
  rebarInstall: {
    label: "Rebar Installation",
    es: "Instalacion de varilla",
    mode: "crew",
    roles: ["Foreman", "Ironworker", "Rodbuster", "Unassigned"],
    pto: true,
    sick: true,
    perDiem: true,
    dol: true
  },
  skids: {
    label: "Skids",
    es: "Skids",
    mode: "shift",
    roles: ["Foreman", "Machine Operator", "Helper", "Quality Control", "Cleaning", "Unassigned"],
    pto: true,
    sick: true,
    perDiem: false,
    dol: false
  },
  bundleLab: {
    label: "Rebar Fabrication Tracking",
    es: "Rastreo de fabricacion de varilla",
    mode: "planner",
    roles: [],
    pto: false,
    sick: false,
    perDiem: false,
    dol: false,
    adminOnly: true
  }
};
const builtInDepartmentIds = ["rebarFab", "solarPiles", "rebarInstall", "skids"];

function hydrateCustomDepartments(target) {
  Object.keys(areas).forEach((id) => {
    if (areas[id]?.custom) delete areas[id];
  });
  target.customDepartments = (target.customDepartments || []).map((department) => ({
    id: String(department.id || "").trim(),
    label: String(department.label || "").trim(),
    es: String(department.es || department.label || "").trim(),
    archived: Boolean(department.archived),
    createdAt: department.createdAt || "",
    createdBy: department.createdBy || ""
  })).filter((department) => department.id && department.label);
  target.customDepartments.forEach((department) => {
    areas[department.id] = {
      label: department.label,
      es: department.es || department.label,
      mode: "shift",
      roles: ["Foreman", "Machine Operator", "Helper", "Quality Control", "Cleaning", "Unassigned"],
      pto: true,
      sick: true,
      perDiem: false,
      dol: false,
      custom: true,
      archived: department.archived
    };
  });
}

const delayReasons = ["No delay", "Weather", "Accident", "Illness", "Job site shut down", "Material delay", "Equipment issue", "Inspection hold", "Drawing/RFI issue", "Other"];
const bundleStatuses = ["Cut", "In production", "Staged", "Loaded", "Shipped", "Delivered"];
const plannerStatuses = ["Planned", "Received", "Cut", "Bent/Fabricated", "QC checked", "Staged", "Loaded", "Shipped"];
const fabricationProcessSteps = [
  ["received", "Received", "Recibido"],
  ["cut", "Cut", "Cortado"],
  ["fabricated", "Fabricated", "Fabricado"],
  ["qc", "QC", "Calidad"],
  ["staged", "Staged", "Preparado"],
  ["loaded", "Loaded", "Cargado"],
  ["shipped", "Shipped", "Enviado"]
];
const qualityRejectReasons = ["None", "Missed bend", "Wrong size", "Wrong quantity", "Bad steel quality", "Damaged", "Other"];
const jobStatuses = ["Active", "In Progress", "On Hold", "Complete"];
const documentTypes = ["Site Safety Plan", "JHA", "Hot Work Permit", "Fire Extinguisher Inspection", "Rigging Form", "Equipment Inspection", "Client Form", "Other"];
const safetyFormTypes = ["JHA", "Accident Report", "Annual Evaluation", "General Safety Audit", "Hot Work Permit", "Fire Extinguisher Inspection", "Rigging Form", "Equipment Inspection", "Client Safety Inspection", "Other"];
const employeeIncidentCategories = [
  ["SOP deviation", "Incumplimiento del SOP"],
  ["Unsafe operation", "Operacion insegura"],
  ["Equipment misuse or damage", "Uso indebido o dano de equipo"],
  ["Lockout/tagout violation", "Incumplimiento de bloqueo/etiquetado"],
  ["PPE violation", "Incumplimiento de EPP"],
  ["Near miss", "Casi accidente"],
  ["Property damage", "Dano a propiedad"],
  ["Other", "Otro"]
];
const employeeIncidentActions = [
  ["Coaching", "Orientacion"],
  ["Retraining", "Reentrenamiento"],
  ["Written warning", "Advertencia escrita"],
  ["Final warning", "Advertencia final"],
  ["Suspension review", "Revision para suspension"],
  ["Termination review", "Revision para terminacion"],
  ["Other", "Otro"]
];
const employeeIncidentStatuses = ["Draft", "Under review", "Acknowledged", "Closed"];
const employeeIncidentStatusLabels = {
  Draft: "Draft / Borrador",
  "Under review": "Under review / En revision",
  Acknowledged: "Acknowledged / Recibido",
  Closed: "Closed / Cerrado"
};
const accidentYesNoFields = [
  ["fatality", "Fatality", "Fatalidad"],
  ["called911", "911 called", "Se llamo al 911"],
  ["continuedWork", "Employee able to continue work", "Empleado pudo seguir trabajando"],
  ["otherInjured", "Other people injured", "Otras personas lesionadas"],
  ["treatedEr", "Treated in ER", "Atendido en emergencia"],
  ["hospitalized", "Hospitalized overnight", "Hospitalizado durante la noche"],
  ["otherPersonInvolved", "Another person involved", "Otra persona involucrada"]
];
const accidentInjuryTypes = [
  ["Heat/cold burn", "Quemadura por calor/frio"],
  ["Cut/laceration", "Cortada/laceracion"],
  ["Chemical burn", "Quemadura quimica"],
  ["Fracture", "Fractura"],
  ["Slip", "Resbalon"],
  ["Electrical shock", "Choque electrico"],
  ["Foreign body", "Objeto extrano"],
  ["Strain", "Distension"],
  ["Puncture", "Puncion"],
  ["Trip", "Tropiezo"],
  ["Physical exhaustion", "Agotamiento fisico"],
  ["Heat/cold stress", "Estres por calor/frio"],
  ["Contusion/bruise", "Contusion/moreton"],
  ["Struck by", "Golpeado por"],
  ["Fall", "Caida"],
  ["Chemical inhalation", "Inhalacion quimica"],
  ["Chemical irritation", "Irritacion quimica"],
  ["Sprain", "Torcedura"],
  ["Other", "Otro"]
];
const accidentBodyPartCatalog = {
  head: ["Head / face", "Cabeza / cara"],
  neck: ["Neck", "Cuello"],
  chest: ["Chest", "Pecho"],
  abdomen: ["Abdomen", "Abdomen"],
  pelvis: ["Pelvis / groin", "Pelvis / ingle"],
  leftShoulder: ["Left shoulder", "Hombro izquierdo"],
  rightShoulder: ["Right shoulder", "Hombro derecho"],
  leftUpperArm: ["Left upper arm", "Brazo superior izquierdo"],
  rightUpperArm: ["Right upper arm", "Brazo superior derecho"],
  leftElbow: ["Left elbow", "Codo izquierdo"],
  rightElbow: ["Right elbow", "Codo derecho"],
  leftForearm: ["Left forearm", "Antebrazo izquierdo"],
  rightForearm: ["Right forearm", "Antebrazo derecho"],
  leftHand: ["Left hand / fingers", "Mano / dedos izquierdos"],
  rightHand: ["Right hand / fingers", "Mano / dedos derechos"],
  leftThigh: ["Left thigh", "Muslo izquierdo"],
  rightThigh: ["Right thigh", "Muslo derecho"],
  leftKnee: ["Left knee", "Rodilla izquierda"],
  rightKnee: ["Right knee", "Rodilla derecha"],
  leftLowerLeg: ["Left lower leg", "Pierna inferior izquierda"],
  rightLowerLeg: ["Right lower leg", "Pierna inferior derecha"],
  leftFoot: ["Left ankle / foot", "Tobillo / pie izquierdo"],
  rightFoot: ["Right ankle / foot", "Tobillo / pie derecho"],
  upperBack: ["Upper back", "Espalda superior"],
  lowerBack: ["Lower back", "Espalda baja"],
  buttocks: ["Buttocks / tailbone", "Gluteos / coxis"],
  leftPalm: ["Left palm", "Palma izquierda"],
  leftFingers: ["Left fingers", "Dedos izquierdos"],
  leftWrist: ["Left wrist", "Muneca izquierda"],
  rightPalm: ["Right palm", "Palma derecha"],
  rightFingers: ["Right fingers", "Dedos derechos"],
  rightWrist: ["Right wrist", "Muneca derecha"]
};
const accidentHandDigits = [
  ["Thumb", "thumb", "pulgar", [75, 48, 77, 36], [25, 47, 23, 35]],
  ["Index", "index finger", "indice", [58, 25, 58, 13], [42, 25, 42, 13]],
  ["Middle", "middle finger", "medio", [46, 21, 45, 8], [54, 21, 55, 8]],
  ["Ring", "ring finger", "anular", [34, 26, 32, 13], [66, 26, 67, 13]],
  ["Little", "little finger", "menique", [24, 32, 23, 21], [76, 32, 77, 21]]
];

function accidentHandRegions(side) {
  const left = side === "left";
  const sideEn = left ? "Left" : "Right";
  const sideEs = left ? "izquierdo" : "derecho";
  return [
    ...accidentHandDigits.flatMap(([id, en, es, leftPoints, rightPoints]) => {
      const [x, y, tipX, tipY] = left ? leftPoints : rightPoints;
      const key = side + id;
      accidentBodyPartCatalog[key] = [`${sideEn} ${en}`, `Dedo ${es} ${sideEs}`];
      accidentBodyPartCatalog[key + "Tip"] = [`${sideEn} ${en} tip / nail area`, `Punta / una del dedo ${es} ${sideEs}`];
      return [[key + "Tip", tipX, tipY], [key, x, y]];
    }),
    [side + "Fingers", 50, 45],
    [side + "Palm", left ? 48 : 52, 56],
    [side + "Wrist", left ? 48 : 52, 82]
  ];
}

const accidentBodyDiagramViews = [
  {
    id: "front", label: "Front", labelEs: "Frente", image: "./assets/accident-body-front.png",
    regions: [
      ["head", 50, 8], ["neck", 50, 17], ["chest", 50, 28], ["abdomen", 50, 39], ["pelvis", 50, 50],
      ["leftShoulder", 63, 22], ["rightShoulder", 37, 22], ["leftUpperArm", 68, 31], ["rightUpperArm", 32, 31],
      ["leftElbow", 72, 40], ["rightElbow", 28, 40], ["leftForearm", 76, 48], ["rightForearm", 24, 48],
      ["leftHand", 79, 57], ["rightHand", 21, 57], ["leftThigh", 57, 64], ["rightThigh", 43, 64],
      ["leftKnee", 58, 75], ["rightKnee", 42, 75], ["leftLowerLeg", 58, 84], ["rightLowerLeg", 42, 84],
      ["leftFoot", 58, 95], ["rightFoot", 42, 95]
    ]
  },
  {
    id: "back", label: "Back", labelEs: "Espalda", image: "./assets/accident-body-back.png",
    regions: [
      ["head", 50, 8], ["neck", 50, 17], ["upperBack", 50, 29], ["lowerBack", 50, 43], ["buttocks", 50, 53],
      ["leftShoulder", 37, 22], ["rightShoulder", 63, 22], ["leftElbow", 28, 40], ["rightElbow", 72, 40],
      ["leftHand", 21, 57], ["rightHand", 79, 57], ["leftKnee", 42, 75], ["rightKnee", 58, 75],
      ["leftFoot", 42, 94], ["rightFoot", 58, 94]
    ]
  },
  { id: "left-hand", label: "Left hand", labelEs: "Mano izquierda", image: "./assets/accident-left-hand.png", regions: accidentHandRegions("left") },
  { id: "right-hand", label: "Right hand", labelEs: "Mano derecha", image: "./assets/accident-right-hand.png", regions: accidentHandRegions("right") }
];
const qcMachineTypes = ["Bender", "Double Bender", "Shear Line", "Automatic Bender", "Radius Bender", "Spiral Bender"];
const employeeCertOptions = ["Forklift", "Scissor lift", "Boom lift", "Skid steer", "Telehandler", "Rigging", "Signal person", "First aid/CPR", "Hot work", "Confined space", "Safety Onboarding"];
const employeeMachineOptions = ["Bender", "Double Bender", "Shear Line", "Automatic Bender", "Radius Bender", "Spiral Bender", "Shear", "Forklift", "Loader", "Telehandler"];
const machineBadgeCatalog = [
  { id: "automatic-bender", title: "Automatic Bender", image: "./assets/badge-auto-bender.png", matches: ["automatic bender", "auto bender"] },
  { id: "overhead-crane", title: "Overhead Crane", image: "./assets/badge-overhead-crane.png", matches: ["overhead crane", "crane"] },
  { id: "double-bender", title: "Double Bender", image: "./assets/badge-double-bender.png", matches: ["double bender"] },
  { id: "radius-bender", title: "Radius Bender", image: "./assets/badge-radius-bender.png", matches: ["radius bender"] },
  { id: "rebar-bender", title: "Rebar Bender", image: "./assets/badge-rebar-bender.png", matches: ["rebar bender", "bender", "press brake"] },
  { id: "shear-line", title: "Shear Line", image: "./assets/badge-shear-line.png", matches: ["shear line"] },
  { id: "spiral-bender", title: "Spiral Bender", image: "./assets/badge-spiral-bender.png", matches: ["spiral bender"] }
];
const trainingQuestionTypes = [
  { id: "multiple_choice", label: "Multiple choice", es: "Opcion multiple" },
  { id: "yes_no_na", label: "Yes / No / N/A", es: "Si / No / N/A" },
  { id: "text", label: "Written response", es: "Respuesta escrita" }
];
const competencyTemplates = [
  {
    id: "bender-operator",
    category: "Machine operator",
    title: "Bender / Press Brake Operator Competency",
    equipment: "Bender",
    role: "Machine Operator",
    description: "Covers machine parts, guarding, pinch points, tooling setup, lockout/tagout, PPE, material support, quality checks, shutdown, and final observed operation.",
    questions: [
      mc("q1", "What is the name of the upper moving component of a press brake that applies force to bend the material?", ["Die (lower tool)", "Punch (upper tool)", "Back gauge", "Ram plate"], "B", "\u00bfCu\u00e1l es el nombre del componente superior m\u00f3vil de una dobladora que aplica fuerza para doblar el material?", ["Matriz (dado inferior)", "Punz\u00f3n (herramienta superior)", "Tope trasero", "Placa del ariete"]),
      mc("q2", "What is the function of the die on a press brake?", ["To hold the back gauge in place", "To clamp the material from the top", "To receive the material and give the bend its shape and angle", "To control ram speed"], "C", "\u00bfCu\u00e1l es la funci\u00f3n de la matriz (dado) en una dobladora de prensa?", ["Sujetar el tope trasero en su lugar", "Sujetar el material desde arriba", "Recibir el material y dar forma y \u00e1ngulo al doblez", "Controlar la velocidad del ariete"]),
      mc("q3", "What does the back gauge on a press brake do?", ["Controls the ram stroke speed", "Positions the material at the correct distance from the punch for consistent bends", "Measures the tonnage applied", "Controls the crowning of the bed"], "B", "\u00bfPara qu\u00e9 sirve el tope trasero (back gauge) en una dobladora?", ["Controla la velocidad del ariete", "Posiciona el material a la distancia correcta del punz\u00f3n para obtener dobleces consistentes", "Mide la tonelada aplicada", "Controla el coronado de la mesa"]),
      mc("q4", "What is 'crowning' on a press brake bed?", ["The maximum height the ram can travel", "A compensation adjustment on the bed to correct deflection and produce a consistent angle across the full bend length", "A type of punch profile used for acute angles", "The tonnage setting limit"], "B", "\u00bfQu\u00e9 es el 'coronado' en la mesa de una dobladora?", ["La altura m\u00e1xima que puede recorrer el ariete", "Un ajuste de compensaci\u00f3n en la mesa para corregir la deflexi\u00f3n y producir un \u00e1ngulo consistente a lo largo del doblez", "Un tipo de perfil de punz\u00f3n para \u00e1ngulos agudos", "El l\u00edmite de tonelaje ajustable"]),
      mc("q5", "What is 'springback' in sheet metal bending and how does an operator compensate for it?", ["When the machine bounces back; operator tightens the ram", "When the die moves; operator replaces the die", "When metal partially returns toward its original shape after bending; operator overbends slightly to account for it", "A hydraulic pressure drop; operator adds hydraulic fluid"], "C", "\u00bfQu\u00e9 es el 'retorno el\u00e1stico' (springback) en el doblado de varilla y c\u00f3mo lo compensa el operador?", ["Cuando la m\u00e1quina rebota; el operador ajusta el ariete", "Cuando la matriz se mueve; el operador la reemplaza", "Cuando el metal regresa parcialmente a su forma original despu\u00e9s del doblez; el operador dobla un poco m\u00e1s para compensar", "Una ca\u00edda de presi\u00f3n hidr\u00e1ulica; el operador agrega fluido"]),
      mc("q6", "What do you check on a die and punch before starting a job?", ["The color and brand of the tooling", "That they are properly seated, clamped, free of cracks or chips, and matched to the job requirements", "That the ram is at maximum speed", "That the material is stored correctly"], "B", "\u00bfQu\u00e9 se verifica en la matriz y el punz\u00f3n antes de iniciar un trabajo?", ["El color y la marca de las herramientas", "Que est\u00e9n correctamente asentados, sujetados, libres de grietas o astillas, y sean los adecuados para el trabajo", "Que el ariete est\u00e9 a m\u00e1xima velocidad", "Que el material est\u00e9 almacenado correctamente"]),
      mc("q7", "What does the CNC or control panel on a press brake allow the operator to set?", ["Ram depth (bend angle), back gauge position, ram speed, and tonnage limits", "Only the bend angle", "Machine cleaning cycles", "Hydraulic oil temperature only"], "A", "\u00bfQu\u00e9 permite configurar el panel CNC o de control de una dobladora?", ["Profundidad del ariete (\u00e1ngulo), posici\u00f3n del tope trasero, velocidad del ariete y l\u00edmites de tonelaje", "Solo el \u00e1ngulo de doblez", "Ciclos de limpieza de la m\u00e1quina", "Solo la temperatura del aceite hidr\u00e1ulico"]),
      mc("q8", "What is the primary pinch point hazard on a press brake, and what must never be in that zone during operation?", ["The back gauge; feet must stay clear", "The area between the punch and die; hands and fingers must never be in the die area when the ram is descending", "The hydraulic unit; no tools near it", "The side frame; no one should stand beside it"], "B", "\u00bfCu\u00e1l es el principal peligro de atrapamiento en una dobladora y qu\u00e9 nunca debe estar en esa zona durante la operaci\u00f3n?", ["El tope trasero; los pies deben mantenerse alejados", "La zona entre el punz\u00f3n y la matriz; las manos y dedos nunca deben estar ah\u00ed cuando el ariete desciende", "La unidad hidr\u00e1ulica; no se acerquen herramientas", "El bastidor lateral; nadie debe pararse a su lado"]),
      mc("q9", "Before performing any tooling change, die swap, or maintenance on the press brake, what must the operator do?", ["Slow the ram to minimum speed", "Notify the supervisor by phone", "Apply Lockout/Tagout (LOTO) \u2014 de-energize the machine, apply personal lock and tag, and verify zero energy before working", "Put on extra gloves and proceed carefully"], "C", "Antes de realizar cualquier cambio de herramienta, cambio de matriz o mantenimiento en la dobladora, \u00bfqu\u00e9 debe hacer el operador?", ["Reducir el ariete a velocidad m\u00ednima", "Notificar al supervisor por tel\u00e9fono", "Aplicar Bloqueo/Etiquetado (LOTO): desenergizar la m\u00e1quina, aplicar su candado y etiqueta personales, y verificar cero energ\u00eda antes de trabajar", "Ponerse guantes adicionales y proceder con cuidado"]),
      mc("q10", "What PPE is required when operating the press brake?", ["Hard hat only", "Safety glasses, steel-toe boots, leather work gloves when handling material, and no loose clothing or jewelry", "Full face shield and chemical-resistant gloves only", "No PPE required for press brake operation"], "B", "\u00bfQu\u00e9 EPP se requiere al operar la dobladora?", ["Solo casco", "Lentes de seguridad, botas con puntera de acero, guantes de trabajo de cuero al manejar material, y sin ropa suelta ni joyer\u00eda", "Solo careta completa y guantes resistentes a qu\u00edmicos", "No se requiere EPP para operar dobladoras"]),
      mc("q11", "If you notice the press brake is not bending to the correct angle and you suspect a mechanical problem, what should you do?", ["Increase the tonnage and continue", "Adjust the die without stopping the machine", "Stop the machine, report the defect to your supervisor, and do not operate it until it has been inspected and cleared", "Ask a coworker to hold the material differently"], "C", "Si la dobladora no produce el \u00e1ngulo correcto y sospechas un problema mec\u00e1nico, \u00bfqu\u00e9 debes hacer?", ["Aumentar el tonelaje y continuar", "Ajustar la matriz sin detener la m\u00e1quina", "Detener la m\u00e1quina, reportar el defecto al supervisor y no operarla hasta que haya sido inspeccionada", "Pedir a un compa\u00f1ero que sostenga el material de manera diferente"]),
      mc("q12", "What is the safe way to support long or heavy material when bending on a press brake?", ["Use material support arms, roller stands, or request a second person to assist \u2014 never hold material by hand near the die zone", "Have a coworker hold the material directly over the die", "Lean the material against the machine frame", "Reduce tonnage and bend slowly by hand-guiding"], "A", "\u00bfCu\u00e1l es la forma segura de soportar material largo o pesado al doblar en la prensa?", ["Usar brazos de soporte, soportes de rodillos o pedir asistencia; nunca sostener el material con las manos cerca de la zona de la matriz", "Pedir a un compa\u00f1ero que sostenga el material directamente sobre la matriz", "Apoyar el material contra el bastidor de la m\u00e1quina", "Reducir el tonelaje y doblar guiando con las manos"]),
      mc("q13", "When is it acceptable to reach into the die area while the machine is powered on?", ["When the ram is in the raised (home) position", "When operating in inch mode at slow speed", "When a supervisor is watching", "Never \u2014 the machine must be de-energized (LOTO applied) before reaching into the die area"], "D", "\u00bfCu\u00e1ndo es aceptable meter la mano en la zona de la matriz con la m\u00e1quina energizada?", ["Cuando el ariete est\u00e1 en posici\u00f3n elevada (home)", "Cuando se opera en modo pulgada a baja velocidad", "Cuando un supervisor est\u00e1 observando", "Nunca: la m\u00e1quina debe desenergizarse (LOTO aplicado) antes de meter la mano en la zona de la matriz"]),
      mc("q14", "What does exceeding the rated tonnage of a press brake risk?", ["A louder operating noise only", "Structural damage to the machine frame, tooling failure, and risk of serious injury from broken tooling or frame", "The back gauge moving out of position", "The hydraulic fluid overheating slightly"], "B", "\u00bfQu\u00e9 riesgo implica exceder el tonelaje nominal de una dobladora?", ["Solo produce un ruido m\u00e1s fuerte", "Da\u00f1o estructural al bastidor de la m\u00e1quina, falla de herramientas y riesgo de lesiones graves por herramientas o bastidor rotos", "El tope trasero se desplaza de posici\u00f3n", "El aceite hidr\u00e1ulico se calienta ligeramente"]),
      mc("q15", "What should you do at the end of your shift before leaving the press brake?", ["Leave the ram in the down position to protect the tooling", "Return the ram to the home (up) position, power off the machine, clean the work area, and store tooling properly", "Leave the machine running for the next shift", "Remove the back gauge and store it in the office"], "B", "\u00bfQu\u00e9 debes hacer al final de tu turno antes de abandonar la dobladora?", ["Dejar el ariete en posici\u00f3n baja para proteger las herramientas", "Devolver el ariete a la posici\u00f3n de inicio (arriba), apagar la m\u00e1quina, limpiar el \u00e1rea de trabajo y almacenar las herramientas correctamente", "Dejar la m\u00e1quina encendida para el siguiente turno", "Retirar el tope trasero y guardarlo en la oficina"])
    ]
  },
  {
    id: "radius-bender-operator",
    category: "Machine operator",
    title: "Radius Bender Operator Competency",
    equipment: "Radius Bender",
    role: "Machine Operator",
    description: "Covers roll functions, radius adjustment, flat spots, material support, roll pinch points, LOTO, rated capacity, roll condition, and final observed operation.",
    questions: [
      mc("q1", "What are the three main rolls on a plate/section radius bender and what is each one's function?", ["Two feed rolls (drive the material) and one bending roll (adjusts up/down to apply curvature); their relative positions determine the radius", "Top roll (cuts), bottom roll (feeds), side roll (guides)", "Pinch roll, pressure roll, and ejector roll", "Two bending rolls and one cutting roll"], "A", "\u00bfCu\u00e1les son los tres rodillos principales de una radiadora y cu\u00e1l es la funci\u00f3n de cada uno?", ["Dos rodillos de alimentaci\u00f3n (impulsan el material) y un rodillo de doblado (sube/baja para aplicar curvatura); su posici\u00f3n relativa determina el radio", "Rodillo superior (corta), rodillo inferior (alimenta), rodillo lateral (gu\u00eda)", "Rodillo de presi\u00f3n, rodillo de apriete y rodillo expulsor", "Dos rodillos de doblado y un rodillo de corte"]),
      mc("q2", "How does the radius of the bend change when you raise or lower the center bending roll?", ["Raising the roll produces a larger (flatter) radius; lowering it has no effect", "Raising the center roll closer to the material produces a tighter (smaller) radius; lowering it away produces a larger (flatter) radius", "The roll position only affects speed, not radius", "Roll position has no effect \u2014 radius is set by machine speed"], "B", "\u00bfC\u00f3mo cambia el radio del doblez al subir o bajar el rodillo central de doblado?", ["Subir el rodillo produce un radio mayor (m\u00e1s plano); bajarlo no tiene efecto", "Subir el rodillo central hacia el material produce un radio m\u00e1s cerrado (menor); bajarlo produce un radio mayor (m\u00e1s plano)", "La posici\u00f3n del rodillo solo afecta la velocidad, no el radio", "La posici\u00f3n del rodillo no tiene efecto: el radio lo fija la velocidad de la m\u00e1quina"]),
      mc("q3", "What is the purpose of the side rolls (lateral rolls) on some radius benders?", ["To cut the material to length", "To pre-bend the straight ends of the plate and minimize flat spots at the leading and trailing edges of the workpiece", "To clamp the material during forming", "To apply lubrication to the roll surface"], "B", "\u00bfCu\u00e1l es la funci\u00f3n de los rodillos laterales en algunas radiadoras?", ["Cortar el material a la longitud indicada", "Pre-doblar los extremos rectos de la placa y minimizar zonas planas en los bordes delantero y trasero de la pieza", "Sujetar el material durante el formado", "Aplicar lubricante a la superficie de los rodillos"]),
      mc("q4", "What does 'flat spot' mean on a rolled piece, and what causes it?", ["An unbent straight section at the leading or trailing edge of the material caused by the distance between the rolls \u2014 the material end never passes over the center roll", "A dent caused by a damaged roll surface", "An area where the material surface is too smooth", "A section where the radius is too tight"], "A", "\u00bfQu\u00e9 significa 'zona plana' en una pieza rolada y qu\u00e9 la causa?", ["Una secci\u00f3n recta sin doblar en el borde delantero o trasero del material, causada por la distancia entre los rodillos: el extremo del material nunca pasa sobre el rodillo central", "Un aboll\u00f3n causado por la superficie da\u00f1ada de un rodillo", "Una zona donde la superficie del material es demasiado lisa", "Una secci\u00f3n donde el radio es demasiado cerrado"]),
      mc("q5", "What is the function of the roll release or drop-end mechanism on a radius bender?", ["To increase bending pressure at the end of the cycle", "To open one end of the roll assembly so a closed (full-circle) ring can be removed from the machine without distorting it", "To release hydraulic pressure", "To reset the roll to factory position"], "B", "\u00bfCu\u00e1l es la funci\u00f3n del mecanismo de liberaci\u00f3n de rodillo (drop-end) en una radiadora?", ["Aumentar la presi\u00f3n de doblado al final del ciclo", "Abrir un extremo del conjunto de rodillos para poder retirar un anillo cerrado (c\u00edrculo completo) sin distorsionarlo", "Liberar la presi\u00f3n hidr\u00e1ulica", "Restablecer los rodillos a la posici\u00f3n de f\u00e1brica"]),
      mc("q6", "How do you verify that the radius being produced matches the required specification?", ["By the sound the machine makes during rolling", "By using a radius gauge, template, or tape measure to check the arc against the drawing specification \u2014 checking during and after rolling", "By the number shown on the roll position counter only", "By estimating visually from a distance"], "B", "\u00bfC\u00f3mo se verifica que el radio producido corresponde a la especificaci\u00f3n requerida?", ["Por el sonido que hace la m\u00e1quina durante el rolado", "Usando un calibrador de radio, plantilla o cinta m\u00e9trica para comparar el arco con la especificaci\u00f3n del plano, durante y despu\u00e9s del rolado", "Solo por el n\u00famero que muestra el contador de posici\u00f3n del rodillo", "Estimando visualmente desde lejos"]),
      mc("q7", "What happens to the required roll setting if the material is thicker or has higher yield strength than previously run?", ["The center roll must be raised higher (more pressure) to achieve the same radius because thicker/harder material resists bending more and has greater springback", "No change needed \u2014 roll settings are the same for all materials", "The machine speed must be reduced only", "The side rolls must be removed"], "A", "\u00bfQu\u00e9 sucede con la configuraci\u00f3n requerida del rodillo si el material es m\u00e1s grueso o tiene mayor l\u00edmite el\u00e1stico que el material rolado anteriormente?", ["El rodillo central debe subirse m\u00e1s (m\u00e1s presi\u00f3n) para lograr el mismo radio, porque el material m\u00e1s grueso/duro resiste m\u00e1s el doblado y tiene mayor retorno el\u00e1stico", "No es necesario cambiar nada: las configuraciones son iguales para todos los materiales", "Solo debe reducirse la velocidad de la m\u00e1quina", "Deben retirarse los rodillos laterales"]),
      mc("q8", "What is the most critical hand/body safety rule when feeding material into the radius bender rolls?", ["Hands must never follow the material into the nip (pinch) point between the rolls \u2014 always release the material before it reaches the roll entry point", "Always keep one hand on the roll control while feeding with the other", "Feed the material using both hands pushed flat against the plate surface", "Gloves should not be worn to feel the material better"], "A", "\u00bfCu\u00e1l es la regla de seguridad m\u00e1s importante para manos/cuerpo al introducir material en los rodillos de la radiadora?", ["Las manos nunca deben seguir el material hacia el punto de pellizco (nip) entre los rodillos: siempre soltar el material antes de que llegue al punto de entrada del rodillo", "Mantener siempre una mano en el control del rodillo mientras se alimenta con la otra", "Alimentar el material con ambas manos apoyadas planas sobre la superficie de la placa", "No usar guantes para sentir mejor el material"]),
      mc("q9", "What PPE is required when operating the radius bender?", ["Chemical-resistant gloves and face shield only", "Safety glasses, steel-toe boots, leather work gloves for material handling, and no loose clothing, rings, or jewelry", "Hard hat and hearing protection only", "No PPE required \u2014 rolls move slowly"], "B", "\u00bfQu\u00e9 EPP se requiere al operar la radiadora?", ["Solo guantes resistentes a qu\u00edmicos y careta", "Lentes de seguridad, botas con puntera de acero, guantes de trabajo de cuero al manejar material, y sin ropa suelta, anillos ni joyer\u00eda", "Solo casco y protecci\u00f3n auditiva", "No se requiere EPP: los rodillos se mueven despacio"]),
      mc("q10", "Before changing roll tooling or clearing a jam on the radius bender, what must the operator do?", ["Stop the rolls and reach in quickly", "Apply full Lockout/Tagout \u2014 shut down, apply personal lock and tag, verify zero energy state before any contact with the machine", "Set the machine to its slowest speed setting", "Ask a coworker to hold the e-stop while you reach in"], "B", "Antes de cambiar herramientas de rodillos o despejar un atasco en la radiadora, \u00bfqu\u00e9 debe hacer el operador?", ["Detener los rodillos y meter la mano r\u00e1pidamente", "Aplicar Bloqueo/Etiquetado completo: apagar la m\u00e1quina, aplicar candado y etiqueta personal en la fuente de energ\u00eda, y verificar estado de cero energ\u00eda antes de cualquier contacto con la m\u00e1quina", "Poner la m\u00e1quina en su configuraci\u00f3n de velocidad m\u00e1s baja", "Pedir a un compa\u00f1ero que sostenga el bot\u00f3n de paro mientras se mete la mano"]),
      mc("q11", "When rolling a long plate or beam section, what is required to prevent the free end from becoming a hazard?", ["Support the free end with a roller stand or material support, and ensure the area around the machine is clear of other workers \u2014 the swinging end can cause serious injury", "Have a coworker hold the free end by hand", "Run the material at high speed so the free end does not droop", "Bend only short pieces on this machine"], "A", "Al rolar una placa larga o secci\u00f3n de viga, \u00bfqu\u00e9 se requiere para evitar que el extremo libre se convierta en un peligro?", ["Soportar el extremo libre con un soporte de rodillos o soporte de material, y asegurar que el \u00e1rea alrededor de la m\u00e1quina est\u00e9 despejada de otros trabajadores: el extremo que gira puede causar lesiones graves", "Pedir a un compa\u00f1ero que sostenga el extremo libre con las manos", "Operar el material a alta velocidad para que el extremo libre no se cuelgue", "Solo doblar piezas cortas en esta m\u00e1quina"]),
      mc("q12", "Why is it dangerous to attempt to bend material that exceeds the machine's rated capacity?", ["The machine will produce a slightly inaccurate radius", "It can cause roll shaft failure, bearing damage, or structural failure of the machine frame, creating serious injury risk from sudden mechanical failure", "The rolls will spin faster than expected", "The material will scratch the roll surface only"], "B", "\u00bfPor qu\u00e9 es peligroso intentar doblar material que excede la capacidad nominal de la m\u00e1quina?", ["La m\u00e1quina producir\u00e1 un radio ligeramente impreciso", "Puede causar falla del eje del rodillo, da\u00f1o en cojinetes o falla estructural del bastidor, creando riesgo grave de lesi\u00f3n por falla mec\u00e1nica repentina", "Los rodillos girar\u00e1n m\u00e1s r\u00e1pido de lo esperado", "Solo rayar\u00e1 la superficie del rodillo"]),
      mc("q13", "If the rolled piece comes out with a kink or crease, what should the operator do?", ["Increase roll pressure and run it through again immediately", "Stop the machine, report the defect to the supervisor, and do not attempt repairs or adjustments without authorization", "Continue rolling \u2014 kinks will flatten out over multiple passes", "Use a hammer to remove the kink manually"], "B", "Si la pieza rolada presenta una arruga o pliegue, \u00bfqu\u00e9 debe hacer el operador?", ["Aumentar la presi\u00f3n del rodillo y pasar el material de nuevo de inmediato", "Detener la m\u00e1quina, reportar el defecto al supervisor y no intentar reparaciones o ajustes sin autorizaci\u00f3n", "Continuar rolando: las arrugas se aplanar\u00e1n en varias pasadas", "Usar un martillo para eliminar la arruga manualmente"]),
      mc("q14", "What must you do to ensure the roll surface does not damage the material finish or cause uneven forming?", ["Inspect rolls for nicks, pitting, debris, or buildup before starting, and clean rolls as needed \u2014 contamination on rolls transfers marks to material", "Apply heavy oil to the material before feeding", "Run the machine at maximum speed to minimize contact time", "Roll surface condition does not affect the finished part"], "A", "\u00bfQu\u00e9 debes hacer para asegurar que la superficie del rodillo no da\u00f1e el acabado del material ni cause formado irregular?", ["Inspeccionar los rodillos para detectar muescas, picaduras, residuos o acumulaciones antes de iniciar, y limpiarlos seg\u00fan sea necesario: la contaminaci\u00f3n en los rodillos se transfiere al material", "Aplicar aceite abundante al material antes de alimentarlo", "Operar la m\u00e1quina a m\u00e1xima velocidad para minimizar el tiempo de contacto", "La condici\u00f3n de la superficie del rodillo no afecta la pieza terminada"]),
      mc("q15", "What should you always do before walking away from the radius bender at the end of your shift?", ["Leave material loaded in the rolls for the next operator", "Remove all material from the rolls, return rolls to open position, power off the machine, and clean the work area", "Lower the center roll to maximum down position", "Leave the machine running at low speed to keep rolls warm"], "B", "\u00bfQu\u00e9 debes hacer siempre antes de alejarte de la radiadora al final de tu turno?", ["Dejar material cargado en los rodillos para el siguiente operador", "Retirar todo el material de los rodillos, devolver los rodillos a la posici\u00f3n abierta, apagar la m\u00e1quina y limpiar el \u00e1rea de trabajo", "Bajar el rodillo central a la posici\u00f3n m\u00e1xima abajo", "Dejar la m\u00e1quina encendida a baja velocidad para mantener los rodillos calientes"])
    ]
  },
  {
    id: "shear-line-operator",
    category: "Machine operator",
    title: "Shear Line Operator Competency",
    equipment: "Shear Line",
    role: "Machine Operator",
    description: "Covers shear blades, hold-downs, back gauge, blade clearance, guards, hand placement, LOTO, sharp edges, stacking, and shutdown.",
    questions: [
      mc("q1", "What are the two main cutting blades on a hydraulic shear and how do they produce the cut?", ["The upper moving blade (ram blade) descends to meet the fixed lower blade (bed blade); the shearing action separates the material between them", "Two rotating saw blades that cut from opposite sides", "A punch and die set that stamps through the material", "Two horizontal blades that squeeze the material from both sides"], "A", "\u00bfCu\u00e1les son las dos cuchillas principales de una Guillotina hidr\u00e1ulica y c\u00f3mo producen el corte?", ["La cuchilla superior m\u00f3vil (ariete) desciende para encontrarse con la cuchilla inferior fija (de la mesa); la acci\u00f3n de Guillotinamiento separa el material entre ellas", "Dos hojas de sierra rotativas que cortan desde lados opuestos", "Un juego de punz\u00f3n y dado que estampa el material", "Dos cuchillas horizontales que comprimen el material desde ambos lados"]),
      mc("q2", "What is the purpose of the hold-down clamps (material clamps) on a hydraulic shear?", ["To guide the blade during the cut", "To clamp and secure the sheet firmly to the bed just before and during the cut, preventing movement, buckling, or lifting of the material", "To measure the sheet length automatically", "To return the blade to home position after each cut"], "B", "\u00bfCu\u00e1l es la funci\u00f3n de las prensas de sujeci\u00f3n (prensa-chapas) en una Guillotina hidr\u00e1ulica?", ["Guiar la cuchilla durante el corte", "Sujetar y asegurar firmemente la varilla contra la mesa justo antes y durante el corte, evitando el movimiento, el pandeo o el levantamiento del material", "Medir la longitud de la varilla autom\u00e1ticamente", "Devolver la cuchilla a la posici\u00f3n de inicio despu\u00e9s de cada corte"]),
      mc("q3", "What is the back gauge on a shear line and what does it control?", ["An adjustable stop behind the blade that the material is pushed against to set the cut-off dimension \u2014 controls the width of the piece being cut", "A sensor that counts the number of cuts made", "A clamp that holds the material from the rear", "A safety guard mounted behind the machine"], "A", "\u00bfQu\u00e9 es el tope trasero en una l\u00ednea de Guillotina y qu\u00e9 controla?", ["Un tope ajustable detr\u00e1s de la cuchilla contra el que se empuja el material para fijar la dimensi\u00f3n de corte: controla el ancho de la pieza que se va a cortar", "Un sensor que cuenta el n\u00famero de cortes realizados", "Una grapa que sostiene el material por la parte trasera", "Un protector de seguridad montado detr\u00e1s de la m\u00e1quina"]),
      mc("q4", "What is 'blade clearance' (blade gap) on a shear and why does it matter?", ["The horizontal gap between the upper and lower blades; it must be set proportional to material thickness \u2014 incorrect clearance causes poor cut quality, burrs, or blade damage", "The vertical travel distance of the upper blade", "The space between the blade and the back gauge", "A safety gap for operator fingers"], "A", "\u00bfQu\u00e9 es la 'holgura de cuchilla' (juego) en una Guillotina y por qu\u00e9 importa?", ["La separaci\u00f3n horizontal entre la cuchilla superior e inferior; debe ajustarse proporcionalmente al grosor del material: una holgura incorrecta causa mala calidad de corte, rebabas o da\u00f1o a la cuchilla", "La distancia vertical de recorrido de la cuchilla superior", "El espacio entre la cuchilla y el tope trasero", "Un espacio de seguridad para los dedos del operador"]),
      mc("q5", "What is the 'rake angle' on a shear blade and what is its purpose?", ["The angle of the blade edge after sharpening", "The angle at which the upper blade is tilted relative to the lower blade \u2014 it creates a progressive shearing action from one side to the other, reducing cutting force required", "The tilt of the shear bed for material feeding", "The angle at which scrap falls away from the blade"], "B", "\u00bfQu\u00e9 es el '\u00e1ngulo de inclinaci\u00f3n' (rake angle) de una cuchilla de Guillotina y cu\u00e1l es su prop\u00f3sito?", ["El \u00e1ngulo del filo de la cuchilla despu\u00e9s del afilado", "El \u00e1ngulo en que la cuchilla superior est\u00e1 inclinada con respecto a la inferior: crea una acci\u00f3n de Guillotinamiento progresiva de un lado al otro, reduciendo la fuerza de corte requerida", "La inclinaci\u00f3n de la mesa de la Guillotina para la alimentaci\u00f3n del material", "El \u00e1ngulo en que la chatarra cae alej\u00e1ndose de la cuchilla"]),
      mc("q6", "How do you know when a shear blade needs to be rotated or replaced?", ["When cuts show excessive burrs, rollover (bent-over edges), or ragged cut lines \u2014 signs of a dull blade edge that requires rotation to an unused edge or blade replacement", "After every 10 cuts regardless of condition", "When the machine makes more noise than usual", "Only when the blade visibly cracks"], "A", "\u00bfC\u00f3mo saber cu\u00e1ndo una cuchilla de Guillotina necesita rotarse o reemplazarse?", ["Cuando los cortes presentan rebabas excesivas, vuelta de borde (bordes doblados) o l\u00edneas de corte irregulares: se\u00f1ales de un filo desgastado que requiere rotar a un filo sin uso o reemplazar la cuchilla", "Despu\u00e9s de cada 10 cortes sin importar la condici\u00f3n", "Cuando la m\u00e1quina hace m\u00e1s ruido de lo habitual", "Solo cuando la cuchilla se agrieta visiblemente"]),
      mc("q7", "What does the squaring arm / front gauge on a shear line help the operator do?", ["Control the ram speed", "Align the material at 90 degrees to the blade to ensure a square cut \u2014 used when the cut edge must be perpendicular to the sheet edge", "Measure the blade gap", "Hold the scrap piece after cutting"], "B", "\u00bfPara qu\u00e9 sirve el brazo cuadrador / tope delantero en una l\u00ednea de Guillotina?", ["Controlar la velocidad del ariete", "Alinear el material a 90 grados con respecto a la cuchilla para garantizar un corte en escuadra: se usa cuando el borde cortado debe ser perpendicular al borde de la varilla", "Medir la holgura de la cuchilla", "Sostener la pieza de chatarra despu\u00e9s del corte"]),
      mc("q8", "What is the most severe hazard of a hydraulic shear and what guard protects against it?", ["The descending upper blade \u2014 the front safety guard/finger guard must be in place and functional before every cut; it prevents hands and fingers from reaching the blade zone", "Hydraulic fluid overheating \u2014 the pressure relief valve is the guard", "Material sliding off the table \u2014 side stops are the guard", "Back gauge impact \u2014 a rubber bumper is the guard"], "A", "\u00bfCu\u00e1l es el peligro m\u00e1s grave de una Guillotina hidr\u00e1ulica y qu\u00e9 protector lo previene?", ["La cuchilla superior descendente: el protector frontal de seguridad/protector de dedos debe estar en su lugar y funcional antes de cada corte; evita que manos y dedos alcancen la zona de la cuchilla", "El sobrecalentamiento del aceite hidr\u00e1ulico: la v\u00e1lvula de alivio de presi\u00f3n es el protector", "El material desliz\u00e1ndose de la mesa: los topes laterales son el protector", "El impacto del tope trasero: un tope de goma es el protector"]),
      mc("q9", "What must the operator NEVER do while the shear blade is in motion or the foot pedal / hand control is being activated?", ["Place hands or any body part in front of the blade or inside the cutting zone \u2014 this includes adjusting material position, retrieving scrap, or clearing pieces while the ram can cycle", "Look at the back gauge reading", "Stand to the side of the machine", "Keep both feet on the floor"], "A", "\u00bfQu\u00e9 NUNCA debe hacer el operador mientras la cuchilla de la Guillotina est\u00e1 en movimiento o se est\u00e1 activando el pedal/control de mano?", ["Colocar manos o cualquier parte del cuerpo frente a la cuchilla o dentro de la zona de corte: esto incluye ajustar la posici\u00f3n del material, recuperar chatarra o despejar piezas mientras el ariete puede ciclar", "Mirar la lectura del tope trasero", "Pararse a un lado de la m\u00e1quina", "Mantener ambos pies en el suelo"]),
      mc("q10", "What PPE is required when operating the shear line?", ["Hard hat and ear protection only", "Safety glasses, steel-toe boots, leather work gloves when handling sheet metal, and no loose clothing, rings, or jewelry", "Chemical-resistant gloves and respirator", "No PPE required for light gauge material"], "B", "\u00bfQu\u00e9 EPP se requiere al operar la l\u00ednea de Guillotina?", ["Solo casco y protecci\u00f3n auditiva", "Lentes de seguridad, botas con puntera de acero, guantes de trabajo de cuero al manejar varilla met\u00e1lica, y sin ropa suelta, anillos ni joyer\u00eda", "Solo guantes resistentes a qu\u00edmicos y respirador", "No se requiere EPP para material de calibre ligero"]),
      mc("q11", "Before performing blade rotation, blade replacement, or any maintenance on the shear, what is mandatory?", ["Lower the blade to the bed position and proceed", "Apply full Lockout/Tagout \u2014 shut down the machine, apply personal lock and tag to the energy source, and verify zero energy state before touching the blade or any internal component", "Have a coworker hold the foot pedal up while you rotate the blade", "Switch the machine to maintenance mode on the control panel and proceed"], "B", "Antes de realizar la rotaci\u00f3n de cuchilla, el reemplazo de cuchilla o cualquier mantenimiento en la Guillotina, \u00bfqu\u00e9 es obligatorio?", ["Bajar la cuchilla a la posici\u00f3n de la mesa y proceder", "Aplicar Bloqueo/Etiquetado completo: apagar la m\u00e1quina, aplicar candado y etiqueta personal en la fuente de energ\u00eda, y verificar el estado de cero energ\u00eda antes de tocar la cuchilla o cualquier componente interno", "Pedir a un compa\u00f1ero que sostenga el pedal hacia arriba mientras se rota la cuchilla", "Cambiar la m\u00e1quina al modo de mantenimiento en el panel de control y proceder"]),
      mc("q12", "How should a second operator or helper be positioned when assisting with a large sheet on the shear line?", ["Supporting the sheet from the side or rear \u2014 never in front of or reaching over the blade line; only the primary operator activates the cut control", "Standing directly in front of the blade to guide the material edge", "Holding the foot pedal ready as a backup", "Positioned behind the back gauge"], "A", "\u00bfC\u00f3mo debe posicionarse un segundo operador o ayudante cuando asiste con una varilla grande en la l\u00ednea de Guillotina?", ["Soportando la varilla desde un lado o la parte trasera, nunca frente a la l\u00ednea de la cuchilla ni estir\u00e1ndose sobre ella; solo el operador principal activa el control de corte", "Par\u00e1ndose directamente frente a la cuchilla para guiar el borde del material", "Sosteniendo el pedal listo como respaldo", "Posicionado detr\u00e1s del tope trasero"]),
      mc("q13", "What should the operator do if the shear guard is missing, damaged, or not functioning correctly?", ["Continue operating carefully at reduced speed", "Stop operation immediately, tag the machine out of service, and report to the supervisor \u2014 machines must not be operated without functional guards", "Tape a warning sign near the blade area and continue", "Ask a coworker to watch the blade area while you cut"], "B", "\u00bfQu\u00e9 debe hacer el operador si el protector de la Guillotina est\u00e1 faltante, da\u00f1ado o no funciona correctamente?", ["Continuar operando cuidadosamente a velocidad reducida", "Detener la operaci\u00f3n de inmediato, etiquetar la m\u00e1quina fuera de servicio y reportar al supervisor: las m\u00e1quinas no deben operarse sin protectores funcionales", "Colocar una se\u00f1al de advertencia cerca de la zona de la cuchilla y continuar", "Pedir a un compa\u00f1ero que vigile la zona de la cuchilla mientras se corta"]),
      mc("q14", "What is the correct way to handle and stack freshly cut sheet metal pieces after shearing?", ["Use leather gloves at all times \u2014 freshly sheared edges are razor-sharp; stack pieces flat and stably, do not lean them unsupported against walls or machines", "Grab pieces bare-handed on the cut edge to test sharpness", "Stack pieces vertically leaning against the shear frame", "Toss pieces into the scrap bin to keep the area clear"], "A", "\u00bfCu\u00e1l es la forma correcta de manejar y apilar las piezas de varilla reci\u00e9n cortadas despu\u00e9s del Guillotinado?", ["Usar siempre guantes de cuero: los bordes reci\u00e9n Guillotinados son como navaja; apilar las piezas planas y establemente, no apoyarlas contra paredes ni m\u00e1quinas sin soporte", "Tomar las piezas con las manos desnudas por el borde cortado para probar su filo", "Apilar las piezas verticalmente apoyadas contra el bastidor de la Guillotina", "Lanzar las piezas al contenedor de chatarra para mantener el \u00e1rea despejada"]),
      mc("q15", "What should you do at the end of your shift on the shear line?", ["Leave the ram in the down position so the blade is protected", "Return the ram to the home (up) position, power off the machine, remove all material from the table, clean the area of scrap and metal chips, and store any tooling properly", "Leave the last piece of material clamped under the hold-downs", "Leave the machine on standby for the next shift"], "B", "\u00bfQu\u00e9 debes hacer al final de tu turno en la l\u00ednea de Guillotina?", ["Dejar el ariete en posici\u00f3n baja para que la cuchilla quede protegida", "Devolver el ariete a la posici\u00f3n de inicio (arriba), apagar la m\u00e1quina, retirar todo el material de la mesa, limpiar el \u00e1rea de chatarra y esquirlas met\u00e1licas, y guardar las herramientas correctamente", "Dejar la \u00faltima pieza sujeta bajo las prensas de sujeci\u00f3n", "Dejar la m\u00e1quina en espera para el siguiente turno"])
    ]
  },
  {
    id: "bender-helper",
    category: "Machine helper",
    title: "Press Brake Helper Safety Knowledge",
    equipment: "Bender / Press Brake",
    role: "Machine Helper",
    description: "Covers helper positioning, machine-control boundaries, PPE, material handling, communication with the operator, and when to stop work.",
    questions: [
      mc("q1", "As a helper at the press brake, where must you NEVER position your hands or body during a bend cycle?", ["Behind the back gauge", "In the area between the punch and die, or anywhere near the die zone when the ram is moving", "To the side of the machine bed", "Near the foot pedal"], "B", "Como ayudante en la dobladora, \u00bfd\u00f3nde NUNCA debes colocar tus manos o cuerpo durante un ciclo de doblez?", ["Detr\u00e1s del tope trasero", "En la zona entre el punz\u00f3n y la matriz, o en cualquier lugar cerca de la zona de la matriz cuando el ariete est\u00e1 en movimiento", "A un lado de la mesa de la m\u00e1quina", "Cerca del pedal de operaci\u00f3n"]),
      mc("q2", "Who is the only person authorized to activate the press brake foot pedal or hand control?", ["Either the operator or the helper, whoever is ready first", "The helper, to free up the operator's hands", "The primary operator only \u2014 helpers never activate the machine controls", "The supervisor on duty"], "C", "\u00bfQui\u00e9n es la \u00fanica persona autorizada para activar el pedal o el control de mano de la dobladora?", ["El operador o el ayudante, quien est\u00e9 listo primero", "El ayudante, para liberar las manos del operador", "Solo el operador principal: los ayudantes nunca activan los controles de la m\u00e1quina", "El supervisor de turno"]),
      mc("q3", "When the operator signals you to support a long piece of material, where should your hands be positioned?", ["As close to the punch as possible to keep the sheet steady", "Supporting the material from the outfeed side, well away from the die zone \u2014 never in front of or over the punch-die area", "On top of the material near the bend line for best control", "Underneath the material directly below the punch"], "B", "Cuando el operador te indica que soporte una pieza larga de material, \u00bfd\u00f3nde deben estar posicionadas tus manos?", ["Lo m\u00e1s cerca posible del punz\u00f3n para mantener la l\u00e1mina estable", "Soportando el material desde el lado de salida, bien alejadas de la zona de la matriz: nunca frente ni sobre la zona punz\u00f3n-matriz", "Encima del material cerca de la l\u00ednea de doblez para mayor control", "Debajo del material directamente bajo el punz\u00f3n"]),
      mc("q4", "If you need to reposition the material on the press brake bed, when is it safe to do so?", ["Anytime \u2014 just be quick", "While the ram is returning to home position", "Only after the ram has returned to the full home position AND the operator confirms it is safe to adjust", "While the operator is looking at the control panel"], "C", "Si necesitas reposicionar el material en la mesa de la dobladora, \u00bfcu\u00e1ndo es seguro hacerlo?", ["En cualquier momento, solo hazlo r\u00e1pido", "Mientras el ariete regresa a la posici\u00f3n de inicio", "Solo despu\u00e9s de que el ariete haya regresado completamente a la posici\u00f3n de inicio Y el operador confirme que es seguro ajustar", "Mientras el operador est\u00e1 mirando el panel de control"]),
      mc("q5", "What PPE is required for a helper working at the press brake?", ["No PPE required \u2014 helpers do not operate the machine", "Safety glasses, steel-toe boots, and leather work gloves when handling material; no loose clothing, rings, or jewelry", "Only a hard hat", "Only hearing protection"], "B", "\u00bfQu\u00e9 EPP se requiere para un ayudante que trabaja en la dobladora?", ["No se requiere EPP: los ayudantes no operan la m\u00e1quina", "Lentes de seguridad, botas con puntera de acero y guantes de trabajo de cuero al manejar material; sin ropa suelta, anillos ni joyer\u00eda", "Solo casco", "Solo protecci\u00f3n auditiva"]),
      mc("q6", "As a helper, what should you do if you notice a crack, chip, or abnormality on the punch or die before the shift starts?", ["Ignore it \u2014 tooling inspection is only the operator's responsibility", "Report it immediately to the operator and supervisor before the machine is used", "Try to fix it yourself with available tools", "Cover it with tape and continue"], "B", "Como ayudante, \u00bfqu\u00e9 debes hacer si notas una grieta, astilla o anomal\u00eda en el punz\u00f3n o la matriz antes de iniciar el turno?", ["Ignorarlo: la inspecci\u00f3n de herramientas es solo responsabilidad del operador", "Reportarlo de inmediato al operador y al supervisor antes de que se use la m\u00e1quina", "Intentar repararlo t\u00fa mismo con las herramientas disponibles", "Cubrirlo con cinta adhesiva y continuar"]),
      mc("q7", "When stacking or moving finished bent parts, what is the correct procedure?", ["Stack them as fast as possible in any available space", "Use leather gloves \u2014 bent sheet metal edges are sharp; stack pieces flat and stably in the designated area", "Stack pieces vertically leaning against the machine frame", "Drop parts into the nearest bin without inspecting them"], "B", "Al apilar o mover piezas dobladas terminadas, \u00bfcu\u00e1l es el procedimiento correcto?", ["Apilarlas lo m\u00e1s r\u00e1pido posible en cualquier espacio disponible", "Usar guantes de cuero: los bordes de l\u00e1mina doblada son cortantes; apilar las piezas planas y establemente en el \u00e1rea designada", "Apilar las piezas verticalmente apoyadas contra el bastidor de la m\u00e1quina", "Lanzar las piezas al contenedor m\u00e1s cercano sin inspeccionarlas"]),
      mc("q8", "What does it mean if the operator raises their hand or calls out 'stop' while you are handling material?", ["They need you to speed up", "Stop all movement immediately and wait for further instruction \u2014 the operator may have detected a hazard", "Finish what you are doing first, then stop", "It is a signal to activate the machine"], "B", "\u00bfQu\u00e9 significa si el operador levanta la mano o grita 'alto' mientras est\u00e1s manejando material?", ["Que necesita que te apures", "Detener todo movimiento de inmediato y esperar instrucciones: el operador puede haber detectado un peligro", "Terminar lo que est\u00e1s haciendo y luego detenerte", "Es una se\u00f1al para activar la m\u00e1quina"]),
      mc("q9", "As a helper, are you allowed to adjust the back gauge or make any machine settings on the press brake?", ["Yes, if the operator asks you to", "Yes, anytime to help speed up production", "No \u2014 machine settings, back gauge adjustments, and controls are the operator's responsibility only", "Only if no supervisor is present"], "C", "Como ayudante, \u00bftienes permitido ajustar el tope trasero o realizar configuraciones en la dobladora?", ["S\u00ed, si el operador te lo pide", "S\u00ed, en cualquier momento para ayudar a acelerar la producci\u00f3n", "No: las configuraciones de la m\u00e1quina, ajustes del tope trasero y controles son responsabilidad exclusiva del operador", "Solo si no hay supervisor presente"]),
      mc("q10", "What should you do if a piece of material falls or slips while being handled near the press brake?", ["Reach in quickly to catch it before it hits the machine", "Let it fall \u2014 never reach into the machine area to catch a falling piece; step back and alert the operator", "Try to kick it away from the machine", "Grab the nearest person to help immediately"], "B", "\u00bfQu\u00e9 debes hacer si una pieza de material cae o se desliza mientras se maneja cerca de la dobladora?", ["Meter la mano r\u00e1pidamente para atraparla antes de que golpee la m\u00e1quina", "Dejarla caer: nunca metas la mano en la zona de la m\u00e1quina para atrapar una pieza que cae; retrocede y alerta al operador", "Intentar detenerla con el pie", "Agarrar a la persona m\u00e1s cercana para que ayude de inmediato"])
    ]
  },
  {
    id: "radius-bender-helper",
    category: "Machine helper",
    title: "Radius Bender Helper Safety Knowledge",
    equipment: "Radius Bender",
    role: "Machine Helper",
    description: "Covers helper positioning, machine-control boundaries, PPE, material handling, communication with the operator, and when to stop work.",
    questions: [
      mc("q1", "As a helper at the radius bender, where must your hands NEVER be when the rolls are turning?", ["On the outfeed side of the machine", "Near or in the nip (pinch) point between any of the rolls \u2014 hands must stay well clear of all roll entry points while the machine is running", "On the side frame of the machine", "Near the control panel"], "B", "Como ayudante en la radiadora, \u00bfd\u00f3nde NUNCA deben estar tus manos cuando los rodillos est\u00e1n girando?", ["En el lado de salida de la m\u00e1quina", "Cerca o dentro del punto de pellizco entre cualquiera de los rodillos: las manos deben mantenerse bien alejadas de todos los puntos de entrada de los rodillos mientras la m\u00e1quina est\u00e1 en marcha", "En el bastidor lateral de la m\u00e1quina", "Cerca del panel de control"]),
      mc("q2", "When supporting the leading end of a long plate being rolled, how far should you stand from the rolls?", ["As close as possible to guide the plate precisely into the rolls", "At a safe distance on the outfeed side, supporting the weight of the material without pulling or pushing it toward the rolls", "Directly in front of the roll entry point", "Behind the machine near the back panel"], "B", "Al soportar el extremo delantero de una placa larga que se est\u00e1 rolando, \u00bfa qu\u00e9 distancia debes pararte de los rodillos?", ["Lo m\u00e1s cerca posible para guiar la placa con precisi\u00f3n hacia los rodillos", "A una distancia segura en el lado de salida, soportando el peso del material sin jalar ni empujarlo hacia los rodillos", "Directamente frente al punto de entrada de los rodillos", "Detr\u00e1s de la m\u00e1quina cerca del panel trasero"]),
      mc("q3", "Who controls the roll speed and direction during a rolling operation?", ["The helper, to keep pace with the material movement", "Either person \u2014 whoever reacts first", "The primary operator only \u2014 the helper never touches the controls", "Both the operator and helper simultaneously"], "C", "\u00bfQui\u00e9n controla la velocidad y direcci\u00f3n de los rodillos durante una operaci\u00f3n de rolado?", ["El ayudante, para mantener el ritmo con el movimiento del material", "Cualquiera de los dos: quien reaccione primero", "Solo el operador principal: el ayudante nunca toca los controles", "El operador y el ayudante simult\u00e1neamente"]),
      mc("q4", "What PPE is required for a helper working at the radius bender?", ["No PPE \u2014 helpers only carry parts", "Safety glasses, steel-toe boots, and leather work gloves when handling material; no loose clothing, rings, or jewelry", "Only a hard hat and hearing protection", "Only steel-toe boots"], "B", "\u00bfQu\u00e9 EPP se requiere para un ayudante que trabaja en la radiadora?", ["No se requiere EPP: los ayudantes solo cargan piezas", "Lentes de seguridad, botas con puntera de acero y guantes de trabajo de cuero al manejar material; sin ropa suelta, anillos ni joyer\u00eda", "Solo casco y protecci\u00f3n auditiva", "Solo botas con puntera de acero"]),
      mc("q5", "When a long section is being rolled and the free end begins to swing outward, what should the helper do?", ["Grab the swinging end with bare hands immediately", "Stand in the path of the swinging end to stop it", "Support the free end using the designated material support stand \u2014 never allow it to swing freely near personnel", "Walk away and let it fall"], "C", "Cuando una secci\u00f3n larga se est\u00e1 rolando y el extremo libre comienza a girar hacia afuera, \u00bfqu\u00e9 debe hacer el ayudante?", ["Agarrar el extremo que gira con las manos desnudas de inmediato", "Pararse en la trayectoria del extremo que gira para detenerlo", "Soportar el extremo libre usando el soporte de material designado: nunca permitir que gire libremente cerca del personal", "Alejarse y dejar que caiga"]),
      mc("q6", "If the rolled piece develops a kink or crease mid-operation, what should the helper do?", ["Continue supporting the material and say nothing", "Signal the operator to stop immediately and report the defect before continuing", "Try to straighten the kink by hand while the rolls are moving", "Increase how hard you are supporting the material"], "B", "Si la pieza rolada desarrolla una arruga o pliegue durante la operaci\u00f3n, \u00bfqu\u00e9 debe hacer el ayudante?", ["Continuar soportando el material y no decir nada", "Se\u00f1alar al operador que detenga la m\u00e1quina de inmediato y reportar el defecto antes de continuar", "Intentar enderezar la arruga con la mano mientras los rodillos est\u00e1n en movimiento", "Aumentar la fuerza con la que soportas el material"]),
      mc("q7", "What should a helper do before the start of a rolling job to help ensure safe operation?", ["Inspect the rolls for surface damage, debris, or buildup and report findings to the operator", "Adjust the center roll position to match the job", "Start the machine and test the speed", "Nothing \u2014 pre-shift checks are only the operator's job"], "A", "\u00bfQu\u00e9 debe hacer el ayudante antes de iniciar un trabajo de rolado para contribuir a una operaci\u00f3n segura?", ["Inspeccionar los rodillos para detectar da\u00f1os en la superficie, residuos o acumulaciones y reportar los hallazgos al operador", "Ajustar la posici\u00f3n del rodillo central seg\u00fan el trabajo", "Arrancar la m\u00e1quina y probar la velocidad", "Nada: las revisiones pre-turno son solo responsabilidad del operador"]),
      mc("q8", "When finished parts (rolled rings or arcs) are removed from the machine, how should a helper handle and stack them?", ["Grab edges bare-handed and stack them standing upright against the wall", "Use leather gloves; lay pieces flat and stably in the designated area \u2014 rolled edges can be sharp and pieces can roll or tip over", "Toss pieces onto the floor near the machine", "Stack them as high as possible to save floor space"], "B", "Cuando se retiran piezas terminadas (anillos o arcos rolados) de la m\u00e1quina, \u00bfc\u00f3mo debe manejarlas y apilarlas el ayudante?", ["Agarrar los bordes con las manos desnudas y apilarlas verticalmente contra la pared", "Usar guantes de cuero; colocar las piezas planas y establemente en el \u00e1rea designada: los bordes rolados pueden ser cortantes y las piezas pueden rodar o voltearse", "Lanzar las piezas al suelo cerca de la m\u00e1quina", "Apilarlas lo m\u00e1s alto posible para ahorrar espacio en el piso"]),
      mc("q9", "As a helper, are you allowed to clear a jam or adjust tooling on the radius bender without instruction?", ["Yes, if you can see the problem clearly", "Yes, if the operator is busy", "No \u2014 all jams and tooling work require full LOTO; only authorized personnel may perform these tasks", "Yes, if the machine is stopped"], "C", "Como ayudante, \u00bftienes permitido despejar un atasco o ajustar herramientas en la radiadora sin instrucciones?", ["S\u00ed, si puedes ver claramente el problema", "S\u00ed, si el operador est\u00e1 ocupado", "No: todos los atascos y trabajos de herramientas requieren LOTO completo; solo el personal autorizado puede realizar estas tareas", "S\u00ed, si la m\u00e1quina est\u00e1 detenida"]),
      mc("q10", "What should a helper do if they are not sure whether it is safe to approach the machine during a rolling operation?", ["Approach slowly and check for yourself", "Wait at a safe distance and make eye contact with the operator before approaching \u2014 never approach a running machine without the operator's awareness", "Tap the operator on the shoulder while they are operating", "Walk up to the machine and stop it yourself"], "B", "\u00bfQu\u00e9 debe hacer el ayudante si no est\u00e1 seguro de si es seguro acercarse a la m\u00e1quina durante una operaci\u00f3n de rolado?", ["Acercarse despacio y verificar por s\u00ed mismo", "Esperar a una distancia segura y hacer contacto visual con el operador antes de acercarse: nunca te acerques a una m\u00e1quina en marcha sin que el operador lo sepa", "Tocar al operador en el hombro mientras opera la m\u00e1quina", "Caminar hacia la m\u00e1quina y detenerla t\u00fa mismo"])
    ]
  },
  {
    id: "shear-line-helper",
    category: "Machine helper",
    title: "Shear Line Helper Safety Knowledge",
    equipment: "Shear Line",
    role: "Machine Helper",
    description: "Covers helper positioning, machine-control boundaries, PPE, material handling, communication with the operator, and when to stop work.",
    questions: [
      mc("q1", "As a helper at the shear line, where must you NEVER stand or reach during a cut cycle?", ["Behind the back gauge", "In front of or over the blade line, or anywhere inside the cutting zone \u2014 the blade descends at high speed and force", "To the side of the sheet being cut", "Near the hold-down clamp controls"], "B", "Como ayudante en la guillotina, \u00bfd\u00f3nde NUNCA debes pararte ni meter la mano durante un ciclo de corte?", ["Detr\u00e1s del tope trasero", "Frente a la l\u00ednea de la cuchilla o dentro de la zona de corte: la cuchilla desciende a alta velocidad y con gran fuerza", "A un lado de la l\u00e1mina que se est\u00e1 cortando", "Cerca de los controles de la prensa de sujeci\u00f3n"]),
      mc("q2", "When assisting with a large sheet on the shear, where should the helper be positioned?", ["Directly in front of the blade to guide the sheet edge into position", "On the side or outfeed end of the sheet, supporting its weight without reaching over or in front of the blade line", "Behind the back gauge to push the material forward", "Anywhere that is most convenient"], "B", "Al asistir con una l\u00e1mina grande en la guillotina, \u00bfd\u00f3nde debe posicionarse el ayudante?", ["Directamente frente a la cuchilla para guiar el borde de la l\u00e1mina hacia su posici\u00f3n", "A un lado o en el extremo de salida de la l\u00e1mina, soportando su peso sin alcanzar sobre ni frente a la l\u00ednea de la cuchilla", "Detr\u00e1s del tope trasero para empujar el material hacia adelante", "En el lugar que resulte m\u00e1s conveniente"]),
      mc("q3", "Who activates the shear foot pedal or hand control during a cut?", ["The helper, to keep the operator's hands free for material control", "Either person \u2014 whoever is ready", "The primary operator only \u2014 the helper never activates the cut control", "The supervisor"], "C", "\u00bfQui\u00e9n activa el pedal o el control de mano de la guillotina durante un corte?", ["El ayudante, para que el operador tenga las manos libres para controlar el material", "Cualquiera de los dos: quien est\u00e9 listo", "Solo el operador principal: el ayudante nunca activa el control de corte", "El supervisor"]),
      mc("q4", "What PPE is required for a helper working at the shear line?", ["No PPE \u2014 helpers only stack parts", "Safety glasses, steel-toe boots, and leather work gloves when handling sheet metal; no loose clothing, rings, or jewelry", "Only a hard hat", "Only hearing protection and a hard hat"], "B", "\u00bfQu\u00e9 EPP se requiere para un ayudante que trabaja en la guillotina?", ["No se requiere EPP: los ayudantes solo apilan piezas", "Lentes de seguridad, botas con puntera de acero y guantes de trabajo de cuero al manejar l\u00e1mina met\u00e1lica; sin ropa suelta, anillos ni joyer\u00eda", "Solo casco", "Solo protecci\u00f3n auditiva y casco"]),
      mc("q5", "After a cut is made, how should a helper handle the freshly cut sheet metal piece?", ["Grab it quickly bare-handed before it falls", "Use leather gloves at all times \u2014 freshly sheared edges are razor-sharp; carry pieces carefully and stack them flat and stably in the designated area", "Slide the piece off the table with your forearm", "Stack pieces vertically leaning against the shear frame"], "B", "Despu\u00e9s de un corte, \u00bfc\u00f3mo debe manejar el ayudante la pieza de l\u00e1mina reci\u00e9n cortada?", ["Agarrarla r\u00e1pidamente con las manos desnudas antes de que caiga", "Usar guantes de cuero siempre: los bordes reci\u00e9n cortados por guillotina son como navaja; cargar las piezas con cuidado y apilarlas planas y establemente en el \u00e1rea designada", "Deslizar la pieza de la mesa con el antebrazo", "Apilar las piezas verticalmente apoyadas contra el bastidor de la guillotina"]),
      mc("q6", "If the helper needs to reposition or adjust the sheet before a cut, when is it safe to do so?", ["Anytime \u2014 just move quickly", "Only after the blade has fully returned to home position AND the operator confirms it is safe to adjust the material", "While the hold-downs are clamping the sheet", "While the operator is programming the back gauge"], "B", "Si el ayudante necesita reposicionar o ajustar la l\u00e1mina antes de un corte, \u00bfcu\u00e1ndo es seguro hacerlo?", ["En cualquier momento: solo mu\u00e9vete r\u00e1pido", "Solo despu\u00e9s de que la cuchilla haya regresado completamente a la posici\u00f3n de inicio Y el operador confirme que es seguro ajustar el material", "Mientras las prensas de sujeci\u00f3n est\u00e1n sujetando la l\u00e1mina", "Mientras el operador est\u00e1 programando el tope trasero"]),
      mc("q7", "What should a helper do if they notice the front safety guard on the shear is missing or not in place?", ["Continue working \u2014 the guard is the operator's responsibility", "Alert the operator and supervisor immediately \u2014 the machine must not be run without a functional guard in place", "Tape a warning near the blade area and continue", "Try to reinstall the guard yourself"], "B", "\u00bfQu\u00e9 debe hacer el ayudante si nota que el protector frontal de la guillotina est\u00e1 faltante o no est\u00e1 en su lugar?", ["Continuar trabajando: el protector es responsabilidad del operador", "Alertar al operador y al supervisor de inmediato: la m\u00e1quina no debe operarse sin un protector funcional en su lugar", "Poner una advertencia cerca de la zona de la cuchilla y continuar", "Intentar reinstalar el protector t\u00fa mismo"]),
      mc("q8", "When scrap drops off the shear table after a cut, what is the correct way to remove it?", ["Reach under the blade area quickly before the next cycle", "Wait until the blade is fully at home and the operator confirms it is safe, then use gloves to remove scrap from the safe side", "Kick the scrap away with your foot while the machine is running", "Let scrap accumulate on the floor until the end of the shift"], "B", "Cuando la chatarra cae de la mesa de la guillotina despu\u00e9s de un corte, \u00bfcu\u00e1l es la forma correcta de retirarla?", ["Meter la mano bajo la zona de la cuchilla r\u00e1pidamente antes del siguiente ciclo", "Esperar a que la cuchilla est\u00e9 completamente en posici\u00f3n de inicio y el operador confirme que es seguro, luego usar guantes para retirar la chatarra por el lado seguro", "Patear la chatarra con el pie mientras la m\u00e1quina est\u00e1 en marcha", "Dejar que la chatarra se acumule en el suelo hasta el final del turno"]),
      mc("q9", "As a helper, are you allowed to change the back gauge setting or adjust the blade gap on the shear?", ["Yes, if the operator asks you", "Yes, to help speed up the job", "No \u2014 all machine settings and adjustments are the operator's responsibility only", "Only if the supervisor is not watching"], "C", "Como ayudante, \u00bftienes permitido cambiar la configuraci\u00f3n del tope trasero o ajustar la holgura de la cuchilla en la guillotina?", ["S\u00ed, si el operador te lo pide", "S\u00ed, para ayudar a acelerar el trabajo", "No: todas las configuraciones y ajustes de la m\u00e1quina son responsabilidad exclusiva del operador", "Solo si el supervisor no est\u00e1 observando"]),
      mc("q10", "What should a helper do if they feel unsafe or unsure about their position near the shear during any operation?", ["Push through \u2014 production must not stop", "Stop, step away from the machine, and communicate with the operator before continuing \u2014 no task is worth risking injury", "Stay in place and try to figure it out quietly", "Activate the machine controls to stop the cycle yourself"], "B", "\u00bfQu\u00e9 debe hacer el ayudante si se siente inseguro o no est\u00e1 seguro de su posici\u00f3n cerca de la guillotina durante cualquier operaci\u00f3n?", ["Seguir adelante: la producci\u00f3n no debe detenerse", "Detenerse, alejarse de la m\u00e1quina y comunicarse con el operador antes de continuar: ninguna tarea vale arriesgar una lesi\u00f3n", "Quedarse en su lugar e intentar resolverlo en silencio", "Activar los controles de la m\u00e1quina para detener el ciclo \u00e9l mismo"])
    ]
  },
  ...["Double Bender", "Automatic Bender", "Spiral Bender"].map((equipment) => ({
    id: equipment.toLowerCase().replaceAll(" ", "-") + "-operator",
    category: "Machine operator",
    title: `${equipment} Operator Competency`,
    equipment,
    role: "Machine Operator",
    description: `Covers ${equipment} inspection, equipment-specific hazards, setup, and observed operation.`,
    questions: [
      yn("q1", `Has the trainee reviewed the specific hazards, guards, e-stops, and LOTO points for the ${equipment}?`, "Yes"),
      yn("q2", `Can the trainee complete setup and pre-use inspection on the ${equipment} without prompting?`, "Yes"),
      yn("q3", `Can the trainee complete a supervised operating cycle on the ${equipment} safely and to quality requirements?`, "Yes"),
      textq("q4", "Trainer notes: list hazards, setup items, supervised cycles, and any restrictions.")
    ]
  })),
  {
    id: "rigging-safety",
    category: "Safety topic",
    title: "Rigging Competency",
    equipment: "Rigging",
    role: "All field/shop employees",
    description: "Documents practical rigging knowledge, inspection habits, signaling awareness, load control, and Safety accreditation.",
    questions: [
      yn("q1", "Can the employee inspect rigging before use and remove damaged rigging from service?", "Yes"),
      yn("q2", "Can the employee explain load control, pinch points, and communication before a lift?", "Yes"),
      textq("q3", "Evaluator notes: describe the practical demonstration and any restrictions.")
    ]
  },
  {
    id: "forklift-operator",
    category: "Equipment operator",
    title: "Forklift Operator Competency",
    equipment: "Forklift",
    role: "Authorized forklift operators",
    description: "Covers powered industrial truck operation, inspection, load stability, pedestrian traffic, ramps, workplace conditions, practical evaluation, refresher triggers, and certification recordkeeping.",
    evaluationChecklist: [
      { id: "pre_use", label: "Completed pre-use inspection and identified defects that require removal from service", labelEs: "Completo la inspeccion previa e identifico defectos que requieren retirar el equipo de servicio" },
      { id: "mount_dismount", label: "Mounted, dismounted, adjusted seat, and used seatbelt correctly", labelEs: "Subio, bajo, ajusto el asiento y uso el cinturon correctamente" },
      { id: "controls", label: "Identified and used travel, lift, tilt, horn, lights, parking brake, and emergency controls", labelEs: "Identifico y uso controles de traslado, elevacion, inclinacion, bocina, luces, freno de estacionamiento y emergencia" },
      { id: "load_chart", label: "Read the data plate and confirmed load weight, center, height, and attachment limits", labelEs: "Leyo la placa de datos y confirmo peso, centro, altura y limites de accesorios de la carga" },
      { id: "pickup", label: "Approached, picked, tilted, and secured the load without damaging material or equipment", labelEs: "Se acerco, levanto, inclino y aseguro la carga sin danar material ni equipo" },
      { id: "travel", label: "Traveled with forks/load low, controlled speed, clear view, and safe stopping distance", labelEs: "Manejo con unas/carga bajas, velocidad controlada, vista clara y distancia segura de frenado" },
      { id: "pedestrians", label: "Used horn, eye contact, and right-of-way controls around pedestrians and blind intersections", labelEs: "Uso bocina, contacto visual y controles de paso cerca de peatones e intersecciones sin visibilidad" },
      { id: "ramps", label: "Handled ramps or grades correctly with load uphill and no turning on the ramp", labelEs: "Manejo rampas o pendientes correctamente con la carga cuesta arriba y sin girar en la rampa" },
      { id: "stacking", label: "Stacked, unstacked, and placed loads square, stable, and within rated capacity", labelEs: "Apilo, desapilo y coloco cargas cuadradas, estables y dentro de la capacidad nominal" },
      { id: "shutdown", label: "Parked safely, lowered forks, set brake, neutralized controls, and shut down properly", labelEs: "Estaciono seguro, bajo las unas, puso freno, neutralizo controles y apago correctamente" }
    ],
    questions: [
      mc("q1", "A forklift must be examined:", ["Before being placed into service", "Before you operate it", "At least daily", "All the above"], "D", "Un montacargas debe ser inspeccionado:", ["Antes de ponerse en servicio", "Antes de operarlo", "Al menos diariamente", "Todas las anteriores"]),
      mc("q2", "From a safety standpoint, one of the most serious forklift defects is:", ["Brake failure", "Low fuel or battery charge", "Broken lights", "Worn tires"], "A", "Desde el punto de vista de seguridad, uno de los defectos mas graves de un montacargas es:", ["Falla de frenos", "Poco combustible o carga de bateria", "Luces rotas", "Llantas desgastadas"]),
      mc("q3", "A forklift's rated capacity must be:", ["Stenciled on the overhead guard", "Stenciled on the counterweight", "Imprinted on the nameplate", "None of the above"], "C", "La capacidad nominal de un montacargas debe estar:", ["Marcada en el techo protector", "Marcada en el contrapeso", "Impresa en la placa de datos", "Ninguna de las anteriores"]),
      mc("q4", "Loads heavier than the forklift's rated capacity may be picked up provided:", ["The load center is less than the dimension shown on the capacity plate", "Extra weight is added to the counterweight", "The distance to be traveled is slight", "None of the above"], "D", "Se pueden levantar cargas mas pesadas que la capacidad nominal siempre que:", ["El centro de carga sea menor que la dimension en la placa de capacidad", "Se agregue peso extra al contrapeso", "La distancia a recorrer sea corta", "Ninguna de las anteriores"]),
      mc("q5", "Load center is measured from the:", ["Drive axle centerline to a point halfway through the load", "Vertical face of the forks to a point halfway through the load", "Drive axle centerline to the load's center of gravity", "Vertical face of the forks to the load's center of gravity"], "D", "El centro de carga se mide desde:", ["La linea central del eje motriz hasta la mitad de la carga", "La cara vertical de las unas hasta la mitad de la carga", "La linea central del eje motriz hasta el centro de gravedad de la carga", "La cara vertical de las unas hasta el centro de gravedad de la carga"]),
      mc("q6", "When picking up an unevenly distributed load, the heavy end/side should be:", ["Towards the fork tips", "Toward the load backrest", "Toward either the right or left side", "None of the above"], "B", "Al levantar una carga distribuida de forma despareja, el lado/extremo pesado debe estar:", ["Hacia las puntas de las unas", "Hacia el respaldo de carga", "Hacia el lado derecho o izquierdo", "Ninguna de las anteriores"]),
      mc("q7", "It is permissible to overload the forklift by 25% if additional counterweights are added.", ["True", "False"], "B", "Es permitido sobrecargar el montacargas un 25% si se agregan contrapesos adicionales.", ["Verdadero", "Falso"]),
      mc("q8", "When traveling with a load, the mast should be tilted back.", ["True", "False"], "A", "Al desplazarse con una carga, el mastil debe estar inclinado hacia atras.", ["Verdadero", "Falso"]),
      mc("q9", "It is a good practice to keep the load against the mast as much as possible.", ["True", "False"], "A", "Es buena practica mantener la carga contra el mastil lo mas posible.", ["Verdadero", "Falso"]),
      mc("q10", "When taking a load up a ramp with greater than a 10% slope, the forks should be on the up side.", ["True", "False"], "A", "Al subir una carga por una rampa con pendiente mayor al 10%, las unas deben estar del lado de arriba.", ["Verdadero", "Falso"]),
      mc("q11", "When traveling up an incline, keep the load on the down side.", ["True", "False"], "B", "Al subir una pendiente, mantenga la carga del lado de abajo.", ["Verdadero", "Falso"]),
      mc("q12", "When driving across railroad tracks, operators should:", ["Slow down and cross at a tight angle so both wheels cross at the same time", "Slow down and cross at an angle so only one wheel hits the tracks at a time", "Turn around and cross in reverse", "None of the above"], "B", "Al cruzar vias de tren, los operadores deben:", ["Bajar la velocidad y cruzar en angulo cerrado para que ambas ruedas crucen a la vez", "Bajar la velocidad y cruzar en angulo para que solo una rueda toque las vias a la vez", "Dar la vuelta y cruzar en reversa", "Ninguna de las anteriores"]),
      mc("q13", "A forklift's horn should be used:", ["To warn pedestrians and other traffic at intersections", "To make workers get out of your way", "To let your supervisor know you are busy", "To establish your right of way"], "A", "La bocina de un montacargas debe usarse:", ["Para advertir a peatones y otro trafico en intersecciones", "Para hacer que los trabajadores se quiten del camino", "Para avisar a su supervisor que esta ocupado", "Para establecer su derecho de paso"]),
      mc("q14", "When driving in reverse, the operator should:", ["Face the direction of travel", "Sound the horn before beginning travel", "Drive slower than when traveling forward", "All the above"], "D", "Al manejar en reversa, el operador debe:", ["Mirar en la direccion de avance", "Tocar la bocina antes de comenzar", "Manejar mas despacio que hacia adelante", "Todas las anteriores"]),
      mc("q15", "If you are not able to see because of a large load or are traveling in reverse, you can use a spotter.", ["True", "False"], "A", "Si no puede ver por una carga grande o va en reversa, puede usar un senalero.", ["Verdadero", "Falso"]),
      mc("q16", "It is ok to pass another forklift in a narrow or tight aisle way.", ["True", "False"], "B", "Esta bien rebasar a otro montacargas en un pasillo angosto o estrecho.", ["Verdadero", "Falso"]),
      mc("q17", "When parking an unattended forklift, the operator should:", ["Set the brakes", "Lower the forks so the tips touch the ground", "Place directional controls in neutral", "All the above"], "D", "Al estacionar un montacargas desatendido, el operador debe:", ["Poner los frenos", "Bajar las unas hasta que las puntas toquen el suelo", "Poner los controles de direccion en neutral", "Todas las anteriores"]),
      mc("q18", "You can leave a forklift unattended while refueling provided you are only adding:", ["10 gallons of fuel", "80 gallons of fuel", "3 gallons of fuel", "None of the above"], "D", "Puede dejar un montacargas desatendido mientras reabastece combustible siempre que solo agregue:", ["10 galones de combustible", "80 galones de combustible", "3 galones de combustible", "Ninguna de las anteriores"]),
      mc("q19", "You are allowed to jump from a tipping forklift, provided you are fast enough.", ["True", "False"], "B", "Se permite saltar de un montacargas que se esta volcando, siempre que sea lo suficientemente rapido.", ["Verdadero", "Falso"]),
      mc("q20", "Under no condition should anyone be permitted under the elevated forks or loads.", ["True", "False"], "A", "Bajo ninguna condicion se debe permitir a nadie debajo de las unas o cargas elevadas.", ["Verdadero", "Falso"])
    ]
  },
  {
    id: "crane-operator",
    category: "Equipment operator",
    title: "Crane Operator Competency",
    equipment: "Crane",
    role: "Crane operators / operators in training",
    description: "Covers equipment-specific safe operation, load/capacity information, power line hazards, ground/support conditions, operational aids, assigned hoisting activities, and documented evaluation.",
    evaluationChecklist: [
      { id: "pre_use", label: "Completed pre-use inspection of pendant/radio controls, hook, latch, wire rope or chain, bridge/trolley, limit devices, and visible defects", labelEs: "Completo inspeccion previa de botonera/radio control, gancho, seguro, cable o cadena, puente/trole, limites y defectos visibles" },
      { id: "controls", label: "Identified hoist, bridge, trolley, emergency stop, warning device, and direction controls before operating", labelEs: "Identifico controles de polipasto, puente, trole, paro de emergencia, advertencia y direccion antes de operar" },
      { id: "capacity", label: "Confirmed crane, hoist, rigging, and below-the-hook capacity before lifting", labelEs: "Confirmo capacidad de grua, polipasto, rigging y dispositivo bajo gancho antes de levantar" },
      { id: "rigging", label: "Verified load is balanced, rigged correctly, hook latch closed, and sling angles acceptable", labelEs: "Verifico que la carga este balanceada, correctamente aparejada, seguro del gancho cerrado y angulos de eslinga aceptables" },
      { id: "test_lift", label: "Performed a controlled test lift and checked load balance before traveling", labelEs: "Realizo levantamiento de prueba controlado y reviso balance de carga antes de trasladar" },
      { id: "travel_path", label: "Cleared travel path, kept personnel out from under the load, and used warnings before movement", labelEs: "Despejo ruta de traslado, mantuvo personal fuera de debajo de la carga y uso advertencias antes de mover" },
      { id: "smooth_control", label: "Used smooth controlled movements without side loading, sudden starts/stops, or swinging the load", labelEs: "Uso movimientos suaves y controlados sin carga lateral, arranques/paros bruscos ni balancear la carga" },
      { id: "landing", label: "Landed the load on stable support with hands/body clear of pinch points", labelEs: "Coloco la carga sobre soporte estable con manos/cuerpo fuera de puntos de atrapamiento" },
      { id: "communication", label: "Followed one designated signal person or radio communication plan when assistance was required", labelEs: "Siguio a una sola persona designada para senales o plan de comunicacion por radio cuando se requirio ayuda" },
      { id: "shutdown", label: "Returned hook/control to safe position, removed rigging from service if damaged, and reported issues", labelEs: "Dejo gancho/control en posicion segura, retiro rigging danado de servicio y reporto problemas" }
    ],
    questions: [
      mc("q1", "It is critical that all cranes are properly maintained, inspected, and operated safely.", ["True", "False"], "A", "Es critico que todas las gruas esten correctamente mantenidas, inspeccionadas y operadas de forma segura.", ["Verdadero", "Falso"]),
      mc("q2", "Which of the following describes safe operating procedures for an overhead crane?", ["Operators must be in control of the load always", "Movements must be made smoothly and deliberately", "Operate at a controlled speed", "All the above"], "D", "Cual de las siguientes describe procedimientos seguros de operacion de una grua puente?", ["El operador debe tener control de la carga en todo momento", "Los movimientos deben ser suaves y deliberados", "Operar a velocidad controlada", "Todas las anteriores"]),
      mc("q3", "Since most cranes are very big and easily seen, there is no need to sound the crane's siren to alert pedestrians of crane movements.", ["True", "False"], "B", "Como la mayoria de las gruas son grandes y faciles de ver, no hace falta sonar la sirena para alertar a los peatones de los movimientos de la grua.", ["Verdadero", "Falso"]),
      mc("q4", "What are some of the potential injuries that can occur while maneuvering suspended loads?", ["Caught between load and another stationary object", "Struck by swinging load", "Hands pinched by load or lifting device", "All the above"], "D", "Cuales son algunas lesiones potenciales que pueden ocurrir al maniobrar cargas suspendidas?", ["Quedar atrapado entre la carga y otro objeto fijo", "Ser golpeado por una carga que oscila", "Manos machucadas por la carga o dispositivo de izaje", "Todas las anteriores"]),
      mc("q5", "When transporting a load using a radio remote controlled crane, where would you not position yourself?", ["In between the load and an object", "In a blind spot", "Under the load", "All the above"], "D", "Al transportar una carga con una grua de control remoto por radio, donde NO debe ubicarse?", ["Entre la carga y un objeto", "En un punto ciego", "Debajo de la carga", "Todas las anteriores"]),
      mc("q6", "A tag line or no-touch tool should be used to avoid hand injuries.", ["True", "False"], "A", "Se debe usar una cuerda guia o herramienta sin contacto para evitar lesiones en las manos.", ["Verdadero", "Falso"]),
      mc("q7", "When working near a suspended load, how far away from the load should you be?", ["5 ft", "10 ft", "30 ft", "At least the height that the load is off the ground"], "D", "Al trabajar cerca de una carga suspendida, a que distancia de la carga debe estar?", ["5 pies", "10 pies", "30 pies", "Al menos la altura a la que la carga esta del suelo"]),
      mc("q8", "One of the causes of falling or dropped loads is:", ["Overloading of the crane", "Lifting loads that are within the crane's capacity", "Operating very slow", "Using no-touch tools to maneuver loads"], "A", "Una de las causas de cargas que caen o se sueltan es:", ["Sobrecargar la grua", "Levantar cargas dentro de la capacidad de la grua", "Operar muy despacio", "Usar herramientas sin contacto para maniobrar cargas"]),
      mc("q9", "To make sure the load is stable and balanced correctly, the crane operator should:", ["Use a lifting device rated for twice the load's weight", "Only lift the load a few inches off the ground at first", "Assure your slings are not damaged", "Make the lift very fast so there is no time for the load to fall"], "B", "Para asegurar que la carga este estable y balanceada correctamente, el operador debe:", ["Usar un dispositivo de izaje con capacidad del doble del peso de la carga", "Primero levantar la carga solo unas pulgadas del suelo", "Asegurar que las eslingas no esten danadas", "Hacer el levantamiento muy rapido para que no haya tiempo de que la carga caiga"]),
      mc("q10", "Which of the following is the primary way to avoid crane injuries while boarding and de-boarding a cab-operated crane that is already occupied by another operator?", ["Wear the appropriate PPE", "Follow proper LOTO procedures", "Maintain clear communication", "Maintain good housekeeping"], "C", "Cual es la forma principal de evitar lesiones al subir y bajar de una grua operada desde cabina que ya esta ocupada por otro operador?", ["Usar el EPP adecuado", "Seguir procedimientos de bloqueo y etiquetado (LOTO)", "Mantener comunicacion clara", "Mantener buen orden y limpieza"]),
      mc("q11", "Equipment inspections can be completed at any time during your shift.", ["True", "False"], "B", "Las inspecciones del equipo se pueden completar en cualquier momento durante el turno.", ["Verdadero", "Falso"]),
      mc("q12", "A wire rope must be changed when how many broken wires are found in one lay of the rope?", ["16", "8", "12", "6"], "C", "Un cable de acero debe cambiarse cuando se encuentran cuantos hilos rotos en un paso (lay) del cable?", ["16", "8", "12", "6"]),
      mc("q13", "Upper limit switches can be used as operational stops if you are paying attention.", ["True", "False"], "B", "Los interruptores de limite superior se pueden usar como topes operativos si uno pone atencion.", ["Verdadero", "Falso"]),
      mc("q14", "A professional operator knows that he can safely exceed the lifting capacity of the crane by 10% if he is cautious.", ["True", "False"], "B", "Un operador profesional sabe que puede exceder con seguridad la capacidad de izaje de la grua en un 10% si es cuidadoso.", ["Verdadero", "Falso"]),
      mc("q15", "It is ok to take a load over an employee if they tell you to.", ["True", "False"], "B", "Esta bien pasar una carga sobre un empleado si el se lo indica.", ["Verdadero", "Falso"]),
      mc("q16", "A professional operator does not need help from a co-worker when operating in a blind spot.", ["True", "False"], "B", "Un operador profesional no necesita ayuda de un companero cuando opera en un punto ciego.", ["Verdadero", "Falso"]),
      mc("q17", "A bridge that is not square (racked) will cause damage to the rails, crane wheels, or other parts of the crane.", ["True", "False"], "A", "Un puente que no esta a escuadra (desalineado) causara dano a los rieles, ruedas de la grua u otras partes de la grua.", ["Verdadero", "Falso"]),
      mc("q18", "When rigging a load, the best way to feed the sling under the load is:", ["Using your hands", "Asking a co-worker to do it", "No-touch tool", "Throwing it under the load"], "C", "Al aparejar una carga, la mejor manera de pasar la eslinga debajo de la carga es:", ["Usando las manos", "Pidiendo a un companero que lo haga", "Herramienta sin contacto", "Lanzandola debajo de la carga"]),
      mc("q19", "Which of the following should not have any drift:", ["Hoist", "Trolley", "Bridge", "All the above"], "D", "Cual de los siguientes no debe tener ningun desplazamiento (drift):", ["Polipasto", "Trole", "Puente", "Todas las anteriores"]),
      mc("q20", "Where do you position the block before lifting the load?", ["To the left of the load", "Directly above it", "To the right of the load", "Whatever is convenient"], "B", "Donde se posiciona el bloque (gancho) antes de levantar la carga?", ["A la izquierda de la carga", "Directamente encima de ella", "A la derecha de la carga", "Donde sea conveniente"])
    ]
  },
  {
    id: "telehandler-operator",
    category: "Equipment operator",
    title: "Skytrak / Telehandler Operator Competency",
    equipment: "Skytrak / Telehandler",
    role: "Machine Operator",
    description: "Covers pre-operation inspection, boom/load charts, stability on uneven ground, outriggers if equipped, attachments, overhead hazards, and final observed operation.",
    evaluationChecklist: [
      { id: "pre_use", label: "Completed pre-use inspection of tires, forks/attachment, boom, hydraulics, alarms, and visible damage", labelEs: "Completo inspeccion previa de llantas, unas/accesorio, pluma, hidraulicos, alarmas y dano visible" },
      { id: "mount_dismount", label: "Mounted, dismounted, adjusted seat, and used seatbelt correctly", labelEs: "Subio, bajo, ajusto el asiento y uso el cinturon correctamente" },
      { id: "controls", label: "Identified travel, lift, boom extend/retract, tilt, stabilizer/outrigger, horn, and emergency controls", labelEs: "Identifico controles de traslado, elevacion, extender/retraer pluma, inclinacion, estabilizadores, bocina y emergencia" },
      { id: "load_chart", label: "Read the load chart and confirmed boom angle, reach, attachment, and load limits before lifting", labelEs: "Leyo la tabla de carga y confirmo angulo de pluma, alcance, accesorio y limites de carga antes de levantar" },
      { id: "site_setup", label: "Evaluated ground conditions, slope, overhead hazards, pedestrian traffic, and swing/landing area", labelEs: "Evaluo condiciones del suelo, pendiente, peligros aereos, trafico peatonal y area de giro/descarga" },
      { id: "pickup", label: "Approached and picked the load squarely with boom low/retracted and load secured", labelEs: "Se acerco y levanto la carga de forma cuadrada con pluma baja/retraida y carga asegurada" },
      { id: "travel", label: "Traveled with boom low and retracted, controlled speed, clear view, and safe stopping distance", labelEs: "Manejo con pluma baja y retraida, velocidad controlada, vista clara y distancia segura de frenado" },
      { id: "placement", label: "Raised, extended, placed, and withdrew from load without sudden movement or loss of stability", labelEs: "Levanto, extendio, coloco y retiro la carga sin movimientos bruscos ni perdida de estabilidad" },
      { id: "communication", label: "Used spotter or signals when visibility, overhead hazards, or load placement required assistance", labelEs: "Uso observador o senales cuando la visibilidad, peligros aereos o colocacion de carga requirieron ayuda" },
      { id: "shutdown", label: "Parked safely, lowered attachment, retracted boom, set brake, neutralized controls, and shut down properly", labelEs: "Estaciono seguro, bajo accesorio, retrajo pluma, puso freno, neutralizo controles y apago correctamente" }
    ],
    questions: [
      mc("q1", "What determines the maximum safe load at a given boom length/angle?", ["Operator's judgment", "The machine's load chart", "The size of the forks", "Ground color"], "B", "Que determina la carga maxima segura segun el largo/angulo de la pluma?", ["El criterio del operador", "La tabla de carga de la maquina", "El tamano de las unas", "El color del suelo"]),
      mc("q2", "What must be checked before extending the boom?", ["Fuel level only", "Radio channel", "Tire brand", "Ground stability, overhead clearance, and machine level; outriggers if equipped"], "D", "Que se debe revisar antes de extender la pluma?", ["Solo nivel de combustible", "Canal de radio", "Marca de llantas", "Estabilidad del suelo, espacio libre arriba y nivel de la maquina; estabilizadores si los tiene"]),
      mc("q3", "What is the main tip-over risk with telehandlers?", ["Extending the boom too far with too heavy a load, especially on uneven ground", "Driving too slowly", "Using low beam headlights", "Parking on flat ground"], "A", "Cual es el principal riesgo de volcadura con telehandlers?", ["Extender demasiado la pluma con una carga muy pesada, especialmente en terreno irregular", "Manejar muy despacio", "Usar luces bajas", "Estacionarse en terreno plano"]),
      mc("q4", "What should the operator do before lifting near overhead power lines?", ["Ignore them if the load is light", "Only worry about lines below 10 feet", "Maintain required clearance distance and get a spotter if needed", "Touch the line briefly to test it"], "C", "Que debe hacer el operador antes de levantar cerca de lineas electricas aereas?", ["Ignorarlas si la carga es ligera", "Preocuparse solo por lineas debajo de 10 pies", "Mantener la distancia requerida y usar observador si es necesario", "Tocar la linea brevemente para probarla"]),
      mc("q5", "How should the load be carried while traveling?", ["Boom fully raised for visibility", "Boom low and retracted, load tilted back", "Boom fully extended for reach", "It does not matter"], "B", "Como se debe transportar la carga al manejar?", ["Pluma completamente levantada para visibilidad", "Pluma baja y retraida, carga inclinada hacia atras", "Pluma completamente extendida para alcance", "No importa"]),
      mc("q6", "What must be done before dismounting the machine?", ["Lower the load/forks, set park brake, neutral gears, shut down", "Leave the load raised for the next operator", "Just turn the key off", "Sound the horn once"], "A", "Que se debe hacer antes de bajarse de la maquina?", ["Bajar la carga/unas, poner freno de estacionamiento, neutral y apagar", "Dejar la carga levantada para el siguiente operador", "Solo apagar la llave", "Tocar la bocina una vez"]),
      mc("q7", "What PPE is required when operating a telehandler?", ["No PPE required in the cab", "Only gloves", "Only a hard hat", "Hard hat, safety glasses, high-visibility vest, seatbelt worn at all times"], "D", "Que EPP se requiere al operar un telehandler?", ["No se requiere EPP en la cabina", "Solo guantes", "Solo casco", "Casco, lentes de seguridad, chaleco de alta visibilidad y cinturon siempre puesto"]),
      yn("q8", "Can the operator identify the load chart, stability limits, and overhead hazards without help?", "Yes", "Puede el operador identificar la tabla de carga, limites de estabilidad y peligros aereos sin ayuda?"),
      textq("q9", "Trainer notes: describe the supervised work observed and any limits or corrective actions.", "Notas del instructor: describa el trabajo supervisado observado y cualquier limite o accion correctiva.")
    ]
  },
  {
    id: "signal-person",
    category: "Equipment support",
    title: "Crane Signal Person Qualification",
    equipment: "Crane signals",
    role: "Signal persons",
    description: "Covers hand/radio signals, signal application, crane limitations, swing/stopping dynamics, boom deflection, practical demonstration, documentation, and retraining if performance shows a gap.",
    questions: [
      mc("q1", "What must a signal person know and understand?", ["Only the operator's name", "The type of signals used and how to apply them correctly", "Only the load weight", "Only where the truck is parked"], "B"),
      mc("q2", "What crane behavior should a signal person understand?", ["Swinging and stopping loads and boom deflection", "Paint color", "Fuel brand", "Office paperwork"], "A"),
      mc("q3", "How should signal person qualification be confirmed?", ["A supervisor guesses", "Oral/written test plus practical test by a qualified evaluator", "The employee says they know it", "Only by attendance"], "B"),
      yn("q4", "Does the documentation identify which signal types the employee is qualified to use?", "Yes"),
      textq("q5", "Evaluator notes: document hand signals, radio signals, practical test, and any limits.")
    ]
  },
  {
    id: "aerial-lift-operator",
    category: "Equipment operator",
    title: "Aerial Lift Operator Competency",
    equipment: "Aerial lift / boom lift / scissor lift",
    role: "Authorized lift operators",
    description: "Covers fall, electrical, struck-by, falling object, tip-over, ejection, load capacity, pre-start inspections, manufacturer instructions, worksite hazards, PPE, and practical demonstration.",
    questions: [
      mc("q1", "Who may operate an aerial lift?", ["Anyone on the crew", "Only trained and authorized workers", "Only the newest employee", "Anyone with a harness"], "B"),
      mc("q2", "What hazards must the operator recognize?", ["Fall, electrical, struck-by, falling object, tip-over, ejection, and entanglement hazards", "Only bad weather", "Only vehicle traffic", "Only sharp edges"], "A"),
      mc("q3", "What must be checked before operating the lift?", ["Pre-start inspection, controls, tires/wheels, leaks, alarms, emergency controls, PPE, and manufacturer requirements", "Only the battery", "Only the platform gate", "Only the paint condition"], "A"),
      mc("q4", "When is retraining appropriate?", ["After an incident, changed hazards, different lift type, or improper operation", "Never", "Only every 20 years", "Only after promotion"], "A"),
      yn("q5", "Can the trainee demonstrate safe setup, travel, elevation, lowering, and emergency controls?", "Yes"),
      textq("q6", "Evaluator notes: document lift type, worksite conditions, practical demonstration, and restrictions.")
    ]
  },
  {
    id: "machine-guarding-loto",
    category: "Safety topic",
    title: "Machine Guarding and Lockout/Tagout",
    equipment: "Machine guarding / LOTO",
    role: "Machine operators, helpers, maintenance, supervisors",
    description: "Covers point-of-operation hazards, ingoing nip points, rotating parts, guards, danger zones, energy sources, authorized/affected employee roles, lock/tag limitations, and retraining triggers.",
    questions: [
      mc("q1", "What is the point of operation?", ["Where work is performed on the material", "The break room", "The electrical panel only", "The parking area"], "A"),
      mc("q2", "What hazards should guarding protect against?", ["Point of operation, nip points, rotating parts, flying chips, and sparks", "Only dust", "Only noise", "Only housekeeping"], "A"),
      mc("q3", "What must authorized employees understand for lockout/tagout?", ["Energy sources, magnitude, isolation methods, and control procedures", "Only where locks are stored", "Only machine color", "Only production rates"], "A"),
      mc("q4", "What is true about tags?", ["They are warning devices and do not provide physical restraint like locks", "They replace all locks", "They may be ignored", "They are decorative"], "A"),
      yn("q5", "Can the employee identify guards, danger zones, energy sources, and when LOTO is required?", "Yes"),
      textq("q6", "Evaluator notes: document machines reviewed, energy sources, practical demonstration, and retraining needs.")
    ]
  },
  {
    id: "fall-protection",
    category: "Safety topic",
    title: "Fall Protection Training",
    equipment: "Fall protection",
    role: "Employees exposed to fall hazards",
    description: "Covers fall hazard recognition, correct use/inspection of fall protection systems, employee roles, controlled access/warning systems when used, material handling, overhead protection, certification record, and retraining triggers.",
    questions: [
      mc("q1", "What is the first thing fall protection training should help employees do?", ["Recognize fall hazards", "Work faster", "Avoid paperwork", "Choose lunch area"], "A"),
      mc("q2", "What must employees understand about fall protection systems?", ["Correct use, inspection, maintenance, disassembly, and limitations", "Only the brand name", "Only the color", "Only storage location"], "A"),
      mc("q3", "When is retraining needed?", ["When workplace or equipment changes make prior training obsolete, or knowledge/use is inadequate", "Never", "Only when a new year starts", "Only after payroll asks"], "A"),
      yn("q4", "Can the employee inspect and explain the fall protection equipment used on this job/site?", "Yes"),
      textq("q5", "Evaluator notes: document systems used, hazards reviewed, practical demonstration, and restrictions.")
    ]
  },
  {
    id: "heat-illness",
    category: "Safety topic",
    title: "Heat Illness Prevention",
    equipment: "Heat exposure",
    role: "All employees / supervisors",
    description: "Covers heat illness signs and symptoms, first aid, emergency response, acclimatization, personal risk factors, hydration, electrolyte replacement, rest breaks, shade/cooling areas, and supervisor response.",
    questions: [
      mc("q1", "What should workers be trained to recognize during hot work?", ["Signs and symptoms of heat-related illness", "Only production goals", "Only lunch schedule", "Only wind speed"], "A"),
      mc("q2", "What should happen when a worker shows possible heat illness symptoms?", ["Provide first aid immediately and contact emergency help when needed", "Wait until the end of shift", "Send them to work alone", "Ignore it if they drank water"], "A"),
      mc("q3", "What helps prevent heat illness?", ["Water, rest, shade/cooling, acclimatization, and work/rest planning", "Skipping breaks", "Only drinking at lunch", "Wearing extra layers"], "A"),
      yn("q4", "Can the employee explain where water, rest, shade/cooling, and emergency help are available?", "Yes"),
      textq("q5", "Trainer notes: document site heat controls, acclimatization plan, and supervisor responsibilities.")
    ]
  },
  {
    id: "fire-extinguisher",
    category: "Safety topic",
    title: "Portable Fire Extinguisher Awareness",
    equipment: "Fire extinguisher",
    role: "Employees / designated extinguisher users",
    description: "Covers evacuation expectations, alarm/emergency response, basic extinguisher principles, incipient-stage fire hazards, designated-user training, and annual awareness where extinguishers are provided for employee use.",
    questions: [
      mc("q1", "Before attempting to use an extinguisher, what should happen first?", ["Sound the alarm and follow emergency procedures", "Close your eyes", "Move closer without checking conditions", "Ask payroll"], "A"),
      mc("q2", "What type of fire response is extinguisher training generally focused on?", ["Incipient-stage/small developing fires when safe and authorized", "Fully involved fires", "Any fire no matter size", "Only outdoor fires"], "A"),
      mc("q3", "What should employees understand if they are not designated to fight fires?", ["Evacuate according to the emergency action plan", "Always fight the fire", "Hide nearby", "Return for tools"], "A"),
      yn("q4", "Can the employee identify extinguisher locations, emergency exits, and when to evacuate?", "Yes"),
      textq("q5", "Trainer notes: document whether this was awareness only or designated-user hands-on training.")
    ]
  },
  {
    id: "welding-hot-work",
    category: "Safety topic",
    title: "Welding and Hot Work Safety",
    equipment: "Welding / hot work",
    role: "Welders / hot work operators / fire watch",
    description: "ENGLISH — Purpose and Scope\nThis program prevents fires, explosions, burns, electric shock, harmful fume and gas exposure, and radiation injury during welding, cutting, and brazing. It applies to all Valor Steel employees, supervisors, and contractors doing hot work in shops, fabrication and maintenance areas, and temporary field locations, under OSHA 29 CFR 1910 Subpart Q. This written test does not replace hands-on training, task-specific evaluation, or required hot work authorization.\n\nESPAÑOL — Proposito y Alcance\nEste programa previene incendios, explosiones, quemaduras, descargas electricas, exposicion danina a humos y gases, y lesiones por radiacion durante la soldadura, el corte y el soldeo. Aplica a todos los empleados, supervisores y contratistas de Valor Steel que realizan trabajo en caliente en talleres, areas de fabricacion y mantenimiento, y lugares temporales de campo, bajo OSHA 29 CFR 1910 Subparte Q. Este examen escrito no reemplaza la capacitacion practica, la evaluacion especifica de la tarea ni la autorizacion requerida de trabajo en caliente.\n\nENGLISH — Roles and Fire Watch\nSupervisors / Permit Authorizing Individuals verify workers are qualified, inspect non-designated areas before authorizing work, confirm combustible controls, fire protection, ventilation and PPE, and can stop unsafe work. Welders inspect equipment, follow approved procedures and permit conditions, and report defects. A fire watch stays dedicated to watching, keeps extinguishing equipment within reach, and monitors during the work and for at least 30 minutes after it is finished.\n\nESPAÑOL — Funciones y Vigilancia de Incendios\nLos supervisores / personas que autorizan permisos verifican que los trabajadores esten calificados, inspeccionan las areas no designadas antes de autorizar el trabajo, confirman los controles de combustibles, proteccion contra incendios, ventilacion y EPP, y pueden detener el trabajo inseguro. Los soldadores inspeccionan el equipo, siguen los procedimientos aprobados y las condiciones del permiso, y reportan defectos. La vigilancia de incendios se mantiene dedicada a observar, tiene el equipo de extincion al alcance, y vigila durante el trabajo y por al menos 30 minutos despues de terminar.\n\nENGLISH — Hazard Assessment and Controls\nBefore the job, identify combustibles, hidden and adjacent spaces, coatings and base metals, confined spaces, energized equipment, gases and nearby personnel, and review the Safety Data Sheets. Use local exhaust ventilation at the source where practical; evaluate exposure to manganese, hexavalent chromium, zinc oxide and other contaminants, and never rely on odor or visible smoke to judge exposure. Shield nearby workers from arc radiation with noncombustible screens or curtains. In confined spaces, apply the confined-space program, test the atmosphere (acceptable oxygen 19.5%-23.5%), and keep cylinders and power sources outside where required.\n\nESPAÑOL — Evaluacion de Peligros y Controles\nAntes del trabajo, identifique combustibles, espacios ocultos y adyacentes, recubrimientos y metales base, espacios confinados, equipo energizado, gases y personal cercano, y revise las Hojas de Datos de Seguridad. Use ventilacion por extraccion local en el origen cuando sea posible; evalue la exposicion a manganeso, cromo hexavalente, oxido de zinc y otros contaminantes, y nunca confie en el olor ni el humo visible para juzgar la exposicion. Proteja a los trabajadores cercanos de la radiacion del arco con pantallas o cortinas no combustibles. En espacios confinados, aplique el programa de espacios confinados, pruebe la atmosfera (oxigeno aceptable 19.5%-23.5%), y mantenga los cilindros y las fuentes de poder afuera cuando se requiera.\n\nENGLISH — Fire Prevention and Hot Work Permits\nRoutine work may proceed without a daily permit only in formally designated fire-resistant welding areas. Everywhere else, obtain a signed Hot Work Permit before starting; Valor Steel permits are valid for one shift and one location, and must be reauthorized after any change in conditions, location or shift. Move combustibles at least 35 feet from the operation, or protect them with approved fire-resistant covers or shields, and inspect the opposite sides of walls and floors for ignition hazards. Keep suitable, inspected extinguishing equipment ready (Valor standard: at least one 10-lb ABC extinguisher). Never do hot work in explosive atmospheres or on uncleaned containers that held flammables.\n\nESPAÑOL — Prevencion de Incendios y Permisos de Trabajo en Caliente\nEl trabajo rutinario puede realizarse sin permiso diario solo en areas de soldadura designadas y resistentes al fuego. En cualquier otro lugar, obtenga un Permiso de Trabajo en Caliente firmado antes de comenzar; los permisos de Valor son validos por un turno y un lugar, y deben reautorizarse despues de cualquier cambio de condiciones, lugar o turno. Mueva los combustibles al menos 35 pies de la operacion, o protejalos con cubiertas o barreras resistentes al fuego aprobadas, e inspeccione el lado opuesto de paredes y pisos por peligros de ignicion. Mantenga listo el equipo de extincion adecuado e inspeccionado (estandar de Valor: al menos un extintor ABC de 10 lb). Nunca realice trabajo en caliente en atmosferas explosivas ni en contenedores sin limpiar que contuvieron inflamables.\n\nENGLISH — Personal Protective Equipment\nUse ANSI/ISEA Z87.1 safety glasses with side shields under a welding helmet or face shield, and select the filter shade based on the process and current. Wear flame-resistant clothing, leather welding gloves, and protective leather footwear; avoid meltable synthetic garments and open cuffs or pockets that trap sparks. Where engineering and work-practice controls cannot adequately control exposure, use NIOSH-approved respiratory protection under a compliant respirator program (medical evaluation, fit testing, training). Assess noise and provide hearing protection where applicable.\n\nESPAÑOL — Equipo de Proteccion Personal\nUse lentes de seguridad ANSI/ISEA Z87.1 con protectores laterales debajo de un casco o careta de soldar, y elija el tono del filtro segun el proceso y la corriente. Use ropa resistente a la flama, guantes de soldar de cuero y calzado de proteccion de cuero; evite prendas sinteticas que se derriten y punos o bolsillos abiertos que atrapan chispas. Cuando los controles de ingenieria y de practicas de trabajo no controlen la exposicion adecuadamente, use proteccion respiratoria aprobada por NIOSH bajo un programa de respiradores conforme (evaluacion medica, prueba de ajuste, capacitacion). Evalue el ruido y proporcione proteccion auditiva cuando corresponda.\n\nENGLISH — Equipment-Specific Safe Practices\nArc welding: before each shift inspect the power supply, insulation, connectors, electrode holders, work clamps and cables; remove damaged equipment from service, ground frames, keep connections dry, and never coil leads around your body. Oxy-fuel: secure cylinders upright, protect valves, keep oxygen equipment free of oil and grease, separate stored oxygen from fuel gas by 20 feet or a noncombustible barrier, leak-check connections, and light torches with an approved friction lighter. Close valves when cylinders are not in use and never lift cylinders by the valve caps. Only authorized personnel repair electrical or gas equipment; tag and remove defective equipment from service.\n\nESPAÑOL — Practicas Seguras por Equipo\nSoldadura de arco: antes de cada turno inspeccione la fuente de poder, el aislamiento, los conectores, los portaelectrodos, las pinzas de trabajo y los cables; retire de servicio el equipo danado, aterrice los marcos, mantenga las conexiones secas, y nunca enrolle los cables alrededor del cuerpo. Oxi-combustible: asegure los cilindros verticales, proteja las valvulas, mantenga el equipo de oxigeno libre de aceite y grasa, separe el oxigeno almacenado del gas combustible por 20 pies o una barrera no combustible, revise fugas en las conexiones, y encienda los sopletes con un encendedor de friccion aprobado. Cierre las valvulas cuando los cilindros no esten en uso y nunca levante los cilindros por las tapas de las valvulas. Solo personal autorizado repara el equipo electrico o de gas; etiquete y retire de servicio el equipo defectuoso.\n\nENGLISH — Emergency Response and Stop-Work\nStop work immediately for an uncontrolled fire, a gas leak, suspected overexposure, electric shock, ventilation failure, or unsafe atmospheric conditions. Alert personnel, activate the site emergency plan, call emergency services as appropriate, and evacuate. Only trained personnel may attempt incipient-stage fire extinguishment when safe and authorized. Do not re-enter until responsible personnel clear the area.\n\nESPAÑOL — Respuesta a Emergencias y Paro de Trabajo\nDetenga el trabajo de inmediato ante un incendio sin control, una fuga de gas, una sospecha de sobreexposicion, una descarga electrica, una falla de ventilacion o condiciones atmosfericas inseguras. Alerte al personal, active el plan de emergencia del sitio, llame a los servicios de emergencia segun corresponda, y evacue. Solo el personal capacitado puede intentar extinguir un incendio en etapa incipiente cuando sea seguro y este autorizado. No reingrese hasta que el personal responsable despeje el area.",
    questions: [
      mc("q1", "What is the primary hazard of looking at an arc without proper eye protection?", ["Hearing loss", "Arc eye and retinal/eye injury", "Frostbite", "Dehydration"], "B", "Cual es el peligro principal de mirar un arco sin proteccion ocular adecuada?", ["Perdida de audicion", "Ojo de arco y lesion de retina/ojo", "Congelamiento", "Deshidratacion"]),
      mc("q2", "Which control best reduces exposure to welding fumes at their source?", ["Local exhaust ventilation positioned correctly", "A floor fan blowing fumes across coworkers", "Closing all doors", "Wearing cotton gloves"], "A", "Cual control reduce mejor la exposicion a los humos de soldadura en su origen?", ["Ventilacion por extraccion local colocada correctamente", "Un ventilador de piso que sopla los humos hacia los companeros", "Cerrar todas las puertas", "Usar guantes de algodon"]),
      mc("q3", "Before welding on a previously used drum or container, what is required?", ["Assume it is safe if empty", "Heat it to remove residues", "Clean and verify it is safe from flammable or toxic residues", "Open one cap only"], "C", "Antes de soldar en un tambor o contenedor usado previamente, que se requiere?", ["Suponer que es seguro si esta vacio", "Calentarlo para quitar residuos", "Limpiar y verificar que este libre de residuos inflamables o toxicos", "Abrir solo una tapa"]),
      mc("q4", "Which PPE combination is most appropriate for routine arc welding, based on the task hazard assessment?", ["Sunglasses and latex gloves", "Welding helmet with suitable filter lens, flame-resistant clothing and welding gloves", "Safety glasses only", "Baseball cap and short sleeves"], "B", "Cual combinacion de EPP es la mas apropiada para soldadura de arco rutinaria, segun la evaluacion de peligros de la tarea?", ["Lentes de sol y guantes de latex", "Casco de soldar con lente de filtro adecuado, ropa resistente a la flama y guantes de soldar", "Solo lentes de seguridad", "Gorra y mangas cortas"]),
      mc("q5", "What is a key electric shock prevention measure when arc welding?", ["Use damaged electrode holders", "Weld while standing in water", "Keep equipment maintained and insulation dry and intact", "Touch the electrode and workpiece together by hand"], "C", "Cual es una medida clave para prevenir descargas electricas al soldar con arco?", ["Usar portaelectrodos danados", "Soldar parado en el agua", "Mantener el equipo en buen estado y el aislamiento seco e intacto", "Tocar el electrodo y la pieza juntos con la mano"]),
      mc("q6", "Why must nearby workers be shielded from welding arcs?", ["To prevent exposure to ultraviolet radiation and flying sparks", "To improve radio reception", "To reduce welding speed", "To eliminate all noise"], "A", "Por que se debe proteger a los trabajadores cercanos de los arcos de soldadura?", ["Para evitar la exposicion a radiacion ultravioleta y chispas", "Para mejorar la recepcion de radio", "Para reducir la velocidad de soldadura", "Para eliminar todo el ruido"]),
      mc("q7", "What should be done when welding fumes may contain hazardous metals or coatings?", ["Ignore coatings if the weld is short", "Evaluate exposure and use appropriate controls before work", "Increase amperage", "Rely on odor to determine safety"], "B", "Que se debe hacer cuando los humos de soldadura puedan contener metales o recubrimientos peligrosos?", ["Ignorar los recubrimientos si la soldadura es corta", "Evaluar la exposicion y usar controles adecuados antes del trabajo", "Aumentar el amperaje", "Confiar en el olor para determinar la seguridad"]),
      mc("q8", "What is the safest practice for handling hot welded metal?", ["Assume it is cool when no longer glowing", "Test it with bare fingers", "Mark or isolate hot material and use suitable tools and gloves", "Spray flammable solvent on it"], "C", "Cual es la practica mas segura para manejar metal soldado caliente?", ["Suponer que esta frio cuando ya no brilla", "Probarlo con los dedos descubiertos", "Marcar o aislar el material caliente y usar herramientas y guantes adecuados", "Rociarle solvente inflamable"]),
      mc("q9", "How should compressed gas cylinders be secured during use?", ["Upright and protected from being knocked over", "Lying loose across a walkway", "Hung by the valve", "Next to an unshielded heat source"], "A", "Como se deben asegurar los cilindros de gas comprimido durante su uso?", ["Verticales y protegidos para que no se volteen", "Sueltos y acostados cruzando un pasillo", "Colgados de la valvula", "Junto a una fuente de calor sin proteccion"]),
      mc("q10", "If welding must occur in a confined space, what is the correct approach?", ["Enter immediately if the opening is large", "Follow applicable confined-space procedures and evaluate atmosphere, ventilation and rescue needs", "Use oxygen to ventilate the space", "Work alone without communication"], "B", "Si la soldadura debe realizarse en un espacio confinado, cual es el enfoque correcto?", ["Entrar de inmediato si la abertura es grande", "Seguir los procedimientos aplicables de espacios confinados y evaluar la atmosfera, ventilacion y necesidades de rescate", "Usar oxigeno para ventilar el espacio", "Trabajar solo sin comunicacion"]),
      mc("q11", "What is the first step before starting hot work outside a designated safe welding area?", ["Start work and inspect later", "Obtain required authorization and inspect the work area", "Disable the fire alarm", "Move the extinguisher away"], "B", "Cual es el primer paso antes de comenzar trabajo en caliente fuera de un area designada y segura para soldar?", ["Comenzar el trabajo e inspeccionar despues", "Obtener la autorizacion requerida e inspeccionar el area de trabajo", "Desactivar la alarma de incendios", "Alejar el extintor"]),
      mc("q12", "Under OSHA 29 CFR 1910.252, which distance is used in determining certain combustible-material fire-watch precautions?", ["5 feet", "10 feet", "35 feet", "100 feet"], "C", "Segun OSHA 29 CFR 1910.252, cual distancia se usa para determinar ciertas precauciones de vigilancia de incendios por materiales combustibles?", ["5 pies", "10 pies", "35 pies", "100 pies"]),
      mc("q13", "What should be done with movable combustibles near welding or cutting?", ["Move them to a safe location", "Cover them with paper", "Leave them in place", "Wet only the welder's gloves"], "A", "Que se debe hacer con los combustibles moviles cerca de la soldadura o el corte?", ["Moverlos a un lugar seguro", "Cubrirlos con papel", "Dejarlos en su lugar", "Mojar solo los guantes del soldador"]),
      mc("q14", "If combustibles cannot be moved, what should be used when work can safely proceed?", ["Cardboard screens", "Suitable fire-resistant guards or shields", "Plastic sheeting", "Extra extension cords"], "B", "Si los combustibles no se pueden mover, que se debe usar cuando el trabajo pueda continuar con seguridad?", ["Pantallas de carton", "Protectores o barreras resistentes al fuego adecuados", "Laminas de plastico", "Cables de extension adicionales"]),
      mc("q15", "When is a fire watch required?", ["Only at night", "Whenever conditions listed in the OSHA fire-watch provisions exist", "Only when using gas welding", "Never in a fabrication shop"], "B", "Cuando se requiere una vigilancia de incendios (fire watch)?", ["Solo de noche", "Siempre que existan las condiciones indicadas en las disposiciones de vigilancia de incendios de OSHA", "Solo al usar soldadura con gas", "Nunca en un taller de fabricacion"]),
      mc("q16", "How long must a fire watch be maintained after welding or cutting under 29 CFR 1910.252(a)(2)(iii)(B)?", ["At least 30 minutes", "Exactly 5 minutes", "Until the welder leaves", "No time is specified"], "A", "Cuanto tiempo se debe mantener la vigilancia de incendios despues de soldar o cortar segun 29 CFR 1910.252(a)(2)(iii)(B)?", ["Al menos 30 minutos", "Exactamente 5 minutos", "Hasta que el soldador se vaya", "No se especifica tiempo"]),
      mc("q17", "What equipment must be ready for immediate use during hot work?", ["Suitable fire-extinguishing equipment", "A portable radio only", "Extra combustible rags", "An open fuel can"], "A", "Que equipo debe estar listo para uso inmediato durante el trabajo en caliente?", ["Equipo adecuado para extincion de incendios", "Solo un radio portatil", "Trapos combustibles adicionales", "Una lata de combustible abierta"]),
      mc("q18", "Why should openings in floors and walls be checked before hot work?", ["They improve ventilation automatically", "Sparks can travel through and ignite combustibles on the other side", "They eliminate the need for a fire watch", "They cool the weld"], "B", "Por que se deben revisar las aberturas en pisos y paredes antes del trabajo en caliente?", ["Mejoran la ventilacion automaticamente", "Las chispas pueden pasar e incendiar combustibles del otro lado", "Eliminan la necesidad de vigilancia de incendios", "Enfrian la soldadura"]),
      mc("q19", "What should happen if fire hazards cannot be moved or adequately protected?", ["Continue with a smaller torch", "Proceed if the shift is ending", "Do not perform welding or cutting until hazards are controlled", "Ask a coworker to stand closer"], "C", "Que debe suceder si los peligros de incendio no se pueden mover ni proteger adecuadamente?", ["Continuar con un soplete mas pequeno", "Continuar si el turno esta por terminar", "No soldar ni cortar hasta que los peligros esten controlados", "Pedir a un companero que se pare mas cerca"]),
      mc("q20", "Who should authorize welding or cutting in areas not specifically designed for those operations?", ["Any passerby", "Management-designated individual responsible for authorizing the operation", "The newest employee", "The material supplier"], "B", "Quien debe autorizar la soldadura o el corte en areas no disenadas especificamente para esas operaciones?", ["Cualquier persona que pase", "La persona designada por la gerencia responsable de autorizar la operacion", "El empleado mas nuevo", "El proveedor de material"])
    ]
  },
  {
    id: "custom-competency",
    category: "Custom",
    title: "Custom Competency / Training",
    equipment: "General",
    role: "All employees",
    description: "Blank template for new company training, customer-required training, or future equipment.",
    questions: defaultTrainingQuestions()
  }
].map((template) => ({ ...template, rubric: trainingTemplateRubric(template.id) }));
const reimbursementCategories = ["Fuel", "Hotel", "Meals", "Supplies", "Tools", "Parking/Tolls", "Mileage", "Other"];
const reimbursementStatuses = ["Pending", "Approved", "Denied", "Paid"];
const qcBendLetters = ["A", "B", "C", "D", "E", "F", "G", "H", "K"];
const rebarShapeOptions = [
  "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27",
  "33", "34", "35", "36", "37", "51", "52", "53", "54", "55", "56", "57",
  "58", "59", "510", "511", "61", "71", "72", "73", "74", "75", "76", "77",
  "78", "79", "710", "711", "712", "5A", "6A", "7A", "41", "42", "43", "44",
  "45", "46", "37A", "47", "99 SP", "48", "Other"
];

function mc(id, text, options, answer, textEs = "", optionsEs = []) {
  return { id, type: "multiple_choice", text, textEs, options, optionsEs, answer };
}

function yn(id, text, answer = "Yes", textEs = "") {
  return { id, type: "yes_no_na", text, textEs, options: ["Yes", "No", "N/A", ""], optionsEs: ["Si", "No", "N/A", ""], answer };
}

function textq(id, text, textEs = "") {
  return { id, type: "text", text, textEs, options: ["", "", "", ""], optionsEs: ["", "", "", ""], answer: "" };
}

const installationJobTypes = ["Wind Farm", "T-line Substation", "Data Center"];
const fabricationJobTypes = [...installationJobTypes, "Commercial"];
const windFoundationComponents = ["Bottom Mat", "Top", "Pedestal"];
const shifts = ["Day Shift", "Night Shift"];
const appRoles = ["Safety", "Quality", "Admin"];
const foremanNames = ["Lidio Barron", "Gregorio Izaguirre", "Huguer Vazquez", "Hugo Martinez", "Paco", "Wilfredo Vargas", "Erik", "Paul Featherhat"];
const trialWindFarmJobs = [
  { id: "wind-buffalo-gap-ira", name: "Buffalo Gap - IRA", number: "BG-IRA", customer: "Blattner", start: "2025-01-08", finish: "2026-05-01", wtgs: 117, tons: 5950, state: "TX", town: "Merkel", foreman: "Wilfredo Vargas", rrFolder: "Wilfredo Vargas", supply: "Rhome" },
  { id: "wind-throckmorton-ira", name: "Throckmorton - IRA", number: "THR-IRA", customer: "Blattner", start: "2026-03-23", finish: "2026-06-07", wtgs: 80, tons: 2600, state: "TX", town: "Throckmorton", foreman: "Paco", rrFolder: "Huguer Vazquez", supply: "Rhome" },
  { id: "wind-four-horizons-ira", name: "Four Horizons - IRA", number: "FH-IRA", customer: "Mortenson", start: "2026-04-15", finish: "2026-09-15", wtgs: 210, tons: 10500, state: "TX", town: "Seymour", foreman: "Lidio Barron", rrFolder: "Huguer Vazquez", supply: "Rhome" },
  { id: "wind-goat-mountain", name: "Goat Mountain", number: "GOAT-MTN", customer: "Blattner", start: "2026-05-18", finish: "2026-07-24", wtgs: 68, tons: 3350, state: "TX", town: "Sterling City", foreman: "Hugo Martinez", rrFolder: "Hugo Martinez", supply: "Rhome" },
  { id: "wind-laurel", name: "Laurel", number: "LAU-WIND", customer: "Blattner", start: "2026-06-15", finish: "2026-08-28", wtgs: 82, tons: 3030, state: "TX", town: "San Angelo", foreman: "Gregorio Izaguirre", rrFolder: "Huguer Vazquez", supply: "Rhome" },
  { id: "wind-monarch-creek-ira", name: "Monarch Creek - IRA", number: "MON-IRA", customer: "Blattner", start: "2026-06-15", finish: "2026-09-11", wtgs: 102, tons: 3350, state: "TX", town: "Throckmorton", foreman: "Paco", rrFolder: "Huguer Vazquez", supply: "Rhome" },
  { id: "wind-longspur", name: "Longspur", number: "LONGSPUR", customer: "Mortenson", start: "2026-08-01", finish: "2026-09-25", wtgs: 45, tons: 2600, state: "ND", town: "Glen Ullin", foreman: "Gregorio Izaguirre", rrFolder: "Huguer Vazquez", supply: "Rhome" },
  { id: "wind-phillip-wind", name: "Phillip Wind", number: "PHILIP-WIND", customer: "Blattner", start: "2026-08-17", finish: "2026-09-25", wtgs: 55, tons: 3260, state: "SD", town: "Philip", foreman: "Hugo Martinez", rrFolder: "Hugo Martinez", supply: "Rhome" },
  { id: "wind-crossroads", name: "Crossroads", number: "CROSSROADS", customer: "Blattner", start: "2026-11-23", finish: "2027-03-25", wtgs: 74, tons: 4700, state: "TX", town: "Port Lavaca", foreman: "Lidio Barron", rrFolder: "Hugo Martinez", supply: "Rhome" },
  { id: "wind-prairie-phoenix", name: "Prairie Phoenix", number: "PRAIRIE-PHOENIX", customer: "", start: "", finish: "", wtgs: 0, tons: 0, state: "", town: "", foreman: "", rrFolder: "", supply: "" },
  { id: "wind-pioneer-creek", name: "Pioneer Creek (Takkion)", number: "PIONEER-CREEK", customer: "", start: "", finish: "", wtgs: 0, tons: 0, state: "", town: "", foreman: "", rrFolder: "", supply: "" },
  { id: "wind-big-bend", name: "Big Bend", number: "BIG-BEND", customer: "", start: "", finish: "", wtgs: 0, tons: 0, state: "", town: "", foreman: "", rrFolder: "", supply: "" }
];
const foundationStatusMeta = {
  "Not Started": { short: "", label: "Not Started", es: "No iniciado" },
  Started: { short: "S", label: "Started", es: "Iniciado" },
  Bottom: { short: "B", label: "Bottom", es: "Fondo" },
  Pedestal: { short: "P", label: "Pedestal", es: "Pedestal" },
  Top: { short: "T", label: "Top", es: "Superior" },
  Completed: { short: "✓", label: "Completed", es: "Completado" }
};
const foundationJobIdAliases = {
  longspur: "wind-longspur",
  "four-horizons-wind": "wind-four-horizons-ira"
};

function canonicalFoundationJobId(jobId) {
  const normalized = String(jobId || "").trim();
  return foundationJobIdAliases[normalized] || normalized;
}
const laurelFoundationCoordinates = [
  ["1", 0.1252, 0.9041], ["2", 0.1512, 0.8852], ["3", 0.1657, 0.8625], ["4", 0.1838, 0.8422],
  ["5", 0.2221, 0.8238], ["6", 0.2699, 0.8455], ["7", 0.2931, 0.8309], ["8", 0.3256, 0.8266],
  ["9", 0.3524, 0.8125], ["10", 0.3857, 0.8035], ["11", 0.4059, 0.7837], ["12", 0.4385, 0.7770],
  ["13", 0.4631, 0.7610], ["14", 0.4993, 0.7530], ["15", 0.5239, 0.7435], ["16", 0.5557, 0.7322],
  ["17", 0.5854, 0.7232], ["18", 0.6179, 0.7119], ["19", 0.6151, 0.6830], ["20", 0.6606, 0.6821]
];

function defaultLaurelFoundationMap() {
  return {
    id: "foundation-map-laurel-1126",
    jobId: "wind-laurel",
    name: "1126 Laurel Wind",
    imageSrc: "./assets/laurel-wind-foundation-map.jpg",
    imageName: "Laurel Wind.jpg.jpeg",
    imageWidth: 1382,
    imageHeight: 2117,
    coordinateRevision: 2,
    published: true,
    expectedFoundationIds: laurelFoundationCoordinates.map(([foundationId]) => foundationId),
    createdAt: "2026-10-02T00:00:00.000Z",
    createdBy: "CrewForge prototype",
    hotspots: laurelFoundationCoordinates.map(([foundationId, x, y]) => ({
      id: `laurel-foundation-${foundationId}`,
      foundationId,
      x,
      y,
      status: "Not Started",
      updatedAt: "",
      updatedBy: "",
      updatedByUserId: "",
      history: []
    }))
  };
}
function trialWindFarmJobRecord(job) {
  const iraRequired = ["wind-longspur", "wind-four-horizons-ira"].includes(job.id);
  return {
    ...job,
    area: "rebarInstall",
    jobType: "Wind Farm",
    status: "Active",
    foundationIds: [],
    customTracking: [],
    documents: [],
    iraRequired,
    iraMinimumPercent: 15,
    iraMaximumPercent: 20,
    iraRosterSeedVersion: iraRequired ? 1 : 0,
    iraRosterSourceDate: iraRequired ? defaultIraRostersByJob[job.id]?.sourceDate || "" : "",
    iraRoster: iraRequired
      ? (defaultIraRostersByJob[job.id]?.workers || []).map((name, index) => ({ id: `ira-worker-${job.id}-${index + 1}`, name, addedAt: "Imported roster", addedBy: "CrewForge" }))
      : [],
    trialSchedule: true
  };
}
function cachedCompanyDirectory() {
  try {
    return JSON.parse(localStorage.getItem(COMPANY_DIRECTORY_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

const companyDirectory = {
  VALOR: { code: "VALOR", name: "Valor Steel", workspaceId: "crewforge-demo" },
  ...cachedCompanyDirectory()
};
const ownerEmail = "sam@raicesadvisors.com";

function rememberCompany(company) {
  if (!company?.code || !company?.workspaceId) return;
  const code = String(company.code).toUpperCase();
  companyDirectory[code] = { code, name: company.name, workspaceId: company.workspaceId };
  const cached = cachedCompanyDirectory();
  cached[code] = companyDirectory[code];
  localStorage.setItem(COMPANY_DIRECTORY_KEY, JSON.stringify(cached));
}
const rebarFabForemen = ["Daniel Medrano", "Hipolito Pereda"];
const solarPilesForemen = ["Daniel Medrano", "Hipolito Pereda"];
const appName = "CrewForge";
const appTagline = "Crew time and job progress, forged into one.";
const assetVersion = "68";
const asset = (path) => `${path}?v=${assetVersion}`;
const companyPrintBranding = {
  VALOR: { name: "Valor Steel", logo: "./assets/valor-steel-logo.png" }
};
function currentCompanyPrintBrand() {
  const companyCode = String(state?.companyCode || "").toUpperCase();
  const configuredBrand = companyPrintBranding[companyCode];
  return {
    name: configuredBrand?.name || state?.companyName || companyDirectory[companyCode]?.name || appName,
    logo: configuredBrand?.logo || "./assets/crewforge-logo-lockup.png"
  };
}
const areaArtwork = {
  rebarFab: asset("./assets/crewforge-rebar-fabrication.png"),
  solarPiles: asset("./assets/crewforge-solar-piles.png"),
  rebarInstall: asset("./assets/crewforge-thumbnail.png"),
  bundleLab: asset("./assets/crewforge-bundle-tracking.svg")
};
function visibleAreaEntries() {
  return Object.entries(areas).filter(([id, details]) => {
    if (id === "bundleLab" || details.archived) return false;
    if (state?.auth?.role === "Foreman") return id === state.auth.area;
    return true;
  });
}
const mockTrialCrews = [
  {
    foreman: "Lidio Barron",
    perDiem: 500,
    workers: [
      ["Cruz Orozco", "Rodbuster", 29],
      ["Otilio Juarez", "Rodbuster", 30],
      ["Yahir Juarez", "Rodbuster", 31],
      ["Simon Garcia", "Rodbuster", 31],
      ["Mauricio Frias", "Rodbuster", 32],
      ["Filiberto Frias", "Rodbuster", 33],
      ["Abelardo Esperanza", "Rodbuster", 35],
      ["Israel Macias", "Rodbuster", 34],
      ["Leobardo Reina", "Rodbuster", 35],
      ["Eduardo Romero", "Rodbuster", 30],
      ["Miguel A. Segura", "Rodbuster", 33],
      ["Adelfo Vargas", "Rodbuster", 34],
      ["Daniel Marquez", "Rodbuster", 35],
      ["Luis Perez Leon", "Rodbuster", 30],
      ["Felipe Jimenez", "Rodbuster", 31],
      ["Juan A. Sanchez", "Rodbuster", 32],
      ["Isaias Vargas", "Rodbuster", 33]
    ]
  },
  {
    foreman: "Hugo Martinez",
    perDiem: 250,
    workers: [
      ["Victor Najera", "Rodbuster", 28],
      ["Samuel Najera", "Rodbuster", 29],
      ["Jonathan Vasquez", "Rodbuster", 30],
      ["Delmar Rivera", "Rodbuster", 31],
      ["David Contreras", "Rodbuster", 32],
      ["Luis A. Hernandez", "Rodbuster", 33],
      ["Carlos F. Tapia", "Rodbuster", 34],
      ["Selvin Funes", "Rodbuster", 35],
      ["Geovany Vanegas", "Rodbuster", 30],
      ["Manuel Chavez", "Rodbuster", 31],
      ["Servando Rivera", "Rodbuster", 32],
      ["Juan M. Cano", "Rodbuster", 33]
    ]
  },
  {
    foreman: "Paco",
    perDiem: 350,
    workers: [
      ["Hugo Rodriguez", "Rodbuster", 28],
      ["Jose Manuel Perez", "Rodbuster", 29],
      ["Jesus Martinez", "Rodbuster", 30],
      ["Ismael Martinez", "Rodbuster", 31],
      ["Jason Lopez", "Rodbuster", 32],
      ["Fortino Martinez", "Rodbuster", 33],
      ["Francisco Vargas", "Rodbuster", 34],
      ["Arturo Perez", "Rodbuster", 35],
      ["Pedro Martinez", "Rodbuster", 30],
      ["Alex Sosa", "Rodbuster", 31],
      ["Luis Soria", "Rodbuster", 32]
    ]
  },
  {
    foreman: "Huguer Vazquez",
    perDiem: 450,
    workers: [
      ["Adelfo Vargas", "Rodbuster", 28],
      ["Maribel Gutierrez", "Rodbuster", 29],
      ["Eduardo Gomez", "Rodbuster", 30],
      ["Dario Estrada", "Rodbuster", 31],
      ["Johan Quintero", "Rodbuster", 32],
      ["Julian Pedraza", "Rodbuster", 33],
      ["Daniel Marquez", "Rodbuster", 34],
      ["Leobardo Reina", "Rodbuster", 35],
      ["Luis Perez Leon", "Rodbuster", 30],
      ["Felipe Jimenez", "Rodbuster", 31],
      ["Eliseo Castro", "Rodbuster", 32],
      ["Gustavo Martinez", "Rodbuster", 33],
      ["Adolfo Rios", "Rodbuster", 34],
      ["Jorge Azua", "Rodbuster", 35],
      ["Eduardo Hernandez", "Rodbuster", 30],
      ["Randall Black", "Rodbuster", 31]
    ]
  },
  {
    foreman: "Wilfredo Vargas",
    perDiem: 450,
    workers: [
      ["Jose Vargas", "Rodbuster", 29],
      ["Melquiel Gardozo", "Rodbuster", 30],
      ["Martin Andrade", "Rodbuster", 31],
      ["Calixto Ramos", "Rodbuster", 32],
      ["Alberto Ortiz", "Rodbuster", 33],
      ["Francisco Ibarra", "Rodbuster", 34],
      ["Juan Cano", "Rodbuster", 35],
      ["Julio Lugo", "Rodbuster", 30]
    ]
  }
];
const fictitiousEmployeeNames = new Set([
  "Miguel Sandoval",
  "Rafael Campos",
  "Oscar Medina",
  "Julian Ortega",
  "Hector Salinas",
  "Noe Paredes",
  "Marco Villarreal",
  "Andres Prieto",
  "Ramiro Lopez",
  "Esteban Rivas",
  "Alonso Carrillo",
  "Javier Nunez",
  "Emilio Santos",
  "Tomas Aguilar",
  "Ruben Montoya",
  "Cristian Pena",
  "Manuel Flores",
  "Diego Ramirez",
  "Sergio Navarro",
  "Arturo Vega",
  "Felix Robles",
  "Pablo Moreno",
  "Raul Cardenas",
  "Gerardo Silva",
  "Ivan Escobar",
  "Samuel Torres",
  "Victor Molina",
  "Nicolas Duarte",
  "Adrian Solis",
  "Mario Cantu",
  "Joel Figueroa",
  "Cesar Benitez",
  "Edgar Ibarra",
  "Luis Galvan",
  "Rene Zamora",
  "Tony Baker",
  "Chris Wilson",
  "Aaron Miller",
  "James Carter",
  "Ryan Cooper",
  "Brandon Hayes",
  "Kevin Price",
  "Matthew Reed",
  "Jose Machine Operator",
  "Carlos Helper",
  "Rebar QC",
  "Rebar Cleaning",
  "Solar Operator",
  "Solar Helper",
  "Solar QC",
  "Solar Cleaning",
  "Solar Piles Day Foreman",
  "Solar Piles Night Foreman"
]);
const trialWeekHourPatterns = [
  { mon: 8, tue: 8, wed: 8, thu: 8, fri: 8, sat: 0, sun: 0 },
  { mon: 10, tue: 9, wed: 8, thu: 8, fri: 7, sat: 0, sun: 0 },
  { mon: 9, tue: 9, wed: 9, thu: 9, fri: 8, sat: 0, sun: 0 },
  { mon: 10, tue: 10, wed: 10, thu: 9, fri: 8, sat: 0, sun: 0 },
  { mon: 8, tue: 8, wed: 10, thu: 10, fri: 9, sat: 0, sun: 0 },
  { mon: 10, tue: 9, wed: 9, thu: 9, fri: 9, sat: 0, sun: 0 },
  { mon: 9, tue: 10, wed: 10, thu: 10, fri: 8, sat: 0, sun: 0 },
  { mon: 10, tue: 10, wed: 10, thu: 10, fri: 8, sat: 0, sun: 0 },
  { mon: 8, tue: 9, wed: 10, thu: 9, fri: 9, sat: 0, sun: 0 },
  { mon: 10, tue: 10, wed: 9, thu: 9, fri: 9, sat: 0, sun: 0 }
];
const trialPerDiems = [175, 225, 275, 325, 350, 400, 450, 500, 525, 575];
const trialSeedWeek = "2026-07-03";

const SUPABASE_URL = "https://ehexrdmtqoxjywahqjmh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_6Nal5T6ZOVJpI-yzzvGOxw_Ypre8otF";
const SHARED_STATE_KEYS = ["weeks", "people", "customDepartments", "workerPositions", "jobs", "foundationMaps", "sheets", "production", "jobLists", "bundlePlanner", "safetyForms", "employeeIncidents", "fieldAudits", "shopInspections", "qualityChecks", "trainingCourses", "trainingResults", "deletedTrainingResultIds", "trainingCertificateText", "oshaAnnual", "iraApprentices", "drugTestingRoster", "drugTestingDraws", "reimbursementRequests", "foremanAliases", "hiddenForemen", "activityLog", "deletedSeedIds", "employeeRosterClearedV126", "employeeDirectoryLinkedV141"];
const MAX_DEMO_DOCUMENT_BYTES = 25 * 1024 * 1024;
const SYNC_STATUS_KEY = "crewforge-sync-status";
const publicTrainingId = new URLSearchParams(window.location.search).get("training") || "";

const defaultPeople = [];

const defaultIraApprentices = [
  ["TX2025011389", "Simon Garcia", "Construction Craft Laborer", "2025-07-14", "2025-07-14", "2027-07-14"],
  ["TX2025012718", "Adelfo Vargas Isidro", "Construction Craft Laborer", "2025-08-01", "2025-08-01", "2027-08-03"],
  ["TX2025014280", "Luis Cabrera Salinas", "Construction Craft Laborer", "2025-08-18", "2025-08-18", "2026-11-13"],
  ["TX2025014383", "Samuel Najera", "Construction Craft Laborer", "2025-08-18", "2025-08-18", "2028-02-29"],
  ["TX2025014384", "Ricardo Castillo", "Construction Craft Laborer", "2025-08-18", "2025-08-18", "2027-02-09"],
  ["TX2025018402", "Jorge Azua", "Construction Craft Laborer", "2025-09-21", "2025-09-21", "2027-03-15"],
  ["TX2025018403", "Francisco Vargas", "Construction Craft Laborer", "2025-09-21", "2025-09-21", "2027-03-15"],
  ["TX2025018507", "Felipe Nunez", "Construction Craft Laborer", "2025-09-23", "2025-09-23", "2027-03-17"],
  ["TX2026015242", "Jorge Villalobos Bocanegra", "Reinforcing Ironworker Concrete", "2026-08-03", "2026-08-03", "2028-08-03"],
  ["TX2026015243", "Felipe Jimenez Vazquez", "Reinforcing Ironworker Concrete", "2026-08-03", "2026-08-03", "2028-08-03"],
  ["TX2026016532", "Martin Andrade", "Reinforcing Ironworker Concrete", "2026-08-13", "2026-08-13", "2028-08-14"],
  ["TX2026016535", "Juan Cano Lopez", "Reinforcing Ironworker Concrete", "2026-08-13", "2026-08-13", "2028-08-14"],
  ["TX2026026217", "David Contreras", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026218", "Francisco Ibarra", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026219", "Miguel Segura Zapata", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026220", "Carlos Tapia Morales", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026222", "Isaias Vargas Isidoro", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026223", "Jonathan Vazquez Castro", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026224", "Geovany Venegas Garcia", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026225", "Arturo Perez", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026227", "Israel Macias", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026229", "Jesus Abraham Saldana Calderon", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026230", "Aiden Lee Hurley", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026231", "Terry Joe", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"],
  ["TX2026026232", "Rapheal Towne", "Reinforcing Ironworker Concrete", "2026-10-27", "2026-10-27", "2028-10-27"]
].map(([apprenticeNumber, name, occupation, startDate, registrationDate, expectedCompletionDate]) => ({
  id: `ira-apprentice-${apprenticeNumber.toLowerCase()}`,
  apprenticeNumber,
  name,
  occupation,
  status: "RE",
  active: true,
  employerNumber: "20374030",
  employerName: "Reliable Rebar LLC",
  startDate,
  registrationDate,
  expectedCompletionDate
}));

const defaultIraRostersByJob = {
  "wind-longspur": {
    sourceDate: "2026-10-25",
    workers: [
      "Adelfo Vargas Isidro", "Carlos Tapia Morales", "Francisco Ibarra", "Julio Cesar Lugo Hernandez", "Jorge Azua",
      "Jesus Abraham Saldana Calderon", "Jorge Villalobos Bocanegra", "Daniel Marquez", "Luis Perez Leon", "Alberto Hernandez",
      "Alexis Sosa", "Terry Joe", "David Saucedo", "Justin Hendon", "Tyler Henter Hurley", "Aiden Lee Hurley",
      "Rapheal Towne", "Skyler Elias Lee Burty"
    ]
  },
  "wind-four-horizons-ira": {
    sourceDate: "2026-09-20",
    workers: [
      "Lidio Barron", "Cruz Orosco", "Luis A. Hernandez", "Simon Garcia", "Mauricio Frias", "Gilberto Frias",
      "Israel Macias", "Leobardo Reina", "Eduardo Romero", "Miguel Segura Zapata", "Francis J. Garcia", "Juan A. Sanchez", "Delmar Rivera"
    ]
  },
  "four-horizons-west": {
    sourceDate: "2026-10-28",
    workers: ["Wilfredo Vargas", "Juan Cano", "Jose Vargas", "Melquiel Gardozo", "Isaís Vargas"]
  }
};
defaultIraRostersByJob.longspur = defaultIraRostersByJob["wind-longspur"];
defaultIraRostersByJob["four-horizons-wind"] = defaultIraRostersByJob["wind-four-horizons-ira"];
defaultIraRostersByJob["four-horizons-substation"] = defaultIraRostersByJob["four-horizons-west"];

const bakersfieldControlCodes = [
  ["AFX", "DE6 / 4-78D", 18445],
  ["AFY", "VW5 / 96-30D", 25363],
  ["AFZ", "RT5 / 16-30D", 4228],
  ["AG1", "RY5 / 127-30D", 46031],
  ["AG2", "RX5 / 5-30D", 1812],
  ["AG3", "LW5 / 8-36D", 3285],
  ["AG4", "DY5 / 3-60D", 6385],
  ["AG5", "MP5 / 1-96D", 8423],
  ["AG7", "BR5 / 24-30D", 5888]
].map(([code, description, planned], index) => ({
  id: `bakersfield-${code.toLowerCase()}`,
  area: "rebarInstall",
  foreman: index < 5 ? "Lidio Barron" : "Huguer Vazquez",
  jobId: "bakersfield",
  code,
  description,
  planned,
  quantity: quantityFromDescription(description),
  completedQty: 0,
  completed: 0,
  weekly: 0,
  delay: "No delay",
  delayNote: "",
  status: "Not Started"
}));

const fourHorizonsJob = {
  id: "four-horizons-west",
  name: "Four Horizons West Substation",
  number: "VS26-FO",
  customer: "Mortenson",
  area: "rebarInstall",
  jobType: "T-line Substation",
  status: "Active",
  iraRequired: true,
  iraMinimumPercent: 15,
  iraMaximumPercent: 20,
  iraRosterSeedVersion: 1,
  iraRosterSourceDate: defaultIraRostersByJob["four-horizons-west"].sourceDate,
  iraRoster: defaultIraRostersByJob["four-horizons-west"].workers.map((name, index) => ({
    id: `ira-worker-four-horizons-west-${index + 1}`,
    name,
    addedAt: "Imported roster",
    addedBy: "CrewForge"
  }))
};

const fourHorizonsIraSubstationJob = {
  id: "four-horizons-substation",
  name: "Four Horizons Substation",
  number: "FH-SUB-IRA",
  customer: "Mortenson",
  area: "rebarInstall",
  jobType: "T-line Substation",
  status: "Active",
  foreman: "Wilfredo Vargas",
  iraRequired: true,
  iraMinimumPercent: 15,
  iraMaximumPercent: 20,
  iraRosterSeedVersion: 1,
  iraRosterSourceDate: defaultIraRostersByJob["four-horizons-substation"].sourceDate,
  iraRoster: defaultIraRostersByJob["four-horizons-substation"].workers.map((name, index) => ({
    id: `ira-worker-four-horizons-substation-${index + 1}`,
    name,
    addedAt: "Imported roster",
    addedBy: "CrewForge"
  }))
};

const fourHorizonsControlCodes = [
  ["AI2", "WEST - S1", 1, 33716],
  ["AI3", "WEST - P1", 2, 8837],
  ["AI4", "WEST - P2", 2, 5308],
  ["AI5", "WEST - P3", 24, 15183],
  ["AI6", "WEST - P4", 8, 6566],
  ["AI7", "WEST - S3", 1, 1170],
  ["AI8", "WEST - S4", 5, 2670],
  ["AI9", "WEST - ST1", 1, 219],
  ["AIA", "WEST - ST2", 2, 307],
  ["AIB1", "EAST S1 - T1", 1, 33716],
  ["AIC1", "EAST S1 - T2", 1, 33716],
  ["AID1", "EAST S1 - T3", 1, 33716],
  ["AIE1", "EAST P3 - 1 of 3", 72, 44958],
  ["AIF1", "EAST P3 - 2 of 3", 72, 44958],
  ["AIG1", "EAST P3 - 3 of 3", 29, 18107],
  ["AIH1", "EAST P4", 18, 14772],
  ["AII1", "EAST P5", 10, 5991],
  ["AIJ1", "EAST S3", 5, 5849],
  ["AIK1", "EAST S4", 18, 9843],
  ["AIL1", "EAST ST1", 3, 659],
  ["AIM1", "EAST ST2", 2, 307],
  ["FHA", "FOUNDATION", 1, 31878],
  ["FHA1", "FOUNDATION", 1, 31878],
  ["FHA2", "FOUNDATION", 1, 31878],
  ["FHA3", "FOUNDATION", 1, 15999],
  ["FHA4", "FOUNDATION", 1, 15884]
].map(([code, description, quantity, planned]) => ({
  id: `fourhorizons-${code.toLowerCase()}`,
  area: "rebarInstall",
  foreman: "Wilfredo Vargas",
  jobId: "four-horizons-west",
  code,
  description,
  planned,
  quantity,
  completedQty: 0,
  completed: 0,
  weekly: 0,
  delay: "No delay",
  delayNote: "",
  status: "Not Started"
}));

const drilledPierBundleRows = [
  ["UTA", "UTA PIER TYPE DP.CA.K138.301-303", 1092, "Trailer 5"],
  ["UTB", "UTB PIER TYPE PC.CA.C101.301-306", 4377, "Trailer 4"],
  ["UTC", "UTC PIER TYPE DP.CA.K101.301-303", 2213, "Trailer 4"],
  ["UTD", "UTD PIER TYPE DP.CA.K107A.301-307", 6444, "Trailer 4"],
  ["UTE", "UTE PIER TYPE DP.CA.K107B.301-307", 6444, "Trailer 4"],
  ["UTF", "UTF PIER TYPE PC.CA.F101.301-303", 6690, "Trailer 3"],
  ["UTG", "UTG PIER TYPE DP.CA.D101.301-306", 4921, "Trailer 1"],
  ["UTH", "UTH PIER TYPE DP.CA.TBI.101 & 102", 10382, "Trailer 3"],
  ["UTJ", "UTJ PIER TYPE DP.CA.LM140.2 & 4", 12347, "Trailer 1"],
  ["UTK", "UTK PIER TYPE DP.CA.TCI.301-304", 29945, "Trailer 1"],
  ["UTL", "UTL PIER TYPE DP.CA.K138.401-403", 1092, "Trailer 5"],
  ["UTM", "UTM PIER TYPE PC.CA.C101.401-406", 4377, "Trailer 4"],
  ["UTN", "UTN PIER TYPE DP.CA.LP.01-04", 2265, "Trailer 4"],
  ["UTP", "UTP PIER TYPE DP.CA.K101.401-403", 2213, "Trailer 4"],
  ["UTQ", "UTQ PIER TYPE DP.CA.K107A.401-407", 6444, "Trailer 4"],
  ["UTR", "UTR PIER TYPE DP.CA.K107B.401-407", 6444, "Trailer 4"],
  ["UTS", "UTS PIER TYPE PC.CA.F101.401-403", 6690, "Trailer 4"],
  ["UTT", "UTT PIER TYPE DP.CA.D101.401-406", 4921, "Trailer 2"],
  ["UTU", "UTU PIER TYPE DP.CA.LM90.11-12", 9300, "Trailer 3"],
  ["UTV", "UTV PIER TYPE DP.CA.TBI.103-106", 20764, "Trailer 3"],
  ["UTW", "UTW PIER TYPE DP.CA.LM140.1 & 3", 12347, "Trailer 2"],
  ["UTY", "UTY PIER TYPE DP.CA.TCI.401-404", 29945, "Trailer 2"]
];

const philipWindTrialRows = [
  {
    controlCode: "AGZ",
    release: "1",
    description: "NON-BOUYANT - BOTTOM",
    pieces: 429,
    weight: 45053,
    scanCode: "VS26-PHILP-AGZ",
    source: "PHILIP WIND PROJECT - CC List.pdf"
  },
  {
    controlCode: "AH1",
    release: "2",
    description: "NON-BOUYANT - TOP",
    pieces: 578,
    weight: 43109,
    scanCode: "VS26-PHILP-AH1",
    source: "PHILIP WIND PROJECT - CC List.pdf"
  },
  {
    controlCode: "AH2",
    release: "3",
    description: "NON-BOUYANT - PEDESTAL",
    pieces: 904,
    weight: 29317,
    scanCode: "VS26-PHILP-AH2",
    source: "PHILIP WIND PROJECT - CC List.pdf"
  },
  {
    controlCode: "AH3",
    release: "4",
    description: "1.5FT BOUYANT - BOTTOM",
    pieces: 326,
    weight: 48488,
    scanCode: "VS26-PHILP-AH3",
    source: "PHILIP WIND PROJECT - CC List.pdf"
  },
  {
    controlCode: "AH4",
    release: "5",
    description: "1.5FT BOUYANT - TOP",
    pieces: 193,
    weight: 45972,
    scanCode: "VS26-PHILP-AH4",
    source: "PHILIP WIND PROJECT - CC List.pdf"
  },
  {
    controlCode: "AH5",
    release: "6",
    description: "1.5FT BOUYANT - PEDESTAL",
    pieces: 967,
    weight: 33730,
    scanCode: "VS26-PHILP-AH5",
    source: "PHILIP WIND PROJECT - CC List.pdf"
  }
];

const rhoneTlinePierTrialRows = [
  {
    controlCode: "AAFR",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "07/20/2026",
    status: "Invoiced",
    release: "1",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "150/AT815-S-1",
    weight: 19897,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AAFT",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "07/20/2026",
    status: "Invoiced",
    release: "3",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "149/AT683-S-28",
    weight: 18619,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AAFV",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "07/20/2026",
    status: "Invoiced",
    release: "5",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "POI#1/T852-S-1",
    weight: 17762,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AFS",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "06/30/2026",
    status: "Shipped",
    release: "AFS1",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "150B/T816-S-1",
    weight: 19897,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AFS1",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "07/20/2026",
    status: "Invoiced",
    release: "4",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "150B/T816-S-1",
    weight: 3600,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AFU",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "07/20/2026",
    status: "Invoiced",
    release: "6",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "149B/T18-S-1",
    weight: 18619,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AFW",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "06/30/2026",
    status: "Shipped",
    release: "AFW1",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "POI#2/T853-S-1",
    weight: 17762,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  },
  {
    controlCode: "AFW1",
    library: "RTX",
    detailerLocation: "RTX",
    fabLocation: "RTX",
    activityDate: "06/30/2026",
    status: "Shipped",
    release: "AFW1",
    customer: "Saber Power",
    jobNumber: "VS26-OVE",
    jobName: "LCRA Overland",
    description: "POI#2/T853-S-1",
    weight: 1588,
    initials: "UNK",
    source: "RTX - Rhome Control Code List Summary"
  }
];

function defaultBundlePlanner() {
  const bundles = drilledPierBundleRows.map(([code, description, weight, trailer], index) => ({
    id: `pier-${code.toLowerCase()}`,
    tag: code,
    controlCode: code,
    scanCode: ["1516900001", "1516970001", "1516990001"][index] || "",
    description,
    pieces: "",
    weight,
    trailer,
    status: index < 2 ? "Staged" : "Planned",
    process: {
      received: index < 2,
      cut: index < 2,
      fabricated: index < 2,
      qc: false,
      staged: index < 2,
      loaded: false,
      shipped: false
    },
    rejectedPieces: 0,
    rejectReason: "None",
    qualityNotes: "",
    notes: "",
    items: []
  }));
  return {
    jobName: "IPA HVDC Delta UT - Drilled Piers",
    customer: "",
    jobNumber: "",
    detailer: "",
    packageType: "Drilled Piers",
    source: "Detailer package trial",
    maxBundleWeight: 0,
    maxBundleLength: "",
    tagRule: "",
    maxTrailerWeight: 48000,
    trailers: ["Trailer 1", "Trailer 2", "Trailer 3", "Trailer 4", "Trailer 5"],
    imports: [],
    analysis: null,
    scanCodeSearch: "",
    selectedJobId: "job-drilled-piers",
    selectedSectionId: bundles[0]?.id || "",
    jobs: [
      {
        id: "job-drilled-piers",
        jobName: "IPA HVDC Delta UT - Drilled Piers",
        customer: "",
        jobNumber: "",
        detailer: "",
        packageType: "Drilled Piers",
        source: "Detailer package trial",
        imports: [],
        analysis: null,
        trailerSignoffs: {},
        bundles
      }
    ],
    bundles
  };
}

const defaultState = {
  auth: null,
  companyVerified: false,
  companyCode: "",
  companyName: "",
  loginEmailDraft: "",
  selectedArea: "",
  selectedPillar: "",
  activeTab: "dashboard",
  showIntro: true,
  foremanAliases: {},
  hiddenForemen: [],
  activityLog: [],
  selectedWeek: "2026-07-03",
  selectedProductionJob: "",
  selectedProductionForeman: "",
  selectedEmployeeReport: "",
  selectedEmployeeReportArea: "all",
  selectedEmployeeReportFromWeek: "2026-07-03",
  selectedEmployeeReportToWeek: "2026-07-03",
  selectedEmployeeReportFromDate: "2026-06-29",
  selectedEmployeeReportToDate: "2026-07-03",
  deliverableForeman: "all",
  deliverablePackage: "timesheets",
  deliverableFromDate: "2026-06-29",
  deliverableToDate: "2026-07-03",
  jobDraftType: "",
  selectedSafetyJob: "",
  selectedSafetyFormType: "JHA",
  selectedTrainingCourse: "",
  selectedTrainingTab: "library",
  selectedIraTab: "dashboard",
  selectedIraJob: "wind-longspur",
  selectedDrugTestingDepartment: "Rebar Fabrication",
  selectedAuditJob: "",
  selectedFieldAuditType: "",
  selectedAuditSection: "shop",
  selectedShopInspectionTemplate: "",
  shopInspectionFrom: "",
  shopInspectionTo: "",
  shopInspectionFilterTemplate: "",
  selectedQualityJob: "",
  selectedQualityArea: "rebarFab",
  selectedEmployeeProfile: "",
  selectedFoundationMapJob: "wind-laurel",
  selectedFoundationId: "",
  foundationMapFilter: "All",
  foundationMapSetupMode: false,
  foundationPinMoveId: "",
  foundationProjectWizardOpen: false,
  foundationMapZoom: 1.5,
  foundationReportFrom: "",
  foundationReportTo: "",
  setupForeman: "Lidio Barron",
  selectedRole: "Foreman",
  currentForeman: "Lidio Barron",
  weeks: ["2026-07-03", "2026-07-10", "2026-07-17", "2026-07-24"],
  people: defaultPeople,
  customDepartments: [],
  workerPositions: [],
  jobLists: {
    solarClients: ["Solar"],
    solarJobNames: ["Solar Piles Demo Job"]
  },
  jobs: [
    { id: "concho", name: "Concho Field Install", number: "CON-2026", customer: "Concho", area: "rebarInstall", jobType: "Wind Farm", status: "Active" },
    { id: "bakersfield", name: "VS26-BRSFL - Bakersfield Sub Station", number: "VS26-BRSFL", customer: "Bakersfield", area: "rebarInstall", jobType: "T-line Substation", status: "Active" },
    ...trialWindFarmJobs.map(trialWindFarmJobRecord),
    { id: "buffalo-gap", name: "Buffalo Gap - IRA", number: "BG-IRA", customer: "Buffalo Gap", area: "rebarFab", jobType: "Wind Farm", status: "Active" },
    { id: "laurel", name: "Laurel", number: "LAU-2026", customer: "Laurel", area: "rebarFab", jobType: "Commercial", status: "Active" },
    { id: "solar-demo", name: "Solar Piles Demo Job", number: "SP-100", customer: "Solar", area: "solarPiles", status: "Active" }
  ],
  foundationMaps: [defaultLaurelFoundationMap()],
  sheets: {},
  safetyForms: [],
  employeeIncidents: [],
  fieldAudits: [],
  shopInspections: [],
  trainingCourses: [],
  trainingResults: [],
  deletedTrainingResultIds: [],
  trainingCertificateText: {},
  oshaAnnual: {},
  iraApprentices: structuredClone(defaultIraApprentices),
  drugTestingRoster: [],
  drugTestingDraws: [],
  employeeDirectoryLinkedV141: false,
  qualityChecks: [],
  reimbursementRequests: [],
  production: [
    ...bakersfieldControlCodes,
    { id: "p3", area: "rebarFab", foreman: "Daniel Medrano", jobId: "buffalo-gap", code: "ACA", description: "Operator pads bundle", planned: 3595, completed: 1800, weekly: 900, bundle: "B-104", bundleStatus: "In production", delay: "No delay", delayNote: "", status: "In Progress" },
    { id: "p4", area: "rebarFab", foreman: "Hipolito Pereda", jobId: "laurel", code: "DYK", description: "Pier type bundle", planned: 6406, completed: 6406, weekly: 1200, bundle: "B-216", bundleStatus: "Shipped", delay: "No delay", delayNote: "", status: "Complete" },
    { id: "p5", area: "solarPiles", foreman: "Daniel Medrano", jobId: "solar-demo", code: "ORCA-1001", description: "Solar pile batch", planned: 400, completed: 265, weekly: 80, delay: "No delay", delayNote: "", status: "In Progress" }
  ],
  bundlePlanner: defaultBundlePlanner()
};

const cloud =
  typeof window !== "undefined" && window.supabase && SUPABASE_URL
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;
let cloudSaveTimer = null;
let lastCloudPush = "";
let workspaceReady = false;
let workspaceVersion = null;
let workspacePolling = null;
let workspaceSaving = false;
let workspaceDirty = false;
let workspaceConflict = false;
let pendingRemoteState = null;
let cloudChannel = null;
let cloudSessionGeneration = 0;
const signedOutKey = "crewforge-explicitly-signed-out";
let signedOutOnDevice = false;

function explicitlySignedOut() {
  if (signedOutOnDevice) return true;
  for (const storage of ["localStorage", "sessionStorage"]) {
    try {
      if (window[storage].getItem(signedOutKey)) return true;
    } catch { /* Storage may be unavailable. */ }
  }
  return false;
}

function markExplicitSignOut(signedOut) {
  signedOutOnDevice = signedOut;
  for (const storage of ["localStorage", "sessionStorage"]) {
    try {
      if (signedOut) window[storage].setItem(signedOutKey, "1");
      else window[storage].removeItem(signedOutKey);
    } catch { /* Keep the in-memory state when storage is unavailable. */ }
  }
}
let ownerAdminData = { companies: [], users: [] };
let ownerAdminLoaded = false;
let ownerAdminLoading = false;
let ownerAdminAttempted = false;
let ownerAdminError = "";

let state = loadState();
let toastTimer;
let suppressHistorySync = false;
let lastHistoryRoute = "";
const foundationTapTimes = new Map();

function sharedSnapshot(source = state) {
  return SHARED_STATE_KEYS.reduce((snapshot, key) => {
    snapshot[key] = structuredClone(source[key]);
    return snapshot;
  }, {});
}

function mergeFoundationMaps(localMaps = [], remoteMaps = []) {
  const maps = new Map();
  [...remoteMaps, ...localMaps].forEach((map) => {
    const mapKey = map.id || map.jobId;
    if (!mapKey) return;
    const normalizedMap = { ...structuredClone(map), jobId: canonicalFoundationJobId(map.jobId) };
    const current = maps.get(mapKey);
    if (!current) {
      maps.set(mapKey, normalizedMap);
      return;
    }
    const mergedMap = { ...current, ...normalizedMap };
    const deletedHotspotIds = window.FoundationProgress.mergeDeletedHotspotIds(current.deletedHotspotIds, map.deletedHotspotIds);
    const deletedHotspotSet = new Set(deletedHotspotIds);
    const hotspots = new Map();
    [...(current.hotspots || []), ...(map.hotspots || [])].forEach((foundation) => {
      const foundationKey = foundation.id || foundation.foundationId;
      if (deletedHotspotSet.has(String(foundationKey))) return;
      const existing = hotspots.get(foundationKey);
      if (!existing) {
        hotspots.set(foundationKey, structuredClone(foundation));
        return;
      }
      const historyById = new Map();
      [...(existing.history || []), ...(foundation.history || [])].forEach((entry) => historyById.set(entry.id || `${entry.at}:${entry.deviceId}:${entry.newStatus}`, structuredClone(entry)));
      const history = [...historyById.values()].sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
      const latest = history.at(-1);
      const conflicts = [];
      const byBase = new Map();
      history.forEach((entry) => {
        if (!entry.baseUpdatedAt) return;
        const siblings = byBase.get(entry.baseUpdatedAt) || [];
        siblings.push(entry);
        byBase.set(entry.baseUpdatedAt, siblings);
      });
      byBase.forEach((entries, baseUpdatedAt) => {
        const statuses = [...new Set(entries.map((entry) => entry.newStatus))];
        const devices = [...new Set(entries.map((entry) => entry.deviceId).filter(Boolean))];
        if (statuses.length > 1 && devices.length > 1) conflicts.push({ baseUpdatedAt, statuses, historyIds: entries.map((entry) => entry.id) });
      });
      hotspots.set(foundationKey, {
        ...existing,
        ...structuredClone(foundation),
        status: latest?.newStatus || foundation.status || existing.status || "Not Started",
        updatedAt: latest?.at || foundation.updatedAt || existing.updatedAt || "",
        updatedBy: latest?.by || foundation.updatedBy || existing.updatedBy || "",
        updatedByUserId: latest?.userId || foundation.updatedByUserId || existing.updatedByUserId || "",
        history,
        conflicts
      });
    });
    mergedMap.hotspots = window.FoundationProgress.excludeDeletedHotspots([...hotspots.values()], deletedHotspotIds);
    mergedMap.deletedHotspotIds = deletedHotspotIds;
    maps.set(mapKey, mergedMap);
  });
  return [...maps.values()];
}

function selectedCompany() {
  return companyDirectory[String(state.companyCode || "").toUpperCase()] || null;
}

function currentWorkspaceId() {
  return selectedCompany()?.workspaceId || "";
}

function companyStateKey(companyCode) {
  return `${COMPANY_STATE_PREFIX}${String(companyCode || "").toUpperCase()}`;
}

function readCompanyCache() { return null; }

function purgeWorkspaceCaches() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith(COMPANY_STATE_PREFIX)) localStorage.removeItem(key);
    }
  } catch {}
}

function persistLocalState(target = state) {
  // Only the company pointer is persisted; workspace contents are kept in memory.
  localStorage.setItem(STORAGE_KEY, JSON.stringify({workspacePointer:true,companyCode:target.companyCode || "",companyName:target.companyName || ""}));
}

function cacheWorkspaceForAccess() {
  try {
    persistLocalState();
  } catch (error) {
    console.warn("Could not cache the workspace on this device.", error);
  }
}

function cleanCompanyState(company) {
  const next = structuredClone(defaultState);
  next.companyVerified = true;
  next.companyCode = company.code;
  next.companyName = company.name;
  next.showIntro = false;
  next.selectedArea = "";
  next.activeTab = "training";
  next.weeks = [currentWeekEnding()];
  next.people = [];
  next.customDepartments = [];
  next.workerPositions = [];
  next.jobs = [];
  next.foundationMaps = [];
  next.sheets = {};
  next.production = [];
  next.jobLists = { solarClients: [], solarJobNames: [] };
  next.safetyForms = [];
  next.employeeIncidents = [];
  next.fieldAudits = [];
  next.qualityChecks = [];
  next.trainingCourses = [];
  next.trainingResults = [];
  next.deletedTrainingResultIds = [];
  next.drugTestingRoster = [];
  next.drugTestingDraws = [];
  next.reimbursementRequests = [];
  next.foremanAliases = {};
  next.hiddenForemen = [];
  next.activityLog = [];
  next.deletedSeedIds = [];
  next.employeeRosterClearedV126 = true;
  next.employeeDirectoryLinkedV141 = true;
  return upgradeState(next, true);
}

function stateForCompany(company) { return cleanCompanyState(company); }

function mergeSharedState(remoteData) {
  const shared = {};
  SHARED_STATE_KEYS.forEach((key) => {
    if (remoteData && remoteData[key] !== undefined) shared[key] = remoteData[key];
  });
  const next = { ...structuredClone(state), ...shared };
  applyTrainingResultDeletions(next, state.deletedTrainingResultIds);
  const upgraded = upgradeState(next);
  // Do not allow legacy demo seed migrations to restore data withheld by the server.
  if (state.auth?.role !== "Admin") SHARED_STATE_KEYS.forEach(key => { if (remoteData[key] !== undefined) upgraded[key] = structuredClone(remoteData[key]); });
  return upgraded;
}

function applyTrainingResultDeletions(workspace, additionalIds = []) {
  const deletedIds = new Set([...(workspace.deletedTrainingResultIds || []), ...additionalIds]);
  workspace.deletedTrainingResultIds = [...deletedIds];
  workspace.trainingResults = (workspace.trainingResults || []).filter((result) => !deletedIds.has(result.id));
}

function remoteNeedsIraRosterMigration(remoteData) {
  const jobs = remoteData?.jobs || [];
  return jobs.some((job) => defaultIraRostersByJob[job.id] && Number(job.iraRosterSeedVersion || 0) < 1);
}

function applyRemoteState(remoteData) {
  if (!remoteData) return;
  const shouldPushIraRosterMigration = state.auth?.role === "Admin" && remoteNeedsIraRosterMigration(remoteData);
  const next = mergeSharedState(remoteData);
  const active = document.activeElement;
  const isEditing = active && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);
  if (isEditing) {
    pendingRemoteState = next;
    return;
  }
  const foundationView = state.activeTab === "foundationProgress" ? captureFoundationView() : null;
  state = next;
  cacheWorkspaceForAccess();
  render();
  restoreFoundationView(foundationView);
  if (shouldPushIraRosterMigration) pushCloud(true);
}

async function workspaceRequest(action, payload = {}) {
  const {data, error} = await cloud.functions.invoke("workspace-access", {body:{action,...payload}});
  if (error) {
    let details;
    try { details = await error.context?.json(); } catch {}
    if (details?.conflict) { const conflict = new Error(details.error); conflict.conflict = true; throw conflict; }
    throw new Error(details?.error || error.message || "Workspace access failed");
  }
  if (!data || data.error) throw new Error(data?.error || "Workspace access failed");
  return data;
}

function pushCloud(immediate = false) {
  if (!cloud || !state.auth?.uid || !workspaceReady || workspaceConflict) return Promise.resolve();
  workspaceDirty = true;
  const uid = state.auth.uid, generation = cloudSessionGeneration;
  const save = async () => {
    if (workspaceSaving || !workspaceDirty || workspaceConflict || generation !== cloudSessionGeneration || explicitlySignedOut() || !navigator.onLine) return;
    workspaceSaving = true;
    try {
      const snapshot = sharedSnapshot(), serialized = JSON.stringify(snapshot);
      if (serialized === lastCloudPush) { workspaceDirty = false; return; }
      const response = await workspaceRequest("write", {snapshot,version:workspaceVersion});
      if (generation !== cloudSessionGeneration || state.auth?.uid !== uid) return;
      workspaceVersion = response.version;
      lastCloudPush = serialized;
      workspaceDirty = JSON.stringify(sharedSnapshot()) !== serialized;
      setSyncStatus("synced", "Saved securely / Guardado");
    } catch (error) {
      if (generation !== cloudSessionGeneration) return;
      if (error.conflict) {
        workspaceConflict = true;
        setSyncStatus("pending", "Another user changed this workspace. Your unsaved edits remain on this screen; refresh only after recording them. / Cambios en conflicto.");
        showToast("Workspace changed. Your edits have not been saved.");
      } else setSyncStatus("pending", "Not yet saved. Stay on this page and reconnect to retry.");
      console.warn("Secure workspace sync failed", error);
    } finally {
      workspaceSaving = false;
      if (workspaceDirty && !workspaceConflict && navigator.onLine && generation === cloudSessionGeneration) {
        clearTimeout(cloudSaveTimer); cloudSaveTimer = setTimeout(save, 3000);
      }
    }
  };
  clearTimeout(cloudSaveTimer);
  if (immediate) return save();
  cloudSaveTimer = setTimeout(save, 500);
  return Promise.resolve();
}

function setSyncStatus(status, message) {
  try {
    localStorage.setItem(SYNC_STATUS_KEY, JSON.stringify({ status, message, at: new Date().toISOString() }));
  } catch { /* A status label should not prevent saving the records. */ }
  document.querySelectorAll("[data-sync-message]").forEach((element) => {
    element.innerHTML = `${escapeHtml(message)}<span class="es">Mantenga esta pagina abierta hasta sincronizar.</span>`;
    element.className = `sync-banner ${status}`;
    element.dataset.syncState = status;
  });
}

function currentSyncStatus() {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_STATUS_KEY) || "null");
    if (!navigator.onLine) return { status: "offline", message: "Offline: keep this page open until edits sync." };
    return saved || { status: "synced", message: "Online" };
  } catch {
    return { status: navigator.onLine ? "synced" : "offline", message: navigator.onLine ? "Online" : "Offline" };
  }
}

function renderSyncBanner() {
  const sync = currentSyncStatus();
  if (sync.status === "synced") return "";
  return `<div class="sync-banner ${sync.status}" data-sync-message data-sync-state="${sync.status}">${escapeHtml(sync.message)}<span class="es">Mantenga esta pagina abierta hasta sincronizar.</span></div>`;
}

async function initCloud() {
  if (!cloud || !state.auth?.uid) return;
  const uid = state.auth.uid, generation = ++cloudSessionGeneration;
  clearInterval(workspacePolling);
  workspaceReady = false; workspaceDirty = false; workspaceConflict = false; workspaceSaving = false;
  if (state.auth.role === "Custom") { purgeWorkspaceCaches(); return; }
  const current = () => generation === cloudSessionGeneration && state.auth?.uid === uid;
  const load = async (initial = false) => {
    if (!current() || !navigator.onLine || (!initial && (workspaceSaving || workspaceDirty || workspaceConflict))) return;
    try {
      const response = await workspaceRequest("read");
      if (!current()) return;
      if (!initial && (workspaceSaving || $("employeeEditor")?.open)) return;
      if (!initial && workspaceVersion && (!response.version || response.version < workspaceVersion)) return;
      // Use the current server projection, including scope changes without a workspace edit.
      const siteIds = response.role === "Foreman" && response.area === "rebarInstall"
        ? (response.data.jobs || []).map(job => String(job.id)) : null;
      if (!initial && response.version === workspaceVersion && response.role === state.auth.role && response.area === state.auth.area &&
          (!siteIds || JSON.stringify(siteIds) === JSON.stringify(state.auth.jobIds))) return;
      if (!initial && ["INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)) return;
      if (siteIds) state.auth.jobIds = siteIds;
      state.auth.role = response.role; state.auth.area = response.area; state.auth.employeeName = response.employeeName;
      state.selectedRole = response.role;
      workspaceReady = true; workspaceVersion = response.version;
      pendingRemoteState = null;
      state = mergeSharedState(response.data);
      if (state.auth.role === "Foreman") state.selectedArea = state.auth.area;
      lastCloudPush = JSON.stringify(sharedSnapshot());
      purgeWorkspaceCaches();
      setSyncStatus("synced", "Connected securely / Conexion segura");
      render();
    } catch (error) {
      if (!current()) return;
      if (initial) { workspaceReady = false; render(); showToast("Unable to verify workspace access. Try again."); }
      console.warn("Workspace load failed", error);
    }
  };
  await load(true);
  if (current()) workspacePolling = setInterval(() => load(!workspaceReady), 15000);
}

document.addEventListener("focusout", () => {
  if (!pendingRemoteState) return;
  state = pendingRemoteState;
  pendingRemoteState = null;
  cacheWorkspaceForAccess();
  render();
});

function loadState() {
  try {
    const shell = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    const company = String(shell?.companyCode || "").toUpperCase();
    if (company && companyDirectory[company]) return cleanCompanyState({code:company,name:companyDirectory[company].name});
  } catch {}
  return upgradeState(structuredClone(defaultState), true);
}

function upgradeState(next, resetToCurrentWeek = false) {
  if (resetToCurrentWeek) next.selectedWeek = currentWeekEnding();
  hydrateCustomDepartments(next);
  if (next.selectedArea && (!areas[next.selectedArea] || areas[next.selectedArea].archived)) next.selectedArea = "";
  if (next.auth === undefined) next.auth = null;
  if (next.auth && !next.auth.uid) next.auth = null;
  if (next.companyVerified === undefined) next.companyVerified = Boolean(next.auth);
  next.companyCode = String(next.companyCode || "").toUpperCase();
  if (!next.companyCode || !companyDirectory[next.companyCode]) next.companyVerified = false;
  next.companyName = next.companyName || companyDirectory[next.companyCode]?.name || "";
  next.loginEmailDraft = next.loginEmailDraft || "";
  if (next.showIntro === undefined) next.showIntro = true;
  next.foremanAliases = next.foremanAliases || {};
  next.hiddenForemen = next.hiddenForemen || [];
  next.deletedSeedIds = next.deletedSeedIds || [];
  next.activityLog = next.activityLog || [];
  const aliasName = (name) => next.foremanAliases[normalizeForemanName(name)] || normalizeForemanName(name);
  const aliasCrew = (group) => {
    const normalized = normalizeCrewName(group);
    const match = Object.entries(next.foremanAliases).find(([oldName]) => normalized === crewNameForForeman(oldName));
    return match ? crewNameForForeman(match[1]) : normalized;
  };
  next.selectedEmployeeReport = next.selectedEmployeeReport || "";
  next.selectedProductionForeman = next.selectedProductionForeman || "";
  next.selectedEmployeeReportArea = next.selectedEmployeeReportArea || "all";
  next.selectedEmployeeReportFromWeek = next.selectedEmployeeReportFromWeek || next.selectedWeek || defaultState.selectedWeek;
  next.selectedEmployeeReportToWeek = next.selectedEmployeeReportToWeek || next.selectedWeek || defaultState.selectedWeek;
  const defaultRange = weekRangeDates(next.selectedWeek || defaultState.selectedWeek);
  next.selectedEmployeeReportFromDate = next.selectedEmployeeReportFromDate || defaultRange.start;
  next.selectedEmployeeReportToDate = next.selectedEmployeeReportToDate || defaultRange.end;
  next.deliverableForeman = next.deliverableForeman || "all";
  next.deliverablePackage = next.deliverablePackage || "timesheets";
  next.deliverableFromDate = next.deliverableFromDate || defaultRange.start;
  next.deliverableToDate = next.deliverableToDate || defaultRange.end;
  next.selectedDocumentJob = next.selectedDocumentJob || "";
  next.selectedSafetyJob = next.selectedSafetyJob || "";
  next.selectedSafetyFormType = next.selectedSafetyFormType || "JHA";
  next.selectedTrainingCourse = next.selectedTrainingCourse || "";
  next.selectedTrainingTab = next.selectedTrainingTab || "library";
  next.selectedIraTab = ["dashboard", "apprentices", "rosters", "classification"].includes(next.selectedIraTab) ? next.selectedIraTab : "dashboard";
  next.selectedIraJob = next.selectedIraJob || "wind-longspur";
  next.selectedIraClassificationArea = next.selectedIraClassificationArea || "rebarInstall";
  if (next.selectedIraClassificationArea !== "all" && (!areas[next.selectedIraClassificationArea] || areas[next.selectedIraClassificationArea].archived)) next.selectedIraClassificationArea = "rebarInstall";
  if (!next.selectedDrugTestingDepartment || next.selectedDrugTestingDepartment === "Rebar") next.selectedDrugTestingDepartment = "Rebar Fabrication";
  if (!drugTestingDepartmentNames(next).includes(next.selectedDrugTestingDepartment)) next.selectedDrugTestingDepartment = "Rebar Fabrication";
  next.selectedTrainingTemplate = next.selectedTrainingTemplate || competencyTemplates[0]?.id || "";
  next.selectedAuditJob = next.selectedAuditJob || "";
  next.selectedFieldAuditType = next.selectedFieldAuditType || "";
  next.selectedAuditSection = ["field", "shop"].includes(next.selectedAuditSection) ? next.selectedAuditSection : "shop";
  next.selectedShopInspectionTemplate = next.selectedShopInspectionTemplate || "";
  next.shopInspectionFrom = /^\d{4}-\d{2}-\d{2}$/.test(next.shopInspectionFrom || "") ? next.shopInspectionFrom : "";
  next.shopInspectionTo = /^\d{4}-\d{2}-\d{2}$/.test(next.shopInspectionTo || "") ? next.shopInspectionTo : "";
  next.shopInspectionFilterTemplate = next.shopInspectionFilterTemplate || "";
  next.selectedQualityJob = next.selectedQualityJob || "";
  next.selectedQualityArea = next.selectedQualityArea || "rebarFab";
  next.selectedEmployeeProfile = next.selectedEmployeeProfile || "";
  next.selectedFoundationMapJob = next.selectedFoundationMapJob || "wind-laurel";
  next.selectedFoundationId = next.selectedFoundationId || "";
  next.foundationMapFilter = ["All", ...(window.FoundationProgress?.STATUSES || [])].includes(next.foundationMapFilter) ? next.foundationMapFilter : "All";
  next.foundationMapSetupMode = Boolean(next.foundationMapSetupMode);
  next.foundationPinMoveId = String(next.foundationPinMoveId || "");
  next.foundationProjectWizardOpen = Boolean(next.foundationProjectWizardOpen);
  next.foundationMapZoom = Math.max(0.75, Math.min(4, Number(next.foundationMapZoom) || 1.5));
  next.foundationReportFrom = /^\d{4}-\d{2}-\d{2}$/.test(next.foundationReportFrom || "") ? next.foundationReportFrom : "";
  next.foundationReportTo = /^\d{4}-\d{2}-\d{2}$/.test(next.foundationReportTo || "") ? next.foundationReportTo : "";
  next.workerPositions = (next.workerPositions || []).map((position) => ({
    id: String(position.id || "").trim(),
    area: String(position.area || "").trim(),
    name: String(position.name || "").trim(),
    es: String(position.es || position.name || "").trim(),
    archived: Boolean(position.archived),
    createdAt: position.createdAt || "",
    createdBy: position.createdBy || ""
  })).filter((position) => position.id && position.area && position.name);
  next.jobDraftType = next.jobDraftType || "";
  next.production = next.production || [];
  next.safetyForms = next.safetyForms || [];
  next.employeeIncidents = (next.employeeIncidents || []).map((incident) => ({
    ...incident,
    area: incident.area || next.selectedArea || "",
    employee: incident.employee || "",
    files: Array.isArray(incident.files) ? incident.files : [],
    status: employeeIncidentStatuses.includes(incident.status) ? incident.status : "Draft",
    category: incident.category || "Other",
    recommendedAction: incident.recommendedAction || "Coaching"
  }));
  next.fieldAudits = next.fieldAudits || [];
  next.shopInspections = (next.shopInspections || []).map((record) => ({
    ...record,
    area: record.area || "",
    ratings: record.ratings || {},
    files: Array.isArray(record.files) ? record.files : [],
    actionStatus: record.actionStatus || (record.correctiveActionRequired ? "Open" : "Not required")
  }));
  next.trainingCourses = (next.trainingCourses || []).map((course) => ({
    ...course,
    files: course.files || [],
    questions: Array.isArray(course.questions) ? course.questions : [],
    passingScore: Number(course.passingScore) || 80,
    trainingType: course.trainingType || "Training",
    templateId: course.templateId || "",
    equipment: course.equipment || "",
    role: course.role || "",
    rubric: course.rubric?.length ? course.rubric : [],
    area: course.area || next.selectedArea || "rebarInstall"
  }));
  applyTrainingResultDeletions(next);
  next.trainingResults = next.trainingResults.map((result) => ({
    ...result,
    accredited: result.accredited || false,
    accreditedBy: result.accreditedBy || "",
    accreditedAt: result.accreditedAt || ""
  }));
  next.iraApprentices = (next.iraApprentices || structuredClone(defaultIraApprentices)).map((apprentice, index) => ({
    id: apprentice.id || `ira-apprentice-${Date.now()}-${index}`,
    apprenticeNumber: String(apprentice.apprenticeNumber || "").trim(),
    name: String(apprentice.name || "").trim(),
    occupation: String(apprentice.occupation || "").trim(),
    status: String(apprentice.status || "RE").trim(),
    active: apprentice.active !== false,
    employerNumber: String(apprentice.employerNumber || "").trim(),
    employerName: String(apprentice.employerName || "").trim(),
    startDate: dateInputValue(apprentice.startDate || "", ""),
    registrationDate: dateInputValue(apprentice.registrationDate || "", ""),
    expectedCompletionDate: dateInputValue(apprentice.expectedCompletionDate || "", "")
  })).filter((apprentice) => apprentice.name);
  next.drugTestingRoster = (next.drugTestingRoster || []).map((employee) => ({
    id: employee.id || `drug-employee-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(employee.name || "").trim(),
    department: canonicalDrugTestingDepartment(employee, next),
    shift: ["Day", "Night"].includes(employee.shift) ? employee.shift : "Day",
    active: employee.active !== false,
    addedAt: employee.addedAt || "",
    addedBy: employee.addedBy || ""
  })).filter((employee) => employee.name);
  next.drugTestingDraws = (next.drugTestingDraws || []).map((draw) => {
    const employees = (Array.isArray(draw.employees) ? draw.employees : []).map((employee) => ({
      ...employee,
      department: canonicalDrugTestingDepartment(employee, next)
    }));
    const rebarDepartments = [...new Set(employees.map((employee) => employee.department).filter((department) => department.startsWith("Rebar ")))];
    const department = draw.department === "Rebar"
      ? rebarDepartments.length === 1 ? rebarDepartments[0] : "Rebar Fabrication / Rebar Installation"
      : draw.department || "All departments";
    return {
      ...draw,
      employees,
      department,
      shift: draw.shift || "All shifts",
      count: Number(draw.count) || employees.length
    };
  });
  next.qualityChecks = next.qualityChecks || [];
  next.reimbursementRequests = (next.reimbursementRequests || []).map((request) => ({
    ...request,
    id: request.id || `r${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    area: request.area || "rebarInstall",
    foreman: aliasName(request.foreman || ""),
    jobId: request.jobId || "",
    employee: aliasName(request.employee || request.foreman || ""),
    date: request.date || localDateInputValue(),
    category: request.category || "Other",
    amount: Number(request.amount) || 0,
    note: request.note || "",
    status: request.status || "Pending",
    payrollNote: request.payrollNote || "",
    createdBy: request.createdBy || "",
    createdAt: request.createdAt || "",
    reviewedBy: request.reviewedBy || "",
    reviewedAt: request.reviewedAt || ""
  }));
  next.bundlePlanner = {
    ...defaultBundlePlanner(),
    ...(next.bundlePlanner || {})
  };
  next.bundlePlanner.trailers = next.bundlePlanner.trailers?.length ? next.bundlePlanner.trailers : structuredClone(defaultBundlePlanner().trailers);
  next.bundlePlanner.bundles = next.bundlePlanner.bundles?.length ? next.bundlePlanner.bundles : structuredClone(defaultBundlePlanner().bundles);
  next.bundlePlanner.imports = next.bundlePlanner.imports || [];
  next.bundlePlanner.analysis = next.bundlePlanner.analysis || null;
  next.bundlePlanner.customer = next.bundlePlanner.customer || "";
  next.bundlePlanner.jobNumber = next.bundlePlanner.jobNumber || "";
  next.bundlePlanner.detailer = next.bundlePlanner.detailer || "";
  next.bundlePlanner.packageType = next.bundlePlanner.packageType || "Drilled Piers";
  next.bundlePlanner.maxBundleWeight = Number(next.bundlePlanner.maxBundleWeight) || 0;
  next.bundlePlanner.maxBundleLength = next.bundlePlanner.maxBundleLength || "";
  next.bundlePlanner.tagRule = next.bundlePlanner.tagRule || "";
  next.bundlePlanner.maxTrailerWeight = Number(next.bundlePlanner.maxTrailerWeight) || 48000;
  next.bundlePlanner.scanCodeSearch = next.bundlePlanner.scanCodeSearch || "";
  next.bundlePlanner.openPanels = {
    jobs: true,
    metrics: true,
    summary: true,
    sections: true,
    ...(next.bundlePlanner.openPanels || {})
  };
  next.bundlePlanner.bundles = next.bundlePlanner.bundles.map((bundle, index) => {
    const sampleScanCode = ["1516900001", "1516970001", "1516990001"][index] || "";
    return {
    pieces: "",
    process: {},
    rejectedPieces: 0,
    rejectReason: "None",
    qualityNotes: "",
    ...bundle,
    scanCode: bundle.scanCode || sampleScanCode,
    process: {
      received: bundle.process?.received || ["Received", "Cut", "Bent/Fabricated", "QC checked", "Staged", "Loaded", "Shipped"].includes(bundle.status),
      cut: bundle.process?.cut || ["Cut", "Bent/Fabricated", "QC checked", "Staged", "Loaded", "Shipped"].includes(bundle.status),
      fabricated: bundle.process?.fabricated || ["Bent/Fabricated", "QC checked", "Staged", "Loaded", "Shipped"].includes(bundle.status),
      qc: bundle.process?.qc || ["QC checked", "Staged", "Loaded", "Shipped"].includes(bundle.status),
      staged: bundle.process?.staged || ["Staged", "Loaded", "Shipped"].includes(bundle.status),
      loaded: bundle.process?.loaded || ["Loaded", "Shipped"].includes(bundle.status),
      shipped: bundle.process?.shipped || bundle.status === "Shipped"
    },
    rejectedPieces: Number(bundle.rejectedPieces) || 0,
    rejectReason: bundle.rejectReason || "None",
    qualityNotes: bundle.qualityNotes || "",
    completedQty: Number(bundle.completedQty) || 0,
    items: bundle.items || []
  };
  });
  next.bundlePlanner.jobs = next.bundlePlanner.jobs?.length
    ? next.bundlePlanner.jobs
    : [
        {
          id: `job-${Date.now()}`,
          jobName: next.bundlePlanner.jobName || "Untitled fabrication job",
          customer: next.bundlePlanner.customer || "",
          jobNumber: next.bundlePlanner.jobNumber || "",
          detailer: next.bundlePlanner.detailer || "",
          packageType: next.bundlePlanner.packageType || "",
          source: next.bundlePlanner.source || "",
          imports: next.bundlePlanner.imports || [],
          analysis: next.bundlePlanner.analysis || null,
          bundles: next.bundlePlanner.bundles || []
        }
      ];
  next.bundlePlanner.jobs = next.bundlePlanner.jobs.map((job, jobIndex) => {
    const bundles = (job.bundles?.length ? job.bundles : jobIndex === 0 ? next.bundlePlanner.bundles : []).map((bundle) => ({
      ...bundle,
      completedQty: Number(bundle.completedQty) || 0,
      items: bundle.items || []
    }));
    return {
      id: job.id || `job-${Date.now()}-${jobIndex}`,
      jobName: job.jobName || job.name || "Untitled fabrication job",
      customer: job.customer || "",
      jobNumber: job.jobNumber || "",
      detailer: job.detailer || "",
      packageType: job.packageType || "",
      source: job.source || "",
      imports: job.imports || [],
      analysis: job.analysis || null,
      trailerSignoffs: job.trailerSignoffs || {},
      bundles
    };
  });
  if (!next.bundlePlanner.selectedJobId || !next.bundlePlanner.jobs.some((job) => job.id === next.bundlePlanner.selectedJobId)) {
    next.bundlePlanner.selectedJobId = next.bundlePlanner.jobs[0]?.id || "";
  }
  const selectedBundleJob = next.bundlePlanner.jobs.find((job) => job.id === next.bundlePlanner.selectedJobId) || next.bundlePlanner.jobs[0];
  next.bundlePlanner.bundles = selectedBundleJob?.bundles || next.bundlePlanner.bundles;
  next.bundlePlanner.imports = selectedBundleJob?.imports || next.bundlePlanner.imports;
  next.bundlePlanner.analysis = selectedBundleJob?.analysis || next.bundlePlanner.analysis;
  if (!next.bundlePlanner.selectedSectionId || !next.bundlePlanner.bundles.some((bundle) => bundle.id === next.bundlePlanner.selectedSectionId)) {
    next.bundlePlanner.selectedSectionId = next.bundlePlanner.bundles[0]?.id || "";
  }
  next.jobLists = {
    solarClients: next.jobLists?.solarClients || [],
    solarJobNames: next.jobLists?.solarJobNames || []
  };
  next.currentForeman = aliasName(next.currentForeman);
  next.setupForeman = aliasName(next.setupForeman);
  next.jobs = next.jobs || [];
  next.jobs = (next.jobs || []).map((job) => {
    const defaultRoster = defaultIraRostersByJob[job.id];
    const savedRoster = Array.isArray(job.iraRoster)
      ? job.iraRoster.map((worker, index) => ({
          id: worker.id || `ira-worker-${job.id}-${index}`,
          name: String(worker.name || "").trim(),
          addedAt: worker.addedAt || "",
          addedBy: worker.addedBy || ""
        })).filter((worker) => worker.name)
      : [];
    const needsRosterMigration = defaultRoster && Number(job.iraRosterSeedVersion || 0) < 1;
    const shouldSeedRoster = needsRosterMigration && !savedRoster.length;
    return {
      ...job,
      jobType: job.jobType || defaultJobTypeForArea(job.area),
      foundationIds: job.foundationIds || [],
      customTracking: job.customTracking || [],
      documents: job.documents || [],
      iraRequired: needsRosterMigration ? true : (job.iraRequired ?? ["wind-longspur", "longspur", "wind-four-horizons-ira", "four-horizons-wind", "four-horizons-west", "four-horizons-substation"].includes(job.id)),
      iraMinimumPercent: Number(job.iraMinimumPercent ?? 15),
      iraMaximumPercent: Number(job.iraMaximumPercent ?? 20),
      iraRosterSeedVersion: defaultRoster ? 1 : Number(job.iraRosterSeedVersion || 0),
      iraRosterSourceDate: job.iraRosterSourceDate || defaultRoster?.sourceDate || "",
      iraRoster: shouldSeedRoster
        ? defaultRoster.workers.map((name, index) => ({ id: `ira-worker-${job.id}-${index + 1}`, name, addedAt: "Imported roster", addedBy: "CrewForge" }))
        : savedRoster
    };
  });
  if (!next.jobs.some((job) => job.id === next.selectedIraJob && job.iraRequired)) {
    next.selectedIraJob = next.jobs.find((job) => job.iraRequired)?.id || "";
  }
  next.foundationMaps = (next.foundationMaps || []).map((map) => ({
    ...map,
    id: map.id || `foundation-map-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    jobId: canonicalFoundationJobId(map.jobId),
    name: map.name || "Foundation Progress Map",
    imageSrc: map.imageSrc || "",
    imageName: map.imageName || "",
    imageWidth: Number(map.imageWidth) || 1,
    imageHeight: Number(map.imageHeight) || 1,
    published: map.published !== false,
    expectedFoundationIds: Array.isArray(map.expectedFoundationIds) ? map.expectedFoundationIds.map((id) => String(id)) : [],
    deletedHotspotIds: window.FoundationProgress?.mergeDeletedHotspotIds(map.deletedHotspotIds) || [],
    hotspots: window.FoundationProgress.excludeDeletedHotspots(map.hotspots || [], map.deletedHotspotIds).map((hotspot) => ({
      ...hotspot,
      id: hotspot.id || `foundation-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      foundationId: String(hotspot.foundationId || "").trim(),
      x: window.FoundationProgress?.clampCoordinate(hotspot.x) ?? Math.max(0, Math.min(1, Number(hotspot.x) || 0)),
      y: window.FoundationProgress?.clampCoordinate(hotspot.y) ?? Math.max(0, Math.min(1, Number(hotspot.y) || 0)),
      status: window.FoundationProgress?.validStatus(hotspot.status) || "Not Started",
      updatedAt: hotspot.updatedAt || "",
      updatedBy: hotspot.updatedBy || "",
      updatedByUserId: hotspot.updatedByUserId || "",
      history: Array.isArray(hotspot.history) ? hotspot.history : [],
      conflicts: Array.isArray(hotspot.conflicts) ? hotspot.conflicts : []
    })).filter((hotspot) => hotspot.foundationId)
  })).filter((map) => map.jobId);
  const laurelMap = next.foundationMaps.find((map) => map.id === "foundation-map-laurel-1126");
  if (laurelMap && Number(laurelMap.coordinateRevision || 0) < 2) {
    const correctedCoordinates = new Map(laurelFoundationCoordinates.map(([foundationId, x, y]) => [foundationId, { x, y }]));
    laurelMap.hotspots.forEach((hotspot) => {
      const corrected = correctedCoordinates.get(String(hotspot.foundationId));
      if (!corrected) return;
      hotspot.x = corrected.x;
      hotspot.y = corrected.y;
    });
    laurelMap.coordinateRevision = 2;
  }
  next.selectedFoundationMapJob = canonicalFoundationJobId(next.selectedFoundationMapJob);
  if (!next.jobs.some((job) => job.id === next.selectedFoundationMapJob && job.jobType === "Wind Farm")) {
    next.selectedFoundationMapJob = next.foundationMaps[0]?.jobId || next.jobs.find((job) => job.jobType === "Wind Farm")?.id || "";
  }
  next.people = (next.people || []).map((person) => ({
    ...person,
    name: aliasName(person.name),
    group: aliasCrew(person.group),
    hourlyRate: Number(person.hourlyRate) || 0,
    certs: Array.isArray(person.certs) ? person.certs : [],
    machines: Array.isArray(person.machines) ? person.machines : [],
    manualBadges: Array.isArray(person.manualBadges) ? person.manualBadges : []
  }));
  next.people = next.people.filter((person) => !isFictitiousEmployeeName(person.name));
  next.people = next.people.filter((person) => {
    const isFabricationArea = ["rebarFab", "solarPiles"].includes(person.area);
    const isInstallationForeman = foremanNames.includes(person.name) && person.role === "Foreman";
    return !(isFabricationArea && isInstallationForeman);
  });
  if (!next.employeeRosterClearedV126) {
    next.people = [];
    next.selectedEmployeeProfile = "";
    next.employeeRosterClearedV126 = true;
  }
  (next.drugTestingRoster || []).forEach((employee) => syncDrugEmployeeToPeople(employee, next));
  (next.people || []).forEach((person) => syncPersonToDrugTesting(person, next));
  next.employeeDirectoryLinkedV141 = true;
  next.sheets = next.sheets || {};
  Object.entries(next.sheets).forEach(([key, sheet]) => {
    const parts = key.split(":");
    if (parts.length !== 2) return;
    const sheetForeman = aliasName(sheet.foreman || "");
    const migratedKey = `${parts[0]}:${parts[1]}:${sheetForeman}`;
    if (sheetForeman && !next.sheets[migratedKey]) next.sheets[migratedKey] = sheet;
    delete next.sheets[key];
  });
  Object.values(next.sheets).forEach((sheet) => {
    sheet.foreman = aliasName(sheet.foreman);
    sheet.group = aliasCrew(sheet.group);
    sheet.rows = (sheet.rows || []).map((row) => ({
      ...row,
      employee: aliasName(row.employee),
      reimbursement: Number(row.reimbursement) || 0,
      reimbursementNote: row.reimbursementNote || "",
      lightDuty: row.lightDuty || {}
    })).filter((row) => !isFictitiousEmployeeName(row.employee));
  });
  next.jobs = next.jobs || [];
  next.production.forEach((item) => {
    item.foreman = aliasName(item.foreman);
    if (item.area === "rebarFab" && foremanNames.includes(item.foreman)) {
      item.foreman = rebarFabForemen[0];
    }
    if (item.area === "solarPiles" && foremanNames.includes(item.foreman)) {
      item.foreman = solarPilesForemen[0];
    }
    item.quantity = productionQuantity(item);
    if (item.completedQty === undefined) {
      const perPiece = unitWeight(item);
      item.completedQty = perPiece ? Math.round(((Number(item.completed) || 0) / perPiece) * 100) / 100 : 0;
    }
    const completedCap = item.productionMode === "custom" ? Number(item.planned) || 0 : productionQuantity(item);
    if (completedCap > 0 && Number(item.completedQty) > completedCap) item.completedQty = completedCap;
    if (Number(item.completedQty) < 0) item.completedQty = 0;
    item.completed = completedWeight(item);
  });
  if (!next.advancesReconciledV1) {
    next.production.forEach((item) => { if (Array.isArray(item.advances)) item.advances = []; });
    next.advancesReconciledV1 = true;
  }
  return next;
}

function seedTrialWindFarmJobs(next) {
  next.jobs = next.jobs || [];
  trialWindFarmJobs.forEach((job) => {
    if ((next.deletedSeedIds || []).includes(job.id)) return;
    const exists = next.jobs.some((entry) => entry.area === "rebarInstall" && (entry.id === job.id || entry.name === job.name));
    if (!exists) next.jobs.push(trialWindFarmJobRecord(job));
  });
}

function seedCurrentWeekInstallationTrialData(next) {
  const week = next.selectedWeek || defaultState.selectedWeek;
  const weekStart = weekRangeDates(week).start;
  const shouldSeedHours = week === trialSeedWeek;
  if (!next.weeks.includes(week)) {
    next.weeks.push(week);
    next.weeks.sort();
  }

  const installationPeople = next.people.filter((person) => person.area === "rebarInstall");
  installationPeople.forEach((person, index) => {
    if (!person.skipTrialPayRate && !Number(person.hourlyRate)) person.hourlyRate = trialHourlyRate(person, index);
  });

  foremanNames.forEach((foreman, foremanIndex) => {
    const crewName = crewNameForForeman(foreman);
    const key = `rebarInstall:${week}:${normalizeForemanName(foreman)}`;
    const expectedPeople = installationPeople.filter((person) => person.group === crewName || person.name === foreman);
    if (!expectedPeople.length) return;
    if (!next.sheets[key]) {
      next.sheets[key] = {
        area: "rebarInstall",
        week,
        weekStart,
        jobId: "concho",
        foreman,
        group: crewName,
        status: "Draft",
        rows: expectedPeople.map((person, rowIndex) => trialTimesheetRow(person, foremanIndex, rowIndex, shouldSeedHours))
      };
      return;
    }

    const sheet = next.sheets[key];
    sheet.area = "rebarInstall";
    sheet.week = week;
    sheet.weekStart = sheet.weekStart || weekStart;
    sheet.foreman = foreman;
    sheet.group = crewName;
    sheet.status = sheet.status || "Draft";
    sheet.rows = sheet.rows || [];
    const existingNames = new Set(sheet.rows.map((row) => row.employee));
    expectedPeople.forEach((person, rowIndex) => {
      if (!existingNames.has(person.name)) {
        sheet.rows.push(trialTimesheetRow(person, foremanIndex, rowIndex, shouldSeedHours));
      }
    });
    sheet.rows.forEach((row, rowIndex) => {
      const shouldFillTrial = shouldSeedHours && !rowHasManualTimeData(row);
      if (shouldFillTrial && !Number(row.perDiem)) row.perDiem = trialPerDiemForRow(foremanIndex, rowIndex);
      if (shouldFillTrial) applyTrialHours(row, foremanIndex, rowIndex);
    });
  });
}

function trialHourlyRate(person, index) {
  if (person.role === "Foreman") return 35;
  return 28 + (index % 8);
}

function trialPerDiemForRow(foremanIndex, rowIndex) {
  return trialPerDiems[(foremanIndex + rowIndex) % trialPerDiems.length];
}

function trialHoursForRow(foremanIndex, rowIndex) {
  return trialWeekHourPatterns[(foremanIndex + rowIndex) % trialWeekHourPatterns.length];
}

function rowHasManualTimeData(row) {
  return (
    row.manualTimesheetEntry ||
    row.clearedTimesheetEntry ||
    days.some((day) => Number(row[day])) ||
    Number(row.pto) ||
    Number(row.sick) ||
    Number(row.reimbursement) ||
    Boolean((row.reimbursementNote || "").trim()) ||
    Boolean((row.notes || "").trim())
  );
}

function clearTimesheetRowEntries(row) {
  days.forEach((day) => {
    row[day] = 0;
  });
  row.pto = 0;
  row.sick = 0;
  row.perDiem = 0;
  row.reimbursement = 0;
  row.reimbursementNote = "";
  row.notes = "";
  row.lightDuty = {};
  row.clearedTimesheetEntry = true;
  row.manualTimesheetEntry = true;
}

function applyTrialHours(row, foremanIndex, rowIndex) {
  const pattern = trialHoursForRow(foremanIndex, rowIndex);
  days.forEach((day) => {
    row[day] = pattern[day] || 0;
  });
  row.manualTimesheetEntry = false;
  row.clearedTimesheetEntry = false;
}

function trialTimesheetRow(person, foremanIndex, rowIndex, seedHours = true) {
  const row = {
    employee: person.name,
    roleOverride: "",
    mon: 0,
    tue: 0,
    wed: 0,
    thu: 0,
    fri: 0,
    sat: 0,
    sun: 0,
    pto: 0,
    sick: 0,
    perDiem: 0,
    reimbursement: 0,
    reimbursementNote: "",
    lightDuty: {},
    borrowed: false,
    notes: ""
  };
  if (seedHours) {
    row.perDiem = trialPerDiemForRow(foremanIndex, rowIndex);
    applyTrialHours(row, foremanIndex, rowIndex);
  } else {
    row.manualTimesheetEntry = true;
    row.clearedTimesheetEntry = true;
  }
  return row;
}

function saveState() {
  pendingRemoteState = null;
  persistLocalState();
  setSyncStatus(navigator.onLine ? "pending" : "offline", navigator.onLine ? "Syncing securely..." : "Offline: keep this page open until your edits sync.");
  pushCloud();
}

function timestamp() {
  return new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function dateOnly(value) {
  if (!value) return "";
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function actorName() {
  return state.auth?.name || state.currentForeman || state.selectedRole || "Unknown";
}

function actorRole() {
  return state.auth?.role || state.selectedRole || "";
}

function setLastEdited(target, action) {
  if (!target) return;
  target.lastEditedBy = actorName();
  target.lastEditedRole = actorRole();
  target.lastEditedAt = timestamp();
  target.lastEditedAction = action;
}

function logActivity(action, detail = {}) {
  state.activityLog = state.activityLog || [];
  state.activityLog.unshift({
    id: `a${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: timestamp(),
    actor: actorName(),
    role: actorRole(),
    area: state.selectedArea || detail.area || "",
    week: state.selectedWeek || detail.week || "",
    action,
    ...detail
  });
  state.activityLog = state.activityLog.slice(0, 300);
}

function $(id) {
  return document.getElementById(id);
}

function t(en, es) {
  return `${en}<span class="es">${es}</span>`;
}

function money(value) {
  return `$${new Intl.NumberFormat("en-US").format(Number(value) || 0)}`;
}

function number(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(Number(value) || 0));
}

function preciseNumber(value) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(value) || 0);
}

function fileSize(bytes = 0) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${preciseNumber(bytes / 1024)} KB`;
  return `${preciseNumber(bytes / (1024 * 1024))} MB`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadFile(filename, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function downloadSafetyCsv(type, id, date, headers, rows) {
  const name = [type, date, id].filter(Boolean).join("-").replace(/[^a-z0-9_-]+/gi, "-");
  const csv = [headers, ...rows].map((row) => row.map((value) => {
    const text = String(value ?? "");
    // Keep spreadsheet apps from treating saved text as a formula.
    const safe = typeof value !== "number" && /^(?:\s*[=+\-@]|[\t\r\n])/.test(text) ? "'" + text : text;
    return csvCell(safe.replace(/\r\n?/g, "\n"));
  }).join(",")).join("\r\n");
  downloadFile(`CrewForge-${name}.csv`, "\uFEFF" + csv);
}

function printSafetyExport(title, details, headings, rows) {
  const page = window.open("", "_blank");
  if (!page) return showToast("Allow pop-ups to save this record as PDF.");
  page.opener = null;
  page.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <title>${escapeHtml(title)}</title><style>
      @page{size:letter portrait;margin:.55in}
      body{font:14px/1.4 Arial,sans-serif;color:#142239;margin:0;overflow-wrap:anywhere}
      h1{font-size:23px;border-bottom:2px solid #142239;padding-bottom:8px}
      dl{display:grid;grid-template-columns:9em 1fr;gap:6px 12px}
      dt{font-weight:700}dd{margin:0;white-space:pre-wrap}
      table{width:100%;border-collapse:collapse;margin-top:18px}
      th,td{border:1px solid #8591a1;padding:6px 8px;text-align:left;vertical-align:top;white-space:pre-wrap}
      th{background:#edf0f4}tr{break-inside:avoid}
      @media print{button{display:none}}
    </style></head><body><button type="button" onclick="print()">Save as PDF</button>
    <h1>${escapeHtml(title)}</h1>
    <dl>${details.filter(([, value]) => value != null && value !== "").map(([label, value]) =>
      `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`).join("")}</dl>
    <table><thead><tr>${headings.map((label) => `<th scope="col">${escapeHtml(label)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <script>window.addEventListener("load", () => setTimeout(() => window.print(), 250));<\/script>
    </body></html>`);
  page.document.close();
}

function quantityFromDescription(description = "") {
  const match = String(description).match(/\/\s*(\d+)\s*-/);
  return match ? Number(match[1]) : 0;
}

function productionQuantity(item) {
  return Number(item.quantity) || quantityFromDescription(item.description);
}

function unitWeight(item) {
  const quantity = productionQuantity(item);
  return quantity ? (Number(item.planned) || 0) / quantity : 0;
}

function completedWeight(item) {
  const completedQty = Number(item.completedQty);
  if (Number.isFinite(completedQty) && productionQuantity(item)) return completedQty * unitWeight(item);
  return Number(item.completed) || 0;
}

function itemWeightToday(item, dateKey = localDateInputValue()) {
  return (item.advances || [])
    .filter((entry) => entry.date === dateKey)
    .reduce((sum, entry) => sum + (Number(entry.weight) || 0), 0);
}

function weightDoneToday(items = productionForArea(), dateKey = localDateInputValue()) {
  return items.reduce((sum, item) => sum + itemWeightToday(item, dateKey), 0);
}

function normalizeForemanName(name) {
  if (name === "Rebar Fabrication Day Foreman") return "Daniel Medrano";
  if (name === "Rebar Fabrication Night Foreman") return "Hipolito Pereda";
  if (name === "Solar Piles Day Foreman") return "Daniel Medrano";
  if (name === "Solar Piles Night Foreman") return "Hipolito Pereda";
  if (name === "Cruz Orosco") return "Cruz Orozco";
  return name === "Willie Vargas" ? "Wilfredo Vargas" : name;
}

function isFictitiousEmployeeName(name) {
  return fictitiousEmployeeNames.has(normalizeForemanName(name));
}

function normalizeCrewName(group) {
  return group === "Willie Vargas Crew" ? "Wilfredo Vargas Crew" : group;
}

function sameName(a, b) {
  return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
}

function area() {
  return areas[state.selectedArea];
}

function isShopForeman() {
  return state.selectedRole === "Foreman" && Boolean(state.auth?.area) && areas[state.auth.area]?.mode === "shift";
}

function isFullWorkspaceRole() {
  return ["Admin", "Management"].includes(state.selectedRole);
}

function roleIsElevated() {
  return ["Safety", "Quality", "Admin", "Management", "Payroll"].includes(state.selectedRole);
}

function roleIsOffice() {
  return ["Safety", "Quality", "Admin"].includes(state.selectedRole);
}

function canManagePeopleSetup() {
  return state.selectedRole === "Admin";
}

function canEditPayRates() { return canEnterMoney();
}

function canEditEmployeeProfiles() {
  return ["Admin", "Management", "Quality", "Safety"].includes(state.selectedRole);
}

function canEnterMoney(areaId = state.selectedArea) { return state.selectedRole === "Payroll" || (state.selectedRole === "Management" && areaId !== "rebarInstall") || (state.selectedRole === "Foreman" && state.auth?.area === "rebarInstall" && areaId === "rebarInstall"); }

function canManagePayrollAdjustments() {
  return canEnterMoney();
}

function canManageJobDocuments() {
  return state.selectedArea === "rebarInstall" && ["Admin", "Quality", "Management"].includes(state.selectedRole);
}

function canViewFoundationProgress() {
  return window.FoundationProgress.permissions(state.selectedRole, Boolean(state.auth)).view;
}

function canUpdateFoundationProgress() {
  return window.FoundationProgress.permissions(state.selectedRole, Boolean(state.auth)).update;
}

function canManageFoundationMaps() {
  return window.FoundationProgress.permissions(state.selectedRole, Boolean(state.auth)).manage;
}

function hasWindFarmJobsForArea(areaId = state.selectedArea) {
  return state.jobs.some((job) => job.area === areaId && job.jobType === "Wind Farm" && (job.status || "Active") === "Active");
}

function canManageTraining() {
  return canManageTrainingResources();
}

function canManageTrainingResources() {
  return ["Safety","Admin","Management"].includes(state.selectedRole) || isValorPlatformOwner();
}

function canReviewTrainingResults() {
  return ["Admin", "Safety", "Management"].includes(state.selectedRole);
}

function canAccreditTraining() {
  return state.selectedRole === "Safety" || isValorPlatformOwner();
}

function roleIsProductionVisible() {
  return ["Management", "Admin", "Quality"].includes(state.selectedRole);
}

function canAccessSelectedArea(account) {
  if (!account) return false;
  if (account.role === "Foreman") return Boolean(account.area) && account.area === state.selectedArea;
  if (state.selectedArea === "bundleLab") {
    return ["Admin", "Quality", "Management"].includes(account.role);
  }
  if (!state.selectedArea) return ["Safety", "Quality", "Admin"].includes(account.role);
  if (account.area && account.area !== state.selectedArea && !["Safety", "Quality", "Admin"].includes(account.role)) return false;
  if (areas[state.selectedArea]?.adminOnly && account.role !== "Admin") return false;
  return true;
}

function canManageBundlePlanner() {
  return ["Admin", "Quality", "Management"].includes(state.selectedRole);
}

function canUpdateBundleProductionStatus() {
  return ["Admin", "Quality", "Management"].includes(state.selectedRole) || (state.selectedRole === "Foreman" && !isShopForeman());
}

function canUseQualityControl() {
  return ["Admin", "Quality", "Management"].includes(state.selectedRole) && ["rebarFab", "rebarInstall"].includes(state.selectedArea);
}

function isApproverMode() {
  return state.selectedRole === "Approver";
}

function isForemanMode() {
  return state.selectedRole === "Foreman";
}

function isFieldEntryMode() {
  return isForemanMode() || isApproverMode();
}

function canUseTimesheets() {
  return ["Admin", "Payroll"].includes(state.selectedRole);
}

function canManageSafetyCases() {
  return ["Admin", "Safety", "Management"].includes(state.selectedRole);
}

const shopInspectionAreas = ["rebarFab", "solarPiles", "skids"];

const workspaceNavGroups = [
  ["Safety & Compliance", "Seguridad y cumplimiento", ["installationField", "safetyCases", "workerSafetyInbox", "inspectionLog", "muster", "safety", "audits", "employeeIncidents", "drugTesting", "training", "iraCompliance"], "safety"],
  ["Production", "Producción", ["foundationProgress", "jobs", "documents", "bundlePlanner", "qualityControl", "production", "deliverables", "reimbursements"], "production"],
  ["Labor & Timesheets", "Mano de obra y horas", ["timesheet", "setup", "employeeReports"], "labor"]
];

function renderWorkspaceNavigation(tabs) {
  const tabButton = ([id, label, labelEs]) => `<button class="nav-tab ${state.activeTab === id ? "active" : ""}" data-tab="${id}" type="button" ${state.activeTab === id ? 'aria-current="page"' : ""}>${label}<span class="es">${labelEs}</span></button>`;
  if (state.auth?.role === "Foreman") return tabs.map(tabButton).join("");
  return workspaceNavGroups.map(([en, es, ids, pillar]) => {
    const options = tabs.filter(([id]) => ids.includes(id));
    if (!options.length) return "";
    const buttons = options.map(tabButton).join("");
    if (options.length === 1 && options[0][1] === en) return buttons;
    return `<details class="workspace-nav-group nav-pillar-${pillar || ""}" ${options.some(([id]) => id === state.activeTab) ? "open" : ""}>
      <summary>${en}<span class="es">${es}</span></summary>${buttons}
    </details>`;
  }).join("");
}

function isInstallationForemanWorkspace(account = state.auth) {
  return Boolean(account?.uid && account.role === "Foreman" && account.area === "rebarInstall" &&
    account.companyCode && account.companyCode === state.companyCode);
}

function installationForemanTabs() {
  return [
    ["fieldHome", "Daily work", "Trabajo diario"],
    ...(typeof Muster!=="undefined" && Muster.allowed() ? [Muster.tab] : []),
    ...(InstallationField.allowed(state) ? [
      ["fieldJha", "Daily JHA", "Analisis diario de riesgos"],
      ["fieldSafetyAudit", "Safety Audit", "Auditoria de seguridad"],
      ...(typeof FieldKit !== "undefined" && FieldKit.allowed() ? [["fieldKitPage","Inspections & job files","Inspecciones y documentos de obra"]] : [])
    ] : []),
    ["toolboxTalks", "Stand-down Attendance", "Asistencia a charla de seguridad"],
    ["timesheet", "Timesheets", "Registro de horas"],
    ["foundationProgress", "Foundation Progress", "Avance de cimentaciones"],
    ["fieldMore", "More", "Mas"],
    ["workerSafetyInbox", "Worker Safety Inbox", "Reportes de trabajadores"],
    ["inspectionLog", "Inspection Log", "Registro de inspecciones"],
    ["setup", "People", "Personas"]
  ];
}

function fieldDocumentKind() {
  if (!isInstallationForemanWorkspace()) return "";
  if (state.activeTab === "fieldJha") return "Daily JHA";
  if (state.activeTab === "fieldSafetyAudit") return "General Safety Inspection";
  return "";
}

function defaultForemanTab(account = state.auth) {
  return isInstallationForemanWorkspace(account) ? "fieldHome" : areas[account?.area]?.mode === "shift" ? "timesheet" : "foundationProgress";
}

function availableTabs() {
  const tabs = baseWorkspaceTabs();
  if (tabs.length && state.selectedArea !== "bundleLab" && typeof Muster !== "undefined" && Muster.allowed() && !tabs.some(([id])=>id==="muster")) return [...tabs,Muster.tab];
  return tabs;
}

function baseWorkspaceTabs() {
  if (state.selectedArea === "bundleLab") {
    if (!["Admin", "Quality", "Management"].includes(state.selectedRole)) return [];
    return [
      ["bundlePlanner", "Fab Tracking", "Rastreo fab."]
    ];
  }
  const documentTabs = state.selectedArea === "rebarInstall" ? [["documents", "Documents", "Documentos"]] : [];
  const auditTabs = state.selectedArea === "rebarInstall"
    ? [["audits", "Field Audits", "Auditorias de campo"]]
    : shopInspectionAreas.includes(state.selectedArea)
      ? [["audits", "Shop Inspections", "Inspecciones del taller"]]
      : [];
  if (state.selectedRole === "Quality") {
    return [
      ["qualityControl", "Quality Control", "Control de calidad"],
      ...(hasWindFarmJobsForArea() ? [["foundationProgress", "Foundation Progress", "Avance de cimentaciones"]] : []),
      ...auditTabs,
      ...documentTabs,
      ["setup", "Employees / Departments", "Empleados / Departamentos"]
    ];
  }
  if (state.selectedRole === "Safety") {
    return [
      ...(typeof InstallationField !== "undefined" && InstallationField.allowed(state) ? [["installationField", "Installation Safety Review", "Revisión de seguridad de instalación"]] : []),
      ["safetyCases", "Incident Management", "Gestion de incidentes"],
      ["workerSafetyInbox", "Worker Safety Inbox", "Reportes de trabajadores"],
      ["inspectionLog", "Inspection Log", "Registro de inspecciones"],
      ["toolboxTalks", "Toolbox Talks", "Charlas de seguridad"],
      ["training", "Training & Competency", "Capacitacion"],
      ...(state.selectedArea === "rebarInstall" ? [["iraCompliance", "IRA Compliance", "Cumplimiento IRA"]] : []),
      ...auditTabs,
      ["safety", "Safety Forms", "Documentos de seguridad"],
      ["employeeIncidents", "Employee Incidents", "Incidentes de empleados"],
      ["drugTesting", "Drug Testing", "Pruebas antidopaje"]
    ];
  }
  if (state.selectedRole === "Payroll") return [["timesheet", "Timesheets", "Registro de horas"], ["setup", "Employees / Departments", "Empleados / Departamentos"]];
  if (state.selectedRole === "Foreman") {
    if (!state.auth?.area || state.selectedArea !== state.auth.area) return [];
    if (state.auth.uid && isInstallationForemanWorkspace()) return installationForemanTabs();
    if (!isShopForeman()) return [...(typeof InstallationField !== "undefined" && InstallationField.allowed(state) ? [["installationField", "Daily JHA & Safety Audit", "Análisis diario y auditoría"]] : []), ["foundationProgress", "Foundation Progress", "Avance de cimentaciones"], ["workerSafetyInbox", "Worker Safety Inbox", "Reportes de trabajadores"], ["toolboxTalks", "Toolbox Talks", "Charlas de seguridad"], ["inspectionLog", "Inspection Log", "Registro de inspecciones"], ["timesheet", "Timesheets", "Registro de horas"], ["setup", "People", "Personas"]];
    return [
      ["workerSafetyInbox", "Worker Safety Inbox", "Reportes de trabajadores"],
      ["toolboxTalks", "Toolbox Talks", "Charlas de seguridad"],
      ["inspectionLog", "Inspection Log", "Registro de inspecciones"],
      ["timesheet", "Timesheets", "Registro de horas"],
      ["setup", "People", "Personas"]
    ];
  }
  return [
    ...(typeof isValorPlatformOwner === "function" && isValorPlatformOwner() && typeof InstallationField !== "undefined" && InstallationField.allowed(state) ? [["installationField", "Installation Safety Review", "Revisión de seguridad de instalación"]] : []),
    ["training", "Training & Competency", "Capacitacion"],
    ...((canManageSafetyCases() || isFullWorkspaceRole()) ? [
      ["safetyCases", "Incident Management", "Gestion de incidentes"],
      ["workerSafetyInbox", "Worker Safety Inbox", "Reportes de trabajadores"],
      ["inspectionLog", "Inspection Log", "Registro de inspecciones"]
    ] : []),
    ...((canManageSafetyCases() || isFullWorkspaceRole()) ? [["toolboxTalks", "Toolbox Talks", "Charlas de seguridad"]] : []),
    ...((canUseTimesheets() || isFullWorkspaceRole()) ? [["timesheet", "Timesheets", "Registro de horas"]] : []),
    ...(isFullWorkspaceRole() && state.selectedArea === "rebarInstall" ? [["iraCompliance", "IRA Compliance", "Cumplimiento IRA"]] : []),
    ...(hasWindFarmJobsForArea() ? [["foundationProgress", "Foundation Progress", "Avance de cimentaciones"]] : []),
    ...auditTabs,
    ["safety", "Safety Forms", "Documentos de seguridad"],
    ...(isFullWorkspaceRole() ? [["employeeIncidents", "Employee Incidents", "Incidentes de empleados"]] : []),
    ...(isFullWorkspaceRole() ? [["drugTesting", "Drug Testing", "Pruebas antidopaje"]] : []),
    ...documentTabs,
    ...(canUseQualityControl() ? [["qualityControl", "Quality Control", "Control de calidad"]] : []),
    ["jobs", "Jobs / Sites", "Trabajos / sitios"],
    ["setup", "Employees / Departments", "Empleados / Departamentos"]
  ];
}

function canEditSheet(sheet) {
  if (!sheet || !state.auth || sheet.area !== state.selectedArea) return false;
  if (state.selectedRole === "Foreman" && (sheet.area !== state.auth.area || (state.auth.area === "rebarInstall" && !sameName(sheet.foreman,state.auth.employeeName || state.auth.name)))) return false;
  if (state.selectedRole === "Safety") return false;
  if (state.selectedRole === "Management") return sheet.status !== "Approved";
  if (canUseTimesheets()) return true;
  if (isShopForeman()) return sheet.area === state.auth.area && sheetIsInFieldEntryEditWindow(sheet) && sheet.status !== "Approved";
  if (roleIsElevated()) return true;
  if (!sheetIsInFieldEntryEditWindow(sheet)) return false;
  if (isApproverMode()) return sheet.area === "rebarInstall" && sheet.status !== "Approved";
  return sheet.foreman === state.currentForeman && sheet.status !== "Approved";
}

function latestTimesheetWeek(areaId = state.selectedArea) {
  const weeks = new Set(state.weeks || []);
  Object.values(state.sheets || {}).forEach((sheet) => {
    if (!areaId || sheet.area === areaId) weeks.add(sheet.week);
  });
  return [...weeks].filter(Boolean).sort().at(-1) || state.selectedWeek || defaultState.selectedWeek;
}

function sheetIsInFieldEntryEditWindow(sheet) {
  if (!isFieldEntryMode()) return true;
  const today = localDateInputValue();
  const oldestEditableWeek = addDays(today, -7);
  return dateInputValue(sheet?.week || state.selectedWeek, state.selectedWeek) >= oldestEditableWeek;
}

function sheetReadOnlyReason(sheet) {
  if (state.selectedRole === "Management") return "Approved timesheets are locked for Production Managers.";
  if (isFieldEntryMode() && !sheetIsInFieldEntryEditWindow(sheet)) {
    return "This older week is locked for field entry. Payroll/Admin can edit older records.";
  }
  if (sheet.status === "Approved") return "Approved timesheets are locked unless Payroll/Admin reopens them.";
  return "Read only for this login. Payroll/Admin can edit all records.";
}

function canManageProductionItem(item = {}) {
  if (["Admin", "Payroll"].includes(state.selectedRole)) return true;
  if (state.selectedRole === "Quality") return state.selectedArea === "rebarFab" && item.area === "rebarFab";
  if (isApproverMode()) return state.selectedArea === "rebarInstall" && item.area === "rebarInstall";
  return state.selectedRole === "Foreman" && (item.foreman || state.currentForeman) === state.currentForeman;
}

function selectedJobs() {
  return state.jobs.filter((job) => job.area === state.selectedArea && (job.status || "Active") === "Active");
}

function jobsForProductionFilter() {
  const jobs = selectedJobs();
  if (roleIsElevated() || state.selectedRole !== "Foreman") return jobs;
  const me = state.currentForeman;
  return jobs.filter((job) => job.foreman === me || state.production.some((item) => item.jobId === job.id && (item.foreman || "") === me));
}

function jobById(jobId) {
  return state.jobs.find((job) => job.id === jobId);
}

function isWindFarmJob(jobId) {
  return jobById(jobId)?.jobType === "Wind Farm";
}

function isMortensonProject(job) {
  if (!job) return false;
  return /\bmortenson\b/i.test(String(job.customer || ""));
}

function canOfferMortensonExport(job) {
  return Boolean(job) && (!String(job.customer || "").trim() || isMortensonProject(job));
}

function generateFoundationIds(prefix, from, to) {
  const start = Number(from);
  const end = Number(to);
  if (!prefix || !start || !end || end < start) return [];
  const width = Math.max(String(from).length, String(to).length, 3);
  return Array.from({ length: end - start + 1 }, (_, index) => `${prefix}${String(start + index).padStart(width, "0")}`);
}

function jobTypeOptionsForArea(areaId = state.selectedArea) {
  if (areaId === "rebarInstall") return installationJobTypes;
  if (areaId === "rebarFab") return fabricationJobTypes;
  return [];
}

function defaultJobTypeForArea(areaId = state.selectedArea) {
  return jobTypeOptionsForArea(areaId)[0] || "";
}

function allJobsForArea() {
  return state.jobs.filter((job) => job.area === state.selectedArea);
}

function ensureAreaForeman() {
  const foremen = foremenForArea();
  if (state.auth?.role === "Foreman" && state.auth.area === "rebarInstall") { state.currentForeman = foremen.find(p => sameName(p.name, state.auth.employeeName || state.auth.name))?.name || ""; return; }
  if (!foremen.some((person) => person.name === state.currentForeman)) {
    state.currentForeman = foremen[0]?.name || "";
  }
}

function peopleForArea(areaId = state.selectedArea) {
  return state.people.filter((person) => person.area === areaId);
}

function personForCurrentArea(name) {
  return peopleForArea().find((person) => person.name === name) || null;
}

function selectedEmployeeProfile() {
  const people = peopleForArea();
  if (!people.some((person) => person.name === state.selectedEmployeeProfile)) {
    state.selectedEmployeeProfile = people[0]?.name || "";
  }
  return personForCurrentArea(state.selectedEmployeeProfile) || people[0] || null;
}

function foremenForArea(areaId = state.selectedArea) {
  // Picker membership does not move payroll rows or grant account access.
  return state.people.filter(person => (person.role === "Foreman" || person.role === "General Foreman") &&
    (person.area === areaId || (Array.isArray(person.additionalAreas) && person.additionalAreas.includes(areaId))));
}

function groupOptions() {
  if (area().mode === "shift") return shifts;
  return [...new Set(peopleForArea().map((person) => person.group).filter(Boolean))];
}

function crewNameForForeman(name) {
  return `${name} Crew`;
}

function setupForemanName() {
  const foremen = foremenForArea();
  if (!foremen.some((person) => person.name === state.setupForeman)) {
    state.setupForeman = foremen[0]?.name || "";
  }
  return state.setupForeman;
}

function productionForemanName() {
  const foremen = foremenForArea();
  if (!foremen.some((person) => person.name === state.selectedProductionForeman)) {
    state.selectedProductionForeman = state.currentForeman && foremen.some((person) => person.name === state.currentForeman)
      ? state.currentForeman
      : foremen[0]?.name || "";
  }
  return state.selectedProductionForeman;
}

function sheetKey(week = state.selectedWeek, areaId = state.selectedArea, foreman = state.currentForeman) {
  return `${areaId}:${week}:${normalizeForemanName(foreman || "")}`;
}

function shopTimesheetKey(key, shift, legacy) {
  return legacy?.group === shift ? key : `${key}:${shift}`;
}

function blankRow(person) {
  return {
    employee: person.name,
    roleOverride: "",
    mon: 0,
    tue: 0,
    wed: 0,
    thu: 0,
    fri: 0,
    sat: 0,
    sun: 0,
    pto: 0,
    sick: 0,
    perDiem: 0,
    reimbursement: 0,
    reimbursementNote: "",
    lightDuty: {},
    borrowed: false,
    notes: ""
  };
}

function rowHasEnteredData(row) {
  return (
    days.some((day) => Number(row[day]) || row.lightDuty?.[day]) ||
    Number(row.pto) ||
    Number(row.sick) ||
    Number(row.perDiem) ||
    Number(row.reimbursement) ||
    Boolean((row.reimbursementNote || "").trim()) ||
    Boolean((row.notes || "").trim())
  );
}

function syncSheetCrewRows(sheet, areaId = sheet.area || state.selectedArea) {
  if (!sheet || areas[areaId]?.mode !== "crew") return false;
  let changed = false;
  sheet.foreman = normalizeForemanName(sheet.foreman);
  const crew = crewNameForForeman(sheet.foreman);
  if (sheet.group !== crew) {
    sheet.group = crew;
    changed = true;
  }

  const expectedPeople = state.people.filter((person) => person.area === areaId && (person.group === crew || person.name === sheet.foreman));
  const expectedNames = new Set(expectedPeople.map((person) => person.name));
  const existingNames = new Set((sheet.rows || []).map((row) => row.employee));

  expectedPeople.forEach((person) => {
    if (!existingNames.has(person.name)) {
      sheet.rows.push(blankRow(person));
      changed = true;
    }
  });

  const nextRows = [];
  (sheet.rows || []).forEach((row) => {
    const isDefaultCrew = expectedNames.has(row.employee);
    if (isDefaultCrew || row.borrowed) {
      nextRows.push(row);
      return;
    }
    if (rowHasEnteredData(row)) {
      row.borrowed = true;
      nextRows.push(row);
    }
    changed = true;
  });

  if (nextRows.length !== sheet.rows.length) changed = true;
  sheet.rows = nextRows;
  return changed;
}

function syncSheetsForCrew(areaId, crew) {
  let changed = false;
  Object.values(state.sheets || {}).forEach((sheet) => {
    if (sheet.area !== areaId || sheet.group !== crew || sheet.status !== "Draft") return;
    changed = syncSheetCrewRows(sheet, areaId) || changed;
  });
  return changed;
}

function seedSheet() {
  const foreman = foremenForArea().some((person) => person.name === state.currentForeman) ? state.currentForeman : foremenForArea()[0]?.name || "";
  const group = area().mode === "crew" ? crewNameForForeman(foreman) : groupOptions()[0] || "";
  const workers = peopleForArea().filter((person) => person.group === group || person.name === foreman);
  return {
    area: state.selectedArea,
    week: state.selectedWeek,
    weekStart: weekRangeDates(state.selectedWeek).start,
    jobId: "",
    foreman,
    group,
    status: "Draft",
    rows: workers.map(blankRow)
  };
}

function setSheetForeman(sheet, foreman) {
  sheet.foreman = foreman;
  sheet.group = area().mode === "crew" ? crewNameForForeman(foreman) : sheet.group || groupOptions()[0] || "";
  const workers = peopleForArea().filter((person) => person.group === sheet.group || person.name === foreman);
  sheet.rows = workers.map(blankRow);
  sheet.status = "Draft";
  sheet.submittedAt = "";
  sheet.submittedBy = "";
}

function currentSheet() {
  ensureAreaForeman();
  let key = sheetKey();
  if (area().mode === "shift" && state.activeTab === "timesheet") {
    const legacy = state.sheets[key];
    const shift = groupOptions().includes(state.selectedTimesheetShift)
      ? state.selectedTimesheetShift : legacy?.group || groupOptions()[0];
    key = shopTimesheetKey(key, shift, legacy);
    if (!state.sheets[key]) {
      const sheet = seedSheet();
      sheet.group = shift;
      sheet.rows = peopleForArea().filter((person) => person.group === shift).map(blankRow);
      state.sheets[key] = sheet;
    }
  } else if (!state.sheets[key]) {
    state.sheets[key] = seedSheet();
  }
  const sheet = state.sheets[key];
  const validForemen = foremenForArea().map((person) => person.name);
  if (sheet.status === "Draft" && !sheet.rows.some(rowHasEnteredData) && validForemen.length && !validForemen.includes(sheet.foreman)) {
    setSheetForeman(sheet, validForemen[0]);
  }
  if (!sheet.weekStart) sheet.weekStart = weekRangeDates(sheet.week || state.selectedWeek).start;
  if (sheet.status === "Draft" && syncSheetCrewRows(sheet)) saveState();
  return sheet;
}

function rowHours(row) {
  return days.reduce((sum, day) => sum + (Number(row[day]) || 0), 0);
}

function totalHours(sheet = currentSheet()) {
  return sheet.rows.reduce((sum, row) => sum + rowHours(row) + (Number(row.pto) || 0) + (Number(row.sick) || 0), 0);
}

function totalPerDiem(sheet = currentSheet()) {
  return sheet.rows.reduce((sum, row) => sum + (Number(row.perDiem) || 0), 0);
}

function totalReimbursement(sheet = currentSheet()) {
  return sheet.rows.reduce((sum, row) => sum + (Number(row.reimbursement) || 0), 0);
}

function timesheetDayLabel(day) {
  return dayLabels[days.indexOf(day)] || day;
}

const dailyOverlapAuthorizationLimit = 12;

function timesheetOverlapIssues(targetSheet = currentSheet()) {
  const issues = [];
  const sheets = Object.values(state.sheets || {}).filter((sheet) => sheet.area === targetSheet.area && sheet.week === targetSheet.week);
  targetSheet.rows.forEach((row) => {
    days.forEach((day) => {
      const hours = Number(row[day]) || 0;
      if (!hours) return;
      const matches = [];
      let otherTotal = 0;
      sheets.forEach((sheet) => {
        if (sheet === targetSheet) return;
        sheet.rows?.forEach((otherRow) => {
          const otherHours = Number(otherRow[day]) || 0;
          if (!otherHours || !sameName(otherRow.employee, row.employee)) return;
          otherTotal += otherHours;
          matches.push({
            hours: otherHours,
            foreman: sheet.foreman,
            crew: sheet.group || crewNameForForeman(sheet.foreman),
            job: jobName(sheet.jobId)
          });
        });
      });
      const totalHours = hours + otherTotal;
      if (totalHours > dailyOverlapAuthorizationLimit) {
        issues.push({
          employee: row.employee,
          day,
          hours,
          otherHours: otherTotal,
          totalHours,
          matches
        });
      }
    });
  });
  return issues;
}

function rowOverlapIssues(sheet, row, daysToCheck = days) {
  const issues = [];
  daysToCheck.forEach((day) => {
    const hours = Number(row[day]) || 0;
    if (!hours) return;
    let otherTotal = 0;
    const matches = [];
    Object.values(state.sheets || {}).forEach((otherSheet) => {
      if (otherSheet === sheet || otherSheet.area !== sheet.area || otherSheet.week !== sheet.week) return;
      otherSheet.rows?.forEach((otherRow) => {
        const otherHours = Number(otherRow[day]) || 0;
        if (!otherHours || !sameName(otherRow.employee, row.employee)) return;
        otherTotal += otherHours;
        matches.push({
          hours: otherHours,
          foreman: otherSheet.foreman,
          crew: otherSheet.group || crewNameForForeman(otherSheet.foreman),
          job: jobName(otherSheet.jobId)
        });
      });
    });
    const totalHours = hours + otherTotal;
    if (totalHours > dailyOverlapAuthorizationLimit) {
      issues.push({
        employee: row.employee,
        day,
        hours,
        otherHours: otherTotal,
        totalHours,
        matches
      });
    }
  });
  return issues;
}

function overlapNotice(sheet) {
  const issues = timesheetOverlapIssues(sheet);
  if (!issues.length) return "";
  const items = issues.slice(0, 6).map((issue) => (
    `<li><strong>${escapeHtml(issue.employee)}</strong> has ${number(issue.totalHours)} total hours on ${timesheetDayLabel(issue.day)} across crews. Limit before authorization is ${dailyOverlapAuthorizationLimit} hours.</li>`
  )).join("");
  const extra = issues.length > 6 ? `<li>${issues.length - 6} more overlap(s) need review.</li>` : "";
  return `
    <div class="notice overlap-warning section-gap">
      <strong>Overlap needs authorization</strong>
      <span class="es">Cruce de horas necesita autorizacion</span>
      <ul>${items}${extra}</ul>
    </div>
  `;
}

function personByName(name) {
  return state.people.find((person) => person.name === name);
}

function rowRole(row) {
  return row.roleOverride || personByName(row.employee)?.role || "";
}

function productionForArea() {
  return state.production.filter((item) => {
    if (item.area !== state.selectedArea) return false;
    if (state.selectedProductionJob && item.jobId !== state.selectedProductionJob) return false;
    if (roleIsElevated()) return true;
    if (state.selectedRole === "Quality") return state.selectedArea === "rebarFab";
    if (isApproverMode()) return state.selectedArea === "rebarInstall" && (item.foreman || productionForemanName()) === productionForemanName();
    return (item.foreman || state.currentForeman) === state.currentForeman;
  });
}

function productionTotals(items = productionForArea()) {
  const planned = items.reduce((sum, item) => sum + (item.productionMode === "foundation" ? 1 : Number(item.planned) || 0), 0);
  const completed = items.reduce((sum, item) => sum + (item.productionMode === "foundation" ? 1 : item.productionMode === "custom" ? Number(item.completedQty) || 0 : completedWeight(item)), 0);
  const delayed = items.filter((item) => item.delay !== "No delay").length;
  return { planned, completed, delayed, remaining: Math.max(planned - completed, 0) };
}

function reportHeader(title, subtitle = "") {
  const generatedAt = new Date().toLocaleDateString("en-US");
  const areaLabel = areas[state.selectedArea]?.label || "CrewForge";
  return `
    <div class="print-report-header">
      <img src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge" />
      <div>
        <p class="eyebrow">CrewForge Report</p>
        <h2>${title}</h2>
        <p>${areaLabel} · ${subtitle || state.selectedWeek} · Generated ${generatedAt}</p>
      </div>
    </div>
  `;
}

function showToast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").classList.add("visible");
  toastTimer = setTimeout(() => $("toast").classList.remove("visible"), 2200);
}

let forceAreaPicker = false;

function rememberedAreaKey() {
  return "crewforge:lastArea:" + (state.companyCode || "") + ":" + (state.auth?.uid || state.auth?.email || "");
}

function rememberArea(areaId) {
  try { localStorage.setItem(rememberedAreaKey(), areaId); } catch (error) { /* storage unavailable */ }
}

function rememberedArea() {
  try {
    const id = localStorage.getItem(rememberedAreaKey());
    if (id && visibleAreaEntries().some(([areaId]) => areaId === id)) return id;
  } catch (error) { /* storage unavailable */ }
  return "";
}

function applyRememberedArea(areaId) {
  state.selectedArea = areaId;
  state.showIntro = false;
  if (state.auth?.role === "Foreman") state.activeTab = defaultForemanTab();
  else if (state.auth?.role === "Quality" && ["rebarFab", "rebarInstall"].includes(areaId)) state.activeTab = "qualityControl";
  else state.activeTab = isFieldEntryMode() ? "timesheet" : "dashboard";
}

function setArea(areaId, { keepTab = false } = {}) {
  if (!visibleAreaEntries().some(([id]) => id === areaId)) return showToast("This department is not assigned to this account");
  const previousTab = state.activeTab;
  state.selectedArea = areaId;
  forceAreaPicker = false;
  if (state.auth && areaId) rememberArea(areaId);
  state.showIntro = false;
  state.activeTab = state.auth?.role === "Foreman" ? defaultForemanTab() : state.auth ? (isFieldEntryMode() ? "timesheet" : "dashboard") : "dashboard";
  if (state.auth?.role === "Quality" && ["rebarFab", "rebarInstall"].includes(areaId)) state.activeTab = "qualityControl";
  if (keepTab && availableTabs().some(([id]) => id === previousTab)) state.activeTab = previousTab;
  state.selectedProductionJob = "";
  state.selectedDocumentJob = "";
  if (state.auth) ensureAreaForeman();
  renderWorkspaceNavigationChange();
}

function openDepartmentPicker() {
  forceAreaPicker = true;
  state.selectedArea = "";
  state.showIntro = false;
  renderWorkspaceNavigationChange();
}

function changeTab(tab) {
  if (!availableTabs().some(([id]) => id === tab)) return showToast("This section is not available for this account");
  state.activeTab = tab;
  if (tab === "production" && !selectedJobs().some((job) => job.id === state.selectedProductionJob)) {
    state.selectedProductionJob = "";
  }
  renderWorkspaceNavigationChange();
}

function renderWorkspaceNavigationChange() {
  pendingRemoteState = null;
  cacheWorkspaceForAccess();
  render();
  syncHistory();
}

function routeFromState() {
  if (!state.companyVerified) return "company";
  if (!state.auth) return "login";
  if (isOwnerAccount() && state.activeTab === "ownerAdmin") return "owner";
  if (state.showIntro) return "intro";
  if (!state.selectedArea) return "areas";
  if (state.auth.role === "Foreman") return `work/${state.activeTab}`;
  return `${state.selectedArea}/${state.activeTab || "dashboard"}`;
}

function syncHistory(replace = false) {
  if (publicTrainingId) return;
  if (suppressHistorySync || !window.history?.pushState) return;
  const route = routeFromState();
  if (route === lastHistoryRoute && window.location.hash === `#${route}`) return;
  lastHistoryRoute = route;
  const url = `${window.location.pathname}${window.location.search}#${route}`;
  const method = replace ? "replaceState" : "pushState";
  window.history[method]({ crewforgeRoute: route }, "", url);
}

function applyRoute(route = "") {
  if (isInstallationForemanWorkspace() && $("ifReport")?.dataset.unsent === "true" &&
      route !== routeFromState() && !confirm("Discard unsent changes? / ¿Descartar cambios sin enviar?")) {
    syncHistory();
    return;
  }
  suppressHistorySync = true;
  if (route === "company") {
    state.companyVerified = false;
    state.companyCode = "";
    state.companyName = "";
    state.auth = null;
    state.selectedArea = "";
    state.showIntro = false;
    state.activeTab = "dashboard";
  } else if (route === "login") {
    state.auth = null;
    state.showIntro = false;
    state.activeTab = "dashboard";
  } else if (route === "owner" && isOwnerAccount()) {
    state.showIntro = false;
    state.selectedArea = "";
    state.activeTab = "ownerAdmin";
  } else if (route === "intro" && state.auth) {
    state.showIntro = true;
    state.selectedArea = "";
  } else if (route === "areas" && state.companyVerified && state.auth) {
    state.showIntro = false;
    state.selectedArea = "";
  } else {
    const [segment, tab = "dashboard"] = route.split("/");
    const areaId = segment === "work" && state.auth?.role === "Foreman" ? state.auth.area : segment;
    if (state.auth && visibleAreaEntries().some(([id]) => id === areaId)) {
      state.showIntro = false;
      state.selectedArea = areaId;
      const target = tab === "installationField" && isInstallationForemanWorkspace() ? "fieldHome" : tab;
      if (availableTabs().some(([id]) => id === target)) {
        state.activeTab = target;
        state.selectedPillar = workspaceNavGroups.find(([, , ids]) => ids.includes(tab))?.[3] || "";
      }
      ensureAreaForeman();
    }
  }
  pendingRemoteState = null;
  cacheWorkspaceForAccess();
  render();
  lastHistoryRoute = routeFromState();
  suppressHistorySync = false;
}

async function resolveCompanyCode(code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;
  if (Object.hasOwn(companyDirectory, normalized)) return companyDirectory[normalized];
  if (!cloud || !navigator.onLine) return null;
  try {
    const { data, error } = await cloud.rpc("resolve_company_code", { requested_code: normalized });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (String(row?.code || "").toUpperCase() !== normalized || !row?.workspace_id) return null;
    const company = { code: normalized, name: row.name, workspaceId: row.workspace_id };
    try { rememberCompany(company); } catch (error) { console.warn("Could not cache the company.", error); }
    return company;
  } catch (error) {
    console.warn("Company lookup failed.", error);
    return null;
  }
}

function setOptions(values, selected, labeler = (value) => value, valueGetter = (value) => value) {
  return values.map((value) => `<option value="${valueGetter(value)}" ${valueGetter(value) === selected ? "selected" : ""}>${labeler(value)}</option>`).join("");
}

function incidentDisplayLabel(value) {
  // Older records and draft-sharing RPCs use the original values.
  switch (value) {
    case "Accident": return "Incident";
    case "Accident Report": return "Incident Report";
    case "Accident report edited": return "Incident report edited";
    case "Accident report saved": return "Incident report saved";
    default: return value;
  }
}

function safetyIncidentLabel(record) {
  return record.historicalSource
    ? "Historical Incident"
    : incidentDisplayLabel(record.type);
}

function renderLogin() {
  $("app").innerHTML = `
    <main class="login-screen">
      <form class="login-card" id="loginForm">
        <div class="login-logo-stack">
          <img class="login-icon" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
          <img class="login-wordmark" src="${asset("./assets/crewforge-logo-lockup.png")}" alt="CrewForge" />
        </div>
        <div>
          <p class="eyebrow">CrewForge</p>
          <h1>${t("Sign in", "Iniciar sesion")}</h1>
        </div>
        <label>Email / username<span class="es">Correo / usuario</span><input id="loginEmail" name="username" type="email" autocomplete="username" required value="${escapeHtml(state.loginEmailDraft || "")}" placeholder="name@company.com" /></label>
        <label>Password<span class="es">Contrasena</span><input id="loginPassword" name="password" type="password" autocomplete="current-password" required /></label>
        <button class="primary-action" id="loginButton" type="submit">${t("Sign in securely", "Iniciar sesion segura")}</button>
        <a class="secondary-action" href="./worker-report/">${t("Worker reporting · No account needed", "Reportes de trabajadores · Sin cuenta")}</a>
        <a href="./qr-codes/" style="text-align:center;color:#bce6ff;padding:12px">QR Codes / Códigos QR</a>
      </form>
    </main>
  `;
  $("loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    loginWithPassword();
  });
  $("loginEmail").focus();
}

function authFromSupabaseUser(user) {
  const appMetadata = user?.app_metadata || {};
  const email = String(user?.email || "").toLowerCase();
  const companyCode = String(appMetadata.company_code || (email === ownerEmail ? "VALOR" : "")).toUpperCase();
  const platformOwner = appMetadata.is_owner === true && companyCode === "VALOR";
  const role = platformOwner ? "Admin" : ["Admin", "Safety", "Quality", "Foreman", "Management", "Payroll", "Custom"].includes(appMetadata.role)
    ? appMetadata.role
    : email === ownerEmail ? "Admin" : "Safety";
  const area = role === "Foreman" && areas[appMetadata.area] ? appMetadata.area : "";
  const jobIds = role === "Foreman" && Array.isArray(appMetadata.job_ids)
    ? [...new Set(appMetadata.job_ids.map((jobId) => String(jobId || "").trim()).filter(Boolean))]
    : [];
  return {
    uid: user.id,
    email,
    name: appMetadata.display_name || email,
    employeeName: appMetadata.employee_name || appMetadata.display_name || "",
    role,
    area,
    jobIds,
    companyCode,
    platformOwner,
    isOwner: appMetadata.is_owner === true || email === ownerEmail
  };
}

function isOwnerAccount() {
  return Boolean(state.auth?.isOwner || String(state.auth?.email || "").toLowerCase() === ownerEmail);
}

function isValorPlatformOwner(account = state.auth) {
  return Boolean(account?.uid && account.platformOwner === true && account.companyCode === "VALOR" && state.companyCode === "VALOR");
}

function workspaceRoleLabel() {
  return isValorPlatformOwner() ? "Platform Owner" : state.selectedRole === "Management" ? "Production Manager" : state.selectedRole;
}

async function loginWithPassword() {
  const email = $("loginEmail")?.value.trim().toLowerCase() || "";
  const password = $("loginPassword")?.value || "";
  if (!email || !password) return showToast("Enter your email and password");
  if (!cloud || !navigator.onLine) return showToast("Connect to the internet for the first secure sign-in");
  const button = $("loginButton");
  if (!button || button.disabled) return;
  const previousState = state;
  button.disabled = true;
  button.textContent = "Signing in...";
  const loginError = (message) => {
    button.disabled = false;
    button.innerHTML = t("Sign in securely", "Iniciar sesion segura");
    showToast(message);
  };
  const currentAttempt = () => button.isConnected && state === previousState;
  let result;
  try {
    result = await cloud.auth.signInWithPassword({ email, password });
  } catch {
    return loginError("Couldn't connect to sign in. Check your connection and try again.");
  }
  if (!currentAttempt()) return;
  const { data, error } = result;
  if (error || !data?.user) {
    loginError(error?.name === "AuthRetryableFetchError" || error?.status >= 500
      ? "Couldn't connect to sign in. Check your connection and try again."
      : "Email or password not recognized");
    return;
  }
  const account = authFromSupabaseUser(data.user);
  const company = account.companyCode ? await resolveCompanyCode(account.companyCode) : null;
  if (!currentAttempt()) return;
  if (!company || company.code !== account.companyCode) {
    try { await cloud.auth.signOut({ scope: "local" }); }
    catch (error) { console.warn("Sign-out did not finish.", error); }
    if (currentAttempt()) loginError("Could not open the company assigned to this account. Contact your administrator. / No se pudo abrir la compania asignada. Comuniquese con su administrador.");
    return;
  }
  if (!state.companyVerified || state.companyCode !== company.code) state = stateForCompany(company);
  markExplicitSignOut(false);
  state.auth = account;
  state.loginEmailDraft = email;
  state.selectedRole = account.role;
  state.showIntro = false;
  state.selectedArea = account.role === "Foreman" ? account.area : "";
  state.activeTab = account.role === "Foreman" ? defaultForemanTab(account) : account.role === "Quality" ? "qualityControl" : "training";
  state.selectedPillar = "";
  try {
    persistLocalState();
  } catch (error) {
    console.warn("Could not store the workspace on this device.", error);
  }
  render();
  syncHistory(true);
  initCloud().catch((error) => console.warn("Cloud connection failed.", error));
}

async function endCloudSession() {
  const channel = cloudChannel;
  cloudChannel = null;
  if (!cloud) return;
  if (channel) Promise.resolve().then(() => cloud.removeChannel(channel))
    .catch((error) => console.warn("Could not close workspace updates.", error));
  const { error } = await cloud.auth.signOut({ scope: "local" });
  if (error) throw error;
}

function logoutUser() {
  leaveWorkspace(false);
}

function changeCompany() {
  leaveWorkspace(true);
}

function leaveWorkspace(chooseCompany) {
  forceAreaPicker = false;
  markExplicitSignOut(true);
  cloudSessionGeneration++;
  clearInterval(workspacePolling);
  workspaceReady = false; workspaceDirty = false; workspaceConflict = false;
  clearTimeout(cloudSaveTimer);
  pendingRemoteState = null;
  lastCloudPush = "";
  const company = {code:state.companyCode,name:state.companyName};
  state = cleanCompanyState(company);
  state.auth = null;
  purgeWorkspaceCaches();
  if (chooseCompany) {
    state.companyVerified = false;
    state.companyCode = "";
    state.companyName = "";
  }
  state.selectedArea = "";
  state.selectedPillar = "";
  state.showIntro = false;
  state.activeTab = "dashboard";
  cacheWorkspaceForAccess();
  endCloudSession().catch((error) => console.warn("Cloud sign-out did not finish.", error));
  render();
  syncHistory(true);
}

function renderIntro() {
  $("app").innerHTML = `
    <main class="intro-screen">
      <section class="intro-card">
        <div class="gate-logo-stack intro-logo">
          <img class="gate-icon" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
          <img class="gate-wordmark" src="${asset("./assets/crewforge-logo-lockup.png")}" alt="CrewForge" />
        </div>
        <div>
          <p class="eyebrow">CrewForge</p>
          <h1>${t("Safety training, audits, documents, and quality records in one place.", "Capacitacion, auditorias, documentos y calidad en un solo lugar.")}</h1>
          <p class="sub">Start with the safety category you need, then tag records by department, job, and site.</p>
        </div>
        <div class="intro-points">
          <article><strong>1</strong><span>Pick safety record<span class="es">Escoja registro</span></span></article>
          <article><strong>2</strong><span>Attach evidence<span class="es">Agregue evidencia</span></span></article>
          <article><strong>3</strong><span>Export records<span class="es">Exporte registros</span></span></article>
        </div>
        <div class="intro-actions">
          <button class="primary-action" id="continueIntro" type="button">${t("Continue", "Continuar")}</button>
          <button class="text-button" id="introLogout" type="button">Log out<span class="es">Salir</span></button>
        </div>
      </section>
    </main>
  `;
  $("continueIntro").addEventListener("click", () => {
    state.showIntro = false;
    saveState();
    render();
    syncHistory();
  });
  $("introLogout").addEventListener("click", logoutUser);
}

function renderGate() {
  $("app").innerHTML = `
    <main class="area-gate">
      <section class="gate-header">
        <div class="gate-brand">
          <div class="gate-logo-stack">
            <img class="gate-icon" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
            <img class="gate-wordmark" src="${asset("./assets/crewforge-logo-lockup.png")}" alt="CrewForge" />
          </div>
          <div class="gate-copy">
            <p class="eyebrow">${appName}</p>
            <p class="sub">${appTagline}</p>
          </div>
        </div>
        <h1>${t("Choose department filter", "Escoja departamento")}</h1>
        <p class="sub">Safety and audits are available in every department. This choice tags the records you create.</p>
        <div class="gate-header-actions">
          ${isOwnerAccount() ? `<button class="text-button" id="gateOwnerConsole" type="button">Owner console<span class="es">Consola del propietario</span></button>` : ""}
          <button class="text-button gate-logout" id="gateLogout" type="button">Change company<span class="es">Cambiar compania</span></button>
        </div>
      </section>
      <section class="area-grid">
        ${visibleAreaEntries()
          .map(
            ([id, info]) => `
            <button class="area-card" type="button" data-area="${id}">
              <img class="area-card-thumb" src="${areaArtwork[id] || asset("./assets/crewforge-thumbnail.png")}" alt="" />
              <span>
                <strong>${info.label}</strong>
                <span class="es">${info.es}</span>
              </span>
              <span class="sub">Safety training, audits, forms, documents, and records</span>
            </button>
          `
          )
          .join("")}
      </section>
    </main>
  `;
  document.querySelectorAll("[data-area]").forEach((button) => button.addEventListener("click", () => setArea(button.dataset.area)));
  $("gateOwnerConsole")?.addEventListener("click", openOwnerConsole);
  $("gateLogout").addEventListener("click", changeCompany);
}

function openOwnerConsole() {
  if (!isOwnerAccount()) return;
  state.selectedArea = "";
  state.showIntro = false;
  state.activeTab = "ownerAdmin";
  renderWorkspaceNavigationChange();
}

function openOwnerCompanyWorkspace() {
  if (!isOwnerAccount()) return;
  state.selectedArea = "";
  state.showIntro = false;
  state.activeTab = "training";
  renderWorkspaceNavigationChange();
}

const workspacePillarMeta = {
  safety: ["Incident reports, inspections, audits, training, drug testing", "Reportes, inspecciones, auditorias, capacitacion, antidopaje"],
  production: ["Jobs, foundation progress, quality, documents", "Trabajos, avance de cimentaciones, calidad, documentos"],
  labor: ["Timesheets, employees, departments", "Registro de horas, empleados, departamentos"]
};

function roleReachableTabIds() {
  const saved = state.selectedArea;
  const ids = new Set();
  const scan = () => availableTabs().forEach(([id]) => ids.add(id));
  const list = visibleAreaEntries();
  if (!list.length) scan();
  else for (const [areaId] of list) { state.selectedArea = areaId; scan(); }
  state.selectedArea = saved;
  return ids;
}

function selectPillar(pillar) {
  const target = workspaceNavGroups.find((entry) => entry[3] === pillar);
  if (!target || !target[2].some((id) => roleReachableTabIds().has(id))) return;
  state.selectedPillar = pillar;
  state.showIntro = false;
  const group = workspaceNavGroups.find((entry) => entry[3] === pillar);
  if (group && state.selectedArea) {
    const first = availableTabs().filter(([id]) => group[2].includes(id))[0];
    if (first) state.activeTab = first[0];
  }
  renderWorkspaceNavigationChange();
}

function renderPillarIcon(pillar) {
  const paths = {
    safety: '<path d="M48 7Q30 19 13 20v25q0 27 35 44 35-17 35-44V20Q66 19 48 7Z"/><path class="pillar-highlight" d="m31 47 12 12 23-25"/>',
    production: '<path d="M14 24h68v10H14zM14 75h68v10H14z"/><path class="pillar-highlight" d="M32 34q10 0 10 10v21q0 10-10 10M64 34q-10 0-10 10v21q0 10 10 10"/><path stroke-width="3" d="M14 7v10m68-10v10M14 12h68"/>',
    labor: '<path d="M33 16H19a6 6 0 0 0-6 6v55a6 6 0 0 0 6 6h23M62 16h9a6 6 0 0 1 6 6v13M32 23V12h9a7 7 0 0 1 14 0h7v11zM27 38h29M27 51h13M27 64h8"/><g class="pillar-highlight"><circle cx="68" cy="66" r="22"/><path d="M68 54v13l9 6"/></g>'
  };
  return `<svg aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${paths[pillar]}</svg>`;
}

function renderPillarHub() {
  const reachable = roleReachableTabIds();
  const cards = workspaceNavGroups.filter(([en, es, ids]) => ids.some((id) => reachable.has(id)));
  if (cards.length === 1) { selectPillar(cards[0][3]); return; }
  document.body.classList.add("pillar-hub-bg");
  $("app").innerHTML = `
    <main class="area-gate">
      <section class="gate-header">
        <div class="gate-brand">
          <div class="gate-logo-stack">
            <img class="gate-icon" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
            <img class="gate-wordmark" src="${asset("./assets/crewforge-logo-lockup.png")}" alt="CrewForge" />
          </div>
          <div class="gate-copy">
            <p class="eyebrow">${appName}</p>
            <p class="sub">${appTagline}</p>
          </div>
        </div>
        <h1>${t("Choose a section", "Escoja una sección")}</h1>
        <p class="sub">${t("Pick where you want to work. You'll only see the tools for that section.", "Elija donde desea trabajar. Solo verá las herramientas de esa sección.")}</p>
        <div class="gate-header-actions">
          ${isOwnerAccount() ? `<button class="text-button" id="hubOwnerConsole" type="button">Owner console<span class="es">Consola del propietario</span></button>` : ""}
          <button class="text-button gate-logout" id="hubLogout" type="button">Log out<span class="es">Salir</span></button>
        </div>
      </section>
      <section class="area-grid pillar-grid">
        ${cards.map(([en, es, ids, pillar]) => `
          <button class="pillar-card nav-pillar-${pillar}" type="button" data-pillar="${pillar}" aria-label="${en} / ${es}">
            ${renderPillarIcon(pillar)}
            <span class="pillar-title">${en}<span lang="es">${es}</span></span>
            <span aria-hidden="true" class="pillar-arrow">→</span>
          </button>
        `).join("")}
      </section>
    </main>
  `;
  document.querySelectorAll("[data-pillar]").forEach((button) => button.addEventListener("click", () => selectPillar(button.dataset.pillar)));
  $("hubLogout")?.addEventListener("click", logoutUser);
  $("hubOwnerConsole")?.addEventListener("click", openOwnerConsole);
}

function renderSidebarDepartment() {
  if (state.auth?.role === "Foreman") return "";
  const departments = visibleAreaEntries();
  if (departments.length < 2) {
    return `<div class="area-badge"><span>${t("Department", "Departamento")}</span><strong>${escapeHtml(area().label)}</strong></div>`;
  }
  return `
    <label class="area-badge sidebar-department">
      <span>${t("Department", "Departamento")}</span>
      <select id="sidebarDepartment">
        ${departments.map(([id, info]) => `<option value="${escapeHtml(id)}" ${id === state.selectedArea ? "selected" : ""}>${escapeHtml(info.label)}</option>`).join("")}
      </select>
    </label>`;
}

function renderWorkspaceWeekControls() {
  if (state.selectedPillar !== "production" || state.selectedRole === "Foreman") return "";
  return `
    <label class="select-label">Week starting<span class="es">Semana empieza</span><input id="weekStartSelect" type="date" value="${selectedWeekStart()}" /></label>
    <div class="login-pill date-pill">Week ending<span class="es">Semana termina</span><strong>${state.selectedWeek}</strong></div>
    ${dateShiftControls("selectedWeek", "Back one week", "Forward one week")}
  `;
}

function renderForemanWorkspace() {
  state.selectedRole = "Foreman";
  state.selectedPillar = "";
  state.showIntro = false;
  forceAreaPicker = false;
  const assigned = visibleAreaEntries()[0]?.[0];
  if (!assigned || assigned !== state.auth.area) {
    state.selectedArea = "";
    $("app").innerHTML = `<main class="login-screen"><section class="login-card">
      <p>${t("Ask your administrator to check your assignment.", "Pide al administrador que revise tu asignación.")}</p>
      <button id="logout">${t("Log out", "Salir")}</button></section></main>`;
    $("logout").onclick = logoutUser;
    return;
  }
  state.selectedArea = assigned;
  if (!availableTabs().some(([id]) => id === state.activeTab)) {
    state.activeTab = defaultForemanTab();
  }
  renderShell();
}

function renderInstallationForemanHome() {
  const tabs = installationForemanTabs();
  const active = tabs.find(([id]) => id === state.activeTab) || tabs[0];
  const [page, title, spanish] = active;
  state.activeTab = page;
  const button = ([id, en, es], className = "secondary-action") =>
    `<button class="${className}" type="button" data-field-route="${id}" ${page === id ? 'aria-current="page"' : ""}>${t(en, es)}</button>`;
  const nav = tabs.filter(([id]) => ["fieldHome", "timesheet", "foundationProgress", "fieldMore"].includes(id));
  const cards = (ids) => `<div class="field-quick-grid">${ids.map(id => tabs.find(tab => tab[0] === id))
    .filter(Boolean).map(tab => button(tab, "field-quick-action")).join("")}</div>`;
  const kind = fieldDocumentKind();
  $("app").innerHTML = `<main class="installation-foreman">
    ${renderSyncBanner()}
    <header class="field-quick-header">
      <div class="field-quick-brand"><img src="${asset("./assets/crewforge-app-icon.png")}" alt=""><div>
        <strong>CrewForge</strong><span>${escapeHtml(state.auth.name || state.auth.employeeName || "Foreman")}</span></div></div>
      <button class="secondary-action" id="logout" type="button">${t("Log out", "Salir")}</button>
    </header>
    <nav class="field-quick-nav" aria-label="Installation workspace / Espacio de instalacion">${nav.map(tab => button(tab)).join("")}</nav>
    <div class="field-quick-heading">
      ${page !== "fieldHome" ? `<button class="text-button" type="button" data-field-route="fieldHome">${t("Back to daily work", "Volver al trabajo diario")}</button>` : ""}
      <h1 id="fieldQuickTitle" tabindex="-1">${t(title, spanish)}</h1>
    </div>
    ${page === "fieldHome" ? cards(["fieldJha", "toolboxTalks", "fieldSafetyAudit", "fieldKitPage", "muster"]) :
      page === "fieldMore" ? cards(["workerSafetyInbox", "inspectionLog", "setup"]) :
      kind ? InstallationField.shell(kind) : renderActiveTab()}
  </main>`;
  document.querySelectorAll("[data-field-route]").forEach(control => control.addEventListener("click", () => {
    const route = control.dataset.fieldRoute;
    if (route === page) return;
    if ($("ifReport")?.dataset.unsent === "true" && !confirm("Discard unsent changes? / ¿Descartar cambios sin enviar?")) return;
    changeTab(route);
    window.scrollTo(0, 0);
    $("fieldQuickTitle")?.focus({ preventScroll: true });
  }));
  $("logout").addEventListener("click", logoutUser);
  bindTabEvents();
}

function renderShell() {
  ensureAreaForeman();
  if (state.auth) {
    state.selectedRole = state.auth.role;
  }
  if (!visibleAreaEntries().some(([id]) => id === state.selectedArea)) { state.selectedArea = ""; return renderGate(); }
  if (isInstallationForemanWorkspace()) return renderInstallationForemanHome();
  let tabs = availableTabs();
  if (state.auth?.role === "Foreman") state.selectedPillar = "";
  if (state.selectedPillar) {
    const group = workspaceNavGroups.find((entry) => entry[3] === state.selectedPillar);
    if (group) {
      const focused = tabs.filter(([id]) => group[2].includes(id));
      if (focused.length) tabs = focused;
    }
  }
  if (!tabs.length) {
    state.selectedPillar = "";
    state.selectedArea = "";
    return renderGate();
  }
  if (state.selectedPillar && !workspaceNavGroups.some(([, , ids, pillar]) => pillar === state.selectedPillar && tabs.some(([id]) => ids.includes(id)))) state.selectedPillar = workspaceNavGroups.find(([, , ids]) => tabs.some(([id]) => ids.includes(id)))?.[3] || "";
  if (!tabs.some(([id]) => id === state.activeTab)) state.activeTab = tabs[0][0];
  const activeTab = tabs.find(([id]) => id === state.activeTab) || ["", "Dashboard", "Panel"];

  $("app").innerHTML = `
    <div class="shell ${isFieldEntryMode() ? "foreman-shell" : "office-shell"}">
      <button class="navigation-scrim" id="navigationScrim" type="button" aria-label="Close navigation menu"></button>
      <aside class="sidebar" id="appNavigation" aria-label="Main navigation">
        <div class="sidebar-heading">
          <div class="brand">
            <img class="brand-logo" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge logo" />
            <div><strong>${appName}</strong><span>${appTagline}</span><small>${isFieldEntryMode() ? "Field view" : "Office view"}</small></div>
          </div>
          <button class="navigation-close-button" id="navigationCloseButton" type="button" aria-label="Close navigation menu" title="Close menu">&times;</button>
        </div>
        ${renderSidebarDepartment()}
        ${state.selectedPillar ? `<button class="text-button nav-back-sections" id="backToPillars" type="button">&larr; ${t("Sections", "Secciones")}</button><div class="active-pillar nav-pillar-${state.selectedPillar}"><strong>${(workspaceNavGroups.find((entry) => entry[3] === state.selectedPillar) || ["", ""])[0]}</strong></div>` : ""}
        <nav class="nav-tabs">
          ${renderWorkspaceNavigation(tabs)}
        </nav>
        <div class="sidebar-footer">
          <div class="signed-in">
            <span>Signed in</span>
            <strong>${state.auth?.name || state.selectedRole}</strong>
            <small>${workspaceRoleLabel()}</small>
          </div>
          ${isOwnerAccount() ? `<button class="text-button" id="ownerConsoleLink" type="button">Exit to owner console<span class="es">Salir a consola del propietario</span></button>` : ""}
          ${isValorPlatformOwner() ? `<button class="text-button" id="chooseSection" type="button">${t("Choose a section", "Escoger una sección")}</button>` : ""}
          ${visibleAreaEntries().length > 1 ? `<button class="text-button" id="changeArea" type="button">${t("Switch department", "Cambiar departamento")}</button>` : ""}
          <button class="text-button" id="logout" type="button">Log out<span class="es">Salir</span></button>
          
        </div>
      </aside>
      <main class="workspace">
        ${renderSyncBanner()}
        <header class="topbar">
          <div class="topbar-heading">
            <button class="navigation-menu-button" id="navigationMenuButton" type="button" aria-label="Open navigation menu" aria-controls="appNavigation" aria-expanded="false" title="Menu">
              <span></span><span></span><span></span>
            </button>
            <div class="topbar-title">
              <div class="topbar-brandlockup">
                <img src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
                <strong>${appName}</strong>
              </div>
            ${state.selectedRole === "Foreman" ? "" : `<p class="eyebrow">Safety recordkeeping · ${area().label}</p>`}
              <h1>${activeTab[1]}</h1>
              <p class="mobile-section-translation">${activeTab[2]}</p>
              ${state.selectedRole !== "Foreman" && isFieldEntryMode() ? `<p class="sub">${state.currentForeman} · ${selectedWeekStart()} to ${state.selectedWeek}</p>` : ""}
            </div>
          </div>
          <div class="top-actions">
            <div class="login-pill">Viewing as<span class="es">Viendo como</span><strong>${state.auth?.name || state.selectedRole}</strong><small>${workspaceRoleLabel()}</small></div>
            ${state.selectedRole === "Foreman" ? "" : `<div class="login-pill">Department<span class="es">Departamento</span><strong>${area().label}</strong><small>Record filter</small></div>`}
            ${renderWorkspaceWeekControls()}
          </div>
        </header>
        ${renderActiveTab()}
      </main>
    </div>
  `;

  const shell = document.querySelector(".shell");
  const menuButton = $("navigationMenuButton");
  const closeNavigation = () => {
    shell?.classList.remove("navigation-open");
    document.body.classList.remove("navigation-drawer-open");
    menuButton?.setAttribute("aria-expanded", "false");
  };
  const openNavigation = () => {
    shell?.classList.add("navigation-open");
    document.body.classList.add("navigation-drawer-open");
    menuButton?.setAttribute("aria-expanded", "true");
    $("navigationCloseButton")?.focus();
  };
  menuButton?.addEventListener("click", openNavigation);
  $("navigationCloseButton")?.addEventListener("click", () => {
    closeNavigation();
    menuButton?.focus();
  });
  $("navigationScrim")?.addEventListener("click", closeNavigation);
  shell?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !shell.classList.contains("navigation-open")) return;
    closeNavigation();
    menuButton?.focus();
  });
  document.querySelectorAll("[data-tab]").forEach((button) => button.addEventListener("click", () => {
    closeNavigation();
    changeTab(button.dataset.tab);
  }));
  $("changeArea")?.addEventListener("click", openDepartmentPicker);
  $("sidebarDepartment")?.addEventListener("change", (event) => {
    const menuWasOpen = shell?.classList.contains("navigation-open");
    setArea(event.target.value, { keepTab: true });
    if (menuWasOpen) $("navigationMenuButton")?.focus();
    else $("sidebarDepartment")?.focus();
  });
  const openSectionPicker = () => {
    closeNavigation();
    state.selectedPillar = "";
    state.activeTab = "dashboard";
    renderWorkspaceNavigationChange();
  };
  $("backToPillars")?.addEventListener("click", openSectionPicker);
  $("chooseSection")?.addEventListener("click", openSectionPicker);
  $("ownerConsoleLink")?.addEventListener("click", openOwnerConsole);
  $("logout").addEventListener("click", logoutUser);
  $("weekStartSelect")?.addEventListener("change", (event) => setSelectedWeekStart(event.target.value));
  bindTabEvents();
}

async function ownerAdminRequest(action, payload = {}, message = "") {
  if (!isOwnerAccount()) throw new Error("Owner access required");
  if (!cloud || !navigator.onLine) throw new Error("Connect to the internet to manage companies and accounts");
  const body = {action,...payload};
  if (["create_user","update_role","role_save","role_delete","role_assign","role_remove"].includes(action)) {
    body.ownerPassword = await CustomAccess.password(message || [payload.user?.email,payload.user?.role,payload.companyCode,payload.role].filter(Boolean).join(" · "));
    if (!body.ownerPassword) throw Error("Cancelled / Cancelado");
  }
  const { data, error } = await cloud.functions.invoke("owner-admin", { body });
  if (error) {
    const response = error.context;
    if (typeof response?.status !== "number") throw error;
    if (response.status === 401) {
      throw new Error("Owner sign-in could not be verified. Sign out, sign in again through Owner sign in, and retry.");
    }
    const detail = typeof response.json === "function" ? await response.json().catch(() => null) : null;
    const reason = response.status < 500 && typeof detail?.error === "string" ? detail.error : "";
    throw new Error(reason || `Owner Console request failed (HTTP ${response.status}).`);
  }
  if (!data?.ok) throw new Error(data?.error || "The owner request could not be completed");
  return data;
}

async function loadOwnerAdmin(force = false) {
  if (!isOwnerAccount() || ownerAdminLoading || ((ownerAdminLoaded || ownerAdminAttempted) && !force)) return;
  ownerAdminAttempted = true;
  ownerAdminError = "";
  ownerAdminLoading = true;
  if (state.activeTab === "ownerAdmin") render();
  try {
    const data = await ownerAdminRequest("list");
    ownerAdminData = { companies: data.companies || [], users: data.users || [] };
    ownerAdminData.companies.forEach((company) => rememberCompany({
      code: company.code,
      name: company.name,
      workspaceId: company.workspace_id
    }));
    ownerAdminLoaded = true;
  } catch (error) {
    console.warn("Owner console load failed.", error);
    ownerAdminError = error.message || "Owner console could not load";
    showToast(error.message || "Owner console could not load");
  } finally {
    ownerAdminLoading = false;
    if (state.activeTab === "ownerAdmin") render();
  }
}

async function createOwnerCompany() {
  const name = $("ownerCompanyName")?.value.trim() || "";
  const code = $("ownerCompanyCode")?.value.trim().toUpperCase() || "";
  if (!name || !code) return showToast("Enter the company name and code");
  const button = $("createOwnerCompanyButton");
  button.disabled = true;
  try {
    const data = await ownerAdminRequest("create_company", { company: { name, code } });
    rememberCompany({ code: data.company.code, name: data.company.name, workspaceId: data.company.workspace_id });
    showToast(`${data.company.name} created`);
    await loadOwnerAdmin(true);
  } catch (error) {
    button.disabled = false;
    showToast(error.message || "Company could not be created");
  }
}

async function createOwnerAccount() {
  const companyCode = $("ownerAccountCompany")?.value || "";
  const displayName = $("ownerAccountName")?.value.trim() || "";
  const email = $("ownerAccountEmail")?.value.trim().toLowerCase() || "";
  const role = $("ownerAccountRole")?.value || "Safety";
  const area = role === "Foreman" ? ($("ownerAccountArea")?.value || "") : "";
  const jobIds = role === "Foreman"
    ? [...document.querySelectorAll('[name="ownerAccountJob"]:checked')].map((input) => input.value)
    : [];
  const password = $("ownerAccountPassword")?.value || "";
  if (!companyCode || !displayName || !email || !password) return showToast("Complete every account field");
  if (password.length < 10) return showToast("Initial password must be at least 10 characters");
  if (role === "Foreman" && (!area || (areas[area]?.mode === "crew" && !jobIds.length))) return showToast("Choose a department; field foremen also need at least one job");
  if (role === "Foreman" && jobIds.some((jobId) => jobById(jobId)?.area !== area)) return showToast("Every assigned job must belong to the selected department");
  const button = $("createOwnerAccountButton");
  button.disabled = true;
  try {
    await ownerAdminRequest("create_user", { user: { companyCode, displayName, email, role, password, area, jobIds } });
    showToast(`${displayName} account created`);
    await loadOwnerAdmin(true);
  } catch (error) {
    button.disabled = false;
    showToast(error.message || "Account could not be created");
  }
}

function toggleOwnerForemanScope(role) {
  const scope = $("ownerForemanScope");
  if (scope) scope.hidden = role !== "Foreman";
  const jobs = $("ownerForemanJobs");
  if (jobs) {
    const field = areas[$("ownerAccountArea")?.value]?.mode === "crew";
    jobs.hidden = !field;
    if (!field) jobs.querySelectorAll("input").forEach((input) => { input.checked = false; });
  }
}

const clearanceRoles = ["Admin", "Safety", "Quality", "Management", "Payroll", "Foreman"];
function clearanceEditor(user) {
  if (user.protected || user.id === state.auth.uid || user.email?.toLowerCase() === ownerEmail)
    return t("Protected owner", "Propietario protegido");
  return `<label>${t("Clearance", "Nivel de acceso")}
    <select data-clearance>${user.role === "Custom" ? '<option selected disabled value="Custom">Custom / Personalizado</option>' : ""}${setOptions(clearanceRoles, user.role, role => ({
      Admin:"Admin / Administrador", Safety:"Safety / Seguridad", Quality:"Quality / Calidad",
      Management:"Production Manager / Gerente de producción", Payroll:"Payroll / Nómina", Foreman:"Foreman / Capataz"
    })[role])}</select></label>
    <div data-scope></div>
    <button class="secondary-action table-action" type="button" data-owner-edit-access="${escapeHtml(user.id)}">
    ${t("Edit access", "Editar acceso")}</button>`;
}

async function editOwnerAccountAccess(button) {
  if (!isOwnerAccount()) return;
  const account = ownerAdminData.users.find(user => user.id === button.dataset.ownerEditAccess);
  const cell = button.closest("td"), picker = cell.querySelector("[data-clearance]");
  const role = picker.value, scope = cell.querySelector("[data-scope]");
  if (!account || account.protected || !clearanceRoles.includes(role)) return;
  if (role === account.role && role !== "Foreman") return showToast("Select a different role / Elija otro nivel");
  const payload = {userId:account.id, companyCode:account.company_code, previousRole:account.role, role};
  const name = account.display_name || account.email;
  button.disabled = picker.disabled = true;
  try {
    let detail = "";
    if (role === "Foreman") {
      const area = scope.querySelector("select");
      if (!area) {
        const data = await ownerAdminRequest("role_scope", payload);
        if (!data.areas.length) {
          scope.innerHTML = t("First add one matching Foreman in the employee directory.", "Primero registre a un capataz con el mismo nombre en el directorio.");
          return;
        }
        scope.innerHTML = `<label>${t("Department","Departamento")}<select><option value="">—</option>
          ${data.areas.map(a => `<option value="${escapeHtml(a.id)}" ${a.id === account.area ? "selected" : ""}>${escapeHtml(a.label || areas[a.id]?.label || a.id)}</option>`).join("")}</select></label>
          <fieldset><legend>${t("Assigned jobs","Obras asignadas")}</legend>
          ${data.jobs.map(j => `<label class="checkbox-tile"><input type="checkbox" value="${escapeHtml(j.id)}" ${account.area === "rebarInstall" && account.job_ids?.includes(j.id) ? "checked" : ""}>${escapeHtml(j.name || j.id)}</label>`).join("") || t("No active jobs","Sin obras activas")}</fieldset>`;
        const select = scope.querySelector("select");
        select.onchange = () => scope.querySelector("fieldset").hidden = select.value !== "rebarInstall";
        select.onchange();
        button.innerHTML = t("Save access", "Guardar acceso");
        return;
      }
      payload.area = area.value;
      const jobs = area.value === "rebarInstall" ? [...scope.querySelectorAll("input:checked")] : [];
      payload.jobIds = jobs.map(j => j.value);
      if (!area.value || (area.value === "rebarInstall" && !jobs.length))
        return showToast("Select department and applicable jobs / Elija departamento y obras correspondientes");
      detail = [area.selectedOptions[0].text, ...jobs.map(j => j.parentElement.textContent)].join(" · ");
    } else if (account.role === "Foreman") {
      detail = "Remove foreman scope / Quitar asignaciones de capataz";
    }
    if (!confirm(`Change access? / ¿Cambiar acceso?
${name} · ${account.email} · ${account.company_code}
${account.role} → ${role}
${detail}`)) return;
    await ownerAdminRequest("update_role", payload, [account.company_code,account.email,account.role+" → "+role,detail].join(" · "));
    await loadOwnerAdmin(true);
    showToast("Access updated. Sign in again to refresh. / Acceso actualizado. Vuelva a iniciar sesión.");
  } finally {
    button.disabled = picker.disabled = false;
  }
}

function ownerAccountGroups(companies, users) {
  const names = new Map(companies.map(company => [company.code, company.name]));
  const groups = new Map();
  for (const user of users) {
    const code = user.company_code || "";
    if (!groups.has(code)) groups.set(code, []);
    groups.get(code).push(user);
  }
  if (!groups.size) return `<p class="empty-state">${t("No accounts loaded.", "No hay cuentas cargadas.")}</p>`;
  return [...groups].map(([code, members]) => {
    const name = names.get(code) || code || "Unassigned / Sin asignar";
    return `<details class="owner-account-group" data-company="${escapeHtml(name)}">
      <summary><strong>${escapeHtml(name)}${code && code !== name ? ` · ${escapeHtml(code)}` : ""}</strong>
        <span class="tag"><span data-count>${members.length}</span> · Accounts / Cuentas</span>
      </summary>
      <div class="table-wrap"><table aria-label="${escapeHtml(name)}"><thead><tr><th>Name<span class="es">Nombre</span></th><th>Email<span class="es">Correo</span></th><th>Company<span class="es">Compania</span></th><th>Role<span class="es">Puesto</span></th><th>Status<span class="es">Estado</span></th><th>${t("Edit access", "Editar acceso")}</th></tr></thead><tbody>
        ${members.map((user) => `<tr><td><strong>${escapeHtml(user.display_name || user.email)}</strong>${user.area ? `<small>${escapeHtml(areas[user.area]?.label || user.area)} · ${(user.job_ids || []).map((jobId) => escapeHtml(user.company_code === state.companyCode ? jobName(jobId) || jobId : jobId)).join(", ")}</small>` : ""}</td><td>${escapeHtml(user.email)}</td><td>${escapeHtml(user.company_code || "Unassigned")}</td><td>${escapeHtml(user.role || "Safety")}</td><td><span class="tag">${user.banned_until ? "Disabled / Desactivada" : "Active / Activa"}</span></td><td>${clearanceEditor(user)}</td></tr>`).join("")}
        </tbody></table></div>
    </details>`;
  }).join("");
}

function renderOwnerAdmin() {
  if (!isOwnerAccount()) return renderDashboard();
  if (!ownerAdminLoaded && !ownerAdminLoading && !ownerAdminAttempted) setTimeout(() => loadOwnerAdmin(), 0);
  const companies = ownerAdminData.companies.slice().sort((a, b) => a.name.localeCompare(b.name));
  const users = ownerAdminData.users.slice().sort((a, b) => (a.company_code || "").localeCompare(b.company_code || "") || (a.display_name || a.email).localeCompare(b.display_name || b.email));
  const accountAreas = Object.entries(areas).filter(([id, details]) => id !== "bundleLab" && !details.archived);
  const accountJobs = state.jobs.filter((job) => job.area === "rebarInstall" && (job.status || "Active") === "Active").sort((a, b) => a.name.localeCompare(b.name));
  return `
    <section class="panel owner-admin-panel">
      <div class="split">
        <div>
          <h2>${t("Owner administration", "Administracion del propietario")}</h2>
          <p class="sub">Create company workspaces and secure accounts inside each company. Only the CrewForge owner can use these controls.</p>
          <p class="sub es">Cree espacios de compania y cuentas seguras dentro de cada compania. Solo el propietario de CrewForge puede usar estos controles.</p>
        </div>
        <button class="secondary-action" type="button" onclick="loadOwnerAdmin(true)" ${ownerAdminLoading ? "disabled" : ""}>${t("Refresh", "Actualizar")}</button>
      </div>
      ${ownerAdminLoading ? `<div class="notice section-gap">Loading companies and accounts...<span class="es">Cargando companias y cuentas...</span></div>` : ""}
      ${ownerAdminError ? `<div class="notice warning section-gap">${escapeHtml(ownerAdminError)}<span class="es">No se pudo cargar la administracion. Use Actualizar para intentar de nuevo.</span></div>` : ""}
      <div class="owner-admin-grid section-gap">
        <article class="owner-admin-section">
          <h3>${t("Create company", "Crear compania")}</h3>
          <p class="sub">The company code is entered before sign-in and cannot contain spaces.</p>
          <label>Company name<span class="es">Nombre de compania</span><input id="ownerCompanyName" autocomplete="organization" placeholder="Example: Acme Steel" /></label>
          <label>Company code<span class="es">Codigo de compania</span><input id="ownerCompanyCode" maxlength="20" placeholder="Example: ACME" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z0-9-]/g, '')" /></label>
          <button class="primary-action" id="createOwnerCompanyButton" type="button" onclick="createOwnerCompany()">${t("Create company", "Crear compania")}</button>
        </article>
        <article class="owner-admin-section">
          <h3>${t("Create company account", "Crear cuenta de compania")}</h3>
          <p class="sub">Give the person their email and initial password privately.</p>
          <label>Company<span class="es">Compania</span><select id="ownerAccountCompany">${companies.map((company) => `<option value="${escapeHtml(company.code)}">${escapeHtml(company.name)} (${escapeHtml(company.code)})</option>`).join("")}</select></label>
          <label>Person's name (exact employee name for foremen)<span class="es">Nombre de la persona</span><input id="ownerAccountName" autocomplete="name" /></label>
          <label>Email<span class="es">Correo</span><input id="ownerAccountEmail" type="email" autocomplete="off" /></label>
          <label>Role<span class="es">Puesto</span><select id="ownerAccountRole" onchange="toggleOwnerForemanScope(this.value)"><option>Admin</option><option value="Management">Production Manager</option><option>Payroll</option><option selected>Safety</option><option>Quality</option><option>Foreman</option><option value="Custom">Custom · no access until assigned / Personalizado · sin acceso hasta asignar</option></select></label>
          <div id="ownerForemanScope" hidden>
            <label>Foreman department<span class="es">Departamento del capataz</span><select id="ownerAccountArea" onchange="toggleOwnerForemanScope('Foreman')"><option value="">Select department / Seleccione</option>${accountAreas.map(([id, details]) => `<option value="${escapeHtml(id)}">${escapeHtml(details.label)} / ${escapeHtml(details.es)}</option>`).join("")}</select></label>
            <fieldset id="ownerForemanJobs" hidden><legend>Foreman job access<span class="es">Trabajos permitidos</span></legend><div class="profile-check-grid">${accountJobs.map((job) => `<label class="checkbox-tile"><input type="checkbox" name="ownerAccountJob" value="${escapeHtml(job.id)}" /><span>${escapeHtml(job.name)}<small>${escapeHtml(areas[job.area]?.label || "")}</small></span></label>`).join("") || `<span class="sub">No active Wind Farm jobs are available.</span>`}</div></fieldset>
            <p class="sub">Shop foremen use their assigned department. Field foremen also need assigned wind farm jobs.</p>
          </div>
          <div>
            <label for="ownerAccountPassword">Initial password<span class="es">Contrasena inicial</span></label>
            <div class="owner-password-field">
              <input id="ownerAccountPassword" type="password" autocomplete="new-password" minlength="10" />
              <button class="secondary-action owner-password-toggle" id="ownerPasswordVisibility" type="button" aria-controls="ownerAccountPassword" aria-label="Show password / Mostrar contrasena" title="Show password / Mostrar contrasena" onclick="toggleOwnerPasswordVisibility()">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/><path id="ownerPasswordSlash" d="m3 3 18 18" style="display:none"/>
                </svg>
              </button>
            </div>
          </div>
          <button class="primary-action" id="createOwnerAccountButton" type="button" onclick="createOwnerAccount()" ${companies.length ? "" : "disabled"}>${t("Create account", "Crear cuenta")}</button>
        </article>
      </div>
    </section>
    <section class="panel">
      <div class="split"><div><h2>${t("Companies", "Companias")}</h2><p class="sub">${companies.length} active company workspace(s).</p></div></div>
      <div class="table-wrap section-gap"><table><thead><tr><th>Company<span class="es">Compania</span></th><th>Code<span class="es">Codigo</span></th><th>Workspace<span class="es">Espacio</span></th><th>Accounts<span class="es">Cuentas</span></th></tr></thead><tbody>
        ${companies.map((company) => `<tr><td><strong>${escapeHtml(company.name)}</strong></td><td><span class="tag">${escapeHtml(company.code)}</span></td><td>${escapeHtml(company.workspace_id)}</td><td>${users.filter((user) => user.company_code === company.code).length}</td></tr>`).join("") || `<tr><td colspan="4"><div class="empty-state">No companies loaded.<span class="es">No hay companias cargadas.</span></div></td></tr>`}
      </tbody></table></div>
    </section>
    <section class="panel">
      <div><h2>${t("Company accounts", "Cuentas por empresa")}</h2><p class="sub">${t("Clearance applies to sign-in accounts. Create an account above for employees without one.", "El acceso se asigna a cuentas. Cree una cuenta arriba para empleados que no tengan una.")}</p>
      <label>${t("Find by name, email or company", "Buscar por nombre, correo o empresa")}<input type="search" id="ownerSearch"></label></div>
      <div class="owner-account-groups section-gap">
        ${ownerAccountGroups(companies, users)}
        <p role="status" class="empty-state" hidden id="ownerNoMatches">No matching accounts. / No se encontraron cuentas.</p>
      </div>
    </section>
  `;
}

function toggleOwnerPasswordVisibility() {
  const input = $("ownerAccountPassword");
  const button = $("ownerPasswordVisibility");
  if (!input || !button) return;
  const reveal = input.type === "password";
  const label = reveal ? "Hide password / Ocultar contrasena" : "Show password / Mostrar contrasena";
  input.type = reveal ? "text" : "password";
  button.setAttribute("aria-label", label);
  button.title = label;
  $("ownerPasswordSlash").style.display = reveal ? "" : "none";
}

function renderOwnerConsole() {
  if (!isOwnerAccount()) return renderLogin();
  $("app").innerHTML = `
    <main class="owner-console-screen">
      <div class="owner-console-shell">
        <header class="owner-console-header">
          <div class="owner-console-identity">
            <div class="gate-logo-stack owner-console-logo">
              <img class="gate-icon" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
              <img class="gate-wordmark" src="${asset("./assets/crewforge-logo-lockup.png")}" alt="CrewForge" />
            </div>
            <div>
              <p class="eyebrow">Platform administration <span class="es">Administracion de la plataforma</span></p>
              <h1>Owner Console</h1>
              <p class="sub">Create companies and manage their accounts outside every company workspace.</p>
              <p class="sub es">Cree companias y administre sus cuentas fuera de cada espacio de compania.</p>
            </div>
          </div>
          <div class="owner-console-actions">
            <button class="secondary-action" id="ownerOpenWorkspace" type="button">Open ${escapeHtml(state.companyName || "Valor Steel")} workspace<span class="es">Abrir espacio de ${escapeHtml(state.companyName || "Valor Steel")}</span></button>
            <button class="text-button" id="ownerConsoleLogout" type="button">Sign out<span class="es">Salir</span></button>
          </div>
        </header>
        <div class="owner-console-content"><details class="panel" id="roleManager"></details>${renderOwnerAdmin()}</div>
      </div>
    </main>
  `;
  CustomAccess.owner();
  $("ownerOpenWorkspace")?.addEventListener("click", openOwnerCompanyWorkspace);
  $("ownerConsoleLogout")?.addEventListener("click", changeCompany);
  document.querySelectorAll("[data-owner-edit-access]").forEach((button) => {
    const cell = button.closest("td");
    cell.querySelector("[data-clearance]").onchange = () => {
      cell.querySelector("[data-scope]").replaceChildren();
      button.innerHTML = t("Edit access", "Editar acceso");
    };
    button.addEventListener("click", () => editOwnerAccountAccess(button).catch(error => showToast(error.message)));
  });
  $("ownerSearch")?.addEventListener("input", event => {
    const query = event.target.value.trim().toLowerCase();
    const groups = event.target.closest("section").querySelectorAll(".owner-account-group");
    let total = 0;
    for (const group of groups) {
      const companyMatch = group.dataset.company.toLowerCase().includes(query);
      const rows = group.querySelectorAll("tbody tr");
      let count = 0;
      for (const row of rows) {
        row.hidden = !companyMatch && ![...row.cells].slice(0,3).some(cell => cell.textContent.toLowerCase().includes(query));
        if (!row.hidden) count++;
      }
      total += count;
      group.hidden = !count;
      group.querySelector("[data-count]").textContent = query ? count + " / " + rows.length : rows.length;
      if (query) {
        group.dataset.wasOpen ??= String(group.open);
        group.open = count > 0;
      } else if (group.dataset.wasOpen !== undefined) {
        group.open = group.dataset.wasOpen === "true";
        delete group.dataset.wasOpen;
      }
    }
    $("ownerNoMatches").hidden = !groups.length || total > 0;
  });
}

function renderActiveTab() {
  if (state.activeTab === "fieldKitPage" && typeof FieldKit !== "undefined") return FieldKit.shell();
  if (state.activeTab === "installationField" && InstallationField.allowed(state)) return InstallationField.shell() +
    (typeof FieldKit !== "undefined" && FieldKit.allowed() ? '<h2>Inspections & job files / Inspecciones y documentos de obra</h2>'+FieldKit.shell() : "");
  if (!availableTabs().some(([id]) => id === state.activeTab)) return `<div class="notice">Access not available for this account. / Acceso no disponible.</div>`;
  if (state.activeTab === "bundlePlanner") return renderBundlePlanner();
  if (state.activeTab === "timesheet") return renderTimesheet();
  if (state.activeTab === "production") return renderProduction();
  if (state.activeTab === "foundationProgress") return renderFoundationProgress();
  if (state.activeTab === "jobs") return renderJobs();
  if (state.activeTab === "qualityControl") return renderQualityControl();
  if (state.activeTab === "reimbursements") return renderReimbursements();
  if (state.activeTab === "training") return renderTraining();
  if (state.activeTab === "iraCompliance") return renderIraCompliance();
  if (state.activeTab === "safety") return renderSafetyForms();
  if (state.activeTab === "safetyCases") return renderSafetyCases();
  if (state.activeTab === "workerSafetyInbox") return renderWorkerSafetyInbox();
  if (state.activeTab === "muster" && typeof Muster !== "undefined") return Muster.render();
  if (state.activeTab === "toolboxTalks" && typeof renderToolboxTalks === "function") return renderToolboxTalks();
  if (state.activeTab === "inspectionLog" && (canManageSafetyCases() || isFullWorkspaceRole() || state.selectedRole === "Foreman")) return renderInspectionLog();
  if (state.activeTab === "employeeIncidents") return renderEmployeeIncidents();
  if (state.activeTab === "drugTesting") return renderDrugTesting();
  if (state.activeTab === "audits") return renderFieldAudits();
  if (state.activeTab === "documents") return renderDocuments();
  if (state.activeTab === "employeeReports") return renderEmployeeReports();
  if (state.activeTab === "deliverables") return renderDeliverables();
  if (state.activeTab === "setup") return renderSetup();
  return renderDashboard();
}

function drugTestingDepartmentNames(target = state, includeArchived = false) {
  const custom = (target.customDepartments || []).filter((department) => includeArchived || !department.archived).map((department) => department.label);
  return [...new Set([...coreDrugTestingDepartments, ...custom])];
}

function drugDepartmentForArea(areaId) {
  if (areaId === "rebarFab") return "Rebar Fabrication";
  if (areaId === "rebarInstall") return "Rebar Installation";
  if (areaId === "solarPiles") return "Solar Piles";
  if (areaId === "skids") return "Skids";
  if (areas[areaId]?.custom) return areas[areaId].label;
  return "";
}

function peopleAreaForDrugDepartment(department, target = state) {
  if (["Rebar", "Rebar Fabrication"].includes(department)) return "rebarFab";
  if (department === "Rebar Installation") return "rebarInstall";
  if (department === "Solar Piles") return "solarPiles";
  if (department === "Skids") return "skids";
  const custom = (target.customDepartments || []).find((entry) => !entry.archived && entry.label === department);
  if (custom) return custom.id;
  return "";
}

function canonicalDrugTestingDepartment(employee, target = state) {
  const department = String(employee?.department || "").trim();
  if (department && department !== "Rebar" && drugTestingDepartmentNames(target, true).includes(department)) return department;
  const person = (target.people || []).find((entry) => entry.drugTestingId === employee?.id || sameName(entry.name, employee?.name));
  return drugDepartmentForArea(person?.area) || "Rebar Fabrication";
}

function drugShiftForPerson(person) {
  if (String(person?.group || "").toLowerCase().includes("night")) return "Night";
  if (String(person?.group || "").toLowerCase().includes("day")) return "Day";
  return drugTestingShifts.includes(person?.drugTestingShift) ? person.drugTestingShift : "Day";
}

function peopleGroupForDrugShift(shift) {
  return shift === "Night" ? "Night Shift" : "Day Shift";
}

function syncDrugEmployeeToPeople(employee, target = state) {
  if (!employee?.name) return null;
  const targetArea = peopleAreaForDrugDepartment(employee.department, target);
  if (!targetArea) return null;
  let person = (target.people || []).find((entry) => entry.drugTestingId === employee.id || sameName(entry.name, employee.name));
  if (!person) {
    person = {
      name: employee.name,
      role: "Unassigned",
      area: targetArea,
      group: peopleGroupForDrugShift(employee.shift),
      dol: false,
      hourlyRate: 0,
      certs: [],
      machines: [],
      manualBadges: []
    };
    target.people.push(person);
  } else if (areas[person.area]?.mode === "shift") {
    person.area = targetArea;
    person.group = peopleGroupForDrugShift(employee.shift);
  }
  person.drugTestingId = employee.id;
  person.drugTestingEligible = employee.active !== false;
  person.drugTestingExcluded = false;
  person.drugTestingDepartment = employee.department;
  person.drugTestingShift = employee.shift;
  return person;
}

function syncPersonToDrugTesting(person, target = state) {
  if (!person?.name) return null;
  if (person.drugTestingExcluded || (!person.group && !person.drugTestingId && person.role==="Production Manager")) return null;
  const department = drugDepartmentForArea(person.area) || person.drugTestingDepartment || "";
  if (!department) return null;
  const shift = drugShiftForPerson(person);
  let employee = (target.drugTestingRoster || []).find((entry) => entry.id === person.drugTestingId || sameName(entry.name, person.name));
  if (!employee) {
    employee = {
      id: `drug-employee-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: person.name,
      department,
      shift,
      active: person.drugTestingEligible !== false,
      addedAt: new Date().toLocaleString("en-US"),
      addedBy: target.auth?.name || "People / Departments sync"
    };
    target.drugTestingRoster.push(employee);
  } else {
    employee.name = person.name;
    employee.department = department;
    employee.shift = shift;
    if (person.drugTestingEligible !== undefined) employee.active = person.drugTestingEligible !== false;
  }
  person.drugTestingId = employee.id;
  person.drugTestingEligible = employee.active !== false;
  person.drugTestingDepartment = employee.department;
  person.drugTestingShift = employee.shift;
  return employee;
}

function removePersonFromDrugTesting(person, target = state) {
  if (!person?.name) return;
  target.drugTestingRoster = (target.drugTestingRoster || []).filter((employee) => employee.id !== person.drugTestingId && !sameName(employee.name, person.name));
}

function unlinkDrugEmployeeFromPerson(employee, target = state) {
  const person = (target.people || []).find((entry) => entry.drugTestingId === employee?.id || sameName(entry.name, employee?.name));
  if (!person) return;
  person.drugTestingEligible = false;
  person.drugTestingExcluded = true;
  person.drugTestingId = "";
}

function drugTestingDepartmentOptions(selected, includeAll = false) {
  const departments = drugTestingDepartmentNames();
  const options = includeAll ? ["All departments", ...departments] : departments;
  return options.map((department) => `<option value="${escapeHtml(department)}" ${department === selected ? "selected" : ""}>${escapeHtml(department)}</option>`).join("");
}

function drugTestingShiftOptions(selected, includeAll = false) {
  const options = includeAll ? ["All shifts", ...drugTestingShifts] : drugTestingShifts;
  return options.map((shift) => `<option value="${escapeHtml(shift)}" ${shift === selected ? "selected" : ""}>${shift === "Day" ? "Day / Dia" : shift === "Night" ? "Night / Noche" : "All shifts / Todos los turnos"}</option>`).join("");
}

function renderDrugTesting() {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return renderDashboard();
  const selectedDepartment = state.selectedDrugTestingDepartment || "Rebar Fabrication";
  const roster = (state.drugTestingRoster || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const departmentRoster = roster.filter((employee) => employee.department === selectedDepartment);
  const activeCount = departmentRoster.filter((employee) => employee.active).length;
  const latestDraw = state.drugTestingDraws?.[0];
  return `
    <section class="panel drug-testing-panel">
      <div class="split">
        <div>
          <h2>${t("Drug Testing Selection", "Seleccion para pruebas antidopaje")}</h2>
          <p class="sub">Maintain the eligible employee roster and create a documented random selection without duplicate names.</p>
          <p class="sub es">Mantenga la lista de empleados elegibles y cree una seleccion aleatoria documentada sin nombres duplicados.</p>
        </div>
        <span class="tag">${roster.filter((employee) => employee.active).length} active / activos</span>
      </div>

      ${state.companyCode === "VALOR" ? `<div class="notice section-gap drug-testing-policy">
        <strong>${t("Valor Steel Employee Handbook: Substance Abuse &amp; Zero-Impairment Policy", "Manual del empleado de Valor Steel: Politica de abuso de sustancias y cero tolerancia al deterioro de facultades")}</strong>
        <p>The handbook prohibits working under the influence of alcohol, illegal drugs, marijuana, or misused prescription medication. The handbook section covers reasonable suspicion; it does not establish a random-testing program.</p>
        <p lang="es">El manual proh&iacute;be trabajar bajo los efectos del alcohol, drogas ilegales, marihuana o medicamentos recetados usados indebidamente. Esta secci&oacute;n del manual trata la sospecha razonable; no establece un programa de pruebas aleatorias.</p>
      </div>` : ""}

      <div class="drug-testing-grid section-gap">
        <div class="drug-testing-section">
          <h3>${t("Employee roster", "Lista de empleados")}</h3>
          <div class="notice">This roster is linked to Employees / Departments. Adding or updating an employee here also updates the matching department and shift there.<span class="es">Esta lista esta conectada con Empleados / Departamentos. Agregar o actualizar un empleado aqui tambien actualiza su departamento y turno alla.</span></div>
          <div class="form-grid drug-roster-controls">
            <label>Department<span class="es">Departamento</span><select id="drugRosterDepartment" onchange="selectDrugTestingDepartment(this.value)">${drugTestingDepartmentOptions(selectedDepartment)}</select></label>
            <label>Find employee<span class="es">Buscar empleado</span><input id="drugRosterSearch" type="search" placeholder="Name / Nombre" oninput="filterDrugTestingRoster(this.value)" /></label>
            <div class="drug-roster-summary"><span>${escapeHtml(selectedDepartment)}</span><strong>${activeCount}</strong><small>eligible / elegibles</small></div>
          </div>
          <div class="drug-add-controls">
            <label>Add employee names<span class="es">Agregar nombres de empleados</span><textarea id="drugEmployeeNames" rows="5" placeholder="Enter one name per line / Escriba un nombre por linea"></textarea></label>
            <label>Shift for these employees<span class="es">Turno de estos empleados</span><select id="drugEmployeeShift">${drugTestingShiftOptions("Day")}</select></label>
          </div>
          <div class="action-row section-gap-small">
            <button class="primary-action" type="button" onclick="addDrugTestingEmployees()">${t("Add employees", "Agregar empleados")}</button>
          </div>
          <div class="table-wrap section-gap drug-roster-table">
            <table>
              <thead><tr><th>Name<span class="es">Nombre</span></th><th>Department<span class="es">Departamento</span></th><th>Shift<span class="es">Turno</span></th><th>Eligible<span class="es">Elegible</span></th><th>Action<span class="es">Accion</span></th></tr></thead>
              <tbody>
                ${departmentRoster.length ? departmentRoster.map((employee) => `
                  <tr data-drug-roster-row data-search-name="${escapeHtml(employee.name.toLowerCase())}">
                    <td><strong>${escapeHtml(employee.name)}</strong></td>
                    <td><select class="table-select" onchange="moveDrugTestingEmployee('${escapeHtml(employee.id)}', this.value)">${drugTestingDepartmentOptions(employee.department)}</select></td>
                    <td><select class="table-select shift-select" onchange="changeDrugTestingEmployeeShift('${escapeHtml(employee.id)}', this.value)">${drugTestingShiftOptions(employee.shift)}</select></td>
                    <td><label class="compact-toggle"><input type="checkbox" ${employee.active ? "checked" : ""} onchange="toggleDrugTestingEmployee('${escapeHtml(employee.id)}', this.checked)" /><span>${employee.active ? "Yes / Si" : "No"}</span></label></td>
                    <td><button class="danger-action table-action" type="button" onclick="deleteDrugTestingEmployee('${escapeHtml(employee.id)}')">${t("Remove", "Quitar")}</button></td>
                  </tr>
                `).join("") : `<tr><td colspan="5"><div class="empty-state">No employees in this department yet.<span class="es">Todavia no hay empleados en este departamento.</span></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="drug-testing-section random-draw-section">
          <h3>${t("Random selection", "Seleccion aleatoria")}</h3>
          <div class="form-grid drug-draw-controls">
            <label>Department pool<span class="es">Grupo de departamento</span><select id="drugDrawDepartment">${drugTestingDepartmentOptions(selectedDepartment, true)}</select></label>
            <label>Shift pool<span class="es">Grupo de turno</span><select id="drugDrawShift">${drugTestingShiftOptions("All shifts", true)}</select></label>
            <label>Number to select<span class="es">Cantidad a seleccionar</span><input id="drugDrawCount" type="number" min="1" step="1" value="1" /></label>
            <label>Selection date<span class="es">Fecha de seleccion</span><input id="drugDrawDate" type="date" value="${localDateInputValue()}" /></label>
            <label>Notes (optional)<span class="es">Notas (opcional)</span><input id="drugDrawNotes" placeholder="Random test / Prueba aleatoria" /></label>
          </div>
          <div class="notice">Only eligible employees in the chosen department and shift are included. Each employee can be selected only once per draw.<span class="es">Solo se incluyen empleados elegibles del departamento y turno seleccionados. Cada empleado puede salir solamente una vez por seleccion.</span></div>
          <button class="secondary-action draw-button section-gap" type="button" onclick="runDrugTestingDraw()">${t("Choose random employees", "Elegir empleados al azar")}</button>
          ${latestDraw ? renderDrugTestingDraw(latestDraw, true) : `<div class="empty-state section-gap">No selections have been run yet.<span class="es">Todavia no se ha realizado ninguna seleccion.</span></div>`}
        </div>
      </div>
    </section>
    <section class="panel">
      <div class="split">
        <div><h2>${t("Selection history", "Historial de selecciones")}</h2><p class="sub">Saved records show exactly who was selected, when, and by whom.</p></div>
        <button class="danger-action" type="button" onclick="clearDrugTestingHistory()" ${(state.drugTestingDraws || []).length ? "" : "disabled"}>${t("Clear all history", "Borrar todo el historial")}</button>
      </div>
      <div class="table-wrap section-gap">
        <table>
          <thead><tr><th>Date<span class="es">Fecha</span></th><th>Department<span class="es">Departamento</span></th><th>Shift<span class="es">Turno</span></th><th>Selected employees<span class="es">Empleados seleccionados</span></th><th>Run by<span class="es">Realizado por</span></th><th>Record<span class="es">Registro</span></th></tr></thead>
          <tbody>
            ${(state.drugTestingDraws || []).length ? state.drugTestingDraws.map((draw) => `
              <tr>
                <td><strong>${escapeHtml(draw.date || "")}</strong><small class="table-subtext">${escapeHtml(draw.drawnAt || "")}</small></td>
                <td>${escapeHtml(draw.department)}</td>
                <td>${escapeHtml(draw.shift || "All shifts")}</td>
                <td>${draw.employees.map((employee) => `<span class="selection-name">${escapeHtml(employee.name)}<small>${escapeHtml(employee.department)} · ${escapeHtml(employee.shift || "Day")}</small></span>`).join("")}</td>
                <td>${escapeHtml(draw.drawnBy || "")}</td>
                <td><div class="history-actions"><button class="table-button" type="button" onclick="printDrugTestingDraw('${escapeHtml(draw.id)}')">${t("Print", "Imprimir")}</button><button class="danger-action table-action" type="button" onclick="deleteDrugTestingDraw('${escapeHtml(draw.id)}')">${t("Delete", "Borrar")}</button></div></td>
              </tr>
            `).join("") : `<tr><td colspan="6"><div class="empty-state">No selection history yet.<span class="es">Todavia no hay historial de selecciones.</span></div></td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderDrugTestingDraw(draw, latest = false) {
  return `
    <div class="drug-draw-result section-gap ${latest ? "latest" : ""}">
      <div class="split">
        <div><span class="eyebrow">${t("Most recent selection", "Seleccion mas reciente")}</span><h3>${escapeHtml(draw.department)} · ${escapeHtml(draw.shift || "All shifts")} · ${escapeHtml(draw.date || "")}</h3></div>
        <button class="table-button" type="button" onclick="printDrugTestingDraw('${escapeHtml(draw.id)}')">${t("Print record", "Imprimir registro")}</button>
      </div>
      <ol>${draw.employees.map((employee) => `<li><strong>${escapeHtml(employee.name)}</strong><span>${escapeHtml(employee.department)} · ${escapeHtml(employee.shift || "Day")}</span></li>`).join("")}</ol>
      ${draw.notes ? `<p class="sub"><strong>Notes / Notas:</strong> ${escapeHtml(draw.notes)}</p>` : ""}
      <small>Selected by / Seleccionado por: ${escapeHtml(draw.drawnBy || "")} · ${escapeHtml(draw.drawnAt || "")}</small>
    </div>
  `;
}

function selectDrugTestingDepartment(department) {
  if (!drugTestingDepartmentNames().includes(department)) return;
  state.selectedDrugTestingDepartment = department;
  saveState();
  render();
}

function addDrugTestingEmployees() {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return;
  const department = $("drugRosterDepartment")?.value || state.selectedDrugTestingDepartment || "Rebar Fabrication";
  const shift = $("drugEmployeeShift")?.value || "Day";
  const names = ($("drugEmployeeNames")?.value || "").split(/\n|;/).map((name) => name.trim()).filter(Boolean);
  if (!names.length) {
    showToast("Enter at least one employee name / Escriba por lo menos un nombre");
    return;
  }
  let added = 0;
  let updated = 0;
  names.forEach((name) => {
    const existing = state.drugTestingRoster.find((employee) => sameName(employee.name, name));
    if (existing) {
      existing.department = department;
      existing.shift = shift;
      existing.active = true;
      syncDrugEmployeeToPeople(existing);
      updated += 1;
      return;
    }
    const employee = {
      id: `drug-employee-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      department,
      shift,
      active: true,
      addedAt: timestamp(),
      addedBy: actorName()
    };
    state.drugTestingRoster.push(employee);
    syncDrugEmployeeToPeople(employee);
    added += 1;
  });
  logActivity("Drug testing roster updated", { department, shift, added, updated });
  saveState();
  render();
  showToast(`${added} employee(s) added${updated ? `; ${updated} updated` : ""}`);
}

function moveDrugTestingEmployee(employeeId, department) {
  if (!["Safety", "Admin"].includes(state.selectedRole) || !drugTestingDepartmentNames().includes(department)) return;
  const employee = state.drugTestingRoster.find((entry) => entry.id === employeeId);
  if (!employee) return;
  const previous = employee.department;
  employee.department = department;
  syncDrugEmployeeToPeople(employee);
  logActivity("Drug testing department changed", { employee: employee.name, from: previous, to: department });
  saveState();
  render();
}

function changeDrugTestingEmployeeShift(employeeId, shift) {
  if (!["Safety", "Admin"].includes(state.selectedRole) || !drugTestingShifts.includes(shift)) return;
  const employee = state.drugTestingRoster.find((entry) => entry.id === employeeId);
  if (!employee) return;
  const previous = employee.shift;
  employee.shift = shift;
  syncDrugEmployeeToPeople(employee);
  logActivity("Drug testing shift changed", { employee: employee.name, department: employee.department, from: previous, to: shift });
  saveState();
  render();
}

function toggleDrugTestingEmployee(employeeId, active) {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return;
  const employee = state.drugTestingRoster.find((entry) => entry.id === employeeId);
  if (!employee) return;
  employee.active = Boolean(active);
  syncDrugEmployeeToPeople(employee);
  logActivity("Drug testing eligibility changed", { employee: employee.name, department: employee.department, eligible: employee.active ? "Yes" : "No" });
  saveState();
  render();
}

function deleteDrugTestingEmployee(employeeId) {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return;
  const employee = state.drugTestingRoster.find((entry) => entry.id === employeeId);
  if (!employee || !confirm(`Remove ${employee.name} from the drug testing roster? / Quitar a ${employee.name} de la lista?`)) return;
  unlinkDrugEmployeeFromPerson(employee);
  state.drugTestingRoster = state.drugTestingRoster.filter((entry) => entry.id !== employeeId);
  logActivity("Employee removed from drug testing roster", { employee: employee.name, department: employee.department });
  saveState();
  render();
}

function filterDrugTestingRoster(query) {
  const search = String(query || "").trim().toLowerCase();
  document.querySelectorAll("[data-drug-roster-row]").forEach((row) => {
    row.hidden = search && !String(row.dataset.searchName || "").includes(search);
  });
}

function secureRandomIndex(max) {
  if (max <= 1) return 0;
  if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * max);
  const range = 0x100000000;
  const limit = range - (range % max);
  const value = new Uint32Array(1);
  do window.crypto.getRandomValues(value); while (value[0] >= limit);
  return value[0] % max;
}

function runDrugTestingDraw() {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return;
  const department = $("drugDrawDepartment")?.value || "All departments";
  const shift = $("drugDrawShift")?.value || "All shifts";
  const count = Math.floor(Number($("drugDrawCount")?.value) || 0);
  const date = $("drugDrawDate")?.value || localDateInputValue();
  const notes = $("drugDrawNotes")?.value.trim() || "";
  const eligible = (state.drugTestingRoster || []).filter((employee) => employee.active && (department === "All departments" || employee.department === department) && (shift === "All shifts" || employee.shift === shift));
  if (count < 1) {
    showToast("Enter how many employees to select / Escriba cuantos empleados desea seleccionar");
    return;
  }
  if (count > eligible.length) {
    showToast(`Only ${eligible.length} eligible employee(s) are available / Solo hay ${eligible.length} empleado(s) elegibles`);
    return;
  }
  const pool = eligible.slice();
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const randomIndex = secureRandomIndex(index + 1);
    [pool[index], pool[randomIndex]] = [pool[randomIndex], pool[index]];
  }
  const employees = pool.slice(0, count).map((employee) => ({ id: employee.id, name: employee.name, department: employee.department, shift: employee.shift }));
  const draw = {
    id: `drug-draw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date,
    department,
    shift,
    count,
    notes,
    employees,
    drawnBy: actorName(),
    drawnRole: actorRole(),
    drawnAt: timestamp()
  };
  state.drugTestingDraws.unshift(draw);
  logActivity("Random drug testing selection completed", { department, shift, count, employees: employees.map((employee) => employee.name).join(", ") });
  saveState();
  render();
  showToast(`${count} employee(s) selected and recorded`);
}

function deleteDrugTestingDraw(drawId) {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return;
  const draw = state.drugTestingDraws.find((entry) => entry.id === drawId);
  if (!draw) return;
  const employeeCount = draw.employees?.length || 0;
  if (!confirm(`Delete this selection record for ${draw.date} with ${employeeCount} employee(s)? This cannot be undone. / ¿Borrar este registro de ${draw.date} con ${employeeCount} empleado(s)? Esta accion no se puede deshacer.`)) return;
  state.drugTestingDraws = state.drugTestingDraws.filter((entry) => entry.id !== drawId);
  logActivity("Drug testing selection record deleted", { date: draw.date, department: draw.department, shift: draw.shift || "All shifts", count: employeeCount });
  saveState();
  render();
  showToast("Selection record deleted / Registro de seleccion borrado");
}

function clearDrugTestingHistory() {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return;
  const recordCount = state.drugTestingDraws?.length || 0;
  if (!recordCount) return;
  if (!confirm(`Delete all ${recordCount} drug testing selection records? This cannot be undone. / ¿Borrar los ${recordCount} registros de seleccion? Esta accion no se puede deshacer.`)) return;
  state.drugTestingDraws = [];
  logActivity("Drug testing selection history cleared", { count: recordCount });
  saveState();
  render();
  showToast("Selection history cleared / Historial de selecciones borrado");
}

function printDrugTestingDraw(drawId) {
  const draw = state.drugTestingDraws.find((entry) => entry.id === drawId);
  if (!draw) return;
  const win = window.open("", "_blank");
  if (!win) {
    showToast("Allow pop-ups to print this record");
    return;
  }
  win.document.write(`<!doctype html><html><head><title>Drug Testing Selection</title><style>
    body{font-family:Arial,sans-serif;color:#071426;margin:36px}header{border-bottom:3px solid #071426;padding-bottom:14px;margin-bottom:22px}h1{margin:0 0 5px;font-size:25px}p{margin:5px 0}.meta{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:18px 0}.meta div{border:1px solid #9da8ae;padding:10px}.meta span{display:block;color:#52606a;font-size:12px;font-weight:bold}.meta strong{display:block;margin-top:5px}ol{padding-left:28px}li{padding:10px 6px;border-bottom:1px solid #ccd3d8}li span{float:right;color:#52606a}.signature{margin-top:48px;border-top:1px solid #071426;width:320px;padding-top:6px}@media print{button{display:none}}
  </style></head><body><header><h1>Random Drug Testing Selection</h1><p>Seleccion aleatoria para pruebas antidopaje</p></header>
  <div class="meta"><div><span>Selection date / Fecha</span><strong>${escapeHtml(draw.date)}</strong></div><div><span>Department / Departamento</span><strong>${escapeHtml(draw.department)}</strong></div><div><span>Shift / Turno</span><strong>${escapeHtml(draw.shift || "All shifts")}</strong></div><div><span>Selected by / Seleccionado por</span><strong>${escapeHtml(draw.drawnBy)}</strong></div><div><span>Recorded / Registrado</span><strong>${escapeHtml(draw.drawnAt)}</strong></div></div>
  <h2>Selected employees / Empleados seleccionados</h2><ol>${draw.employees.map((employee) => `<li><strong>${escapeHtml(employee.name)}</strong><span>${escapeHtml(employee.department)} · ${escapeHtml(employee.shift || "Day")}</span></li>`).join("")}</ol>
  ${draw.notes ? `<p><strong>Notes / Notas:</strong> ${escapeHtml(draw.notes)}</p>` : ""}<div class="signature">Authorized signature / Firma autorizada</div><script>window.addEventListener("load",()=>window.print());<\/script></body></html>`);
  win.document.close();
}

function defaultTrainingQuestions() {
  return [
    { id: "q1", type: "multiple_choice", text: "", textEs: "", options: ["", "", "", ""], optionsEs: ["", "", "", ""], answer: "A" },
    { id: "q2", type: "yes_no_na", text: "", textEs: "", options: ["Yes", "No", "N/A", ""], optionsEs: ["Si", "No", "N/A", ""], answer: "Yes" },
    { id: "q3", type: "text", text: "", textEs: "", options: ["", "", "", ""], optionsEs: ["", "", "", ""], answer: "" }
  ];
}

function normalizeTrainingQuestion(question = {}) {
  const legacyYesNo = question.answer === "Yes" || question.answer === "No";
  const type = question.type || (legacyYesNo ? "yes_no_na" : "multiple_choice");
  const options = question.options?.length
    ? question.options.slice(0, 4)
    : type === "yes_no_na"
      ? ["Yes", "No", "", ""]
      : ["", "", "", ""];
  while (options.length < 4) options.push("");
  const optionsEs = question.optionsEs?.length ? question.optionsEs.slice(0, 4) : ["", "", "", ""];
  while (optionsEs.length < 4) optionsEs.push("");
  if (type === "yes_no_na") {
    options[0] = "Yes";
    options[1] = "No";
    options[2] = "N/A";
    optionsEs[0] = "Si";
    optionsEs[1] = "No";
    optionsEs[2] = "N/A";
  }
  const answer = type === "text" ? "" : (legacyYesNo ? question.answer : String(question.answer || "A").toUpperCase());
  return {
    id: question.id,
    type,
    text: question.text || "",
    textEs: question.textEs || "",
    options,
    optionsEs,
    answer: type === "yes_no_na" ? (["Yes", "No", "N/A"].includes(answer) ? answer : "Yes") : (["A", "B", "C", "D"].includes(answer) ? answer : "A")
  };
}

function trainingCoursesForArea() {
  return (state.trainingCourses || []).filter((course) => course.area === state.selectedArea || course.area === "all");
}

function trainingTabs(manageResources, reviewResults) {
  return [
    { id: "library", label: "Library", labelEs: "Biblioteca" },
    ...(state.companyCode === "VALOR" && (manageResources || reviewResults) ?
      [{ id: "monthlyCalendar", label: "Monthly Calendar", labelEs: "Calendario mensual" }] : []),
    ...(manageResources ? [{ id: "builder", label: "Create training", labelEs: "Crear capacitacion" }] : []),
    ...(reviewResults ? [{ id: "prior", label: "Prior Training", labelEs: "Capacitacion previa" }] : []),
    ...(manageResources ? [{ id: "certificateText", label: "Certificate Text", labelEs: "Texto del certificado" }] : []),
    ...(reviewResults ? [{ id: "results", label: "Results", labelEs: "Resultados" }] : []),
    ...(reviewResults ? [{ id: "submissions", label: "Worker Submissions", labelEs: "Envios de trabajadores" }] : [])
  ];
}

function renderTrainingTabNav(tabs, activeTab) {
  return `
    <div class="training-tabs" role="tablist" aria-label="Training and competency sections">
      ${tabs.map((tab) => `
        <button class="training-tab ${tab.id === activeTab ? "active" : ""}" type="button" role="tab" aria-selected="${tab.id === activeTab ? "true" : "false"}" data-training-tab="${tab.id}">
          ${tab.label}<span class="es">${tab.labelEs}</span>
        </button>
      `).join("")}
    </div>
  `;
}

// The order also sets precedence for courses covering multiple topics.
const libraryCategories = [
  ["lifting", "Cranes, Rigging & Lifting", "Grúas, aparejos e izaje", /crane|rigging|hoist|sling|lifting|grua|aparejo|izaje|eslinga/, "#956014", "M3 20h6M6 20V4l15 3H3l3-3M18 7v6c-4 0-4 6 0 6a3 3 0 0 0 3-3"],
  ["fall", "Fall Protection", "Protección contra caídas", /ladder|scaffold|escalera|andamio|fall protection|fall arrest|fall prevention|heights|harness|caida|altura|arnes/, "#245eb2", "M5 3l5 7v5l-5 6M19 3l-5 7v5l5 6M4 13h16M10 10h4v5h-4z"],
  ["electrical", "Electrical Safety", "Seguridad eléctrica", /electri|arc flash|arco electr|volta|voltaje/, "#925315", "M14 2L4 14h7l-1 8 10-12h-7z"],
  ["ppe", "PPE", "Equipo de protección personal", /\b(ppe|epp)\b|personal protective|proteccion personal|respirator|hard hat|hearing protection/, "#087669", "M3 16a9 9 0 0 1 18 0M2 16h20v3H2zM10 11V5h4v6"],
  ["emergency", "Emergency Response", "Respuesta a emergencias", /emergen|first aid|primeros auxilios|\bcpr\b|\brcp\b|fire|incendio|extintor|evacua/, "#af4344", "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"],
  ["orientation", "New Hire Orientation", "Inducción para nuevos empleados", /onboard|new hire|orientation|induccion|nuevo ingreso/, "#6251a1", "M3 5h18v15H3zM7 15h4M15 10h3m-3 4h3M11 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0"],
  ["leadership", "Leadership & Supervision", "Liderazgo y supervisión", /leadership|supervis|liderazgo|foreman|capataz/, "#305d90", "M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 20a7 7 0 0 1 14 0M2 16l3-3M22 16l-3-3"],
  ["quality", "Quality & Production", "Calidad y producción", /quality|production(?! machinery)|calidad|produccion|\bqa\b|\bqc\b/, "#16715b", "M5 5h14v16H5zM9 3h6v4H9zM8 14l3 3 5-6"],
  ["equipment", "Equipment & Machinery", "Equipos y maquinaria", /grinder|abrasive wheel|esmeril|spotter|machine|machinery|forklift|bender|press brake|shear|skytrak|telehandler|aerial lift|boom lift|scissor lift|maquina|montacargas|dobladora|cizalla|plataforma|equipment operator/, "#2a647c", "M3 16V8h7l3 8H3zM14 3v14h7M9 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 8h4v6h-4z"],
  ["general", "General Safety", "Seguridad general", /safety|seguridad|hazard|riesgo|heat|calor|hot work|welding|soldadura|osha|lockout/, "#236a86", "M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 12l3 3 5-6"],
  ["other", "Other Trainings", "Otras capacitaciones", /./, "#526376", "M3 5h7l2 3h9v12H3z"]
];

function libraryText(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function libraryCategory(course) {
  const override = libraryCategories.find(([id]) => id === course.libraryCategory);
  if (override) return override;
  const topic = libraryText([course.title, course.equipment, course.templateId, course.trainingType].join(" ").replace(/[-_]/g, " "));
  return libraryCategories.find(([, , , matches]) => matches.test(topic)) || libraryCategories.at(-1);
}

function categoryField(id, selected = "") {
  return `<label>${t("Library category", "Categoría de la biblioteca")}<select id="${id}">
    <option value="">Automatic / Automática</option>
    ${libraryCategories.map(([key, en, es]) => `<option value="${key}" ${selected === key ? "selected" : ""}>${escapeHtml(en)} / ${escapeHtml(es)}</option>`).join("")}
  </select></label>`;
}

function renderLibraryGroups(courses) {
  const groups = new Map();
  for (const course of courses) {
    const category = libraryCategory(course);
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(course);
  }
  return `<div class="library-tools">
    <input type="search" id="librarySearch" aria-label="Search courses / Buscar cursos" placeholder="Search courses / Buscar cursos">
    <button type="button" id="libraryAll" aria-pressed="false">${t("All Trainings", "Todas las capacitaciones")}</button>
    <output id="libraryCount" aria-live="polite"></output>
  </div>
  <div id="libraryGroups">${libraryCategories.filter(key => groups.has(key)).map(category => {
    const [id,en,es,,color,path] = category;
    const items = groups.get(category);
    return `<details class="library-group" style="--accent:${color}" ${items.some(c => c.id === state.selectedTrainingCourse) ? "open" : ""}>
      <summary><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>
        <strong>${t(en,es)}</strong><span class="library-total">${items.length}</span></summary>
      ${items.map(course => `<details class="library-item" ${course.id === state.selectedTrainingCourse ? "open" : ""}
        data-search="${escapeHtml(libraryText([course.title,course.equipment,course.role,course.trainingType,course.jobName,en,es].join(" ")))}">
        <summary><strong>${escapeHtml(course.title)}</strong>
          ${course.files?.length ? `<small>${course.files.length} ${course.files.length === 1 ? "file / archivo" : "files / archivos"}</small>` : ""}
        </summary>
        ${trainingCourseCard(course)}
      </details>`).join("")}
    </details>`;
  }).join("")}</div>
  <div class="empty-state" id="libraryEmpty" hidden>${t("No matches. Try a different search.", "Sin resultados. Pruebe otra búsqueda.")}</div>`;
}

function bindLibraryGroups() {
  const search = $("librarySearch");
  if (!search) return;
  const all = $("libraryAll");
  const groups = [...$("libraryGroups").children];
  const saved = new Set();
  let searching = false;
  function filter() {
    const query = libraryText(search.value);
    let count = 0;
    for (const group of groups) {
      if (!searching && query && group.open) saved.add(group);
      let shown = 0;
      for (const item of group.querySelectorAll(".library-item")) {
        item.hidden = !item.dataset.search.includes(query);
        if (!item.hidden) shown++;
      }
      group.hidden = !shown;
      if (query) group.open = !!shown;
      else if (searching) group.open = saved.has(group);
      group.querySelector(".library-total").textContent = shown;
      count += shown;
    }
    searching = !!query;
    if (!query) saved.clear();
    $("libraryCount").textContent = count + " " + (count === 1 ? "course / curso" : "courses / cursos");
    $("libraryEmpty").hidden = !!count;
    updateButton();
  }
  function updateButton() {
    all.setAttribute("aria-pressed", String(!searching && groups.every(group => group.open)));
  }
  all.onclick = () => {
    const expand = all.getAttribute("aria-pressed") !== "true";
    search.value = "";
    filter();
    groups.forEach(group => { group.open = expand; });
    updateButton();
  };
  groups.forEach(group => group.addEventListener("toggle", updateButton));
  search.addEventListener("input", filter);
  filter();
}

function renderTraining() {
  const courses = trainingCoursesForArea();
  const selectedCourse = courses.find((course) => course.id === state.selectedTrainingCourse);
  const jobs = allJobsForArea();
  const manageResources = canManageTrainingResources();
  const reviewResults = canReviewTrainingResults();
  const selectedTemplate = competencyTemplates.find((template) => template.id === state.selectedTrainingTemplate) || competencyTemplates[0];
  const tabs = trainingTabs(manageResources, reviewResults);
  const activeTrainingTab = tabs.some((tab) => tab.id === state.selectedTrainingTab) ? state.selectedTrainingTab : "library";
  return `
    <section class="panel training-panel">
      <div class="split">
        <div>
          <h2>${t("Training & Competency", "Capacitacion y competencia")}</h2>
          <p class="sub">Training materials, signed completion records, and competency evaluations.</p>
        </div>
        <span class="tag sync-tag">Offline capable<span class="es">Funciona sin conexion</span></span>
      </div>
      ${renderTrainingTabNav(tabs, activeTrainingTab)}
      ${activeTrainingTab === "monthlyCalendar" ? renderMonthlySafetyCalendar() : ""}
      ${activeTrainingTab === "builder" && manageResources ? `
        <div class="training-builder section-gap">
          <h3>Create training / certification<span class="es">Crear capacitacion / certificacion</span></h3>
          <div class="template-picker">
            <label>Competency template<span class="es">Plantilla de competencia</span><select id="trainingTemplate">${setOptions(competencyTemplates, selectedTemplate?.id || "", (template) => `${template.category} - ${template.title}`, (template) => template.id)}</select></label>
          </div>
          <div class="form-grid">
            <label>Training title<span class="es">Titulo</span><input id="trainingTitle" value="${escapeHtml(selectedTemplate?.title || "")}" placeholder="Fall protection, heat illness, rigging basics..." /></label>
            <label>Machine / topic<span class="es">Maquina / tema</span><input id="trainingEquipment" value="${escapeHtml(selectedTemplate?.equipment || "")}" placeholder="Bender, rigging, forklift..." /></label>
            ${categoryField("trainingCategory")}
            <label>Training type<span class="es">Tipo</span><select id="trainingType">${setOptions(["Machine competency", "Safety training", "Company policy", "Client required", "Custom"], trainingTemplateType(selectedTemplate))}</select></label>
            <label>Role / audience<span class="es">Rol / audiencia</span><input id="trainingRole" value="${escapeHtml(selectedTemplate?.role || "")}" placeholder="Operator, helper, all employees..." /></label>
            <label>Job / site<span class="es">Trabajo / sitio</span><select id="trainingJob">${setOptions([{ id: "", name: "General / all jobs" }, ...jobs], "", (job) => job.name, (job) => job.id)}</select></label>
            <label>Training files (online upload)<span class="es">Archivos de capacitacion (carga en linea)</span><input id="trainingFiles" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.mov,.png,.jpg,.jpeg,.webp" multiple /></label>
            <label class="wide-field">Description / instructions<span class="es">Descripcion / instrucciones</span><textarea id="trainingDescription" rows="4" placeholder="Training materials or instructions">${escapeHtml(selectedTemplate?.description || "")}</textarea></label>
          </div>
          <div class="competency-rubric-preview">
            <h4>Fixed competency rubric<span class="es">Rubrica fija de competencia</span></h4>
            <div id="trainingRubricPreview">${renderCompetencyRubric(selectedTemplate?.rubric || [])}</div>
          </div>
          <div class="action-row">
            <button class="primary-action" id="saveTrainingCourse" type="button">${t("Save training", "Guardar capacitacion")}</button>
          </div>
        </div>
      ` : ""}
      ${activeTrainingTab === "library" ? `<div class="training-library section-gap">
        <h3>Training library<span class="es">Biblioteca de capacitacion</span></h3>
        ${!manageResources ? `<p class="sub">Only Safety can upload or delete training resources.<span class="es">Solo Seguridad puede subir o borrar recursos de capacitacion.</span></p>` : ""}
        ${courses.length ? renderLibraryGroups(courses) : `<div class="empty-state">No training courses yet.<span class="es">Todavia no hay capacitaciones.</span></div>`}
        ${selectedCourse ? `<section id="openTrainingCourse" class="section-gap" tabindex="-1" aria-label="${escapeHtml(selectedCourse.title)}">${renderTrainingRunner(selectedCourse, false)}</section>` : ""}
      </div>` : ""}
      ${activeTrainingTab === "results" && reviewResults ? renderTrainingResults() : ""}
      ${activeTrainingTab === "submissions" && reviewResults ? renderTrainingSubmissions() : ""}
      ${activeTrainingTab === "prior" && reviewResults ? renderPriorTraining() : ""}
      ${activeTrainingTab === "certificateText" && manageResources ? renderTrainingCertificateTextSettings() : ""}
    </section>
  `;
}

function renderRubricText(en, es) {
  return escapeHtml(en || "") + (es ? `<span class="es" lang="es">${escapeHtml(es)}</span>` : "");
}

function renderCompetencyRubric(rubric = []) {
  if (!rubric.length) return `<p class="sub">${t("No rubric stages yet.", "Aun no hay etapas de evaluacion.")}</p>`;
  return `
    <div class="table-wrap compact-table competency-rubric-table">
      <table>
        <thead><tr><th>${t("Stage", "Etapa")}</th><th>${t("Objective", "Objetivo")}</th><th>${t("Sign-off", "Aprobacion")}</th></tr></thead>
        <tbody>
          ${rubric.map((stage, index) => `
            <tr>
              <td><strong>${index + 1}. ${renderRubricText(stage.title, stage.titleEs)}</strong></td>
              <td>${renderRubricText(stage.objective, stage.objectiveEs)}</td>
              <td>${renderRubricText(stage.signoffBy, stage.signoffByEs)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    <ol class="competency-rubric-mobile">
      ${rubric.map((stage) => `<li>
        <strong>${renderRubricText(stage.title, stage.titleEs)}</strong>
        <p>${renderRubricText(stage.objective, stage.objectiveEs)}</p>
        <p>${renderRubricText(`Sign-off: ${stage.signoffBy || ""}`, stage.signoffByEs ? `Aprobacion: ${stage.signoffByEs}` : "")}</p>
      </li>`).join("")}
    </ol>
  `;
}

function trainingEvaluationChecklistForCourse(course) {
  if (course?.evaluationChecklistEdited || course?.evaluationChecklist?.length) return course.evaluationChecklist || [];
  return competencyTemplates.find((template) => template.id === course?.templateId)?.evaluationChecklist || [];
}


function trainingContentSections(course = {}) {
  if (Array.isArray(course.contentSections)) return course.contentSections;
  const description = String(course.description || "");
  if (!description) return [];
  // Convert the preloaded bilingual text into separately editable blocks.
  if (description.includes("ENGLISH —") && description.includes("ESPAÑOL —")) {
    return description.split(/\n\n+/).filter(Boolean).map((part, index) => {
      const newline = part.indexOf("\n");
      return { id: "legacy-content-" + index, title: newline < 0 ? "" : part.slice(0, newline), body: newline < 0 ? part : part.slice(newline + 1) };
    });
  }
  return [{ id: "legacy-content-0", title: "", body: description }];
}

function trainingCoursePreview(course) {
  const text = trainingContentSections(course).map((section) => [section.title, section.body].filter(Boolean).join(" — ")).join(" ").replace(/\s+/g, " ").trim();
  return text.length > 180 ? text.slice(0, 177).trimEnd() + "…" : text || "No instructions";
}

function trainingResourceUrl(value) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
}

function renderTrainingCourseContent(course) {
  const sections = trainingContentSections(course);
  if (!sections.length) return "";
  return sections.map((section, index) => `
    <details class="lesson-section" ${index === 0 ? "open" : ""}>
      <summary>${escapeHtml(section.title || `Section ${index + 1} / Sección ${index + 1}`)}</summary>
      ${section.body ? `<div class="sub" style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(section.body)}</div>` : ""}
      ${trainingResourceUrl(section.url) ? `<a href="${escapeHtml(trainingResourceUrl(section.url))}" target="_blank" rel="noopener noreferrer">Open resource / Abrir recurso</a>` : ""}
    </details>
  `).join("");
}

function trainingEditorRow(kind, entry = {}) {
  const id = entry.id || crypto.randomUUID();
  const field = (key, label, multiline = false) => `<label>${label}${multiline
    ? `<textarea rows="4" data-edit-field="${key}">${escapeHtml(entry[key] || "")}</textarea>`
    : `<input data-edit-field="${key}" value="${escapeHtml(entry[key] || "")}" />`}</label>`;
  const fields = kind === "content" ? field("title", "Section title / Titulo") + field("body", "Content / Contenido", true) + field("url", "Optional resource URL / Enlace opcional")
    : kind === "rubric" ? field("title", "Stage / Etapa") + field("titleEs", "Stage in Spanish / Etapa en español") + field("objective", "Objective / Objetivo", true) + field("objectiveEs", "Spanish objective / Objetivo en español", true) + field("signoffBy", "Sign-off by / Aprobado por") + field("signoffByEs", "Spanish sign-off / Aprobacion en español")
    : field("label", "Checklist item") + field("labelEs", "Punto en español");
  return `<div class="document-card section-gap" data-course-edit-row="${kind}" data-row-id="${escapeHtml(id)}">
    <div class="form-grid">${fields}</div>
    <div class="action-row">
      <button class="secondary-action table-action" type="button" data-row-action="up">↑ Move up<span class="es">Subir</span></button>
      <button class="secondary-action table-action" type="button" data-row-action="down">↓ Move down<span class="es">Bajar</span></button>
      <button class="danger-action table-action" type="button" data-row-action="remove">Remove<span class="es">Quitar</span></button>
    </div>
  </div>`;
}

function trainingEditorValues(dialog, kind) {
  return Array.from(dialog.querySelectorAll(`[data-course-edit-row="${kind}"]`)).map((row) => ({
    id: row.dataset.rowId,
    ...Object.fromEntries(Array.from(row.querySelectorAll("[data-edit-field]")).map((input) => [input.dataset.editField, input.value.trim()]))
  })).filter((row) => Object.entries(row).some(([key, value]) => key !== "id" && value));
}

function trainingQuestionEditorRow(entry = {}) {
  const q = normalizeTrainingQuestion(entry);
  const id = q.id || ("q" + crypto.randomUUID().slice(0, 8));
  const typeOpts = [["multiple_choice", "Multiple choice / Opcion multiple"], ["yes_no_na", "Yes / No / N/A"], ["text", "Written answer / Respuesta escrita"]];
  const optRow = (i) => `<label>Option ${String.fromCharCode(65 + i)} / Opcion ${String.fromCharCode(65 + i)}<input data-q-field="opt${i}" value="${escapeHtml(q.options[i] || "")}" /></label><label>Option ${String.fromCharCode(65 + i)} (Español)<input data-q-field="optEs${i}" value="${escapeHtml(q.optionsEs[i] || "")}" /></label>`;
  return `<div class="document-card section-gap" data-course-edit-row="question" data-row-id="${escapeHtml(id)}">
    <div class="form-grid">
      <label>Type / Tipo<select data-q-field="type">${typeOpts.map(([v, l]) => `<option value="${v}" ${v === q.type ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <label>Correct answer / Respuesta correcta<input data-q-field="answer" value="${escapeHtml(q.answer || "")}" placeholder="A, B, C, D or Yes/No/N/A" /></label>
      <label>Question (English)<textarea rows="2" data-q-field="text">${escapeHtml(q.text || "")}</textarea></label>
      <label>Question (Español)<textarea rows="2" data-q-field="textEs">${escapeHtml(q.textEs || "")}</textarea></label>
      ${[0, 1, 2, 3].map(optRow).join("")}
    </div>
    <div class="action-row">
      <button class="secondary-action table-action" type="button" data-row-action="up">↑ Move up<span class="es">Subir</span></button>
      <button class="secondary-action table-action" type="button" data-row-action="down">↓ Move down<span class="es">Bajar</span></button>
      <button class="danger-action table-action" type="button" data-row-action="remove">Remove<span class="es">Quitar</span></button>
    </div>
  </div>`;
}

function trainingQuestionEditorValues(dialog) {
  return Array.from(dialog.querySelectorAll('[data-course-edit-row="question"]')).map((row) => {
    const get = (key) => { const el = row.querySelector(`[data-q-field="${key}"]`); return el ? el.value.trim() : ""; };
    return normalizeTrainingQuestion({
      id: row.dataset.rowId,
      type: get("type") || "multiple_choice",
      text: get("text"),
      textEs: get("textEs"),
      options: [get("opt0"), get("opt1"), get("opt2"), get("opt3")],
      optionsEs: [get("optEs0"), get("optEs1"), get("optEs2"), get("optEs3")],
      answer: get("answer")
    });
  }).filter((q) => q.text || q.textEs);
}

function openTrainingCourseEditor(courseId) {
  if (!state.auth || !canManageTrainingResources()) return;
  const course = (state.trainingCourses || []).find((entry) => entry.id === courseId);
  if (!course || $("trainingCourseEditor")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "trainingCourseEditor";
  dialog.className = "training-signature-dialog";
  dialog.style.cssText = "width:min(850px,95vw);max-width:95vw;max-height:90vh;overflow:auto";
  dialog.setAttribute("aria-labelledby", "trainingEditorHeading");
  const areaOptions = [{ id: "all", name: "All departments / Todos los departamentos" }, ...Object.entries(areas).map(([id, value]) => ({ id, name: value.label }))];
  if (course.area && !areaOptions.some((item) => item.id === course.area)) areaOptions.push({ id: course.area, name: course.area });
  const types = [...new Set(["Machine competency", "Safety training", "Company policy", "Client required", "Custom", course.trainingType || "Training"])];
  const jobs = [{ id: "", name: "General / all jobs" }, ...(state.jobs || [])];
  if (course.jobId && !jobs.some((job) => job.id === course.jobId)) jobs.push({ id: course.jobId, name: course.jobName || course.jobId });
  dialog.innerHTML = `
    <h3 id="trainingEditorHeading">Edit training / Editar capacitacion</h3>
    <form id="trainingCourseEditForm">
      <div class="form-grid">
        ${categoryField("editTrainingCategory", course.libraryCategory)}
        <label>Training title / Titulo<input id="editTrainingTitle" value="${escapeHtml(course.title || "")}" required /></label>
        <label>Topic / Tema<input id="editTrainingEquipment" value="${escapeHtml(course.equipment || "")}" /></label>
        <label>Audience / Audiencia<input id="editTrainingRole" value="${escapeHtml(course.role || "")}" /></label>
        <label>Type / Tipo<select id="editTrainingType">${types.map((type) => `<option value="${escapeHtml(type)}" ${type === (course.trainingType || "Training") ? "selected" : ""}>${escapeHtml(type)}</option>`).join("")}</select></label>
        <label>Department / Departamento<select id="editTrainingArea">${areaOptions.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === (course.area || "all") ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}</select></label>
        <label>Job / Trabajo<select id="editTrainingJob">${jobs.map((job) => `<option value="${escapeHtml(job.id)}" ${job.id === (course.jobId || "") ? "selected" : ""}>${escapeHtml(job.name)}</option>`).join("")}</select></label>
      </div>
      ${[["content","Course content / Contenido",trainingContentSections(course)],["rubric","Practical sign-off stages / Etapas de evaluacion",course.rubric || []],["checklist","Evaluation checklist / Lista de evaluacion",trainingEvaluationChecklistForCourse(course)]].map(([kind, heading, entries]) => `
        <section class="section-gap"><h4>${heading}</h4>
          <div data-course-edit-list="${kind}">${entries.map((entry) => trainingEditorRow(kind, entry)).join("")}</div>
          <button class="secondary-action" type="button" data-add-course-row="${kind}">Add ${kind === "content" ? "section" : "item"}<span class="es">Agregar</span></button>
        </section>`).join("")}
      <section class="section-gap">
        <h4>Test questions / Preguntas del examen</h4>
        <p class="sub">Add or edit the exam. Multiple choice grades on answer A–D; Yes/No/N/A grades on the correct choice; written answers are not auto-graded. Both languages are optional but recommended.</p>
        <div data-course-edit-list="question">${(Array.isArray(course.questions) ? course.questions : []).map((q) => trainingQuestionEditorRow(q)).join("")}</div>
        <button class="secondary-action" type="button" data-add-course-row="question">Add question<span class="es">Agregar pregunta</span></button>
      </section>
      <section class="section-gap">
        <h4>Resources / Recursos</h4>
        <p class="sub">Uncheck any file to remove it from this course. Files are not deleted from storage.</p>
        ${(course.files || []).map((file) => `<label style="display:flex;align-items:center;gap:.5rem"><input type="checkbox" data-keep-training-file="${escapeHtml(file.id)}" checked /> ${escapeHtml(file.name)}</label>`).join("")}
        <label>Add files / Agregar archivos<input id="editTrainingFiles" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.mov,.png,.jpg,.jpeg,.webp" multiple /></label>
      </section>
      <p class="sub">Save updates the course without changing previous training records. Use Copy link after saving to publish the current version for workers.</p>
      <div class="action-row section-gap">
        <button class="primary-action" type="submit" id="saveTrainingEdits">Save changes<span class="es">Guardar cambios</span></button>
        <button type="button" class="secondary-action" id="cancelTrainingEdits">Cancel<span class="es">Cancelar</span></button>
      </div>
    </form>`;
  $("app").append(dialog);
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.addEventListener("cancel", (event) => { if (dialog.dataset.saving === "true") event.preventDefault(); });
  dialog.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add-course-row]");
    if (add) {
      const kind = add.dataset.addCourseRow;
      dialog.querySelector(`[data-course-edit-list="${kind}"]`).insertAdjacentHTML("beforeend", kind === "question" ? trainingQuestionEditorRow() : trainingEditorRow(kind));
      return;
    }
    const button = event.target.closest("[data-row-action]");
    if (!button) return;
    const row = button.closest("[data-course-edit-row]");
    if (button.dataset.rowAction === "remove") row.remove();
    else if (button.dataset.rowAction === "up" && row.previousElementSibling) row.parentElement.insertBefore(row, row.previousElementSibling);
    else if (button.dataset.rowAction === "down" && row.nextElementSibling) row.parentElement.insertBefore(row.nextElementSibling, row);
  });
  dialog.querySelector("#cancelTrainingEdits").addEventListener("click", () => { if (dialog.dataset.saving !== "true") dialog.close(); });
  dialog.querySelector("form").addEventListener("submit", (event) => { event.preventDefault(); saveTrainingCourseEdits(dialog, courseId); });
  dialog.showModal();
}

async function saveTrainingCourseEdits(dialog, courseId) {
  if (!state.auth || !canManageTrainingResources() || dialog.dataset.saving === "true") return;
  const course = (state.trainingCourses || []).find((entry) => entry.id === courseId);
  if (!course) return showToast("Course no longer exists.");
  const value = (id) => dialog.querySelector("#" + id).value.trim();
  const title = value("editTrainingTitle");
  if (!title) return showToast("Training title required.");
  const sections = trainingEditorValues(dialog, "content");
  if (sections.some((section) => section.url && !trainingResourceUrl(section.url))) return showToast("Resource links must use http:// or https://. / Enlaces deben usar http:// o https://.");
  const rubric = trainingEditorValues(dialog, "rubric");
  const evaluationChecklist = trainingEditorValues(dialog, "checklist");
  const questions = trainingQuestionEditorValues(dialog);
  const retainedIds = new Set(Array.from(dialog.querySelectorAll("[data-keep-training-file]:checked")).map((input) => input.dataset.keepTrainingFile));
  const jobId = value("editTrainingJob");
  const job = (state.jobs || []).find((entry) => entry.id === jobId);
  const updated = { ...course, title, equipment: value("editTrainingEquipment"), role: value("editTrainingRole"),
    libraryCategory: dialog.querySelector("#editTrainingCategory")?.value || "",
    trainingType: value("editTrainingType"), area: value("editTrainingArea"), jobId, jobName: job?.name || (jobId === course.jobId && course.jobName) || "General",
    contentSections: sections, description: sections.map((section) => [section.title, section.body, section.url].filter(Boolean).join("\n")).join("\n\n"),
    rubric, evaluationChecklist, evaluationChecklistEdited: true, questions,
    files: (course.files || []).filter((file) => retainedIds.has(file.id)) };
  const companyCode = state.companyCode;
  const userId = state.auth.uid;
  const button = dialog.querySelector("#saveTrainingEdits");
  dialog.dataset.saving = "true";
  button.disabled = true;
  let uploaded = [];
  try {
    uploaded = await uploadTrainingAttachments(Array.from(dialog.querySelector("#editTrainingFiles").files || []), companyCode);
    if (!dialog.isConnected || state.companyCode !== companyCode || state.auth?.uid !== userId || !canManageTrainingResources() ||
        !(state.trainingCourses || []).includes(course)) {
      if (uploaded.length && state.companyCode === companyCode && state.auth?.uid === userId) await removeTrainingUploads(uploaded);
      return showToast("Course or session changed. Reopen the editor and retry.");
    }
    updated.files = [...updated.files, ...uploaded];
    const previousCourses = state.trainingCourses;
    const previousLog = [...(state.activityLog || [])];
    state.trainingCourses = previousCourses.map((entry) => entry.id === courseId ? updated : entry);
    logActivity("Training course edited", { title, courseId });
    try { saveState(); } catch (error) {
      state.trainingCourses = previousCourses;
      state.activityLog = previousLog;
      if (uploaded.length) await removeTrainingUploads(uploaded);
      throw error;
    }
    dialog.close();
    render();
    showToast("Training saved. Copy link to publish updated worker content.");
  } catch (error) {
    showToast(error?.message || "Training changes could not be saved.");
  } finally {
    dialog.dataset.saving = "false";
    button.disabled = false;
  }
}

function trainingCourseCard(course) {
  const resultCount = (state.trainingResults || []).filter((result) => result.courseId === course.id).length;
  const evaluationChecklist = trainingEvaluationChecklistForCourse(course);
  const shareUrl = trainingShareUrl(course.id);
  return `
    <article class="document-card training-card">
      <div>
        <span class="tag">${escapeHtml(course.trainingType || "Training")}</span>
        <p class="sub">${escapeHtml(course.equipment || course.jobName || "General")} · ${escapeHtml(course.role || "All employees")} · ${course.files?.length || 0} file(s) · ${evaluationChecklist.length} checklist item(s) · ${resultCount} result(s)</p>
        <p class="sub">${escapeHtml(trainingCoursePreview(course))}</p>
        <div class="training-course-access">
          <span class="sub">Worker access<span class="es">Acceso para trabajadores</span></span>
          <code>${escapeHtml(shareUrl)}</code>
        </div>
      </div>
      <div class="document-actions">
        <button class="secondary-action table-action" data-copy-training="${course.id}" type="button">Copy link<span class="es">Copiar enlace</span></button>
        <button class="secondary-action table-action" data-qr-training="${escapeHtml(course.id)}" type="button">Share QR code<span class="es">Compartir codigo QR</span></button>
        <button class="primary-action table-action" data-select-training="${escapeHtml(course.id)}" aria-expanded="${course.id === state.selectedTrainingCourse}" type="button">${course.id === state.selectedTrainingCourse ? t("Close", "Cerrar") : t("Open", "Abrir")}</button>
        ${canManageTrainingResources() ? `<button class="secondary-action table-action" data-edit-training-course="${escapeHtml(course.id)}" type="button">Edit<span class="es">Editar</span></button>` : ""}
        ${canManageTrainingResources() ? `<button class="danger-action table-action" data-delete-training="${course.id}" type="button">Delete<span class="es">Borrar</span></button>` : ""}
      </div>
      ${course.files?.length ? `<div class="attachment-list">${course.files.map((file) => trainingAttachmentRow(course.id, file)).join("")}</div>` : ""}
    </article>
  `;
}

function trainingAttachmentRow(courseId, file, publicMode = false) {
  return `
    <div class="attachment-row">
      <span><strong>${escapeHtml(file.name)}</strong> · ${fileSize(file.size)}</span>
      <span class="attachment-actions">
        <button class="secondary-action table-action" data-training-file="${escapeHtml(courseId)}" data-file-id="${escapeHtml(file.id)}" type="button">Open<span class="es">Abrir</span></button>
        ${!publicMode && canManageTrainingResources() ? `<button class="danger-action table-action" data-delete-training-file="${courseId}" data-file-id="${file.id}" type="button">Delete<span class="es">Borrar</span></button>` : ""}
      </span>
    </div>
  `;
}

const trainingCompanyAddresses = new Map([
  ["Valor Steel", "224 Capital Ln, Rhome, TX 76078"],
  ["Reliable Rebar", "224 Capital Ln, Rhome, TX 76078"],
  ["Valor Steel 2", "500 Randall St, Rhome, TX 76078"]
]);

function trainingNamePicker(id, label, labelEs, names) {
  const choices = [...new Set(names.map((name) => String(name || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  return `
    <label>${t(label, labelEs)}<select id="${id}" required>
      <option value="">Select a name / Seleccione un nombre</option>
      ${choices.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")}
      <option value="__manual__">Enter a different name / Escriba otro nombre</option>
    </select></label>
    <div id="${id}ManualField" hidden><label>${t(label, labelEs)}<input id="${id}Manual" autocomplete="off" /></label></div>
  `;
}

function trainingSelectedName(id) {
  const value = $(id)?.value || "";
  const manual = $(`${id}Manual`);
  return (value === "__manual__" && manual ? manual.value : value).trim();
}

function renderTrainingRunner(course, publicMode) {
  const evaluationChecklist = publicMode ? [] : trainingEvaluationChecklistForCourse(course);
  const roster = publicMode ? [] : course.area === "all" ? state.people : peopleForArea(course.area || state.selectedArea);
  const trainerNames = publicMode ? [] : [
    ...(["Safety", "Admin"].includes(state.selectedRole) && state.auth?.name ? [state.auth.name] : []),
    ...(state.trainingResults || []).map((result) => result.instructorName),
    ...state.people.flatMap((person) => (person.manualBadges || []).map((record) => record.evaluator))
  ];
  return `
    <div class="training-runner section-gap">
      <div class="lesson-content">
        <div>
          <h3>${escapeHtml(course.title)}</h3>
          ${renderTrainingCourseContent(course) || `<p class="sub">Review the training material and sign to record completion.</p>`}
        </div>
      </div>
      ${course.rubric?.length ? `
        <div class="competency-rubric-preview">
          <h4>Competency sign-off stages<span class="es">Etapas de aprobacion</span></h4>
          ${renderCompetencyRubric(course.rubric)}
        </div>
      ` : ""}
      ${course.files?.length ? `<div class="attachment-list">${course.files.map((file) => trainingAttachmentRow(course.id, file, publicMode)).join("")}</div>` : `<div class="notice">No files attached yet.<span class="es">No hay archivos todavia.</span></div>`}
      <div class="form-grid training-session-fields section-gap">
        ${publicMode ? `
          <label>${t("Employee name", "Nombre del empleado")}<input id="trainingEmployeeName" autocomplete="name" /></label>
          <label>${t("Trainer name", "Nombre del instructor")}<input id="trainingInstructorName" /></label>
        ` : `
          ${trainingNamePicker("trainingEmployeeName", "Employee name", "Nombre del empleado", roster.map((person) => person.name))}
          ${trainingNamePicker("trainingInstructorName", "Trainer name", "Nombre del instructor", trainerNames)}
        `}
        <label>${t("Your department", "Su departamento")}<select required id="trainingDepartment">
          <option value="">Choose department / Seleccione el departamento</option>
          ${visibleAreaEntries().map(([id, info]) => `<option value="${escapeHtml(id)}">${escapeHtml(info.label)} / ${escapeHtml(info.es || info.label)}</option>`).join("")}
        </select></label>
        <label>${t("Company name", "Nombre de la compania")}<select id="trainingCompanyName" required><option value="">Select company / Seleccione</option>${[...trainingCompanyAddresses.keys()].map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")}</select></label>
        <label>${t("Address / location", "Direccion / ubicacion")}<input id="trainingLocation" readonly /></label>
        <div class="training-signature-field">${t("Employee signature", "Firma del empleado")}
          <button class="training-signature-trigger" id="openTrainingSignature" type="button" aria-haspopup="dialog">
            <img id="trainingSignaturePreview" alt="" hidden />
            <span id="trainingSignatureAction">${t("Tap or click to sign", "Toque o haga clic para firmar")}</span>
          </button>
          <dialog id="trainingSignatureDialog" class="training-signature-dialog" aria-labelledby="trainingSignatureHeading">
            <h3 id="trainingSignatureHeading">${t("Employee signature", "Firma del empleado")}</h3>
            <canvas id="trainingSignaturePad" class="signature-pad" aria-label="Sign here / Firme aqui"></canvas>
            <p id="trainingSignatureError" role="alert" hidden>${t("Sign before tapping Done.", "Firme antes de tocar Listo.")}</p>
            <div class="action-row">
              <button class="primary-action" id="doneTrainingSignature" type="button">${t("Done", "Listo")}</button>
              <button class="secondary-action" id="clearTrainingSignature" type="button">${t("Clear", "Borrar")}</button>
              <button class="secondary-action" id="cancelTrainingSignature" type="button">${t("Cancel", "Cancelar")}</button>
            </div>
          </dialog>
        </div>
      </div>
      ${!publicMode && course.rubric?.length ? renderCompetencyStageSignoffs(course.rubric) : ""}
      ${evaluationChecklist.length ? renderTrainingEvaluationChecklist(evaluationChecklist) : ""}
      ${publicMode ? `<label class="training-attestation section-gap"><input type="checkbox" id="trainingReviewed" /><span>${t("I have reviewed all the training content above.", "He revisado todo el contenido de la capacitacion.")}</span></label>` : ""}
      <div class="action-row section-gap">
        <button class="primary-action" id="submitTrainingResult" data-course-id="${course.id}" data-public-training="${publicMode ? "true" : "false"}" type="button">${t("Submit signed training", "Enviar capacitacion firmada")}</button>
      </div>
    </div>
  `;
}

function renderCompetencyStageSignoffs(rubric = []) {
  return `
    <div class="competency-signoff-grid">
      <h4>Evaluator stage sign-off<span class="es">Aprobacion por etapa</span></h4>
      ${rubric.map((stage, index) => `
        <div class="competency-stage-row">
          <div>
            <strong>${index + 1}. ${renderRubricText(stage.title, stage.titleEs)}</strong>
            <span class="sub">${renderRubricText(stage.objective, stage.objectiveEs)}${renderRubricText(stage.signoffBy, stage.signoffByEs)}</span>
          </div>
          <select data-competency-stage="${escapeHtml(stage.id)}">
            ${setOptions(["Not reviewed", "Complete", "Needs review", "N/A"], "Not reviewed")}
          </select>
          <input data-competency-stage-note="${escapeHtml(stage.id)}" placeholder="Stage notes" />
        </div>
      `).join("")}
    </div>
  `;
}

function renderTrainingEvaluationChecklist(checklist = []) {
  return `
    <div class="training-evaluation-checklist section-gap">
      <h4>Operator evaluation checklist<span class="es">Lista de evaluacion del operador</span></h4>
      <p class="sub">Instructor must observe the operator and mark each competency item.<span class="es">El instructor debe observar al operador y marcar cada punto de competencia.</span></p>
      ${checklist.map((item, index) => `
        <div class="training-evaluation-row">
          <div>
            <strong>${index + 1}. ${escapeHtml(item.label)}</strong>
            ${item.labelEs ? `<span class="training-question-es">${escapeHtml(item.labelEs)}</span>` : ""}
          </div>
          <select data-training-eval="${escapeHtml(item.id)}">
            <option value="">Choose / Elegir</option>
            ${setOptions(["Yes", "No", "N/A"], "", (option) => option === "Yes" ? "Yes / Si" : option)}
          </select>
          <input data-training-eval-note="${escapeHtml(item.id)}" placeholder="Notes / Notas" />
        </div>
      `).join("")}
    </div>
  `;
}

function collectTrainingEvaluationResponses(checklist = []) {
  return checklist.map((item) => {
    const status = document.querySelector(`[data-training-eval="${item.id}"]`)?.value || "";
    const note = document.querySelector(`[data-training-eval-note="${item.id}"]`)?.value.trim() || "";
    return {
      id: item.id,
      label: item.label,
      labelEs: item.labelEs || "",
      status,
      note
    };
  });
}

function priorTrainingRoster() {
  return peopleForArea().slice().sort((a, b) => a.name.localeCompare(b.name));
}

function renderPriorTraining() {
  const roster = priorTrainingRoster();
  const records = roster.flatMap((person, index) => (person.manualBadges || []).map((record) => ({ person, index, record })))
    .sort((a, b) => String(b.record.qualificationDate || "").localeCompare(String(a.record.qualificationDate || "")));
  const canRecord = canAccreditTraining();
  return `
    <section class="section-gap">
      <h3>${t("Prior Training", "Capacitacion previa")}</h3>
      ${canRecord && roster.length ? `<form id="priorTrainingForm" class="section-gap">
        <input type="hidden" name="recordId" />
        <div class="form-grid">
          <label>${t("Employee", "Empleado")}<select name="employee" required><option value="">Select employee / Seleccione</option>${roster.map((person, index) => `<option value="${index}">${escapeHtml(person.name)}</option>`).join("")}</select></label>
          <label>${t("Record type", "Tipo de registro")}<select name="kind"><option value="training">Training completion / Capacitacion completada</option><option value="competency">Competency evaluation / Evaluacion de competencia</option></select></label>
          <label>${t("Training topic or equipment", "Tema o equipo")}<input name="title" maxlength="160" required /></label>
          <label>${t("Original completion or evaluation date", "Fecha original de capacitacion o evaluacion")}<input name="date" type="date" max="${localDateInputValue()}" required /></label>
          <label>${t("Instructor or evaluator", "Instructor o evaluador")}<input name="evaluator" maxlength="160" required /></label>
          <label>${t("Location", "Lugar")}<input name="location" maxlength="160" /></label>
          <label class="wide-field">${t("Supporting record or notes", "Documento de respaldo o notas")}<textarea name="note" maxlength="2000"></textarea></label>
        </div>
        <label class="checkbox-tile section-gap"><input name="verified" type="checkbox" required /><span>${t("I verified this prior training or evaluation.", "Verifique esta capacitacion o evaluacion previa.")}</span></label>
        <button id="savePriorTraining" class="primary-action section-gap" type="submit">${t("Record prior training", "Registrar capacitacion previa")}</button>
        <button id="cancelPriorTrainingEdit" class="secondary-action section-gap hidden" type="button">${t("Cancel edit", "Cancelar edicion")}</button>
      </form>` : `<p class="sub">${canRecord ? t("Add employees in this department first.", "Primero agregue empleados a este departamento.") : t("Only Safety can record prior training.", "Solo Seguridad puede registrar capacitacion previa.")}</p>`}
      <div class="table-wrap section-gap"><table>
        <thead><tr><th>${t("Employee", "Empleado")}</th><th>${t("Training or equipment", "Capacitacion o equipo")}</th><th>${t("Original date", "Fecha original")}</th><th>${t("Evaluator", "Evaluador")}</th><th>${t("Signature", "Firma")}</th><th>${t("Certificate", "Certificado")}</th></tr></thead>
        <tbody>${records.map(({ person, index, record }) => `<tr><td>${escapeHtml(person.name)}</td><td>${escapeHtml(record.title || record.badgeId)}</td><td>${escapeHtml(record.qualificationDate)}</td><td>${escapeHtml(record.evaluator)}</td>
          <td>${record.employeeSignature || canRecord ? `<button class="secondary-action table-action" type="button" data-prior-signature="${escapeHtml(record.id)}">${record.employeeSignature ? t("View signature", "Ver firma") : t("Sign", "Firmar")}</button>` : t("Not signed", "Sin firma")}</td>
          <td><button class="secondary-action table-action" type="button" data-prior-certificate="${escapeHtml(record.id)}" data-prior-employee="${index}">${t("Print / PDF", "Imprimir / PDF")}</button>
            ${canRecord && !record.employeeSignature ? `<button class="secondary-action table-action" type="button" data-edit-prior="${escapeHtml(record.id)}">${t("Edit", "Editar")}</button>` : ""}
            ${canRecord ? `<button class="danger-action table-action" type="button" data-delete-prior="${escapeHtml(record.id)}">${t("Delete", "Borrar")}</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="6">${t("No prior records in this department.", "No hay registros previos en este departamento.")}</td></tr>`}</tbody>
      </table></div>
      <dialog id="priorSignatureDialog" class="prior-signature-dialog" aria-labelledby="priorSignatureHeading"></dialog>
    </section>
  `;
}

function recordPriorTraining(event) {
  event.preventDefault();
  if (!canAccreditTraining()) return;
  const fields = new FormData(event.currentTarget);
  const value = (name) => String(fields.get(name) || "").trim();
  const employee = value("employee");
  const recordId = value("recordId");
  const existing = recordId ? priorSignatureRecord(recordId) : null;
  if (recordId && (!existing || existing.record.employeeSignature)) return showToast("Signed or missing records cannot be edited.");
  const person = existing?.person || (/^\d+$/.test(employee) ? priorTrainingRoster()[Number(employee)] : null);
  const title = value("title");
  const qualificationDate = value("date");
  const evaluator = value("evaluator");
  const kind = value("kind");
  if (!person || !title || !evaluator || !["training", "competency"].includes(kind) || !fields.has("verified") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(qualificationDate) || qualificationDate > localDateInputValue()) {
    return showToast("Complete and verify the prior record. / Complete y verifique el registro.");
  }
  const catalogBadge = kind === "competency" ? machineBadgeFor(title) : null;
  const duplicate = (person.manualBadges || []).some((entry) =>
    entry.id !== recordId && (entry.kind || "competency") === kind && entry.qualificationDate === qualificationDate &&
    (entry.title?.toLowerCase() === title.toLowerCase() || (catalogBadge && entry.badgeId === catalogBadge.id))
  );
  if (duplicate) return showToast("That prior record already exists. / Ese registro ya existe.");
  const record = {
    id: crypto.randomUUID(), kind, title, badgeId: catalogBadge?.id || "", qualificationDate, evaluator,
    location: value("location"), note: value("note"), issuedBy: actorName(), issuedAt: timestamp(), issuedDate: localDateInputValue()
  };
  if (existing) {
    Object.assign(existing.record, { kind, title, badgeId: record.badgeId, qualificationDate, evaluator,
      location: record.location, note: record.note, updatedBy: actorName(), updatedAt: timestamp() });
  } else {
    person.manualBadges = [record, ...(person.manualBadges || [])];
  }
  logActivity(existing ? "Prior training edited" : "Prior training recorded", { employee: person.name, title, qualificationDate, evaluator, recordId: recordId || record.id });
  saveState();
  render();
  showToast("Prior training recorded. / Capacitacion previa registrada.");
}

function editPriorTraining(recordId) {
  const match = priorSignatureRecord(recordId);
  const form = $("priorTrainingForm");
  if (!canAccreditTraining() || !form || !match || match.record.employeeSignature) return;
  const { person, record } = match;
  const values = { recordId, employee: priorTrainingRoster().indexOf(person), kind: record.kind || "competency",
    title: record.title || record.badgeId, date: record.qualificationDate, evaluator: record.evaluator,
    location: record.location, note: record.note };
  form.reset();
  Object.entries(values).forEach(([name, value]) => { form.elements.namedItem(name).value = value ?? ""; });
  form.elements.namedItem("employee").disabled = true;
  $("savePriorTraining").innerHTML = t("Save changes", "Guardar cambios");
  $("cancelPriorTrainingEdit").classList.remove("hidden");
  form.elements.namedItem("title").focus();
}

function deletePriorTraining(recordId) {
  const match = priorSignatureRecord(recordId);
  if (!canAccreditTraining() || !match) return;
  const { person, record } = match;
  if (!confirm(`Delete "${record.title || record.badgeId}" for ${person.name}, including its saved signature? / Borrar este registro y su firma?`)) return;
  person.manualBadges = person.manualBadges.filter((entry) => entry.id !== recordId);
  logActivity("Prior training deleted", { employee: person.name, title: record.title, recordId });
  saveState();
  render();
  showToast("Prior training deleted. / Registro previo borrado.");
}

function priorSignatureRecord(recordId) {
  for (const person of peopleForArea()) {
    const record = person.manualBadges?.find((entry) => entry.id === recordId);
    if (record) return { person, record };
  }
  return null;
}

function savePriorSignature(recordId, signature) {
  if (!canAccreditTraining() || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signature)) return false;
  const match = priorSignatureRecord(recordId);
  if (!match || match.record.employeeSignature) return false;
  match.record.employeeSignature = signature;
  match.record.employeeSignedAt = timestamp();
  try {
    saveState();
  } catch {
    delete match.record.employeeSignature;
    delete match.record.employeeSignedAt;
    showToast("Signature could not be saved. / No se pudo guardar la firma.");
    return false;
  }
  return true;
}

function openPriorSignature(recordId) {
  if (!canReviewTrainingResults()) return;
  const dialog = $("priorSignatureDialog");
  const match = priorSignatureRecord(recordId);
  if (!dialog || !match) return;
  const { person, record } = match;
  const signed = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(record.employeeSignature || "");
  if (!signed && !canAccreditTraining()) return;
  const company = state.companyCode;
  const user = state.auth?.uid;
  const department = state.selectedArea;
  dialog.innerHTML = `
    <h3 id="priorSignatureHeading">${t("Employee signature", "Firma del empleado")}</h3>
    <p><strong>${escapeHtml(person.name)}</strong> &middot; ${escapeHtml(record.title || record.badgeId)} &middot; ${escapeHtml(record.qualificationDate)}</p>
    ${signed ? `<img class="prior-signature-image" src="${escapeHtml(record.employeeSignature)}" alt="Employee signature / Firma del empleado" /><p>${escapeHtml(record.employeeSignedAt || "")}</p>` :
      `<canvas id="priorSignaturePad" class="signature-pad" aria-label="Sign here / Firme aqui"></canvas>`}
    <div class="action-row section-gap">
      ${signed ? "" : `<button id="savePriorSignature" class="primary-action" type="button">${t("Save signature", "Guardar firma")}</button>
        <button id="clearPriorSignature" class="secondary-action" type="button">${t("Clear", "Borrar")}</button>`}
      <button id="closePriorSignature" class="secondary-action" type="button">${signed ? t("Close", "Cerrar") : t("Cancel", "Cancelar")}</button>
    </div>`;
  $("closePriorSignature").addEventListener("click", () => dialog.close());
  dialog.showModal();
  if (signed) return;
  bindSignaturePad("priorSignaturePad", "clearPriorSignature", 1);
  $("savePriorSignature").addEventListener("click", () => {
    if (!signaturePadHasInk("priorSignaturePad")) return showToast("Sign before saving. / Firme antes de guardar.");
    if (state.companyCode !== company || state.auth?.uid !== user || state.selectedArea !== department) return;
    if (!savePriorSignature(recordId, $("priorSignaturePad").toDataURL("image/png"))) return;
    dialog.close();
    render();
    showToast("Signature saved. / Firma guardada.");
  });
}

const trainingCertificateTextSections = [
  ["completion", "Training completion certificate", "Certificado de capacitacion completada"],
  ["prior", "Prior training certificate", "Certificado de capacitacion previa"]
];

function trainingCertificateTopic(value) {
  const key = String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (["bender", "press-brake", "bender-press-brake", "bending-machine", "bending-machines"].includes(key)) return "rebar-bender";
  if (["crane", "crane-operator", "crane-operator-competency"].includes(key)) return "overhead-crane";
  if (["skytrak", "telehandler"].includes(key)) return "skytrak-telehandler";
  if (key === "general") return "";
  const template = competencyTemplates.find((entry) => entry.title.toLowerCase() === String(value || "").trim().toLowerCase());
  return template && template.equipment.toLowerCase() !== template.title.toLowerCase()
    ? trainingCertificateTopic(template.equipment) : key === "forklift-operator" ? "forklift" : key;
}

function trainingCompletionCertificateTopic(result) {
  return trainingCertificateTopic(result.equipment) || trainingCertificateTopic(result.courseTitle || result.title);
}

function trainingCertificateTopics() {
  const topics = new Map();
  const add = (label) => {
    const key = trainingCertificateTopic(label);
    if (key && !topics.has(key)) topics.set(key, label.trim());
  };
  machineBadgeCatalog.forEach((badge) => add(badge.title));
  competencyTemplates.forEach((template) => add(template.equipment));
  for (const entry of [...(state.trainingCourses || []), ...(state.trainingResults || [])]) {
    const key = trainingCompletionCertificateTopic(entry);
    if (key && !topics.has(key)) topics.set(key, trainingCertificateTopic(entry.equipment) ? entry.equipment.trim() : String(entry.courseTitle || entry.title).trim());
  }
  (state.people || []).forEach((person) => (person.manualBadges || []).forEach((record) => add(record.title)));
  Object.entries(state.trainingCertificateText?.byTopic || {}).forEach(([key, entry]) => {
    if (!topics.has(key)) topics.set(key, entry.label || key);
  });
  return new Map([...topics].sort((a, b) => a[1].localeCompare(b[1])));
}

function trainingCertificateTextFor(kind, topic) {
  const settings = state.trainingCertificateText;
  const topics = settings?.byTopic || {};
  return (topic && Object.hasOwn(topics, topic) ? topics[topic]?.[kind] : undefined) ?? settings?.[kind];
}

function renderTrainingCertificateTextSettings() {
  const topic = state.selectedTrainingCertificateTopic || "";
  return `<form id="trainingCertificateTextForm" class="section-gap">
    <h3>${t("Certificate memo or disclaimer", "Nota o aviso del certificado")}</h3>
    <label class="section-gap">${t("Certificate type", "Tipo de certificado")}
      <select name="topic" id="trainingCertificateTopicSelect">
        <option value="">Default / Predeterminado</option>
        ${[...trainingCertificateTopics()].map(([key, label]) => `<option value="${escapeHtml(key)}" ${key === topic ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}
      </select>
    </label>
    ${trainingCertificateTextSections.map(([key, en, es]) => `
      <section class="section-gap">
        <h4>${t(en, es)}</h4>
        <div class="form-grid">
          <label>${t("Footer in English", "Texto al pie en ingles")}<textarea name="${key}-en" rows="4" maxlength="1000">${escapeHtml(trainingCertificateTextFor(key, topic)?.en || "")}</textarea></label>
          <label>${t("Footer in Spanish", "Texto al pie en espanol")}<textarea name="${key}-es" rows="4" maxlength="1000">${escapeHtml(trainingCertificateTextFor(key, topic)?.es || "")}</textarea></label>
        </div>
      </section>`).join("")}
    <button class="primary-action section-gap" type="submit">${t("Save certificate text", "Guardar texto del certificado")}</button>
    ${topic && Object.hasOwn(state.trainingCertificateText?.byTopic || {}, topic) ? `<button class="secondary-action section-gap" id="resetTrainingCertificateTopic" type="button">${t("Use default text", "Usar texto predeterminado")}</button>` : ""}
  </form>`;
}

function saveTrainingCertificateText(event) {
  event.preventDefault();
  if (!canManageTrainingResources()) return;
  const data = new FormData(event.currentTarget);
  const topic = String(data.get("topic") || "");
  const label = topic && trainingCertificateTopics().get(topic);
  if (topic && !label) return;
  const read = (key) => String(data.get(key) || "").trim().slice(0, 1000);
  const text = Object.fromEntries(trainingCertificateTextSections.map(([key]) =>
    [key, { en: read(`${key}-en`), es: read(`${key}-es`) }]));
  const settings = state.trainingCertificateText || {};
  state.trainingCertificateText = topic
    ? { ...settings, byTopic: { ...settings.byTopic, [topic]: { label, ...text } } }
    : { ...settings, ...text };
  logActivity("Training certificate text updated", { certificateType: label || "Default" });
  saveState();
  render();
  showToast("Certificate text saved. / Texto del certificado guardado.");
}

function renderTrainingCertificateFooter(kind, topic) {
  const text = trainingCertificateTextFor(kind, topic);
  return ["en", "es"].map((lang) => {
    const value = typeof text?.[lang] === "string" ? text[lang].trim() : "";
    return value ? `<p lang="${lang}" style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(value)}</p>` : "";
  }).join("");
}

function renderTrainingCertificateLogos(brand) {
  const logo = (path, label) => `<img src="${escapeHtml(new URL(path, window.location.href).href)}" alt="${escapeHtml(label)}" />`;
  if (String(state.companyCode || "").toUpperCase() !== "VALOR") {
    return `<div class="certificate-logo-single">${logo(brand.logo, brand.name)}</div>`;
  }
  return `<div class="certificate-corner-logos">
    ${logo("./assets/certificate-reliable-rebar.png", "Reliable Re-Bar")}
    ${logo("./assets/certificate-valor-steel.png", "Valor Steel")}
  </div>`;
}

function printPriorTrainingCertificate(employeeIndex, recordId) {
  if (!canReviewTrainingResults()) return;
  const person = priorTrainingRoster()[employeeIndex];
  const record = person?.manualBadges?.find((entry) => entry.id === recordId);
  if (!record) return;
  const brand = currentCompanyPrintBrand();
  const heading = record.kind === "training" ? "Certificate of Training Completion" : "Certificate of Competency Evaluation";
  const headingEs = record.kind === "training" ? "Certificado de capacitacion completada" : "Certificado de evaluacion de competencia";
  writePrintDocument(heading, `
    <section class="box">
      <header>${renderTrainingCertificateLogos(brand)}<p class="sub">${escapeHtml(brand.name)}</p></header>
      <p class="sub">Verified prior record / Registro previo verificado</p>
      <h1>${heading}</h1><h2 lang="es">${headingEs}</h2>
      <h2>${escapeHtml(person.name)}</h2>
      <p><strong>${escapeHtml(record.title || record.badgeId)}</strong></p>
      <dl class="grid">
        <div><dt>Original completion or evaluation date / Fecha original</dt><dd>${escapeHtml(record.qualificationDate || "")}</dd></div>
        <div><dt>Instructor or evaluator / Instructor o evaluador</dt><dd>${escapeHtml(record.evaluator || "")}</dd></div>
        <div><dt>Department / Departamento</dt><dd>${escapeHtml(areas[person.area]?.label || "")}</dd></div>
        ${record.location ? `<div><dt>Location / Lugar</dt><dd>${escapeHtml(record.location)}</dd></div>` : ""}
        <div><dt>Recorded by / Registrado por</dt><dd>${escapeHtml(record.issuedBy || "")}</dd></div>
        <div><dt>Record entry date / Fecha de registro</dt><dd>${escapeHtml(record.issuedDate || record.issuedAt || "")}</dd></div>
      </dl>
      ${/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(record.employeeSignature || "") ? `<p><strong>Employee signature / Firma del empleado</strong><br /><img src="${escapeHtml(record.employeeSignature)}" alt="Employee signature" style="max-width:100%;max-height:90px" /><br />${escapeHtml(record.employeeSignedAt || "")}</p>` : ""}
      ${renderTrainingCertificateFooter("prior", trainingCertificateTopic(record.badgeId || record.title))}
      <small>Record ID / ID de registro: ${escapeHtml(record.id)}</small>
    </section>
  `);
}

function trainingSignatureSource(value) {
  return typeof value === "string" && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value) ? value : "";
}

function trainingDepartmentLabel(result) {
  return result.departmentId && result.departmentName || "Unassigned / Sin asignar";
}

function trainingExportRows(records, scope) {
  return records.filter(r => scope === "unassigned" ? !r.departmentId : r.departmentId === scope);
}

function trainingExportScopes(records, active) {
  const groups = new Map();
  for (const record of records) {
    const id = record.departmentId || "unassigned";
    if (!groups.has(id)) groups.set(id, {id, label: trainingDepartmentLabel(record), count: 0});
    groups.get(id).count++;
  }
  const rank = id => id === active ? 0 : id === "unassigned" ? 1 : 2;
  return [...groups.values()].sort((a,b) => rank(a.id) - rank(b.id));
}

function rosterActions(records) {
  const scopes = trainingExportScopes(records, state.selectedArea);
  return `<div class="button-group no-print" role="group" aria-label="Attendance roster / Lista de asistencia">
    <label>${t("Export department", "Departamento para exportar")}
      <select id="trainingScope" ${scopes.length ? "" : "disabled"}>
        ${scopes.map(({id,label,count}) => `<option value="${escapeHtml(id)}">${escapeHtml(label)} (${count})</option>`).join("") || "<option>No records / Sin registros</option>"}
      </select>
    </label>
    ${["PDF", "CSV", "Excel"].map(format => `<button type="button" class="secondary-action" data-roster="${format}" ${scopes.length ? "" : "disabled"}>
      ${t("Roster · " + format, "Lista · " + format)}</button>`).join("")}
  </div>`;
}

function rosterFields(result, pending) {
  const accredited = !pending && result.accredited;
  const status = pending ? "Awaiting review / Por revisar" : accredited ? "Trained and competent / Capacitado y competente"
    : result.completionOnly ? "100% trained / Capacitado" : result.passed ? "Passed / Aprobado" : "Needs review / Requiere revisión";
  return [result.employeeName, result.courseTitle, result.completedAt,
    result.completionOnly || result.score == null ? "N/A" : result.score + "%", status,
    accredited ? "Accredited / Acreditado" : "Pending / Pendiente",
    accredited ? result.accreditedBy : "", accredited ? result.accreditedAt : "", trainingDepartmentLabel(result)
  ].map(value => String(value ?? ""));
}

function trainingCsvCell(value) {
  const text = String(value ?? "");
  return csvCell(/^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text);
}

async function rosterSignature(value) {
  const src = trainingSignatureSource(value);
  if (src) {
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
      return { src, label: "Signed / Firmado", ratio: image.naturalWidth / image.naturalHeight };
    } catch { /* Explicitly mark unreadable records. */ }
  }
  return { src: "", label: value ? "Unreadable / Ilegible" : "Missing / Sin firma" };
}

function rosterPrint(title, headers, rows) {
  return `<style>
    @page {size: landscape; margin: 10mm}
    table {border-collapse:collapse;width:100%;table-layout:fixed;font-size:10px}
    th,td {padding:6px;border:1px solid #bbc8d2;text-align:left;overflow-wrap:anywhere}
    th {background:#edf3f8;color:#112d46}
    th:last-child {width:16%} th:nth-child(4){width:5%}
    thead {display:table-header-group} tr {break-inside:avoid}
    img {display:block;width:100%;height:58px;object-fit:contain}
  </style>
  <h2>${escapeHtml(title)}</h2><p>${rows.length} records / registros</p>
  <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
  <tbody>${rows.map(({fields, signature}) => `<tr>
    ${fields.map(value => `<td>${escapeHtml(value || "—")}</td>`).join("")}
    <td>${signature.src ? `<img src="${signature.src}" alt="Signature / Firma">` : signature.label}</td>
  </tr>`).join("")}</tbody></table>`;
}

function loadRosterExcel() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "./vendor/exceljs-4.4.0.min.js";
    script.onload = () => resolve(window.ExcelJS);
    script.onerror = reject;
    document.head.append(script);
  });
}

async function rosterWorkbook(title, headers, rows) {
  const Excel = await loadRosterExcel();
  const book = new Excel.Workbook();
  const sheet = book.addWorksheet("Roster", {views:[{state:"frozen", ySplit:2}]});
  sheet.columns = [24,32,24,13,26,22,22,24,26,32].map(width => ({width}));
  sheet.mergeCells("A1:J1");
  sheet.getCell("A1").value = title;
  sheet.addRow(headers);
  for (const n of [1,2]) {
    const row = sheet.getRow(n);
    row.height = 30;
    row.eachCell(cell => {
      cell.font = {bold:true,color:{argb:"FFFFFFFF"}};
      cell.fill = {type:"pattern",pattern:"solid",fgColor:{argb:n === 1 ? "FF102C44" : "FF206080"}};
      cell.alignment = {vertical:"middle",wrapText:true};
    });
  }
  for (const {fields, signature} of rows) {
    const row = sheet.addRow([...fields, signature.src ? "" : signature.label]);
    row.height = 66;
    row.eachCell(cell => { cell.alignment = {vertical:"middle",wrapText:true}; });
    if (signature.src) {
      const id = book.addImage({base64:signature.src,extension:"png"});
      const width = Math.min(188, 66 * signature.ratio);
      // Two-cell anchors work across readers. Native offsets are in EMUs (9525 per pixel).
      const anchor = (x, y) => ({nativeCol:9, nativeRow:row.number - 1,
        nativeColOff:Math.round(x * 9525), nativeRowOff:Math.round(y * 9525)});
      const height = width / signature.ratio;
      sheet.addImage(id, {tl:anchor(6, 44 - height / 2),
        br:anchor(6 + width, 44 + height / 2), editAs:"oneCell"});
    }
  }
  return book.xlsx.writeBuffer();
}

function bindRoster(container, results, pending) {
  const company = state.companyCode;
  const uid = state.auth?.uid;
  const allowed = () => container.isConnected && state.auth && state.auth.uid === uid &&
    state.companyCode === company && canReviewTrainingResults();
  container.querySelectorAll("[data-roster]").forEach(button => {
    button.onclick = async () => {
      if (!allowed() || !results.length || button.disabled) return;
      const scope = container.querySelector("#trainingScope").value;
      const selected = trainingExportRows(results, scope);
      if (!selected.length) return showToast("No records for this department / Sin registros para este departamento");
      const format = button.dataset.roster;
      const page = format === "PDF" ? window.open("", "_blank") : null;
      if (format === "PDF" && !page) return showToast("Allow popups / Permita ventanas emergentes");
      const title = (pending ? "Pending submissions / Envíos pendientes" : "Training attendance & certification / Asistencia y certificación") + " · " + company;
      const filename = "training-" + (pending ? "pending" : "roster") + "-" + scope + "-" + new Date().toISOString().slice(0,10);
      const headers = ["Employee / Empleado","Course / Curso","Completed / Completado","Score / Nota","Status / Estado",
        "Accreditation / Acreditación","Accredited by / Acreditado por","Accredited at / Fecha de acreditación","Department / Departamento","Signature / Firma"];
      button.disabled = true;
      try {
        const rows = [];
        for (const result of selected) {
          rows.push({fields:rosterFields(result,pending),signature:await rosterSignature(result.signature)});
        }
        if (!allowed()) return page?.close();
        if (page) writePrintDocument(title, rosterPrint(title,headers,rows),page);
        else if (format === "CSV") {
          const values = rows.map(({fields, signature}) => [...fields,signature.label]);
          downloadFile(filename + ".csv", "\uFEFF" + [headers,...values].map(row => row.map(trainingCsvCell).join(",")).join("\r\n"));
        } else {
          const buffer = await rosterWorkbook(title,headers,rows);
          if (allowed()) downloadFile(filename + ".xlsx",buffer,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        }
      } catch {
        page?.close();
        showToast("Export failed. Retry. / No se pudo exportar. Reintente.");
      } finally { button.disabled = false; }
    };
  });
}

function printTrainingResultCertificate(resultId) {
  if (!canReviewTrainingResults()) return;
  const result = (state.trainingResults || []).find((entry) => entry.id === resultId);
  if (!result?.accredited) return;
  const brand = currentCompanyPrintBrand();
  const fields = [
    ["Completed / Completado", dateOnly(result.completedAt)],
    ["Department / Departamento", trainingDepartmentLabel(result)],
    ["Instructor / Instructor", result.instructorName],
    ["Company / Compania", result.companyName],
    ["Equipment or topic / Equipo o tema", result.equipment],
    ["Location / Lugar", result.location],
    ["Training status / Estado de capacitacion", "Trained and competent / Capacitado y competente"],
    ["Accredited by / Acreditado por", result.accreditedBy],
    ["Accreditation date / Fecha de acreditacion", dateOnly(result.accreditedAt)]
  ];
  writePrintDocument("Certificate of Training Completion", `
    <section class="box" style="border-color:#ad8127;padding:28px;break-inside:avoid">
      <header style="text-align:center">
        ${renderTrainingCertificateLogos(brand)}
        <p class="sub">${escapeHtml(brand.name)}</p>
        <h1>Certificate of Training Completion</h1><h2 lang="es">Certificado de capacitacion completada</h2>
        <p>Presented to / Otorgado a</p>
        <h2>${escapeHtml(result.employeeName)}</h2>
        <p><strong>${escapeHtml(result.courseTitle)}</strong></p>
      </header>
      <dl class="grid">${fields.filter(([, value]) => value).map(([label, value]) => `<div><dt><strong>${label}</strong></dt><dd style="margin:0">${escapeHtml(value)}</dd></div>`).join("")}</dl>
      <div style="break-inside:avoid"><strong>Employee signature / Firma del empleado</strong>
        ${trainingSignatureSource(result.signature) ? `<img style="display:block;max-height:72px;max-width:240px" src="${trainingSignatureSource(result.signature)}" alt="Signature / Firma">` : " — Unavailable / No disponible"}
      </div>
      ${renderTrainingCertificateFooter("completion", trainingCompletionCertificateTopic(result))}
      <small>Record ID / ID de registro: ${escapeHtml(result.id)}</small>
    </section>
  `);
}

function renderTrainingResults() {
  const results = state.trainingResults || [];
  const canEdit = canAccreditTraining();
  return `
    <div class="training-results section-gap">
      <div class="split">
        <h3>Training results<span class="es">Resultados de capacitacion</span></h3>
        <div class="button-group no-print">
          ${canAccreditTraining() ? `<button class="secondary-action" data-training-tab="prior" type="button">${t("Record prior training", "Registrar capacitacion previa")}</button>` : ""}
          ${rosterActions(results)}
          <button class="primary-action" id="exportTrainingCsv" type="button" ${results.length ? "" : "disabled"}>Detailed CSV<span class="es">CSV detallado</span></button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Employee</th><th>Instructor</th><th>Company</th><th>Course</th><th>Machine / topic</th><th>Score</th><th>Status</th><th>Accreditation</th><th>Completed</th><th>Actions</th></tr></thead>
          <tbody>
            ${results.length ? results.slice(0, 50).map((result) => `
              <tr>
                <td>${escapeHtml(result.employeeName)}<div class="sub">${escapeHtml(trainingDepartmentLabel(result))}</div></td>
                <td>${escapeHtml(result.instructorName || "")}</td>
                <td>${escapeHtml(result.companyName || "")}</td>
                <td>${escapeHtml(result.courseTitle)}</td>
                <td>${escapeHtml(result.equipment || "")}</td>
                <td>${result.completionOnly ? "N/A" : `${escapeHtml(result.score)}%`}</td>
                <td>${result.accredited ? t("Trained and competent", "Capacitado y competente") : result.completionOnly ? t("100% trained", "100% capacitado") : result.passed ? "Passed" : "Needs review"}</td>
                <td>${result.accredited ? `Accredited by ${escapeHtml(result.accreditedBy || "Safety")}<span class="es">Acreditado</span>` : `Pending<span class="es">Pendiente</span>`}</td>
                <td>${escapeHtml(result.completedAt)}</td>
                <td><div class="button-group">${result.accredited ? `<button class="secondary-action table-action" data-training-certificate="${escapeHtml(result.id)}" type="button">${t("Certificate / PDF", "Certificado / PDF")}</button>` : canAccreditTraining() ? `<button class="primary-action table-action" data-accredit-training="${escapeHtml(result.id)}" type="button">Accredit<span class="es">Acreditar</span></button>` : ""}
                  ${canEdit ? `<button class="secondary-action table-action no-print" data-edit-training-result="${escapeHtml(result.id)}" type="button">${t("Edit details", "Editar detalles")}</button>
                    <button class="danger-action table-action no-print" data-delete-training-result="${escapeHtml(result.id)}" type="button">${t("Delete result", "Borrar resultado")}</button>` : ""}</div></td>
              </tr>
            `).join("") : `<tr><td colspan="10">No training results yet.</td></tr>`}
          </tbody>
        </table>
      </div>
      ${canEdit ? '<dialog id="trainingResultEditDialog" class="training-result-edit-dialog" aria-labelledby="trainingResultEditHeading"></dialog>' : ""}
    </div>
  `;
}

function accreditedTrainingBadges(employeeName) {
  return (state.trainingResults || [])
    .filter((result) => result.employeeName === employeeName && result.accredited)
    .sort((a, b) => (b.accreditedAt || b.completedAt || "").localeCompare(a.accreditedAt || a.completedAt || ""))
    .map((result) => ({
      id: result.id,
      title: result.courseTitle,
      equipment: result.equipment || "",
      accreditedAt: result.accreditedAt,
      accreditedBy: result.accreditedBy,
      source: "training"
    }));
}

function machineBadgeFor(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (!normalized) return null;
  return machineBadgeCatalog.find((badge) => badge.id === normalized || badge.title.toLowerCase() === normalized || badge.matches.some((match) => normalized.includes(match))) || null;
}

function employeeBadges(person) {
  if (!person) return [];
  const trainingBadges = accreditedTrainingBadges(person.name).map((badge) => {
    const catalogBadge = machineBadgeFor(badge.equipment) || machineBadgeFor(badge.title);
    return {
      ...badge,
      badgeId: catalogBadge?.id || "",
      title: catalogBadge?.title || badge.title,
      image: catalogBadge?.image || "",
      qualificationDate: badge.accreditedAt || "",
      evaluator: badge.accreditedBy || "Safety"
    };
  });
  const manualBadges = (person.manualBadges || []).map((badge) => {
    const catalogBadge = machineBadgeCatalog.find((entry) => entry.id === badge.badgeId);
    return {
      ...badge,
      title: catalogBadge?.title || badge.title || badge.badgeId,
      image: catalogBadge?.image || "",
      source: "manual"
    };
  });
  return [...trainingBadges, ...manualBadges].sort((a, b) => String(b.qualificationDate || b.accreditedAt || "").localeCompare(String(a.qualificationDate || a.accreditedAt || "")));
}

function renderEmployeeBadgeCards(person, canManageManual = false) {
  const badges = employeeBadges(person);
  if (!badges.length) return `<span class="empty-state">No accredited training yet.<span class="es">Todavia no hay capacitacion acreditada.</span></span>`;
  return badges.map((badge) => `
    <article class="training-badge ${badge.image ? "visual-badge" : ""}">
      ${badge.image ? `<img src="${asset(badge.image)}" alt="${escapeHtml(badge.title)} badge" />` : ""}
      <span>${escapeHtml(badge.title)}</span>
      <small>${escapeHtml(badge.qualificationDate || badge.accreditedAt || "")}</small>
      <small>${badge.source === "manual" ? (badge.kind === "training" ? "Verified prior training / Capacitacion previa verificada" : "Verified prior evaluation / Evaluacion previa verificada") : "CrewForge assessment / Evaluacion CrewForge"}</small>
      ${badge.evaluator ? `<small>Evaluator / Evaluador: ${escapeHtml(badge.evaluator)}</small>` : ""}
      ${badge.note ? `<small>Note / Nota: ${escapeHtml(badge.note)}</small>` : ""}
      ${canManageManual && badge.source === "manual" ? `<button class="danger-action badge-remove" type="button" onclick="removeManualEmployeeBadge('${escapeHtml(person.name)}', '${escapeHtml(badge.id)}')">${t("Remove", "Quitar")}</button>` : ""}
    </article>
  `).join("");
}

function trainingShareUrl(courseId) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("training", courseId);
  url.hash = "";
  return url.toString();
}

function trainingTemplateType(template) {
  if (template?.id === "custom-competency") return "Custom";
  return template?.category === "Machine operator" ? "Machine competency" : "Safety training";
}

function trainingTemplateDefaults(template) {
  return {
    trainingTitle: template.title,
    trainingEquipment: template.equipment,
    trainingType: trainingTemplateType(template),
    trainingRole: template.role || "",
    trainingDescription: template.description
  };
}

function loadTrainingTemplate(event) {
  const select = event.currentTarget;
  const previous = competencyTemplates.find(({ id }) => id === state.selectedTrainingTemplate) || competencyTemplates[0];
  const template = competencyTemplates.find(({ id }) => id === select.value);
  if (!template || template === previous) return;
  if (Object.entries(trainingTemplateDefaults(previous)).some(([id, value]) => $(id).value !== value) &&
    !confirm("Replace edited template fields? / Reemplazar los campos editados de la plantilla?")) {
    select.value = previous.id;
    return;
  }
  for (const [id, value] of Object.entries(trainingTemplateDefaults(template))) $(id).value = value;
  $("trainingRubricPreview").innerHTML = renderCompetencyRubric(template.rubric);
  state.selectedTrainingTemplate = template.id;
}

const trainingBucket = "crewforge-training";
const trainingFileTypes = new Map([
  ["pdf", "application/pdf"], ["ppt", "application/vnd.ms-powerpoint"],
  ["pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  ["doc", "application/msword"], ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ["mp4", "video/mp4"], ["mov", "video/quicktime"], ["png", "image/png"],
  ["jpg", "image/jpeg"], ["jpeg", "image/jpeg"], ["webp", "image/webp"]
]);

async function uploadTrainingAttachments(files, companyCode) {
  if (!files.length) return [];
  if (!cloud || !navigator.onLine || !/^[A-Z0-9-]+$/.test(companyCode)) {
    throw new Error("Connect and sign in to upload training files. / Conectese e inicie sesion para subir archivos.");
  }
  const prepared = files.map((file) => {
    const extension = file.name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase();
    const mime = trainingFileTypes.get(extension);
    if (!mime) throw new Error("Unsupported training file type. / Tipo de archivo no admitido.");
    const id = crypto.randomUUID();
    return { file, metadata: { id, name: file.name, size: file.size, mime, storagePath: `${companyCode}/${id}.${extension}` } };
  });
  const bucket = cloud.storage.from(trainingBucket);
  const uploaded = [];
  try {
    for (const { file, metadata } of prepared) {
      const { error } = await bucket.upload(metadata.storagePath, file, { contentType: metadata.mime, upsert: false });
      if (error) throw error;
      uploaded.push(metadata);
    }
    return uploaded;
  } catch (error) {
    try { await removeTrainingUploads(uploaded); } catch (cleanupError) {
      console.warn("Training upload cleanup failed.", cleanupError);
    }
    throw error;
  }
}

async function removeTrainingUploads(files) {
  const paths = files.map((file) => file.storagePath).filter(Boolean);
  if (!paths.length) return;
  const { error } = await cloud.storage.from(trainingBucket).remove(paths);
  if (error) throw error;
}

async function saveTrainingCourse() {
  if (!canManageTrainingResources()) {
    showToast("Only Safety can upload training resources");
    return;
  }
  const title = $("trainingTitle")?.value.trim() || "";
  if (!title) {
    showToast("Training title required");
    return;
  }
  const job = jobById($("trainingJob")?.value || "");
  const template = competencyTemplates.find((entry) => entry.id === ($("trainingTemplate")?.value || state.selectedTrainingTemplate)) || null;
  const course = {
    id: `training-${Date.now()}`,
    area: state.selectedArea || "all",
    templateId: template?.id || "",
    libraryCategory: $("trainingCategory")?.value || "",
    trainingType: $("trainingType")?.value || "Training",
    equipment: $("trainingEquipment")?.value.trim() || template?.equipment || "",
    role: $("trainingRole")?.value.trim() || template?.role || "",
    title,
    description: $("trainingDescription")?.value.trim() || "",
    jobId: job?.id || "",
    jobName: job?.name || "General",
    files: [],
    rubric: template?.rubric || [],
    evaluationChecklist: template?.evaluationChecklist || [],
    questions: (template?.questions || []).map(normalizeTrainingQuestion),
    createdBy: actorName(),
    createdAt: timestamp()
  };
  const companyCode = state.companyCode;
  const userId = state.auth?.uid;
  const button = $("saveTrainingCourse");
  if (!button || button.disabled) return;
  button.disabled = true;
  let files;
  try {
    files = await uploadTrainingAttachments(Array.from($("trainingFiles")?.files || []), companyCode);
  } catch (error) {
    const oversized = String(error?.statusCode || error?.status) === "413";
    return showToast(oversized ? "File exceeds the cloud storage limit. / El archivo supera el limite de almacenamiento." : error?.message || "Training upload failed. / No se pudo subir el archivo.");
  } finally {
    button.disabled = false;
  }
  if (state.companyCode !== companyCode || state.auth?.uid !== userId || !canManageTrainingResources()) return;
  course.files = files;
  const previous = {
    trainingCourses: state.trainingCourses,
    selectedTrainingCourse: state.selectedTrainingCourse,
    selectedTrainingTab: state.selectedTrainingTab,
    activityLog: [...(state.activityLog || [])]
  };
  state.trainingCourses = [course, ...(state.trainingCourses || [])];
  state.selectedTrainingCourse = "";
  state.selectedTrainingTab = "library";
  logActivity("Training course created", { title: course.title, area: area().label, files: files.length });
  try {
    saveState();
  } catch (error) {
    Object.assign(state, previous);
    try { await removeTrainingUploads(files); } catch (cleanupError) {
      console.warn("Training upload cleanup failed.", cleanupError);
    }
    if (error?.name !== "QuotaExceededError") throw error;
    return showToast("Training not saved: this device's offline storage is full. Your form is still open. / No se guardo: el almacenamiento local esta lleno. El formulario sigue abierto.");
  }
  publishTrainingShare(course, companyCode);
  render();
  showToast("Training saved");
}

function selectTrainingCourse(courseId) {
  state.selectedTrainingCourse = state.selectedTrainingCourse === courseId ? "" : courseId;
  state.selectedTrainingTab = "library";
  render();
  if (state.selectedTrainingCourse) $("openTrainingCourse")?.focus();
}

function trainingShareRecord(course) {
  const { questions, ...rest } = course || {};
  return rest;
}

async function publishTrainingShare(course, companyCode) {
  if (!cloud || !course?.id) return "No connection to publish the link.";
  try {
    const { error } = await cloud.from("training_shares").upsert({
      id: course.id,
      company_code: String(companyCode || state.companyCode || "").toUpperCase(),
      course: trainingShareRecord(course),
      updated_at: new Date().toISOString()
    });
    if (error) { console.warn("Could not publish training share.", error); return error.message || "Publish rejected."; }
    return "";
  } catch (error) {
    console.warn("Could not publish training share.", error);
    return String(error?.message || error);
  }
}

async function copyTrainingLink(courseId) {
  const course = (state.trainingCourses || []).find((entry) => entry.id === courseId);
  if (course) {
    const shareError = await publishTrainingShare(course, state.companyCode);
    if (shareError) showToast("Link copied, but publishing for outside workers failed: " + shareError);
    else showToast("Training published for workers.");
  }
  const link = trainingShareUrl(courseId);
  try {
    await navigator.clipboard.writeText(link);
    showToast("Training link copied");
  } catch {
    window.prompt("Copy training link", link);
  }
}

function writePrintDocument(title, body, page = window.open("", "_blank", "width=820,height=920")) {
  if (!page) {
    showToast("Allow popups to print this sheet");
    return;
  }
  page.document.open();
  page.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #111827; margin: 28px; line-height: 1.35; }
          h1, h2, h3 { margin: 0 0 8px; }
          .sub { color: #4b5563; font-weight: 700; }
          .box { border: 2px solid #9aa7b1; border-radius: 8px; padding: 14px; margin: 14px 0; }
          .certificate-corner-logos { display: flex; justify-content: space-between; align-items: center; break-inside: avoid; }
          .certificate-corner-logos img { display: block; height: auto; }
          .certificate-corner-logos img:first-child { width: min(15%, 150px); }
          .certificate-corner-logos img:last-child { width: min(23%, 230px); }
          .certificate-logo-single img { max-width: min(100%, 210px); max-height: 100px; }
          .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
          .line { border-bottom: 1px solid #111827; min-height: 30px; margin-top: 8px; }
          .link { overflow-wrap: anywhere; font-weight: 700; }
          .training-share-qr { width: min(100%, 260px); break-inside: avoid; }
          .training-share-qr svg { display: block; width: 100%; height: auto; }
          ol { padding-left: 24px; }
          li { margin: 16px 0; break-inside: avoid; }
          .option { margin: 7px 0 0 18px; }
          button { margin-bottom: 16px; padding: 10px 14px; font-weight: 700; }
          @media print { button { display: none; } body { margin: 18px; } }
        </style>
      </head>
      <body>
        <button onclick="window.print()">Print / Imprimir</button>
        ${body}
      </body>
    </html>
  `);
  page.document.close();
}

async function showTrainingAccess(courseId) {
  const course = (state.trainingCourses || []).find((entry) => entry.id === courseId);
  if (!course) return;
  // Open within the click gesture so browsers allow the preview.
  const page = window.open("", "_blank", "width=820,height=920");
  if (!page) return showToast("Allow popups to show the training QR code. / Permita ventanas emergentes para ver el codigo QR.");
  page.document.body.textContent = "Publishing worker link... / Publicando enlace...";
  const error = await publishTrainingShare(course, state.companyCode);
  if (page.closed) return;
  if (error) {
    page.document.body.textContent = "Could not publish the QR link. / No se pudo publicar el enlace QR. " + error;
    return;
  }
  const link = trainingShareUrl(courseId);
  let qrMarkup = "";
  try {
    const svg = await TrainingQRCode.toString(link, { margin: 4, errorCorrectionLevel: "M" });
    qrMarkup = `<div class="training-share-qr" role="img" aria-label="Training QR code / Codigo QR de capacitacion">${svg}</div>`;
  } catch (error) {
    console.warn("Could not generate training QR code.", error);
    qrMarkup = "<p>QR code unavailable. Use the link below. / Codigo QR no disponible. Use el enlace abajo.</p>";
  }
  if (page.closed) return;
  writePrintDocument(`Training access - ${course.title}`, `
    <main>
    <h1>${escapeHtml(course.title)}</h1>
    <div class="box">
      ${qrMarkup}
      <p>Scan with your phone camera or open the link. No account needed.<br />Escanee con la camara de su telefono o abra el enlace. No necesita una cuenta.</p>
      <p><a class="link" href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
    </div>
    </main>
  `, page);
}

async function deleteTrainingCourse(courseId) {
  if (!canManageTrainingResources()) {
    showToast("Only Safety can delete training resources");
    return;
  }
  const course = (state.trainingCourses || []).find((entry) => entry.id === courseId);
  if (!course) return;
  if (!confirm(`Delete training "${course.title}" and its results?`)) return;
  const companyCode = state.companyCode;
  const storedFiles = (course.files || []).filter((file) => file.storagePath);
  if (storedFiles.length) {
    if (!cloud || !navigator.onLine) return showToast("Connect to delete this training and its files.");
    try { await removeTrainingUploads(storedFiles); } catch {
      return showToast("Training files could not be deleted. The course was kept.");
    }
    if (state.companyCode !== companyCode || !canManageTrainingResources()) return;
  }
  state.trainingCourses = (state.trainingCourses || []).filter((entry) => entry.id !== courseId);
  state.trainingResults = (state.trainingResults || []).filter((entry) => entry.courseId !== courseId);
  if (state.selectedTrainingCourse === courseId) state.selectedTrainingCourse = "";
  logActivity("Training course deleted", { title: course.title });
  saveState();
  render();
  showToast("Training deleted");
}

function submitTrainingResult() {
  const button = $("submitTrainingResult");
  const courseId = button?.dataset.courseId || publicTrainingId;
  const course = (state.trainingCourses || []).find((entry) => entry.id === courseId) || publicTrainingCourse;
  if (!course) return;
  const employeeName = trainingSelectedName("trainingEmployeeName");
  const instructorName = trainingSelectedName("trainingInstructorName");
  const departmentId = $("trainingDepartment")?.value;
  const department = visibleAreaEntries().find(([id]) => id === departmentId)?.[1];
  if (!department) return showToast("Choose your department / Seleccione su departamento");
  const companyName = $("trainingCompanyName")?.value.trim() || "";
  const location = trainingCompanyAddresses.get(companyName) || "";
  const signature = $("trainingSignaturePreview")?.getAttribute("src") || "";
  if (!employeeName || !instructorName || !companyName || !location || !signature) {
    showToast("Employee, instructor, company, location, and signature required");
    return;
  }
  const stageResponses = Array.from(document.querySelectorAll("[data-competency-stage]")).map((select) => ({
    id: select.dataset.competencyStage,
    status: select.value,
    note: document.querySelector(`[data-competency-stage-note="${select.dataset.competencyStage}"]`)?.value.trim() || ""
  }));
  const evaluationChecklist = button?.dataset.publicTraining === "true" ? [] : trainingEvaluationChecklistForCourse(course);
  const evaluationResponses = collectTrainingEvaluationResponses(evaluationChecklist);
  const result = {
    id: `training-result-${Date.now()}`,
    courseId: course.id,
    courseTitle: course.title,
    employeeName,
    instructorName,
    companyName,
    departmentId,
    departmentName: department.label,
    location,
    signature,
    equipment: course.equipment || "",
    role: course.role || "",
    score: null,
    passed: false,
    completionOnly: true,
    accredited: false,
    accreditedBy: "",
    accreditedAt: "",
    answers: [],
    stageResponses,
    evaluationResponses,
    completedAt: timestamp(),
    createdBy: button?.dataset.publicTraining === "true" ? employeeName : actorName()
  };
  if (button?.dataset.publicTraining === "true") {
    const companyCode = String(publicTrainingCompanyCode || state.companyCode || "").toUpperCase();
    const failed = () => {
      button.disabled = false;
      showToast("Could not send your completion. Check your connection and retry. / No se pudo enviar. Revise su conexion e intente de nuevo.");
    };
    button.disabled = true;
    cloud.from("training_submissions").insert({
      id: crypto.randomUUID(),
      company_code: companyCode,
      training_id: course.id,
      submission: result
    }).then(({ error }) => {
      if (error) return failed();
      publicTrainingSubmitted = true;
      renderPublicTraining();
    }).catch(failed);
    return;
  }
  state.trainingResults = [result, ...(state.trainingResults || [])];
  logActivity("Signed training completed", { course: course.title, employee: employeeName });
  saveState();
  showToast("100% trained. Signed completion saved. / 100% capacitado. Registro firmado guardado.");
  if (publicTrainingId) renderPublicTraining();
  else render();
}

function openTrainingTab(tab) {
  const allowed = trainingTabs(canManageTrainingResources(), canReviewTrainingResults());
  if (!allowed.some(({ id }) => id === tab)) return;
  const certificateForm = $("trainingCertificateTextForm");
  if (tab !== state.selectedTrainingTab && certificateForm?.dataset.dirty &&
    !confirm("Discard unsaved certificate text? / Desechar cambios sin guardar?")) return;
  if (tab === state.selectedTrainingTab) return;
  state.selectedTrainingTab = tab;
  render();
}

function bindTrainingEvents(publicMode = false) {
  if (!publicMode && $("librarySearch")) bindLibraryGroups();
  const certificateForm = $("trainingCertificateTextForm");
  certificateForm?.addEventListener("submit", saveTrainingCertificateText);
  certificateForm?.addEventListener("input", (event) => {
    if (event.target.matches("textarea")) certificateForm.dataset.dirty = "true";
  });
  $("trainingCertificateTopicSelect")?.addEventListener("change", (event) => {
    if (certificateForm.dataset.dirty && !confirm("Discard unsaved certificate text? / Desechar cambios sin guardar?")) {
      event.target.value = state.selectedTrainingCertificateTopic || "";
      return;
    }
    state.selectedTrainingCertificateTopic = event.target.value;
    render();
  });
  $("resetTrainingCertificateTopic")?.addEventListener("click", () => {
    const topic = state.selectedTrainingCertificateTopic;
    if (!canManageTrainingResources() || !topic || !confirm("Use the default text for this certificate type? / Usar el texto predeterminado?")) return;
    delete state.trainingCertificateText.byTopic[topic];
    logActivity("Training certificate text reset", { certificateType: topic });
    saveState();
    render();
  });
  ["trainingEmployeeName", "trainingInstructorName"].forEach((id) => {
    const select = $(id);
    const field = $(`${id}ManualField`);
    if (!select || !field) return;
    select.addEventListener("change", () => {
      field.hidden = select.value !== "__manual__";
      if (!field.hidden) $(`${id}Manual`)?.focus();
    });
  });
  const company = $("trainingCompanyName");
  const location = $("trainingLocation");
  if (company && location) {
    const fillAddress = () => { location.value = trainingCompanyAddresses.get(company.value) || ""; };
    company.addEventListener("change", fillAddress);
    fillAddress();
  }
  document.querySelectorAll("[data-training-certificate]").forEach((button) => {
    button.addEventListener("click", () => printTrainingResultCertificate(button.dataset.trainingCertificate));
  });
  document.querySelectorAll("[data-delete-training-result]").forEach((button) => {
    button.addEventListener("click", () => deleteTrainingResult(button.dataset.deleteTrainingResult));
  });
  document.querySelectorAll("[data-edit-training-result]").forEach((button) => {
    button.addEventListener("click", () => openTrainingResultEdit(button.dataset.editTrainingResult));
  });
  $("priorTrainingForm")?.addEventListener("submit", recordPriorTraining);
  $("cancelPriorTrainingEdit")?.addEventListener("click", () => render());
  document.querySelectorAll("[data-edit-prior]").forEach((button) => button.addEventListener("click", () => editPriorTraining(button.dataset.editPrior)));
  document.querySelectorAll("[data-delete-prior]").forEach((button) => button.addEventListener("click", () => deletePriorTraining(button.dataset.deletePrior)));
  document.querySelectorAll("[data-prior-signature]").forEach((button) => {
    button.addEventListener("click", () => openPriorSignature(button.dataset.priorSignature));
  });
  document.querySelectorAll("[data-prior-certificate]").forEach((button) => {
    button.addEventListener("click", () => printPriorTrainingCertificate(Number(button.dataset.priorEmployee), button.dataset.priorCertificate));
  });
  document.querySelectorAll("[data-training-tab]").forEach((button) => {
    button.addEventListener("click", () => openTrainingTab(button.dataset.trainingTab || "library"));
  });
  if ($("trainingTemplate")) $("trainingTemplate").addEventListener("change", loadTrainingTemplate);
  if ($("saveTrainingCourse")) $("saveTrainingCourse").addEventListener("click", saveTrainingCourse);
  if ($("submitTrainingResult")) $("submitTrainingResult").addEventListener("click", submitTrainingResult);
  if ($("exportTrainingCsv")) {
    $("exportTrainingCsv").addEventListener("click", exportTrainingCsv);
    bindRoster($("exportTrainingCsv").closest(".training-results"), state.trainingResults || [], false);
  }
  if (!publicMode) document.querySelectorAll("[data-edit-training-course]").forEach((button) => {
    button.addEventListener("click", () => openTrainingCourseEditor(button.dataset.editTrainingCourse));
  });
  document.querySelectorAll("[data-select-training]").forEach((button) => {
    button.addEventListener("click", () => selectTrainingCourse(button.dataset.selectTraining));
  });
  document.querySelectorAll("[data-copy-training]").forEach((button) => {
    button.addEventListener("click", () => copyTrainingLink(button.dataset.copyTraining));
  });
  document.querySelectorAll("[data-qr-training]").forEach((button) => {
    button.addEventListener("click", () => showTrainingAccess(button.dataset.qrTraining));
  });
  document.querySelectorAll("[data-delete-training]").forEach((button) => {
    button.addEventListener("click", () => deleteTrainingCourse(button.dataset.deleteTraining));
  });
  document.querySelectorAll("[data-training-file]").forEach((button) => {
    button.addEventListener("click", () => openTrainingAttachment(button.dataset.trainingFile, button.dataset.fileId, publicMode));
  });
  document.querySelectorAll("[data-delete-training-file]").forEach((button) => {
    button.addEventListener("click", () => deleteTrainingFile(button.dataset.deleteTrainingFile, button.dataset.fileId));
  });
  document.querySelectorAll("[data-accredit-training]").forEach((button) => {
    button.addEventListener("click", () => accreditTrainingResult(button.dataset.accreditTraining));
  });
  bindTrainingSubmissions();
  bindTrainingSignature();
  if (publicMode) return;
}

async function openTrainingAttachment(courseId, fileId, publicMode = false) {
  const course = publicMode ? getPublicTrainingCourse() : state.trainingCourses?.find((entry) => entry.id === courseId);
  if (course?.id !== courseId) return;
  const file = course?.files?.find((entry) => entry.id === fileId);
  const unavailable = "Training file unavailable. Ask Safety to check the attachment. / Archivo no disponible. Consulte con Seguridad.";
  if (!file?.storagePath) {
    if (!/^data:[^,;]*;base64,/i.test(file?.dataUrl || "")) return showToast(unavailable);
    const link = document.createElement("a");
    link.href = file.dataUrl;
    link.download = file.name || "training-resource";
    link.click();
    return;
  }
  if (!cloud || !navigator.onLine) return showToast("Connect to open this training file. / Conectese para abrir el archivo.");
  const popup = window.open("", "_blank");
  if (!popup) return showToast("Allow popups to open this training file.");
  popup.opener = null;
  try {
    const download = /^(application\/vnd\.|application\/msword)/.test(file.mime) ? file.name : false;
    const { data, error } = await cloud.storage.from(trainingBucket).createSignedUrl(file.storagePath, 3600, { download });
    if (error || !data?.signedUrl) throw error || new Error("Missing training file link");
    popup.location.replace(data.signedUrl);
  } catch {
    popup.close();
    showToast(unavailable);
  }
}

async function deleteTrainingFile(courseId, fileId) {
  if (!canManageTrainingResources()) {
    showToast("Only Safety can delete training resources");
    return;
  }
  const companyCode = state.companyCode;
  const course = state.trainingCourses?.find((entry) => entry.id === courseId);
  const file = course?.files?.find((entry) => entry.id === fileId);
  if (!file?.storagePath) return deleteRecordFile("trainingCourses", courseId, fileId);
  if (!cloud || !navigator.onLine) return showToast("Connect to delete this training file.");
  if (!confirm(`Delete ${file.name}?`)) return;
  try { await removeTrainingUploads([file]); } catch {
    return showToast("Training file could not be deleted.");
  }
  if (state.companyCode !== companyCode || !canManageTrainingResources()) return;
  const current = state.trainingCourses?.find((entry) => entry.id === courseId);
  if (!current) return;
  current.files = current.files.filter((entry) => entry.id !== fileId);
  logActivity("Training attachment deleted", { title: current.title, field: file.name });
  saveState();
  render();
  showToast("Attachment deleted");
}

function openTrainingResultEdit(resultId) {
  if (!canAccreditTraining()) return;
  const dialog = $("trainingResultEditDialog");
  const result = (state.trainingResults || []).find((entry) => entry.id === resultId);
  if (!dialog || !result) return;
  const completedParsed = new Date(result.completedAt);
  const completedDate = isNaN(completedParsed.getTime())
    ? ""
    : `${completedParsed.getFullYear()}-${String(completedParsed.getMonth() + 1).padStart(2, "0")}-${String(completedParsed.getDate()).padStart(2, "0")}`;
  const accreditedParsed = new Date(result.accreditedAt);
  const accreditedDate = isNaN(accreditedParsed.getTime())
    ? ""
    : `${accreditedParsed.getFullYear()}-${String(accreditedParsed.getMonth() + 1).padStart(2, "0")}-${String(accreditedParsed.getDate()).padStart(2, "0")}`;
  dialog.innerHTML = `
    <form id="trainingResultEditForm">
      <h3 id="trainingResultEditHeading">${t("Edit training details", "Editar detalles de capacitacion")}</h3>
      <label>${t("Employee name", "Nombre del empleado")}<input name="employeeName" value="${escapeHtml(result.employeeName || "")}" required autofocus /></label>
      <label>${t("Instructor name", "Nombre del instructor")}<input name="instructorName" value="${escapeHtml(result.instructorName || "")}" /></label>
      <label>${t("Company name", "Nombre de la compania")}<input name="companyName" value="${escapeHtml(result.companyName || "")}" /></label>
      <label>${t("Date", "Fecha")}<input type="date" name="completedDate" value="${completedDate}" /></label>
      <label>${t("Accreditation date", "Fecha de acreditacion")}<input type="date" name="accreditedDate" value="${accreditedDate}" /></label>
      <p id="trainingResultEditError" role="alert" hidden></p>
      <div class="action-row section-gap">
        <button class="primary-action" type="submit">${t("Save details", "Guardar detalles")}</button>
        <button class="secondary-action" id="cancelTrainingResultEdit" type="button">${t("Cancel", "Cancelar")}</button>
      </div>
    </form>`;
  $("cancelTrainingResultEdit").addEventListener("click", () => dialog.close());
  $("trainingResultEditForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const error = updateTrainingResultDetails(resultId, new FormData(event.currentTarget));
    if (error) {
      const message = $("trainingResultEditError");
      message.textContent = error;
      message.hidden = false;
      return;
    }
    dialog.close();
    render();
  });
  dialog.showModal();
}

function updateTrainingResultDetails(resultId, fields) {
  if (!canAccreditTraining()) return "Only Safety can edit training results. / Solo Seguridad puede editar los resultados.";
  const results = state.trainingResults || [];
  const result = results.find((entry) => entry.id === resultId);
  if (!result) return "Training result no longer exists. / El resultado ya no existe.";
  const details = Object.fromEntries(["employeeName", "instructorName", "companyName"]
    .map((key) => [key, String(fields.get(key) || "").trim()]));
  if (!details.employeeName) return "Employee name is required. / Se requiere el nombre del empleado.";
  const dateInput = String(fields.get("completedDate") || "").trim();
  if (dateInput) {
    const [y, m, d] = dateInput.split("-").map(Number);
    const parsed = new Date(y, (m || 1) - 1, d || 1);
    if (!isNaN(parsed.getTime())) {
      details.completedAt = parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
  }
  const accreditedInput = String(fields.get("accreditedDate") || "").trim();
  if (accreditedInput && result.accreditedAt) {
    const [y, m, d] = accreditedInput.split("-").map(Number);
    const parsed = new Date(y, (m || 1) - 1, d || 1);
    if (!isNaN(parsed.getTime())) {
      details.accreditedAt = parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
  }
  const changes = Object.keys(details).filter((key) => details[key] !== (result[key] || ""));
  if (!changes.length) return "";
  const corrected = { ...result, ...details };
  const activityLog = [...(state.activityLog || [])];
  state.trainingResults = results.map((entry) => entry === result ? corrected : entry);
  logActivity("Training result details corrected", { recordId: resultId, course: result.courseTitle, employee: corrected.employeeName, fields: changes.join(", ") });
  try {
    saveState();
  } catch (error) {
    state.trainingResults = results;
    state.activityLog = activityLog;
    console.warn("Training result correction could not be saved.", error);
    return "Could not save the correction. / No se pudo guardar la correccion.";
  }
  showToast("Training details updated. / Detalles de capacitacion actualizados.");
  return "";
}

function deleteTrainingResult(resultId) {
  if (!canAccreditTraining()) return;
  const result = (state.trainingResults || []).find((entry) => entry.id === resultId);
  if (!result) return;
  const details = `${result.employeeName} / ${result.courseTitle} / ${result.completedAt || ""}`;
  const warning = result.accredited
    ? "\nThis also removes its badge and ability to print a certificate from CrewForge.\nEsto tambien elimina su insignia y la opcion de imprimir el certificado."
    : "";
  if (!confirm(`Delete this result? / Borrar este resultado?\n${details}${warning}`)) return;
  const previous = {
    trainingResults: state.trainingResults,
    deletedTrainingResultIds: state.deletedTrainingResultIds,
    activityLog: [...(state.activityLog || [])]
  };
  applyTrainingResultDeletions(state, [resultId]);
  logActivity("Training result deleted", { recordId: resultId, course: result.courseTitle, employee: result.employeeName });
  try {
    saveState();
  } catch (error) {
    Object.assign(state, previous);
    console.warn("Training result deletion could not be saved.", error);
    return showToast("Could not save the deletion. The result was kept. / No se pudo guardar. Se conservo el resultado.");
  }
  render();
  showToast("Training result deleted / Resultado eliminado");
}

let trainingSubmissionsCache = [];

function renderTrainingSubmissions() {
  if (!canReviewTrainingResults()) return "";
  return `<section class="panel">
    <div class="split">
      <h2>${t("Worker training submissions", "Envios de capacitacion")}</h2>
      <button class="secondary-action" id="refreshTrainingSubmissions" type="button">${t("Refresh", "Actualizar")}</button>
    </div>
    <p class="sub">${t("Signed completions sent through training links. Accredit to issue the certificate.", "Capacitaciones firmadas enviadas por los enlaces. Acredite para emitir el certificado.")}</p>
    <div id="trainingSubmissionsResults" class="section-gap" aria-live="polite">${t("Loading\u2026", "Cargando\u2026")}</div>
  </section>`;
}

function trainingSubmissionCard(sub) {
  const s = sub.submission || {};
  return `<article class="document-card section-gap">
    <div>
      <h3>${escapeHtml(s.employeeName || "")}</h3>
      <p class="sub">${escapeHtml(s.courseTitle || "")} &middot; ${escapeHtml(s.companyName || "")} &middot; ${escapeHtml(dateOnly(s.completedAt) || "")}</p>
      <p class="sub">${escapeHtml(trainingDepartmentLabel(s))}</p>
      ${s.instructorName ? `<p class="sub">${t("Trainer", "Instructor")}: ${escapeHtml(s.instructorName)}</p>` : ""}
      ${s.signature ? `<img src="${escapeHtml(s.signature)}" alt="signature" style="max-height:60px;border:1px solid var(--line);border-radius:6px;background:#fff" />` : ""}
    </div>
    <div class="document-actions">
      ${canAccreditTraining() ? `<button class="primary-action table-action" data-accredit-submission="${escapeHtml(sub.id)}" type="button">${t("Accredit", "Acreditar")}</button>` : ""}
      <button class="secondary-action table-action" data-dismiss-submission="${escapeHtml(sub.id)}" type="button">${t("Dismiss", "Descartar")}</button>
    </div>
  </article>`;
}

function bindTrainingSubmissions() {
  const output = $("trainingSubmissionsResults");
  if (!output || !canReviewTrainingResults()) return;
  const company = String(state.companyCode || "").toUpperCase();
  const reload = async () => {
    if (!cloud) { output.textContent = t("Connect to review submissions.", "Conectese para revisar los envios."); return; }
    output.textContent = t("Loading\u2026", "Cargando\u2026");
    const { data, error } = await cloud.from("training_submissions").select("*").eq("company_code", company).is("reviewed_at", null).order("received_at", { ascending: false });
    if (error) { output.textContent = t("Could not load submissions.", "No se pudieron cargar los envios."); return; }
    if (!output.isConnected || company !== String(state.companyCode || "").toUpperCase() || !canReviewTrainingResults()) return;
    trainingSubmissionsCache = data || [];
    output.innerHTML = trainingSubmissionsCache.length
      ? rosterActions(trainingSubmissionsCache.map(entry => entry.submission || {})) + trainingSubmissionsCache.map(trainingSubmissionCard).join("")
      : `<p class="empty-state">${t("No pending submissions.", "No hay envios pendientes.")}</p>`;
    bindRoster(output, trainingSubmissionsCache.map(entry => entry.submission || {}), true);
  };
  $("refreshTrainingSubmissions")?.addEventListener("click", reload);
  output.addEventListener("click", (event) => {
    const acc = event.target.closest("[data-accredit-submission]");
    const dis = event.target.closest("[data-dismiss-submission]");
    if (acc) return acceptTrainingSubmission(acc.dataset.accreditSubmission);
    if (dis) return dismissTrainingSubmission(dis.dataset.dismissSubmission);
  });
  reload();
}

async function acceptTrainingSubmission(id) {
  if (!canAccreditTraining()) return showToast("Only Safety can accredit training");
  const sub = (trainingSubmissionsCache || []).find((entry) => entry.id === id);
  if (!sub) return;
  if (!confirm("Confirm that you have verified this employee is trained and competent for this topic or equipment. / Confirme que verifico la capacitacion y competencia del empleado.")) return;
  const payload = sub.submission || {};
  const result = {
    ...payload,
    id: `training-result-${Date.now()}`,
    accredited: true,
    accreditedBy: actorName(),
    accreditedAt: timestamp(),
    sourceSubmissionId: sub.id
  };
  state.trainingResults = [result, ...(state.trainingResults || [])];
  logActivity("Training accredited from worker submission", { course: payload.courseTitle, employee: payload.employeeName });
  saveState();
  try {
    await cloud.from("training_submissions").update({ reviewed_at: new Date().toISOString(), reviewed_by: state.auth?.uid }).eq("id", sub.id);
  } catch (error) {
    console.warn("Could not mark submission reviewed.", error);
  }
  render();
  showToast(`${payload.employeeName || "Training"} accredited`);
}

async function dismissTrainingSubmission(id) {
  if (!canReviewTrainingResults()) return;
  if (!confirm("Dismiss this submission? / \u00bfDescartar este envio?")) return;
  try {
    await cloud.from("training_submissions").update({ reviewed_at: new Date().toISOString(), reviewed_by: state.auth?.uid }).eq("id", id);
  } catch (error) {
    console.warn("Could not dismiss submission.", error);
  }
  render();
}

function accreditTrainingResult(resultId) {
  if (!canAccreditTraining()) {
    showToast("Only Safety can accredit training");
    return;
  }
  const result = (state.trainingResults || []).find((entry) => entry.id === resultId);
  if (!result || result.accredited) return;
  if (!confirm("Confirm that you have verified this employee is trained and competent for this topic or equipment. / Confirme que verifico la capacitacion y competencia del empleado para este tema o equipo.")) return;
  result.accredited = true;
  result.accreditedBy = actorName();
  result.accreditedAt = timestamp();
  logActivity("Training accredited", { course: result.courseTitle, employee: result.employeeName });
  saveState();
  render();
  showToast(`${result.employeeName} training accredited`);
}

function bindTrainingSignature() {
  const dialog = $("trainingSignatureDialog");
  if (!dialog) return;
  const trigger = $("openTrainingSignature");
  const preview = $("trainingSignaturePreview");
  const error = $("trainingSignatureError");
  let bound = false;
  trigger.addEventListener("click", () => {
    error.hidden = true;
    dialog.showModal();
    if (!bound) {
      bindSignaturePad("trainingSignaturePad", "clearTrainingSignature", 1);
      bound = true;
    }
    $("clearTrainingSignature").click();
  });
  $("trainingSignaturePad").addEventListener("pointerdown", () => { error.hidden = true; });
  $("cancelTrainingSignature").addEventListener("click", () => dialog.close());
  $("doneTrainingSignature").addEventListener("click", () => {
    if (!signaturePadHasInk("trainingSignaturePad")) {
      error.hidden = false;
      return;
    }
    preview.src = $("trainingSignaturePad").toDataURL("image/png");
    preview.hidden = false;
    $("trainingSignatureAction").innerHTML = t("Replace signature", "Reemplazar firma");
    dialog.close();
  });
}

function signaturePadHasInk(canvasId) {
  const canvas = $(canvasId);
  if (!canvas) return false;
  return canvas.dataset.hasInk === "true";
}

function bindSignaturePad(canvasId, clearButtonId, maxScale = Infinity) {
  const canvas = $(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let drawing = false;
  let last = null;
  let drawingWidth;
  let drawingHeight;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    drawingWidth = Math.max(1, canvas.clientWidth);
    drawingHeight = Math.max(1, canvas.clientHeight);
    const scale = Math.min(window.devicePixelRatio || 1, maxScale);
    const existing = canvas.dataset.hasInk === "true" ? canvas.toDataURL("image/png") : "";
    canvas.width = Math.max(1, Math.floor(drawingWidth * scale));
    canvas.height = Math.max(1, Math.floor(drawingHeight * scale));
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#0f172a";
    if (existing) {
      const image = new Image();
      image.onload = () => ctx.drawImage(image, 0, 0, rect.width, rect.height);
      image.src = existing;
    }
  };
  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    // Map the resized display back to the existing bitmap without clearing the signature.
    return {
      x: (event.clientX - rect.left - canvas.clientLeft) * drawingWidth / Math.max(1, canvas.clientWidth),
      y: (event.clientY - rect.top - canvas.clientTop) * drawingHeight / Math.max(1, canvas.clientHeight)
    };
  };
  const start = (event) => {
    drawing = true;
    last = point(event);
    canvas.setPointerCapture?.(event.pointerId);
  };
  const move = (event) => {
    if (!drawing || !last) return;
    event.preventDefault();
    const next = point(event);
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
    last = next;
    canvas.dataset.hasInk = "true";
  };
  const end = () => {
    drawing = false;
    last = null;
  };
  resize();
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  $(clearButtonId)?.addEventListener("click", () => {
    ctx.clearRect(0, 0, drawingWidth + 1, drawingHeight + 1);
    canvas.dataset.hasInk = "false";
  });
}

let publicTrainingCourse = null;
let publicTrainingCompanyCode = "";
let publicTrainingLoading = false;
let publicTrainingTried = false;
let publicTrainingSubmitted = false;

async function loadPublicTrainingShare() {
  if (!cloud || publicTrainingLoading || publicTrainingTried || !publicTrainingId) return;
  publicTrainingLoading = true;
  publicTrainingTried = true;
  renderPublicTraining();
  try {
    const { data } = await cloud.from("training_shares").select("course, company_code").eq("id", publicTrainingId).maybeSingle();
    if (data?.course) {
      publicTrainingCourse = data.course;
      publicTrainingCompanyCode = data.company_code || "";
    }
  } catch (error) {
    console.warn("Could not load the shared training.", error);
  }
  publicTrainingLoading = false;
  renderPublicTraining();
}

function publicTrainingBody(course) {
  if (publicTrainingSubmitted) {
    return `<div class="notice">${t("Thank you. Your signed completion was sent to Safety.", "Gracias. Su registro firmado fue enviado a Seguridad.")}</div>`;
  }
  if (course) return renderTrainingRunner(course, true);
  if (publicTrainingLoading) return `<p class="sub">${t("Loading training\u2026", "Cargando capacitacion\u2026")}</p>`;
  return `<div class="notice">Training course not found. Ask Safety/Admin for a fresh link.<span class="es">No se encontro la capacitacion.</span></div>`;
}

function getPublicTrainingCourse() {
  return state.trainingCourses?.find((entry) => entry.id === publicTrainingId) || publicTrainingCourse;
}

function renderPublicTraining() {
  const course = getPublicTrainingCourse();
  $("app").innerHTML = `
    <main class="login-screen public-training-screen">
      <section class="login-card public-training-card">
        ${renderSyncBanner()}
        <div class="login-logo-stack">
          <img class="login-icon" src="${asset("./assets/crewforge-app-icon.png")}" alt="CrewForge icon" />
          <img class="login-wordmark" src="${asset("./assets/crewforge-logo-lockup.png")}" alt="CrewForge" />
        </div>
        <div class="eyebrow">Public Training<span class="es">Capacitacion publica</span></div>
        ${publicTrainingBody(course)}
      </section>
    </main>
  `;
  if (course && !publicTrainingSubmitted) bindTrainingEvents(true);
  if (!course && !publicTrainingLoading && !publicTrainingTried && !publicTrainingSubmitted) loadPublicTrainingShare();
}

function trailerTotals() {
  const planner = state.bundlePlanner;
  const job = currentBundleJob();
  const totals = Object.fromEntries(planner.trailers.map((trailer) => [trailer, { weight: 0, count: 0 }]));
  let unassignedWeight = 0;
  let unassignedCount = 0;
  (job?.bundles || []).forEach((bundle) => {
    if (bundle.trailer && totals[bundle.trailer]) {
      totals[bundle.trailer].weight += Number(bundle.weight) || 0;
      totals[bundle.trailer].count += 1;
    } else {
      unassignedWeight += Number(bundle.weight) || 0;
      unassignedCount += 1;
    }
  });
  return { totals, unassignedWeight, unassignedCount };
}

function trailerBundles(job, trailerCode) {
  return (job?.bundles || []).filter((bundle) => bundle.trailer === trailerCode);
}

function trailerReadyForSignoff(job, trailerCode) {
  const bundles = trailerBundles(job, trailerCode);
  return Boolean(bundles.length) && bundles.every((bundle) => bundle.process?.loaded);
}

function trailerProcessCounts(job, trailerCode) {
  const bundles = trailerBundles(job, trailerCode);
  return {
    loaded: bundles.filter((bundle) => bundle.process?.loaded).length,
    shipped: bundles.filter((bundle) => bundle.process?.shipped).length,
    total: bundles.length
  };
}

function trailerSignoff(job, trailerCode) {
  return job?.trailerSignoffs?.[trailerCode] || null;
}

function trailerShippingStatus(job, trailerCode) {
  const bundles = trailerBundles(job, trailerCode);
  const signoff = trailerSignoff(job, trailerCode);
  if (!bundles.length) return "No assigned codes";
  if (signoff) return `Signed off by ${signoff.by}`;
  if (trailerReadyForSignoff(job, trailerCode)) return "Ready for sign-off";
  return "Needs loaded checks";
}

function bundlePlannerTotals() {
  const planner = state.bundlePlanner;
  const bundles = currentBundleJob()?.bundles || [];
  const totalWeight = bundles.reduce((sum, bundle) => sum + (Number(bundle.weight) || 0), 0);
  const assignedWeight = bundles.reduce((sum, bundle) => sum + (bundle.trailer ? Number(bundle.weight) || 0 : 0), 0);
  const overLimitCount = Object.values(trailerTotals().totals).filter((trailer) => trailer.weight > planner.maxTrailerWeight).length;
  const processCounts = Object.fromEntries(fabricationProcessSteps.map(([key]) => [key, 0]));
  let rejectedPieces = 0;
  bundles.forEach((bundle) => {
    fabricationProcessSteps.forEach(([key]) => {
      if (bundle.process?.[key]) processCounts[key] += 1;
    });
    rejectedPieces += Number(bundle.rejectedPieces) || 0;
  });
  return {
    totalWeight,
    assignedWeight,
    remainingWeight: Math.max(totalWeight - assignedWeight, 0),
    overLimitCount,
    minimumTrailers: planner.maxTrailerWeight ? Math.ceil(totalWeight / planner.maxTrailerWeight) : 0,
    processCounts,
    rejectedPieces
  };
}

function bundleCurrentStatus(bundle) {
  const latest = fabricationProcessSteps
    .slice()
    .reverse()
    .find(([key]) => bundle.process?.[key]);
  return latest ? latest[1] : bundle.status || "Planned";
}

function bundleCurrentStatusKey(bundle) {
  const latest = fabricationProcessSteps
    .slice()
    .reverse()
    .find(([key]) => bundle.process?.[key]);
  return latest ? latest[0] : "";
}

function setBundleStatusStep(bundle, stepKey) {
  bundle.process = {};
  if (!stepKey) {
    bundle.status = "Planned";
    return;
  }
  const targetIndex = fabricationProcessSteps.findIndex(([key]) => key === stepKey);
  fabricationProcessSteps.forEach(([key], index) => {
    bundle.process[key] = index <= targetIndex;
  });
  bundle.status = bundleCurrentStatus(bundle);
}

function bundleQuantity(bundle) {
  return Number(bundle?.pieces) || 0;
}

function bundleUnitWeight(bundle) {
  const quantity = bundleQuantity(bundle);
  return quantity ? (Number(bundle?.weight) || 0) / quantity : 0;
}

function bundleCompletedWeight(bundle) {
  return (Number(bundle?.completedQty) || 0) * bundleUnitWeight(bundle);
}

function bundleCompletionPct(bundle) {
  const quantity = bundleQuantity(bundle);
  return quantity ? Math.min(100, Math.round(((Number(bundle?.completedQty) || 0) / quantity) * 100)) : 0;
}

function bundleMatchesScan(bundle, query) {
  if (!query) return false;
  const value = query.trim().toLowerCase();
  return [bundle.scanCode, bundle.tag, bundle.controlCode, bundle.description]
    .filter(Boolean)
    .some((field) => String(field).toLowerCase().includes(value));
}

function currentBundleJob() {
  const planner = state.bundlePlanner;
  return planner.jobs?.find((job) => job.id === planner.selectedJobId) || planner.jobs?.[0] || null;
}

function currentBundleSections() {
  return currentBundleJob()?.bundles || [];
}

function currentBundleSection() {
  const sections = currentBundleSections();
  return sections.find((bundle) => bundle.id === state.bundlePlanner.selectedSectionId) || sections[0] || null;
}

function syncBundlePlannerFromJob(job) {
  if (!job) return;
  state.bundlePlanner.jobName = job.jobName || "";
  state.bundlePlanner.customer = job.customer || "";
  state.bundlePlanner.jobNumber = job.jobNumber || "";
  state.bundlePlanner.detailer = job.detailer || "";
  state.bundlePlanner.packageType = job.packageType || "";
  state.bundlePlanner.source = job.source || "";
  state.bundlePlanner.imports = job.imports || [];
  state.bundlePlanner.analysis = job.analysis || null;
  state.bundlePlanner.bundles = job.bundles || [];
  state.bundlePlanner.trailerSignoffs = job.trailerSignoffs || {};
}

function bundleJobTotals(job) {
  const bundles = job?.bundles || [];
  const totalWeight = bundles.reduce((sum, bundle) => sum + (Number(bundle.weight) || 0), 0);
  const fabricated = bundles.filter((bundle) => bundle.process?.fabricated).length;
  const shipped = bundles.filter((bundle) => bundle.process?.shipped).length;
  const itemCount = bundles.reduce((sum, bundle) => sum + (bundle.items?.length || 0), 0);
  return { totalWeight, fabricated, shipped, itemCount };
}

function bundlePanelIsOpen(panelId, fallback = false) {
  const openPanels = state.bundlePlanner.openPanels || {};
  return Object.prototype.hasOwnProperty.call(openPanels, panelId) ? openPanels[panelId] : fallback;
}

function renderBundlePanel(panelId, title, titleEs, body, options = {}) {
  const isOpen = bundlePanelIsOpen(panelId, Boolean(options.open));
  const summary = options.summary || "";
  const badge = options.badge ? `<span class="tag">${options.badge}</span>` : "";
  return `
    <div class="planner-section collapsible-section ${isOpen ? "is-open" : "is-collapsed"} section-gap" data-panel="${panelId}">
      <button class="planner-section-toggle" data-toggle-bundle-panel="${panelId}" type="button" aria-expanded="${isOpen ? "true" : "false"}">
        <span>
          <strong>${title}</strong>
          <span class="es">${titleEs}</span>
          ${summary ? `<small>${summary}</small>` : ""}
        </span>
        <span class="toggle-mark">${isOpen ? "Close" : "Open"}<span class="es">${isOpen ? "Cerrar" : "Abrir"}</span></span>
      </button>
      ${badge}
      <div class="planner-section-body">${body}</div>
    </div>
  `;
}

function toggleBundlePanel(panelId) {
  state.bundlePlanner.openPanels = state.bundlePlanner.openPanels || {};
  state.bundlePlanner.openPanels[panelId] = !bundlePanelIsOpen(panelId);
  saveState();
  render();
}

function renderBundleSummaryBar(totals, trailerData, bundles) {
  const isOpen = bundlePanelIsOpen("summary", true);
  return `
    <aside class="tracker-summary-bar ${isOpen ? "is-open" : "is-collapsed"} section-gap">
      <button class="tracker-summary-toggle" data-toggle-bundle-panel="summary" type="button" aria-expanded="${isOpen ? "true" : "false"}">
        <span>
          <strong>${t("Job Summary", "Resumen del trabajo")}</strong>
          <small>${number(totals.totalWeight)} lbs · ${bundles.length} sections · ${trailerData.unassignedCount} unassigned</small>
        </span>
        <span class="toggle-mark">${isOpen ? "Hide" : "Show"}<span class="es">${isOpen ? "Ocultar" : "Mostrar"}</span></span>
      </button>
      <div class="metric-grid tracker-summary-metrics">
        <article class="metric"><span>Total weight</span><strong>${number(totals.totalWeight)} lbs</strong><small>${bundles.length} control-code sections</small></article>
        <article class="metric"><span>Fabricated</span><strong>${totals.processCounts.fabricated || 0}</strong><small>Bundles through fabrication</small></article>
        <article class="metric"><span>QC checked</span><strong>${totals.processCounts.qc || 0}</strong><small>${number(totals.rejectedPieces)} pieces rejected</small></article>
        <article class="metric"><span>Ready to ship</span><strong>${totals.processCounts.staged || 0}</strong><small>${trailerData.unassignedCount} unassigned</small></article>
        <article class="metric ${totals.overLimitCount ? "danger-metric" : ""}"><span>Over limit</span><strong>${totals.overLimitCount}</strong><small>Trailers needing review</small></article>
      </div>
    </aside>
  `;
}

function renderTrailerDashboard(job, planner, trailerData, setupDisabled) {
  const canManage = canManageBundlePlanner();
  const statusDisabled = canUpdateBundleProductionStatus() ? "" : "disabled";
  const trailerOptions = ["", ...planner.trailers];
  const statusOptions = [{ value: "", label: "Planned" }, ...fabricationProcessSteps.map(([key, label]) => ({ value: key, label }))];
  const unassignedBundles = (job?.bundles || []).filter((bundle) => !bundle.trailer || !planner.trailers.includes(bundle.trailer));
  return `
    <div class="trailer-dashboard section-gap">
      ${planner.trailers.map((trailer) => {
        const data = trailerData.totals[trailer] || { weight: 0, count: 0 };
        const bundles = trailerBundles(job, trailer);
        const counts = trailerProcessCounts(job, trailer);
        const remaining = (Number(planner.maxTrailerWeight) || 0) - data.weight;
        const pct = planner.maxTrailerWeight ? Math.min(100, Math.round((data.weight / planner.maxTrailerWeight) * 100)) : 0;
        const signoff = trailerSignoff(job, trailer);
        const ready = trailerReadyForSignoff(job, trailer);
        return `
          <article class="trailer-dashboard-card ${remaining < 0 ? "over-limit" : ""} ${signoff ? "signed-off" : ""}">
            <header>
              <div>
                <strong>${trailer}</strong>
                <span>${data.count} codes · ${number(data.weight)} lbs</span>
              </div>
              <span class="tag">${trailerShippingStatus(job, trailer)}</span>
            </header>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <div class="trailer-meta">
              <span>${remaining >= 0 ? `${number(remaining)} lbs remaining` : `${number(Math.abs(remaining))} lbs over limit`}</span>
              <span>${counts.loaded} / ${counts.total} loaded</span>
              <span>${counts.shipped} shipped</span>
              ${signoff ? `<span>Signed ${signoff.at}</span>` : `<span>${ready ? "Ready for final check" : "Load all codes before sign-off"}</span>`}
            </div>
            <div class="table-wrap compact-table-wrap">
              <table class="trailer-code-table">
                <thead><tr><th>Code</th><th>Description</th><th>Weight</th><th>Current step</th><th>Trailer</th><th>Loaded</th></tr></thead>
                <tbody>
                  ${bundles.length ? bundles.map((bundle) => `
                    <tr>
                      <td><strong>${bundle.tag || bundle.controlCode}</strong></td>
                      <td>${bundle.description || "No description"}</td>
                      <td>${number(bundle.weight || 0)} lbs</td>
                      <td><select class="compact-select" data-bundle="${bundle.id}" data-bundle-field="statusStep" ${statusDisabled}>${setOptions(statusOptions, bundleCurrentStatusKey(bundle), (option) => option.label, (option) => option.value)}</select></td>
                      <td><select class="compact-select" data-bundle="${bundle.id}" data-bundle-field="trailer" ${setupDisabled}>${setOptions(trailerOptions, bundle.trailer || "", (option) => option || "Unassigned", (option) => option)}</select></td>
                      <td>${bundle.process?.loaded ? "Yes" : "No"}</td>
                    </tr>
                  `).join("") : `<tr><td colspan="6"><strong>No codes assigned.</strong><span class="es">No hay codigos asignados.</span></td></tr>`}
                </tbody>
              </table>
            </div>
            <div class="trailer-signoff-row">
              ${signoff ? `
                <strong>Final check signed by ${signoff.by}</strong>
                <button class="danger-action small-action" data-clear-trailer-signoff="${trailer}" type="button" ${canManage ? "" : "disabled"}>Reopen<span class="es">Reabrir</span></button>
              ` : `
                <strong>${ready ? "Ready for final sign-off" : "Waiting on loaded checks"}</strong>
                <button class="primary-action small-action" data-signoff-trailer="${trailer}" type="button" ${canManage && ready ? "" : "disabled"}>Sign off trailer<span class="es">Firmar trailer</span></button>
              `}
            </div>
          </article>
        `;
      }).join("")}
      ${trailerData.unassignedCount ? `
        <article class="trailer-dashboard-card unassigned-card">
          <header><div><strong>Unassigned</strong><span>${trailerData.unassignedCount} codes · ${number(trailerData.unassignedWeight)} lbs</span></div><span class="tag">Needs trailer code</span></header>
          <div class="table-wrap compact-table-wrap">
            <table class="trailer-code-table">
              <thead><tr><th>Code</th><th>Description</th><th>Weight</th><th>Current step</th><th>Trailer</th></tr></thead>
              <tbody>
                ${unassignedBundles.map((bundle) => `
                  <tr>
                    <td><strong>${bundle.tag || bundle.controlCode}</strong></td>
                    <td>${bundle.description || "No description"}</td>
                    <td>${number(bundle.weight || 0)} lbs</td>
                    <td><select class="compact-select" data-bundle="${bundle.id}" data-bundle-field="statusStep" ${statusDisabled}>${setOptions(statusOptions, bundleCurrentStatusKey(bundle), (option) => option.label, (option) => option.value)}</select></td>
                    <td><select class="compact-select" data-bundle="${bundle.id}" data-bundle-field="trailer" ${setupDisabled}>${setOptions(trailerOptions, bundle.trailer || "", (option) => option || "Unassigned", (option) => option)}</select></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </article>
      ` : ""}
    </div>
  `;
}

function initializeBundlePanelControls() {
  const panelIds = ["jobs", "setup", "imports", "rules", "scan", "sections", "items", "trailers", "log"];
  document.querySelectorAll(".bundle-planner > .planner-section").forEach((section, index) => {
    const panelId = panelIds[index];
    if (!panelId) return;
    const isOpen = bundlePanelIsOpen(panelId, ["jobs", "sections"].includes(panelId));
    const header = section.firstElementChild;
    section.dataset.panel = panelId;
    section.classList.add("collapsible-section");
    section.classList.toggle("is-open", isOpen);
    section.classList.toggle("is-collapsed", !isOpen);
    if (!header) return;
    header.classList.add("planner-section-toggle");
    header.setAttribute("role", "button");
    header.setAttribute("tabindex", "0");
    header.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (!header.querySelector(".toggle-mark")) {
      header.insertAdjacentHTML("beforeend", `<span class="toggle-mark">${isOpen ? "Close" : "Open"}<span class="es">${isOpen ? "Cerrar" : "Abrir"}</span></span>`);
    }
    const activate = (event) => {
      if (event.target.closest("input, select, textarea, button, label, a")) return;
      toggleBundlePanel(panelId);
    };
    header.addEventListener("click", activate);
    header.addEventListener("keydown", (event) => {
      if (!["Enter", " "].includes(event.key)) return;
      event.preventDefault();
      toggleBundlePanel(panelId);
    });
  });
}

function renderBundlePlanner() {
  const planner = state.bundlePlanner;
  const job = currentBundleJob();
  const bundles = currentBundleSections();
  const section = currentBundleSection();
  const canManage = canManageBundlePlanner();
  const canUpdateStatus = canUpdateBundleProductionStatus();
  const setupDisabled = canManage ? "" : "disabled";
  const statusDisabled = canUpdateStatus ? "" : "disabled";
  const qualityDisabled = canManage ? "" : "disabled";
  const totals = bundlePlannerTotals();
  const trailerData = trailerTotals();
  const trailerOptions = ["", ...planner.trailers];
  const scanMatch = bundles.find((bundle) => bundleMatchesScan(bundle, planner.scanCodeSearch));
  const analysis = job?.analysis || null;
  const analysisRows = analysis?.rows || [];
  const parserStatus = analysis
    ? `${analysis.status} · ${analysis.rows?.length || 0} rows · ${analysis.analyzedAt || ""}`
    : "Waiting for Analyze package";
  return `
    <section class="panel bundle-planner package-planner rebar-tracker">
      <div class="split">
        <div>
          <h2>${t("Rebar Fabrication Tracking", "Rastreo de fabricacion de varilla")}</h2>
          <p class="sub">Upload the detailer package, build the bundle/tag library, scan tags through shop steps, track quality rejects, then assign approved bundles to trailers.</p>
        </div>
        <div class="button-pair">
          <button class="secondary-action" id="showBundleJobs" type="button">${t("Jobs", "Trabajos")}</button>
          <button class="secondary-action" id="autoAssignTrailers" type="button" ${setupDisabled}>${t("Auto assign", "Auto asignar")}</button>
          <button class="primary-action" id="addTrailer" type="button" ${setupDisabled}>${t("Add trailer", "Agregar trailer")}</button>
        </div>
      </div>
      ${!canManage ? `<div class="notice section-gap">Foreman view: update production status and notes only. Admin or Quality controls imports, setup, quality rejects, and trailer assignment. <span class="es">Vista de capataz: solo actualice estado de produccion y notas.</span></div>` : ""}
      ${renderBundleSummaryBar(totals, trailerData, bundles)}

      <div class="planner-section section-gap">
        <div>
          <h3>${t("1. Fabrication jobs", "1. Trabajos de fabricacion")}</h3>
          <p class="sub">Start here: open an existing fabrication job or create a new one before importing control codes and tag rows.</p>
        </div>
        <div class="bundle-job-grid">
          ${(planner.jobs || []).map((entry) => {
            const jobTotals = bundleJobTotals(entry);
            const active = entry.id === planner.selectedJobId;
            return `
              <button class="bundle-job-card ${active ? "active" : ""}" data-bundle-job="${entry.id}" type="button">
                <strong>${entry.jobName}</strong>
                <span>${entry.jobNumber || "No job number"} · ${entry.packageType || "Package"}</span>
                <small>${number(jobTotals.totalWeight)} lbs · ${entry.bundles?.length || 0} sections · ${jobTotals.itemCount} tags/items</small>
              </button>
            `;
          }).join("")}
        </div>
        <div class="form-grid section-gap">
          <label>New job name<span class="es">Nombre nuevo</span><input id="newBundleJobName" placeholder="Project name" ${setupDisabled} /></label>
          <label>Job number<span class="es">Numero</span><input id="newBundleJobNumber" placeholder="Optional" ${setupDisabled} /></label>
          <label>Package type<span class="es">Tipo de paquete</span><input id="newBundlePackageType" placeholder="Wind farm, drilled piers, commercial" ${setupDisabled} /></label>
          <button class="primary-action form-button" id="createBundleJob" type="button" ${setupDisabled}>${t("Create job", "Crear trabajo")}</button>
        </div>
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("2. Job / package setup", "2. Configuracion del trabajo")}</h3>
          <p class="sub">These fields can stay blank during testing. Later they should come from the uploaded detailer package when possible.</p>
        </div>
        <div class="form-grid">
          <label>Job / package<span class="es">Trabajo / paquete</span><input id="bundleJobName" value="${job?.jobName || ""}" ${setupDisabled} /></label>
          <label>Customer<span class="es">Cliente</span><input id="bundleCustomer" value="${job?.customer || ""}" placeholder="Optional" ${setupDisabled} /></label>
          <label>Job number<span class="es">Numero de trabajo</span><input id="bundleJobNumber" value="${job?.jobNumber || ""}" placeholder="Optional" ${setupDisabled} /></label>
          <label>Detailer<span class="es">Detallador</span><input id="bundleDetailer" value="${job?.detailer || ""}" placeholder="Optional" ${setupDisabled} /></label>
          <label>Package type<span class="es">Tipo de paquete</span><input id="bundlePackageType" value="${job?.packageType || ""}" placeholder="Drilled piers, cages, commercial, etc." ${setupDisabled} /></label>
          <label>Source note<span class="es">Nota de origen</span><input id="bundleSource" value="${job?.source || ""}" ${setupDisabled} /></label>
        </div>
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("3. Upload / import detailer files", "3. Subir / importar archivos")}</h3>
          <p class="sub">Upload the package, analyze the detailer files, review what CrewForge found, then import the rows into the live bundle library.</p>
        </div>
        <div class="form-grid">
          <label>Detailer package files<span class="es">Archivos del detallador</span><input id="packageUploadInput" type="file" multiple accept=".zip,.xls,.xlsx,.csv,.pdf,.cad" ${setupDisabled} /></label>
          <label>Upload destination<span class="es">Destino de carga</span><input value="Future: Supabase Storage bucket detailer-packages" disabled /></label>
          <label>Parser status<span class="es">Estado del analisis</span><input value="${parserStatus}" disabled /></label>
        </div>
        <div class="analysis-actions">
          <button class="secondary-action" id="analyzePackage" type="button" ${setupDisabled}>${t("Analyze package", "Analizar paquete")}</button>
          <button class="primary-action" id="importAnalyzedRows" type="button" ${analysisRows.length && canManage ? "" : "disabled"}>${t("Import reviewed rows", "Importar filas revisadas")}</button>
        </div>
        <div class="table-wrap compact-table-wrap section-gap">
          <table>
            <thead><tr><th>File</th><th>Size</th><th>Status</th><th>Added</th><th>Actions</th></tr></thead>
            <tbody>
              ${(job?.imports || []).length
                ? job.imports.map((file) => `<tr><td><strong>${file.name}</strong></td><td>${fileSize(file.size)}</td><td>${file.status}</td><td>${file.addedAt}</td><td><button class="danger-action table-action" data-delete-package-import="${file.id}" type="button" ${setupDisabled}>Delete<span class="es">Borrar</span></button></td></tr>`).join("")
                : `<tr><td colspan="5"><strong>No uploaded package recorded yet.</strong><span class="es">Aun no hay paquete registrado.</span></td></tr>`}
            </tbody>
          </table>
        </div>
        ${analysis ? `
          <div class="analysis-panel section-gap ${analysisRows.length ? "" : "warning-panel"}">
            <div class="split">
              <div>
                <h3>${t("Extraction review", "Revision de extraccion")}</h3>
                <p class="sub">${analysis.message || "Review these rows before importing them into the bundle library."}</p>
              </div>
              <span class="tag">${analysis.source || "Trial parser"}</span>
            </div>
            ${analysisRows.length ? `
              <div class="table-wrap compact-table-wrap">
                <table class="extraction-review-table">
                  <thead>
                    <tr><th>Control code</th><th>Status</th><th>Release</th><th>Customer</th><th>Job</th><th>Job name</th><th>Description</th><th>Pieces</th><th>Weight</th><th>Scan lookup</th><th>Source</th></tr>
                  </thead>
                  <tbody>
                    ${analysisRows.map((row) => `
                      <tr>
                        <td><strong>${row.controlCode}</strong></td>
                        <td>${row.status || ""}</td>
                        <td>${row.release || ""}</td>
                        <td>${row.customer || ""}</td>
                        <td>${row.jobNumber || ""}</td>
                        <td>${row.jobName || ""}</td>
                        <td>${row.description || ""}</td>
                        <td>${number(row.pieces || 0)}</td>
                        <td>${number(row.weight || 0)} lbs</td>
                        <td><span class="tag">${row.scanCode || row.controlCode}</span></td>
                        <td>${row.source || ""}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            ` : ""}
          </div>
        ` : ""}
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("4. Bundle / tag rules", "4. Reglas de paquetes / etiquetas")}</h3>
          <p class="sub">These are placeholders for the rules that decide whether CrewForge should split a tag or keep it together.</p>
        </div>
        <div class="form-grid">
          <label>Max bundle weight<span class="es">Peso maximo de paquete</span><div class="money-input"><input id="bundleMaxBundleWeight" type="number" min="0" step="100" value="${planner.maxBundleWeight || ""}" placeholder="Optional" ${setupDisabled} /><span>lbs</span></div></label>
          <label>Max bundle length<span class="es">Largo maximo</span><input id="bundleMaxBundleLength" value="${planner.maxBundleLength || ""}" placeholder="Optional" ${setupDisabled} /></label>
          <label>Tag split rule<span class="es">Regla para dividir etiquetas</span><input id="bundleTagRule" value="${planner.tagRule || ""}" placeholder="Example: keep pier type together unless over limit" ${setupDisabled} /></label>
        </div>
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("5. Scan / lookup bundle", "5. Escanear / buscar paquete")}</h3>
          <p class="sub">For the trial, paste or type the DataMatrix/QR content from a scan. Later the phone camera scanner should fill this automatically.</p>
        </div>
        <div class="form-grid">
          <label>Scan code, tag, or control code<span class="es">Codigo escaneado, etiqueta, o codigo</span><input id="bundleScanCodeSearch" value="${planner.scanCodeSearch || ""}" placeholder="Example: 1516990001 or UTA" /></label>
          <label>Matched bundle<span class="es">Paquete encontrado</span><input id="bundleScanMatchResult" value="${scanMatch ? `${scanMatch.tag || scanMatch.controlCode} - ${bundleCurrentStatus(scanMatch)}` : "No match yet"}" disabled /></label>
          <label>Quality rejects<span class="es">Rechazos de calidad</span><input id="bundleScanRejectResult" value="${scanMatch ? `${number(scanMatch.rejectedPieces || 0)} rejected pieces` : "Scan a bundle first"}" disabled /></label>
        </div>
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("6. Control-code sections", "6. Secciones de codigo")}</h3>
          <p class="sub">These are the general lines from the detailer package. Open one to manage the separate tags/items inside it.</p>
        </div>
        <div class="form-grid">
          <label>Control code<span class="es">Codigo</span><input id="newBundleCode" placeholder="AH6" ${setupDisabled} /></label>
          <label>Description<span class="es">Descripcion</span><input id="newBundleDescription" placeholder="Optional" ${setupDisabled} /></label>
          <label>Weight<span class="es">Peso</span><div class="unit-input"><input id="newBundleWeight" type="number" min="0" step="1" placeholder="0" ${setupDisabled} /><span>lbs</span></div></label>
          <button class="primary-action form-button" id="addBundleSection" type="button" ${setupDisabled}>${t("Add section", "Agregar seccion")}</button>
        </div>
        <div class="table-wrap">
          <table class="bundle-table bundle-summary-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Weight</th>
                <th>Status</th>
                <th>Trailer</th>
                <th>Rejects</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${bundles.length
                ? bundles.map((bundle) => `
                  <tr class="${bundle.id === planner.selectedSectionId ? "selected-row" : ""}">
                    <td><strong>${bundle.tag || bundle.controlCode}</strong><span class="tag">${bundle.controlCode}</span></td>
                    <td>${bundle.description || "No description"}</td>
                    <td>${number(bundle.weight || 0)} lbs</td>
                    <td><span class="tag">${bundleCurrentStatus(bundle)}</span><small>${bundleQuantity(bundle) ? `${preciseNumber(bundle.completedQty || 0)} / ${preciseNumber(bundleQuantity(bundle))} · ${bundleCompletionPct(bundle)}%` : "Qty needed"}</small></td>
                    <td><select class="compact-select" data-bundle="${bundle.id}" data-bundle-field="trailer" ${setupDisabled}>${setOptions(trailerOptions, bundle.trailer || "", (option) => option || "Unassigned", (option) => option)}</select></td>
                    <td>${number(bundle.rejectedPieces || 0)}</td>
                    <td class="row-actions"><button class="secondary-action small-action" data-open-bundle-section="${bundle.id}" type="button">${bundle.id === planner.selectedSectionId ? "Selected" : "Open"}<span class="es">${bundle.id === planner.selectedSectionId ? "Seleccionado" : "Abrir"}</span></button><button class="danger-action small-action" data-delete-bundle-section="${bundle.id}" type="button" ${setupDisabled}>Delete<span class="es">Borrar</span></button></td>
                  </tr>
                `).join("")
                : `<tr><td colspan="7"><strong>No control-code sections yet.</strong><span class="es">Todavia no hay secciones.</span></td></tr>`}
            </tbody>
          </table>
        </div>
        ${section ? `
          <div class="bundle-section-editor section-gap">
            <div class="split">
              <div>
                <h3>${section.tag || section.controlCode} · ${bundleCurrentStatus(section)}</h3>
                <p class="sub">Update only this selected control-code section.</p>
              </div>
              <span class="tag">${number(section.weight || 0)} lbs · ${bundleCompletionPct(section)}%</span>
            </div>
            <div class="form-grid">
              <label>Description<span class="es">Descripcion</span><input data-bundle="${section.id}" data-bundle-field="description" value="${section.description || ""}" ${setupDisabled} /></label>
              <label>Scan code<span class="es">Codigo escaneado</span><input data-bundle="${section.id}" data-bundle-field="scanCode" value="${section.scanCode || ""}" placeholder="Scan value" ${setupDisabled} /></label>
              <label>Weight<span class="es">Peso</span><div class="unit-input"><input data-bundle="${section.id}" data-bundle-field="weight" type="number" min="0" step="1" value="${section.weight || 0}" ${setupDisabled} /><span>lbs</span></div></label>
              <label>Total quantity<span class="es">Cantidad total</span><input data-bundle="${section.id}" data-bundle-field="pieces" type="number" min="0" step="1" value="${section.pieces || 0}" ${setupDisabled} /></label>
              <label>Quantity completed<span class="es">Cantidad terminada</span><input data-bundle="${section.id}" data-bundle-field="completedQty" type="number" min="0" step="1" ${bundleQuantity(section) ? `max="${bundleQuantity(section)}"` : ""} value="${section.completedQty || 0}" ${statusDisabled} /></label>
              <label>Trailer<span class="es">Trailer</span><select data-bundle="${section.id}" data-bundle-field="trailer" ${setupDisabled}><option value="">Unassigned</option>${setOptions(trailerOptions.slice(1), section.trailer || "")}</select></label>
            </div>
            <div class="production-equation">
              <strong>${bundleQuantity(section) ? `${preciseNumber(bundleQuantity(section))} total x ${preciseNumber(bundleUnitWeight(section))} lbs each = ${number(section.weight || 0)} lbs` : "Enter total quantity to calculate each weight."}</strong>
              <span>${preciseNumber(section.completedQty || 0)} completed = ${number(bundleCompletedWeight(section))} lbs · ${bundleCompletionPct(section)}%</span>
            </div>
            <div class="selected-section-grid">
              <div>
                <h4>Production status<span class="es">Estado de produccion</span></h4>
                <div class="process-check-grid selected-process-grid">
                  ${fabricationProcessSteps.map(([key, label, es]) => `<label class="mini-check"><input data-bundle="${section.id}" data-bundle-field="process.${key}" type="checkbox" ${section.process?.[key] ? "checked" : ""} ${statusDisabled} /> ${label}<span class="es">${es}</span></label>`).join("")}
                </div>
              </div>
              <div>
                <h4>Quality<span class="es">Calidad</span></h4>
                <div class="quality-grid">
                  <label>Rejected<span class="es">Rechazadas</span><input data-bundle="${section.id}" data-bundle-field="rejectedPieces" type="number" min="0" step="1" value="${section.rejectedPieces || 0}" ${qualityDisabled} /></label>
                  <label>Reason<span class="es">Razon</span><select data-bundle="${section.id}" data-bundle-field="rejectReason" ${qualityDisabled}>${setOptions(qualityRejectReasons, section.rejectReason || "None")}</select></label>
                  <label>QC notes<span class="es">Notas calidad</span><input data-bundle="${section.id}" data-bundle-field="qualityNotes" value="${section.qualityNotes || ""}" placeholder="Optional" ${qualityDisabled} /></label>
                </div>
              </div>
            </div>
            <label>Notes<span class="es">Notas</span><input data-bundle="${section.id}" data-bundle-field="notes" value="${section.notes || ""}" placeholder="Optional" ${statusDisabled} /></label>
          </div>
        ` : ""}
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("7. Tags / item rows", "7. Etiquetas / partidas")}</h3>
          <p class="sub">${section ? `Editing ${section.controlCode}. Add or modify the detailed tag rows that came from bar size, shape, mark, quantity, and weight.` : "Open a control-code section first."}</p>
        </div>
        ${section ? `
          <div class="form-grid">
            <label>Item<span class="es">Partida</span><input id="newBundleItemNumber" placeholder="1" ${setupDisabled} /></label>
            <label>Qty<span class="es">Cantidad</span><input id="newBundleItemQty" type="number" min="0" step="1" placeholder="0" ${setupDisabled} /></label>
            <label>Size<span class="es">Tamano</span><input id="newBundleItemSize" placeholder="10" ${setupDisabled} /></label>
            <label>Length<span class="es">Largo</span><input id="newBundleItemLength" placeholder="30-00" ${setupDisabled} /></label>
            <label>Mark<span class="es">Marca</span><input id="newBundleItemMark" placeholder="10E104" ${setupDisabled} /></label>
            <label>Shape<span class="es">Forma</span><input id="newBundleItemShape" placeholder="4" ${setupDisabled} /></label>
            <label>Weight<span class="es">Peso</span><div class="unit-input"><input id="newBundleItemWeight" type="number" min="0" step="1" placeholder="0" ${setupDisabled} /><span>lbs</span></div></label>
            <button class="primary-action form-button" id="addBundleItem" type="button" ${setupDisabled}>${t("Add tag/item", "Agregar etiqueta")}</button>
          </div>
          <div class="table-wrap compact-table-wrap section-gap">
            <table class="bundle-item-table">
              <thead><tr><th>Item</th><th>Qty</th><th>Size</th><th>Length</th><th>Mark</th><th>Shape</th><th>Weight</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${(section.items || []).length
                  ? section.items.map((item) => `
                    <tr>
                      <td><input data-bundle-item="${item.id}" data-item-field="item" value="${item.item || ""}" ${setupDisabled} /></td>
                      <td><input data-bundle-item="${item.id}" data-item-field="qty" type="number" min="0" step="1" value="${item.qty || 0}" ${setupDisabled} /></td>
                      <td><input data-bundle-item="${item.id}" data-item-field="size" value="${item.size || ""}" ${setupDisabled} /></td>
                      <td><input data-bundle-item="${item.id}" data-item-field="length" value="${item.length || ""}" ${setupDisabled} /></td>
                      <td><input data-bundle-item="${item.id}" data-item-field="mark" value="${item.mark || ""}" ${setupDisabled} /></td>
                      <td><input data-bundle-item="${item.id}" data-item-field="shape" value="${item.shape || ""}" ${setupDisabled} /></td>
                      <td><div class="unit-input"><input data-bundle-item="${item.id}" data-item-field="weight" type="number" min="0" step="1" value="${item.weight || 0}" ${setupDisabled} /><span>lbs</span></div></td>
                      <td><select data-bundle-item="${item.id}" data-item-field="status" ${setupDisabled}>${setOptions(plannerStatuses, item.status || "Planned")}</select></td>
                      <td class="row-actions"><button class="danger-action small-action" data-delete-bundle-item="${item.id}" type="button" ${setupDisabled}>Delete<span class="es">Borrar</span></button></td>
                    </tr>
                  `).join("")
                  : `<tr><td colspan="9"><strong>No detailed tags/items yet.</strong><span class="es">Todavia no hay etiquetas detalladas.</span></td></tr>`}
              </tbody>
            </table>
          </div>
        ` : ""}
      </div>

      <div class="planner-section section-gap">
        <div class="split">
          <div>
            <h3>${t("8. Trailer / load assignment", "8. Asignacion de trailer / carga")}</h3>
            <p class="sub">Create trailer codes, assign control-code sections, verify loading, then require final sign-off before shipping.</p>
          </div>
          <label class="inline-limit">Max trailer weight<span class="es">Peso maximo por trailer</span><div class="money-input"><input id="bundleMaxWeight" type="number" min="1" step="100" value="${planner.maxTrailerWeight || 48000}" ${setupDisabled} /><span>lbs</span></div></label>
        </div>
        <div class="form-grid section-gap">
          <label>New trailer code<span class="es">Codigo de trailer</span><input id="newTrailerCode" placeholder="Trailer 6, T-001, Load A" ${setupDisabled} /></label>
          <button class="primary-action form-button" id="addTrailerFromCode" type="button" ${setupDisabled}>${t("Add trailer code", "Agregar codigo")}</button>
        </div>
        ${renderTrailerDashboard(job, planner, trailerData, setupDisabled)}
      </div>

      <div class="planner-section section-gap">
        <div>
          <h3>${t("9. Change log", "9. Registro de cambios")}</h3>
          <p class="sub">Admin, shop foremen, and quality can see who changed jobs, sections, tags, process steps, quality rejects, and trailer assignments.</p>
        </div>
        <div class="table-wrap compact-table-wrap">${activityLogTable()}</div>
      </div>
    </section>
  `;
}

function renderDashboard() {
  const sheet = currentSheet();
  const totals = productionTotals();
  const pct = totals.planned ? Math.round((totals.completed / totals.planned) * 100) : 0;
  const weeklySafety = state.safetyForms.filter((form) => form.area === state.selectedArea && form.date >= selectedWeekStart() && form.date <= state.selectedWeek).length;
  const weeklyAudits = state.fieldAudits.filter((audit) => audit.area === state.selectedArea && audit.date >= selectedWeekStart() && audit.date <= state.selectedWeek).length;
  return `
    <section class="printable-report dashboard-report">
      ${reportHeader("Dashboard", state.selectedWeek)}
      <div class="dashboard-pillars">
        <section class="dashboard-pillar pillar-safety">
          <h3>${t("Safety & Compliance", "Seguridad y cumplimiento")}</h3>
          <div class="pillar-metric"><span>Safety</span><strong>${weeklySafety}</strong><small>Records this week</small></div>
          <div class="pillar-metric"><span>Audits</span><strong>${weeklyAudits}</strong><small>Field checks this week</small></div>
        </section>
        <section class="dashboard-pillar pillar-production">
          <h3>${t("Production", "Produccion")}</h3>
          <div class="pillar-metric"><span>Production</span><strong>${pct}%</strong><small>${number(totals.completed)} of ${number(totals.planned)}</small></div>
          <div class="pillar-metric"><span>Delays</span><strong>${totals.delayed}</strong><small>Reported production delays</small></div>
        </section>
        <section class="dashboard-pillar pillar-labor">
          <h3>${t("Labor & Timesheets", "Mano de obra y horas")}</h3>
          <div class="pillar-metric"><span>Hours</span><strong>${number(totalHours(sheet))}</strong><small>Current week</small></div>
          <div class="pillar-metric"><span>Timesheet status</span><strong>${sheet.status}</strong><small>${sheet.foreman || "No foreman selected"}</small></div>
        </section>
      </div>
    <section class="panel report-panel">
      <div class="split">
        <div><h2>${t("Today at a glance", "Resumen rapido")}</h2><p class="sub">A management-friendly snapshot for the selected area.</p></div>
        <button class="secondary-action no-print" data-print="dashboard">${t("Export PDF", "Exportar PDF")}</button>
      </div>
      <div class="report-grid dashboard-section-grid section-gap">
        <section class="dashboard-data-section">
          <h3>${t("Timesheets", "Registro de horas")}</h3>
          <div class="table-wrap">${timesheetSummaryTable(sheet)}</div>
        </section>
        <section class="dashboard-data-section">
          <h3>${t("Production", "Produccion")}</h3>
          <div class="table-wrap">${productionSummaryTable()}</div>
        </section>
      </div>
    </section>
    </section>
  `;
}

function timesheetSummaryTable(sheet) {
  const showReimbursements = canManagePayrollAdjustments();
  return `
    <table>
      <thead><tr><th>Employee</th><th>Role</th><th>Total</th>${area().perDiem && canEnterMoney() ? "<th>Per diem</th>" : ""}${showReimbursements ? "<th>Reimbursement</th>" : ""}</tr></thead>
      <tbody>
        ${sheet.rows
          .map((row) => {
            const person = personByName(row.employee) || {};
            return `<tr><td><strong>${row.employee}</strong>${row.borrowed ? '<span class="tag">Borrowed</span>' : ""}</td><td>${rowRole(row)}</td><td>${rowHours(row) + Number(row.pto || 0) + Number(row.sick || 0)}</td>${area().perDiem ? `<td>${money(row.perDiem)}</td>` : ""}${showReimbursements ? `<td>${money(row.reimbursement)}</td>` : ""}</tr>`;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function productionSummaryTable() {
  return `
    <table>
      <thead><tr><th>Code / ID</th><th>Job</th><th>Amount / Part</th><th>Progress</th><th>Delay</th></tr></thead>
      <tbody>
        ${productionForArea()
          .map((item) => {
            if (item.productionMode === "foundation") {
              return `<tr><td><strong>${item.foundationId}</strong></td><td>${jobName(item.jobId)}</td><td>${item.component}</td><td>Complete</td><td>${incidentDisplayLabel(item.delay)}</td></tr>`;
            }
            if (item.productionMode === "custom") {
              return `<tr><td><strong>${item.code}</strong></td><td>${jobName(item.jobId)}</td><td>${preciseNumber(item.completedQty || 0)} ${item.unit || ""}</td><td>${preciseNumber(item.completedQty || 0)} / ${preciseNumber(item.planned || 0)} ${item.unit || ""}</td><td>${incidentDisplayLabel(item.delay)}</td></tr>`;
            }
            return `<tr><td><strong>${item.code}</strong></td><td>${jobName(item.jobId)}</td><td>${preciseNumber(item.completedQty || 0)} / ${productionQuantity(item) || "-"}</td><td>${number(completedWeight(item))} lbs</td><td>${incidentDisplayLabel(item.delay)}</td></tr>`;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function deliverablePackageLabel(value = state.deliverablePackage) {
  if (value === "production") return "Production";
  if (value === "both") return "Timesheets + Production";
  return "Timesheets";
}

function deliverableForemanLabel(value = state.deliverableForeman) {
  if (!value || value === "all") return "All foremen / crews";
  return area().mode === "crew" ? `${value} / ${crewNameForForeman(value)}` : value;
}

function deliverableDateRange() {
  const fallback = weekRangeDates(state.selectedWeek);
  const fromDate = dateInputValue(state.deliverableFromDate, fallback.start);
  const toDate = dateInputValue(state.deliverableToDate, fallback.end);
  return fromDate <= toDate ? { fromDate, toDate } : { fromDate: toDate, toDate: fromDate };
}

function deliverableSheets() {
  const { fromDate, toDate } = deliverableDateRange();
  return Object.values(state.sheets || {})
    .filter((sheet) => {
      if (sheet.area !== state.selectedArea) return false;
      if (state.deliverableForeman !== "all" && sheet.foreman !== state.deliverableForeman) return false;
      const start = sheet.weekStart || weekRangeDates(sheet.week).start;
      const end = sheet.week || addDays(start, 4);
      return rangesOverlap(start, end, fromDate, toDate);
    })
    .sort((a, b) => `${a.week}:${a.foreman}`.localeCompare(`${b.week}:${b.foreman}`));
}

function deliverableProductionItems() {
  const { fromDate, toDate } = deliverableDateRange();
  const baseItems = roleIsElevated()
    ? state.production.filter((item) => item.area === state.selectedArea)
    : productionForArea();
  return baseItems
    .filter((item) => {
      if (state.deliverableForeman !== "all" && (item.foreman || "") !== state.deliverableForeman) return false;
      const itemDate = dateInputValue(item.completedAt || item.week || state.selectedWeek, state.selectedWeek);
      return itemDate >= fromDate && itemDate <= toDate;
    })
    .sort((a, b) => `${a.completedAt || ""}:${a.foreman || ""}:${a.code || a.foundationId || ""}`.localeCompare(`${b.completedAt || ""}:${b.foreman || ""}:${b.code || b.foundationId || ""}`));
}

function deliverableTimesheetTotals(sheets) {
  return sheets.reduce(
    (totals, sheet) => {
      totals.hours += totalHours(sheet);
      totals.perDiem += totalPerDiem(sheet);
      totals.reimbursement += totalReimbursement(sheet);
      return totals;
    },
    { hours: 0, perDiem: 0, reimbursement: 0 }
  );
}

function payrollSummaryRows(sheets) {
  const byEmployee = new Map();
  sheets.forEach((sheet) => {
    (sheet.rows || []).forEach((row) => {
      const person = personByName(row.employee) || {};
      const regular = rowHours(row);
      const pto = Number(row.pto) || 0;
      const sick = Number(row.sick) || 0;
      const total = regular + pto + sick;
      const perDiem = Number(row.perDiem) || 0;
      const reimbursement = Number(row.reimbursement) || 0;
      const employee = row.employee || "Unknown";
      if (!byEmployee.has(employee)) {
        byEmployee.set(employee, {
          employee,
          normalCrew: person.group || "",
          normalRole: person.role || "",
          rate: Number(person.hourlyRate) || 0,
          regular: 0,
          pto: 0,
          sick: 0,
          total: 0,
          perDiem: 0,
          reimbursement: 0,
          roles: new Set(),
          foremen: new Set(),
          crews: new Set(),
          jobs: new Set(),
          notes: [],
          reimbursementNotes: []
        });
      }
      const summary = byEmployee.get(employee);
      summary.regular += regular;
      summary.pto += pto;
      summary.sick += sick;
      summary.total += total;
      summary.perDiem += perDiem;
      summary.reimbursement += reimbursement;
      if (rowRole(row)) summary.roles.add(rowRole(row));
      if (sheet.foreman) summary.foremen.add(sheet.foreman);
      if (sheet.group) summary.crews.add(sheet.group);
      if (sheet.jobId) summary.jobs.add(jobName(sheet.jobId));
      if ((row.notes || "").trim()) summary.notes.push(row.notes.trim());
      if ((row.reimbursementNote || "").trim()) summary.reimbursementNotes.push(row.reimbursementNote.trim());
    });
  });
  return [...byEmployee.values()]
    .map((summary) => {
      const grossWages = summary.total * summary.rate;
      return {
        ...summary,
        roleList: [...summary.roles].join(", ") || summary.normalRole,
        foremanList: [...summary.foremen].join(", "),
        crewList: [...summary.crews].join(", ") || summary.normalCrew,
        jobList: [...summary.jobs].join(", "),
        notesList: [...new Set(summary.notes)].join("; "),
        reimbursementNotesList: [...new Set(summary.reimbursementNotes)].join("; "),
        grossWages,
        totalPayable: grossWages + summary.perDiem + summary.reimbursement
      };
    })
    .sort((a, b) => a.employee.localeCompare(b.employee));
}

function payrollSummaryTable(sheets) {
  const rows = payrollSummaryRows(sheets);
  if (!rows.length) return `<p class="sub">No payroll records found for this selection.</p>`;
  return `
    <table>
      <thead>
        <tr><th>Employee</th><th>Normal crew</th><th>Worked crew(s)</th><th>Role(s)</th><th>Regular</th><th>PTO</th><th>Sick</th><th>Total hours</th><th>Rate</th><th>Gross wages</th><th>Per diem</th><th>Reimbursement</th><th>Total payable est.</th><th>Reimb. note</th></tr>
      </thead>
      <tbody>
        ${rows
          .map((row) => `<tr>
            <td><strong>${escapeHtml(row.employee)}</strong></td>
            <td>${escapeHtml(row.normalCrew || "")}</td>
            <td>${escapeHtml(row.crewList || "")}</td>
            <td>${escapeHtml(row.roleList || "")}</td>
            <td>${preciseNumber(row.regular)}</td>
            <td>${preciseNumber(row.pto)}</td>
            <td>${preciseNumber(row.sick)}</td>
            <td><strong>${preciseNumber(row.total)}</strong></td>
            <td>${money(row.rate)}</td>
            <td>${money(row.grossWages)}</td>
            <td>${money(row.perDiem)}</td>
            <td>${money(row.reimbursement)}</td>
            <td><strong>${money(row.totalPayable)}</strong></td>
            <td>${escapeHtml(row.reimbursementNotesList || "")}</td>
          </tr>`)
          .join("")}
      </tbody>
    </table>
  `;
}

function deliverableTimesheetTable(sheets) {
  const showReimbursements = canManagePayrollAdjustments();
  const rows = sheets.flatMap((sheet) =>
    sheet.rows.map((row) => {
      const regular = rowHours(row);
      const total = regular + (Number(row.pto) || 0) + (Number(row.sick) || 0);
      return { sheet, row, regular, total };
    })
  );
  if (!rows.length) return `<p class="sub">No timesheets found for this selection.</p>`;
  return `
    <table>
      <thead><tr><th>Week</th><th>Foreman / crew</th><th>Job</th><th>Employee</th><th>Role</th><th>Total</th>${area().perDiem && canEnterMoney() ? "<th>Per diem</th>" : ""}${showReimbursements ? "<th>Reimbursement</th><th>Reimb. note</th>" : ""}</tr></thead>
      <tbody>
        ${rows
          .map(({ sheet, row, total }) => `<tr><td>${sheet.weekStart || weekRangeDates(sheet.week).start} to ${sheet.week}</td><td><strong>${sheet.foreman}</strong><br><small>${sheet.group || crewNameForForeman(sheet.foreman)}</small></td><td>${jobName(sheet.jobId)}</td><td><strong>${row.employee}</strong>${row.borrowed ? '<span class="tag">Borrowed</span>' : ""}</td><td>${rowRole(row)}</td><td>${preciseNumber(total)}</td>${area().perDiem ? `<td>${money(row.perDiem)}</td>` : ""}${showReimbursements ? `<td>${money(row.reimbursement)}</td><td>${escapeHtml(row.reimbursementNote || "")}</td>` : ""}</tr>`)
          .join("")}
      </tbody>
    </table>
  `;
}

function deliverableProductionTable(items) {
  if (!items.length) return `<p class="sub">No production records found for this selection.</p>`;
  return `
    <table>
      <thead><tr><th>Date</th><th>Foreman</th><th>Code / ID</th><th>Job</th><th>Amount / Part</th><th>Progress</th><th>Delay</th></tr></thead>
      <tbody>
        ${items
          .map((item) => {
            const date = dateInputValue(item.completedAt || item.week || state.selectedWeek, state.selectedWeek);
            if (item.productionMode === "foundation") {
              return `<tr><td>${date}</td><td>${item.foreman || ""}</td><td><strong>${item.foundationId}</strong></td><td>${jobName(item.jobId)}</td><td>${item.component}</td><td>Complete</td><td>${incidentDisplayLabel(item.delay)}</td></tr>`;
            }
            if (item.productionMode === "custom") {
              return `<tr><td>${date}</td><td>${item.foreman || ""}</td><td><strong>${item.code}</strong></td><td>${jobName(item.jobId)}</td><td>${preciseNumber(item.completedQty || 0)} ${item.unit || ""}</td><td>${preciseNumber(item.completedQty || 0)} / ${preciseNumber(item.planned || 0)} ${item.unit || ""}</td><td>${incidentDisplayLabel(item.delay)}</td></tr>`;
            }
            return `<tr><td>${date}</td><td>${item.foreman || ""}</td><td><strong>${item.code}</strong></td><td>${jobName(item.jobId)}</td><td>${preciseNumber(item.completedQty || 0)} / ${productionQuantity(item) || "-"}</td><td>${number(completedWeight(item))} lbs</td><td>${incidentDisplayLabel(item.delay)}</td></tr>`;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function uniqueEmployees() {
  return [...new Set(state.people.map((person) => person.name).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function dateInputValue(value, fallback = state.selectedWeek) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return fallback;
}

function localDateInputValue(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function addDays(dateValue, amount) {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

function weekRangeDates(weekEnding) {
  const end = dateInputValue(weekEnding, defaultState.selectedWeek);
  return { start: addDays(end, -4), end };
}

function currentWeekEnding(today = localDateInputValue()) {
  const day = new Date(`${today}T00:00:00`).getDay();
  const toMonday = day === 0 ? -6 : 1 - day;
  return addDays(addDays(today, toMonday), 4);
}

function selectedWeekStart() {
  return weekRangeDates(state.selectedWeek).start;
}

function setSelectedWeekStart(value) {
  const fallbackStart = selectedWeekStart();
  const start = dateInputValue(value, fallbackStart);
  const weekEnding = addDays(start, 4);
  state.selectedWeek = weekEnding;
  if (!state.weeks.includes(weekEnding)) {
    state.weeks.push(weekEnding);
    state.weeks.sort();
  }
  if (state.activeTab === "timesheet") {
    const sheet = currentSheet();
    sheet.weekStart = start;
  }
  saveState();
  render();
}

function shiftSelectedWeek(daysDelta) {
  setSelectedWeekStart(addDays(selectedWeekStart(), daysDelta));
}

function shiftedDateRange(fromDate, toDate, daysDelta) {
  return {
    fromDate: addDays(fromDate, daysDelta),
    toDate: addDays(toDate, daysDelta)
  };
}

function shiftDeliverableDateRange(daysDelta) {
  const { fromDate, toDate } = deliverableDateRange();
  const shifted = shiftedDateRange(fromDate, toDate, daysDelta);
  state.deliverableFromDate = shifted.fromDate;
  state.deliverableToDate = shifted.toDate;
  saveState();
  render();
}

function shiftEmployeeReportDateRange(daysDelta) {
  const { fromDate, toDate } = selectedEmployeeDateRange();
  const shifted = shiftedDateRange(fromDate, toDate, daysDelta);
  state.selectedEmployeeReportFromDate = shifted.fromDate;
  state.selectedEmployeeReportToDate = shifted.toDate;
  saveState();
  render();
}

function dateShiftControls(target, previousLabel = "Previous week", nextLabel = "Next week") {
  return `
    <div class="date-nav no-print" aria-label="Date navigation">
      <button class="date-arrow" type="button" data-date-shift="${target}" data-days="-7">&larr;<span>${previousLabel}</span><small class="es">Semana anterior</small></button>
      <button class="date-arrow" type="button" data-date-shift="${target}" data-days="7">&rarr;<span>${nextLabel}</span><small class="es">Semana siguiente</small></button>
    </div>
  `;
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA <= endB && startB <= endA;
}

function weekInRange(week, fromDate, toDate) {
  const selectedStart = dateInputValue(fromDate, state.selectedWeek);
  const selectedEnd = dateInputValue(toDate, selectedStart);
  const normalizedStart = selectedStart <= selectedEnd ? selectedStart : selectedEnd;
  const normalizedEnd = selectedStart <= selectedEnd ? selectedEnd : selectedStart;
  const weekRange = weekRangeDates(week);
  return rangesOverlap(weekRange.start, weekRange.end, normalizedStart, normalizedEnd);
}

function selectedEmployeeDateRange() {
  const fallback = weekRangeDates(state.selectedWeek);
  const fromDate = dateInputValue(state.selectedEmployeeReportFromDate, fallback.start);
  const toDate = dateInputValue(state.selectedEmployeeReportToDate, fallback.end);
  if (fromDate <= toDate) return { fromDate, toDate };
  return { fromDate: toDate, toDate: fromDate };
}

function weekRangeLabel(week) {
  const range = weekRangeDates(week);
  return `${range.start} to ${range.end}`;
}

function dateRangeLabel(fromDate, toDate) {
  return fromDate === toDate ? fromDate : `${fromDate} to ${toDate}`;
}

function employeeReportRecords(employee, fromDate = state.selectedWeek, toDate = state.selectedWeek, areaFilter = "all") {
  if (!employee) return [];
  return Object.values(state.sheets || [])
    .flatMap((sheet) => {
      if (!weekInRange(sheet.week, fromDate, toDate)) return [];
      if (areaFilter !== "all" && sheet.area !== areaFilter) return [];
      return (sheet.rows || [])
        .filter((row) => row.employee === employee)
        .map((row) => {
          const person = personByName(row.employee) || {};
          const regular = rowHours(row);
          const pto = Number(row.pto) || 0;
          const sick = Number(row.sick) || 0;
          const perDiem = Number(row.perDiem) || 0;
          const reimbursement = Number(row.reimbursement) || 0;
          const rate = Number(person.hourlyRate) || 0;
          const lightDutyDays = days.filter((day) => row.lightDuty?.[day]).map((day) => dayLabels[days.indexOf(day)]);
          return {
            areaId: sheet.area,
            areaLabel: areas[sheet.area]?.label || sheet.area,
            weekStart: sheet.weekStart || weekRangeDates(sheet.week).start,
            week: sheet.week,
            foreman: sheet.foreman,
            group: sheet.group,
            job: jobName(sheet.jobId),
            status: sheet.status,
            employee: row.employee,
            role: rowRole(row),
            regular,
            pto,
            sick,
            total: regular + pto + sick,
            perDiem,
            reimbursement,
            reimbursementNote: row.reimbursementNote || "",
            rate,
            gross: (regular + pto + sick) * rate + perDiem + reimbursement,
            borrowed: row.borrowed,
            dol: person.dol,
            lightDutyDays,
            notes: row.notes || ""
          };
        });
    })
    .sort((a, b) => a.week.localeCompare(b.week) || a.areaLabel.localeCompare(b.areaLabel) || a.foreman.localeCompare(b.foreman));
}

function employeeReportTotals(records) {
  const uniqueWeeks = new Set(records.map((record) => record.week));
  return {
    weeks: uniqueWeeks.size,
    regular: records.reduce((sum, record) => sum + record.regular, 0),
    pto: records.reduce((sum, record) => sum + record.pto, 0),
    sick: records.reduce((sum, record) => sum + record.sick, 0),
    total: records.reduce((sum, record) => sum + record.total, 0),
    perDiem: records.reduce((sum, record) => sum + record.perDiem, 0),
    reimbursement: records.reduce((sum, record) => sum + record.reimbursement, 0),
    gross: records.reduce((sum, record) => sum + record.gross, 0)
  };
}

function employeeReportTable(records) {
  if (!records.length) {
    return `<div class="empty-state">No timesheet records found for this employee and period. <span class="es">No hay registros para este trabajador y periodo.</span></div>`;
  }
  return `
    <table>
      <thead>
        <tr><th>Work period</th><th>Area</th><th>Job</th><th>Foreman</th><th>Role</th><th>Hours</th><th>PTO</th><th>Sick</th><th>Per diem</th><th>Reimbursement</th><th>Rate</th><th>Gross est.</th><th>Notes</th><th>Reimb. note</th></tr>
      </thead>
      <tbody>
        ${records
          .map((record) => `<tr>
            <td><strong>${weekRangeLabel(record.week)}</strong><span class="sub">Week ending ${record.week}</span></td>
            <td>${record.areaLabel}</td>
            <td>${record.job || ""}</td>
            <td>${record.foreman || ""}</td>
            <td>${record.role || ""}${record.borrowed ? '<span class="tag">Borrowed</span>' : ""}${record.dol ? '<span class="tag">DOL</span>' : ""}${record.lightDutyDays.length ? `<span class="tag">Light duty: ${record.lightDutyDays.join(", ")}</span>` : ""}</td>
            <td>${preciseNumber(record.total)}</td>
            <td>${preciseNumber(record.pto)}</td>
            <td>${preciseNumber(record.sick)}</td>
            <td>${money(record.perDiem)}</td>
            <td>${money(record.reimbursement)}</td>
            <td>${money(record.rate)}</td>
            <td>${money(record.gross)}</td>
            <td>${escapeHtml(record.notes)}</td>
            <td>${escapeHtml(record.reimbursementNote)}</td>
          </tr>`)
          .join("")}
      </tbody>
    </table>
  `;
}

function activityLogTable() {
  const entries = (state.activityLog || [])
    .filter((entry) => !state.selectedArea || !entry.area || entry.area === state.selectedArea)
    .slice(0, 30);
  if (!entries.length) {
    return `<div class="empty-state">No activity recorded yet.<span class="es">Todavia no hay actividad registrada.</span></div>`;
  }
  return `
    <table>
      <thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th></tr></thead>
      <tbody>
        ${entries
          .map((entry) => `<tr>
            <td>${entry.at || ""}</td>
            <td><strong>${entry.actor || ""}</strong><span class="sub">${entry.role || ""}</span></td>
            <td>${incidentDisplayLabel(entry.action) || ""}</td>
            <td>${[entry.week, entry.foreman, entry.employee, entry.job, incidentDisplayLabel(entry.field)].filter(Boolean).join(" · ")}</td>
          </tr>`)
          .join("")}
      </tbody>
    </table>
  `;
}

function windFoundationStats(items) {
  const byFoundation = {};
  items
    .filter((item) => item.productionMode === "foundation")
    .forEach((item) => {
      byFoundation[item.foundationId] = byFoundation[item.foundationId] || {};
      byFoundation[item.foundationId][item.component] = true;
    });
  const ids = Object.keys(byFoundation).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const completed = ids.filter((id) => windFoundationComponents.every((component) => byFoundation[id][component]));
  const partial = ids.filter((id) => !completed.includes(id));
  return {
    byFoundation,
    completed,
    partial,
    byComponent: windFoundationComponents.reduce((acc, component) => {
      acc[component] = ids.filter((id) => byFoundation[id][component]);
      return acc;
    }, {})
  };
}

function renderFoundationList(title, ids) {
  return `
    <div>
      <h4>${title}</h4>
      <div class="foundation-chip-list">
        ${ids.length ? ids.map((id) => `<span class="tag">${id}</span>`).join("") : '<span class="sub">None yet</span>'}
      </div>
    </div>
  `;
}

function renderWindFoundationSummary(items) {
  const foundationItems = items.filter((item) => item.productionMode === "foundation");
  if (!foundationItems.length) return "";
  const stats = windFoundationStats(foundationItems);
  const selectedJob = state.selectedProductionJob ? jobById(state.selectedProductionJob) : null;
  const totalFoundations = selectedJob?.foundationIds?.length || 0;
  return `
    <div class="wind-summary section-gap">
      <div class="split">
        <div>
          <h3>${t("Wind farm foundation progress", "Avance de cimentaciones")}</h3>
          <p class="sub">${totalFoundations ? `${stats.completed.length} of ${totalFoundations} full foundations complete` : `${stats.completed.length} full foundations complete`}</p>
        </div>
        <div class="foundation-metrics">
          <span>Bottom: <strong>${stats.byComponent["Bottom Mat"].length}${totalFoundations ? ` / ${totalFoundations}` : ""}</strong></span>
          <span>Top: <strong>${stats.byComponent.Top.length}${totalFoundations ? ` / ${totalFoundations}` : ""}</strong></span>
          <span>Pedestal: <strong>${stats.byComponent.Pedestal.length}${totalFoundations ? ` / ${totalFoundations}` : ""}</strong></span>
        </div>
      </div>
      <div class="foundation-lists">
        ${renderFoundationList("Completed foundations", stats.completed)}
        ${renderFoundationList("Partial foundations", stats.partial)}
        ${renderFoundationList("Bottom mat done", stats.byComponent["Bottom Mat"])}
        ${renderFoundationList("Top done", stats.byComponent.Top)}
        ${renderFoundationList("Pedestal done", stats.byComponent.Pedestal)}
      </div>
    </div>
  `;
}

function renderTimesheet() {
  const sheet = currentSheet();
  const editable = canEditSheet(sheet);
  const useCards = isFieldEntryMode() && !canEnterMoney();
  const isCrewArea = area().mode === "crew";
  const showPayrollAdjustments = canManagePayrollAdjustments();
  const foremen = [...new Set([...foremenForArea().map((person) => person.name), sheet.foreman].filter(Boolean))];
  const helperText =
    isCrewArea
      ? t("Choose a foreman and that foreman's crew fills in automatically.", "Escoja un capataz y se llena su cuadrilla automaticamente.")
      : t("Choose day or night shift; no crews needed for shop fabrication.", "Escoja turno de dia o noche; no se necesitan cuadrillas para fabricacion.");
  return `
    ${!editable ? `<div class="notice">${sheetReadOnlyReason(sheet)} <span class="es">Solo lectura para este usuario.</span></div>` : ""}
    <section class="panel printable-report timesheet-report ${useCards ? "foreman-panel" : ""}">
      ${reportHeader("Timesheet", `${sheet.weekStart || weekRangeDates(sheet.week).start} to ${sheet.week} · ${sheet.foreman || ""}`)}
      <div class="split">
        <div><h2>${t("Timesheet", "Registro de horas")}</h2><p class="sub">${helperText}</p></div>
        <span class="tag">${sheet.status}</span>
      </div>
      <div class="form-grid section-gap">
        <label>Week starting<span class="es">Semana empieza</span><input id="sheetWeekStart" type="date" value="${sheet.weekStart || weekRangeDates(sheet.week).start}" ${!editable ? "disabled" : ""} /></label>
        <label>Week ending<span class="es">Semana termina</span><input value="${sheet.week}" disabled /></label>
        <label>Foreman<span class="es">Capataz</span><select id="sheetForeman" ${!editable || !foremen.length || (state.auth?.role === "Foreman" && state.auth.area === "rebarInstall") ? "disabled" : ""}>${foremen.length ? setOptions(foremen, sheet.foreman, escapeHtml, escapeHtml) : '<option>No foreman assigned</option>'}</select></label>
        ${isCrewArea ? "" : `<label>Shift<span class="es">Turno</span><select id="sheetGroup" ${!editable ? "disabled" : ""}>${setOptions(groupOptions(), sheet.group)}</select></label>`}
        <label>Status<span class="es">Estado</span><select id="sheetStatus" ${!canUseTimesheets() ? "disabled" : ""}>${setOptions(["Draft", "Submitted", "Approved"], sheet.status)}</select></label>
      </div>
      ${overlapNotice(sheet)}
      ${renderWorkerAdder(editable)}
      ${useCards ? renderForemanTimeCards(sheet, editable) : `
      <div class="timesheet-wrap section-gap office-timesheet">
        <table class="entry-table ${!editable ? "locked" : ""}">
          <thead>
            <tr>
              <th>Employee</th><th>Role</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th><th>Sun</th><th>PTO</th><th>Sick</th>${area().perDiem && canEnterMoney() ? "<th>Per diem</th>" : ""}${showPayrollAdjustments ? `<th>Reimbursement<span class="es">Reembolso</span></th><th>Reimb. note<span class="es">Nota reembolso</span></th>` : ""}${area().dol ? "<th>DOL</th>" : ""}<th>Total</th><th>Notes</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${sheet.rows.map((row, index) => renderTimesheetRow(row, index, editable)).join("")}
          </tbody>
        </table>
      </div>`}
      ${sheet.submittedAt ? `<div class="audit-note section-gap">Submitted by ${sheet.submittedBy || sheet.foreman} on ${sheet.submittedAt}. <span class="es">Enviado por ${sheet.submittedBy || sheet.foreman}.</span></div>` : ""}
      ${sheet.lastEditedAt ? `<div class="audit-note section-gap">Last edited by ${sheet.lastEditedBy || ""} on ${sheet.lastEditedAt}. <span class="es">Ultima edicion por ${sheet.lastEditedBy || ""}.</span></div>` : ""}
      <div class="action-row section-gap">
        <strong>Total: ${number(totalHours(sheet))} hours</strong>
        ${area().perDiem ? `<strong>Per diem: ${money(totalPerDiem(sheet))}</strong>` : ""}
        ${showPayrollAdjustments ? `<strong>Reimbursements: ${money(totalReimbursement(sheet))}</strong>` : ""}
        <button class="secondary-action" id="duplicateWeek" type="button" ${!editable ? "disabled" : ""}>${t("Duplicate Week", "Duplicar semana")}</button>
        <button class="secondary-action" data-print="timesheet" type="button">${t("Export PDF", "Exportar PDF")}</button>
        ${canUseTimesheets() ? `<button class="secondary-action" id="exportPayrollCsv" type="button">${t("Export Payroll CSV", "Exportar CSV nomina")}</button>` : ""}
        <button class="primary-action" id="submitSheet" type="button" ${!editable ? "disabled" : ""}>${t("Submit Week", "Enviar semana")}</button>
      </div>
    </section>
  `;
}

function renderForemanTimeCards(sheet, editable) {
  const lightDuty = !area().dol;
  return `
    <div class="foreman-grid-wrap section-gap ${!editable ? "locked" : ""}">
      <table class="foreman-entry-grid">
        <thead>
          <tr>
            <th>Worker<span class="es">Trabajador</span></th>
            ${dayLabels.map((label, index) => `<th>${label}<span class="es">${["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"][index]}</span>${lightDuty ? '<small>LD</small>' : ""}</th>`).join("")}
            <th>PTO<span class="es">Permiso</span></th>
            <th>Sick<span class="es">Enfermo</span></th>
            ${area().perDiem ? `<th>Per diem<span class="es">Viatico</span></th>` : ""}
            <th>Total<span class="es">Total</span></th>
            <th>Notes<span class="es">Notas</span></th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${sheet.rows.map((row, index) => renderForemanTimeRow(row, index, editable)).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderForemanTimeRow(row, index, editable) {
  const person = personByName(row.employee) || {};
  const disabled = editable ? "" : "disabled";
  const workers = peopleForArea();
  return `
    <tr>
      <td class="worker-name-cell">
        <select data-row="${index}" data-field="employee" ${disabled}>${setOptions(workers, row.employee, (worker) => worker.name, (worker) => worker.name)}${person.name ? "" : `<option value="${row.employee}" selected>${row.employee}</option>`}</select>
        <select class="compact-role" data-row="${index}" data-field="roleOverride" ${disabled}><option value="">${person.role || "Role"}</option>${setOptions(roleOptionsForArea(state.selectedArea, row.roleOverride || person.role), row.roleOverride || "")}</select>
        <div class="row-tags">
          ${row.borrowed ? '<span class="tag">Week only</span>' : ""}
          ${area().dol ? `<span class="tag">${person.dol ? "DOL" : "No DOL"}</span>` : ""}
        </div>
      </td>
      ${days.map((day) => `<td><input data-row="${index}" data-field="${day}" type="number" min="0" step="0.25" value="${row[day] || 0}" ${disabled} />${!area().dol ? `<label class="mini-check"><input data-row="${index}" data-field="lightDuty.${day}" type="checkbox" ${row.lightDuty?.[day] ? "checked" : ""} ${disabled} /> LD</label>` : ""}</td>`).join("")}
      <td><input data-row="${index}" data-field="pto" type="number" min="0" step="0.25" value="${row.pto || 0}" ${disabled} /></td>
      <td><input data-row="${index}" data-field="sick" type="number" min="0" step="0.25" value="${row.sick || 0}" ${disabled} /></td>
      ${area().perDiem && canEnterMoney() ? `<td><div class="money-input"><span>$</span><input data-row="${index}" data-field="perDiem" type="number" min="0" step="1" value="${row.perDiem || 0}" ${disabled} /></div></td>` : ""}
      <td><strong>${number(rowHours(row) + Number(row.pto || 0) + Number(row.sick || 0))}</strong></td>
      <td><input class="compact-note" data-row="${index}" data-field="notes" value="${row.notes || ""}" ${disabled} /></td>
      <td><div class="row-actions timesheet-row-actions"><button class="secondary-action icon-action clear-action" data-clear-row="${index}" type="button" ${disabled}>Clear Hours<span class="es">Borrar horas</span></button><button class="danger-action icon-action" data-delete-row="${index}" type="button" ${disabled}>Remove<span class="es">Quitar</span></button></div></td>
    </tr>
  `;
}

function renderWorkerCard(row, index, editable) {
  const person = personByName(row.employee) || {};
  const disabled = editable ? "" : "disabled";
  const workers = peopleForArea();
  return `
    <article class="worker-card">
      <header>
        <div>
          <label>Employee<span class="es">Trabajador</span><select data-row="${index}" data-field="employee" ${disabled}>${setOptions(workers, row.employee, (worker) => worker.name, (worker) => worker.name)}${person.name ? "" : `<option value="${row.employee}" selected>${row.employee}</option>`}</select></label>
          ${row.borrowed ? '<span class="tag">Week only</span>' : ""}
        </div>
        <strong>${number(rowHours(row) + Number(row.pto || 0) + Number(row.sick || 0))} hrs</strong>
      </header>
      <div class="mini-grid day-grid">
        ${days.map((day, dayIndex) => `<label>${dayLabels[dayIndex]}<span class="es">${["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"][dayIndex]}</span><input data-row="${index}" data-field="${day}" type="number" min="0" step="0.25" value="${row[day] || 0}" ${disabled} />${!area().dol ? `<span class="mini-check"><input data-row="${index}" data-field="lightDuty.${day}" type="checkbox" ${row.lightDuty?.[day] ? "checked" : ""} ${disabled} /> LD</span>` : ""}</label>`).join("")}
      </div>
      <div class="mini-grid">
        <label>Role<span class="es">Puesto</span><select data-row="${index}" data-field="roleOverride" ${disabled}><option value="">${person.role || "Role"}</option>${setOptions(roleOptionsForArea(state.selectedArea, row.roleOverride || person.role), row.roleOverride || "")}</select></label>
        <label>PTO<span class="es">Permiso</span><input data-row="${index}" data-field="pto" type="number" min="0" step="0.25" value="${row.pto || 0}" ${disabled} /></label>
        <label>Sick<span class="es">Enfermo</span><input data-row="${index}" data-field="sick" type="number" min="0" step="0.25" value="${row.sick || 0}" ${disabled} /></label>
        ${area().perDiem && canEnterMoney() ? `<label>Per diem<span class="es">Viatico</span><div class="money-input"><span>$</span><input data-row="${index}" data-field="perDiem" type="number" min="0" step="1" value="${row.perDiem || 0}" ${disabled} /></div></label>` : ""}
        ${area().dol ? `<div class="static-field">DOL<span class="es">Aprendiz</span><strong>${person.dol ? "Yes" : "No"}</strong></div>` : ""}
      </div>
      <label class="card-notes">Notes<span class="es">Notas</span><textarea data-row="${index}" data-field="notes" ${disabled}>${row.notes || ""}</textarea></label>
      <div class="row-actions"><button class="secondary-action table-action clear-action" data-clear-row="${index}" type="button" ${disabled}>Clear Hours<span class="es">Borrar horas</span></button><button class="danger-action table-action" data-delete-row="${index}" type="button" ${disabled}>Remove from week<span class="es">Quitar de semana</span></button></div>
    </article>
  `;
}

function renderWorkerAdder(editable) {
  if (!editable) return "";
  const allWorkers = peopleForArea().map((person) => person.name);
  const isCrewArea = area().mode === "crew";
  return `
    <div class="add-worker-grid section-gap">
      <label class="worker-add-existing">Add existing worker<span class="es">Agregar trabajador existente</span><select id="borrowWorker"><option value="">Select worker</option>${setOptions(allWorkers, "")}</select></label>
      <label class="worker-add-name">Or type new name<span class="es">O escriba nombre nuevo</span><input id="manualWorker" placeholder="Name" /></label>
      <label class="worker-add-role">Role<span class="es">Puesto</span><select id="manualRole">${setOptions(roleOptionsForArea(), roleOptionsForArea()[1] || roleOptionsForArea()[0])}</select></label>
      ${isCrewArea ? "" : `<label class="worker-add-group">Shift<span class="es">Turno</span><select id="manualGroup">${setOptions(groupOptions(), currentSheet().group)}</select></label>`}
      <label class="check-label worker-add-dol ${area().dol ? "" : "hidden"}"><input id="manualDol" type="checkbox" /> DOL apprentice</label>
      <button class="secondary-action compact-add worker-add-button" id="addWorker" type="button">${t("Add", "Agregar")}</button>
    </div>
  `;
}

function renderTimesheetRow(row, index, editable) {
  const person = personByName(row.employee) || {};
  const disabled = editable ? "" : "disabled";
  const workers = peopleForArea();
  return `
    <tr>
      <td class="employee-cell">
        <select class="employee-select" data-row="${index}" data-field="employee" ${disabled}>
          ${setOptions(workers, row.employee, (worker) => worker.name, (worker) => worker.name)}
          ${person.name ? "" : `<option value="${row.employee}" selected>${row.employee}</option>`}
        </select>
        ${row.borrowed ? '<span class="tag">Week only</span>' : ""}
      </td>
      <td><select class="role-select" data-row="${index}" data-field="roleOverride" ${disabled}><option value="">${person.role || "Role"}</option>${setOptions(roleOptionsForArea(state.selectedArea, row.roleOverride || person.role), row.roleOverride || "")}</select></td>
      ${days.map((day) => `<td><input data-row="${index}" data-field="${day}" type="number" min="0" step="0.25" value="${row[day] || 0}" ${disabled} />${!area().dol ? `<label class="mini-check"><input data-row="${index}" data-field="lightDuty.${day}" type="checkbox" ${row.lightDuty?.[day] ? "checked" : ""} ${disabled} /> LD</label>` : ""}</td>`).join("")}
      <td><input data-row="${index}" data-field="pto" type="number" min="0" step="0.25" value="${row.pto || 0}" ${disabled} /></td>
      <td><input data-row="${index}" data-field="sick" type="number" min="0" step="0.25" value="${row.sick || 0}" ${disabled} /></td>
      ${area().perDiem && canEnterMoney() ? `<td><div class="money-input"><span>$</span><input data-row="${index}" data-field="perDiem" type="number" min="0" step="1" value="${row.perDiem || 0}" ${disabled} /></div></td>` : ""}
      ${canManagePayrollAdjustments() ? `<td><div class="money-input"><span>$</span><input data-row="${index}" data-field="reimbursement" type="number" min="0" step="0.01" value="${row.reimbursement || 0}" ${disabled} /></div></td><td><input class="compact-note" data-row="${index}" data-field="reimbursementNote" value="${escapeHtml(row.reimbursementNote || "")}" placeholder="Reason" ${disabled} /></td>` : ""}
      ${area().dol ? `<td>${person.dol ? "Yes" : ""}</td>` : ""}
      <td><strong>${rowHours(row) + Number(row.pto || 0) + Number(row.sick || 0)}</strong></td>
      <td><textarea data-row="${index}" data-field="notes" ${disabled}>${row.notes || ""}</textarea></td>
      <td><div class="row-actions timesheet-row-actions"><button class="secondary-action table-action clear-action" data-clear-row="${index}" type="button" ${disabled}>Clear Hours<span class="es">Borrar horas</span></button><button class="danger-action table-action" data-delete-row="${index}" type="button" ${disabled}>Remove<span class="es">Quitar</span></button></div></td>
    </tr>
  `;
}

function renderProduction() {
  const canAddProduction = isFieldEntryMode() || ["Admin", "Payroll", "Quality"].includes(state.selectedRole);
  const jobOptions = jobsForProductionFilter();
  const activeJob = state.selectedProductionJob ? jobName(state.selectedProductionJob) : "";
  const selectedForeman = isApproverMode() ? productionForemanName() : state.currentForeman;
  const visibleProduction = productionForArea();
  const submittedCount = visibleProduction.filter((item) => item.reviewStatus === "Submitted").length;
  const dayKey = localDateInputValue();
  const dayTotalWeight = weightDoneToday(visibleProduction, dayKey);
  const jobRollup = productionTotals(visibleProduction);
  const jobRollupPct = jobRollup.planned ? Math.round((jobRollup.completed / jobRollup.planned) * 100) : 0;
  return `
    <section class="panel printable-report production-report">
      ${reportHeader(isFieldEntryMode() ? "Production Update" : "Production", state.selectedProductionJob ? `${state.selectedWeek} · ${jobName(state.selectedProductionJob)}` : state.selectedWeek)}
      <div class="split">
        <div><h2>${t(isFieldEntryMode() ? "Production Update" : "Production", "Produccion")}</h2><p class="sub">Track job progress, control codes, completed work, status, and delays.</p></div>
        <div class="button-pair">
          ${visibleProduction.length ? `<button class="primary-action" data-submit-production type="button">${t("Submit Production", "Enviar produccion")}</button>` : ""}
          <button class="secondary-action" data-print="production">${t("Export PDF", "Exportar PDF")}</button>
        </div>
      </div>
      <div class="form-grid section-gap">
        <label>Job filter<span class="es">Filtro de trabajo</span><select id="productionJobFilter"><option value="">All jobs</option>${setOptions(jobOptions, state.selectedProductionJob, (job) => job.name, (job) => job.id)}</select></label>
        ${isApproverMode() ? `<label>Production capataz<span class="es">Capataz de produccion</span><select id="productionForemanSelect">${setOptions(foremenForArea().map((person) => person.name), selectedForeman)}</select></label>` : ""}
      </div>
      ${activeJob ? `<div class="notice compact-notice">Filtered to ${activeJob}. New production will be added to this job. <span class="es">Filtrado a ${activeJob}. La nueva produccion se agregara a este trabajo.</span></div>` : ""}
      ${!roleIsElevated() && state.selectedRole !== "Quality" ? `<div class="notice section-gap">Showing only production assigned to ${selectedForeman}. <span class="es">Solo se muestra produccion asignada a este capataz.</span></div>` : ""}
      <div class="metric-grid section-gap production-day-summary">
        <article class="metric"><span>${t("Weight completed today", "Peso terminado hoy")}</span><strong data-day-total>${number(dayTotalWeight)} lbs</strong><small>${dayKey}</small></article>
        <article class="metric"><span>${t("Job total complete", "Total del trabajo")}</span><strong data-job-pct>${jobRollupPct}%</strong><small>${number(jobRollup.completed)} ${t("of", "de")} ${number(jobRollup.planned)} lbs</small></article>
      </div>
      ${canAddProduction ? renderProductionAdder() : ""}
      ${renderWindFoundationSummary(visibleProduction)}
      <div class="production-board section-gap">
        ${visibleProduction.map(renderProductionCard).join("") || `<div class="empty-state">No production items for this job yet.<span class="es">No hay produccion para este trabajo.</span></div>`}
      </div>
      ${visibleProduction.length ? `
        <div class="production-submit-row section-gap">
          <div>
            <strong>${submittedCount} of ${visibleProduction.length} submitted</strong>
            <span class="es">${submittedCount} de ${visibleProduction.length} enviados</span>
          </div>
          <button class="primary-action" data-submit-production type="button">${t("Submit Production", "Enviar produccion")}</button>
        </div>
      ` : ""}
    </section>
  `;
}

function renderProductionAdder() {
  const defaultJob = state.selectedProductionJob || jobsForProductionFilter()[0]?.id || "";
  const selectedJob = jobById(defaultJob);
  const selectedForeman = isApproverMode() ? productionForemanName() : state.currentForeman;
  const isWind = selectedJob?.jobType === "Wind Farm";
  const isCustom = selectedJob?.customTracking?.length;
  if (isWind) {
    const foundationIds = selectedJob.foundationIds || [];
    return `
      <div class="production-add-grid wind-production-add section-gap">
        <label>Job<span class="es">Trabajo</span><select id="newProdJob">${setOptions(jobsForProductionFilter(), defaultJob, (job) => job.name, (job) => job.id)}</select></label>
        <label>Foundation ID<span class="es">Cimentacion</span><select id="newFoundationId">${foundationIds.length ? setOptions(foundationIds, foundationIds[0]) : '<option value="">No IDs set up</option>'}</select></label>
        <label>Component<span class="es">Parte</span><select id="newFoundationComponent">${setOptions(windFoundationComponents, windFoundationComponents[0])}</select></label>
        <label>Foreman<span class="es">Capataz</span><select id="newProdForeman" ${state.selectedRole === "Foreman" ? "disabled" : ""}>${setOptions(foremenForArea().map((person) => person.name), selectedForeman)}</select></label>
        ${foundationIds.length
          ? `<button class="secondary-action" id="addProduction" type="button">${t("Add completed part", "Agregar parte terminada")}</button>`
          : `<button class="secondary-action" type="button" disabled title="No foundation IDs set up for this job">${t("Set up foundations first", "Configure cimentaciones primero")}</button>`}
      </div>
      ${foundationIds.length ? "" : `<div class="notice section-gap">${t("This wind farm job has no foundation IDs yet. An admin can set them in Jobs.", "Este trabajo eolico no tiene cimentaciones. Un administrador puede configurarlas en Trabajos.")}</div>`}
    `;
  }
  if (isCustom) {
    return `
      <div class="production-add-grid commercial-production-add section-gap">
        <label>Job<span class="es">Trabajo</span><select id="newProdJob">${setOptions(jobsForProductionFilter(), defaultJob, (job) => job.name, (job) => job.id)}</select></label>
        <label>Tracking item<span class="es">Partida</span><select id="newCustomTracking">${setOptions(selectedJob.customTracking, selectedJob.customTracking[0]?.id || "", (item) => `${item.name} (${item.unit})`, (item) => item.id)}</select></label>
        <label>Amount completed<span class="es">Cantidad terminada</span><input id="newCustomCompleted" type="number" min="0" step="0.01" placeholder="0" /></label>
        <label>Foreman<span class="es">Capataz</span><select id="newProdForeman" ${state.selectedRole === "Foreman" ? "disabled" : ""}>${setOptions(foremenForArea().map((person) => person.name), selectedForeman)}</select></label>
        <button class="secondary-action" id="addProduction" type="button">${t("Add progress", "Agregar avance")}</button>
      </div>
    `;
  }
  return `
    <div class="production-add-grid section-gap">
      <label>Job<span class="es">Trabajo</span><select id="newProdJob">${setOptions(jobsForProductionFilter(), defaultJob, (job) => job.name, (job) => job.id)}</select></label>
      <label>Control code<span class="es">Codigo</span><input id="newProdCode" placeholder="ACA" /></label>
      <label>Description<span class="es">Descripcion</span><input id="newProdDescription" placeholder="DE6 / 4-78D or Cage" /></label>
      <label>Total amount<span class="es">Cantidad total</span><input id="newProdQuantity" type="number" min="0" step="1" placeholder="4" /></label>
      <label>Total weight<span class="es">Peso total</span><input id="newProdWeight" type="number" min="0" step="1" placeholder="18445" /></label>
      <label>Foreman<span class="es">Capataz</span><select id="newProdForeman" ${state.selectedRole === "Foreman" ? "disabled" : ""}>${setOptions(foremenForArea().map((person) => person.name), selectedForeman)}</select></label>
      <button class="secondary-action" id="addProduction" type="button">${t("Add production", "Agregar produccion")}</button>
    </div>
  `;
}

function productionFactsMarkup(item) {
  const quantity = productionQuantity(item);
  const perPiece = unitWeight(item);
  return `
    <span>Total weight: <strong>${number(item.planned)} lbs</strong></span>
    ${quantity ? `<span>Total amount: <strong>${preciseNumber(quantity)}</strong></span><span>Each: <strong>${preciseNumber(perPiece)} lbs</strong></span>` : ""}
    <span>Done today: <strong>${number(itemWeightToday(item))} lbs</strong></span>
  `;
}

function renderProductionCard(item) {
  if (item.productionMode === "foundation") return renderFoundationProductionCard(item);
  if (item.productionMode === "custom") return renderCustomProductionCard(item);
  const quantity = productionQuantity(item);
  const perPiece = unitWeight(item);
  const weightDone = completedWeight(item);
  const pct = item.planned ? Math.min(100, Math.round((weightDone / item.planned) * 100)) : 0;
  const remaining = Math.max((Number(item.planned) || 0) - weightDone, 0);
  const isFab = state.selectedArea === "rebarFab";
  const canEdit = canManageProductionItem(item);
  const canEditSetup = ["Admin", "Payroll"].includes(state.selectedRole);
  const today = localDateInputValue();
  return `
    <article class="production-card">
      <details class="prod-collapse">
      <summary class="prod-summary" style="cursor:pointer;">
      <header class="production-card-header">
        <div>
          <h3>${item.code} - ${item.description}</h3>
          <p class="sub">${jobName(item.jobId)} · ${item.foreman || "Unassigned"}</p>
          <span class="tag status-tag" data-prod-review="${item.id}">${item.reviewStatus || "Draft"}</span>
          ${item.lastEditedAt ? `<p class="sub">Last edited by ${item.lastEditedBy || ""} · ${item.lastEditedAt}</p>` : ""}
        </div>
        <div class="production-status">
          <strong data-prod-pct="${item.id}">${pct}%</strong>
          <span data-prod-progress-text="${item.id}">${number(weightDone)} / ${number(item.planned)} lbs</span>
        </div>
      </header>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </summary>
      <div class="production-equation" data-prod-equation="${item.id}">
        ${quantity ? `${preciseNumber(quantity)} total x ${preciseNumber(perPiece)} lbs each = ${number(item.planned)} lbs` : `Total weight: ${number(item.planned)} lbs`}
      </div>
      <div class="production-facts" data-prod-facts="${item.id}">
        ${productionFactsMarkup(item)}
        <span>Remaining: <strong data-prod-remaining="${item.id}">${number(remaining)} lbs</strong></span>
      </div>
      <div class="production-controls-v2">
        <div class="production-fieldset">
          <h4>Setup<span class="es">Datos base</span>${!canEditSetup ? `<span class="tag" style="margin-left:8px;font-weight:400;">${t("Office only", "Solo oficina")}</span>` : ""}</h4>
          <div class="production-fields two-up">
            <label>Total amount<span class="es">Cantidad total</span><input data-prod="${item.id}" data-field="quantity" type="number" min="0" step="1" value="${quantity || 0}" ${!canEditSetup ? "disabled" : ""} /></label>
            <label>Total weight<span class="es">Peso total</span><input data-prod="${item.id}" data-field="planned" type="number" min="0" step="1" value="${item.planned || 0}" ${!canEditSetup ? "disabled" : ""} /></label>
          </div>
        </div>
        <div class="production-fieldset">
          <h4>Progress<span class="es">Avance</span></h4>
          <div class="production-fields">
            <label>Work date<span class="es">Fecha del trabajo</span><input data-prod-date="${item.id}" type="date" value="${today}" max="${today}" ${!canEdit ? "disabled" : ""} /><small style="color:#64748b;">${t("Day this amount was completed", "Dia en que se termino")}</small></label>
          </div>
          <div class="production-fields two-up">
            <label>Amount completed<span class="es">Cantidad terminada</span><input data-prod="${item.id}" data-field="completedQty" type="number" min="0" step="1" ${quantity ? `max="${quantity}"` : ""} value="${item.completedQty || 0}" ${!canEdit ? "disabled" : ""} /></label>
            <label>Completed weight<span class="es">Peso terminado</span><input data-prod-weight="${item.id}" type="text" value="${number(weightDone)} lbs" readonly /></label>
          </div>
        </div>
        ${isFab ? `
          <div class="production-fieldset">
            <h4>Bundle<span class="es">Paquete</span></h4>
            <div class="production-fields two-up">
              <label>Bundle<span class="es">Paquete</span><input data-prod="${item.id}" data-field="bundle" value="${item.bundle || ""}" ${!canEdit ? "disabled" : ""} /></label>
              <label>Bundle status<span class="es">Estado del paquete</span><select data-prod="${item.id}" data-field="bundleStatus" ${!canEdit ? "disabled" : ""}>${setOptions(bundleStatuses, item.bundleStatus || "Cut")}</select></label>
            </div>
          </div>
        ` : ""}
        <div class="production-fieldset delay-fieldset">
          <h4>Delay<span class="es">Retraso</span></h4>
          <div class="production-fields two-up">
            <label>Delay reason<span class="es">Razon de retraso</span><select data-prod="${item.id}" data-field="delay" ${!canEdit ? "disabled" : ""}>${setOptions(delayReasons, item.delay || "No delay", incidentDisplayLabel)}</select></label>
            <label>Why / notes<span class="es">Por que / notas</span><input data-prod="${item.id}" data-field="delayNote" value="${item.delayNote || ""}" ${!canEdit ? "disabled" : ""} /></label>
          </div>
        </div>
        <div class="production-card-actions">
          <button class="danger-action table-action" data-remove-production="${item.id}" type="button" ${!canEdit ? "disabled" : ""}>Remove item<span class="es">Quitar partida</span></button>
        </div>
      </div>
      </details>
    </article>
  `;
}

function renderCustomProductionCard(item) {
  const planned = Number(item.planned) || 0;
  const completed = Number(item.completedQty) || 0;
  const pct = planned ? Math.min(100, Math.round((completed / planned) * 100)) : 0;
  const canEdit = canManageProductionItem(item);
  return `
    <article class="production-card">
      <header class="production-card-header">
        <div>
          <h3>${item.description}</h3>
          <p class="sub">${jobName(item.jobId)} · ${item.foreman || "Unassigned"}</p>
          <span class="tag status-tag" data-prod-review="${item.id}">${item.reviewStatus || "Draft"}</span>
          ${item.lastEditedAt ? `<p class="sub">Last edited by ${item.lastEditedBy || ""} · ${item.lastEditedAt}</p>` : ""}
        </div>
        <div class="production-status">
          <strong data-prod-pct="${item.id}">${pct}%</strong>
          <span data-prod-progress-text="${item.id}">${preciseNumber(completed)} / ${preciseNumber(planned)} ${item.unit || ""}</span>
        </div>
      </header>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="production-controls-v2">
        <div class="production-fieldset">
          <h4>Progress<span class="es">Avance</span></h4>
          <div class="production-fields three-up">
            <label>Total planned<span class="es">Total planeado</span><input data-prod="${item.id}" data-field="planned" type="number" min="0" step="0.01" value="${planned}" ${!canEdit ? "disabled" : ""} /></label>
            <label>Amount completed<span class="es">Cantidad terminada</span><input data-prod="${item.id}" data-field="completedQty" type="number" min="0" step="0.01" value="${completed}" ${!canEdit ? "disabled" : ""} /></label>
            <label>Unit<span class="es">Unidad</span><input data-prod="${item.id}" data-field="unit" value="${item.unit || ""}" ${!canEdit ? "disabled" : ""} /></label>
          </div>
        </div>
        <div class="production-fieldset delay-fieldset">
          <h4>Delay<span class="es">Retraso</span></h4>
          <div class="production-fields two-up">
            <label>Delay reason<span class="es">Razon de retraso</span><select data-prod="${item.id}" data-field="delay" ${!canEdit ? "disabled" : ""}>${setOptions(delayReasons, item.delay || "No delay", incidentDisplayLabel)}</select></label>
            <label>Why / notes<span class="es">Por que / notas</span><input data-prod="${item.id}" data-field="delayNote" value="${item.delayNote || ""}" ${!canEdit ? "disabled" : ""} /></label>
          </div>
        </div>
        <div class="production-card-actions">
          <button class="danger-action table-action" data-remove-production="${item.id}" type="button" ${!canEdit ? "disabled" : ""}>Remove item<span class="es">Quitar partida</span></button>
        </div>
      </div>
    </article>
  `;
}

function renderFoundationProductionCard(item) {
  const canEdit = canManageProductionItem(item);
  return `
    <article class="production-card foundation-card">
      <header class="production-card-header">
        <div>
          <h3>${item.foundationId} - ${item.component}</h3>
          <p class="sub">${jobName(item.jobId)} · ${item.foreman || "Unassigned"}</p>
          <span class="tag status-tag" data-prod-review="${item.id}">${item.reviewStatus || "Draft"}</span>
          ${item.lastEditedAt ? `<p class="sub">Last edited by ${item.lastEditedBy || ""} · ${item.lastEditedAt}</p>` : ""}
        </div>
        <div class="production-status">
          <strong>Done</strong>
          <span>${item.completedAt || state.selectedWeek}</span>
        </div>
      </header>
      <div class="progress-track"><div class="progress-fill" style="width:100%"></div></div>
      <div class="production-controls-v2">
        <div class="production-fieldset">
          <h4>Foundation<span class="es">Cimentacion</span></h4>
          <div class="production-fields three-up">
            <label>Foundation ID<span class="es">Cimentacion</span><input data-prod="${item.id}" data-field="foundationId" value="${item.foundationId || ""}" ${!canEdit ? "disabled" : ""} /></label>
            <label>Component<span class="es">Parte</span><select data-prod="${item.id}" data-field="component" ${!canEdit ? "disabled" : ""}>${setOptions(windFoundationComponents, item.component || windFoundationComponents[0])}</select></label>
            <label>Date completed<span class="es">Fecha terminada</span><input data-prod="${item.id}" data-field="completedAt" type="date" value="${item.completedAt || state.selectedWeek}" ${!canEdit ? "disabled" : ""} /></label>
          </div>
        </div>
        <div class="production-fieldset delay-fieldset">
          <h4>Delay<span class="es">Retraso</span></h4>
          <div class="production-fields two-up">
            <label>Delay reason<span class="es">Razon de retraso</span><select data-prod="${item.id}" data-field="delay" ${!canEdit ? "disabled" : ""}>${setOptions(delayReasons, item.delay || "No delay", incidentDisplayLabel)}</select></label>
            <label>Why / notes<span class="es">Por que / notas</span><input data-prod="${item.id}" data-field="delayNote" value="${item.delayNote || ""}" ${!canEdit ? "disabled" : ""} /></label>
          </div>
        </div>
        <div class="production-card-actions">
          <button class="danger-action table-action" data-remove-production="${item.id}" type="button" ${!canEdit ? "disabled" : ""}>Remove item<span class="es">Quitar partida</span></button>
        </div>
      </div>
    </article>
  `;
}

function foundationMapJobs() {
  const canManage = canManageFoundationMaps();
  return state.jobs
    .filter((job) => {
      if (job.area !== state.selectedArea || job.jobType !== "Wind Farm" || (job.status || "Active") !== "Active") return false;
      if (!window.FoundationProgress.canAccessJob(state.selectedRole, job.id, state.auth?.jobIds || [])) return false;
      if (canManage) return true;
      return Boolean((state.foundationMaps || []).find((map) => canonicalFoundationJobId(map.jobId) === job.id && map.published));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function foundationMapForJob(jobId = state.selectedFoundationMapJob) {
  const canonicalJobId = canonicalFoundationJobId(jobId);
  const map = (state.foundationMaps || []).find((entry) => canonicalFoundationJobId(entry.jobId) === canonicalJobId) || null;
  return map && (map.published || canManageFoundationMaps()) ? map : null;
}

function selectedFoundation(map = foundationMapForJob()) {
  return map?.hotspots?.find((foundation) => foundation.id === state.selectedFoundationId) || null;
}

function foundationDeviceId() {
  const key = "crewforge-foundation-device-v1";
  let id = localStorage.getItem(key);
  if (!id) {
    id = `device-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

function foundationStatusClass(status) {
  return String(status || "Not Started").toLowerCase().replace(/\s+/g, "-");
}

function foundationDailyCounts(map) {
  const today = new Date().toDateString();
  const counts = Object.fromEntries((window.FoundationProgress?.STATUSES || []).slice(1).map((status) => [status, 0]));
  (map?.hotspots || []).forEach((foundation) => {
    (foundation.history || []).forEach((entry) => {
      if (!entry.at || new Date(entry.at).toDateString() !== today || counts[entry.newStatus] === undefined) return;
      counts[entry.newStatus] += 1;
    });
  });
  return counts;
}

function foundationReportRows(map, fromDate = state.foundationReportFrom || "", toDate = state.foundationReportTo || "") {
  return (window.FoundationProgress?.progressRows(map?.hotspots || [], fromDate, toDate) || []).map((row) => ({
    ...row,
    projectId: map?.jobId || "",
    projectName: jobName(map?.jobId) || map?.name || "",
    mapId: map?.id || "",
    mapName: map?.name || ""
  }));
}

function foundationExportFilename(map, extension) {
  const project = (jobName(map?.jobId) || map?.name || "foundation-progress").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const range = state.foundationReportFrom || state.foundationReportTo
    ? `${state.foundationReportFrom || "start"}-to-${state.foundationReportTo || "present"}`
    : new Date().toISOString().slice(0, 10);
  return `crewforge-foundation-progress-${project || "project"}-${range}.${extension}`;
}

function exportFoundationCsv() {
  const map = foundationMapForJob();
  if (!map) return showToast("Select a configured foundation map first");
  const reportRows = foundationReportRows(map);
  if (!reportRows.length) return showToast("No progress was recorded in that date range / No hay avance en esas fechas");
  const headers = ["Project ID", "Project", "Map ID", "Map", "Foundation", "Current status", "Previous status", "New status", "Timestamp ISO", "Timestamp local", "Updated by", "User ID", "Correction"];
  const rows = reportRows.map((row) => [
    row.projectId,
    row.projectName,
    row.mapId,
    row.mapName,
    row.foundationId,
    row.currentStatus,
    row.previousStatus,
    row.newStatus,
    row.at,
    row.at ? foundationHistoryTime(row.at) : "",
    row.by,
    row.userId,
    row.correction ? "Yes" : "No"
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  downloadFile(foundationExportFilename(map, "csv"), `\ufeff${csv}`);
  showToast("Foundation history CSV exported");
}

function exportMortensonWeeklyCsv() {
  const map = foundationMapForJob();
  const job = jobById(map?.jobId);
  if (!map || !job) return showToast("Select a configured foundation map first");
  if (!String(job.customer || "").trim()) {
    const confirmed = confirm("This project does not have a client assigned. Is Mortenson the client?\n\nEste proyecto no tiene cliente asignado. ¿Mortenson es el cliente?");
    if (!confirmed) return showToast("Assign the correct client in Jobs / Sites before exporting / Asigne el cliente correcto antes de exportar");
    job.customer = "Mortenson";
    saveState();
  }
  if (!isMortensonProject(job)) return showToast("This export is only available for Mortenson projects / Esta exportacion es solo para proyectos Mortenson");
  if (!state.foundationReportFrom || !state.foundationReportTo) return showToast("Choose the weekly From and Through dates first / Seleccione las fechas semanales primero");
  if (state.foundationReportFrom > state.foundationReportTo) return showToast("The report start date must be before the end date / La fecha inicial debe ser anterior a la final");
  const roster = Array.isArray(job.iraRoster) ? job.iraRoster : [];
  if (!roster.length) return showToast("Add the employees to this job roster first / Agregue empleados a la lista del trabajo primero");
  const reportRows = foundationReportRows(map);
  if (!reportRows.length) return showToast("No progress was recorded in that date range / No hay avance en esas fechas");
  const employerName = job.weeklyTrackingEmployer || (job.area === "rebarInstall" ? "Reliable Rebar" : state.companyName || "");
  const report = window.FoundationProgress.mortensonWeeklyExport(reportRows, roster, employerName);
  const csv = [report.headers, ...report.rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const project = (job.name || "wind-project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const range = `${state.foundationReportFrom || "start"}-to-${state.foundationReportTo || "present"}`;
  downloadFile(`crewforge-mortenson-weekly-locations-${project}-${range}.csv`, `\ufeff${csv}`);
  showToast(report.overflowCount
    ? `CSV exported. ${report.overflowCount} locations are listed in Additional Locations.`
    : "Mortenson weekly location CSV exported");
}

function foundationHistoryTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? escapeHtml(value) : date.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function renderFoundationDetails(map, foundation) {
  if (!foundation) {
    return `<div class="foundation-details empty-state">Select a foundation marker or use the foundation list to see its status history.<span class="es">Seleccione una cimentacion para ver su historial.</span></div>`;
  }
  const history = (foundation.history || []).slice().reverse();
  return `
    <section class="foundation-details" aria-live="polite">
      <div class="split">
        <div><span class="eyebrow">Foundation / Cimentacion</span><h3>${escapeHtml(foundation.foundationId)}</h3></div>
        <span class="foundation-status-badge ${foundationStatusClass(foundation.status)}">${escapeHtml(foundationStatusMeta[foundation.status]?.label || foundation.status)}</span>
      </div>
      ${(foundation.conflicts || []).length ? `<div class="notice section-gap"><strong>Offline conflict detected.</strong> Review the history and save the correct status.<span class="es">Se detecto un conflicto sin conexion. Revise el historial y guarde el estado correcto.</span></div>` : ""}
      ${canManageFoundationMaps() ? `
        <div class="form-grid compact-form-grid section-gap">
          <label>Correct status<span class="es">Corregir estado</span><select id="foundationCorrectionStatus">${setOptions(window.FoundationProgress.STATUSES, foundation.status)}</select></label>
          <button class="secondary-action" id="saveFoundationCorrection" type="button" data-foundation-id="${escapeHtml(foundation.id)}">${t("Save correction", "Guardar correccion")}</button>
          ${state.foundationMapSetupMode ? `<button class="primary-action" id="moveFoundationHotspot" type="button" data-foundation-id="${escapeHtml(foundation.id)}">${state.foundationPinMoveId === foundation.id ? t("Cancel move", "Cancelar movimiento") : t("Move pin", "Mover punto")}</button>` : ""}
          ${state.foundationMapSetupMode ? `<button class="danger-action" id="deleteFoundationHotspot" type="button" data-foundation-id="${escapeHtml(foundation.id)}">${t("Delete hotspot", "Borrar punto")}</button>` : ""}
        </div>
      ` : ""}
      <div class="foundation-history section-gap">
        <h4>${t("Status history", "Historial de estados")}</h4>
        ${history.length ? `<ol>${history.map((entry) => `<li><strong>${escapeHtml(entry.newStatus)}</strong><span>${foundationHistoryTime(entry.at)} · ${escapeHtml(entry.by || "Unknown")}${entry.correction ? " · Correction / Correccion" : ""}</span></li>`).join("")}</ol>` : `<div class="empty-state">No progress recorded yet.<span class="es">Todavia no hay avance registrado.</span></div>`}
      </div>
    </section>
  `;
}

function foundationUnmappedIds(map) {
  const mapped = new Set((map?.hotspots || []).map((hotspot) => String(hotspot.foundationId)));
  return (map?.expectedFoundationIds || jobById(map?.jobId)?.foundationIds || []).filter((foundationId) => !mapped.has(String(foundationId)));
}

function renderFoundationProjectWizard() {
  if (!canManageFoundationMaps() || !state.foundationProjectWizardOpen) return "";
  return `
    <section class="foundation-project-wizard section-gap">
      <div class="split">
        <div>
          <h3>${t("Add wind project map", "Agregar mapa de proyecto eolico")}</h3>
          <p class="sub">Create the job and its draft map together. CrewForge will assign the next foundation ID as you tap each symbol.</p>
          <p class="sub es">Cree el trabajo y el mapa juntos. CrewForge asignara el siguiente ID al tocar cada simbolo.</p>
        </div>
        <button class="icon-button" id="cancelFoundationProject" type="button" title="Close">×</button>
      </div>
      <div class="form-grid foundation-project-grid section-gap">
        <label>Job name<span class="es">Nombre del trabajo</span><input id="foundationProjectName" placeholder="Example: Laurel Wind" /></label>
        <label>Job number (optional)<span class="es">Numero del trabajo</span><input id="foundationProjectNumber" placeholder="Example: 1126" /></label>
        <label>Customer (optional)<span class="es">Cliente</span><input id="foundationProjectCustomer" placeholder="Customer name" /></label>
        <label>Foundation prefix (optional)<span class="es">Prefijo opcional</span><input id="foundationProjectPrefix" placeholder="Blank for 1, 2, 3 or WTG-" /></label>
        <label>First number<span class="es">Primer numero</span><input id="foundationProjectFrom" type="number" min="0" step="1" value="1" /></label>
        <label>Last number<span class="es">Ultimo numero</span><input id="foundationProjectTo" type="number" min="0" step="1" value="20" /></label>
        <label class="foundation-project-file">Site map image (25 MB max)<span class="es">Imagen del mapa (25 MB max.)</span><input id="foundationProjectFile" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      </div>
      <div class="button-group">
        <button class="primary-action" id="createFoundationProject" type="button">${t("Create project and map", "Crear proyecto y mapa")}</button>
        <span class="sub">Large images are optimized for reliable offline use. PNG, JPEG, or WebP.</span>
      </div>
    </section>
  `;
}

function foundationReportRangeLabel() {
  if (!state.foundationReportFrom && !state.foundationReportTo) return "All recorded progress / Todo el avance registrado";
  return `${state.foundationReportFrom || "Beginning / Inicio"} - ${state.foundationReportTo || "Present / Presente"}`;
}

function renderFoundationPrintReport(map) {
  if (!map) return "";
  const rows = foundationReportRows(map);
  return `
    <section class="foundation-print-report">
      ${reportHeader("Foundation Progress Report", `${jobName(map.jobId)} · ${map.name}`)}
      <p><strong>Date range / Rango de fechas:</strong> ${escapeHtml(foundationReportRangeLabel())}</p>
      <h3 class="section-gap">Progress made / Avance realizado</h3>
      <div class="table-wrap">
        <table class="foundation-history-report-table">
          <thead><tr><th>Foundation<br><span class="es">Cimentacion</span></th><th>Current status<br><span class="es">Estado actual</span></th><th>Previous<br><span class="es">Anterior</span></th><th>New status<br><span class="es">Estado nuevo</span></th><th>Date and time<br><span class="es">Fecha y hora</span></th><th>Updated by<br><span class="es">Actualizado por</span></th><th>Correction<br><span class="es">Correccion</span></th></tr></thead>
          <tbody>${rows.length ? rows.map((row) => `<tr><td><strong>${escapeHtml(row.foundationId)}</strong></td><td>${escapeHtml(row.currentStatus)}</td><td>${escapeHtml(row.previousStatus || "-")}</td><td>${escapeHtml(row.newStatus || "-")}</td><td>${foundationHistoryTime(row.at)}</td><td>${escapeHtml(row.by || "-")}</td><td>${row.correction ? "Yes / Si" : "No"}</td></tr>`).join("") : `<tr><td colspan="7">No progress was recorded in this date range. / No se registro avance en este rango de fechas.</td></tr>`}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderFoundationProgress() {
  if (!canViewFoundationProgress()) return `<section class="panel"><div class="notice">You do not have access to foundation progress.</div></section>`;
  const jobs = foundationMapJobs();
  if (!jobs.some((job) => job.id === state.selectedFoundationMapJob)) state.selectedFoundationMapJob = jobs[0]?.id || "";
  const job = jobById(state.selectedFoundationMapJob);
  const map = foundationMapForJob();
  const statuses = window.FoundationProgress?.STATUSES || Object.keys(foundationStatusMeta);
  const counts = window.FoundationProgress?.counts(map?.hotspots || []) || { total: 0 };
  const daily = foundationDailyCounts(map);
  const selected = selectedFoundation(map);
  const filter = state.foundationMapFilter || "All";
  const zoom = Math.max(0.75, Math.min(4, Number(state.foundationMapZoom) || 1.5));
  const unmappedIds = foundationUnmappedIds(map);
  return `
    <section class="panel foundation-progress-panel printable-report">
      <div class="split">
        <div>
          <h2>${t("Foundation Progress Map", "Mapa de avance de cimentaciones")}</h2>
          <p class="sub">Tap a foundation once to advance one stage. Press and hold to open details. Dragging the map never changes status.</p>
          <p class="sub es">Toque una cimentacion una vez para avanzar una etapa. Mantenga presionado para ver detalles.</p>
        </div>
        <div class="foundation-map-actions">
          ${canManageFoundationMaps() ? `<button class="primary-action" id="openFoundationProjectWizard" type="button">${t("Add project map", "Agregar mapa")}</button>` : ""}
          ${map && canManageFoundationMaps() ? `<span class="tag">${map.published ? "Published / Publicado" : "Draft / Borrador"}</span>` : ""}
          ${map ? `<button class="secondary-action no-print" data-print="foundation-progress" type="button">${t("Export PDF", "Exportar PDF")}</button><button class="secondary-action no-print" id="exportFoundationCsv" type="button">${t("History CSV", "CSV historial")}</button>${canOfferMortensonExport(job) ? `<button class="primary-action no-print" id="exportMortensonWeeklyCsv" type="button">${t("Mortenson weekly CSV", "CSV semanal Mortenson")}</button>` : ""}` : ""}
          ${canManageFoundationMaps() && map ? `<button class="secondary-action" id="toggleFoundationSetup" type="button">${state.foundationMapSetupMode ? t("Finish editing", "Terminar edicion") : t("Edit map", "Editar mapa")}</button>` : ""}
        </div>
      </div>
      ${renderFoundationProjectWizard()}
      <div class="form-grid compact-form-grid section-gap">
        <label>Wind project<span class="es">Proyecto eolico</span><select id="foundationMapJobSelect">${setOptions(jobs, state.selectedFoundationMapJob, (entry) => entry.name, (entry) => entry.id)}</select></label>
        <label>Foundation details<span class="es">Detalle de cimentacion</span><select id="foundationDetailSelect"><option value="">Select foundation / Seleccione</option>${setOptions((map?.hotspots || []).slice().sort((a, b) => a.foundationId.localeCompare(b.foundationId, undefined, { numeric: true })), state.selectedFoundationId, (entry) => `${entry.foundationId} - ${entry.status}`, (entry) => entry.id)}</select></label>
        <label>Report from<span class="es">Reporte desde</span><input id="foundationReportFrom" type="date" value="${escapeHtml(state.foundationReportFrom || "")}" /></label>
        <label>Report through<span class="es">Reporte hasta</span><input id="foundationReportTo" type="date" value="${escapeHtml(state.foundationReportTo || "")}" /></label>
        <div class="foundation-zoom-controls" aria-label="Map zoom controls">
          <button class="icon-button" id="foundationZoomOut" type="button" title="Zoom out">−</button>
          <strong>${Math.round(zoom * 100)}%</strong>
          <button class="icon-button" id="foundationZoomIn" type="button" title="Zoom in">+</button>
          <button class="secondary-action table-action" id="foundationZoomReset" type="button">${t("Fit", "Ajustar")}</button>
        </div>
      </div>
      ${!jobs.length ? `<div class="empty-state section-gap">Add an active Wind Farm job before creating a foundation map.<span class="es">Agregue un proyecto eolico activo primero.</span></div>` : !map ? `
        <div class="empty-state section-gap">No map is configured for ${escapeHtml(job?.name || "this project")}. ${canManageFoundationMaps() ? `<button class="primary-action" id="createFoundationMap" type="button">${t("Create map", "Crear mapa")}</button>` : "Ask an Admin to configure it."}<span class="es">No hay mapa configurado para este proyecto.</span></div>
      ` : `
        ${state.foundationMapSetupMode ? `
          <div class="notice section-gap foundation-setup-notice">
            <strong>Admin mapping mode:</strong> tap an empty map location to add a foundation. Drag a marker to reposition it. Select a marker to inspect or delete it.<span class="es">Modo de configuracion: toque un espacio vacio para agregar una cimentacion, arrastre un punto para moverlo y seleccione un punto para revisarlo o borrarlo.</span>
            ${state.foundationPinMoveId ? `<div class="notice section-gap"><strong>${t(`Moving ${map.hotspots.find((entry) => entry.id === state.foundationPinMoveId)?.foundationId || "pin"}: tap its new location on the map.`, `Moviendo ${map.hotspots.find((entry) => entry.id === state.foundationPinMoveId)?.foundationId || "punto"}: toque la nueva ubicacion en el mapa.`)}</strong></div>` : ""}
            <div class="foundation-mapping-progress">
              <span><strong>${map.hotspots.length}</strong> mapped / ubicadas</span>
              <span><strong>${unmappedIds.length}</strong> remaining / pendientes</span>
              <span>Next / Siguiente: <strong>${escapeHtml(unmappedIds[0] || "Manual")}</strong></span>
              <span class="tag">${map.published ? "Published / Publicado" : "Draft / Borrador"}</span>
            </div>
            <label>Replace map image<span class="es">Reemplazar imagen</span><input id="foundationMapImage" type="file" accept="image/png,image/jpeg,image/webp" /></label>
            <button class="primary-action section-gap" id="publishFoundationMap" type="button">${t("Publish map", "Publicar mapa")}</button>
          </div>
        ` : ""}
        <div class="foundation-counter-grid section-gap">
          <article class="foundation-counter all"><span>Total</span><strong>${counts.total || 0}</strong></article>
          ${statuses.map((status) => `<article class="foundation-counter ${foundationStatusClass(status)}"><span>${escapeHtml(foundationStatusMeta[status]?.label || status)}<small>${escapeHtml(foundationStatusMeta[status]?.es || "")}</small></span><strong>${counts[status] || 0}</strong></article>`).join("")}
        </div>
        <div class="foundation-filter-bar section-gap" role="group" aria-label="Foundation status filter">
          ${["All", ...statuses].map((status) => `<button class="foundation-filter ${filter === status ? "active" : ""}" type="button" data-foundation-filter="${status}">${status === "All" ? t("All", "Todos") : `${escapeHtml(foundationStatusMeta[status]?.label || status)}<span class="es">${escapeHtml(foundationStatusMeta[status]?.es || "")}</span>`}</button>`).join("")}
        </div>
        <div class="foundation-map-layout section-gap">
          <div class="foundation-map-viewport" id="foundationMapViewport">
            <div class="foundation-map-stage ${state.foundationMapSetupMode ? "setup" : ""}" id="foundationMapStage" data-map-id="${escapeHtml(map.id)}" style="width:${zoom * 100}%;aspect-ratio:${map.imageWidth}/${map.imageHeight};">
              <img src="${escapeHtml(map.imageSrc)}" alt="${escapeHtml(map.name)} site map" draggable="false" />
              ${(map.hotspots || []).map((foundation) => {
                const dimmed = filter !== "All" && foundation.status !== filter;
                const meta = foundationStatusMeta[foundation.status] || foundationStatusMeta["Not Started"];
                return `<button class="foundation-hotspot ${foundationStatusClass(foundation.status)} ${dimmed ? "dimmed" : ""} ${selected?.id === foundation.id ? "selected" : ""}" type="button" data-foundation-hotspot="${escapeHtml(foundation.id)}" style="left:${foundation.x * 100}%;top:${foundation.y * 100}%;" aria-label="Foundation ${escapeHtml(foundation.foundationId)}, ${escapeHtml(foundation.status)}"><span class="foundation-marker-symbol">${escapeHtml(meta.short)}</span><span class="foundation-marker-id">${escapeHtml(foundation.foundationId)}</span></button>`;
              }).join("")}
            </div>
          </div>
          ${renderFoundationDetails(map, selected)}
        </div>
        <section class="foundation-daily-summary section-gap">
          <div><h3>${t("Today", "Hoy")}</h3><p class="sub">Stage transitions recorded today.</p></div>
          <div class="foundation-daily-grid">${statuses.slice(1).map((status) => `<div><span>${escapeHtml(status)}</span><strong>${daily[status] || 0}</strong></div>`).join("")}</div>
        </section>
      `}
      ${renderFoundationPrintReport(map)}
    </section>
  `;
}

function createFoundationMapForSelectedJob() {
  if (!canManageFoundationMaps() || !state.selectedFoundationMapJob || foundationMapForJob()) return;
  const job = jobById(state.selectedFoundationMapJob);
  state.foundationMaps = state.foundationMaps || [];
  state.foundationMaps.push({
    id: `foundation-map-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    jobId: job.id,
    name: `${job.name} Foundation Map`,
    imageSrc: "",
    imageName: "",
    imageWidth: 1,
    imageHeight: 1,
    published: false,
    expectedFoundationIds: [...(job.foundationIds || [])],
    createdAt: new Date().toISOString(),
    createdBy: actorName(),
    deletedHotspotIds: [],
    hotspots: []
  });
  state.foundationMapSetupMode = true;
  saveState();
  render();
}

function optimizedFoundationMapImage(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type.startsWith("image/")) return reject(new Error("Choose a PNG, JPEG, or WebP image"));
    if (file.size > 25 * 1024 * 1024) return reject(new Error("Site map images must be 25 MB or smaller"));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The site map could not be read"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("The selected file is not a readable map image"));
      image.onload = () => {
        const attempts = [
          { max: 2600, quality: 0.86 },
          { max: 2200, quality: 0.8 },
          { max: 1800, quality: 0.74 },
          { max: 1400, quality: 0.68 }
        ];
        let result = null;
        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.max / Math.max(image.naturalWidth, image.naturalHeight));
          const width = Math.max(1, Math.round(image.naturalWidth * scale));
          const height = Math.max(1, Math.round(image.naturalHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          result = { imageSrc: canvas.toDataURL("image/jpeg", attempt.quality), imageWidth: width, imageHeight: height, imageName: file.name, sourceBytes: file.size };
          if (result.imageSrc.length <= 700 * 1024) break;
        }
        if (!result || result.imageSrc.length > 1024 * 1024) return reject(new Error("This map could not be optimized for offline storage. Try a smaller image."));
        resolve(result);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function uniqueJobId(name) {
  const baseId = String(name || "wind-project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wind-project";
  let id = baseId;
  let counter = 2;
  while (state.jobs.some((job) => job.id === id)) {
    id = `${baseId}-${counter}`;
    counter += 1;
  }
  return id;
}

async function createFoundationProjectMap() {
  if (!canManageFoundationMaps()) return;
  const name = $("foundationProjectName")?.value.trim() || "";
  const file = $("foundationProjectFile")?.files?.[0];
  const foundationIds = window.FoundationProgress.generateMapIds(
    $("foundationProjectPrefix")?.value || "",
    $("foundationProjectFrom")?.value,
    $("foundationProjectTo")?.value
  );
  if (!name) return showToast("Enter the job name / Escriba el nombre del trabajo");
  if (state.jobs.some((job) => job.area === state.selectedArea && sameName(job.name, name))) return showToast("A job with that name already exists / Ese trabajo ya existe");
  if (!foundationIds.length) return showToast("Check the first and last foundation numbers");
  if (!file) return showToast("Choose the site map image / Seleccione la imagen del mapa");
  const button = $("createFoundationProject");
  if (button) button.disabled = true;
  try {
    const image = await optimizedFoundationMapImage(file);
    const jobId = uniqueJobId(name);
    const job = {
      id: jobId,
      name,
      number: $("foundationProjectNumber")?.value.trim() || "",
      customer: $("foundationProjectCustomer")?.value.trim() || "",
      area: state.selectedArea,
      jobType: "Wind Farm",
      foundationIds,
      customTracking: [],
      documents: [],
      status: "Active"
    };
    const map = {
      id: `foundation-map-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      jobId,
      name: `${name} Foundation Map`,
      ...image,
      published: false,
      expectedFoundationIds: foundationIds,
      createdAt: new Date().toISOString(),
      createdBy: actorName(),
      deletedHotspotIds: [],
      hotspots: []
    };
    state.jobs.push(job);
    state.foundationMaps = state.foundationMaps || [];
    state.foundationMaps.push(map);
    state.selectedFoundationMapJob = jobId;
    state.selectedFoundationId = "";
    state.foundationMapFilter = "All";
    state.foundationMapZoom = 1.5;
    state.foundationMapSetupMode = true;
    state.foundationProjectWizardOpen = false;
    logActivity("Foundation project map created", { area: state.selectedArea, job: name, count: foundationIds.length, field: image.imageName });
    saveState();
    render();
    showToast(`${name}: ${foundationIds.length} foundations ready to map`);
  } catch (error) {
    showToast(error.message || "The project map could not be created");
    if (button) button.disabled = false;
  }
}

function publishFoundationMap() {
  if (!canManageFoundationMaps()) return;
  const map = foundationMapForJob();
  if (!map) return;
  const errors = window.FoundationProgress.validateMapping(map, map.expectedFoundationIds || []);
  const messages = {
    "missing-image": "Upload the site map image first",
    "missing-hotspots": "Map at least one foundation before publishing",
    "duplicate-ids": "Remove duplicate foundation IDs before publishing",
    "incomplete-ids": `Map every expected foundation first (${foundationUnmappedIds(map).length} remaining)`
  };
  if (errors.length) return showToast(messages[errors[0]] || "Complete the map setup before publishing");
  map.published = true;
  map.publishedAt = new Date().toISOString();
  map.publishedBy = actorName();
  state.foundationMapSetupMode = false;
  logActivity("Foundation map published", { job: jobName(map.jobId), count: map.hotspots.length });
  saveState();
  render();
  showToast("Foundation map published / Mapa publicado");
}

function captureFoundationView() {
  const viewport = $("foundationMapViewport");
  return {
    pageX: window.scrollX,
    pageY: window.scrollY,
    mapLeft: viewport?.scrollLeft || 0,
    mapTop: viewport?.scrollTop || 0
  };
}

function restoreFoundationView(view) {
  if (!view) return;
  const restore = () => {
    const viewport = $("foundationMapViewport");
    if (viewport) {
      viewport.scrollLeft = view.mapLeft;
      viewport.scrollTop = view.mapTop;
    }
    window.scrollTo(view.pageX, view.pageY);
  };
  restore();
  requestAnimationFrame(() => {
    restore();
    requestAnimationFrame(restore);
  });
}

function setFoundationStatus(foundationId, requestedStatus, correction = false) {
  const view = captureFoundationView();
  const map = foundationMapForJob();
  const foundation = map?.hotspots?.find((entry) => entry.id === foundationId);
  if (!map || !foundation) return;
  if (correction ? !canManageFoundationMaps() : !canUpdateFoundationProgress()) return;
  const result = window.FoundationProgress.transition(map.hotspots, foundationId, requestedStatus, {
    at: new Date().toISOString(),
    by: actorName(),
    userId: state.auth?.uid || "",
    correction,
    deviceId: foundationDeviceId(),
    baseUpdatedAt: foundation.updatedAt || "",
    projectId: map.jobId,
    mapId: map.id
  });
  if (!result.changed) {
    if (foundation.status === "Completed") showToast("Completed foundations cannot advance / Una cimentacion completada no puede avanzar");
    return;
  }
  state.selectedFoundationId = foundation.id;
  logActivity(correction ? "Foundation status corrected" : "Foundation advanced", { job: jobName(map.jobId), foundation: foundation.foundationId, from: result.historyEntry.previousStatus, to: result.historyEntry.newStatus });
  saveState();
  render();
  restoreFoundationView(view);
  showToast(`${foundation.foundationId}: ${foundation.status}`);
}

function advanceFoundation(foundationId) {
  const foundation = foundationMapForJob()?.hotspots?.find((entry) => entry.id === foundationId);
  if (!foundation || !window.FoundationProgress.canAdvance(foundation.status)) {
    showToast("Completed foundations cannot advance / Una cimentacion completada no puede avanzar");
    return;
  }
  setFoundationStatus(foundationId, window.FoundationProgress.nextStatus(foundation.status));
}

async function deleteFoundationHotspot(foundationId) {
  if (!canManageFoundationMaps()) return;
  const map = foundationMapForJob();
  const foundation = map?.hotspots?.find((entry) => entry.id === foundationId);
  if (!foundation || !confirm(`Delete foundation hotspot ${foundation.foundationId}? Its status history will be removed from this map. / Borrar el punto ${foundation.foundationId}?`)) return;
  map.deletedHotspotIds = window.FoundationProgress.mergeDeletedHotspotIds(map.deletedHotspotIds, [foundation.id || foundation.foundationId]);
  map.hotspots = map.hotspots.filter((entry) => entry.id !== foundationId);
  if (state.foundationPinMoveId === foundationId) state.foundationPinMoveId = "";
  state.selectedFoundationId = "";
  logActivity("Foundation hotspot deleted", { job: jobName(map.jobId), foundation: foundation.foundationId });
  pendingRemoteState = null;
  persistLocalState();
  setSyncStatus("pending", "Deleting foundation pin...");
  await pushCloud(true);
  render();
  showToast(`${foundation.foundationId} pin deleted / punto borrado`);
}

async function moveFoundationHotspotAt(map, foundationId, x, y) {
  if (!canManageFoundationMaps() || !state.foundationMapSetupMode) return;
  const foundation = map?.hotspots?.find((entry) => entry.id === foundationId);
  if (!foundation) return;
  const view = captureFoundationView();
  foundation.x = window.FoundationProgress.clampCoordinate(x);
  foundation.y = window.FoundationProgress.clampCoordinate(y);
  foundation.positionUpdatedAt = new Date().toISOString();
  foundation.positionUpdatedBy = actorName();
  state.selectedFoundationId = foundation.id;
  state.foundationPinMoveId = "";
  logActivity("Foundation hotspot moved", { job: jobName(map.jobId), foundation: foundation.foundationId });
  pendingRemoteState = null;
  persistLocalState();
  setSyncStatus("pending", "Saving pin location...");
  await pushCloud(true);
  render();
  restoreFoundationView(view);
  showToast(`${foundation.foundationId} pin location saved / ubicacion guardada`);
}

function addFoundationHotspotAt(map, x, y) {
  if (!canManageFoundationMaps() || !state.foundationMapSetupMode) return;
  const view = captureFoundationView();
  const foundationId = foundationUnmappedIds(map)[0] || prompt("Foundation ID / ID de cimentacion");
  if (!foundationId?.trim()) return;
  if (map.hotspots.some((entry) => sameName(entry.foundationId, foundationId))) return showToast("That foundation ID already exists / Ese ID ya existe");
  const hotspot = {
    id: `foundation-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    foundationId: foundationId.trim(),
    x: window.FoundationProgress.clampCoordinate(x),
    y: window.FoundationProgress.clampCoordinate(y),
    status: "Not Started",
    updatedAt: "",
    updatedBy: "",
    updatedByUserId: "",
    history: []
  };
  map.hotspots.push(hotspot);
  state.selectedFoundationId = hotspot.id;
  logActivity("Foundation hotspot added", { job: jobName(map.jobId), foundation: hotspot.foundationId });
  saveState();
  render();
  restoreFoundationView(view);
  showToast(`${hotspot.foundationId} mapped / ubicado`);
}

async function uploadFoundationMapImage(event) {
  if (!canManageFoundationMaps()) return;
  const file = event.target.files?.[0];
  const map = foundationMapForJob();
  if (!file || !map) return;
  try {
    const image = await optimizedFoundationMapImage(file);
    Object.assign(map, image);
    map.published = false;
    logActivity("Foundation map image uploaded", { job: jobName(map.jobId), field: file.name });
    saveState();
    render();
    showToast("Map image saved for offline use; publish when mapping is complete");
  } catch (error) {
    showToast(error.message || "The map image could not be saved");
  }
}

function canManageIraCompliance() {
  return ["Admin", "Safety"].includes(state.selectedRole);
}

function iraCoveredJobs() {
  return (state.jobs || []).filter((job) => job.iraRequired).sort((a, b) => a.name.localeCompare(b.name));
}

function iraJobSummary(job) {
  return window.IRACompliance.calculate(job, state.iraApprentices || []);
}

function iraStatusMeta(status) {
  return {
    compliant: { label: "In target range", es: "Dentro del rango", className: "compliant" },
    below: { label: "Below target", es: "Debajo del rango", className: "below" },
    above: { label: "Above target", es: "Encima del rango", className: "above" },
    "needs-roster": { label: "Roster needed", es: "Falta la lista", className: "needs-roster" }
  }[status] || { label: status, es: status, className: "needs-roster" };
}

function iraRequiredCountText(summary) {
  if (!summary.workerCount) return "Add roster / Agregue lista";
  if (summary.minimumCount === summary.maximumCount) return `${summary.minimumCount} apprentice(s) / aprendiz(ces)`;
  if (summary.maximumCount < summary.minimumCount) return `${summary.minimumCount} minimum / minimo`;
  return `${summary.minimumCount}-${summary.maximumCount} apprentice(s) / aprendiz(ces)`;
}

function iraPiePercent(summary) {
  return Math.max(0, Math.min(100, Number(summary?.percentage) || 0));
}

function renderIraPieChart(summary) {
  const percentage = iraPiePercent(summary);
  const label = summary.workerCount ? `${preciseNumber(summary.percentage)}%` : "--";
  return `
    <div class="ira-pie-wrap">
      <div class="ira-pie-chart" style="--ira-percent:${percentage}" role="img" aria-label="${summary.apprenticeCount} apprentices out of ${summary.workerCount} workers, ${label}">
        <span><strong>${label}</strong><small>IRA</small></span>
      </div>
      <div class="ira-pie-legend">
        <span><i class="apprentice"></i>${summary.apprenticeCount} ${t("apprentices", "aprendices")}</span>
        <span><i class="worker"></i>${Math.max(0, summary.workerCount - summary.apprenticeCount)} ${t("other workers", "otros trabajadores")}</span>
      </div>
    </div>
  `;
}

function renderIraDashboardRoster(job) {
  const roster = job.iraRoster || [];
  if (!roster.length) return `<div class="empty-state ira-roster-empty">This job needs a roster.<span class="es">Este trabajo necesita una lista.</span></div>`;
  return `
    <div class="ira-card-roster">
      <h4>${t("Job roster", "Lista del trabajo")} <span>${roster.length}</span></h4>
      <ul>
        ${roster.map((worker) => {
          const apprentice = window.IRACompliance.matchingApprentice(worker.name, state.iraApprentices || []);
          return `<li class="${apprentice ? "is-apprentice" : ""}"><span><strong>${escapeHtml(worker.name)}</strong>${apprentice?.apprenticeNumber ? `<small>${escapeHtml(apprentice.apprenticeNumber)}</small>` : ""}</span><em>${apprentice ? t("Apprentice", "Aprendiz") : t("Worker", "Trabajador")}</em></li>`;
        }).join("")}
      </ul>
    </div>
  `;
}

function renderIraDashboard() {
  const jobs = iraCoveredJobs();
  const summaries = jobs.map((job) => ({ job, summary: iraJobSummary(job) }));
  const compliantCount = summaries.filter(({ summary }) => summary.status === "compliant").length;
  const assignedApprentices = summaries.reduce((sum, { summary }) => sum + summary.apprenticeCount, 0);
  return `
    <section class="panel ira-dashboard-panel">
      <div class="split">
        <div>
          <h2>${t("IRA compliance dashboard", "Panel de cumplimiento IRA")}</h2>
          <p class="sub">Monitor each covered job against its configured apprentice target. Percentages use active apprentices divided by the full job roster.</p>
          <p class="sub es">Supervise cada trabajo cubierto segun su meta configurada. El porcentaje usa aprendices activos dividido entre toda la lista del trabajo.</p>
        </div>
        <div class="history-actions no-print">
          <button class="secondary-action" type="button" onclick="exportIraComplianceCsv()">${t("Download CSV", "Descargar CSV")}</button>
          <button class="primary-action" type="button" onclick="printIraDashboard()">${t("Owner report / PDF", "Informe / PDF")}</button>
        </div>
      </div>
      <div class="metric-grid ira-metric-grid section-gap">
        <div class="metric"><span>IRA-covered jobs</span><strong>${jobs.length}</strong><small>Trabajos cubiertos</small></div>
        <div class="metric"><span>Within target</span><strong>${compliantCount} / ${jobs.length}</strong><small>Dentro del rango</small></div>
        <div class="metric"><span>Active apprentices</span><strong>${(state.iraApprentices || []).filter((apprentice) => apprentice.active).length}</strong><small>Aprendices activos</small></div>
        <div class="metric"><span>Job assignments</span><strong>${assignedApprentices}</strong><small>Asignaciones de aprendices</small></div>
      </div>
      <div class="ira-job-grid section-gap">
        ${summaries.map(({ job, summary }) => {
          const status = iraStatusMeta(summary.status);
          return `
            <article class="ira-job-card ${status.className}">
              <header>
                <div><span class="eyebrow">${escapeHtml(job.jobType || "IRA job")}</span><h3>${escapeHtml(job.name)}</h3><p class="sub">${escapeHtml(job.foreman || jobAssignedForeman(job) || "Foreman not assigned")}</p></div>
                <span class="ira-status ${status.className}">${status.label}<small>${status.es}</small></span>
              </header>
              <div class="ira-job-visuals">
                ${renderIraPieChart(summary)}
                <div class="ira-percentage"><span>Target / Meta</span><strong>${summary.minimumPercent}-${summary.maximumPercent}%</strong><small>${iraRequiredCountText(summary)}</small></div>
              </div>
              <div class="ira-job-facts">
                <span><strong>${summary.workerCount}</strong> workers<small>trabajadores</small></span>
                <span><strong>${summary.apprenticeCount}</strong> apprentices<small>aprendices</small></span>
                <span><strong>${iraRequiredCountText(summary)}</strong><small>target count / cantidad meta</small></span>
              </div>
              <div class="ira-progress" aria-label="${preciseNumber(summary.percentage)} percent"><span style="width:${Math.min(100, summary.percentage)}%"></span><i style="left:${summary.minimumPercent}%"></i><i style="left:${summary.maximumPercent}%"></i></div>
              ${renderIraDashboardRoster(job)}
              <footer><span>${job.iraRosterSourceDate ? `Roster dated ${escapeHtml(job.iraRosterSourceDate)}` : "Roster date not recorded"}</span><button class="table-button no-print" type="button" onclick="openIraJobRoster('${job.id}')">${t("Manage roster", "Administrar lista")}</button></footer>
            </article>
          `;
        }).join("") || `<div class="empty-state">No jobs are marked as IRA-covered yet.<span class="es">Todavia no hay trabajos marcados para cumplimiento IRA.</span><button class="primary-action no-print" type="button" onclick="changeTab('jobs')">${t("Add or mark a job", "Agregar o marcar trabajo")}</button></div>`}
      </div>
      <div class="notice section-gap">This planning dashboard uses the target configured for each job. Confirm the applicable contract and regulatory requirements for the project.<span class="es">Este panel usa la meta configurada para cada trabajo. Confirme los requisitos del contrato y reglamentos aplicables al proyecto.</span></div>
    </section>
  `;
}

function renderIraApprentices() {
  const apprentices = (state.iraApprentices || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  const canManage = canManageIraCompliance();
  return `
    <section class="panel">
      <div class="split">
        <div><h2>${t("Active apprentice registry", "Registro de aprendices activos")}</h2><p class="sub">Import an Apprentice Search CSV or maintain individual records here. Job rosters match against this registry.</p></div>
        ${canManage ? `<label class="file-action no-print">${t("Import apprentice CSV", "Importar CSV de aprendices")}<input type="file" accept=".csv,text/csv" onchange="importIraApprenticesCsv(event)" /></label>` : ""}
      </div>
      ${canManage ? `
        <div class="form-grid compact-form-grid section-gap no-print">
          <label>Apprentice number<span class="es">Numero de aprendiz</span><input id="iraApprenticeNumber" placeholder="TX2026..." /></label>
          <label>Full name<span class="es">Nombre completo</span><input id="iraApprenticeName" /></label>
          <label>Occupation<span class="es">Ocupacion</span><input id="iraApprenticeOccupation" placeholder="Reinforcing Ironworker Concrete" /></label>
          <label>Expected completion<span class="es">Finalizacion esperada</span><input id="iraApprenticeCompletion" type="date" /></label>
          <button class="primary-action" type="button" onclick="addIraApprentice()">${t("Add apprentice", "Agregar aprendiz")}</button>
        </div>
      ` : ""}
      <div class="table-wrap section-gap">
        <table class="ira-apprentice-table"><thead><tr><th>Active<span class="es">Activo</span></th><th>Apprentice<span class="es">Aprendiz</span></th><th>Registration<span class="es">Registro</span></th><th>Occupation<span class="es">Ocupacion</span></th><th>Start<span class="es">Inicio</span></th><th>Expected completion<span class="es">Finalizacion</span></th></tr></thead><tbody>
          ${apprentices.map((apprentice) => `<tr><td><input type="checkbox" ${apprentice.active ? "checked" : ""} ${canManage ? `onchange="setIraApprenticeActive('${apprentice.id}', this.checked)"` : "disabled"} aria-label="Active apprentice" /></td><td><strong>${escapeHtml(apprentice.name)}</strong><small>${escapeHtml(apprentice.status || "")}</small></td><td>${escapeHtml(apprentice.apprenticeNumber || "")}</td><td>${escapeHtml(apprentice.occupation || "")}</td><td>${escapeHtml(apprentice.startDate || "")}</td><td>${escapeHtml(apprentice.expectedCompletionDate || "")}</td></tr>`).join("") || `<tr><td colspan="6"><div class="empty-state">No apprentices recorded.<span class="es">No hay aprendices registrados.</span></div></td></tr>`}
        </tbody></table>
      </div>
    </section>
  `;
}

function renderIraRosters() {
  const jobs = iraCoveredJobs();
  const selected = jobs.find((job) => job.id === state.selectedIraJob) || jobs[0];
  const canManage = canManageIraCompliance();
  if (!selected) return `<section class="panel"><div class="empty-state">Mark a job as IRA-covered in Jobs / Sites first.<span class="es">Primero marque un trabajo como cubierto por IRA en Trabajos / sitios.</span><button class="primary-action" type="button" onclick="changeTab('jobs')">${t("Open Jobs / Sites", "Abrir Trabajos / sitios")}</button></div></section>`;
  const summary = iraJobSummary(selected);
  const status = iraStatusMeta(summary.status);
  const suggestions = [...new Set([...(state.people || []).map((person) => person.name), ...(state.iraApprentices || []).map((apprentice) => apprentice.name)])].sort((a, b) => a.localeCompare(b));
  return `
    <section class="panel">
      <div class="split"><div><h2>${t("IRA job rosters", "Listas de trabajos IRA")}</h2><p class="sub">The denominator is everyone on the selected roster. Active apprentice matches are identified automatically.</p></div><span class="ira-status ${status.className}">${summary.workerCount ? `${preciseNumber(summary.percentage)}%` : status.label}<small>${status.es}</small></span></div>
      <div class="form-grid compact-form-grid section-gap">
        <label>IRA job<span class="es">Trabajo IRA</span><select onchange="selectIraJob(this.value)">${jobs.map((job) => `<option value="${job.id}" ${job.id === selected.id ? "selected" : ""}>${escapeHtml(job.name)}</option>`).join("")}</select></label>
        <label>Roster date<span class="es">Fecha de la lista</span><input type="date" value="${escapeHtml(selected.iraRosterSourceDate || "")}" ${canManage ? `onchange="updateIraRosterDate('${selected.id}', this.value)"` : "disabled"} /></label>
        <label>Minimum %<span class="es">Minimo %</span><input type="number" min="0" max="100" step="0.1" value="${selected.iraMinimumPercent}" ${canManage ? `onchange="updateIraJobTarget('${selected.id}', 'iraMinimumPercent', this.value)"` : "disabled"} /></label>
        <label>Maximum %<span class="es">Maximo %</span><input type="number" min="0" max="100" step="0.1" value="${selected.iraMaximumPercent}" ${canManage ? `onchange="updateIraJobTarget('${selected.id}', 'iraMaximumPercent', this.value)"` : "disabled"} /></label>
      </div>
      ${canManage ? `<div class="form-grid compact-form-grid section-gap no-print"><label>Add worker<span class="es">Agregar trabajador</span><input id="iraRosterWorkerName" list="iraWorkerSuggestions" placeholder="Full name / Nombre completo" /></label><datalist id="iraWorkerSuggestions">${suggestions.map((name) => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist><button class="primary-action" type="button" onclick="addIraRosterWorker('${selected.id}')">${t("Add to roster", "Agregar a lista")}</button></div>` : ""}
      <div class="ira-roster-summary section-gap"><strong>${summary.workerCount}</strong><span>workers / trabajadores</span><strong>${summary.apprenticeCount}</strong><span>active apprentices / aprendices activos</span><strong>${preciseNumber(summary.percentage)}%</strong><span>current percentage / porcentaje actual</span></div>
      <div class="table-wrap section-gap"><table><thead><tr><th>Worker<span class="es">Trabajador</span></th><th>IRA status<span class="es">Estado IRA</span></th><th>Apprentice registration<span class="es">Registro de aprendiz</span></th><th class="no-print">Action<span class="es">Accion</span></th></tr></thead><tbody>
        ${(selected.iraRoster || []).map((worker) => {
          const apprentice = window.IRACompliance.matchingApprentice(worker.name, state.iraApprentices || []);
          return `<tr><td><strong>${escapeHtml(worker.name)}</strong></td><td>${apprentice ? `<span class="tag ira-apprentice-match">Active apprentice / Aprendiz activo</span>` : `<span class="sub">Worker / Trabajador</span>`}</td><td>${escapeHtml(apprentice?.apprenticeNumber || "")}</td><td class="no-print"><button class="danger-action table-action" type="button" onclick="removeIraRosterWorker('${selected.id}', '${worker.id}')" ${canManage ? "" : "disabled"}>${t("Remove", "Quitar")}</button></td></tr>`;
        }).join("") || `<tr><td colspan="4"><div class="empty-state">This job needs a roster.<span class="es">Este trabajo necesita una lista.</span></div></td></tr>`}
      </tbody></table></div>
    </section>
  `;
}

function renderIraJobClassification() {
  const allJobs = state.jobs || [];
  const jobs = allJobs.filter((job) => state.selectedIraClassificationArea === "all" || job.area === state.selectedIraClassificationArea).slice().sort((a, b) => {
    const areaCompare = String(areas[a.area]?.label || a.area || "").localeCompare(String(areas[b.area]?.label || b.area || ""));
    return areaCompare || a.name.localeCompare(b.name);
  });
  const canManage = canManageIraCompliance();
  const areaOptions = [{ id: "all", name: "All departments / Todos los departamentos" }, ...visibleAreaEntries().map(([id, info]) => ({ id, name: `${info.label} / ${info.es}` }))];
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Classify IRA jobs", "Clasificar trabajos IRA")}</h2>
          <p class="sub">Only jobs you classify as IRA will receive a target, roster, and compliance chart.</p>
          <p class="sub es">Solo los trabajos que clasifique como IRA tendran meta, lista y grafica de cumplimiento.</p>
        </div>
        <span class="tag">${allJobs.filter((job) => job.iraRequired).length} IRA</span>
      </div>
      <div class="form-grid compact-form-grid section-gap no-print"><label>Department filter<span class="es">Filtro de departamento</span><select onchange="setIraClassificationArea(this.value)">${areaOptions.map((option) => `<option value="${option.id}" ${option.id === state.selectedIraClassificationArea ? "selected" : ""}>${escapeHtml(option.name)}</option>`).join("")}</select></label></div>
      ${!canManage ? `<div class="notice section-gap">Only Admin or Safety can change IRA job classifications.<span class="es">Solo Admin o Seguridad puede cambiar la clasificacion IRA.</span></div>` : ""}
      <div class="table-wrap section-gap">
        <table class="ira-classification-table">
          <thead><tr><th>Job<span class="es">Trabajo</span></th><th>Department / type<span class="es">Departamento / tipo</span></th><th>Status<span class="es">Estado</span></th><th>IRA job<span class="es">Trabajo IRA</span></th><th>Target range<span class="es">Rango meta</span></th><th>Roster<span class="es">Lista</span></th></tr></thead>
          <tbody>
            ${jobs.map((job) => `<tr class="${job.iraRequired ? "ira-classified-row" : ""}">
              <td><strong>${escapeHtml(job.name)}</strong><small>${escapeHtml(job.number || "")}</small></td>
              <td>${escapeHtml(areas[job.area]?.label || job.area || "")}<small>${escapeHtml(job.jobType || "")}</small></td>
              <td>${escapeHtml(job.status || "Active")}</td>
              <td><label class="ira-classification-toggle"><input type="checkbox" ${job.iraRequired ? "checked" : ""} ${canManage ? `onchange="setJobIraRequirement('${job.id}', this.checked)"` : "disabled"} /><span>${job.iraRequired ? t("IRA job", "Trabajo IRA") : t("Classify as IRA", "Clasificar como IRA")}</span></label></td>
              <td>${job.iraRequired ? `<div class="ira-target-inputs"><label>Min<input type="number" min="0" max="100" step="0.1" value="${Number(job.iraMinimumPercent ?? 15)}" ${canManage ? `onchange="updateIraJobTarget('${job.id}', 'iraMinimumPercent', this.value)"` : "disabled"} /></label><label>Max<input type="number" min="0" max="100" step="0.1" value="${Number(job.iraMaximumPercent ?? 20)}" ${canManage ? `onchange="updateIraJobTarget('${job.id}', 'iraMaximumPercent', this.value)"` : "disabled"} /></label></div>` : `<span class="sub">Not applicable<br><small>No aplica</small></span>`}</td>
              <td>${job.iraRequired ? `<button class="table-button" type="button" onclick="openIraJobRoster('${job.id}')">${t("Open roster", "Abrir lista")}</button>` : `<span class="sub">--</span>`}</td>
            </tr>`).join("") || `<tr><td colspan="6"><div class="empty-state">No jobs have been added yet.<span class="es">Todavia no hay trabajos.</span><button class="primary-action" type="button" onclick="changeTab('jobs')">${t("Add a job", "Agregar trabajo")}</button></div></td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="notice section-gap">Unclassifying a job removes it from the IRA dashboard but keeps its saved roster for later use.<span class="es">Quitar la clasificacion oculta el trabajo del panel IRA, pero conserva su lista para uso futuro.</span></div>
    </section>
  `;
}

function setIraClassificationArea(areaId) {
  if (areaId !== "all" && (!areas[areaId] || areas[areaId].archived)) return;
  state.selectedIraClassificationArea = areaId;
  saveState();
  render();
}

function renderIraCompliance() {
  const tabs = [
    ["dashboard", "Dashboard", "Panel"],
    ["apprentices", "Active apprentices", "Aprendices activos"],
    ["rosters", "Job rosters", "Listas de trabajos"],
    ["classification", "Classify jobs", "Clasificar trabajos"]
  ];
  return `
    <div class="assessment-tabs ira-tabs no-print" role="tablist">${tabs.map(([id, en, es]) => `<button class="assessment-tab-button ${state.selectedIraTab === id ? "active" : ""}" type="button" onclick="setIraTab('${id}')">${en}<span class="es">${es}</span></button>`).join("")}</div>
    ${state.selectedIraTab === "apprentices" ? renderIraApprentices() : state.selectedIraTab === "rosters" ? renderIraRosters() : state.selectedIraTab === "classification" ? renderIraJobClassification() : renderIraDashboard()}
  `;
}

function setIraTab(tab) {
  if (!["dashboard", "apprentices", "rosters", "classification"].includes(tab)) return;
  state.selectedIraTab = tab;
  saveState();
  render();
}

function openIraJobRoster(jobId) {
  state.selectedIraJob = jobId;
  state.selectedIraTab = "rosters";
  saveState();
  render();
}

function selectIraJob(jobId) {
  if (!iraCoveredJobs().some((job) => job.id === jobId)) return;
  state.selectedIraJob = jobId;
  saveState();
  render();
}

function addIraApprentice() {
  if (!canManageIraCompliance()) return;
  const name = $("iraApprenticeName")?.value.trim() || "";
  const apprenticeNumber = $("iraApprenticeNumber")?.value.trim() || "";
  if (!name) return showToast("Enter the apprentice's name / Escriba el nombre del aprendiz");
  if ((state.iraApprentices || []).some((apprentice) => window.IRACompliance.namesMatch(apprentice.name, name) || (apprenticeNumber && apprentice.apprenticeNumber === apprenticeNumber))) return showToast("That apprentice already exists / Ese aprendiz ya existe");
  state.iraApprentices.push({
    id: `ira-apprentice-${Date.now()}`,
    apprenticeNumber,
    name,
    occupation: $("iraApprenticeOccupation")?.value.trim() || "",
    status: "RE",
    active: true,
    employerNumber: "",
    employerName: state.companyName || "",
    startDate: "",
    registrationDate: "",
    expectedCompletionDate: $("iraApprenticeCompletion")?.value || ""
  });
  logActivity("IRA apprentice added", { employee: name, field: apprenticeNumber });
  saveState();
  render();
  showToast(`${name} added`);
}

function setIraApprenticeActive(apprenticeId, active) {
  if (!canManageIraCompliance()) return;
  const apprentice = state.iraApprentices.find((entry) => entry.id === apprenticeId);
  if (!apprentice) return;
  apprentice.active = Boolean(active);
  logActivity("IRA apprentice status changed", { employee: apprentice.name, to: active ? "Active" : "Inactive" });
  saveState();
  render();
}

function iraDateValue(value) {
  const text = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return "";
  return `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`;
}

async function importIraApprenticesCsv(event) {
  if (!canManageIraCompliance()) return;
  const file = event.target.files?.[0];
  if (!file) return;
  const records = window.IRACompliance.parseCsv(await file.text());
  let imported = 0;
  records.forEach((record) => {
    const name = [record["first name"], record["middle name"], record["last name"]].filter(Boolean).join(" ").trim();
    if (!name) return;
    const apprenticeNumber = record["apprentice number"] || "";
    const existing = state.iraApprentices.find((apprentice) => (apprenticeNumber && apprentice.apprenticeNumber === apprenticeNumber) || window.IRACompliance.namesMatch(apprentice.name, name));
    const values = {
      apprenticeNumber,
      name,
      occupation: record["occupation title"] || "",
      status: record.status || "RE",
      active: !/cancel|complete|inactive/i.test(record.status || ""),
      employerNumber: record["employer number"] || "",
      employerName: record["employer name"] || "",
      startDate: iraDateValue(record["date apprenticeship begins"]),
      registrationDate: iraDateValue(record["registration date"]),
      expectedCompletionDate: iraDateValue(record["expected completion date"])
    };
    if (existing) Object.assign(existing, values);
    else state.iraApprentices.push({ id: `ira-apprentice-${Date.now()}-${imported}`, ...values });
    imported += 1;
  });
  logActivity("IRA apprentice CSV imported", { field: file.name, count: imported });
  saveState();
  render();
  showToast(`${imported} apprentice record(s) imported`);
}

function addIraRosterWorker(jobId) {
  if (!canManageIraCompliance()) return;
  const job = jobById(jobId);
  const name = $("iraRosterWorkerName")?.value.trim() || "";
  if (!job || !name) return showToast("Enter a worker name / Escriba el nombre del trabajador");
  job.iraRoster = job.iraRoster || [];
  if (job.iraRoster.some((worker) => window.IRACompliance.namesMatch(worker.name, name))) return showToast("That worker is already on this roster / Ese trabajador ya esta en la lista");
  job.iraRoster.push({ id: `ira-worker-${Date.now()}`, name, addedAt: timestamp(), addedBy: actorName() });
  logActivity("IRA roster worker added", { job: job.name, employee: name });
  saveState();
  render();
}

function removeIraRosterWorker(jobId, workerId) {
  if (!canManageIraCompliance()) return;
  const job = jobById(jobId);
  const worker = job?.iraRoster?.find((entry) => entry.id === workerId);
  if (!job || !worker || !confirm(`Remove ${worker.name} from ${job.name}?`)) return;
  job.iraRoster = job.iraRoster.filter((entry) => entry.id !== workerId);
  logActivity("IRA roster worker removed", { job: job.name, employee: worker.name });
  saveState();
  render();
}

function updateIraRosterDate(jobId, value) {
  if (!canManageIraCompliance()) return;
  const job = jobById(jobId);
  if (!job) return;
  job.iraRosterSourceDate = dateInputValue(value, "");
  saveState();
  render();
}

function updateIraJobTarget(jobId, field, value) {
  if (!canManageIraCompliance() || !["iraMinimumPercent", "iraMaximumPercent"].includes(field)) return;
  const job = jobById(jobId);
  if (!job) return;
  job[field] = Math.max(0, Math.min(100, Number(value) || 0));
  if (job.iraMinimumPercent > job.iraMaximumPercent) {
    if (field === "iraMinimumPercent") job.iraMaximumPercent = job.iraMinimumPercent;
    else job.iraMinimumPercent = job.iraMaximumPercent;
  }
  saveState();
  render();
}

function setJobIraRequirement(jobId, required) {
  if (!["Admin", "Safety"].includes(state.selectedRole)) return;
  const job = jobById(jobId);
  if (!job) return;
  job.iraRequired = Boolean(required);
  job.iraMinimumPercent = Number(job.iraMinimumPercent ?? 15);
  job.iraMaximumPercent = Number(job.iraMaximumPercent ?? 20);
  job.iraRoster = Array.isArray(job.iraRoster) ? job.iraRoster : [];
  if (required) state.selectedIraJob = job.id;
  logActivity(required ? "Job marked IRA-covered" : "IRA coverage removed from job", { job: job.name });
  saveState();
  render();
  showToast(required ? `${job.name} classified as an IRA job / clasificado como trabajo IRA` : `${job.name} removed from IRA dashboard / quitado del panel IRA`);
}

function exportIraComplianceCsv() {
  const lines = [["Job", "Job type", "Roster date", "Total workers", "Active apprentices", "Apprentice percentage", "Target minimum", "Target maximum", "Status"]];
  iraCoveredJobs().forEach((job) => {
    const summary = iraJobSummary(job);
    lines.push([job.name, job.jobType || "", job.iraRosterSourceDate || "", summary.workerCount, summary.apprenticeCount, preciseNumber(summary.percentage), summary.minimumPercent, summary.maximumPercent, iraStatusMeta(summary.status).label]);
  });
  downloadFile(`crewforge-ira-compliance-${localDateInputValue()}.csv`, `\ufeff${lines.map((line) => line.map(csvCell).join(",")).join("\n")}`);
}

function printIraDashboard() {
  const jobs = iraCoveredJobs();
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to create the PDF report / Permita ventanas emergentes");
  const logo = new URL(asset("./assets/valor-steel-logo.png"), window.location.href).href;
  const generated = new Date().toLocaleString();
  win.document.write(`<!doctype html><html><head><title>IRA Compliance Dashboard</title><style>
    *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,sans-serif;color:#102033;margin:0;padding:28px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #b98717;padding-bottom:16px;margin-bottom:22px}header img{max-width:150px;max-height:70px}h1{margin:0 0 5px;font-size:26px}p{margin:4px 0;color:#536170}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}.metric{border:1px solid #aab5bf;padding:12px}.metric strong{display:block;font-size:24px}.job{border:1px solid #9ba8b3;margin:14px 0;break-inside:avoid}.job header{border:0;background:#e8edf1;margin:0;padding:10px 12px}.job h2{font-size:18px;margin:0}.job-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:1px;background:#b6c0c8}.job-grid div{background:white;padding:12px}.job-grid strong{display:block;font-size:18px}.status{font-weight:bold}.compliant{color:#126c3b}.below,.above{color:#a23b15}.needs-roster{color:#6c7780}.job-body{display:grid;grid-template-columns:150px 1fr;gap:12px;padding:10px}.pie{width:120px;height:120px;border-radius:50%;background:conic-gradient(#126c3b calc(var(--p)*1%),#dfe5e9 0);display:grid;place-items:center;margin:auto}.pie:after{content:"";width:72px;height:72px;border-radius:50%;background:white}.pie-label{position:absolute;text-align:center;font-weight:bold;font-size:17px}.pie-wrap{position:relative;display:grid;place-items:center}.pie-wrap small{display:block;font-size:9px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #b6c0c8;text-align:left;padding:7px;font-size:11px}th{background:#edf1f4}.apprentice-row td{background:#e6f3eb}.badge{display:inline-block;border:1px solid #75a98a;background:#e6f3eb;color:#126c3b;padding:3px 5px;font-weight:bold}footer{margin-top:22px;border-top:1px solid #c8d0d6;padding-top:12px;font-size:10px;color:#5c6872}@media print{body{padding:10mm}@page{size:letter landscape;margin:10mm}}
  </style></head><body><header><div><h1>IRA Compliance Dashboard</h1><p>Panel de cumplimiento IRA</p><strong>${escapeHtml(state.companyName || "Valor Steel")}</strong><p>Generated / Generado: ${escapeHtml(generated)}</p></div><img src="${logo}" alt="Company logo" /></header>
  <div class="summary"><div class="metric"><span>Covered jobs / Trabajos</span><strong>${jobs.length}</strong></div><div class="metric"><span>Active apprentices / Aprendices activos</span><strong>${(state.iraApprentices || []).filter((entry) => entry.active).length}</strong></div><div class="metric"><span>Within target / Dentro del rango</span><strong>${jobs.filter((job) => iraJobSummary(job).status === "compliant").length} / ${jobs.length}</strong></div></div>
  ${jobs.map((job) => { const summary = iraJobSummary(job); const status = iraStatusMeta(summary.status); const pie = iraPiePercent(summary); return `<section class="job"><header><h2>${escapeHtml(job.name)}</h2><p>${escapeHtml(job.jobType || "")} · Roster / Lista: ${escapeHtml(job.iraRosterSourceDate || "Not recorded")}</p></header><div class="job-grid"><div><span>Workers<br>Trabajadores</span><strong>${summary.workerCount}</strong></div><div><span>Apprentices<br>Aprendices</span><strong>${summary.apprenticeCount}</strong></div><div><span>Percentage<br>Porcentaje</span><strong>${preciseNumber(summary.percentage)}%</strong></div><div><span>Target<br>Meta</span><strong>${summary.minimumPercent}-${summary.maximumPercent}%</strong></div><div><span>Status<br>Estado</span><strong class="status ${status.className}">${status.label}</strong><small>${status.es}</small></div></div><div class="job-body"><div class="pie-wrap"><div class="pie" style="--p:${pie}"></div><div class="pie-label">${summary.workerCount ? `${preciseNumber(summary.percentage)}%` : "--"}<small>IRA</small></div></div><table><thead><tr><th>Worker / Trabajador</th><th>IRA status / Estado IRA</th><th>Registration / Registro</th></tr></thead><tbody>${(job.iraRoster || []).map((worker) => { const apprentice = window.IRACompliance.matchingApprentice(worker.name, state.iraApprentices || []); return `<tr class="${apprentice ? "apprentice-row" : ""}"><td>${escapeHtml(worker.name)}</td><td>${apprentice ? `<span class="badge">Apprentice / Aprendiz</span>` : "Worker / Trabajador"}</td><td>${escapeHtml(apprentice?.apprenticeNumber || "")}</td></tr>`; }).join("") || `<tr><td colspan="3">Roster needed / Falta la lista</td></tr>`}</tbody></table></div></section>`; }).join("")}
  <footer>This report reflects CrewForge roster data and each job's configured target range. Verify all applicable contract, program, and regulatory requirements. / Este informe refleja las listas de CrewForge y la meta configurada de cada trabajo. Verifique todos los requisitos aplicables.</footer><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),350));<\/script></body></html>`);
  win.document.close();
}

function renderJobs() {
  const admin = ["Admin", "Payroll"].includes(state.selectedRole);
  const areaOptions = visibleAreaEntries().map(([id, info]) => ({ id, name: info.label }));
  const isSolar = state.selectedArea === "solarPiles";
  const jobTypes = jobTypeOptionsForArea();
  const selectedJobType = isSolar ? "" : state.jobDraftType || jobTypes[0] || "";
  const visibleJobs = allJobsForArea();
  return `
    <section class="panel">
      <div class="split">
        <div><h2>${t("Jobs", "Trabajos")}</h2><p class="sub">Office users add jobs here. Foremen only pick from active jobs assigned to their operating area.</p></div>
      </div>
      ${!admin ? `<div class="notice">Only Payroll/Admin can add or change jobs. <span class="es">Solo Payroll/Admin puede agregar o cambiar trabajos.</span></div>` : ""}
      <div class="form-grid section-gap">
        <label>Operating area<span class="es">Area de trabajo</span><select id="jobArea" ${!admin ? "disabled" : ""}>${setOptions(areaOptions, state.selectedArea, (item) => item.name, (item) => item.id)}</select></label>
        ${isSolar ? `
          <label>Client<span class="es">Cliente</span><select id="jobCustomerInput" ${!admin ? "disabled" : ""}>${setOptions(state.jobLists.solarClients, state.jobLists.solarClients[0] || "")}</select></label>
          <label>Job name list<span class="es">Lista de trabajos</span><select id="solarJobNameSelect" ${!admin ? "disabled" : ""}><option value="">Select saved job</option>${setOptions(state.jobLists.solarJobNames, "")}</select></label>
          <label>Or type job name<span class="es">O escriba trabajo</span><input id="jobNameInput" placeholder="Job name" ${!admin ? "disabled" : ""} /></label>
          <label>Job number<span class="es">Numero</span><input id="jobNumberInput" placeholder="Optional" ${!admin ? "disabled" : ""} /></label>
        ` : `
          <label>Job type<span class="es">Tipo de trabajo</span><select id="jobTypeInput" ${!admin ? "disabled" : ""}>${setOptions(jobTypes, selectedJobType)}</select></label>
          <label>Job name<span class="es">Nombre del trabajo</span><input id="jobNameInput" placeholder="Project name" ${!admin ? "disabled" : ""} /></label>
          <label>Job number<span class="es">Numero</span><input id="jobNumberInput" placeholder="Optional" ${!admin ? "disabled" : ""} /></label>
          <label>Customer<span class="es">Cliente</span><input id="jobCustomerInput" placeholder="Optional" ${!admin ? "disabled" : ""} /></label>
        `}
        <label>Status<span class="es">Estado</span><select id="jobStatusInput" ${!admin ? "disabled" : ""}>${setOptions(jobStatuses, "Active")}</select></label>
        <label class="checkbox-tile ira-job-form-toggle"><input id="jobIraRequired" type="checkbox" ${!admin ? "disabled" : ""} /><span>IRA compliance required<small>Requiere cumplimiento IRA</small></span></label>
        <label>IRA minimum %<span class="es">Minimo IRA %</span><input id="jobIraMinimum" type="number" min="0" max="100" step="0.1" value="15" ${!admin ? "disabled" : ""} /></label>
        <label>IRA maximum %<span class="es">Maximo IRA %</span><input id="jobIraMaximum" type="number" min="0" max="100" step="0.1" value="20" ${!admin ? "disabled" : ""} /></label>
        <button class="primary-action" id="saveJob" type="button" ${!admin ? "disabled" : ""}>${t("Add job", "Agregar trabajo")}</button>
      </div>
      ${admin && state.selectedArea === "rebarInstall" && selectedJobType === "Wind Farm" ? `
        <div class="job-list-setup section-gap">
          <div>
            <h3>${t("Wind farm foundation IDs", "IDs de cimentaciones")}</h3>
            <p class="sub">For wind farm jobs, generate the foundation list once so foremen choose from a dropdown instead of typing IDs.</p>
          </div>
          <div class="form-grid compact-form-grid">
            <label>Prefix<span class="es">Prefijo</span><input id="foundationPrefix" placeholder="T" value="T" /></label>
            <label>From<span class="es">Desde</span><input id="foundationFrom" type="number" min="1" step="1" placeholder="1" /></label>
            <label>To<span class="es">Hasta</span><input id="foundationTo" type="number" min="1" step="1" placeholder="82" /></label>
            <label>Preview<span class="es">Vista previa</span><input value="Example: T001 to T082" disabled /></label>
          </div>
        </div>
      ` : ""}
      ${admin && selectedJobType === "Commercial" ? `
        <div class="job-list-setup section-gap">
          <div>
            <h3>${t("Custom production tracking", "Seguimiento personalizado")}</h3>
            <p class="sub">For commercial work, define the production items this job needs. Foremen will enter completed amounts against these lines.</p>
          </div>
          <div class="custom-tracking-grid">
            ${[1, 2, 3]
              .map(
                (index) => `
                  <label>Tracking item ${index}<span class="es">Partida ${index}</span><input id="customTrackName${index}" placeholder="Embed plates" /></label>
                  <label>Unit<span class="es">Unidad</span><input id="customTrackUnit${index}" placeholder="pieces, LF, each" /></label>
                  <label>Total planned<span class="es">Total planeado</span><input id="customTrackPlanned${index}" type="number" min="0" step="0.01" placeholder="0" /></label>
                `
              )
              .join("")}
          </div>
        </div>
      ` : ""}
      ${admin && isSolar ? renderSolarListsSetup() : ""}
      ${admin && selectedJobType !== "Wind Farm" ? `
        <div class="job-production-setup section-gap">
          <div>
            <h3>${t("Optional production setup", "Configuracion opcional de produccion")}</h3>
            <p class="sub">Add the first control code now if it is ready. Foreman assignment can be left blank and handled later.</p>
          </div>
          <div class="form-grid compact-form-grid">
            <label>Assign to foreman<span class="es">Asignar a capataz</span><select id="jobProdForeman"><option value="">Unassigned</option>${setOptions(foremenForArea().map((person) => person.name), "")}</select></label>
            <label>Control code<span class="es">Codigo</span><input id="jobProdCode" placeholder="ACA" /></label>
            <label>Description<span class="es">Descripcion</span><input id="jobProdDescription" placeholder="DE6 / 4-78D or Cage" /></label>
            <label>Total amount<span class="es">Cantidad total</span><input id="jobProdQuantity" type="number" min="0" step="1" placeholder="4" /></label>
            <label>Total weight<span class="es">Peso total</span><input id="jobProdWeight" type="number" min="0" step="1" placeholder="18445" /></label>
          </div>
        </div>
      ` : ""}
      <div class="table-wrap section-gap">
        <table>
          <thead><tr><th>Job</th><th>Area</th><th>Type</th><th>IRA</th><th>Foundations</th><th>Number</th><th>Customer</th><th>Foreman</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${visibleJobs.length ? visibleJobs
              .map((job) => `<tr>
                <td>${admin ? `<input class="table-input" style="min-width:170px;" data-edit-job-name="${job.id}" value="${escapeHtml(job.name || "")}" />` : `<strong>${job.name}</strong>`}</td>
                <td>${areas[job.area]?.label || job.area}</td>
                <td>${admin ? `<select class="table-select" data-edit-job-type="${job.id}">${setOptions(jobTypeOptionsForArea(job.area), job.jobType || "")}</select>` : (job.jobType || "")}</td>
                <td><label class="ira-table-check"><input type="checkbox" ${job.iraRequired ? "checked" : ""} ${admin ? `onchange="setJobIraRequirement('${job.id}', this.checked)"` : "disabled"} /><span>${job.iraRequired ? `${job.iraMinimumPercent ?? 15}-${job.iraMaximumPercent ?? 20}%` : "No"}</span></label></td>
                <td>${job.jobType === "Wind Farm" && admin ? `
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="tag">${job.foundationIds?.length || 0}</span>
                    <label style="display:flex;flex-direction:column;font-size:10px;color:#64748b;gap:2px;">Letter<input class="table-input" style="width:52px;font-size:15px;text-align:center;" data-fnd-prefix="${job.id}" value="${foundationPrefixOf(job)}" maxlength="3" placeholder="T" title="Letter prefix" /></label>
                    <label style="display:flex;flex-direction:column;font-size:10px;color:#64748b;gap:2px;">From<input class="table-input" style="width:72px;font-size:15px;" data-fnd-from="${job.id}" type="number" inputmode="numeric" min="1" step="1" placeholder="1" title="From number" /></label>
                    <label style="display:flex;flex-direction:column;font-size:10px;color:#64748b;gap:2px;">To<input class="table-input" style="width:72px;font-size:15px;" data-fnd-to="${job.id}" type="number" inputmode="numeric" min="1" step="1" placeholder="120" title="To number" /></label>
                    <button class="secondary-action table-action" data-set-foundations="${job.id}" type="button">Set</button>
                  </div>` : (job.foundationIds?.length || "")}</td>
                <td>${admin ? `<input class="table-input" style="width:110px;" data-edit-job-number="${job.id}" value="${escapeHtml(job.number || "")}" />` : (job.number || "")}</td>
                <td>${admin ? `<input class="table-input" style="min-width:120px;" data-edit-job-customer="${job.id}" value="${escapeHtml(job.customer || "")}" />` : (job.customer || "")}</td>
                <td><select class="table-select" data-job-foreman="${job.id}" ${!admin ? "disabled" : ""}><option value="">Unassigned</option>${setOptions(foremenForArea().map((person) => person.name), jobAssignedForeman(job))}</select></td>
                <td><select class="table-select" data-job-status="${job.id}" ${!admin ? "disabled" : ""}>${setOptions(jobStatuses, job.status || "Active")}</select></td>
                <td>${job.jobType === "Wind Farm" ? `<button class="table-button" data-open-foundation-map="${job.id}" type="button">Progress map<span class="es">Mapa de avance</span></button> ` : ""}${admin && job.jobType === "T-line Substation" ? `<button class="secondary-action table-action" data-edit-codes="${job.id}" type="button">Edit codes<span class="es">Editar codigos</span></button> ` : ""}<button class="danger-action table-action" data-delete-job="${job.id}" type="button" ${!admin ? "disabled" : ""}>Delete<span class="es">Borrar</span></button></td>
              </tr>`)
              .join("") : `<tr><td colspan="10"><strong>No jobs for ${areas[state.selectedArea]?.label || "this area"} yet.</strong><span class="es">No hay trabajos para esta area.</span></td></tr>`}
          </tbody>
        </table>
      </div>
      ${admin && state.editingJobCodes ? renderJobCodeEditor(state.editingJobCodes) : ""}
    </section>
  `;
}

function renderJobCodeEditor(jobId) {
  const job = jobById(jobId);
  if (!job) return "";
  const codes = state.production.filter((item) => item.jobId === jobId);
  return `
    <div class="section-gap" style="border:1px solid #d7dee6;border-radius:12px;padding:16px;background:#fbfcfe;">
      <div class="split">
        <div><h3>${t("Control codes", "Codigos de control")} — ${escapeHtml(job.name)}</h3><p class="sub">${t("Edit each code's amount and weight, or add new codes.", "Edite la cantidad y el peso de cada codigo, o agregue codigos nuevos.")}</p></div>
        <button class="secondary-action" data-close-codes type="button">${t("Close", "Cerrar")}</button>
      </div>
      <div class="table-wrap section-gap">
        <table>
          <thead><tr><th>Code</th><th>Description</th><th>Total amount</th><th>Total weight</th><th></th></tr></thead>
          <tbody>
            ${codes.length ? codes.map((item) => `<tr>
              <td><strong>${escapeHtml(item.code || "")}</strong></td>
              <td><input class="table-input" style="min-width:150px;" data-jobcode-desc="${item.id}" value="${escapeHtml(item.description || "")}" /></td>
              <td><input class="table-input" style="width:90px;" data-jobcode-qty="${item.id}" type="number" min="0" step="1" value="${productionQuantity(item) || 0}" /></td>
              <td><input class="table-input" style="width:110px;" data-jobcode-weight="${item.id}" type="number" min="0" step="1" value="${item.planned || 0}" /></td>
              <td><button class="danger-action table-action" data-remove-production="${item.id}" type="button">${t("Remove", "Quitar")}</button></td>
            </tr>`).join("") : `<tr><td colspan="5"><span class="sub">${t("No control codes yet.", "Sin codigos todavia.")}</span></td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="form-grid compact-form-grid section-gap">
        <label>${t("New control code", "Nuevo codigo")}<input id="addCodeCode" placeholder="AI2" /></label>
        <label>${t("Description", "Descripcion")}<input id="addCodeDesc" placeholder="WEST - S1" /></label>
        <label>${t("Total amount", "Cantidad total")}<input id="addCodeQty" type="number" min="0" step="1" placeholder="1" /></label>
        <label>${t("Total weight", "Peso total")}<input id="addCodeWeight" type="number" min="0" step="1" placeholder="33716" /></label>
        <button class="secondary-action" data-add-code="${jobId}" type="button">${t("Add code", "Agregar codigo")}</button>
      </div>
    </div>
  `;
}

function renderSolarListsSetup() {
  return `
    <div class="job-list-setup section-gap">
      <div>
        <h3>${t("Solar Piles lists", "Listas de pilotes solares")}</h3>
        <p class="sub">Admin maintains the client and job-name choices used for Solar Piles jobs.</p>
      </div>
      <div class="job-list-grid">
        <label>Add client<span class="es">Agregar cliente</span><input id="solarClientName" placeholder="Client name" /></label>
        <button class="secondary-action compact-add" id="addSolarClient" type="button">${t("Add client", "Agregar cliente")}</button>
        <label>Add job name<span class="es">Agregar trabajo</span><input id="solarSavedJobName" placeholder="Job name" /></label>
        <button class="secondary-action compact-add" id="addSolarJobName" type="button">${t("Add job name", "Agregar trabajo")}</button>
      </div>
      <div class="list-chip-row">
        ${state.jobLists.solarClients.map((client) => `<span class="tag">${client}</span>`).join("")}
      </div>
      <div class="list-chip-row">
        ${state.jobLists.solarJobNames.map((jobName) => `<span class="tag">${jobName}</span>`).join("")}
      </div>
    </div>
  `;
}

function reimbursementJobOptions() {
  const jobs = allJobsForArea().filter((job) => (job.status || "Active") !== "Complete");
  return jobs.length ? jobs : allJobsForArea();
}

function reimbursementEmployeeOptions() {
  if (isFieldEntryMode()) {
    const sheet = currentSheet();
    const names = sheet.rows?.map((row) => row.employee).filter(Boolean) || [];
    return [...new Set([sheet.foreman, ...names].filter(Boolean))];
  }
  return peopleForArea().map((person) => person.name).sort((a, b) => a.localeCompare(b));
}

function visibleReimbursementRequests() {
  return (state.reimbursementRequests || [])
    .filter((request) => request.area === state.selectedArea)
    .filter((request) => roleIsOffice() || state.selectedRole === "Quality" || request.foreman === state.currentForeman || request.createdBy === actorName())
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

function renderReimbursements() {
  const canReview = canManagePayrollAdjustments();
  const jobs = reimbursementJobOptions();
  const defaultJobId = currentSheet()?.jobId || jobs[0]?.id || "";
  const employees = reimbursementEmployeeOptions();
  const requests = visibleReimbursementRequests();
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Reimbursements", "Reembolsos")}</h2>
          <p class="sub">Foremen can request weekly expense reimbursement here. Payroll/Admin can approve, deny, or mark paid.</p>
        </div>
      </div>
      <div class="reimbursement-form section-gap">
        <label>Date<span class="es">Fecha</span><input id="reimbursementDate" type="date" value="${localDateInputValue()}" /></label>
        <label>Job<span class="es">Trabajo</span><select id="reimbursementJob">${setOptions(jobs, defaultJobId, (job) => job.name, (job) => job.id)}</select></label>
        <label>Employee / payee<span class="es">Trabajador / pago a</span><select id="reimbursementEmployee">${setOptions(employees, state.currentForeman)}</select></label>
        <label>Category<span class="es">Categoria</span><select id="reimbursementCategory">${setOptions(reimbursementCategories, "Fuel")}</select></label>
        <label>Amount<span class="es">Cantidad</span><div class="money-input"><span>$</span><input id="reimbursementAmount" type="number" min="0" step="0.01" placeholder="0.00" /></div></label>
        <label class="wide-field">Reason / notes<span class="es">Razon / notas</span><input id="reimbursementNote" placeholder="Receipt, fuel, hotel, supplies, etc." /></label>
        <button class="primary-action compact-add" id="submitReimbursement" type="button">${t("Submit request", "Enviar solicitud")}</button>
      </div>
      <div class="table-wrap section-gap">
        <table>
          <thead><tr><th>Date</th><th>Employee</th><th>Job</th><th>Category</th><th>Amount</th><th>Status</th><th>Notes</th><th>Payroll note</th><th>Actions</th></tr></thead>
          <tbody>
            ${requests.length ? requests.map((request) => `
              <tr>
                <td><strong>${escapeHtml(request.date || "")}</strong><span class="sub">${escapeHtml(request.createdBy || "")}</span></td>
                <td>${escapeHtml(request.employee || "")}<span class="sub">${escapeHtml(request.foreman || "")}</span></td>
                <td>${escapeHtml(jobName(request.jobId))}</td>
                <td>${escapeHtml(request.category || "")}</td>
                <td>${money(request.amount)}</td>
                <td><select class="table-select" data-reimbursement-status="${request.id}" ${!canReview ? "disabled" : ""}>${setOptions(reimbursementStatuses, request.status || "Pending")}</select></td>
                <td>${escapeHtml(request.note || "")}</td>
                <td><input class="compact-note" data-reimbursement-note="${request.id}" value="${escapeHtml(request.payrollNote || "")}" placeholder="Payroll note" ${!canReview ? "disabled" : ""} /></td>
                <td><button class="danger-action table-action" data-delete-reimbursement="${request.id}" type="button" ${!canReview ? "disabled" : ""}>Delete<span class="es">Borrar</span></button></td>
              </tr>
            `).join("") : `<tr><td colspan="9"><strong>No reimbursement requests yet.</strong><span class="es">Todavia no hay solicitudes de reembolso.</span></td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function jobPacketJobs() {
  if (state.selectedArea !== "rebarInstall" || !availableTabs().some(([id]) => id === "documents")) return [];
  return allJobsForArea().filter(job => job.status !== "Complete" || job.documents?.length);
}

function renderDocuments() {
  if (state.selectedArea !== "rebarInstall") return "";
  const canManage = canManageJobDocuments();
  const jobs = jobPacketJobs();
  const selectedJob = jobs.find((job) => job.id === state.selectedDocumentJob) || jobs[0];
  const docs = selectedJob?.documents || [];
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Job Documents", "Documentos del trabajo")}</h2>
          ${typeof FieldKit !== "undefined" && FieldKit.allowed() && !isInstallationForemanWorkspace() ? '<button type="button" class="secondary-action" data-tab="installationField">Official SSSP revisions & field inbox / Versiones del plan de seguridad y archivos de obra</button>' : ""}
          <p class="sub">Upload the job packet once so foremen can view, download, or print it from the field.</p>
        </div>
      </div>
      ${!jobs.length ? `<div class="notice">Add a job first, then documents can be attached to it. <span class="es">Agregue un trabajo primero para subir documentos.</span></div>` : `
        <div class="form-grid document-toolbar">
          <label>Job<span class="es">Trabajo</span><select id="documentJobSelect">${setOptions(jobs, selectedJob?.id || "", (job) => job.name, (job) => job.id)}</select></label>
          ${canManage ? `
            <label>Document type<span class="es">Tipo de documento</span><select id="documentTypeSelect">${setOptions(documentTypes, documentTypes[0])}</select></label>
            <label id="otherDocumentTypeField" class="hidden">Other type<span class="es">Otro tipo</span><input id="otherDocumentType" placeholder="Safety orientation, site map, etc." /></label>
            <label>Upload document (25 MB max)<span class="es">Subir documento (25 MB max)</span><input id="jobDocumentFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx" multiple /></label>
          ` : `<div class="notice compact-notice">Only Safety, Quality, or Admin can upload or delete job documents. <span class="es">Solo seguridad, calidad o admin puede subir o borrar documentos.</span></div>`}
        </div>
        <div class="document-job-summary section-gap">
          <strong>${selectedJob.name}</strong>
          <span>${areas[selectedJob.area]?.label || selectedJob.area}${selectedJob.customer ? ` · ${selectedJob.customer}` : ""}</span>
          <span>${docs.length} document${docs.length === 1 ? "" : "s"}</span>
        </div>
        <div class="document-grid">
          ${docs.length ? docs.map((doc) => documentCard(selectedJob.id, doc, canManage)).join("") : `
            <div class="empty-state">
              <strong>No documents uploaded yet.</strong>
              <span class="es">Todavia no hay documentos.</span>
            </div>
          `}
        </div>
      `}
    </section>
  `;
}

function qualityControlRows(defaultCount = 4) {
  return Array.from({ length: defaultCount }, (_, index) => {
    const letter = qcBendLetters[index] || `Size ${index + 1}`;
    return `
      <tr>
        <td><input data-qc-bend="label" value="${letter}" /></td>
        <td><input data-qc-bend="card" placeholder="Size on card" /></td>
        <td><input data-qc-bend="actual" placeholder="Actual size" /></td>
      </tr>
    `;
  }).join("");
}

function qualityAreaOptions() {
  return [
    { id: "rebarFab", name: areas.rebarFab.label },
    { id: "rebarInstall", name: areas.rebarInstall.label }
  ];
}

function qualityJobsForArea(areaId = state.selectedQualityArea || state.selectedArea) {
  return state.jobs.filter((job) => job.area === areaId && (job.status || "Active") !== "Complete");
}

function renderQualityControl() {
  const canSubmit = canUseQualityControl();
  const qualityArea = ["rebarFab", "rebarInstall"].includes(state.selectedQualityArea) ? state.selectedQualityArea : state.selectedArea;
  const records = state.qualityChecks
    .filter((record) => record.area === qualityArea)
    .slice(0, 20);
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Quality Control", "Control de calidad")}</h2>
          <p class="sub">Check card dimensions against actual measurements for rebar fabrication and installation work.</p>
        </div>
        <span class="tag sync-tag">QUALITY<span class="es">Calidad</span></span>
      </div>
      ${!canSubmit ? `<div class="notice">Quality Control is available to QUALITY and Admin for the two rebar departments.</div>` : ""}
      <div class="form-grid section-gap">
        <label>Rebar department<span class="es">Departamento de varilla</span><select id="qcAreaSelect">${setOptions(qualityAreaOptions(), qualityArea, (item) => item.name, (item) => item.id)}</select></label>
        <label>Job control code<span class="es">Codigo de control del trabajo</span><input id="qcJobCode" placeholder="Example: VS26-LAURW, Q369, AAFR" /></label>
        <label>Card number<span class="es">Numero de tarjeta</span><input id="qcCardCode" placeholder="Example: 11E138, Q369, T058" /></label>
        <label>Operator name<span class="es">Operador</span><input id="qcOperator" placeholder="Operator name" /></label>
        <label>Machine type<span class="es">Tipo de maquina</span><select id="qcMachine">${setOptions(qcMachineTypes, qcMachineTypes[0])}</select></label>
      </div>
      <div class="qc-bend-panel section-gap">
        <div class="split">
          <div>
            <h3>Card size measurements<span class="es">Medidas de la tarjeta</span></h3>
            <p class="sub">Each card starts with at least four size points. Add more when the card has more measurements.</p>
          </div>
          <button class="secondary-action table-action" id="addQcBend" type="button">Add size<span class="es">Agregar medida</span></button>
        </div>
        <div class="table-wrap">
          <table class="entry-table qc-bend-table">
            <thead><tr><th>Size point<span class="es">Punto de medida</span></th><th>Card size<span class="es">Medida en tarjeta</span></th><th>Actual size<span class="es">Medida real</span></th></tr></thead>
            <tbody id="qcBendRows">${qualityControlRows()}</tbody>
          </table>
        </div>
      </div>
      <div class="form-grid section-gap">
        <label>QC result<span class="es">Resultado</span><select id="qcResult">${setOptions(["Pass", "Needs Review", "Reject"], "Pass")}</select></label>
        <label>Reason / notes<span class="es">Razon / notas</span><input id="qcNotes" placeholder="Missed bend, wrong length, bad steel, etc." /></label>
        <button class="primary-action form-button" id="saveQualityCheck" type="button" ${canSubmit ? "" : "disabled"}>${t("Save QC check", "Guardar revision")}</button>
      </div>
      <div class="section-gap">
        <h3>Recent QC records<span class="es">Revisiones recientes</span></h3>
        <div class="table-wrap">
          <table class="entry-table">
            <thead><tr><th>Date</th><th>Department</th><th>Job control code</th><th>Card number</th><th>Machine</th><th>Operator</th><th>Result</th><th>Measurements</th><th>Notes</th></tr></thead>
            <tbody>
              ${records.length ? records.map((record) => `
                <tr>
                  <td>${escapeHtml(record.createdAt || "")}</td>
                  <td>${escapeHtml(areas[record.area]?.label || record.area || "")}</td>
                  <td>${escapeHtml(record.jobCode || "")}</td>
                  <td><strong>${escapeHtml(record.cardCode || "")}</strong></td>
                  <td>${escapeHtml(record.machineType || "")}</td>
                  <td>${escapeHtml(record.operator || "")}</td>
                  <td><span class="tag">${escapeHtml(record.result || "")}</span></td>
                  <td>${record.bends?.length || 0}</td>
                  <td>${escapeHtml(record.notes || "")}</td>
                </tr>
              `).join("") : `<tr><td colspan="9">No QC records for this department yet.<span class="es">Todavia no hay revisiones.</span></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

function selectedAreaJobsWithFallback(selectedId) {
  const jobs = allJobsForArea().filter((job) => (job.status || "Active") !== "Complete");
  const selectedJob = jobs.find((job) => job.id === selectedId) || jobs[0];
  return { jobs, selectedJob };
}

let accidentReportEdit = null;

function canManageSafetyForms() {
  return ["Admin", "Quality", "Safety"].includes(state.selectedRole);
}

const safetyCaseTypes = [
  ["Accident Report", "Injury or illness", "Lesion o enfermedad"],
  ["Near Miss", "Near miss", "Casi accidente"],
  ["Property / Vehicle Damage", "Property or vehicle damage", "Dano material o vehicular"]
];
const safetyCaseStatuses = ["Open", "Investigating", "Reviewed", "Closed"];
const safetyCasePages = [
  ["dashboard", "Dashboard", "Panel"],
  ["cases", "Cases", "Casos"],
  ["actions", "Corrective Actions", "Acciones correctivas"],
  ["nearMiss", "Near-Miss Review & Raffle", "Revision y sorteo"],
  ["osha", "OSHA Recordkeeping", "Registros OSHA"]
];
let safetyCasePage = "cases";
let selectedSafetyCaseId = "";
let safetyDashboardYear = "";
let safetyRecordabilityFilter = "all";
const safetyRecordabilityOptions = [
  ["review", "Not classified", "Sin clasificar"],
  ["recordable", "Recordable", "Registrable"],
  ["nonrecordable", "Non-recordable", "No registrable"]
];

function safetyRecordability(record) {
  return safetyRecordabilityOptions.some(([id]) => id === record.recordability) ? record.recordability : "review";
}

function canEditSafetyRecordability() {
  return state.auth?.role === "Safety" || Boolean(state.auth?.platformOwner && state.companyCode === "VALOR");
}

function importHistoricalIncidents(rows) {
  if (!canEditSafetyRecordability() || state.companyCode !== "VALOR" || !Array.isArray(rows) || !rows.length || rows.length > 250) {
    throw new Error("Invalid incident import.");
  }
  const field = (row, key) => typeof row?.[key] === "string" ? row[key].trim() : "";
  const normalized = (text) => String(text || "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/\s+/g, " ");
  const identity = (employee, date) => JSON.stringify([normalized(employee), date]);
  const known = new Set(state.safetyForms.filter((r) => r.type === "Accident Report" && r.accident?.employee).map((r) => identity(r.accident.employee, r.date)));
  const knownSources = new Set(state.safetyForms.map((r) => r.historicalSource).filter(Boolean));
  const added = [];
  for (const row of rows) {
    const area = field(row, "area"), date = field(row, "date"), employee = field(row, "employee");
    const location = field(row, "location"), whatHappened = field(row, "whatHappened"), source = field(row, "source");
    const parsed = new Date(date + "T00:00:00Z");
    if (!["rebarFab", "solarPiles"].includes(area) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ||
        !employee || !location || !whatHappened || !source) throw new Error("Each incident needs a department, date, employee, location, narrative, and source.");
    const key = identity(employee, date);
    if (known.has(key) || knownSources.has(source)) continue;
    known.add(key);
    knownSources.add(source);
    added.push({
      id: `safety-${crypto.randomUUID()}`, area, date, location, type: "Accident Report", status: "Saved",
      recordability: "review", historicalSource: source, notes: field(row, "shift"), files: [],
      createdBy: actorName(), createdAt: timestamp(),
      accident: { employee, department: areas[area].label, location, whatHappened,
        cause: field(row, "cause"), treatment: field(row, "treatment"), correctiveAction: field(row, "correctiveAction"), status: "Saved", yesNo: {} }
    });
  }
  if (added.length) {
    state.safetyForms = [...added, ...state.safetyForms];
    logActivity("Historical incidents imported", { field: added.length });
    saveState();
    render();
  }
  return { added: added.length, skipped: rows.length - added.length };
}

function isSafetyCase(record) {
  return safetyCaseTypes.some(([type]) => record.type === type);
}

function safetyCasesForArea() {
  if (!canManageSafetyCases()) return [];
  return state.safetyForms.filter((record) => record.area === state.selectedArea && isSafetyCase(record));
}

function safetyCaseStatus(record) {
  return record.caseReview?.status || (record.historicalSource ? "Reviewed" : "Open");
}

function safetyCaseActionOverdue(action, today) {
  return !action.completedAt && Boolean(action.dueDate && action.dueDate < today);
}

function valorSafetyDashboardCases(records, departments, year) {
  return records.filter((record) => record.area !== "rebarInstall" &&
    ["crew", "shift"].includes(departments[record.area]?.mode) &&
    isSafetyCase(record) && String(record.date || "").startsWith(`${year}-`));
}

function renderValorSafetyDashboard(today) {
  const currentYear = today.slice(0, 4);
  const years = [...new Set([currentYear, ...state.safetyForms
    .filter((record) => record.area !== "rebarInstall" && isSafetyCase(record))
    .map((record) => String(record.date || "").slice(0, 4)).filter((year) => /^\d{4}$/.test(year))])].sort().reverse();
  const year = years.includes(safetyDashboardYear) ? safetyDashboardYear : currentYear;
  const cases = valorSafetyDashboardCases(state.safetyForms, areas, year);
  const injuries = cases.filter((record) => record.type === "Accident Report");
  const actions = cases.flatMap((record) => record.caseActions || []);
  const departments = Object.entries(areas).filter(([id, department]) =>
    id !== "rebarInstall" && ["crew", "shift"].includes(department.mode) &&
    (!department.archived || cases.some((record) => record.area === id)));
  const chart = (label, rows) => {
    const max = Math.max(1, ...rows.map(([, count]) => count));
    return `<section><h3>${label}</h3><ul class="safety-dashboard-bars">${rows.map(([name, count]) =>
      `<li><span>${name}</span><meter min="0" max="${max}" value="${count}" aria-label="${name}"></meter><strong>${count}</strong></li>`).join("")}</ul></section>`;
  };
  return `<div class="section-gap">
    <div class="split">
      <h3>${t("Valor shops (excludes Installation)", "Talleres Valor (sin Instalacion)")}</h3>
      <label>${t("Year", "Ano")}<select id="safetyDashboardYear">${setOptions(years, year)}</select></label>
    </div>
    <div class="metric-grid section-gap">
      <article class="metric"><span>${t("Reported incidents", "Incidentes reportados")}</span><strong>${cases.length}</strong></article>
      <article class="metric"><span>${t("Open cases", "Casos abiertos")}</span><strong>${cases.filter((record) => ["Open", "Investigating"].includes(safetyCaseStatus(record))).length}</strong></article>
      <article class="metric"><span>${t("Overdue actions", "Acciones vencidas")}</span><strong>${actions.filter((action) => safetyCaseActionOverdue(action, today)).length}</strong></article>
      ${safetyRecordabilityOptions.map(([id, en, es]) => `<article class="metric"><span>${t(en, es)}</span><strong>${injuries.filter((record) => safetyRecordability(record) === id).length}</strong></article>`).join("")}
    </div>
    <div class="safety-dashboard-charts section-gap">
      ${chart(t("Incidents by department", "Incidentes por departamento"), departments.map(([id, department]) =>
        [escapeHtml(department.label), cases.filter((record) => record.area === id).length]))}
      ${chart(t("Incidents by type", "Incidentes por tipo"), safetyCaseTypes.map(([type, en]) =>
        [en, cases.filter((record) => record.type === type).length]))}
      ${chart(t("Recordable injuries by department", "Lesiones registrables por departamento"), departments.map(([id, department]) =>
        [escapeHtml(department.label), injuries.filter((record) => record.area === id && safetyRecordability(record) === "recordable").length]))}
    </div>
    <section class="section-gap" id="valorQrDashboard" data-year="${year}">
      <h3>${t("Approved QR near misses", "Casi accidentes QR aprobados")}</h3>
      <div id="valorQrDashboardResults" role="status"></div>
    </section>
  </div>`;
}

async function loadValorQrDashboard() {
  const panel = $("valorQrDashboard");
  const output = $("valorQrDashboardResults");
  if (!panel || !output || state.companyCode !== "VALOR" || !canManageSafetyCases()) return;
  if (!cloud || !state.auth?.uid) {
    output.textContent = "Connect to load QR counts. / Conectese para cargar los conteos.";
    return;
  }
  const user = state.auth.uid;
  output.textContent = "Loading / Cargando";
  const { data, error } = await cloud.rpc("count_valor_qr_near_misses", { p_year: Number(panel.dataset.year) });
  if (!panel.isConnected || state.auth?.uid !== user || state.companyCode !== "VALOR" || !canManageSafetyCases()) return;
  if (error) {
    output.textContent = "QR counts unavailable. / Conteos QR no disponibles.";
    return;
  }
  const shops = ["rebarFab", "solarPiles", "skids"];
  const counts = shops.map((shop) => Number(data?.[shop]) || 0);
  output.innerHTML = `<ul class="safety-dashboard-bars">${shops.map((shop, index) =>
    `<li><span>${escapeHtml(areas[shop].label)}</span><meter min="0" max="${Math.max(1, ...counts)}" value="${counts[index]}" aria-label="${escapeHtml(areas[shop].label)}"></meter><strong>${counts[index]}</strong></li>`).join("")}</ul>`;
}

function createIncidentFromWorkerReport(entry, recordability, osha) {
  if (!canManageSafetyCases()) return;
  const report = entry.report || {};
  const type = entry.kind === "accident" || recordability === "recordable" ? "Accident Report" : "Near Miss";
  const notes = [
    report.incidentType ? `Type of incident: ${report.incidentType}` : "",
    report.priority ? `Priority: ${report.priority}` : "",
    report.potential ? `Potential harm: ${report.potential}` : "",
    report.involved ? `Person involved: ${report.involved}` : "",
    report.impact ? `Injury or impact: ${report.impact}` : "",
    report.followUp ? `Findings / notes: ${report.followUp}` : "",
    report.reporter ? `Reported by: ${report.reporter}` : "",
    report.foreman ? `Foreman: ${report.foreman}` : "",
    report.foremanReported ? `Supervisor (worker-entered): ${report.foremanReported}` : "",
    `Source: Worker Safety Inbox report ${entry.id}`
  ].filter(Boolean).join("\n");
  const record = {
    id: `safety-worker-${entry.id}`,
    type,
    date: report.date || localDateInputValue(),
    location: report.location || areas[entry.area]?.label || entry.area,
    notes,
    files: [],
    area: entry.area,
    createdAt: timestamp(),
    createdBy: actorName(),
    status: "Saved",
    sourceWorkerReportId: entry.id,
    ...(recordability ? { recordability } : {}),
    ...(osha ? { osha } : {}),
    ...(type === "Accident Report" ? { accident: { employee: report.involved || "",
      location: report.location || "", department: areas[entry.area]?.label || "",
      whatHappened: report.followUp || report.description || "", status: "Saved" } } : {})
  };
  state.safetyForms.unshift(record);
  state.selectedArea = entry.area;
  selectedSafetyCaseId = record.id;
  safetyCasePage = "cases";
  state.activeTab = "safetyCases";
  saveState();
  render();
  showToast(t("Incident created from this report. Start the investigation here.", "Incidente creado desde este reporte. Inicie la investigacion aqui."));
}

function renderSafetyCases() {
  if (!canManageSafetyCases()) return "";
  const cases = safetyCasesForArea();
  const filtered = safetyRecordabilityFilter === "all" ? cases : cases.filter((record) =>
    record.type === "Accident Report" && safetyRecordability(record) === safetyRecordabilityFilter);
  const today = localDateInputValue();
  const actions = cases.flatMap((record) => (record.caseActions || []).map((action) => ({ record, action })));
  const selected = cases.find((record) => record.id === selectedSafetyCaseId);
  const pages = safetyCasePages.filter(([id]) => id === "osha" ? canUseOshaRecords() :
    !["dashboard", "nearMiss"].includes(id) || state.companyCode === "VALOR");
  const page = pages.some(([id]) => id === safetyCasePage) ? safetyCasePage : "cases";
  return `
    <section class="panel">
      <div class="split">
        <h2>${t("Incident Management", "Gestion de incidentes")}</h2>
        <button class="primary-action" id="reportSafetyCase" type="button">${t("Report Incident", "Reportar incidente")}</button>
      </div>
      ${page === "dashboard" ? "" : `<div class="metric-grid section-gap">
        <article class="metric"><span>${t("Open", "Abiertos")}</span><strong>${cases.filter((record) => safetyCaseStatus(record) === "Open").length}</strong></article>
        <article class="metric"><span>${t("Investigating", "En investigacion")}</span><strong>${cases.filter((record) => safetyCaseStatus(record) === "Investigating").length}</strong></article>
        <article class="metric"><span>${t("Overdue actions", "Acciones vencidas")}</span><strong>${actions.filter(({ action }) => safetyCaseActionOverdue(action, today)).length}</strong></article>
      </div>`}
      <div class="training-tabs section-gap" aria-label="Incident Management / Gestion de incidentes">
        ${pages.map(([id, en, es]) => `<button type="button" class="training-tab ${page === id ? "active" : ""}" aria-pressed="${page === id}" data-safety-case-page="${id}">${t(en, es)}</button>`).join("")}
      </div>
      ${page === "osha" ? renderOshaRecords(today) : page === "nearMiss" ? renderValorNearMissReview() : page === "dashboard" ? renderValorSafetyDashboard(today) : page === "actions" ? renderSafetyCaseActions(actions, today) : `
        <div class="form-grid section-gap">
          <label>${t("Recordability", "Clasificacion")}<select id="safetyRecordabilityFilter">${setOptions([["all", "All incidents", "Todos los incidentes"], ...safetyRecordabilityOptions], safetyRecordabilityFilter, ([, en, es]) => `${en} / ${es}`, ([id]) => id)}</select></label>
          ${canEditSafetyRecordability() && state.companyCode === "VALOR" ? `<label>${t("Import historical incidents (.json)", "Importar incidentes historicos (.json)")}<input id="safetyHistoricalImport" type="file" accept=".json,application/json" /></label>` : ""}
        </div>
        <div class="document-grid section-gap">
          ${filtered.map((record) => `
            <article class="document-card">
              <div><span class="tag">${escapeHtml(safetyCaseStatus(record))}</span>
              ${record.type === "Accident Report" ? `<span class="tag">${t(...safetyRecordabilityOptions.find(([id]) => id === safetyRecordability(record)).slice(1))}</span>` : ""}
              <h3>${escapeHtml(record.accident?.employee || record.location)}</h3>
              <p class="sub">${escapeHtml(safetyIncidentLabel(record))} &middot; ${escapeHtml(record.date)} &middot; ${escapeHtml(record.location)}</p></div>
              <div class="document-actions">
                <button class="primary-action table-action" data-open-safety-case="${escapeHtml(record.id)}" type="button">${t("Open case", "Abrir caso")}</button>
              </div>
            </article>`).join("") || `<p class="empty-state">${t("No incidents for this department.", "No hay incidentes para este departamento.")}</p>`}
        </div>
        ${selected ? renderSafetyCaseDetail(selected, today) : ""}`}
      <dialog id="safetyCaseIntake" class="safety-case-dialog" aria-labelledby="safetyCaseIntakeHeading">
        <form id="safetyCaseIntakeForm">
          <h3 id="safetyCaseIntakeHeading">${t("Report Incident", "Reportar incidente")}</h3>
          <label>${t("Incident type", "Tipo de incidente")}<select id="safetyCaseType">${setOptions(safetyCaseTypes, "Accident Report", ([, en, es]) => `${en} / ${es}`, ([type]) => type)}</select></label>
          <div id="safetyCaseQuickFields" hidden>
            <label>${t("Date", "Fecha")}<input id="safetyCaseDate" type="date" value="${today}" /></label>
            <label>${t("Location", "Ubicacion")}<input id="safetyCaseLocation" /></label>
            <label>${t("What happened", "Que paso")}<textarea id="safetyCaseNarrative" rows="4"></textarea></label>
            <label>${t("Photos", "Fotos")}<input id="safetyCasePhotos" type="file" accept="image/*" multiple /></label>
          </div>
          <div class="action-row section-gap">
            <button class="primary-action" type="submit">${t("Continue", "Continuar")}</button>
            <button class="secondary-action" type="button" id="cancelSafetyCaseIntake">${t("Cancel", "Cancelar")}</button>
          </div>
        </form>
      </dialog>
    </section>`;
}

function renderSafetyCaseActions(entries, today) {
  return entries.length ? `<div class="document-grid section-gap">${entries.map(({ record, action }) => `
    <article class="document-card">
      <div>
        <h4>${escapeHtml(action.title)}</h4>
        <p class="sub">${escapeHtml(record.date)} &middot; ${escapeHtml(record.location)} &middot; ${escapeHtml(action.owner)} &middot; ${escapeHtml(action.dueDate)}</p>
        <span class="tag">${action.completedAt ? t("Complete", "Terminada") : safetyCaseActionOverdue(action, today) ? t("Overdue", "Vencida") : t("Open", "Abierta")}</span>
      </div>
      <div class="document-actions">
        <button class="secondary-action table-action" data-open-safety-case="${escapeHtml(record.id)}" type="button">${t("Open case", "Abrir caso")}</button>
        <button class="secondary-action table-action" data-toggle-safety-action="${escapeHtml(action.id)}" data-case-id="${escapeHtml(record.id)}" type="button">${action.completedAt ? t("Reopen action", "Reabrir accion") : t("Mark complete", "Marcar terminada")}</button>
      </div>
    </article>`).join("")}</div>` : `<p class="empty-state section-gap">${t("No corrective actions.", "No hay acciones correctivas.")}</p>`;
}

function renderSafetyCaseDetail(record, today) {
  const review = record.caseReview || {};
  const entries = (record.caseActions || []).map((action) => ({ record, action }));
  return `<section class="section-gap safety-case-detail" id="safetyCaseDetail" tabindex="-1">
    <div class="split"><h3>${escapeHtml(record.accident?.employee || record.location)}</h3>
      <button class="secondary-action" id="closeSafetyCaseDetail" type="button">${t("Close details", "Cerrar detalles")}</button></div>
    <p class="safety-case-narrative">${escapeHtml(record.accident?.whatHappened || record.notes || "")}</p>
    ${record.type === "Accident Report" ? safetyFormCard(record) : `<div class="attachment-list">${(record.files || []).map((file) => attachmentRow("safety", record.id, file)).join("")}</div>`}
    ${record.historicalSource ? `<p class="sub">${t("Original report", "Reporte original")}: ${escapeHtml(record.historicalSource)}</p>` : ""}
    ${record.type === "Accident Report" && canEditSafetyRecordability() ? `
      <form id="safetyRecordabilityForm" data-case-id="${escapeHtml(record.id)}" class="form-grid section-gap">
        <label>${t("Recordability", "Clasificacion")}<select id="safetyRecordability">${setOptions(safetyRecordabilityOptions, safetyRecordability(record), ([, en, es]) => `${en} / ${es}`, ([id]) => id)}</select></label>
        <label>${t("Decision notes", "Notas de la decision")}<input id="safetyRecordabilityNotes" maxlength="500" value="${escapeHtml(record.recordabilityNotes || "")}" /></label>
        <button class="primary-action form-button" type="submit">${t("Save classification", "Guardar clasificacion")}</button>
        ${canUseOshaRecords() && oshaAreas.includes(record.area) && safetyRecordability(record) === "recordable" ?
          `<button class="secondary-action form-button" id="oshaEditFromCase" type="button">${t("Edit OSHA details", "Editar detalles OSHA")}</button>` : ""}
      </form>` : ""}
    <form id="safetyCaseReviewForm" data-case-id="${escapeHtml(record.id)}" class="section-gap">
      <div class="form-grid">
        <label>${t("Case status", "Estado del caso")}<select id="safetyCaseStatus">${setOptions(safetyCaseStatuses, safetyCaseStatus(record))}</select></label>
        <label>${t("Investigator", "Investigador")}<input id="safetyCaseInvestigator" value="${escapeHtml(review.investigator || "")}" /></label>
        <label class="wide-field">${t("Investigation notes", "Notas de investigacion")}<textarea id="safetyCaseNotes" rows="3">${escapeHtml(review.notes || "")}</textarea></label>
      </div>
      <button class="primary-action" type="submit">${t("Save investigation", "Guardar investigacion")}</button>
    </form>
    <h4 class="section-gap">${t("Corrective Actions", "Acciones correctivas")}</h4>
    ${renderSafetyCaseActions(entries, today)}
    <form id="safetyCaseActionForm" data-case-id="${escapeHtml(record.id)}" class="form-grid section-gap">
      <label>${t("Action", "Accion")}<input id="safetyCaseActionTitle" required /></label>
      <label>${t("Assigned to", "Asignado a")}<input id="safetyCaseActionOwner" required /></label>
      <label>${t("Due date", "Vencimiento")}<input id="safetyCaseActionDue" type="date" required /></label>
      <button class="primary-action form-button" type="submit">${t("Add action", "Agregar accion")}</button>
    </form>
    <h4 class="section-gap">${t("Case history", "Historial del caso")}</h4>
    <ul>${[...(record.caseHistory || [])].reverse().map((event) => `<li>${escapeHtml(event.at)} &middot; ${escapeHtml(event.by)} &middot; ${escapeHtml(event.label)}</li>`).join("")}
      <li>${escapeHtml(record.createdAt || record.date)} &middot; ${escapeHtml(record.createdBy || "")} &middot; ${t("Incident recorded", "Incidente registrado")}</li>
    </ul>
  </section>`;
}

function recordSafetyCaseEvent(record, label) {
  record.caseHistory = [...(record.caseHistory || []), { at: timestamp(), by: actorName(), label }];
  setLastEdited(record, label);
  saveState();
  render();
}

let valorNearMissMonth = "";

function renderValorNearMissReview() {
  const url = "https://crewforgeapp.com/near-miss/";
  return `<section class="section-gap">
    <div class="split">
      <div><h3>${t("Worker reporting link", "Enlace para trabajadores")}</h3>
        <a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>
      </div>
    </div>
    <label>${t("Submission month", "Mes de envio")}<input id="valorNearMissMonth" type="month" value="${escapeHtml(valorNearMissMonth || localDateInputValue().slice(0, 7))}"></label>
    <p id="valorNearMissStatus" role="status"></p>
    <div id="valorNearMissResults"></div>
  </section>`;
}

function bindValorNearMissReview() {
  const monthPicker = $("valorNearMissMonth");
  if (!monthPicker || state.companyCode !== "VALOR" || !canManageSafetyCases()) return;
  const status = $("valorNearMissStatus");
  const results = $("valorNearMissResults");
  if (!cloud || !state.auth?.uid) {
    status.textContent = "Connect and sign in as Valor Safety or Admin. / Conectese e inicie sesion como Seguridad o Admin de Valor.";
    return;
  }
  const user = state.auth.uid;
  let loading = 0;
  const stillOpen = () => results.isConnected && state.companyCode === "VALOR" && state.auth?.uid === user && canManageSafetyCases();
  const showError = (error) => {
    if (!stillOpen()) return;
    status.textContent = error?.code === "PGRST202"
      ? "Near-miss service not deployed. / El servicio aun no esta habilitado."
      : (error?.message || "Request failed / No se pudo completar la solicitud.");
  };
  const load = async () => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthPicker.value)) return;
    const request = ++loading;
    const month = monthPicker.value + "-01";
    results.replaceChildren();
    status.textContent = "Loading / Cargando";
    const { data, error } = await cloud.rpc("list_valor_near_miss", { p_month: month });
    if (!stillOpen() || request !== loading) return;
    if (error) return showError(error);
    status.textContent = "";
    const reports = data?.reports || [];
    const awaiting = reports.some((report) => ["pending", "follow_up"].includes(report.status));
    const canDraw = data?.entrants > 0 && !awaiting;
    const labels = {
      pending: t("Pending", "Pendiente"), approved: t("Approved", "Aprobado"), duplicate: t("Duplicate", "Duplicado"),
      follow_up: t("Needs follow-up", "Requiere seguimiento"), injury: t("Injury follow-up", "Seguimiento de lesion"),
      yes: t("Yes", "Si"), no: "No", unknown: t("Not sure", "No se"),
      day: t("Day", "Dia"), night: t("Night", "Noche")
    };
    results.innerHTML = `
      <div class="section-gap">
        <h3>${t("Monthly gift card raffle", "Sorteo mensual de tarjeta de regalo")}</h3>
        <p>${t("Eligible employees", "Empleados elegibles")}: <strong>${Number(data?.entrants) || 0}</strong></p>
        ${data?.winner ? `<p>${t("Winner", "Ganador")}: <strong>${escapeHtml(data.winner.name)}</strong></p>` :
          `<p>${t("Draw opens on the sixth of the following month, after review is complete.", "El sorteo abre el dia seis del mes siguiente, una vez terminada la revision.")}</p>
          <button type="button" class="primary-action" id="valorNearMissDraw" ${canDraw ? "" : "disabled"}>${t("Draw winner", "Elegir ganador")}</button>`}
      </div>
      <div class="document-grid section-gap">
      ${reports.map((report) => `<article class="document-card">
        <div><h3>${escapeHtml(report.employee_name)}</h3><p>${escapeHtml(areas[report.shop]?.label || report.shop)} &middot; ${labels[report.shift] || ""} &middot; ${escapeHtml(report.incident_date)} ${escapeHtml(report.incident_time || "")}</p>
        <p><strong>${escapeHtml(report.location)}</strong></p>
        <p class="safety-case-narrative">${escapeHtml(report.narrative)}</p>
        <p>${t("Potential outcome", "Posible consecuencia")}: ${escapeHtml(report.potential_outcome)}</p>
        <p>${t("Hazard still present", "Peligro presente")}: ${labels[report.hazard] || ""} &middot; ${t("Anyone hurt", "Persona lesionada")}: ${labels[report.injury] || ""}</p>
        <p>${labels[report.status] || ""} &middot; ${escapeHtml(report.id)}</p>
        ${report.review_note ? `<p>${escapeHtml(report.review_note)}</p>` : ""}
        ${report.verified_name ? `<p>${t("Verified employee", "Empleado verificado")}: ${escapeHtml(report.verified_name)}</p>` : ""}
        ${["pending", "follow_up"].includes(report.status) ? `<form data-valor-near-miss-review="${escapeHtml(report.id)}">
          <label>${t("Verified employee name", "Nombre verificado")}<input name="verified" value="${escapeHtml(report.employee_name)}" maxlength="100"></label>
          <label>${t("Company-wide employee ID (required to approve)", "ID de empleado en Valor (para aprobar)")}<input name="employeeKey" maxlength="40" autocomplete="off"></label>
          <label>${t("Review note", "Nota de revision")}<input name="note" maxlength="1000"></label>
          <div class="action-row">
            ${report.injury === "yes" ? "" : `<button class="primary-action" type="submit" value="approved">${t("Approve", "Aprobar")}</button>`}
            <button class="secondary-action" type="submit" value="follow_up">${t("Needs follow-up", "Requiere seguimiento")}</button>
            <button class="secondary-action" type="submit" value="duplicate">${t("Mark duplicate", "Marcar duplicado")}</button>
            <button class="secondary-action" type="submit" value="injury">${t("Flag for injury follow-up", "Marcar para seguimiento de lesion")}</button>
          </div></form>` : ""}
        </div></article>`).join("") || `<p>${t("No submissions this month.", "No hay reportes para este mes.")}</p>`}</div>`;
    results.querySelectorAll("[data-valor-near-miss-review]").forEach((form) => form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const action = event.submitter?.value;
      if (!stillOpen() || !["approved", "duplicate", "follow_up", "injury"].includes(action)) return;
      const buttons = [...form.querySelectorAll("button")];
      buttons.forEach((button) => { button.disabled = true; });
      const { error: reviewError } = await cloud.rpc("review_valor_near_miss", {
        p_id: form.dataset.valorNearMissReview, p_status: action,
        p_employee_key: form.elements.employeeKey.value.trim(),
        p_verified_name: form.elements.verified.value.trim(), p_note: form.elements.note.value.trim()
      });
      if (!stillOpen() || request !== loading) return;
      if (!reviewError) return load();
      buttons.forEach((button) => { button.disabled = false; });
      showError(reviewError);
    }));
    $("valorNearMissDraw")?.addEventListener("click", async (event) => {
      if (!stillOpen() || !confirm("Draw and save one winner for this month? / Elegir y guardar un ganador para este mes?")) return;
      const button = event.currentTarget;
      button.disabled = true;
      const { error: drawError } = await cloud.rpc("draw_valor_near_miss", { p_month: month });
      if (!stillOpen() || request !== loading) return;
      if (!drawError) return load();
      button.disabled = false;
      showError(drawError);
    });
  };
  monthPicker.addEventListener("change", () => {
    valorNearMissMonth = monthPicker.value;
    load();
  });
  load();
}

function bindSafetyCaseEvents() {
  const intake = $("safetyCaseIntake");
  if (!intake || !canManageSafetyCases()) return;
  bindValorNearMissReview();
  bindOshaRecords();
  loadValorQrDashboard();
  $("safetyDashboardYear")?.addEventListener("change", (event) => {
    safetyDashboardYear = event.target.value;
    render();
    $("safetyDashboardYear")?.focus();
  });
  const findCase = (id) => safetyCasesForArea().find((entry) => entry.id === id);
  $("oshaEditFromCase")?.addEventListener("click", () => {
    const record = findCase(selectedSafetyCaseId);
    if (canUseOshaRecords() && record && safetyRecordability(record) === "recordable") selectOshaCase(record);
  });
  $("safetyRecordabilityFilter")?.addEventListener("change", (event) => {
    safetyRecordabilityFilter = event.target.value;
    selectedSafetyCaseId = "";
    render();
    $("safetyRecordabilityFilter")?.focus();
  });
  $("safetyRecordabilityForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const record = findCase(event.currentTarget.dataset.caseId);
    const classification = $("safetyRecordability").value;
    if (!canEditSafetyRecordability() || record?.type !== "Accident Report" || !safetyRecordabilityOptions.some(([id]) => id === classification)) return;
    const previous = safetyRecordability(record);
    if (record.osha?.number && previous === "recordable" && classification !== "recordable" && !oshaRemoval(record)) {
      return showToast(t("Remove the OSHA log entry with a reason before changing recordability.", "Retire la entrada OSHA con un motivo antes de cambiar la clasificacion."));
    }
    record.recordability = classification;
    if (classification === "recordable" && canUseOshaRecords() && !record.osha?.number && oshaAreas.includes(record.area)) {
      record.osha = { ...record.osha, number: oshaCaseNumber(state.safetyForms) };
    }
    record.recordabilityNotes = $("safetyRecordabilityNotes").value.trim();
    recordSafetyCaseEvent(record, `Recordability reviewed: ${previous} to ${classification}`);
  });
  $("safetyHistoricalImport")?.addEventListener("change", async (event) => {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file || file.size > 2_000_000) return showToast("Select an incident import file under 2 MB.");
    const user = state.auth?.uid;
    try {
      const rows = JSON.parse(await file.text());
      if (!input.isConnected || state.auth?.uid !== user) return;
      if (!confirm(`Import ${Array.isArray(rows) ? rows.length : 0} historical incident(s) into Valor? Duplicate cases will be skipped.`)) return;
      const { added, skipped } = importHistoricalIncidents(rows);
      showToast(`${added} imported; ${skipped} duplicates skipped. Check the sync banner before leaving.`);
    } catch (error) {
      showToast(error instanceof SyntaxError ? "Invalid incident JSON file." : error.message);
    } finally {
      input.value = "";
    }
  });
  $("reportSafetyCase").addEventListener("click", () => intake.showModal());
  $("cancelSafetyCaseIntake").addEventListener("click", () => intake.close());
  $("safetyCaseType").addEventListener("change", () => {
    const quick = $("safetyCaseType").value !== "Accident Report";
    $("safetyCaseQuickFields").hidden = !quick;
    ["safetyCaseDate", "safetyCaseLocation", "safetyCaseNarrative"].forEach((id) => { $(id).required = quick; });
  });
  $("safetyCaseIntakeForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!canManageSafetyCases()) return;
    const type = $("safetyCaseType").value;
    if (!isSafetyCase({ type })) return;
    if (type === "Accident Report") {
      if (currentAccidentReportEdit() && !confirm("Discard unsaved edits? / Desechar cambios sin guardar?")) return;
      accidentReportEdit = null;
      state.selectedSafetyFormType = type;
      changeTab("safety");
      $("safetyDate").value = localDateInputValue();
      $("safetyLocation")?.focus();
      return;
    }
    const date = $("safetyCaseDate").value;
    const location = $("safetyCaseLocation").value.trim();
    const notes = $("safetyCaseNarrative").value.trim();
    if (!date || !location || !notes) return showToast("Enter the date, location, and description / Ingrese fecha, ubicacion y descripcion");
    const area = state.selectedArea;
    const company = state.companyCode;
    const user = state.auth?.uid;
    const submit = event.currentTarget.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const files = await filesToStoredAttachments($("safetyCasePhotos").files);
      if (!files || !intake.open || !intake.isConnected || !canManageSafetyCases() || state.companyCode !== company || state.auth?.uid !== user || state.selectedArea !== area) return;
      const record = { id: `safety-${crypto.randomUUID()}`, type, date, location, notes, files, area,
        createdAt: timestamp(), createdBy: actorName(), status: "Saved" };
      state.safetyForms.unshift(record);
      selectedSafetyCaseId = record.id;
      safetyCasePage = "cases";
      saveState();
      render();
      $("safetyCaseDetail")?.focus();
    } catch {
      showToast("Could not save incident / No se pudo guardar el incidente");
    } finally {
      submit.disabled = false;
    }
  });
  document.querySelectorAll("[data-safety-case-page]").forEach((button) => button.addEventListener("click", () => {
    safetyCasePage = button.dataset.safetyCasePage;
    render();
    document.querySelector(`[data-safety-case-page="${safetyCasePage}"]`)?.focus();
  }));
  document.querySelectorAll("[data-open-safety-case]").forEach((button) => button.addEventListener("click", () => {
    if (!findCase(button.dataset.openSafetyCase)) return;
    selectedSafetyCaseId = button.dataset.openSafetyCase;
    safetyCasePage = "cases";
    render();
    $("safetyCaseDetail")?.focus();
  }));
  $("closeSafetyCaseDetail")?.addEventListener("click", () => {
    selectedSafetyCaseId = "";
    render();
  });
  $("safetyCaseReviewForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const record = findCase(event.currentTarget.dataset.caseId);
    const status = $("safetyCaseStatus").value;
    if (!record || !safetyCaseStatuses.includes(status)) return;
    if (status === "Closed" && (record.caseActions || []).some((action) => !action.completedAt)) {
      return showToast("Complete open actions before closing the case / Termine las acciones antes de cerrar el caso");
    }
    record.caseReview = { status, investigator: $("safetyCaseInvestigator").value.trim(), notes: $("safetyCaseNotes").value.trim() };
    recordSafetyCaseEvent(record, `Investigation saved: ${status}`);
  });
  $("safetyCaseActionForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const record = findCase(event.currentTarget.dataset.caseId);
    const title = $("safetyCaseActionTitle").value.trim();
    const owner = $("safetyCaseActionOwner").value.trim();
    const dueDate = $("safetyCaseActionDue").value;
    if (!record || !title || !owner || !dueDate) return;
    if (safetyCaseStatus(record) === "Closed") return showToast("Reopen the case before adding actions / Reabra el caso antes de agregar acciones");
    (record.caseActions ||= []).push({ id: crypto.randomUUID(), title, owner, dueDate, completedAt: "" });
    recordSafetyCaseEvent(record, `Action added: ${title}`);
  });
  document.querySelectorAll("[data-toggle-safety-action]").forEach((button) => button.addEventListener("click", () => {
    const record = findCase(button.dataset.caseId);
    const action = record?.caseActions?.find((entry) => entry.id === button.dataset.toggleSafetyAction);
    if (!action) return;
    if (safetyCaseStatus(record) === "Closed") return showToast("Reopen the case before changing actions / Reabra el caso antes de cambiar acciones");
    action.completedAt = action.completedAt ? "" : timestamp();
    recordSafetyCaseEvent(record, `Action ${action.completedAt ? "completed" : "reopened"}: ${action.title}`);
  }));
}

function editableAccidentReport(id) {
  if (!id || !canManageSafetyForms()) return null;
  return state.safetyForms.find((form) => form.id === id && form.area === state.selectedArea && form.type === "Accident Report") || null;
}

function currentAccidentReportEdit() {
  if (accidentReportEdit?.company !== state.companyCode || accidentReportEdit?.user !== state.auth?.uid) return null;
  return editableAccidentReport(accidentReportEdit?.id);
}

function renderSafetyForms() {
  const canSubmit = canManageSafetyForms();
  const editing = currentAccidentReportEdit();
  const forms = state.safetyForms.filter((form) => form.area === state.selectedArea);
  const savedType = editing?.type || state.selectedSafetyFormType || "JHA";
  const selectedType = savedType === "2026 Safety Audit" ? "General Safety Audit" : savedType;
  const draftToolbar = editing || selectedType === "General Safety Audit" ? "" : renderSafetyFormDraft(selectedType);
  const draftFields = draftToolbar ? ' id="safetyDraftFields"' : "";
  const locationSuggestions = safetyLocationSuggestions();
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Safety Forms", "Documentos de seguridad")}</h2>
          ${typeof FieldKit !== "undefined" && FieldKit.allowed() && !isInstallationForemanWorkspace() ? '<button type="button" class="secondary-action" data-tab="installationField">Installation inspections & permits / Inspecciones y permisos de instalación</button>' : ""}
          <p class="sub">Fill out daily safety records by department and location, attach evidence, and keep the packet available for print or review.</p>
        </div>
        <span class="tag sync-tag">Offline draft ready<span class="es">Borrador sin conexion</span></span>
      ${safetyMailButton("general")}
      </div>
      ${editing ? `<div class="notice section-gap"><strong>${t("Editing saved incident report", "Editando reporte de incidente guardado")}</strong> &middot; ${escapeHtml(editing.accident?.employee || "")} &middot; ${escapeHtml(editing.date || "")}</div>` : ""}
      ${["Annual Evaluation", "General Safety Audit"].includes(selectedType) ? `
        <label class="section-gap">${t("Form type", "Tipo de forma")}<select id="safetyTypeSelect">${setOptions(safetyFormTypes, selectedType, incidentDisplayLabel)}</select></label>
        ${selectedType === "General Safety Audit" ? renderGeneralSafetyAudit() : `${draftToolbar}<div${draftFields}>${renderAnnualEvaluations()}</div>`}
      </section>` : `
      ${draftToolbar}
      <div${draftFields}>
      <div class="form-grid section-gap">
        <label>Department<span class="es">Departamento</span><input value="${escapeHtml(area().label)}" disabled /></label>
        <label class="wide-field">Location / address / GPS<span class="es">Ubicacion / direccion / GPS</span><input id="safetyLocation" list="safetyLocationSuggestions" placeholder="Start typing an address, site name, or use GPS" /><datalist id="safetyLocationSuggestions">${locationSuggestions.map((location) => `<option value="${escapeHtml(location)}"></option>`).join("")}</datalist></label>
        <button class="secondary-action form-button" id="useSafetyGps" type="button">${t("Use GPS", "Usar GPS")}</button>
        <label>Form type<span class="es">Tipo de forma</span><select id="safetyTypeSelect" ${editing ? "disabled" : ""}>${setOptions(safetyFormTypes, selectedType, incidentDisplayLabel)}</select></label>
        <label>Date<span class="es">Fecha</span><input id="safetyDate" type="date" value="${dateInputValue(state.selectedWeek, state.selectedWeek)}" /></label>
        <label>Notes<span class="es">Notas</span><input id="safetyNotes" placeholder="Topic, hazard, permit number, or inspection note" /></label>
        <label>Evidence / completed form<span class="es">Evidencia / forma completa</span><input id="safetyFiles" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" multiple /></label>
        ${selectedType !== "Accident Report" ? `<button class="primary-action form-button" id="addSafetyForm" type="button" ${canSubmit ? "" : "disabled"}>${t("Save safety record", "Guardar registro")}</button>` : ""}
      </div>
      ${selectedType === "Accident Report" ? renderAccidentReportFields() : ""}
      ${selectedType === "Accident Report" ? `<div class="action-row section-gap">
        <button class="primary-action" id="addSafetyForm" type="button" ${canSubmit ? "" : "disabled"}>${editing ? t("Save changes", "Guardar cambios") : t("Save incident report", "Guardar reporte de incidente")}</button>
        ${editing ? `<button class="secondary-action" id="cancelAccidentEdit" type="button">${t("Cancel edit", "Cancelar edicion")}</button>` : ""}
      </div>` : ""}
      </div>
      <div class="offline-note section-gap">
        <strong>Offline use:</strong> records can be filled out in the browser and will stay on the device until sync is available.
        <span class="es">Uso sin conexion: se guarda en el equipo hasta sincronizar.</span>
      </div>
      <div class="document-grid section-gap">
        ${forms.length ? forms.map(safetyFormCard).join("") : `<div class="empty-state">No safety records for this department yet.<span class="es">Todavia no hay registros de seguridad en este departamento.</span></div>`}
      </div>
      <dialog id="accidentEmailDialog" class="accident-email-dialog" aria-labelledby="accidentEmailHeading"></dialog>
    </section>`}
  `;
}

function safetyLocationSuggestions() {
  return [...new Set((state.jobs || [])
    .filter((job) => job.area === state.selectedArea || job.area === "all")
    .flatMap((job) => {
      const townState = [job.town, job.state].filter(Boolean).join(", ");
      return [job.name, townState, [job.name, townState].filter(Boolean).join(" - ")].filter(Boolean);
    }))].sort((a, b) => a.localeCompare(b));
}

function renderAccidentReportFields() {
  const workerOptions = peopleForArea(state.selectedArea).slice().sort((a, b) => a.name.localeCompare(b.name));
  const department = areas[state.selectedArea]?.label || "";
  return `
    <div class="accident-report-form section-gap">
      <div>
        <h3>Incident Report<span class="es">Reporte de incidente</span></h3>
        <p class="sub">Structured from the company injury report template. Safety/Admin can review and print the finished report.</p>
      </div>
      <div class="form-grid">
        <label>Employee name<span class="es">Nombre del empleado</span><select id="accidentEmployee"><option value="">Select employee</option>${setOptions(workerOptions, "", (person) => person.name, (person) => person.name)}</select></label>
        <label>Manual employee name<span class="es">Nombre manual</span><input id="accidentManualEmployee" placeholder="If employee is not in the list" /></label>
        <label>Sex<span class="es">Sexo</span><select id="accidentSex">${setOptions(["", "Male", "Female"], "")}</select></label>
        <label>Time<span class="es">Hora</span><input id="accidentTime" type="time" /></label>
        <label>Department<span class="es">Departamento</span><input id="accidentDepartment" value="${escapeHtml(department)}" /></label>
        <label>Location where injury took place<span class="es">Lugar de la lesion</span><input id="accidentLocation" placeholder="Exact site/location" /></label>
        <label>Other people injured / involved details<span class="es">Detalles de otros lesionados / involucrados</span><input id="accidentOtherPeople" placeholder="Names and involvement, if any" /></label>
        <label>Report status<span class="es">Estado del reporte</span><select id="accidentStatus">${setOptions(["Draft", "Submitted", "Reviewed"], "Draft")}</select></label>
      </div>
      <div class="accident-choice-grid">
        ${accidentYesNoFields.map(([key, en, es]) => `
          <label class="audit-choice">
            <span>${en}<span class="es">${es}</span></span>
            <select data-accident-yn="${key}">
              ${setOptions(["N/A", "Yes", "No"], "N/A")}
            </select>
          </label>
        `).join("")}
      </div>
      <div>
        <h4>Type of injury / illness<span class="es">Tipo de lesion / enfermedad</span></h4>
        <div class="injury-type-grid">
          ${accidentInjuryTypes.map(([type, typeEs]) => `
            <label class="checkbox-tile"><input type="checkbox" data-accident-injury="${escapeHtml(type)}" /><span>${escapeHtml(type)}<span class="es">${escapeHtml(typeEs)}</span></span></label>
          `).join("")}
        </div>
      </div>
      ${renderAccidentBodySelector()}
      <div class="form-grid">
        <label class="wide-field">Other body-part details<span class="es">Otros detalles de la parte del cuerpo</span><input id="accidentBodyParts" placeholder="Example: tip of left index finger / Ejemplo: punta del indice izquierdo" /></label>
        <label class="wide-field">Treatment / doctor / hospital<span class="es">Tratamiento / doctor / hospital</span><input id="accidentTreatment" placeholder="First aid, clinic, ER, doctor name..." /></label>
      </div>
      <div class="form-grid">
        <label class="wide-field">What happened<span class="es">Que paso</span><textarea id="accidentWhatHappened" placeholder="Describe the incident clearly"></textarea></label>
        <label class="wide-field">What directly caused the incident<span class="es">Que causo directamente el incidente</span><textarea id="accidentCause" placeholder="Direct cause / root cause"></textarea></label>
        <label class="wide-field">Corrective action<span class="es">Accion correctiva</span><textarea id="accidentCorrectiveAction" placeholder="What was corrected or needs follow-up"></textarea></label>
        <label class="wide-field">Witnesses<span class="es">Testigos</span><textarea id="accidentWitnesses" placeholder="Names and contact details"></textarea></label>
      </div>
    </div>
  `;
}

function accidentBodyPartLabel(key) {
  return accidentBodyPartCatalog[key] || [key, key];
}

function renderAccidentBodySelector() {
  return `
    <section class="accident-body-selector" aria-labelledby="accidentBodySelectorTitle">
      <div class="split">
        <div>
          <h4 id="accidentBodySelectorTitle">Affected body part(s)<span class="es">Partes del cuerpo afectadas</span></h4>
          <p class="sub">Tap every injured area. Tap it again to remove it.</p>
          <p class="sub es">Toque cada area lesionada. Toquela otra vez para quitarla.</p>
        </div>
        <button class="secondary-action accident-body-clear" id="clearAccidentBodyParts" type="button">Clear selection<span class="es">Borrar seleccion</span></button>
      </div>
      <div class="accident-body-diagram-grid">
        ${accidentBodyDiagramViews.map((view) => `
          <article class="accident-body-panel${view.id.endsWith("-hand") ? " accident-hand-panel" : ""}">
            <div class="accident-body-panel-heading"><strong>${escapeHtml(view.label)}</strong><span class="es">${escapeHtml(view.labelEs)}</span></div>
            <div class="accident-body-canvas">
              <img src="${asset(view.image)}" alt="${escapeHtml(view.label)} body diagram" />
              ${view.regions.map(([key, x, y]) => {
                const [en, es] = accidentBodyPartLabel(key);
                return `<button class="accident-body-region" type="button" data-accident-body-region="${escapeHtml(key)}" style="left:${x}%;top:${y}%;" aria-pressed="false" title="${escapeHtml(`${en} / ${es}`)}"><span class="visually-hidden">${escapeHtml(`${en} / ${es}`)}</span></button>`;
              }).join("")}
            </div>
            ${view.id.endsWith("-hand") ? `<div class="accident-hand-options">${view.regions.map(([key]) => {
              const [en, es] = accidentBodyPartLabel(key);
              return `<button class="secondary-action table-action" type="button" data-accident-body-region="${escapeHtml(key)}" aria-pressed="false">${t(escapeHtml(en), escapeHtml(es))}</button>`;
            }).join("")}</div>` : ""}
          </article>
        `).join("")}
      </div>
      <div class="accident-body-selection-summary" id="accidentBodySelectionSummary" aria-live="polite">
        <strong>No body parts selected<span class="es">No hay partes seleccionadas</span></strong>
      </div>
    </section>
  `;
}

function safetyFormCard(form) {
  const files = form.files || [];
  const accident = form.accident || null;
  const location = form.location || accident?.location || jobName(form.jobId);
  return `
    <article class="document-card">
      <div>
        <span class="tag">${escapeHtml(safetyIncidentLabel(form))}</span>
        <h3>${escapeHtml(location)}</h3>
        <p class="sub">${escapeHtml(form.date)} · ${escapeHtml(form.createdBy || "")}${form.notes ? ` · ${escapeHtml(form.notes)}` : ""}</p>
        ${accident ? `<p class="sub"><strong>${escapeHtml(accident.employee || "No employee")}</strong> · ${escapeHtml(accident.status || "Draft")} · ${escapeHtml(accident.location || "No location")}</p>` : ""}
        ${files.length ? `<p class="sub">${files.length} attachment${files.length === 1 ? "" : "s"}</p>` : ""}
      </div>
      <div class="document-actions">
        ${form.type === "Accident Report" && canManageSafetyForms() ? `<button class="secondary-action table-action" data-edit-accident="${escapeHtml(form.id)}" type="button">${t("Edit report", "Editar reporte")}</button>` : ""}
        ${form.type === "Accident Report" ? `<button class="secondary-action table-action" data-print-accident-summary="${escapeHtml(form.id)}" type="button">${t("Management Summary", "Resumen para gerencia")}</button>` : ""}
        ${safetyMailButton("form", form.id)}
        ${isSafetyInspection(form) ? `<button class="secondary-action table-action" data-safety-inspection-csv="${escapeHtml(form.id)}" type="button">${t("Download CSV", "Descargar CSV")}</button>` : ""}
        <button class="primary-action table-action" data-print-safety="${escapeHtml(form.id)}" type="button">${isSafetyInspection(form) ? t("Save as PDF", "Guardar como PDF") : t("Print", "Imprimir")}</button>
      </div>
      ${files.length ? `<div class="attachment-list">${files.map((file) => attachmentRow("safety", form.id, file)).join("")}</div>` : ""}
    </article>
  `;
}

function renderEmployeeIncidents() {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return renderDashboard();
  const employees = peopleForArea(state.selectedArea).slice().sort((a, b) => a.name.localeCompare(b.name));
  const incidents = (state.employeeIncidents || [])
    .filter((incident) => incident.area === state.selectedArea)
    .slice()
    .sort((a, b) => String(b.createdIso || b.createdAt || "").localeCompare(String(a.createdIso || a.createdAt || "")));
  const locationSuggestions = safetyLocationSuggestions();
  const categoryOptions = employeeIncidentCategories.map(([en, es]) => `<option value="${escapeHtml(en)}">${escapeHtml(en)} / ${escapeHtml(es)}</option>`).join("");
  const actionOptions = employeeIncidentActions.map(([en, es]) => `<option value="${escapeHtml(en)}">${escapeHtml(en)} / ${escapeHtml(es)}</option>`).join("");
  return `
    <section class="panel employee-incident-panel">
      <div class="split">
        <div>
          <h2>${t("Employee Incident Log", "Registro de incidentes de empleados")}</h2>
          <p class="sub">Document observed conduct, equipment or SOP concerns, statements, evidence, and follow-up without changing the original facts.</p>
          <p class="sub es">Documente conducta observada, asuntos de equipo o SOP, declaraciones, evidencia y seguimiento sin cambiar los hechos originales.</p>
        </div>
        <span class="tag">Safety / Admin</span>
      </div>
      <div class="notice section-gap-small">
        <strong>Use factual language.</strong> Record what was seen, heard, or documented. Recommended action is a review step, not an automatic disciplinary decision.
        <span class="es">Use lenguaje basado en hechos. Registre lo observado, escuchado o documentado. La accion recomendada requiere revision y no es una decision disciplinaria automatica.</span>
      </div>
      <div class="form-grid section-gap">
        <label>Employee<span class="es">Empleado</span><select id="incidentEmployee"><option value="">Select employee / Seleccione empleado</option>${setOptions(employees, "", (person) => person.name, (person) => person.name)}</select></label>
        <label>Employee not listed<span class="es">Empleado no listado</span><input id="incidentManualEmployee" placeholder="Type full name / Escriba nombre completo" /></label>
        <label>Incident date<span class="es">Fecha del incidente</span><input id="incidentDate" type="date" value="${localDateInputValue()}" /></label>
        <label>Incident time<span class="es">Hora del incidente</span><input id="incidentTime" type="time" /></label>
        <label class="wide-field">Location / address<span class="es">Ubicacion / direccion</span><input id="incidentLocation" list="incidentLocationSuggestions" placeholder="Exact work area, address, or GPS" /><datalist id="incidentLocationSuggestions">${locationSuggestions.map((location) => `<option value="${escapeHtml(location)}"></option>`).join("")}</datalist></label>
        <label>Category<span class="es">Categoria</span><select id="incidentCategory">${categoryOptions}</select></label>
        <label>Machine / equipment<span class="es">Maquina / equipo</span><input id="incidentEquipment" placeholder="Machine name or asset number" /></label>
        <label class="wide-field">SOP, rule, or policy involved<span class="es">SOP, regla o politica involucrada</span><input id="incidentSop" placeholder="Title, section, or procedure number" /></label>
        <label>Report status<span class="es">Estado del reporte</span><select id="incidentStatus">${employeeIncidentStatuses.map((status) => `<option value="${status}">${employeeIncidentStatusLabels[status]}</option>`).join("")}</select></label>
        <label>Recommended action<span class="es">Accion recomendada</span><select id="incidentRecommendedAction">${actionOptions}</select></label>
        <label class="wide-field">Observed facts<span class="es">Hechos observados</span><textarea id="incidentFacts" rows="5" placeholder="Who, what, when, and where. Avoid assumptions or conclusions."></textarea></label>
        <label class="wide-field">Immediate response<span class="es">Respuesta inmediata</span><textarea id="incidentImmediateAction" rows="4" placeholder="Stopped work, secured equipment, notified supervision, etc."></textarea></label>
        <label class="wide-field">Employee statement<span class="es">Declaracion del empleado</span><textarea id="incidentEmployeeStatement" rows="4" placeholder="Record the employee's statement in their own words when possible."></textarea></label>
        <label class="wide-field">Witness name(s) and statement(s)<span class="es">Nombre(s) y declaracion(es) de testigos</span><textarea id="incidentWitnesses" rows="4" placeholder="Identify each witness and summarize or attach their statement."></textarea></label>
        <label class="wide-field">Corrective action / retraining required<span class="es">Accion correctiva / reentrenamiento requerido</span><textarea id="incidentCorrectiveAction" rows="4" placeholder="Required follow-up, training, or controls"></textarea></label>
        <label>Follow-up date<span class="es">Fecha de seguimiento</span><input id="incidentFollowUpDate" type="date" /></label>
        <label>Supervisor<span class="es">Supervisor</span><input id="incidentSupervisor" placeholder="Full name" /></label>
        <label>Safety Director<span class="es">Director de seguridad</span><input id="incidentSafetyDirector" value="${escapeHtml(state.selectedRole === "Safety" ? actorName() : "")}" placeholder="Full name" /></label>
        <label>Pictures / supporting files (25 MB each)<span class="es">Fotos / archivos de apoyo (25 MB cada uno)</span><input id="incidentFiles" type="file" accept="image/*,.pdf,.doc,.docx" multiple /></label>
        <button class="primary-action form-button" id="saveEmployeeIncident" type="button">${t("Save incident record", "Guardar incidente")}</button>
      </div>
      <div class="offline-note">
        <strong>Offline ready:</strong> the record and pictures remain on this device until CrewForge can sync.
        <span class="es">Listo sin conexion: el registro y las fotos permanecen en este equipo hasta que CrewForge pueda sincronizar.</span>
      </div>
      <div class="section-gap">
        <h3>${t("Incident history", "Historial de incidentes")}</h3>
        <div class="document-grid">
          ${incidents.length ? incidents.map(employeeIncidentCard).join("") : `<div class="empty-state">No employee incidents recorded for this department.<span class="es">No hay incidentes de empleados registrados para este departamento.</span></div>`}
        </div>
      </div>
    </section>
  `;
}

function employeeIncidentCard(incident) {
  const files = incident.files || [];
  return `
    <article class="document-card incident-card">
      <div>
        <div class="incident-card-tags">
          <span class="tag">${escapeHtml(incident.recordNumber || "Incident")}</span>
          <span class="tag">${escapeHtml(incident.category || "Other")}</span>
        </div>
        <h3>${escapeHtml(incident.employee || "Employee not identified")}</h3>
        <p class="sub">${escapeHtml(incident.date || "")} ${escapeHtml(incident.time || "")} · ${escapeHtml(incident.location || "No location")}</p>
        <p class="sub">${escapeHtml(incident.equipment || "No equipment listed")} · ${escapeHtml(incident.recommendedAction || "No action listed")} · ${files.length} ${files.length === 1 ? "attachment" : "attachments"}</p>
        <p class="sub">Created by ${escapeHtml(incident.createdBy || "")} · ${escapeHtml(incident.createdAt || "")}</p>
      </div>
      <div class="document-actions incident-actions">
        <label class="compact-status">Status<span class="es">Estado</span><select class="table-select" data-incident-status="${incident.id}">${employeeIncidentStatuses.map((status) => `<option value="${status}" ${status === incident.status ? "selected" : ""}>${employeeIncidentStatusLabels[status]}</option>`).join("")}</select></label>
        <button class="primary-action table-action" data-print-incident="${incident.id}" type="button">Print / Save PDF<span class="es">Imprimir / Guardar PDF</span></button>
      </div>
      ${files.length ? `<div class="attachment-list">${files.map((file) => incidentAttachmentRow(incident.id, file)).join("")}</div>` : ""}
    </article>
  `;
}

function incidentAttachmentRow(recordId, file) {
  return `
    <div class="attachment-row">
      <span><strong>${escapeHtml(file.name)}</strong> · ${fileSize(file.size)}</span>
      <span class="attachment-actions">
        <button class="secondary-action table-action" data-incident-file="${recordId}" data-file-id="${file.id}" type="button">Open<span class="es">Abrir</span></button>
        <button class="danger-action table-action" data-delete-incident-file="${recordId}" data-file-id="${file.id}" type="button">Delete<span class="es">Borrar</span></button>
      </span>
    </div>
  `;
}

const shopInspectionActionStatuses = ["Open", "In progress", "Closed", "Not required"];

function shopInspectionTemplates(areaId = state.selectedArea) {
  return window.ShopInspections?.templatesForArea(areaId) || [];
}

function selectedShopInspectionTemplate() {
  const templates = shopInspectionTemplates();
  return templates.find((entry) => entry.id === state.selectedShopInspectionTemplate) || templates[0] || null;
}

function renderShopInspectionQuestionRows(template) {
  if (!template) return "";
  return template.items.map((entry, index) => `
    <article class="shop-rating-row" data-shop-rating-row="${index}">
      <div class="shop-rating-question"><strong>${index + 1}. ${escapeHtml(entry.en)}</strong><span class="es">${escapeHtml(entry.es)}</span></div>
      <fieldset class="shop-rating-options" aria-label="Rating for item ${index + 1}">
        ${[[0, "0", "Unsafe / Inseguro"], [1, "1", "Deficient / Deficiente"], [2, "2", "OK / Sin defectos"], ["N/A", "N/A", "No aplica"]].map(([value, short, label]) => `<label title="${label}"><input type="radio" name="shop-rating-${index}" data-shop-rating="${index}" value="${value}" ${value === "N/A" ? "checked" : ""} /><strong>${short}</strong></label>`).join("")}
      </fieldset>
    </article>
  `).join("");
}

function shopInspectionFilters() {
  return {
    area: state.selectedArea,
    from: state.shopInspectionFrom || "",
    to: state.shopInspectionTo || "",
    templateId: state.shopInspectionFilterTemplate || ""
  };
}

function shopInspectionAttachmentButtons(record) {
  return (record.files || []).map((file) => `<button class="secondary-action table-action" data-shop-file="${record.id}" data-file-id="${file.id}" type="button">${escapeHtml(file.name)}<span class="es">Abrir original</span></button>`).join("");
}

function renderShopInspectionDashboard(records, summary) {
  const totalRatings = summary.unsafe + summary.deficient + summary.ok;
  const okPct = totalRatings ? Math.round((summary.ok / totalRatings) * 100) : 0;
  const deficientPct = totalRatings ? Math.round((summary.deficient / totalRatings) * 100) : 0;
  return `
    <div class="metric-grid shop-kpi-grid">
      <article class="metric"><span>Inspections<span class="es">Inspecciones</span></span><strong>${summary.inspections}</strong><small>Verified uploads / Cargas verificadas</small></article>
      <article class="metric"><span>Condition score<span class="es">Puntuacion</span></span><strong>${summary.score}%</strong><small>Excludes N/A / Excluye N/A</small></article>
      <article class="metric danger-metric"><span>Unsafe ratings<span class="es">Calificaciones inseguras</span></span><strong>${summary.unsafe}</strong><small>Items rated 0 / Puntos con 0</small></article>
      <article class="metric"><span>Deficiencies<span class="es">Deficiencias</span></span><strong>${summary.deficient}</strong><small>Items rated 1 / Puntos con 1</small></article>
      <article class="metric ${summary.openActions ? "danger-metric" : ""}"><span>Open actions<span class="es">Acciones abiertas</span></span><strong>${summary.openActions}</strong><small>Require follow-up / Requieren seguimiento</small></article>
    </div>
    <div class="shop-kpi-layout section-gap">
      <section class="shop-kpi-visual">
        <div class="shop-donut ${totalRatings ? "" : "empty"}" style="--shop-ok:${okPct};--shop-deficient:${deficientPct}"><span><strong>${summary.score}%</strong>score<small>puntuacion</small></span></div>
        <div class="shop-kpi-legend"><span><i class="ok"></i>${summary.ok} OK / Sin defectos</span><span><i class="deficient"></i>${summary.deficient} Deficient / Deficiente</span><span><i class="unsafe"></i>${summary.unsafe} Unsafe / Inseguro</span></div>
      </section>
      <section class="table-wrap">
        <table><thead><tr><th>Inspection type<span class="es">Tipo</span></th><th>Completed<span class="es">Completadas</span></th><th>Score<span class="es">Puntuacion</span></th></tr></thead><tbody>
          ${summary.byTemplate.length ? summary.byTemplate.map((entry) => `<tr><td>${escapeHtml(entry.label)}</td><td>${entry.count}</td><td><strong>${entry.score}%</strong></td></tr>`).join("") : `<tr><td colspan="3">No verified inspections in this range.<span class="es">No hay inspecciones verificadas en este periodo.</span></td></tr>`}
        </tbody></table>
      </section>
    </div>
  `;
}

function renderShopInspectionHistory(records) {
  return `
    <div class="table-wrap section-gap">
      <table class="shop-inspection-history"><thead><tr><th>Date<span class="es">Fecha</span></th><th>Inspection<span class="es">Inspeccion</span></th><th>Equipment<span class="es">Equipo</span></th><th>Inspector<span class="es">Inspector</span></th><th>Score<span class="es">Puntuacion</span></th><th>Action<span class="es">Accion</span></th><th>Record<span class="es">Registro</span></th></tr></thead><tbody>
        ${records.length ? records.map((record) => {
          const template = window.ShopInspections.templateById(record.templateId);
          const metrics = window.ShopInspections.recordMetrics(record);
          return `<tr>
            <td><strong>${escapeHtml(record.date)}</strong><small>${escapeHtml(record.shift || "")}</small></td>
            <td>${escapeHtml(template?.en || record.templateName || "Inspection")}<small>${escapeHtml(template?.es || "")}</small></td>
            <td>${escapeHtml(record.equipmentId || "Not entered")}</td>
            <td>${escapeHtml(record.operator || record.createdBy || "")}</td>
            <td><strong>${metrics.score}%</strong><small>${metrics.unsafe} unsafe · ${metrics.deficient} deficient</small></td>
            <td><select class="table-select" data-shop-action-status="${record.id}">${setOptions(shopInspectionActionStatuses, record.actionStatus || "Not required")}</select></td>
            <td class="row-actions">${shopInspectionAttachmentButtons(record)}
              <button class="secondary-action table-action" data-shop-inspection-csv="${escapeHtml(record.id)}" type="button">${t("Download CSV", "Descargar CSV")}</button>
              <button class="secondary-action table-action" data-print-shop-inspection="${escapeHtml(record.id)}" type="button">${t("Save as PDF", "Guardar como PDF")}</button>
              <button class="danger-action table-action" data-delete-shop-inspection="${record.id}" type="button">Delete<span class="es">Borrar</span></button>
            </td>
          </tr>`;
        }).join("") : `<tr><td colspan="7">No shop inspections saved yet.<span class="es">Todavia no hay inspecciones guardadas.</span></td></tr>`}
      </tbody></table>
    </div>
  `;
}

function renderShopInspectionWorkspace() {
  const templates = shopInspectionTemplates();
  const selected = selectedShopInspectionTemplate();
  const allAreaRecords = (state.shopInspections || []).filter((record) => record.area === state.selectedArea);
  const summary = window.ShopInspections.dashboard(state.shopInspections || [], shopInspectionFilters());
  const records = summary.records.slice().sort((a, b) => `${b.date || ""}${b.createdIso || ""}`.localeCompare(`${a.date || ""}${a.createdIso || ""}`));
  const canManage = ["Admin", "Safety", "Quality"].includes(state.selectedRole);
  return `
    <section class="shop-inspection-workspace">
      <div class="split">
        <div><h2>${t("Shop Inspection KPIs", "Indicadores de inspecciones del taller")}</h2><p class="sub">Upload completed paper forms, verify every marked circle, and track equipment condition and corrective actions by department.</p><p class="sub es">Suba formularios completados, verifique cada circulo y controle la condicion del equipo y las acciones correctivas por departamento.</p></div>
        <span class="tag">${escapeHtml(area().label)}</span>
      </div>
      <div class="form-grid section-gap shop-kpi-filters">
        <label>From<span class="es">Desde</span><input id="shopInspectionFrom" type="date" value="${escapeHtml(state.shopInspectionFrom || "")}" /></label>
        <label>Through<span class="es">Hasta</span><input id="shopInspectionTo" type="date" value="${escapeHtml(state.shopInspectionTo || "")}" /></label>
        <label>Inspection type<span class="es">Tipo de inspeccion</span><select id="shopInspectionFilterTemplate"><option value="">All types / Todos</option>${templates.map((entry) => `<option value="${entry.id}" ${state.shopInspectionFilterTemplate === entry.id ? "selected" : ""}>${escapeHtml(entry.en)}</option>`).join("")}</select></label>
        <div class="filter-action-row"><button class="secondary-action" id="exportShopInspectionCsv" type="button">Download CSV<span class="es">Descargar CSV</span></button><button class="secondary-action" id="printShopInspectionDashboard" type="button">Print / PDF<span class="es">Imprimir / PDF</span></button></div>
      </div>
      ${renderShopInspectionDashboard(records, summary)}
      <details class="shop-inspection-entry section-gap" ${allAreaRecords.length ? "" : "open"}>
        <summary><strong>Upload and verify inspection<span class="es">Subir y verificar inspeccion</span></strong></summary>
        <div class="notice section-gap">CrewForge uses the file name to suggest a form. Confirm the form and every rating before saving; uncertain marks are never silently approved.<span class="es">CrewForge usa el nombre del archivo para sugerir un formulario. Confirme el formulario y cada calificacion antes de guardar.</span></div>
        <div class="form-grid section-gap">
          <label>Completed PDF or photo<span class="es">PDF o foto completada</span><input id="shopInspectionFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" ${canManage ? "" : "disabled"} /></label>
          <label>Inspection template<span class="es">Plantilla</span><select id="shopInspectionTemplate" ${canManage ? "" : "disabled"}>${templates.map((entry) => `<option value="${entry.id}" ${selected?.id === entry.id ? "selected" : ""}>${escapeHtml(entry.en)} / ${escapeHtml(entry.es)}</option>`).join("")}</select></label>
          <label>Operator / inspector<span class="es">Operador / inspector</span><input id="shopInspectionOperator" value="${escapeHtml(actorName())}" /></label>
          <label>Phone<span class="es">Telefono</span><input id="shopInspectionPhone" inputmode="tel" /></label>
          <label>Shift<span class="es">Turno</span><select id="shopInspectionShift">${setOptions(["Day", "Night"], "Day")}</select></label>
          <label>Machine / station ID<span class="es">Numero de maquina / estacion</span><input id="shopInspectionEquipment" /></label>
          <label>Inspection date<span class="es">Fecha</span><input id="shopInspectionDate" type="date" value="${localDateInputValue()}" /></label>
          <label>Time<span class="es">Hora</span><input id="shopInspectionTime" type="time" value="${new Date().toTimeString().slice(0, 5)}" /></label>
          <label>Supervisor review<span class="es">Revision del supervisor</span><input id="shopInspectionSupervisor" /></label>
          <label>Supervisor review date<span class="es">Fecha de revision</span><input id="shopInspectionSupervisorDate" type="date" /></label>
        </div>
        <div class="shop-rating-toolbar section-gap"><strong id="shopInspectionFrequency">${escapeHtml(selected?.frequency || "")}</strong><span><button class="secondary-action table-action" id="shopMarkAllOk" type="button">Mark all 2 / Todos 2</button><button class="secondary-action table-action" id="shopMarkAllNa" type="button">Mark all N/A</button></span></div>
        <div id="shopInspectionQuestionRows" class="shop-rating-grid">${renderShopInspectionQuestionRows(selected)}</div>
        <div class="form-grid section-gap">
          <label class="wide-field">Failure / deficiency description and item number<span class="es">Descripcion de falla o deficiencia y numero de punto</span><textarea id="shopInspectionFinding"></textarea></label>
          <label class="wide-field">Corrective action taken<span class="es">Accion correctiva realizada</span><textarea id="shopInspectionAction"></textarea></label>
          <label>Action status<span class="es">Estado de accion</span><select id="shopInspectionActionStatus">${setOptions(shopInspectionActionStatuses, "Not required")}</select></label>
          <label class="wide-field">Additional notes<span class="es">Notas adicionales</span><textarea id="shopInspectionNotes"></textarea></label>
        </div>
        <button class="primary-action section-gap" id="saveShopInspection" type="button" ${canManage ? "" : "disabled"}>Save verified inspection<span class="es">Guardar inspeccion verificada</span></button>
      </details>
      <section class="section-gap"><h3>${t("Inspection history", "Historial de inspecciones")}</h3>${renderShopInspectionHistory(records)}</section>
    </section>
  `;
}

function availableFieldAuditTypes() {
  return [fieldAuditTypes.standard, fieldAuditTypes.reliableRebarGeneral];
}

function activeFieldAuditType() {
  const types = availableFieldAuditTypes();
  const selected = types.find((type) => type.id === state.selectedFieldAuditType);
  return selected || fieldAuditTypes.reliableRebarGeneral;
}

function renderFieldAuditTemplateSelect() {
  const selected = activeFieldAuditType();
  return `
    <label>Audit template<span class="es">Plantilla de auditoria</span>
      <select id="fieldAuditTypeSelect">
        ${availableFieldAuditTypes().map((type) => `<option value="${type.id}" ${type.id === selected.id ? "selected" : ""}>${escapeHtml(type.label)} / ${escapeHtml(type.labelEs)}</option>`).join("")}
      </select>
    </label>
  `;
}

function renderStandardFieldAuditForm() {
  return `
    <div class="audit-check-grid section-gap">
      ${fieldAuditChecks.map(([key, en, es]) => `
        <label class="audit-choice">
          <span>${en}<span class="es">${es}</span></span>
          <select data-audit-check="${key}">
            ${setOptions(["Yes", "No", "N/A"], "N/A")}
          </select>
        </label>
      `).join("")}
    </div>
    <label class="section-gap">Notes / corrective action<span class="es">Notas / accion correctiva</span><textarea id="auditNotes" placeholder="What was found, what was corrected, who was notified"></textarea></label>
  `;
}

function renderReliableRebarAuditForm() {
  const currentTime = new Date().toTimeString().slice(0, 5);
  return `
    <div class="safety-audit-form-heading section-gap">
      <div><span class="eyebrow">Safety Audit Form</span><h3>General Safety Inspection</h3><span class="es">Formato de inspeccion de seguridad · Inspeccion general de seguridad</span></div>
      <div class="safety-audit-key"><span><i class="audit-dot meets"></i>Meets / Cumple</span><span><i class="audit-dot improve"></i>Improve / Mejorar</span><span><i class="audit-dot na"></i>N/A</span></div>
    </div>
    <div class="form-grid safety-audit-info section-gap">
      <label>Inspector company<span class="es">Compania del inspector</span><input id="auditInspectorCompany" value="${escapeHtml(state.companyName || "Valor Steel")}" /></label>
      <label>Inspection time<span class="es">Hora de inspeccion</span><input id="auditTime" type="time" value="${currentTime}" /></label>
      <label>Inspection location<span class="es">Lugar de inspeccion</span><input id="auditLocation" placeholder="Jobsite area, turbine, or GPS location" /></label>
      <label class="wide-field">Other attendees<span class="es">Otros asistentes</span><input id="auditAttendees" placeholder="Names or none / Nombres o ninguno" /></label>
    </div>
    <div class="safety-audit-results section-gap" aria-live="polite">
      <div><span>Meets expectations<small>Cumple</small></span><strong id="auditMeetsTotal">0</strong></div>
      <div><span>Needs improvement<small>Necesita mejorar</small></span><strong id="auditImproveTotal">0</strong></div>
      <div><span>Number of findings<small>Numero de hallazgos</small></span><strong id="auditFindingTotal">0</strong></div>
      <div><span>Number of actions<small>Numero de acciones</small></span><strong id="auditActionTotal">0</strong></div>
    </div>
    <div class="notice section-gap">Every item marked Needs Improvement requires both a finding and corrective action.<span class="es">Cada punto marcado Necesita mejorar requiere un hallazgo y una accion correctiva.</span></div>
    <div class="reliable-audit-form-table section-gap">
      <div class="reliable-audit-table-head"><span>Question<br><small>Pregunta</small></span><span>Answer<br><small>Respuesta</small></span><span>Finding?<br><small>Hallazgo?</small></span><span>Action?<br><small>Accion?</small></span></div>
      ${reliableRebarSafetyInspectionChecks.map((item, index) => `
        <article class="reliable-audit-item" data-reliable-audit-row="${escapeHtml(item.code)}">
          <div class="reliable-audit-question">
            <span class="audit-item-number">${index + 1}</span>
            <strong>${escapeHtml(item.en)}</strong>
            <span class="es reliable-audit-es">${escapeHtml(item.es)}</span>
            <small>${escapeHtml(item.code)}</small>
          </div>
          <fieldset class="audit-answer-options" aria-label="Result for question ${index + 1}">
            <legend class="mobile-audit-cell-label">Answer / Respuesta</legend>
            <label><input type="radio" name="audit-answer-${index}" value="Meets Expectations" data-reliable-audit-answer="${escapeHtml(item.code)}" /><i class="audit-dot meets"></i><span>Meets<small>Cumple</small></span></label>
            <label><input type="radio" name="audit-answer-${index}" value="Needs Improvement" data-reliable-audit-answer="${escapeHtml(item.code)}" /><i class="audit-dot improve"></i><span>Improve<small>Mejorar</small></span></label>
            <label><input type="radio" name="audit-answer-${index}" value="N/A" data-reliable-audit-answer="${escapeHtml(item.code)}" checked /><i class="audit-dot na"></i><span>N/A</span></label>
          </fieldset>
          <label class="audit-table-textarea"><span class="mobile-audit-cell-label">Finding / Hallazgo</span><textarea data-reliable-audit-finding="${escapeHtml(item.code)}" placeholder="Condition found / Condicion encontrada"></textarea></label>
          <label class="audit-table-textarea"><span class="mobile-audit-cell-label">Action / Accion</span><textarea data-reliable-audit-action="${escapeHtml(item.code)}" placeholder="Correction made / Correccion realizada"></textarea></label>
        </article>
      `).join("")}
    </div>
    <label class="section-gap">Overall notes<span class="es">Notas generales</span><textarea id="auditNotes" placeholder="Additional observations, notifications, or follow-up"></textarea></label>
    <label class="section-gap">Inspector signature<span class="es">Firma del inspector</span>
      <div class="signature-pad-wrap">
        <canvas id="auditSignaturePad" class="signature-pad" width="720" height="180" aria-label="Inspector signature"></canvas>
        <button class="secondary-action table-action" id="clearAuditSignature" type="button">Clear signature<span class="es">Borrar firma</span></button>
      </div>
    </label>
  `;
}

function updateReliableAuditFormSummary() {
  const checked = [...document.querySelectorAll("[data-reliable-audit-answer]:checked")];
  const meets = checked.filter((input) => input.value === "Meets Expectations").length;
  const improve = checked.filter((input) => input.value === "Needs Improvement").length;
  const findings = [...document.querySelectorAll("[data-reliable-audit-finding]")].filter((input) => input.value.trim()).length;
  const actions = [...document.querySelectorAll("[data-reliable-audit-action]")].filter((input) => input.value.trim()).length;
  if ($("auditMeetsTotal")) $("auditMeetsTotal").textContent = meets;
  if ($("auditImproveTotal")) $("auditImproveTotal").textContent = improve;
  if ($("auditFindingTotal")) $("auditFindingTotal").textContent = findings;
  if ($("auditActionTotal")) $("auditActionTotal").textContent = actions;
  document.querySelectorAll("[data-reliable-audit-row]").forEach((row) => {
    const selected = row.querySelector("[data-reliable-audit-answer]:checked")?.value || "N/A";
    row.classList.toggle("needs-improvement", selected === "Needs Improvement");
    row.classList.toggle("meets-expectations", selected === "Meets Expectations");
  });
}

function bindReliableAuditForm() {
  document.querySelectorAll("[data-reliable-audit-answer], [data-reliable-audit-finding], [data-reliable-audit-action]").forEach((input) => {
    input.addEventListener(input.matches("textarea") ? "input" : "change", updateReliableAuditFormSummary);
  });
  updateReliableAuditFormSummary();
}

function renderFieldAudits() {
  if (state.selectedArea === "rebarInstall") return renderFieldAuditWorkspace();
  if (shopInspectionAreas.includes(state.selectedArea)) return `<section class="panel">${renderShopInspectionWorkspace()}</section>`;
  return "";
}

function renderFieldAuditWorkspace() {
  const canSubmit = ["Admin", "Quality", "Safety"].includes(state.selectedRole);
  const { jobs, selectedJob } = selectedAreaJobsWithFallback(state.selectedAuditJob);
  const selectedType = activeFieldAuditType();
  const audits = state.fieldAudits.filter((audit) => audit.area === state.selectedArea && (!selectedJob || audit.jobId === selectedJob.id));
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Field Audits", "Auditorias de campo")}</h2>
          <p class="sub">Checklist and evidence upload by department, job site, date, and inspector.</p>
        </div>
        <span class="tag sync-tag">Evidence by job<span class="es">Evidencia por trabajo</span></span>
      </div>
      ${!jobs.length ? `<div class="notice">Add a job first so audits can be tied to the site. <span class="es">Agregue un trabajo primero.</span></div>` : `
        <div class="form-grid section-gap">
          <label>Department<span class="es">Departamento</span><input value="${escapeHtml(area().label)}" disabled /></label>
          ${renderFieldAuditTemplateSelect()}
          <label>Job site<span class="es">Sitio de trabajo</span><select id="auditJobSelect">${setOptions(jobs, selectedJob?.id || "", (job) => job.name, (job) => job.id)}</select></label>
          <label>Date<span class="es">Fecha</span><input id="auditDate" type="date" value="${dateInputValue(state.selectedWeek, state.selectedWeek)}" /></label>
          <label>Inspector / user<span class="es">Inspector / usuario</span><input id="auditUser" value="${escapeHtml(actorName())}" /></label>
          <label>Evidence photos/files<span class="es">Fotos / evidencia</span><input id="auditFiles" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" multiple /></label>
        </div>
        ${selectedType.id === fieldAuditTypes.reliableRebarGeneral.id ? renderReliableRebarAuditForm() : renderStandardFieldAuditForm()}
        <div class="action-row section-gap">
          <button class="primary-action" id="saveFieldAudit" type="button" ${canSubmit ? "" : "disabled"}>${t("Save audit", "Guardar auditoria")}</button>
        </div>
        <div class="audit-list section-gap">
          ${audits.length ? audits.map(fieldAuditCard).join("") : `<div class="empty-state">No audits for this job yet.<span class="es">Todavia no hay auditorias.</span></div>`}
        </div>
      `}
    </section>
  `;
}

function fieldAuditCard(audit) {
  if (audit.auditType === fieldAuditTypes.reliableRebarGeneral.id) return reliableRebarAuditCard(audit);
  const summary = auditStatusSummary(audit.checks);
  const files = audit.files || [];
  return `
    <article class="audit-card">
      <header>
        <div>
          <strong>${escapeHtml(jobName(audit.jobId))}</strong>
          <span>${escapeHtml(audit.date)} · ${escapeHtml(audit.createdBy || "")}</span>
        </div>
        <span class="tag">${summary.yes} Yes · ${summary.no} No · ${summary.na} N/A</span>
      </header>
      <p>${escapeHtml(audit.notes || "No notes")}</p>
      <ul class="audit-result-list">
        ${fieldAuditChecks.map(([key, en, es]) => `<li><strong>${escapeHtml(auditCheckValue(audit.checks?.[key]))}</strong> · ${en}<span class="es">${es}</span></li>`).join("")}
      </ul>
      ${fieldAuditExportActions(audit)}
      ${files.length ? `<div class="attachment-list">${files.map((file) => attachmentRow("audit", audit.id, file)).join("")}</div>` : ""}
    </article>
  `;
}

function reliableRebarAuditSummary(responses = {}) {
  return reliableRebarSafetyInspectionChecks.reduce((totals, item) => {
    const value = responses[item.code]?.answer || "N/A";
    if (value === "Meets Expectations") totals.meets += 1;
    else if (value === "Needs Improvement") totals.needsImprovement += 1;
    else totals.na += 1;
    return totals;
  }, { meets: 0, needsImprovement: 0, na: 0 });
}

function reliableRebarAuditCard(audit) {
  const summary = reliableRebarAuditSummary(audit.responses);
  const files = audit.files || [];
  const findings = reliableRebarSafetyInspectionChecks.filter((item) => audit.responses?.[item.code]?.answer === "Needs Improvement");
  return `
    <article class="audit-card reliable-audit-card">
      <header>
        <div>
          <strong>${escapeHtml(audit.templateName || fieldAuditTypes.reliableRebarGeneral.label)}</strong>
          <span>${escapeHtml(jobName(audit.jobId))} · ${escapeHtml(audit.date)} · ${escapeHtml(audit.createdBy || "")}</span>
        </div>
        <span class="tag">${summary.meets} Meets · ${summary.needsImprovement} Improve · ${summary.na} N/A</span>
      </header>
      <p>${escapeHtml(audit.location || "No inspection location")} · ${escapeHtml(audit.inspectorCompany || "")}</p>
      ${audit.notes ? `<p>${escapeHtml(audit.notes)}</p>` : ""}
      <details>
        <summary>${findings.length} findings requiring follow-up / hallazgos</summary>
        ${findings.length ? `<div class="reliable-audit-findings">${findings.map((item) => `<div><strong>${escapeHtml(item.code)} · ${escapeHtml(item.en)}</strong><p><b>Finding:</b> ${escapeHtml(audit.responses[item.code]?.finding || "")}</p><p><b>Action:</b> ${escapeHtml(audit.responses[item.code]?.action || "")}</p></div>`).join("")}</div>` : `<p>No items marked Needs Improvement.</p>`}
      </details>
      ${fieldAuditExportActions(audit)}
      ${files.length ? `<div class="attachment-list">${files.map((file) => attachmentRow("audit", audit.id, file)).join("")}</div>` : ""}
    </article>
  `;
}

function auditCheckValue(value) {
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (value === "Yes" || value === "No" || value === "N/A") return value;
  return "N/A";
}

function fieldAuditExportActions(audit) {
  const id = escapeHtml(audit.id);
  return `<div class="action-row section-gap">
    <button class="secondary-action table-action" data-field-audit-csv="${id}" type="button">${t("Download CSV", "Descargar CSV")}</button>
    <button class="secondary-action table-action" data-print-audit="${id}" type="button">${t("Save as PDF", "Guardar como PDF")}</button>
  </div>`;
}

function auditStatusSummary(checks = {}) {
  return fieldAuditChecks.reduce((totals, [key]) => {
    const value = auditCheckValue(checks?.[key]);
    if (value === "Yes") totals.yes += 1;
    else if (value === "No") totals.no += 1;
    else totals.na += 1;
    return totals;
  }, { yes: 0, no: 0, na: 0 });
}

function attachmentRow(type, recordId, file) {
  const openAttr = type === "safety" ? "data-safety-file" : "data-audit-file";
  const deleteAttr = type === "safety" ? "data-delete-safety-file" : "data-delete-audit-file";
  return `
    <div class="attachment-row">
      <span><strong>${escapeHtml(file.name)}</strong> · ${fileSize(file.size)}</span>
      <span class="attachment-actions">
        <button class="secondary-action table-action" ${openAttr}="${recordId}" data-file-id="${file.id}" type="button">Open<span class="es">Abrir</span></button>
        <button class="danger-action table-action" ${deleteAttr}="${recordId}" data-file-id="${file.id}" type="button">Delete<span class="es">Borrar</span></button>
      </span>
    </div>
  `;
}

function documentCard(jobId, doc, canManage) {
  return `
    <article class="document-card">
      <div>
        <span class="tag">${escapeHtml(doc.type || "Document")}</span>
        <h3>${escapeHtml(jobFileInfo(doc).name)}</h3>
        <p class="sub">${fileSize(doc.size)} · Uploaded ${doc.uploadedAt || ""}${doc.uploadedBy ? ` by ${escapeHtml(doc.uploadedBy)}` : ""}</p>
      </div>
      <div class="document-actions">
        ${jobFileInfo(doc).preview ? `<button class="secondary-action table-action" data-document-action="view" data-job-id="${jobId}" data-doc-id="${doc.id}" type="button">View<span class="es">Ver</span></button>` : ""}
        <button class="secondary-action table-action" data-document-action="download" data-job-id="${jobId}" data-doc-id="${doc.id}" type="button">Download<span class="es">Descargar</span></button>
        ${jobFileInfo(doc).preview ? `<button class="primary-action table-action" data-document-action="print" data-job-id="${jobId}" data-doc-id="${doc.id}" type="button">Print<span class="es">Imprimir</span></button>` : ""}
        ${canManage ? `<button class="danger-action table-action" data-document-action="delete" data-job-id="${jobId}" data-doc-id="${doc.id}" type="button">Delete<span class="es">Borrar</span></button>` : ""}
      </div>
    </article>
  `;
}

function renderEmployeeReports() {
  const employees = uniqueEmployees();
  const selectedEmployee = state.selectedEmployeeReport && employees.includes(state.selectedEmployeeReport) ? state.selectedEmployeeReport : employees[0] || "";
  const employeeArea = state.selectedEmployeeReportArea || "all";
  const { fromDate, toDate } = selectedEmployeeDateRange();
  const employeeRecords = employeeReportRecords(selectedEmployee, fromDate, toDate, employeeArea);
  const employeeTotals = employeeReportTotals(employeeRecords);
  const person = personByName(selectedEmployee) || {};
  const normalCrew = person.group || employeeRecords.find((record) => record.group)?.group || "Not assigned";
  const normalRole = person.role || employeeRecords.find((record) => record.role)?.role || "Not set";
  const areaLabel = person.area ? areas[person.area]?.label : "All areas";
  return `
    <section class="panel printable-report employee-report-page">
      ${reportHeader("Employee Reports", dateRangeLabel(fromDate, toDate))}
      <div class="split">
        <div>
          <h2>${t("Employee Reports", "Reportes de empleados")}</h2>
          <p class="sub">Search one employee and see hours, normal crew, selected-day totals, and job history.</p>
        </div>
        <div class="button-group no-print">
          <button class="secondary-action" data-print="employee-report" type="button">${t("Export PDF", "Exportar PDF")}</button>
          <button class="secondary-action" id="exportEmployeeCsv" type="button">${t("Export Employee CSV", "Exportar CSV trabajador")}</button>
        </div>
      </div>
      <div class="form-grid section-gap no-print">
        <label>Employee<span class="es">Trabajador</span><select id="employeeReportSelect">${setOptions(employees, selectedEmployee)}</select></label>
        <label>Operating area<span class="es">Area de trabajo</span><select id="employeeReportArea"><option value="all" ${employeeArea === "all" ? "selected" : ""}>All areas</option>${visibleAreaEntries().map(([id, details]) => `<option value="${id}" ${employeeArea === id ? "selected" : ""}>${details.label}</option>`).join("")}</select></label>
        <label>From day<span class="es">Desde dia</span><input id="employeeReportFromDate" type="date" value="${fromDate}" /></label>
        <label>To day<span class="es">Hasta dia</span><input id="employeeReportToDate" type="date" value="${toDate}" /></label>
        ${dateShiftControls("employeeReports", "Back range", "Forward range")}
      </div>
      <div class="metric-grid section-gap">
        <article class="metric"><span>Normal crew</span><strong>${normalCrew}</strong><small>${areaLabel}</small></article>
        <article class="metric"><span>Normal role</span><strong>${normalRole}</strong><small>Current people setup</small></article>
        <article class="metric"><span>Hourly rate</span><strong>${money(person.hourlyRate || 0)}</strong><small>Visible to office users</small></article>
        <article class="metric"><span>Selected period gross est.</span><strong>${money(employeeTotals.gross)}</strong><small>Hours x rate + per diem + reimbursements</small></article>
      </div>
      <div class="metric-grid section-gap">
        <article class="metric"><span>Total paid hours</span><strong>${preciseNumber(employeeTotals.total)}</strong><small>${employeeTotals.weeks} week(s)</small></article>
        <article class="metric"><span>Regular hours</span><strong>${preciseNumber(employeeTotals.regular)}</strong><small>Across selected period</small></article>
        <article class="metric"><span>PTO / Sick</span><strong>${preciseNumber(employeeTotals.pto)} / ${preciseNumber(employeeTotals.sick)}</strong><small>Paid leave hours</small></article>
        <article class="metric"><span>Per diem</span><strong>${money(employeeTotals.perDiem)}</strong><small>Field install only</small></article>
        <article class="metric"><span>Reimbursements</span><strong>${money(employeeTotals.reimbursement)}</strong><small>Payroll/admin entered</small></article>
      </div>
      <div class="section-gap">
        <h3>Training badges<span class="es">Insignias de capacitacion</span></h3>
        <div class="badge-row">
          ${renderEmployeeBadgeCards(person)}
        </div>
      </div>
      <div class="table-wrap section-gap employee-report-table">${employeeReportTable(employeeRecords)}</div>
    </section>
  `;
}

function renderDeliverables() {
  const canExportPayroll = ["Admin", "Payroll"].includes(state.selectedRole);
  const foremen = foremenForArea();
  if (state.deliverableForeman !== "all" && !foremen.some((person) => person.name === state.deliverableForeman)) {
    state.deliverableForeman = "all";
  }
  const reportPackage = state.deliverablePackage || "timesheets";
  const showTimesheets = reportPackage === "timesheets" || reportPackage === "both";
  const showProductionDeliverables = reportPackage === "production" || reportPackage === "both";
  const sheets = deliverableSheets();
  const productionItems = deliverableProductionItems();
  const timesheetTotals = deliverableTimesheetTotals(sheets);
  const productionStats = productionTotals(productionItems);
  const { fromDate, toDate } = deliverableDateRange();
  const foremanOptions = [{ value: "all", label: "All foremen / crews" }, ...foremen.map((person) => ({ value: person.name, label: deliverableForemanLabel(person.name) }))];
  const subtitle = `${deliverableForemanLabel()} · ${deliverablePackageLabel(reportPackage)} · ${fromDate} to ${toDate}`;
  return `
    <section class="panel printable-report deliverables-report">
      ${reportHeader("Deliverables", subtitle)}
      <div class="split">
        <div><h2>${t("Deliverables", "Entregables")}</h2><p class="sub">Choose the foreman/crew, report type, and dates before printing or exporting.</p></div>
      </div>
      <div class="form-grid section-gap report-controls no-print">
        <label>Foreman / crew<span class="es">Capataz / cuadrilla</span><select id="deliverableForeman">${setOptions(foremanOptions, state.deliverableForeman, (option) => option.label, (option) => option.value)}</select></label>
        <label>Report type<span class="es">Tipo de reporte</span><select id="deliverablePackage">${setOptions([
          { value: "timesheets", label: "Timesheets" },
          { value: "production", label: "Production" },
          { value: "both", label: "Timesheets + Production" }
        ], reportPackage, (option) => option.label, (option) => option.value)}</select></label>
        <label>From date<span class="es">Desde fecha</span><input id="deliverableFromDate" type="date" value="${fromDate}" /></label>
        <label>To date<span class="es">Hasta fecha</span><input id="deliverableToDate" type="date" value="${toDate}" /></label>
        ${dateShiftControls("deliverables", "Back range", "Forward range")}
        <button class="secondary-action" data-print="deliverables">${t("Export PDF", "Exportar PDF")}</button>
        ${canExportPayroll && showTimesheets ? `<button class="secondary-action" id="exportPayrollCsv" type="button">${t("Export Payroll CSV", "Exportar CSV nomina")}</button>` : ""}
      </div>
      <div class="metric-grid section-gap">
        ${showTimesheets ? `<article class="metric"><span>Hours</span><strong>${number(timesheetTotals.hours)}</strong><small>${sheets.length} timesheet(s)</small></article>` : ""}
        ${showTimesheets && area().perDiem ? `<article class="metric"><span>Per diem</span><strong>${money(timesheetTotals.perDiem)}</strong><small>Field install only</small></article>` : ""}
        ${showTimesheets && canExportPayroll ? `<article class="metric"><span>Reimbursements</span><strong>${money(timesheetTotals.reimbursement)}</strong><small>Payroll adjustments</small></article>` : ""}
        ${showProductionDeliverables ? `<article class="metric"><span>Production completed</span><strong>${number(productionStats.completed)}</strong><small>${productionItems.length} production record(s)</small></article>
        <article class="metric"><span>Delays</span><strong>${productionStats.delayed}</strong><small>Production issues</small></article>` : ""}
      </div>
      <div class="deliverable-sections section-gap">
        ${showTimesheets && canExportPayroll ? `
        <section class="dashboard-data-section">
          <h3>${t("Payroll Summary", "Resumen de nomina")}</h3>
          <p class="sub">One row per employee for the selected period. Use this first for payroll review; use the timesheet detail below for audit questions.</p>
          <div class="table-wrap">${payrollSummaryTable(sheets)}</div>
        </section>
        ` : ""}
        ${showTimesheets ? `
        <section class="dashboard-data-section">
          <h3>${t("Timesheet Detail", "Detalle de horas")}</h3>
          <p class="sub">Detailed rows by foreman, crew, job, and week for review only.</p>
          <div class="table-wrap">${deliverableTimesheetTable(sheets)}</div>
        </section>
        ` : ""}
        ${showProductionDeliverables ? `
          <section class="dashboard-data-section">
            <h3>${t("Production", "Produccion")}</h3>
            <div class="table-wrap">${deliverableProductionTable(productionItems)}</div>
          </section>
        ` : ""}
      </div>
      ${roleIsElevated() ? `
        <div class="employee-report section-gap">
          <div>
            <h3>${t("Activity Log", "Registro de actividad")}</h3>
            <p class="sub">Recent changes for accountability and review.</p>
          </div>
          <div class="table-wrap section-gap">${activityLogTable()}</div>
        </div>
      ` : ""}
    </section>
  `;
}

function renderSetup() {
  if (state.selectedRole === "Foreman") return renderForemanPeople();
  const canManage = canManagePeopleSetup();
  const canEditRates = canEditPayRates();
  const departmentManager = canManage ? renderDepartmentManager() : "";
  const positionManager = canManage ? renderWorkerPositionManager() : "";
  const peopleSetup = area().mode === "crew" ? renderCrewSetup(canManage, canEditRates) : renderShiftSetup(canManage, canEditRates);
  return `${hasCompanyRoster() ? renderCompanyRoster() : ""}${positionManager}${peopleSetup}${departmentManager}`;
}

function renderForemanPeople() {
  const people = peopleForArea().filter(p => state.auth?.area !== "rebarInstall" || p.group === crewNameForForeman(state.currentForeman) || sameName(p.name, state.currentForeman));
  return `<section class="panel"><h2>${t("People", "Personas")}</h2><div class="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Shift / Crew</th>${canEditPayRates() ? "<th>Hourly rate</th>" : ""}</tr></thead><tbody>${people.map(p=>`<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.role)}</td><td>${escapeHtml(p.group)}</td>${canEditPayRates() ? `<td><input type="number" min="0" step="0.01" data-person-field="hourlyRate" data-person-name="${escapeHtml(p.name)}" value="${Number(p.hourlyRate)||0}"></td>` : ""}</tr>`).join("")}</tbody></table></div></section>`;
}

function workerPositionsForArea(areaId = state.selectedArea, includeArchived = false) {
  return (state.workerPositions || [])
    .filter((position) => position.area === areaId && (includeArchived || !position.archived))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
}

function roleOptionsForArea(areaId = state.selectedArea, currentRole = "") {
  const builtIn = areas[areaId]?.roles || [];
  const custom = workerPositionsForArea(areaId).map((position) => position.name);
  const values = [...new Set([...builtIn, ...custom])];
  if (currentRole && !values.includes(currentRole)) values.push(currentRole);
  const unassignedIndex = values.indexOf("Unassigned");
  if (unassignedIndex >= 0) values.push(...values.splice(unassignedIndex, 1));
  return values;
}

function renderWorkerPositionManager() {
  const positions = workerPositionsForArea(state.selectedArea, true);
  const defaults = area().roles || [];
  const spanish = {
    Foreman: "Capataz", "Machine Operator": "Operador de maquinaria", Helper: "Ayudante",
    "Quality Control": "Control de calidad", Cleaning: "Limpieza", Unassigned: "Sin asignar",
    Ironworker: "Montador de estructuras metálicas", Rodbuster: "Armador de varilla"
  };
  return `
    <details class="panel worker-positions" id="workerPositions">
      <summary>
        <strong>${t("Worker positions", "Puestos de trabajadores")}</strong>
        <span class="tag">${escapeHtml(area().label)} · ${defaults.length + positions.length}</span>
      </summary>
      <div class="position-list">
        ${defaults.map(name => `
          <div>
            <strong>${escapeHtml(name)}<span class="es">${escapeHtml(spanish[name] || name)}</span></strong>
            <small>${t("Built-in", "Predeterminado")}</small>
          </div>`).join("")}
        ${positions.map(position => `
          <div>
            <strong>${escapeHtml(position.name)}<span class="es">${escapeHtml(position.es || position.name)}</span>
              ${position.archived ? "<small>Archived / Archivado</small>" : ""}
            </strong>
            <button type="button" class="${position.archived ? "secondary-action" : "danger-action"} table-action"
              data-id="${escapeHtml(position.id)}" onclick="setWorkerPositionArchived(this.dataset.id, ${!position.archived})">
              ${position.archived ? t("Restore", "Restaurar") : t("Archive", "Archivar")}
            </button>
          </div>`).join("")}
      </div>
      <div class="form-grid section-gap">
        <label>Position name<span class="es">Nombre del puesto</span><input id="newWorkerPositionName" placeholder="Example: Welder" /></label>
        <label>Spanish name (optional)<span class="es">Nombre en español (opcional)</span><input id="newWorkerPositionNameEs" placeholder="Ejemplo: Soldador" /></label>
        <button class="primary-action" type="button" onclick="addWorkerPosition()">${t("Add position", "Agregar puesto")}</button>
      </div>
    </details>
  `;
}

function workerPositionNameExists(name) {
  const normalized = String(name || "").trim().toLowerCase();
  if (!normalized) return false;
  if ((areas[state.selectedArea]?.roles || []).some((role) => role.toLowerCase() === normalized)) return true;
  return (state.workerPositions || []).some((position) => position.area === state.selectedArea && position.name.toLowerCase() === normalized);
}

function addWorkerPosition() {
  if (!canManagePeopleSetup()) return;
  const name = $("newWorkerPositionName")?.value.trim() || "";
  const nameEs = $("newWorkerPositionNameEs")?.value.trim() || name;
  if (!name) return showToast("Enter a position name / Escriba el nombre del puesto");
  if (workerPositionNameExists(name)) return showToast("That position already exists / Ese puesto ya existe");
  const position = {
    id: `position-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    area: state.selectedArea,
    name,
    es: nameEs,
    archived: false,
    createdAt: timestamp(),
    createdBy: actorName()
  };
  state.workerPositions = state.workerPositions || [];
  state.workerPositions.push(position);
  logActivity("Worker position added", { department: area().label, field: name });
  saveState();
  render();
  $("workerPositions")?.setAttribute("open", "");
  showToast(`${name} added / agregado`);
}

function setWorkerPositionArchived(positionId, archived) {
  if (!canManagePeopleSetup()) return;
  const position = (state.workerPositions || []).find((entry) => entry.id === positionId && entry.area === state.selectedArea);
  if (!position) return;
  position.archived = Boolean(archived);
  logActivity(archived ? "Worker position archived" : "Worker position restored", { department: area().label, field: position.name });
  saveState();
  render();
  $("workerPositions")?.setAttribute("open", "");
  showToast(`${position.name} ${archived ? "archived / archivado" : "restored / restaurado"}`);
}

function renderDepartmentManager() {
  const customDepartments = (state.customDepartments || []).slice().sort((a, b) => a.label.localeCompare(b.label));
  return `
    <section class="panel">
      <div class="split">
        <div>
          <h2>${t("Departments", "Departamentos")}</h2>
          <p class="sub">Add departments here once. They will appear in People, Drug Testing, Training, Audits, Safety Forms, Documents, and Incident records.</p>
          <p class="sub es">Agregue departamentos aqui una sola vez. Apareceran en Personas, Pruebas antidopaje, Capacitacion, Auditorias, Formularios de seguridad, Documentos e Incidentes.</p>
        </div>
        <span class="tag">Admin</span>
      </div>
      <div class="form-grid section-gap">
        <label>Department name<span class="es">Nombre del departamento</span><input id="newDepartmentName" placeholder="Example: Structural Steel" /></label>
        <label>Spanish name (optional)<span class="es">Nombre en espanol (opcional)</span><input id="newDepartmentNameEs" placeholder="Ejemplo: Acero estructural" /></label>
        <button class="primary-action" type="button" onclick="addCustomDepartment()">${t("Add department", "Agregar departamento")}</button>
      </div>
      <div class="notice section-gap">Departments with records are archived instead of deleted so historical safety documentation remains intact.<span class="es">Los departamentos con registros se archivan en vez de borrarse para conservar la documentacion historica de seguridad.</span></div>
      <div class="table-wrap section-gap">
        <table>
          <thead><tr><th>Department<span class="es">Departamento</span></th><th>Spanish name<span class="es">Nombre en espanol</span></th><th>Status<span class="es">Estado</span></th><th>Actions<span class="es">Acciones</span></th></tr></thead>
          <tbody>
            ${builtInDepartmentIds.map((id) => `<tr><td><strong>${escapeHtml(areas[id].label)}</strong></td><td>${escapeHtml(areas[id].es)}</td><td><span class="tag">Built in / Incluido</span></td><td><button class="table-button" type="button" onclick="openDepartment('${id}')">${t("Open", "Abrir")}</button></td></tr>`).join("")}
            ${customDepartments.map((department) => `
              <tr>
                <td><input id="department-name-${department.id}" value="${escapeHtml(department.label)}" ${department.archived ? "disabled" : ""} /></td>
                <td><input id="department-es-${department.id}" value="${escapeHtml(department.es || department.label)}" ${department.archived ? "disabled" : ""} /></td>
                <td><span class="tag">${department.archived ? "Archived / Archivado" : "Active / Activo"}</span></td>
                <td><div class="history-actions">
                  ${department.archived
                    ? `<button class="secondary-action table-action" type="button" onclick="setCustomDepartmentArchived('${department.id}', false)">${t("Restore", "Restaurar")}</button>`
                    : `<button class="table-button" type="button" onclick="openDepartment('${department.id}')">${t("Open", "Abrir")}</button><button class="secondary-action table-action" type="button" onclick="renameCustomDepartment('${department.id}')">${t("Save name", "Guardar nombre")}</button><button class="danger-action table-action" type="button" onclick="setCustomDepartmentArchived('${department.id}', true)">${t("Archive", "Archivar")}</button>`}
                </div></td>
              </tr>
            `).join("") || `<tr><td colspan="4"><div class="empty-state">No custom departments yet.<span class="es">Todavia no hay departamentos personalizados.</span></div></td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function departmentNameExists(name, excludedId = "") {
  const normalized = String(name || "").trim().toLowerCase();
  if (!normalized) return false;
  if (coreDrugTestingDepartments.some((department) => department.toLowerCase() === normalized)) return true;
  return Object.entries(areas).some(([id, details]) => id !== excludedId && id !== "bundleLab" && details.label.toLowerCase() === normalized);
}

function customDepartmentId(name) {
  const base = String(name || "department").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "department";
  let id = `department-${base}`;
  let suffix = 2;
  while (areas[id] || (state.customDepartments || []).some((department) => department.id === id)) {
    id = `department-${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

function addCustomDepartment() {
  if (!canManagePeopleSetup()) return;
  const label = $("newDepartmentName")?.value.trim() || "";
  const labelEs = $("newDepartmentNameEs")?.value.trim() || label;
  if (!label) return showToast("Enter a department name / Escriba el nombre del departamento");
  if (departmentNameExists(label)) return showToast("That department already exists / Ese departamento ya existe");
  const department = {
    id: customDepartmentId(label),
    label,
    es: labelEs,
    archived: false,
    createdAt: timestamp(),
    createdBy: actorName()
  };
  state.customDepartments = state.customDepartments || [];
  state.customDepartments.push(department);
  hydrateCustomDepartments(state);
  state.selectedArea = department.id;
  state.activeTab = "setup";
  state.selectedEmployeeProfile = "";
  logActivity("Department added", { department: label });
  saveState();
  render();
  syncHistory(true);
  showToast(`${label} added`);
}

function renameCustomDepartment(departmentId) {
  if (!canManagePeopleSetup()) return;
  const department = (state.customDepartments || []).find((entry) => entry.id === departmentId);
  if (!department || department.archived) return;
  const label = $(`department-name-${departmentId}`)?.value.trim() || "";
  const labelEs = $(`department-es-${departmentId}`)?.value.trim() || label;
  if (!label) return showToast("Enter a department name / Escriba el nombre del departamento");
  if (departmentNameExists(label, departmentId)) return showToast("That department already exists / Ese departamento ya existe");
  const previous = department.label;
  department.label = label;
  department.es = labelEs;
  state.drugTestingRoster.forEach((employee) => {
    if (employee.department === previous) employee.department = label;
  });
  state.people.forEach((person) => {
    if (person.area === departmentId) person.drugTestingDepartment = label;
  });
  if (state.selectedDrugTestingDepartment === previous) state.selectedDrugTestingDepartment = label;
  hydrateCustomDepartments(state);
  logActivity("Department renamed", { from: previous, to: label });
  saveState();
  render();
  showToast(`${previous} renamed to ${label}`);
}

function setCustomDepartmentArchived(departmentId, archived) {
  if (!canManagePeopleSetup()) return;
  const department = (state.customDepartments || []).find((entry) => entry.id === departmentId);
  if (!department || department.archived === archived) return;
  if (archived && !confirm(`Archive ${department.label}? Existing records will remain available in history, and its employees will be removed from active drug-test selections.`)) return;
  department.archived = archived;
  if (archived) {
    state.drugTestingRoster.forEach((employee) => {
      if (employee.department === department.label) employee.active = false;
    });
    state.people.forEach((person) => {
      if (person.area === departmentId) person.drugTestingEligible = false;
    });
    if (state.selectedDrugTestingDepartment === department.label) state.selectedDrugTestingDepartment = "Rebar Fabrication";
    if (state.selectedArea === departmentId) {
      state.selectedArea = "";
      state.activeTab = "training";
    }
  }
  hydrateCustomDepartments(state);
  logActivity(archived ? "Department archived" : "Department restored", { department: department.label });
  saveState();
  render();
  syncHistory(true);
  showToast(`${department.label} ${archived ? "archived" : "restored"}`);
}

function openDepartment(departmentId) {
  if (!areas[departmentId] || areas[departmentId].archived) return;
  state.selectedArea = departmentId;
  state.activeTab = "setup";
  state.selectedEmployeeProfile = "";
  saveState();
  render();
  syncHistory(true);
}

function selectPeopleDepartment(departmentId) {
  if (!visibleAreaEntries().some(([id]) => id === departmentId)) return;
  state.selectedArea = departmentId;
  state.activeTab = "setup";
  state.selectedEmployeeProfile = "";
  saveState();
  render();
  syncHistory(true);
}

function filterPeopleDirectory(value) {
  const query = String(value || "").trim().toLowerCase();
  let visible = 0;
  document.querySelectorAll("[data-person-directory-row]").forEach((row) => {
    const match = !query || String(row.dataset.searchName || "").includes(query);
    row.hidden = !match;
    if (match) visible += 1;
  });
  if ($("peopleSearchCount")) $("peopleSearchCount").textContent = visible;
}

function selectEmployeeFromSearch(value) {
  const person = peopleForArea().find((entry) => sameName(entry.name, value));
  if (!person) return;
  state.selectedEmployeeProfile = person.name;
  saveState();
  render();
}

function renderForemanRenameTool(foreman) {
  return `
    <div class="foreman-rename section-gap">
      <div>
        <h3>${t("Edit foreman name", "Editar nombre de capataz")}</h3>
        <p class="sub">Updates this foreman, crew name, timesheets, production assignments, and login choices.</p>
      </div>
      <div class="foreman-rename-grid">
        <label>Current name<span class="es">Nombre actual</span><input value="${escapeHtml(foreman)}" disabled /></label>
        <label>New name<span class="es">Nombre nuevo</span><input id="renameForemanInput" placeholder="${escapeHtml(foreman)}" /></label>
        <button class="primary-action" id="renameForemanButton" type="button">${t("Save name", "Guardar nombre")}</button>
      </div>
    </div>
  `;
}

function renderForemanCrewAdminTool(foreman, crewMembers) {
  return `
    <div class="foreman-rename section-gap">
      <div>
        <h3>${t("Foreman / crew controls", "Controles de capataz / cuadrilla")}</h3>
        <p class="sub">Add a foreman with a default crew, or remove the selected foreman and unassign that crew.</p>
      </div>
      <div class="foreman-admin-grid">
        <label>New foreman<span class="es">Nuevo capataz</span><input id="newForemanName" placeholder="Name" /></label>
        <button class="primary-action" id="addForemanButton" type="button">${t("Add foreman / crew", "Agregar capataz / cuadrilla")}</button>
        <button class="danger-action" id="deleteForemanButton" type="button" ${!foreman ? "disabled" : ""}>${t("Delete selected foreman / crew", "Borrar capataz / cuadrilla")}</button>
      </div>
      <p class="sub compact-copy">${crewMembers.length} default crew member(s) assigned to this foreman.</p>
    </div>
  `;
}

function editEmployeeProfile() {
  if (!isFullWorkspaceRole() || state.auth?.role !== state.selectedRole) return;
  const person = selectedEmployeeProfile();
  if (!person) return;
  const {name:original,area:department} = person;
  const uid=state.auth.uid, generation=cloudSessionGeneration;
  const crew=area().mode==="crew";
  const groups=crew ? foremenForArea().filter(p=>p!==person).map(p=>crewNameForForeman(p.name)) : [...shifts];
  if (!crew || person.role!=="Foreman") groups.push(person.group||"");
  const dialog=document.createElement("dialog");
  dialog.id="employeeEditor";
  dialog.className="training-result-edit-dialog";
  dialog.setAttribute("aria-labelledby","employeeEditorTitle");
  dialog.innerHTML=`<form>
    <h2 id="employeeEditorTitle">${t("Edit employee profile","Editar perfil del empleado")}</h2>
    <p class="sub">${escapeHtml(area().label)} · ${escapeHtml(original)}</p>
    <label>${t("Employee name","Nombre del empleado")}<input name="employee" required maxlength="120" value="${escapeHtml(original)}"></label>
    <label>${t("Position","Puesto")}<select name="position">${setOptions(roleOptionsForArea(department,person.role),person.role,escapeHtml,escapeHtml)}</select></label>
    <label>${t("Normal crew / shift","Cuadrilla / turno")}<select name="crew">${setOptions([...new Set(["",...groups])],person.group||"",g=>escapeHtml(g||"Unassigned / Sin asignar"),escapeHtml)}</select></label>
    <p class="sub" id="crewHint">${t("Foreman crews follow the foreman's name.","La cuadrilla lleva el nombre del capataz.")}</p>
    <p role="alert"></p>
    <div class="action-row">
      <button type="button" class="secondary-action">${t("Cancel","Cancelar")}</button>
      <button type="submit" class="primary-action">${t("Save profile","Guardar perfil")}</button>
    </div></form>`;
  $("app").append(dialog);
  const form=dialog.querySelector("form"), fields=form.elements;
  const error=dialog.querySelector('[role="alert"]');
  const updateCrew=()=>{
    const lead=crew && fields.position.value==="Foreman";
    fields.crew.closest("label").style.display=lead?"none":"";
    $("crewHint").hidden=!lead;
  };
  fields.position.onchange=updateCrew;
  updateCrew();
  form.querySelector('[type="button"]').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  dialog.oncancel=e=>{if(form.inert)e.preventDefault()};
  form.onsubmit=async event=>{
    event.preventDefault();
    if(form.inert || state.auth?.uid!==uid || generation!==cloudSessionGeneration || !isFullWorkspaceRole())return;
    const name=fields.employee.value.trim(),role=fields.position.value,group=fields.crew.value;
    if(!name || isFictitiousEmployeeName(name) || normalizeForemanName(name)!==name || state.people.some(p=>p!==person && sameName(name,p.name) && name!==original)){
      error.textContent="Use a unique employee name / Use un nombre único"; return;
    }
    if(crew && person.role==="Foreman" && role!=="Foreman" &&
       !confirm("Remove this foreman and unassign their crew? / ¿Quitar al capataz y dejar su cuadrilla sin asignar?")) return;
    if(!cloud || !workspaceReady || workspaceConflict || workspaceSaving || !navigator.onLine){
      error.textContent="Wait for sync or reconnect / Espere la sincronización o vuelva a conectarse";return;
    }
    form.inert=true;
    try {
      if(workspaceDirty) await pushCloud(true);
      if(workspaceConflict || workspaceDirty || workspaceSaving || !dialog.isConnected || generation!==cloudSessionGeneration)
        throw Error("Wait for sync / Espere la sincronización");
      workspaceSaving=true;
      const saved=await workspaceRequest("profile",{version:workspaceVersion,edit:{original,area:department,name,role,group}});
      if(generation!==cloudSessionGeneration || state.auth?.uid!==uid)return;
      workspaceVersion=saved.version;
      state=mergeSharedState(saved.data);
      state.selectedEmployeeProfile=name;
      if(state.setupForeman===original)state.setupForeman=name;
      if(state.currentForeman===original)state.currentForeman=name;
      lastCloudPush=JSON.stringify(sharedSnapshot());
      dialog.close();
      render();
      showToast("Profile saved / Perfil guardado");
    } catch(e){
      error.textContent=e.conflict?"Workspace changed. Reload and retry. / Actualice y vuelva a intentar.":e.message;
    } finally {
      if(generation===cloudSessionGeneration)workspaceSaving=false;
      form.inert=false;
    }
  };
  dialog.showModal();
}

function renderEmployeeProfilePanel(canEditProfiles) {
  const person = selectedEmployeeProfile();
  const people = peopleForArea().slice().sort((a, b) => a.name.localeCompare(b.name));
  const directoryControls = `
    <div class="form-grid compact-form-grid employee-directory-filters">
      <label>1. Department<span class="es">1. Departamento</span><select id="peopleDepartmentFilter" onchange="selectPeopleDepartment(this.value)">${visibleAreaEntries().map(([id, details]) => `<option value="${id}" ${id === state.selectedArea ? "selected" : ""}>${escapeHtml(details.label)}</option>`).join("")}</select></label>
      <label>2. Search employee<span class="es">2. Buscar empleado</span><input id="peopleEmployeeSearch" type="search" list="peopleEmployeeSuggestions" placeholder="Start typing a name / Escriba un nombre" oninput="filterPeopleDirectory(this.value)" onchange="selectEmployeeFromSearch(this.value)" /></label>
      <datalist id="peopleEmployeeSuggestions">${people.map((entry) => `<option value="${escapeHtml(entry.name)}">${escapeHtml(entry.role || "Unassigned")}</option>`).join("")}</datalist>
      <label>Selected employee<span class="es">Empleado seleccionado</span><input value="${escapeHtml(person?.name || "")}" placeholder="No employee selected" disabled /></label>
      <div class="drug-roster-summary"><span>${escapeHtml(area().label)}</span><strong id="peopleSearchCount">${people.length}</strong><small>employee(s) / empleado(s)</small></div>
    </div>
  `;
  if (!person) {
    return `
      <div class="employee-profile-panel section-gap">
        <h3>${t("Employee profile", "Perfil del trabajador")}</h3>
        ${directoryControls}
        <div class="empty-state">Add employees first, then certifications and machine training can be tracked here.<span class="es">Agregue empleados primero para registrar certificaciones y entrenamiento.</span></div>
      </div>
    `;
  }
  const disabled = !canEditProfiles ? "disabled" : "";
  const certs = new Set(person.certs || []);
  const machines = new Set(person.machines || []);
  const canManageManualBadges = canAccreditTraining();
  const checkboxTiles = (values, field, selectedSet) => values
    .map((value) => `
      <label class="checkbox-tile">
        <input data-profile-${field}="${escapeHtml(value)}" type="checkbox" ${selectedSet.has(value) ? "checked" : ""} ${disabled} />
        <span>${value === "Safety Onboarding" ? t(value, "Induccion de seguridad") : escapeHtml(value)}</span>
      </label>
    `)
    .join("");

  return `
    <div class="employee-profile-panel section-gap">
      <div class="split">
        <div>
          <h3>${t("Employee profile", "Perfil del trabajador")}</h3>
          <p class="sub">Track safety onboarding, equipment certifications, and machines this employee is trained to operate.</p>
        </div>
        ${!canEditProfiles ? `<span class="tag">View only</span>` : ""}
      </div>
      ${directoryControls}
      ${isFullWorkspaceRole() ? `<button type="button" class="primary-action" id="editEmployeeProfile">${t("Edit profile","Editar perfil")}</button>` : ""}
      ${safetyMailButton("employee")}
      <div class="form-grid compact-form-grid">
        <label>Normal crew / shift<span class="es">Cuadrilla / turno</span><input value="${escapeHtml(person.group || "")}" disabled /></label>
        <label>Role<span class="es">Puesto</span><input value="${escapeHtml(person.role || "")}" disabled /></label>
        <label>Hourly rate<span class="es">Pago por hora</span><input value="${money(person.hourlyRate || 0)}" disabled /></label>
      </div>
      <div class="profile-check-sections">
        <div>
          <h4>${t("Safety & equipment certifications", "Seguridad y certificaciones de equipo")}</h4>
          <div class="profile-check-grid">${checkboxTiles(employeeCertOptions, "cert", certs)}</div>
        </div>
        <div>
          <h4>${t("Machine training", "Maquinas entrenadas")}</h4>
          <div class="profile-check-grid">${checkboxTiles(employeeMachineOptions, "machine", machines)}</div>
        </div>
      </div>
      <div class="section-gap">
        <div class="split">
          <div><h4>${t("Operator badges", "Insignias de operador")}</h4><p class="sub">Badges may come from a completed CrewForge assessment or a verified evaluation completed before CrewForge.</p></div>
          ${canManageManualBadges ? `<span class="tag">Safety controlled / Controlado por Seguridad</span>` : ""}
        </div>
        <div class="badge-row">
          ${renderEmployeeBadgeCards(person, canManageManualBadges)}
        </div>
        ${canManageManualBadges ? `
          <div class="manual-badge-form section-gap">
            <div>
              <h4>${t("Award an existing qualification", "Otorgar una calificacion existente")}</h4>
              <p class="sub">Use this for an operator you already trained and evaluated outside CrewForge.</p>
            </div>
            <div class="form-grid manual-badge-fields">
              <label>Machine badge<span class="es">Insignia de maquina</span><select id="manualBadgeType">${machineBadgeCatalog.map((badge) => `<option value="${badge.id}">${escapeHtml(badge.title)}</option>`).join("")}</select></label>
              <label>Qualification date<span class="es">Fecha de calificacion</span><input id="manualBadgeDate" type="date" value="${localDateInputValue()}" /></label>
              <label>Evaluator<span class="es">Evaluador</span><input id="manualBadgeEvaluator" value="${escapeHtml(actorName())}" /></label>
              <label>Record note<span class="es">Nota del registro</span><input id="manualBadgeNote" placeholder="Prior practical evaluation / Evaluacion practica previa" /></label>
            </div>
            <button class="primary-action" type="button" onclick="awardManualEmployeeBadge()">${t("Award badge", "Otorgar insignia")}</button>
          </div>
        ` : ""}
      </div>
    </div>
  `;
}

function renderBulkPeopleForm() {
  const shiftBased = area().mode === "shift";
  return `
    <form id="bulkPeopleForm" class="section-gap">
      <h3>${t("Add workers in bulk", "Agregar trabajadores en grupo")}</h3>
      <div class="bulk-people-fields${shiftBased ? " with-shift" : ""}">
        <label>${t("Worker names", "Nombres de trabajadores")}<textarea id="bulkPeopleNames" rows="5" required placeholder="One name per line / Un nombre por linea"></textarea></label>
        ${shiftBased ? `<label>${t("Default shift", "Turno")}<select id="bulkPeopleShift">${setOptions(groupOptions(), groupOptions()[0])}</select></label>` : ""}
      </div>
      <button class="primary-action section-gap" type="submit">${t("Add workers", "Agregar trabajadores")}</button>
    </form>
  `;
}

let installationPeopleView = "directory";
let installationPeopleQuery = "";

function renderInstallationPeopleTable(people, canManage, canEditRates, inCrew = false) {
  const crewOptions = foremenForArea().map((person) => crewNameForForeman(person.name));
  return `
    <div class="table-wrap section-gap">
      <table>
        <thead><tr><th>${t("Name", "Nombre")}</th><th>${t("Position", "Puesto")}</th><th>${t("Crew", "Cuadrilla")}</th><th>${t("Drug testing", "Prueba antidopaje")}</th><th>${t("Hourly rate", "Pago por hora")}</th><th>DOL</th><th>${t("Actions", "Acciones")}</th></tr></thead>
        <tbody>
          ${people.map((person) => {
            const name = escapeHtml(person.name);
            const foreman = person.role === "Foreman";
            const groups = [...new Set(["", ...crewOptions, person.group || ""])];
            return `<tr data-person-directory-row data-search-name="${escapeHtml(person.name.toLowerCase())}">
              <td><strong>${name}</strong></td>
              <td><select class="table-select" aria-label="Position" data-person-field="role" data-person-name="${name}" ${canManage ? "" : "disabled"}>${setOptions(roleOptionsForArea(state.selectedArea, person.role), person.role, escapeHtml, escapeHtml)}</select></td>
              <td>${!inCrew && canManage && !foreman ? `<select class="table-select" aria-label="Crew" data-person-field="group" data-person-name="${name}">${setOptions(groups, person.group || "", (group) => escapeHtml(group || "Unassigned / Sin asignar"), escapeHtml)}</select>` : escapeHtml(person.group || "Unassigned")}</td>
              <td><span class="tag">${person.drugTestingEligible === false ? "No" : "Yes / Si"}</span></td>
              <td><div class="money-input compact-money"><span>$</span><input aria-label="Hourly rate" data-person-field="hourlyRate" data-person-name="${name}" type="number" min="0" step="0.01" value="${Number(person.hourlyRate) || 0}" ${canEditRates ? "" : "disabled"} /></div></td>
              <td>${person.dol ? "Yes" : "No"}</td>
              <td><div class="button-group">
                ${inCrew ? (canManage && !foreman ? `<button class="secondary-action table-action" data-remove-crew-person="${name}" type="button">${t("Remove from crew", "Quitar de la cuadrilla")}</button>` : "") :
                  `<button class="secondary-action table-action" data-installation-profile="${name}" type="button">${t("Profile", "Perfil")}</button>
                  ${canManage ? (foreman
                    ? `<button class="secondary-action table-action" data-manage-installation-crew="${name}" type="button">${t("Manage crew", "Administrar cuadrilla")}</button>`
                    : `<button class="danger-action table-action" data-remove-person="${name}" type="button">${t("Delete employee", "Borrar empleado")}</button>`) : ""}`}
              </div></td>
            </tr>`;
          }).join("") || `<tr><td colspan="7">${t(inCrew ? "No crew members." : "No employees.", inCrew ? "No hay integrantes." : "No hay empleados.")}</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

function renderCrewSetup(canManage, canEditRates) {
  const views = [["directory", "Employee Directory", "Directorio de empleados"], ["crews", "Crews", "Cuadrillas"], ["profile", "Employee Profile", "Perfil del trabajador"]];
  return `
    <section class="panel">
      <h2>${t("Installation Employees", "Empleados de instalacion")}</h2>
      <div class="training-tabs section-gap" role="group" aria-label="Installation employee views">
        ${views.map(([id, en, es]) => `<button class="training-tab ${id === installationPeopleView ? "active" : ""}" type="button" data-installation-people-view="${id}" aria-pressed="${id === installationPeopleView}">${t(en, es)}</button>`).join("")}
      </div>
      ${installationPeopleView === "crews" ? renderInstallationCrews(canManage, canEditRates) :
        installationPeopleView === "profile" ? renderEmployeeProfilePanel(canEditEmployeeProfiles()) : `
          <div class="section-gap">
            <label>${t("Find employee", "Buscar empleado")}<input id="installationPeopleSearch" type="search" value="${escapeHtml(installationPeopleQuery)}" /></label>
            <p id="installationPeopleEmpty" class="sub" hidden>${t("No employees match this search.", "No hay empleados que coincidan.")}</p>
          </div>
          ${renderInstallationPeopleTable(peopleForArea().slice().sort((a, b) => a.name.localeCompare(b.name)), canManage, canEditRates)}
          ${canManage ? renderBulkPeopleForm() : ""}`}
    </section>`;
}

function renderInstallationCrews(canManage, canEditRates) {
  const foreman = setupForemanName();
  const crew = foreman ? crewNameForForeman(foreman) : "";
  const crewMembers = crew ? peopleForArea().filter((person) => person.group === crew || person.name === foreman) : [];
  const availableWorkers = peopleForArea().filter((person) => person.role !== "Foreman" && person.group !== crew);
  return `
      ${!canManage ? `<div class="notice">Only Admin can permanently change people or crews. Payroll can update hourly rates. Safety and Quality can update certifications and training. <span class="es">Solo Admin puede cambiar personas o cuadrillas. Payroll puede actualizar pagos por hora. Seguridad y calidad pueden actualizar certificaciones y entrenamientos.</span></div>` : ""}
      <div class="form-grid section-gap">
        <label>Foreman<span class="es">Capataz</span><select id="setupForemanSelect">${foreman ? setOptions(foremenForArea().map((person) => person.name), foreman, escapeHtml, escapeHtml) : '<option value="">No foremen set up</option>'}</select></label>
        <label>Crew<span class="es">Cuadrilla</span><input value="${escapeHtml(crew || "No crew selected")}" disabled /></label>
        <label>Crew size<span class="es">Integrantes</span><input value="${crewMembers.length}" disabled /></label>
      </div>
      ${canManage ? renderForemanCrewAdminTool(foreman, crewMembers) : ""}
      ${canManage && foreman ? renderForemanRenameTool(foreman) : ""}
      ${foreman && canManage ? `<div class="crew-add-grid section-gap">
        <label>Add existing worker<span class="es">Agregar trabajador existente</span><select id="crewExistingWorker"><option value="">Select worker</option>${setOptions(availableWorkers, "", (person) => escapeHtml(`${person.name} - ${person.role}`), (person) => escapeHtml(person.name))}</select></label>
        <label>Or type new name<span class="es">O escriba nombre nuevo</span><input id="crewNewName" placeholder="Name" ${!canManage ? "disabled" : ""} /></label>
        <label>Role<span class="es">Puesto</span><select id="crewNewRole" ${!canManage ? "disabled" : ""}>${setOptions(roleOptionsForArea().filter((role) => role !== "Foreman"), roleOptionsForArea().includes("Rodbuster") ? "Rodbuster" : roleOptionsForArea().find((role) => !["Foreman", "Unassigned"].includes(role)) || "Unassigned")}</select></label>
        <label>Hourly rate<span class="es">Pago por hora</span><div class="money-input"><span>$</span><input id="crewHourlyRate" type="number" min="0" step="0.01" placeholder="0.00" disabled /></div></label>
        <label class="check-label"><input id="crewNewDol" type="checkbox" ${!canManage ? "disabled" : ""} /> DOL apprentice</label>
        <button class="primary-action compact-add" id="addCrewPerson" type="button" ${!canManage ? "disabled" : ""}>${t("Add", "Agregar")}</button>
      </div>` : ""}
      ${renderInstallationPeopleTable(crewMembers, canManage, canEditRates, true)}
  `;
}

function renderShiftSetup(canManage, canEditRates) {
  const canEditProfiles = canEditEmployeeProfiles();
  const selectedForeman = setupForemanName();
  return `
    <section class="panel">
      <div class="split">
        <div><h2>${t("People / Shifts", "Personas / Turnos")}</h2><p class="sub">Admin keeps default day or night shift assignments here.</p></div>
      </div>
      ${!canManage ? `<div class="notice">Only Admin can permanently change people or shifts. Payroll can update hourly rates. Safety and Quality can update certifications and training. <span class="es">Solo Admin puede cambiar personas o turnos. Payroll puede actualizar pagos por hora. Seguridad y calidad pueden actualizar certificaciones y entrenamientos.</span></div>` : ""}
      ${canManage && selectedForeman ? renderForemanRenameTool(selectedForeman) : ""}
      ${renderEmployeeProfilePanel(canEditProfiles)}
      ${canManage ? renderBulkPeopleForm() : ""}
      <div class="people-form section-gap">
        <label>Department<span class="es">Departamento</span><input value="${escapeHtml(area().label)}" disabled /></label>
        <label>Name<span class="es">Nombre</span><input id="personName" ${!canManage ? "disabled" : ""} /></label>
        <label>Role<span class="es">Puesto</span><select id="personRole" ${!canManage ? "disabled" : ""}>${setOptions(roleOptionsForArea(), roleOptionsForArea().includes("Unassigned") ? "Unassigned" : roleOptionsForArea()[1] || roleOptionsForArea()[0])}</select></label>
        <label>Default shift<span class="es">Turno</span><select id="personGroup" ${!canManage ? "disabled" : ""}>${setOptions(groupOptions(), groupOptions()[0] || "")}</select></label>
        <label>Hourly rate<span class="es">Pago por hora</span><div class="money-input"><span>$</span><input id="personHourlyRate" type="number" min="0" step="0.01" placeholder="0.00" disabled /></div></label>
        <button class="primary-action" id="savePerson" type="button" ${!canManage ? "disabled" : ""}>${t("Save person", "Guardar persona")}</button>
      </div>
      <div class="table-wrap section-gap">
        <table>
          <thead><tr><th>Name</th><th>Role</th><th>Shift</th><th>Drug testing<span class="es">Prueba antidopaje</span></th><th>Hourly rate</th><th>Actions</th></tr></thead>
          <tbody>
            ${peopleForArea()
              .map((person) => `<tr data-person-directory-row data-search-name="${escapeHtml(person.name.toLowerCase())}">
                <td><strong>${escapeHtml(person.name)}</strong></td>
                <td><select class="table-select" data-person-field="role" data-person-name="${escapeHtml(person.name)}" ${!canManage ? "disabled" : ""}>${setOptions(roleOptionsForArea(state.selectedArea, person.role), person.role)}</select></td>
                <td><select class="table-select" data-person-field="group" data-person-name="${escapeHtml(person.name)}" ${!canManage ? "disabled" : ""}>${setOptions(groupOptions(), person.group || groupOptions()[0] || "")}</select></td>
                <td><span class="tag">${person.drugTestingEligible === false ? "No" : "Yes / Si"}</span></td>
                <td><div class="money-input compact-money"><span>$</span><input data-person-field="hourlyRate" data-person-name="${escapeHtml(person.name)}" type="number" min="0" step="0.01" value="${person.hourlyRate || 0}" ${!canEditRates ? "disabled" : ""} /></div></td>
                <td><button class="danger-action table-action" data-remove-person="${escapeHtml(person.name)}" type="button" ${!canManage || person.role === "Foreman" ? "disabled" : ""}>Delete<span class="es">Borrar</span></button></td>
              </tr>`)
              .join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function jobName(jobId) {
  return state.jobs.find((job) => job.id === jobId)?.name || jobId;
}

function selectBundleJob(jobId) {
  const job = state.bundlePlanner.jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  state.bundlePlanner.selectedJobId = job.id;
  state.bundlePlanner.selectedSectionId = job.bundles?.[0]?.id || "";
  syncBundlePlannerFromJob(job);
  saveState();
  render();
}

function createBundleJob() {
  if (!canManageBundlePlanner()) return;
  const name = $("newBundleJobName")?.value.trim();
  if (!name) {
    showToast("Enter a job name");
    return;
  }
  const job = {
    id: `bundle-job-${Date.now()}`,
    jobName: name,
    customer: "",
    jobNumber: $("newBundleJobNumber")?.value.trim() || "",
    detailer: "",
    packageType: $("newBundlePackageType")?.value.trim() || "Fabrication package",
    source: "Manual setup",
    imports: [],
    analysis: null,
    bundles: [],
    trailerSignoffs: {}
  };
  state.bundlePlanner.jobs.unshift(job);
  state.bundlePlanner.selectedJobId = job.id;
  state.bundlePlanner.selectedSectionId = "";
  syncBundlePlannerFromJob(job);
  logActivity("Rebar fabrication tracking job created", { job: job.jobName, field: job.packageType });
  saveState();
  render();
  showToast(`${job.jobName} created`);
}

function selectBundleSection(sectionId) {
  if (!currentBundleSections().some((bundle) => bundle.id === sectionId)) return;
  state.bundlePlanner.selectedSectionId = sectionId;
  saveState();
  render();
}

function addBundleSection() {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  if (!job) return;
  const code = $("newBundleCode")?.value.trim();
  if (!code) {
    showToast("Enter a control code");
    return;
  }
  const section = {
    id: `bundle-section-${Date.now()}`,
    tag: code,
    controlCode: code,
    release: "",
    scanCode: "",
    description: $("newBundleDescription")?.value.trim() || "",
    pieces: 0,
    completedQty: 0,
    weight: Number($("newBundleWeight")?.value) || 0,
    trailer: "",
    status: "Planned",
    process: {},
    rejectedPieces: 0,
    rejectReason: "None",
    qualityNotes: "",
    notes: "Manually added",
    items: []
  };
  job.bundles.push(section);
  state.bundlePlanner.selectedSectionId = section.id;
  syncBundlePlannerFromJob(job);
  logActivity("Control-code section added", { job: job.jobName, tag: code, field: "section" });
  saveState();
  render();
  showToast(`${code} added`);
}

function deleteBundleSection(sectionId) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  const section = job?.bundles.find((bundle) => bundle.id === sectionId);
  if (!job || !section) return;
  if (!confirm(`Delete ${section.controlCode || section.tag}?`)) return;
  job.bundles = job.bundles.filter((bundle) => bundle.id !== sectionId);
  state.bundlePlanner.selectedSectionId = job.bundles[0]?.id || "";
  syncBundlePlannerFromJob(job);
  logActivity("Control-code section deleted", { job: job.jobName, tag: section.controlCode || section.tag });
  saveState();
  render();
  showToast(`${section.controlCode || section.tag} deleted`);
}

function addBundleItem() {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  const section = currentBundleSection();
  if (!job || !section) return;
  const item = {
    id: `bundle-item-${Date.now()}`,
    item: $("newBundleItemNumber")?.value.trim() || `${(section.items?.length || 0) + 1}`,
    qty: Number($("newBundleItemQty")?.value) || 0,
    size: $("newBundleItemSize")?.value.trim() || "",
    length: $("newBundleItemLength")?.value.trim() || "",
    mark: $("newBundleItemMark")?.value.trim() || "",
    shape: $("newBundleItemShape")?.value.trim() || "",
    weight: Number($("newBundleItemWeight")?.value) || 0,
    status: "Planned",
    notes: ""
  };
  section.items = section.items || [];
  section.items.push(item);
  section.pieces = section.items.reduce((sum, entry) => sum + (Number(entry.qty) || 0), 0);
  section.weight = section.items.reduce((sum, entry) => sum + (Number(entry.weight) || 0), 0) || section.weight;
  syncBundlePlannerFromJob(job);
  logActivity("Tag/item row added", { job: job.jobName, tag: section.controlCode, field: item.item });
  saveState();
  render();
  showToast(`Item ${item.item} added`);
}

function updateBundleItem(event) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  const section = currentBundleSection();
  const item = section?.items?.find((entry) => entry.id === event.target.dataset.bundleItem);
  if (!job || !section || !item) return;
  const field = event.target.dataset.itemField;
  const oldValue = item[field];
  item[field] = ["qty", "weight"].includes(field) ? Number(event.target.value) || 0 : event.target.value;
  section.pieces = section.items.reduce((sum, entry) => sum + (Number(entry.qty) || 0), 0);
  section.weight = section.items.reduce((sum, entry) => sum + (Number(entry.weight) || 0), 0) || section.weight;
  syncBundlePlannerFromJob(job);
  logActivity("Tag/item row changed", { job: job.jobName, tag: section.controlCode, field, from: oldValue, to: item[field] });
  saveState();
  render();
}

function deleteBundleItem(itemId) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  const section = currentBundleSection();
  const item = section?.items?.find((entry) => entry.id === itemId);
  if (!job || !section || !item) return;
  if (!confirm(`Delete item ${item.item || item.mark || ""}?`)) return;
  section.items = section.items.filter((entry) => entry.id !== itemId);
  section.pieces = section.items.reduce((sum, entry) => sum + (Number(entry.qty) || 0), 0);
  section.weight = section.items.reduce((sum, entry) => sum + (Number(entry.weight) || 0), 0) || section.weight;
  syncBundlePlannerFromJob(job);
  logActivity("Tag/item row deleted", { job: job.jobName, tag: section.controlCode, field: item.item || item.mark });
  saveState();
  render();
  showToast("Item deleted");
}

function bindFoundationProgressEvents() {
  if (state.activeTab !== "foundationProgress") return;
  if ($("exportFoundationCsv")) $("exportFoundationCsv").addEventListener("click", exportFoundationCsv);
  if ($("exportMortensonWeeklyCsv")) $("exportMortensonWeeklyCsv").addEventListener("click", exportMortensonWeeklyCsv);
  if ($("openFoundationProjectWizard")) {
    $("openFoundationProjectWizard").addEventListener("click", () => {
      state.foundationProjectWizardOpen = true;
      render();
    });
  }
  if ($("cancelFoundationProject")) {
    $("cancelFoundationProject").addEventListener("click", () => {
      state.foundationProjectWizardOpen = false;
      render();
    });
  }
  if ($("createFoundationProject")) $("createFoundationProject").addEventListener("click", createFoundationProjectMap);
  if ($("publishFoundationMap")) $("publishFoundationMap").addEventListener("click", publishFoundationMap);
  if ($("foundationMapJobSelect")) {
    $("foundationMapJobSelect").addEventListener("change", (event) => {
      state.selectedFoundationMapJob = event.target.value;
      state.selectedFoundationId = "";
      state.foundationPinMoveId = "";
      state.foundationMapFilter = "All";
      state.foundationMapZoom = 1.5;
      saveState();
      render();
    });
  }
  if ($("foundationDetailSelect")) {
    $("foundationDetailSelect").addEventListener("change", (event) => {
      state.selectedFoundationId = event.target.value;
      saveState();
      render();
    });
  }
  ["foundationReportFrom", "foundationReportTo"].forEach((id) => {
    if (!$(id)) return;
    $(id).addEventListener("change", (event) => {
      state[id] = event.target.value;
      saveState();
      render();
    });
  });
  if ($("createFoundationMap")) $("createFoundationMap").addEventListener("click", createFoundationMapForSelectedJob);
  if ($("toggleFoundationSetup")) {
    $("toggleFoundationSetup").addEventListener("click", () => {
      state.foundationMapSetupMode = !state.foundationMapSetupMode;
      state.foundationPinMoveId = "";
      saveState();
      render();
    });
  }
  if ($("foundationMapImage")) $("foundationMapImage").addEventListener("change", uploadFoundationMapImage);
  document.querySelectorAll("[data-foundation-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.foundationMapFilter = button.dataset.foundationFilter;
      saveState();
      render();
    });
  });
  const setZoom = (value, rerender = true) => {
    state.foundationMapZoom = Math.max(0.75, Math.min(4, Number(value) || 1));
    saveState();
    if (rerender) render();
  };
  if ($("foundationZoomIn")) $("foundationZoomIn").addEventListener("click", () => setZoom((state.foundationMapZoom || 1) + 0.25));
  if ($("foundationZoomOut")) $("foundationZoomOut").addEventListener("click", () => setZoom((state.foundationMapZoom || 1) - 0.25));
  if ($("foundationZoomReset")) $("foundationZoomReset").addEventListener("click", () => setZoom(1));
  if ($("saveFoundationCorrection")) {
    $("saveFoundationCorrection").addEventListener("click", (event) => {
      setFoundationStatus(event.currentTarget.dataset.foundationId, $("foundationCorrectionStatus")?.value || "Not Started", true);
    });
  }
  if ($("deleteFoundationHotspot")) {
    $("deleteFoundationHotspot").addEventListener("click", (event) => deleteFoundationHotspot(event.currentTarget.dataset.foundationId));
  }
  if ($("moveFoundationHotspot")) {
    $("moveFoundationHotspot").addEventListener("click", (event) => {
      const foundationId = event.currentTarget.dataset.foundationId;
      state.foundationPinMoveId = state.foundationPinMoveId === foundationId ? "" : foundationId;
      saveState();
      render();
    });
  }

  const map = foundationMapForJob();
  const stage = $("foundationMapStage");
  const viewport = $("foundationMapViewport");
  if (!map || !stage || !viewport) return;

  let touchGesture = null;
  const touchDistance = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  viewport.addEventListener("touchstart", (event) => {
    if (state.foundationMapSetupMode && event.target.closest?.("[data-foundation-hotspot]")) {
      touchGesture = null;
      return;
    }
    if (event.touches.length === 2) {
      touchGesture = { mode: "zoom", distance: touchDistance(event.touches), zoom: state.foundationMapZoom || 1 };
    } else if (event.touches.length === 1) {
      touchGesture = { mode: "pan", x: event.touches[0].clientX, y: event.touches[0].clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    }
  }, { passive: true });
  viewport.addEventListener("touchmove", (event) => {
    if (!touchGesture) return;
    if (touchGesture.mode === "zoom" && event.touches.length === 2) {
      event.preventDefault();
      const zoom = Math.max(0.75, Math.min(4, touchGesture.zoom * (touchDistance(event.touches) / touchGesture.distance)));
      state.foundationMapZoom = zoom;
      stage.style.width = `${zoom * 100}%`;
    } else if (touchGesture.mode === "pan" && event.touches.length === 1) {
      event.preventDefault();
      viewport.scrollLeft = touchGesture.left - (event.touches[0].clientX - touchGesture.x);
      viewport.scrollTop = touchGesture.top - (event.touches[0].clientY - touchGesture.y);
    }
  }, { passive: false });
  viewport.addEventListener("touchend", () => {
    if (touchGesture?.mode === "zoom") saveState();
    touchGesture = null;
  }, { passive: true });
  viewport.addEventListener("wheel", (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    setZoom((state.foundationMapZoom || 1) + (event.deltaY < 0 ? 0.25 : -0.25));
  }, { passive: false });

  stage.addEventListener("click", (event) => {
    if (!state.foundationMapSetupMode || event.target.closest("[data-foundation-hotspot]")) return;
    const rect = stage.getBoundingClientRect();
    const position = window.FoundationProgress.positionFromClient(rect, event.clientX, event.clientY);
    if (state.foundationPinMoveId) {
      moveFoundationHotspotAt(map, state.foundationPinMoveId, position.x, position.y);
      return;
    }
    addFoundationHotspotAt(map, position.x, position.y);
  });

  document.querySelectorAll("[data-foundation-hotspot]").forEach((button) => {
    let start = null;
    let latestPointer = null;
    let moved = false;
    let longPressed = false;
    let longPressTimer = null;
    const moveButtonToPointer = (clientX, clientY) => {
      const position = window.FoundationProgress.positionFromClient(stage.getBoundingClientRect(), clientX, clientY);
      button.style.left = `${position.x * 100}%`;
      button.style.top = `${position.y * 100}%`;
      return position;
    };
    const commitSetupMove = (event) => {
      clearTimeout(longPressTimer);
      if (!start || longPressed || !state.foundationMapSetupMode) return false;
      const foundation = map.hotspots.find((entry) => entry.id === button.dataset.foundationHotspot);
      if (!foundation) return false;
      if (moved) {
        const pointer = latestPointer || { x: event.clientX, y: event.clientY };
        const position = moveButtonToPointer(pointer.x, pointer.y);
        start = null;
        latestPointer = null;
        moveFoundationHotspotAt(map, foundation.id, position.x, position.y);
        return true;
      }
      const view = captureFoundationView();
      state.selectedFoundationId = foundation.id;
      saveState();
      render();
      restoreFoundationView(view);
      start = null;
      latestPointer = null;
      return true;
    };
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      state.selectedFoundationId = button.dataset.foundationHotspot;
      saveState();
      render();
    });
    button.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
      if (state.foundationMapSetupMode) event.preventDefault();
      start = { x: event.clientX, y: event.clientY, at: Date.now() };
      latestPointer = { x: event.clientX, y: event.clientY };
      moved = false;
      longPressed = false;
      button.setPointerCapture?.(event.pointerId);
      if (!state.foundationMapSetupMode) {
        longPressTimer = setTimeout(() => {
          if (moved) return;
          longPressed = true;
          state.selectedFoundationId = button.dataset.foundationHotspot;
          saveState();
          render();
        }, 650);
      }
    });
    button.addEventListener("pointermove", (event) => {
      if (!start) return;
      latestPointer = { x: event.clientX, y: event.clientY };
      const movement = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (movement > 8) {
        moved = true;
        clearTimeout(longPressTimer);
      }
      if (!state.foundationMapSetupMode || !moved) return;
      event.preventDefault();
      moveButtonToPointer(event.clientX, event.clientY);
    });
    button.addEventListener("pointerup", (event) => {
      event.stopPropagation();
      if (commitSetupMove(event)) return;
      clearTimeout(longPressTimer);
      if (!start || longPressed) return;
      const movement = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      const foundation = map.hotspots.find((entry) => entry.id === button.dataset.foundationHotspot);
      if (!foundation) return;
      const now = Date.now();
      const lastAccepted = foundationTapTimes.get(foundation.id) || 0;
      if (moved || !window.FoundationProgress.shouldAcceptTap(lastAccepted, now, movement)) return;
      foundationTapTimes.set(foundation.id, now);
      advanceFoundation(foundation.id);
    });
    button.addEventListener("pointercancel", (event) => {
      if (!commitSetupMove(event)) {
        clearTimeout(longPressTimer);
        start = null;
        latestPointer = null;
      }
    });
    button.addEventListener("click", (event) => event.preventDefault());
  });
}

function bindTabEvents() {
  if (state.activeTab === "muster" && typeof Muster !== "undefined") Muster.bind();
  if (state.activeTab === "setup") bindCompanyRoster();
  if (typeof FieldKit !== "undefined" && $("fieldKit")) FieldKit.bind();
  if ((state.activeTab === "installationField" || fieldDocumentKind()) && InstallationField.allowed(state)) InstallationField.bind(fieldDocumentKind());
  if (state.activeTab === "toolboxTalks" && typeof bindToolboxTalks === "function") bindToolboxTalks();
  bindFoundationProgressEvents();
  bindSafetyCaseEvents();
  document.querySelectorAll("[data-print]").forEach((button) => button.addEventListener("click", () => window.print()));
  document.querySelectorAll("[data-date-shift]").forEach((button) => {
    button.addEventListener("click", () => {
      const daysDelta = Number(button.dataset.days) || 0;
      if (button.dataset.dateShift === "selectedWeek") shiftSelectedWeek(daysDelta);
      if (button.dataset.dateShift === "deliverables") shiftDeliverableDateRange(daysDelta);
      if (button.dataset.dateShift === "employeeReports") shiftEmployeeReportDateRange(daysDelta);
    });
  });
  initializeBundlePanelControls();
  document.querySelectorAll("[data-toggle-bundle-panel]").forEach((button) => {
    button.addEventListener("click", () => toggleBundlePanel(button.dataset.toggleBundlePanel));
  });

  const sheet = state.activeTab === "timesheet" ? currentSheet() : null;
  const editable = Boolean(sheet && canEditSheet(sheet));

  ["bundleJobName", "bundleCustomer", "bundleJobNumber", "bundleDetailer", "bundlePackageType", "bundleSource", "bundleMaxBundleWeight", "bundleMaxBundleLength", "bundleTagRule", "bundleScanCodeSearch", "bundleMaxWeight"].forEach((id) => {
    if ($(id)) $(id).addEventListener("change", updateBundlePlannerSettings);
  });
  if ($("bundleScanCodeSearch")) $("bundleScanCodeSearch").addEventListener("input", updateBundleScanLookup);
  if ($("packageUploadInput")) $("packageUploadInput").addEventListener("change", recordPackageUpload);
  if ($("createBundleJob")) $("createBundleJob").addEventListener("click", createBundleJob);
  if ($("addBundleSection")) $("addBundleSection").addEventListener("click", addBundleSection);
  if ($("addBundleItem")) $("addBundleItem").addEventListener("click", addBundleItem);
  if ($("analyzePackage")) $("analyzePackage").addEventListener("click", analyzeDetailerPackage);
  if ($("importAnalyzedRows")) $("importAnalyzedRows").addEventListener("click", importAnalyzedPackageRows);
  if ($("addTrailer")) $("addTrailer").addEventListener("click", addTrailerToPlanner);
  if ($("addTrailerFromCode")) $("addTrailerFromCode").addEventListener("click", addTrailerToPlanner);
  if ($("autoAssignTrailers")) $("autoAssignTrailers").addEventListener("click", autoAssignTrailers);
  document.querySelectorAll("[data-delete-package-import]").forEach((button) => {
    button.addEventListener("click", () => deletePackageImport(button.dataset.deletePackageImport));
  });
  document.querySelectorAll("[data-bundle-job]").forEach((button) => {
    button.addEventListener("click", () => selectBundleJob(button.dataset.bundleJob));
  });
  document.querySelectorAll("[data-open-bundle-section]").forEach((button) => {
    button.addEventListener("click", () => selectBundleSection(button.dataset.openBundleSection));
  });
  document.querySelectorAll("[data-delete-bundle-section]").forEach((button) => {
    button.addEventListener("click", () => deleteBundleSection(button.dataset.deleteBundleSection));
  });
  document.querySelectorAll("[data-delete-bundle-item]").forEach((button) => {
    button.addEventListener("click", () => deleteBundleItem(button.dataset.deleteBundleItem));
  });
  document.querySelectorAll("[data-signoff-trailer]").forEach((button) => {
    button.addEventListener("click", () => signOffTrailer(button.dataset.signoffTrailer));
  });
  document.querySelectorAll("[data-clear-trailer-signoff]").forEach((button) => {
    button.addEventListener("click", () => clearTrailerSignoff(button.dataset.clearTrailerSignoff));
  });
  document.querySelectorAll("[data-bundle]").forEach((input) => {
    input.addEventListener("change", updateBundleRow);
  });
  document.querySelectorAll("[data-bundle-item]").forEach((input) => {
    input.addEventListener("change", updateBundleItem);
  });

  if ($("sheetWeekStart")) $("sheetWeekStart").addEventListener("change", (event) => setSelectedWeekStart(event.target.value));
  if ($("sheetForeman")) {
    $("sheetForeman").addEventListener("change", (event) => {
      if (!editable) return;
      state.currentForeman = event.target.value;
      saveState();
      render();
    });
  }
  if ($("deliverableForeman")) {
    $("deliverableForeman").addEventListener("change", (event) => {
      state.deliverableForeman = event.target.value;
      saveState();
      render();
    });
  }
  if ($("deliverablePackage")) {
    $("deliverablePackage").addEventListener("change", (event) => {
      state.deliverablePackage = event.target.value;
      saveState();
      render();
    });
  }
  if ($("deliverableFromDate")) {
    $("deliverableFromDate").addEventListener("change", (event) => {
      state.deliverableFromDate = event.target.value;
      saveState();
      render();
    });
  }
  if ($("deliverableToDate")) {
    $("deliverableToDate").addEventListener("change", (event) => {
      state.deliverableToDate = event.target.value;
      saveState();
      render();
    });
  }
  if ($("productionJobFilter")) {
    $("productionJobFilter").addEventListener("change", (event) => {
      state.selectedProductionJob = event.target.value;
      saveState();
      render();
    });
  }
  if ($("productionForemanSelect")) {
    $("productionForemanSelect").addEventListener("change", (event) => {
      state.selectedProductionForeman = event.target.value;
      saveState();
      render();
    });
  }
  if ($("newProdForeman") && isApproverMode()) {
    $("newProdForeman").addEventListener("change", (event) => {
      state.selectedProductionForeman = event.target.value;
      saveState();
      render();
    });
  }
  if ($("sheetGroup")) {
    $("sheetGroup").addEventListener("change", (event) => {
      if (!editable) return;
      if (area().mode === "crew") return;
      if (!groupOptions().includes(event.target.value)) return;
      state.selectedTimesheetShift = event.target.value;
      saveState();
      render();
    });
  }
  if ($("sheetStatus")) $("sheetStatus").addEventListener("change", (event) => updateSheet({ status: event.target.value }));

  document.querySelectorAll("[data-row]").forEach((input) => {
    input.addEventListener("focusin", (event) => {
      const row = sheet.rows[Number(event.target.dataset.row)];
      const field = event.target.dataset.field;
      event.target.dataset.startValue = field?.startsWith("lightDuty.") ? String(row.lightDuty?.[field.split(".")[1]] || false) : String(row?.[field] ?? "");
    });
    const handler = (event) => {
      if (!editable) return;
      const row = sheet.rows[Number(event.target.dataset.row)];
      const field = event.target.dataset.field;
      if (["perDiem", "reimbursement", "reimbursementNote", "hourlyRate"].includes(field) && !canEnterMoney(sheet.area)) return;
      const textFields = ["notes", "employee", "roleOverride", "reimbursementNote"];
      const oldValue = event.target.dataset.startValue ?? (field.startsWith("lightDuty.") ? row.lightDuty?.[field.split(".")[1]] || false : row[field]);
      const beforeRow = structuredClone(row);
      if (field.startsWith("lightDuty.")) {
        const day = field.split(".")[1];
        row.lightDuty = row.lightDuty || {};
        row.lightDuty[day] = event.target.checked;
      } else {
        row[field] = textFields.includes(field) ? event.target.value : Number(event.target.value);
      }
      if (field.startsWith("lightDuty.") || days.includes(field) || ["pto", "sick", "perDiem", "reimbursement", "reimbursementNote", "notes", "employee", "roleOverride"].includes(field)) {
        row.manualTimesheetEntry = true;
        row.clearedTimesheetEntry = false;
      }
      if (field === "employee") {
        row.employee = event.target.value;
        row.roleOverride = "";
        row.borrowed = !peopleForArea().some((person) => person.name === row.employee && person.group === sheet.group);
      }
      const overlapDays = days.includes(field) ? [field] : field === "employee" ? days : [];
      const rowIssues = overlapDays.length ? rowOverlapIssues(sheet, row, overlapDays) : [];
      if (!roleIsElevated() && rowIssues.length) {
        Object.assign(row, beforeRow);
        showToast(`${row.employee} would exceed ${dailyOverlapAuthorizationLimit} hours in one day. Payroll/Admin must authorize.`);
        render();
        return;
      }
      sheet.status = "Draft";
      setLastEdited(sheet, "Timesheet edited");
      const newValue = field.startsWith("lightDuty.") ? event.target.checked : row[field];
      if (event.type === "change" && String(oldValue) !== String(newValue)) {
        logActivity("Timesheet row changed", {
          foreman: sheet.foreman,
          employee: row.employee,
          field,
          from: oldValue,
          to: newValue,
          job: jobName(sheet.jobId)
        });
      }
      saveState();
      if (field === "employee") render();
    };
    input.addEventListener("input", handler);
    input.addEventListener("change", handler);
  });

  if ($("addWorker")) $("addWorker").addEventListener("click", addWorkerToWeek);
  if ($("submitSheet")) $("submitSheet").addEventListener("click", submitSheet);
  document.querySelectorAll("[data-submit-production]").forEach((button) => button.addEventListener("click", submitProduction));
  if ($("duplicateWeek")) $("duplicateWeek").addEventListener("click", duplicateWeek);
  if ($("savePerson")) $("savePerson").addEventListener("click", savePerson);
  $("bulkPeopleForm")?.addEventListener("submit", addPeopleInBulk);
  bindInstallationPeopleEvents();
  if ($("addCrewPerson")) $("addCrewPerson").addEventListener("click", addCrewPerson);
  if ($("saveJob")) $("saveJob").addEventListener("click", saveJob);
  if ($("addSolarClient")) $("addSolarClient").addEventListener("click", () => addSolarListValue("solarClients", "solarClientName", "Client added"));
  if ($("addSolarJobName")) $("addSolarJobName").addEventListener("click", () => addSolarListValue("solarJobNames", "solarSavedJobName", "Job name added"));
  if ($("jobArea")) {
    $("jobArea").addEventListener("change", (event) => {
      state.selectedArea = event.target.value;
      state.activeTab = "jobs";
      state.jobDraftType = "";
      state.selectedDocumentJob = "";
      ensureAreaForeman();
      saveState();
      render();
    });
  }
  if ($("jobTypeInput")) {
    $("jobTypeInput").addEventListener("change", (event) => {
      state.jobDraftType = event.target.value;
      saveState();
      render();
    });
  }
  if ($("documentJobSelect")) {
    $("documentJobSelect").addEventListener("change", (event) => {
      state.selectedDocumentJob = event.target.value;
      saveState();
      render();
    });
  }
  if ($("documentTypeSelect")) {
    $("documentTypeSelect").addEventListener("change", updateOtherDocumentTypeVisibility);
    updateOtherDocumentTypeVisibility();
  }
  if ($("jobDocumentFile")) $("jobDocumentFile").addEventListener("change", uploadJobDocuments);
  if ($("qcAreaSelect")) {
    $("qcAreaSelect").addEventListener("change", (event) => {
      state.selectedQualityArea = event.target.value;
      state.selectedQualityJob = "";
      saveState();
      render();
    });
  }
  if ($("addQcBend")) $("addQcBend").addEventListener("click", addQualityBendRow);
  if ($("saveQualityCheck")) $("saveQualityCheck").addEventListener("click", saveQualityCheck);
  bindTrainingEvents();
  bindWorkerSafetyInbox();
  bindSafetyPlanning();
  if ($("safetyTypeSelect")) {
    $("safetyTypeSelect").addEventListener("change", (event) => {
      state.selectedSafetyFormType = event.target.value;
      saveState();
      render();
      safetyAuditSyncVisible();
    });
  }
  bindAccidentReportEdit();
  bindAnnualEvaluations();
  bindGeneralSafetyAudit();
  bindAccidentBodySelector();
  if ($("useSafetyGps")) $("useSafetyGps").addEventListener("click", useSafetyGpsLocation);
  if ($("addSafetyForm")) $("addSafetyForm").addEventListener("click", addSafetyFormRecord);
  document.querySelectorAll("[data-safety-file]").forEach((button) => {
    button.addEventListener("click", () => openRecordFile("safetyForms", button.dataset.safetyFile, button.dataset.fileId));
  });
  document.querySelectorAll("[data-delete-safety-file]").forEach((button) => {
    button.addEventListener("click", () => deleteRecordFile("safetyForms", button.dataset.deleteSafetyFile, button.dataset.fileId));
  });
  document.querySelectorAll("[data-print-safety]").forEach((button) => {
    button.addEventListener("click", () => printSafetyRecord(button.dataset.printSafety));
  });
  document.querySelectorAll("[data-safety-inspection-csv]").forEach((button) => {
    button.addEventListener("click", () => exportSafetyInspectionCsv(button.dataset.safetyInspectionCsv));
  });
  document.querySelectorAll("[data-print-accident-summary]").forEach((button) => {
    button.addEventListener("click", () => printSafetyRecord(button.dataset.printAccidentSummary, { summaryOnly: true }));
  });
  document.querySelectorAll("[data-accident-email]").forEach((button) => {
    button.addEventListener("click", () => openAccidentEmailDraft(button.dataset.accidentEmail));
  });
  if ($("saveEmployeeIncident")) $("saveEmployeeIncident").addEventListener("click", saveEmployeeIncident);
  document.querySelectorAll("[data-incident-status]").forEach((select) => {
    select.addEventListener("change", () => updateEmployeeIncidentStatus(select.dataset.incidentStatus, select.value));
  });
  document.querySelectorAll("[data-print-incident]").forEach((button) => {
    button.addEventListener("click", () => printEmployeeIncident(button.dataset.printIncident));
  });
  document.querySelectorAll("[data-incident-file]").forEach((button) => {
    button.addEventListener("click", () => openRecordFile("employeeIncidents", button.dataset.incidentFile, button.dataset.fileId));
  });
  document.querySelectorAll("[data-delete-incident-file]").forEach((button) => {
    button.addEventListener("click", () => deleteRecordFile("employeeIncidents", button.dataset.deleteIncidentFile, button.dataset.fileId));
  });
  if ($("auditJobSelect")) {
    $("auditJobSelect").addEventListener("change", (event) => {
      state.selectedAuditJob = event.target.value;
      saveState();
      render();
    });
  }
  if ($("fieldAuditTypeSelect")) {
    $("fieldAuditTypeSelect").addEventListener("change", (event) => {
      state.selectedFieldAuditType = event.target.value;
      saveState();
      render();
    });
  }
  bindShopInspectionEvents();
  bindSignaturePad("auditSignaturePad", "clearAuditSignature");
  bindReliableAuditForm();
  if ($("saveFieldAudit")) $("saveFieldAudit").addEventListener("click", saveFieldAuditRecord);
  document.querySelectorAll("[data-print-audit]").forEach((button) => {
    button.addEventListener("click", () => printFieldAudit(button.dataset.printAudit));
  });
  document.querySelectorAll("[data-field-audit-csv]").forEach((button) => {
    button.addEventListener("click", () => exportFieldAuditCsv(button.dataset.fieldAuditCsv));
  });
  document.querySelectorAll("[data-audit-file]").forEach((button) => {
    button.addEventListener("click", () => openRecordFile("fieldAudits", button.dataset.auditFile, button.dataset.fileId));
  });
  document.querySelectorAll("[data-delete-audit-file]").forEach((button) => {
    button.addEventListener("click", () => deleteRecordFile("fieldAudits", button.dataset.deleteAuditFile, button.dataset.fileId));
  });
  if ($("addProduction")) $("addProduction").addEventListener("click", addProduction);
  if ($("submitReimbursement")) $("submitReimbursement").addEventListener("click", submitReimbursementRequest);
  if ($("exportPayrollCsv")) $("exportPayrollCsv").addEventListener("click", exportPayrollCsv);
  if ($("exportEmployeeCsv")) $("exportEmployeeCsv").addEventListener("click", exportEmployeeCsv);
  if ($("employeeReportSelect")) {
    $("employeeReportSelect").addEventListener("change", (event) => {
      state.selectedEmployeeReport = event.target.value;
      saveState();
      render();
    });
  }
  if ($("employeeReportArea")) {
    $("employeeReportArea").addEventListener("change", (event) => {
      state.selectedEmployeeReportArea = event.target.value;
      saveState();
      render();
    });
  }
  if ($("employeeReportFromDate")) {
    $("employeeReportFromDate").addEventListener("change", (event) => {
      state.selectedEmployeeReportFromDate = event.target.value;
      if (state.selectedEmployeeReportToDate < state.selectedEmployeeReportFromDate) {
        state.selectedEmployeeReportToDate = state.selectedEmployeeReportFromDate;
      }
      saveState();
      render();
    });
  }
  if ($("employeeReportToDate")) {
    $("employeeReportToDate").addEventListener("change", (event) => {
      state.selectedEmployeeReportToDate = event.target.value;
      if (state.selectedEmployeeReportFromDate > state.selectedEmployeeReportToDate) {
        state.selectedEmployeeReportFromDate = state.selectedEmployeeReportToDate;
      }
      saveState();
      render();
    });
  }
  if ($("newProdDescription")) {
    $("newProdDescription").addEventListener("input", (event) => {
      const parsedQuantity = quantityFromDescription(event.target.value);
      if (parsedQuantity && $("newProdQuantity") && !$("newProdQuantity").value) {
        $("newProdQuantity").value = parsedQuantity;
      }
    });
  }
  if ($("jobProdDescription")) {
    $("jobProdDescription").addEventListener("input", (event) => {
      const parsedQuantity = quantityFromDescription(event.target.value);
      if (parsedQuantity && $("jobProdQuantity") && !$("jobProdQuantity").value) {
        $("jobProdQuantity").value = parsedQuantity;
      }
    });
  }
  if ($("setupForemanSelect")) {
    $("setupForemanSelect").addEventListener("change", (event) => {
      state.setupForeman = event.target.value;
      saveState();
      render();
    });
  }
  if ($("renameForemanButton")) $("renameForemanButton").addEventListener("click", renameSelectedForeman);
  if ($("addForemanButton")) $("addForemanButton").addEventListener("click", addForemanCrew);
  if ($("deleteForemanButton")) $("deleteForemanButton").addEventListener("click", deleteSelectedForemanCrew);

  document.querySelectorAll("[data-add-person]").forEach((button) => {
    button.addEventListener("click", () => {
      const person = personByName(button.dataset.addPerson);
      if (person) addPersonRow(person, true);
    });
  });

  document.querySelectorAll("[data-clear-row]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!editable) return;
      const index = Number(button.dataset.clearRow);
      const row = sheet.rows[index];
      const name = row?.employee || "worker";
      if (!row) return;
      if (!confirm(`Clear ${name}'s hours and weekly entries?`)) return;
      clearTimesheetRowEntries(row);
      sheet.status = "Draft";
      setLastEdited(sheet, "Worker week entries cleared");
      logActivity("Worker week entries cleared", { foreman: sheet.foreman, employee: name, job: jobName(sheet.jobId) });
      saveState();
      render();
      showToast(`${name}'s hours cleared`);
    });
  });

  document.querySelectorAll("[data-delete-row]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!editable) return;
      const index = Number(button.dataset.deleteRow);
      const name = sheet.rows[index]?.employee || "row";
      if (!confirm(`Remove ${name} from this week?`)) return;
      sheet.rows.splice(index, 1);
      sheet.status = "Draft";
      setLastEdited(sheet, "Worker removed from week");
      logActivity("Worker removed from week", { foreman: sheet.foreman, employee: name, job: jobName(sheet.jobId) });
      saveState();
      render();
      showToast(`${name} removed from this week`);
    });
  });

  document.querySelectorAll("[data-remove-crew-person]").forEach((button) => {
    button.addEventListener("click", () => removeCrewPerson(button.dataset.removeCrewPerson));
  });

  $("editEmployeeProfile")?.addEventListener("click", editEmployeeProfile);
  document.querySelectorAll("[data-person-field]").forEach((input) => {
    input.addEventListener("change", updatePersonField);
  });

  document.querySelectorAll("[data-profile-cert]").forEach((input) => {
    input.addEventListener("change", () => updateEmployeeProfileList("certs", input.dataset.profileCert, input.checked));
  });

  document.querySelectorAll("[data-profile-machine]").forEach((input) => {
    input.addEventListener("change", () => updateEmployeeProfileList("machines", input.dataset.profileMachine, input.checked));
  });

  document.querySelectorAll("[data-remove-person]").forEach((button) => {
    button.addEventListener("click", () => removePerson(button.dataset.removePerson));
  });

  document.querySelectorAll("[data-remove-production]").forEach((button) => {
    button.addEventListener("click", () => removeProductionItem(button.dataset.removeProduction));
  });

  document.querySelectorAll("[data-job-status]").forEach((select) => {
    select.addEventListener("change", () => updateJobStatus(select.dataset.jobStatus, select.value));
  });

  document.querySelectorAll("[data-delete-job]").forEach((button) => {
    button.addEventListener("click", () => deleteJob(button.dataset.deleteJob));
  });

  document.querySelectorAll("[data-open-foundation-map]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedFoundationMapJob = button.dataset.openFoundationMap;
      state.selectedFoundationId = "";
      state.activeTab = "foundationProgress";
      saveState();
      render();
      syncHistory();
    });
  });

  document.querySelectorAll("[data-job-foreman]").forEach((select) => {
    select.addEventListener("change", () => reassignJobForeman(select.dataset.jobForeman, select.value));
  });

  document.querySelectorAll("[data-set-foundations]").forEach((button) => {
    button.addEventListener("click", () => setJobFoundations(button.dataset.setFoundations));
  });

  document.querySelectorAll("[data-edit-job-name]").forEach((el) => {
    el.addEventListener("change", () => updateJobField(el.dataset.editJobName, "name", el.value));
  });
  document.querySelectorAll("[data-edit-job-number]").forEach((el) => {
    el.addEventListener("change", () => updateJobField(el.dataset.editJobNumber, "number", el.value));
  });
  document.querySelectorAll("[data-edit-job-customer]").forEach((el) => {
    el.addEventListener("change", () => updateJobField(el.dataset.editJobCustomer, "customer", el.value));
  });
  document.querySelectorAll("[data-edit-job-type]").forEach((el) => {
    el.addEventListener("change", () => updateJobField(el.dataset.editJobType, "jobType", el.value));
  });

  document.querySelectorAll("[data-edit-codes]").forEach((button) => {
    button.addEventListener("click", () => {
      state.editingJobCodes = state.editingJobCodes === button.dataset.editCodes ? "" : button.dataset.editCodes;
      render();
    });
  });
  document.querySelectorAll("[data-close-codes]").forEach((button) => {
    button.addEventListener("click", () => { state.editingJobCodes = ""; render(); });
  });
  document.querySelectorAll("[data-add-code]").forEach((button) => {
    button.addEventListener("click", () => addJobControlCode(button.dataset.addCode));
  });
  document.querySelectorAll("[data-jobcode-desc]").forEach((el) => {
    el.addEventListener("change", () => updateJobCodeField(el.dataset.jobcodeDesc, "description", el.value));
  });
  document.querySelectorAll("[data-jobcode-qty]").forEach((el) => {
    el.addEventListener("change", () => updateJobCodeField(el.dataset.jobcodeQty, "quantity", el.value));
  });
  document.querySelectorAll("[data-jobcode-weight]").forEach((el) => {
    el.addEventListener("change", () => updateJobCodeField(el.dataset.jobcodeWeight, "planned", el.value));
  });

  document.querySelectorAll("[data-document-action]").forEach((button) => {
    button.addEventListener("click", () => handleDocumentAction(button.dataset.documentAction, button.dataset.jobId, button.dataset.docId));
  });

  document.querySelectorAll("[data-reimbursement-status]").forEach((select) => {
    select.addEventListener("change", () => updateReimbursementStatus(select.dataset.reimbursementStatus, select.value));
  });

  document.querySelectorAll("[data-reimbursement-note]").forEach((input) => {
    input.addEventListener("change", () => updateReimbursementNote(input.dataset.reimbursementNote, input.value));
  });

  document.querySelectorAll("[data-delete-reimbursement]").forEach((button) => {
    button.addEventListener("click", () => deleteReimbursementRequest(button.dataset.deleteReimbursement));
  });

  document.querySelectorAll("[data-prod]").forEach((input) => {
    input.addEventListener("focusin", (event) => {
      const item = state.production.find((entry) => entry.id === event.target.dataset.prod);
      event.target.dataset.startValue = String(item?.[event.target.dataset.field] ?? "");
    });
    input.addEventListener("input", updateProductionItem);
    input.addEventListener("change", updateProductionItem);
  });
}

function updateBundlePlannerSettings(event) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  const field = event.target.id;
  const textFields = {
    bundleJobName: "jobName",
    bundleCustomer: "customer",
    bundleJobNumber: "jobNumber",
    bundleDetailer: "detailer",
    bundlePackageType: "packageType",
    bundleSource: "source",
    bundleMaxBundleLength: "maxBundleLength",
    bundleTagRule: "tagRule",
    bundleScanCodeSearch: "scanCodeSearch"
  };
  if (textFields[field]) {
    if (job && ["bundleJobName", "bundleCustomer", "bundleJobNumber", "bundleDetailer", "bundlePackageType", "bundleSource"].includes(field)) {
      job[textFields[field]] = event.target.value;
      syncBundlePlannerFromJob(job);
    } else {
      state.bundlePlanner[textFields[field]] = event.target.value;
    }
  }
  if (field === "bundleMaxBundleWeight") state.bundlePlanner.maxBundleWeight = Number(event.target.value) || 0;
  if (field === "bundleMaxWeight") state.bundlePlanner.maxTrailerWeight = Number(event.target.value) || 48000;
  logActivity("Package planner settings changed", { field, to: event.target.value });
  saveState();
  render();
}

function updateBundleScanLookup(event) {
  state.bundlePlanner.scanCodeSearch = event.target.value;
  const match = currentBundleSections().find((bundle) => bundleMatchesScan(bundle, state.bundlePlanner.scanCodeSearch));
  if ($("bundleScanMatchResult")) $("bundleScanMatchResult").value = match ? `${match.tag || match.controlCode} - ${bundleCurrentStatus(match)}` : "No match yet";
  if ($("bundleScanRejectResult")) $("bundleScanRejectResult").value = match ? `${number(match.rejectedPieces || 0)} rejected pieces` : "Scan a bundle first";
  saveState();
}

function recordPackageUpload(event) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  if (!job) return;
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  const current = job.imports || [];
  const existing = new Set(current.map((file) => `${file.name}:${file.size}`));
  const addedAt = timestamp();
  const incoming = files
    .filter((file) => !existing.has(`${file.name}:${file.size}`))
    .map((file) => ({
      id: `package-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      size: file.size,
      status: "Recorded for parser",
      addedAt
    }));
  if (!incoming.length) {
    showToast("Package already recorded");
    event.target.value = "";
    return;
  }
  job.imports = [...incoming, ...current].slice(0, 20);
  syncBundlePlannerFromJob(job);
  logActivity("Detailer package recorded", { job: job.jobName, field: `${incoming.length} file(s)` });
  saveState();
  render();
  showToast(`${incoming.length} file(s) recorded`);
}

function deletePackageImport(fileId) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  const file = job?.imports?.find((entry) => entry.id === fileId);
  if (!job || !file) return;
  if (!confirm(`Delete ${file.name} from this upload list?`)) return;
  job.imports = (job.imports || []).filter((entry) => entry.id !== fileId);
  logActivity("Detailer package removed", { job: job.jobName, field: file.name });
  syncBundlePlannerFromJob(job);
  saveState();
  render();
  showToast("Upload removed");
}

function uploadedPackageNames() {
  return (currentBundleJob()?.imports || []).map((file) => (file.name || "").toLowerCase());
}

function hasUploadedFileName(fragment) {
  const normalized = fragment.toLowerCase();
  return uploadedPackageNames().some((name) => name.includes(normalized));
}

function packageLooksLikeTlinePiers(job) {
  const packageText = [job?.jobName, job?.jobNumber, job?.customer, job?.packageType, job?.source, ...uploadedPackageNames()].join(" ").toLowerCase();
  return ["t-line", "tline", "substation", "pier", "piers", "rhome", "rhone", "overland", "lcra", "control code list summary", "img_1657"].some((fragment) => packageText.includes(fragment));
}

function hasKnownTlinePierTrialFile() {
  return uploadedPackageNames().some((name) => ["img_1657.pdf", "img_1657"].some((fragment) => name.includes(fragment)));
}

function analyzeDetailerPackage() {
  if (!canManageBundlePlanner()) {
    showToast("Admin or Quality can analyze packages");
    return;
  }
  const planner = state.bundlePlanner;
  const job = currentBundleJob();
  if (!job?.imports?.length) {
    showToast("Upload the Bar List and CC List first");
    return;
  }

  const hasPhilipPackage = uploadedPackageNames().some((name) => name.includes("philip wind project"));
  const hasCcList = hasUploadedFileName("cc list");
  const hasBarList = hasUploadedFileName("bar list");
  const hasTlinePierPackage = hasKnownTlinePierTrialFile() || (packageLooksLikeTlinePiers(job) && (hasCcList || hasUploadedFileName("control code")));

  if (!hasPhilipPackage && !hasTlinePierPackage) {
    job.analysis = {
      status: "Needs parser template",
      source: "No supported package pattern found",
      analyzedAt: timestamp(),
      rows: [],
      message: "CrewForge recorded the files, but this trial parser only knows the Philip Wind and T-line pier Control Code List Summary formats right now."
    };
    syncBundlePlannerFromJob(job);
    logActivity("Detailer package analysis blocked", { job: job.jobName, field: "unsupported package" });
    saveState();
    render();
    showToast("This package needs a parser template");
    return;
  }

  if (hasTlinePierPackage && (!hasPhilipPackage || hasKnownTlinePierTrialFile() || /t-?line|substation|pier|rhome|rhone|overland|lcra/i.test([job.jobName, job.packageType, job.source, uploadedPackageNames().join(" ")].join(" ")))) {
    const rows = structuredClone(rhoneTlinePierTrialRows);
    const totalWeight = rows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0);
    job.analysis = {
      status: "Ready for review",
      source: "T-line pier Control Code List Summary",
      analyzedAt: timestamp(),
      rows,
      message: `CrewForge found ${rows.length} T-line pier control-code rows from the summary sheet, including status, release, customer, job, description, and ${number(totalWeight)} lbs total.`
    };
    job.jobName = job.jobName || "RTX - Rhome T-line Piers";
    job.customer = job.customer || "Saber Power";
    job.jobNumber = job.jobNumber || "VS26-OVE";
    job.detailer = job.detailer || "RTX";
    job.packageType = "T-line Substation Piers";
    job.source = "Parsed Control Code List Summary trial";
    planner.maxTrailerWeight = Number(planner.maxTrailerWeight) || 48000;
    syncBundlePlannerFromJob(job);
    logActivity("Detailer package analyzed", { job: job.jobName, field: `${rows.length} T-line pier rows` });
    saveState();
    render();
    showToast(`${rows.length} T-line pier rows ready to review`);
    return;
  }

  const rows = structuredClone(philipWindTrialRows);
  job.analysis = {
    status: hasBarList ? "Ready for review" : "Partial review",
    source: hasBarList ? "Philip Wind CC List + Bar List" : "Philip Wind CC List",
    analyzedAt: timestamp(),
    rows,
    message: hasBarList
      ? "CrewForge found the six Philip Wind control-code sections from the CC List and matched them to the Bar List summaries."
      : "CrewForge found the CC List rows. Add the Bar List PDF for a stronger extraction check."
  };
  job.jobName = "Philip Wind Project - Rebar Fabrication Trial";
  job.customer = job.customer || "Unknown Customer";
  job.jobNumber = "VS26-PHILP";
  job.detailer = job.detailer || "adm";
  job.packageType = "Wind Farm Rebar Fabrication";
  job.source = "Parsed trial package";
  planner.maxTrailerWeight = Number(planner.maxTrailerWeight) || 48000;
  syncBundlePlannerFromJob(job);
  logActivity("Detailer package analyzed", { job: job.jobName, field: `${rows.length} rows` });
  saveState();
  render();
  showToast(`${rows.length} rows ready to review`);
}

function processFromImportedStatus(status = "") {
  const normalized = status.toLowerCase();
  const shipped = normalized.includes("shipped");
  return {
    received: shipped,
    cut: shipped,
    fabricated: shipped,
    qc: false,
    staged: shipped,
    loaded: shipped,
    shipped
  };
}

function importAnalyzedPackageRows() {
  if (!canManageBundlePlanner()) {
    showToast("Admin or Quality can import package rows");
    return;
  }
  const planner = state.bundlePlanner;
  const job = currentBundleJob();
  const rows = job?.analysis?.rows || [];
  if (!rows.length) {
    showToast("Analyze the package first");
    return;
  }
  const importedAt = Date.now();
  job.bundles = rows.map((row, index) => ({
    id: `import-${row.controlCode.toLowerCase()}-${importedAt}-${index}`,
    tag: row.controlCode,
    controlCode: row.controlCode,
    release: row.release || "",
    scanCode: row.scanCode || `${row.jobNumber || job.jobNumber || "JOB"}-${row.controlCode}-${index + 1}`,
    description: row.description || "",
    pieces: Number(row.pieces) || "",
    completedQty: 0,
    weight: Number(row.weight) || 0,
    library: row.library || "",
    detailerLocation: row.detailerLocation || "",
    fabLocation: row.fabLocation || "",
    activityDate: row.activityDate || "",
    customer: row.customer || job.customer || "",
    jobNumber: row.jobNumber || job.jobNumber || "",
    jobName: row.jobName || job.jobName || "",
    initials: row.initials || "",
    trailer: "",
    status: row.status || "Planned",
    process: processFromImportedStatus(row.status),
    rejectedPieces: 0,
    rejectReason: "None",
    qualityNotes: "",
    notes: `Imported from ${row.source || "detailer package"}${row.activityDate ? ` · ${row.activityDate}` : ""}`,
    items: []
  }));
  job.importedAt = timestamp();
  planner.scanCodeSearch = "";
  planner.selectedSectionId = job.bundles[0]?.id || "";
  job.analysis = {
    ...job.analysis,
    status: "Imported",
    message: `${rows.length} control-code rows were imported into the live bundle library. Scan codes can be replaced with the real DataMatrix values as tags are verified.`
  };
  syncBundlePlannerFromJob(job);
  logActivity("Analyzed rows imported", { job: job.jobName, field: `${rows.length} bundles` });
  saveState();
  render();
  showToast("Bundle library imported");
}

function updateBundleRow(event) {
  const job = currentBundleJob();
  const bundle = job?.bundles.find((item) => item.id === event.target.dataset.bundle);
  if (!bundle) return;
  const field = event.target.dataset.bundleField;
  const statusField = field.startsWith("process.") || field === "statusStep" || field === "notes";
  const qualityField = ["rejectedPieces", "rejectReason", "qualityNotes"].includes(field);
  if (statusField && !canUpdateBundleProductionStatus()) return;
  if (qualityField && !canManageBundlePlanner()) return;
  if (!statusField && !qualityField && !canManageBundlePlanner()) return;
  const previousTrailer = bundle.trailer || "";
  const previousLoaded = Boolean(bundle.process?.loaded);
  const previousShipped = Boolean(bundle.process?.shipped);
  if ((field === "process.shipped" && event.target.checked) || (field === "statusStep" && event.target.value === "shipped")) {
    if (!bundle.trailer) {
      showToast("Assign a trailer before marking shipped");
      render();
      return;
    }
    if (!trailerSignoff(job, bundle.trailer)) {
      showToast("Trailer needs final sign-off before shipping");
      render();
      return;
    }
  }
  if (field.startsWith("process.")) {
    const processField = field.split(".")[1];
    bundle.process = bundle.process || {};
    bundle.process[processField] = event.target.checked;
    bundle.status = bundleCurrentStatus(bundle);
  } else if (field === "statusStep") {
    setBundleStatusStep(bundle, event.target.value);
  } else if (["weight", "pieces", "completedQty", "rejectedPieces"].includes(field)) {
    bundle[field] = Number(event.target.value) || 0;
  } else {
    bundle[field] = event.target.value;
  }
  logActivity("Rebar fabrication bundle changed", {
    job: job.jobName,
    field,
    to: field.startsWith("process.") ? event.target.checked : bundle[field],
    tag: bundle.tag || bundle.controlCode
  });
  if (field === "trailer" && previousTrailer !== (bundle.trailer || "")) {
    clearTrailerSignoffForChange(job, previousTrailer, "Trailer assignment changed");
    clearTrailerSignoffForChange(job, bundle.trailer, "Trailer assignment changed");
  }
  if (field === "process.loaded" && previousLoaded !== Boolean(bundle.process?.loaded)) {
    clearTrailerSignoffForChange(job, bundle.trailer, "Loaded status changed");
  }
  if (previousShipped !== Boolean(bundle.process?.shipped)) {
    logActivity("Bundle shipment status changed", {
      job: job.jobName,
      field: bundle.trailer || "Unassigned trailer",
      from: previousShipped ? "Shipped" : "Not shipped",
      to: bundle.process?.shipped ? "Shipped" : "Not shipped",
      tag: bundle.tag || bundle.controlCode
    });
  }
  syncBundlePlannerFromJob(job);
  saveState();
  render();
}

function addTrailerToPlanner() {
  if (!canManageBundlePlanner()) return;
  const typedCode = $("newTrailerCode")?.value.trim();
  const nextNumber = state.bundlePlanner.trailers.length + 1;
  const trailerName = typedCode || `Trailer ${nextNumber}`;
  if (state.bundlePlanner.trailers.some((trailer) => sameName(trailer, trailerName))) {
    showToast("Trailer code already exists");
    return;
  }
  state.bundlePlanner.trailers.push(trailerName);
  logActivity("Trailer code added", { job: currentBundleJob()?.jobName || state.bundlePlanner.jobName, field: trailerName });
  saveState();
  render();
}

function signOffTrailer(trailerCode) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  if (!job || !trailerReadyForSignoff(job, trailerCode)) return;
  job.trailerSignoffs = job.trailerSignoffs || {};
  job.trailerSignoffs[trailerCode] = {
    by: actorName(),
    role: actorRole(),
    at: timestamp()
  };
  syncBundlePlannerFromJob(job);
  logActivity("Trailer signed off", { job: job.jobName, field: trailerCode, to: actorName() });
  saveState();
  render();
  showToast("Trailer signed off");
}

function clearTrailerSignoffForChange(job, trailerCode, reason) {
  if (!job?.trailerSignoffs?.[trailerCode]) return false;
  const oldSignoff = job.trailerSignoffs[trailerCode];
  delete job.trailerSignoffs[trailerCode];
  logActivity("Trailer sign-off reopened", { job: job.jobName, field: trailerCode, from: oldSignoff.by, to: reason });
  return true;
}

function clearTrailerSignoff(trailerCode) {
  if (!canManageBundlePlanner()) return;
  const job = currentBundleJob();
  if (!clearTrailerSignoffForChange(job, trailerCode, "Manual reopen")) return;
  syncBundlePlannerFromJob(job);
  saveState();
  render();
  showToast("Trailer reopened");
}

function autoAssignTrailers() {
  if (!canManageBundlePlanner()) return;
  const planner = state.bundlePlanner;
  const job = currentBundleJob();
  const limit = Number(planner.maxTrailerWeight) || 48000;
  const trailers = planner.trailers.map((name) => ({ name, weight: 0 }));
  const previousTrailerCodes = new Set((job?.bundles || []).map((bundle) => bundle.trailer).filter(Boolean));
  (job?.bundles || [])
    .slice()
    .sort((a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0))
    .forEach((bundle) => {
      const oldTrailer = bundle.trailer || "";
      let trailer = trailers.find((candidate) => candidate.weight + (Number(bundle.weight) || 0) <= limit);
      if (!trailer) {
        trailer = { name: `Trailer ${trailers.length + 1}`, weight: 0 };
        trailers.push(trailer);
      }
      trailer.weight += Number(bundle.weight) || 0;
      bundle.trailer = trailer.name;
      if (oldTrailer !== bundle.trailer) {
        previousTrailerCodes.add(oldTrailer);
        previousTrailerCodes.add(bundle.trailer);
      }
    });
  planner.trailers = trailers.map((trailer) => trailer.name);
  previousTrailerCodes.forEach((trailerCode) => clearTrailerSignoffForChange(job, trailerCode, "Auto assignment changed"));
  syncBundlePlannerFromJob(job);
  logActivity("Bundles auto assigned to trailers", { job: job?.jobName, field: `${planner.trailers.length} trailers` });
  saveState();
  render();
  showToast("Trailer plan updated");
}

function updateSheet(values, message) {
  const sheet = currentSheet();
  if (!canEditSheet(sheet)) return;
  const changes = Object.entries(values).filter(([key, value]) => sheet[key] !== value);
  Object.assign(sheet, values);
  if (changes.length) {
    setLastEdited(sheet, "Timesheet updated");
    changes.forEach(([field, value]) => logActivity("Timesheet updated", { foreman: sheet.foreman, field, value, job: jobName(sheet.jobId) }));
  }
  saveState();
  render();
  if (message) showToast(message);
}

function submitSheet() {
  const sheet = currentSheet();
  if (!canEditSheet(sheet)) return;
  const overlapCount = timesheetOverlapIssues(sheet).length;
  if (!roleIsElevated() && overlapCount) {
    showToast(`This timesheet has daily totals over ${dailyOverlapAuthorizationLimit} hours. Payroll/Admin must authorize before submitting.`);
    render();
    return;
  }
  const stamp = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
  Object.assign(sheet, {
    status: "Submitted",
    submittedBy: actorName(),
    submittedAt: stamp
  });
  setLastEdited(sheet, "Timesheet submitted");
  logActivity("Timesheet submitted", { foreman: sheet.foreman, job: jobName(sheet.jobId) });
  saveState();
  render();
  showToast("Week submitted");
}

function submitProduction() {
  const items = productionForArea().filter((item) => {
    if (["Admin", "Payroll"].includes(state.selectedRole)) return true;
    if (state.selectedRole === "Quality") return item.area === "rebarFab";
    if (isApproverMode()) return item.area === "rebarInstall" && (item.foreman || productionForemanName()) === productionForemanName();
    return state.selectedRole === "Foreman" && (item.foreman || state.currentForeman) === state.currentForeman;
  });
  if (!items.length) {
    showToast("No production to submit");
    return;
  }
  const stamp = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
  items.forEach((item) => {
    item.reviewStatus = "Submitted";
    item.submittedAt = stamp;
    item.submittedBy = state.auth?.name || state.currentForeman || state.selectedRole;
    setLastEdited(item, "Production submitted");
    logActivity("Production submitted", { foreman: item.foreman, job: jobName(item.jobId), field: item.code || item.foundationId || item.description });
  });
  saveState();
  render();
  showToast("Production submitted");
}

function exportPayrollCsv() {
  if (!canUseTimesheets()) return;
  const sheets = state.activeTab === "deliverables" ? deliverableSheets() : [currentSheet()];
  const range = state.activeTab === "deliverables" ? deliverableDateRange() : weekRangeDates(state.selectedWeek);
  const headers = ["Area", "Period starting", "Period ending", "Employee", "Normal crew", "Worked crew(s)", "Foreman(s)", "Job(s)", "Role(s)", "Regular hours", "PTO", "Sick", "Total paid hours", "Hourly rate", "Gross wages", "Per diem", "Reimbursement", "Reimbursement note", "Total payable estimate", "Notes"];
  const rows = payrollSummaryRows(sheets).map((row) => [
    area().label,
    range.fromDate || range.start,
    range.toDate || range.end,
    row.employee,
    row.normalCrew,
    row.crewList,
    row.foremanList,
    row.jobList,
    row.roleList,
    row.regular,
    row.pto,
    row.sick,
    row.total,
    row.rate,
    row.grossWages.toFixed(2),
    row.perDiem,
    row.reimbursement,
    row.reimbursementNotesList,
    row.totalPayable.toFixed(2),
    row.notesList
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const filename = `crewforge-payroll-${state.selectedArea}-${range.fromDate || range.start}-to-${range.toDate || range.end}.csv`;
  downloadFile(filename, csv);
  showToast("Payroll CSV exported");
}

function exportEmployeeCsv() {
  const employees = uniqueEmployees();
  const employee = state.selectedEmployeeReport && employees.includes(state.selectedEmployeeReport) ? state.selectedEmployeeReport : employees[0] || "";
  const { fromDate, toDate } = selectedEmployeeDateRange();
  const records = employeeReportRecords(employee, fromDate, toDate, state.selectedEmployeeReportArea || "all");
  const headers = ["Employee", "Week starting", "Week ending", "Area", "Job", "Foreman", "Crew/shift", "Role", "Regular hours", "PTO", "Sick", "Total hours", "Per diem", "Reimbursement", "Reimbursement note", "Hourly rate", "Estimated gross pay", "Borrowed", "DOL", "Light duty days", "Status", "Notes"];
  const rows = records.map((record) => [
    record.employee,
    record.weekStart,
    record.week,
    record.areaLabel,
    record.job,
    record.foreman,
    record.group,
    record.role,
    record.regular,
    record.pto,
    record.sick,
    record.total,
    record.perDiem,
    record.reimbursement,
    record.reimbursementNote,
    record.rate,
    record.gross.toFixed(2),
    record.borrowed ? "Yes" : "No",
    record.dol ? "Yes" : "No",
    record.lightDutyDays.join("; "),
    record.status,
    record.notes
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const safeName = employee.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "employee";
  downloadFile(`crewforge-employee-${safeName}-${fromDate}-to-${toDate}.csv`, csv);
  showToast("Employee CSV exported");
}

async function exportTrainingCsv() {
  if (!state.auth || !canReviewTrainingResults()) return;
  const owner = state.auth;
  const company = state.companyCode;
  const scope = $("trainingScope").value;
  const selected = trainingExportRows(state.trainingResults || [], scope);
  if (!selected.length) return showToast("No records / Sin registros");
  const headers = [
    "Department",
    "Employee",
    "Instructor",
    "Company",
    "Address / location",
    "Course",
    "Machine / topic",
    "Audience",
    "Score",
    "Passed",
    "Training completion",
    "Accredited",
    "Accredited by",
    "Accredited at",
    "Completed at",
    "Signature",
    "Created by",
    "Stage sign-offs",
    "Evaluation checklist",
    "Answers"
  ];
  const rows = [];
  for (const result of selected) {
    const stages = (result.stageResponses || []).map((stage) => {
      const note = stage.note ? ` - ${stage.note}` : "";
      return `${stage.id}: ${stage.status}${note}`;
    }).join(" | ");
    const evaluation = (result.evaluationResponses || []).map((entry) => {
      const note = entry.note ? ` - ${entry.note}` : "";
      return `${entry.label}: ${entry.status}${note}`;
    }).join(" | ");
    const answers = (result.answers || []).map((answer) => {
      const expected = answer.gradable && !answer.correct ? ` (expected: ${answer.correctAnswer || "not set"})` : "";
      return `${answer.question}: ${answer.answerText || answer.answer}${expected}`;
    }).join(" | ");
    rows.push([
      trainingDepartmentLabel(result),
      result.employeeName,
      result.instructorName || "",
      result.companyName || "",
      result.location || "",
      result.courseTitle,
      result.equipment || "",
      result.role || "",
      result.score,
      result.completionOnly ? "N/A" : result.passed ? "Yes" : "No",
      result.completionOnly ? "100% trained" : "",
      result.accredited ? "Yes" : "No",
      result.accreditedBy || "",
      result.accreditedAt || "",
      result.completedAt || "",
      (await rosterSignature(result.signature)).label,
      result.createdBy || "",
      stages,
      evaluation,
      answers
    ]);
  }
  if (owner !== state.auth || company !== state.companyCode || !canReviewTrainingResults()) return;
  const csv = [headers, ...rows].map((row) => row.map(trainingCsvCell).join(",")).join("\n");
  const stamp = new Date().toISOString().slice(0, 10);
  downloadFile(`crewforge-training-records-${scope}-${stamp}.csv`, csv);
  showToast("Training CSV exported");
}

function addWorkerToWeek() {
  const selected = $("borrowWorker")?.value;
  const manualName = $("manualWorker")?.value.trim();
  let person = selected ? personByName(selected) : null;
  if (!person && manualName) {
    const sheet = currentSheet();
    person = { name: manualName, role: $("manualRole").value, area: state.selectedArea, group: area().mode === "crew" ? sheet.group : $("manualGroup").value, dol: $("manualDol")?.checked || false, hourlyRate: 0 };
    state.people.push(person);
    syncPersonToDrugTesting(person);
  }
  if (!person) {
    showToast("Select or type a worker");
    return;
  }
  addPersonRow(person, true);
}

function addPersonRow(person, borrowed) {
  const sheet = currentSheet();
  if (sheet.rows.some((row) => row.employee === person.name)) {
    showToast(`${person.name} is already on this week`);
    return;
  }
  const row = blankRow(person);
  row.borrowed = borrowed;
  sheet.rows.push(row);
  sheet.status = "Draft";
  setLastEdited(sheet, "Worker added to week");
  logActivity("Worker added to week", { foreman: sheet.foreman, employee: person.name, job: jobName(sheet.jobId) });
  saveState();
  render();
  showToast(`${person.name} added to this week only`);
}

function bindInstallationPeopleEvents() {
  const search = $("installationPeopleSearch");
  if (search) {
    const filter = () => {
      installationPeopleQuery = search.value;
      filterPeopleDirectory(search.value);
      $("installationPeopleEmpty").hidden = !search.value.trim() ||
        Boolean(document.querySelector("[data-person-directory-row]:not([hidden])"));
    };
    search.addEventListener("input", filter);
    filter();
  }
  document.querySelectorAll("[data-installation-people-view]").forEach((button) => {
    button.addEventListener("click", () => {
      installationPeopleView = button.dataset.installationPeopleView;
      render();
      document.querySelector("[data-installation-people-view][aria-pressed=true]")?.focus();
    });
  });
  document.querySelectorAll("[data-installation-profile]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedEmployeeProfile = button.dataset.installationProfile;
      installationPeopleView = "profile";
      render();
    });
  });
  document.querySelectorAll("[data-manage-installation-crew]").forEach((button) => {
    button.addEventListener("click", () => {
      state.setupForeman = button.dataset.manageInstallationCrew;
      installationPeopleView = "crews";
      render();
    });
  });
}

function addCrewPerson() {
  if (!canManagePeopleSetup()) return;
  const foreman = setupForemanName();
  if (!foreman) {
    showToast("Add a foreman first");
    return;
  }
  const crew = crewNameForForeman(foreman);
  const selectedName = $("crewExistingWorker")?.value;
  const newName = $("crewNewName")?.value.trim();
  let person = selectedName ? personForCurrentArea(selectedName) : null;
  if (selectedName && (!person || person.role === "Foreman")) return;
  if (!person && newName && state.people.some((entry) => sameName(entry.name, newName))) {
    return showToast("This employee already exists. Select them from the directory. / El empleado ya existe. Seleccionelo del directorio.");
  }
  const oldCrew = person?.group;

  if (!person && newName) {
    person = {
      name: newName,
      role: $("crewNewRole").value,
      area: state.selectedArea,
      group: crew,
      dol: $("crewNewDol")?.checked || false,
      hourlyRate: Number($("crewHourlyRate")?.value) || 0
    };
    state.people.push(person);
  } else if (person) {
    person.group = crew;
  }

  if (!person) {
    showToast("Select or type a worker");
    return;
  }

  syncPersonToDrugTesting(person);
  if (oldCrew && oldCrew !== crew) syncSheetsForCrew(state.selectedArea, oldCrew);
  syncSheetsForCrew(state.selectedArea, crew);
  logActivity("Worker assigned to crew", { foreman, employee: person.name, field: crew });
  saveState();
  render();
  showToast(`${person.name} added to ${crew}`);
}

function addForemanCrew() {
  if (!canManagePeopleSetup()) return;
  const name = $("newForemanName")?.value.trim();
  if (!name) {
    showToast("Enter the foreman name");
    return;
  }
  const duplicate = state.people.some((person) => sameName(person.name, name));
  if (duplicate) {
    showToast(`${name} already exists`);
    return;
  }

  state.hiddenForemen = (state.hiddenForemen || []).filter((entry) => !sameName(entry, name));
  const person = {
    name,
    role: "Foreman",
    area: state.selectedArea,
    group: crewNameForForeman(name),
    dol: false,
    hourlyRate: 0
  };
  state.people.push(person);
  syncPersonToDrugTesting(person);
  state.setupForeman = name;
  if (state.selectedRole !== "Foreman") state.currentForeman = name;
  logActivity("Foreman / crew added", { foreman: name });
  saveState();
  render();
  showToast(`${name} foreman/crew added`);
}

function deleteSelectedForemanCrew() {
  if (!canManagePeopleSetup()) return;
  const foreman = setupForemanName();
  if (!foreman) {
    showToast("No foreman selected");
    return;
  }
  const crew = crewNameForForeman(foreman);
  const crewWorkers = state.people.filter((person) => person.area === state.selectedArea && person.group === crew && !sameName(person.name, foreman));
  const draftSheets = Object.values(state.sheets || {}).filter((sheet) => sheet.area === state.selectedArea && (sameName(sheet.foreman, foreman) || sheet.group === crew) && sheet.status !== "Submitted" && sheet.status !== "Approved").length;
  const warning = `Delete ${foreman} and ${crew}? Workers in this crew will stay in People, but will become unassigned.${draftSheets ? ` This will also remove ${draftSheets} draft timesheet(s) for this crew.` : ""}`;
  if (!confirm(warning)) return;

  state.hiddenForemen = [...new Set([...(state.hiddenForemen || []), foreman])];
  const foremanPerson = state.people.find((person) => person.area === state.selectedArea && sameName(person.name, foreman) && person.role === "Foreman");
  if (foremanPerson) removePersonFromDrugTesting(foremanPerson);
  state.people = state.people.filter((person) => !(person.area === state.selectedArea && sameName(person.name, foreman) && person.role === "Foreman"));
  state.people.forEach((person) => {
    if (person.area === state.selectedArea && person.group === crew) person.group = "";
  });

  Object.entries(state.sheets || {}).forEach(([key, sheet]) => {
    if (sheet.area !== state.selectedArea || (!sameName(sheet.foreman, foreman) && sheet.group !== crew)) return;
    if (sheet.status === "Submitted" || sheet.status === "Approved") return;
    delete state.sheets[key];
  });

  state.production.forEach((item) => {
    if (item.area === state.selectedArea && sameName(item.foreman, foreman)) item.foreman = "";
  });

  const nextForeman = foremenForArea()[0]?.name || "";
  state.setupForeman = nextForeman;
  if (sameName(state.currentForeman, foreman)) state.currentForeman = nextForeman;
  logActivity("Foreman / crew deleted", { foreman });
  saveState();
  render();
  showToast(`${foreman} deleted; ${crewWorkers.length} worker(s) unassigned`);
}

function renameSelectedForeman() {
  if (!canManagePeopleSetup()) return;
  const oldName = setupForemanName();
  const newName = $("renameForemanInput")?.value.trim();
  if (!newName) {
    showToast("Enter the new foreman name");
    return;
  }
  if (sameName(oldName, newName)) {
    showToast("Name is unchanged");
    return;
  }
  const duplicate = state.people.find((person) => sameName(person.name, newName) && !sameName(person.name, oldName));
  if (duplicate) {
    showToast(`${newName} already exists`);
    return;
  }

  const oldCrew = crewNameForForeman(oldName);
  const newCrew = crewNameForForeman(newName);
  state.foremanAliases = state.foremanAliases || {};
  state.foremanAliases[oldName] = newName;

  state.people.forEach((person) => {
    if (sameName(person.name, oldName)) person.name = newName;
    if (person.group === oldCrew) person.group = newCrew;
  });
  const drugEmployee = state.drugTestingRoster.find((employee) => sameName(employee.name, oldName));
  if (drugEmployee) drugEmployee.name = newName;

  Object.entries(state.sheets || {}).forEach(([key, sheet]) => {
    const wasForeman = sameName(sheet.foreman, oldName);
    if (wasForeman) sheet.foreman = newName;
    if (sheet.group === oldCrew) sheet.group = newCrew;
    (sheet.rows || []).forEach((row) => {
      if (sameName(row.employee, oldName)) row.employee = newName;
    });
    if (wasForeman) {
      delete state.sheets[key];
      const newKey = sheetKey(sheet.week, sheet.area, newName);
      state.sheets[key.split(":").length > 3 ? `${newKey}:${sheet.group}` : newKey] = sheet;
    }
  });

  state.production.forEach((item) => {
    if (sameName(item.foreman, oldName)) item.foreman = newName;
  });

  if (sameName(state.currentForeman, oldName)) state.currentForeman = newName;
  if (sameName(state.setupForeman, oldName)) state.setupForeman = newName;
  if (sameName(state.auth?.name, oldName)) state.auth.name = newName;

  syncSheetsForCrew(state.selectedArea, newCrew);
  logActivity("Foreman renamed", { foreman: newName, from: oldName, to: newName });
  saveState();
  render();
  showToast(`${oldName} renamed to ${newName}`);
}

function removeCrewPerson(name) {
  if (!canManagePeopleSetup()) return;
  const person = personForCurrentArea(name);
  if (!person?.group || person.role === "Foreman" || person.group !== crewNameForForeman(setupForemanName())) return;
  if (!confirm(`Remove ${name} from this crew? Their employee record stays in the directory. / Quitar a ${name} de esta cuadrilla? Su registro permanece en el directorio.`)) return;
  const oldCrew = person.group;
  person.group = "";
  if (oldCrew) syncSheetsForCrew(state.selectedArea, oldCrew);
  logActivity("Worker removed from crew", { employee: name, field: oldCrew });
  saveState();
  render();
  showToast(`${name} removed from crew`);
}

function updatePersonField(event) {
  const person = personForCurrentArea(event.target.dataset.personName);
  if (!person) return;
  const field = event.target.dataset.personField;
  if (!["role", "group", "hourlyRate"].includes(field)) return;
  if (field === "hourlyRate" && (!canEditPayRates() || person.area !== state.selectedArea)) return;
  if (field !== "hourlyRate" && !canManagePeopleSetup()) return;
  const oldValue = person[field];
  const newValue = field === "hourlyRate" ? Number(event.target.value) || 0 : event.target.value;
  const changingCrew = field === "group" && area().mode === "crew";
  if (changingCrew && (person.role === "Foreman" || (newValue && !foremenForArea().some((entry) => crewNameForForeman(entry.name) === newValue)))) {
    event.target.value = oldValue || "";
    return;
  }
  if (newValue === oldValue) return;
  const demotingCrewForeman = field === "role" && oldValue === "Foreman" && newValue !== "Foreman" && area().mode === "crew";
  const oldCrew = demotingCrewForeman ? crewNameForForeman(person.name) : "";
  const assignedCrew = demotingCrewForeman
    ? peopleForArea().filter((entry) => !sameName(entry.name, person.name) && entry.group === oldCrew)
    : [];
  if (assignedCrew.length) {
    const warning = `Change ${person.name} from Foreman to ${newValue}? ${assignedCrew.length} worker(s) will become unassigned from ${oldCrew}. Existing timesheets will remain unchanged.\n\nCambiar a ${person.name} de Capataz a ${newValue}? ${assignedCrew.length} trabajador(es) quedaran sin cuadrilla. Las hojas de tiempo existentes no cambiaran.`;
    if (!confirm(warning)) {
      event.target.value = oldValue;
      return;
    }
  }
  person[field] = newValue;
  if (demotingCrewForeman) {
    assignedCrew.forEach((entry) => {
      entry.group = "";
      syncPersonToDrugTesting(entry);
    });
    person.group = "";
    const replacement = foremenForArea().find((entry) => !sameName(entry.name, person.name))?.name || "";
    if (sameName(state.setupForeman, person.name)) state.setupForeman = replacement;
    if (sameName(state.currentForeman, person.name)) state.currentForeman = replacement;
  } else if (field === "role" && newValue === "Foreman" && oldValue !== "Foreman" && area().mode === "crew") {
    person.group = crewNameForForeman(person.name);
    state.setupForeman = person.name;
  }
  if (["group", "role"].includes(field)) syncPersonToDrugTesting(person);
  if (changingCrew) {
    if (oldValue) syncSheetsForCrew(state.selectedArea, oldValue);
    if (newValue) syncSheetsForCrew(state.selectedArea, newValue);
  }
  logActivity("Person updated", { employee: person.name, field, from: oldValue, to: person[field] });
  saveState();
  if (["group", "role"].includes(field)) render();
  showToast(`${person.name} updated`);
}

function removePerson(name) {
  if (!canManagePeopleSetup()) return;
  const person = personForCurrentArea(name);
  if (!person || person.role === "Foreman") return;
  if (!confirm(`Delete ${name} from the employee directory and drug testing roster? / Borrar a ${name} del directorio y de la lista de pruebas antidopaje?`)) return;
  removePersonFromDrugTesting(person);
  state.people = state.people.filter((entry) => entry.name !== name || entry.area !== state.selectedArea);
  logActivity("Person deleted", { employee: name });
  saveState();
  render();
  showToast(`${name} deleted`);
}

function removeProductionItem(id) {
  const item = state.production.find((entry) => entry.id === id);
  if (!item) return;
  const canEdit = canManageProductionItem(item);
  if (!canEdit) return;
  if (!confirm(`Remove ${item.code} from production?`)) return;
  state.deletedSeedIds = state.deletedSeedIds || [];
  if (!state.deletedSeedIds.includes(id)) state.deletedSeedIds.push(id);
  state.production = state.production.filter((entry) => entry.id !== id);
  logActivity("Production removed", { foreman: item.foreman, job: jobName(item.jobId), field: item.code || item.foundationId || item.description });
  saveState();
  render();
  showToast(`${item.code} removed`);
}

function addProduction() {
  const selectedJobId = $("newProdJob").value;
  const selectedJob = jobById(selectedJobId);
  const assignedForeman = state.selectedRole === "Foreman" ? state.currentForeman : isApproverMode() ? productionForemanName() : $("newProdForeman").value;
  if (selectedJob?.jobType === "Wind Farm") {
    const foundationId = $("newFoundationId")?.value;
    const component = $("newFoundationComponent")?.value;
    if (!foundationId || !component) {
      showToast("Choose a foundation ID and component");
      return;
    }
    const duplicate = state.production.some((item) => item.jobId === selectedJobId && item.foundationId === foundationId && item.component === component);
    if (duplicate) {
      showToast(`${foundationId} ${component} is already recorded`);
      return;
    }
    const item = {
      id: `p${Date.now()}`,
      area: state.selectedArea,
      productionMode: "foundation",
      foreman: assignedForeman,
      jobId: selectedJobId,
      foundationId,
      component,
      code: foundationId,
      description: component,
      planned: 1,
      completed: 1,
      completedQty: 1,
      quantity: 1,
      completedAt: state.selectedWeek,
      reviewStatus: "Draft",
      delay: "No delay",
      delayNote: "",
      status: "Complete"
    };
    setLastEdited(item, "Production added");
    state.production.push(item);
    logActivity("Production added", { foreman: item.foreman, job: jobName(item.jobId), field: `${foundationId} ${component}` });
    saveState();
    render();
    showToast(`${foundationId} ${component} added`);
    return;
  }
  if (selectedJob?.customTracking?.length) {
    const trackingId = $("newCustomTracking")?.value;
    const tracking = selectedJob.customTracking.find((item) => item.id === trackingId);
    const completed = Number($("newCustomCompleted")?.value) || 0;
    if (!tracking) {
      showToast("Choose a tracking item");
      return;
    }
    if (!completed) {
      showToast("Enter amount completed");
      return;
    }
    const item = {
      id: `p${Date.now()}`,
      area: state.selectedArea,
      productionMode: "custom",
      foreman: assignedForeman,
      jobId: selectedJobId,
      customTrackingId: tracking.id,
      code: tracking.name,
      description: tracking.name,
      unit: tracking.unit,
      planned: Number(tracking.planned) || 0,
      quantity: Number(tracking.planned) || 0,
      completedQty: completed,
      completed,
      reviewStatus: "Draft",
      delay: "No delay",
      delayNote: "",
      status: completed >= (Number(tracking.planned) || 0) && Number(tracking.planned) ? "Complete" : "In Progress"
    };
    setLastEdited(item, "Production added");
    state.production.push(item);
    logActivity("Production added", { foreman: item.foreman, job: jobName(item.jobId), field: tracking.name, to: completed });
    saveState();
    render();
    showToast(`${tracking.name} progress added`);
    return;
  }
  const code = $("newProdCode").value.trim();
  const description = $("newProdDescription").value.trim();
  const parsedQuantity = quantityFromDescription(description);
  const quantity = Number($("newProdQuantity").value) || parsedQuantity || 0;
  const totalWeight = Number($("newProdWeight").value) || 0;
  if (!code || !description) {
    showToast("Add a control code and description");
    return;
  }
  if (!quantity || !totalWeight) {
    showToast("Add total amount and total weight");
    return;
  }
  const item = {
    id: `p${Date.now()}`,
    area: state.selectedArea,
    foreman: assignedForeman,
    jobId: $("newProdJob").value,
    code,
    description,
    planned: totalWeight,
    quantity,
    completedQty: 0,
    completed: 0,
    reviewStatus: "Draft",
    bundle: state.selectedArea === "rebarFab" ? "" : undefined,
    bundleStatus: state.selectedArea === "rebarFab" ? "Cut" : undefined,
    delay: "No delay",
    delayNote: "",
    status: "Not Started"
  };
  setLastEdited(item, "Production added");
  state.production.push(item);
  logActivity("Production added", { foreman: item.foreman, job: jobName(item.jobId), field: code });
  saveState();
  render();
  showToast("Production item added");
}

function addSolarListValue(listKey, inputId, message) {
  const value = $(inputId)?.value.trim();
  if (!value) {
    showToast("Enter a value first");
    return;
  }
  state.jobLists[listKey] = state.jobLists[listKey] || [];
  if (!state.jobLists[listKey].includes(value)) state.jobLists[listKey].push(value);
  state.jobLists[listKey].sort((a, b) => a.localeCompare(b));
  saveState();
  render();
  showToast(message);
}

function addPeopleInBulk(event) {
  event.preventDefault();
  if (!canManagePeopleSetup() || !area()) return;
  const names = ($("bulkPeopleNames")?.value || "").split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
  if (!names.length) return showToast("Enter at least one worker name. / Escriba al menos un nombre.");
  if (names.some((name) => /[<>"`]/.test(name))) {
    return showToast("Remove angle brackets, double quotes, or backticks from names. / Quite esos simbolos de los nombres.");
  }
  const shiftOptions = area().mode === "shift" ? groupOptions() : [];
  const selectedShift = $("bulkPeopleShift")?.value;
  const group = shiftOptions.includes(selectedShift) ? selectedShift : shiftOptions[0] || "";
  const knownNames = new Set(state.people.map((person) => person.name.trim().toLowerCase()));
  const added = [];
  for (const name of names) {
    const key = name.toLowerCase();
    if (knownNames.has(key)) continue;
    knownNames.add(key);
    added.push({ name, role: "Unassigned", area: state.selectedArea, group, dol: false, hourlyRate: 0, skipTrialPayRate: true, certs: [], machines: [], manualBadges: [] });
  }
  const skipped = names.length - added.length;
  if (!added.length) return showToast(`0 added; ${skipped} already listed or repeated. / 0 agregados; ${skipped} ya existen o se repiten.`);
  state.people.push(...added);
  added.forEach((person) => syncPersonToDrugTesting(person));
  logActivity("Workers added in bulk", { department: area().label, added: added.length, skipped });
  saveState();
  render();
  showToast(`${added.length} added; ${skipped} skipped. / ${added.length} agregados; ${skipped} omitidos.`);
}

function savePerson() {
  if (!canManagePeopleSetup()) return;
  const name = $("personName").value.trim();
  if (!name) {
    showToast("Enter a name");
    return;
  }
  const existing = personByName(name);
  if (existing && existing.area !== state.selectedArea) return showToast("This employee is already assigned to another department");
  const next = { name, role: $("personRole").value, area: state.selectedArea, group: $("personGroup").value, dol: $("personDol")?.checked || false, hourlyRate: existing?.hourlyRate || 0 };
  if (existing) Object.assign(existing, next);
  else state.people.push(next);
  syncPersonToDrugTesting(existing || next);
  logActivity("Person saved", { employee: name, department: drugDepartmentForArea(state.selectedArea), shift: drugShiftForPerson(existing || next) });
  saveState();
  render();
  showToast(`${name} saved`);
}

function updateEmployeeProfileList(field, value, checked) {
  if (!canEditEmployeeProfiles()) return;
  const person = selectedEmployeeProfile();
  if (!person || !value || !["certs", "machines"].includes(field)) return;
  const list = new Set(person[field] || []);
  if (checked) list.add(value);
  else list.delete(value);
  person[field] = [...list].sort((a, b) => a.localeCompare(b));
  logActivity("Employee profile updated", {
    employee: person.name,
    field: field === "certs" ? "Equipment certs" : "Machine training",
    value
  });
  saveState();
  showToast(`${person.name} profile updated`);
}

function awardManualEmployeeBadge() {
  if (!canAccreditTraining()) return;
  const person = selectedEmployeeProfile();
  const badgeId = $("manualBadgeType")?.value || "";
  const catalogBadge = machineBadgeCatalog.find((badge) => badge.id === badgeId);
  const qualificationDate = $("manualBadgeDate")?.value || localDateInputValue();
  const evaluator = $("manualBadgeEvaluator")?.value.trim() || actorName();
  const note = $("manualBadgeNote")?.value.trim() || "Prior practical evaluation verified by Safety";
  if (!person || !catalogBadge) return;
  person.manualBadges = person.manualBadges || [];
  if (employeeBadges(person).some((badge) => badge.badgeId === badgeId)) {
    showToast(`${person.name} already has this badge`);
    return;
  }
  const badge = {
    id: `manual-badge-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    badgeId,
    title: catalogBadge.title,
    qualificationDate,
    evaluator,
    note,
    issuedBy: actorName(),
    issuedAt: timestamp()
  };
  person.manualBadges.unshift(badge);
  const machines = new Set(person.machines || []);
  machines.add(catalogBadge.title);
  person.machines = [...machines].sort((a, b) => a.localeCompare(b));
  logActivity("Existing operator qualification awarded", { employee: person.name, badge: catalogBadge.title, qualificationDate, evaluator });
  saveState();
  render();
  showToast(`${catalogBadge.title} badge awarded to ${person.name}`);
}

function removeManualEmployeeBadge(employeeName, badgeRecordId) {
  if (!canAccreditTraining()) return;
  const person = personForCurrentArea(employeeName);
  const badge = person?.manualBadges?.find((entry) => entry.id === badgeRecordId);
  if (!person || !badge) return;
  const catalogBadge = machineBadgeCatalog.find((entry) => entry.id === badge.badgeId);
  const title = catalogBadge?.title || badge.title || "badge";
  if (!confirm(`Remove the ${title} badge from ${person.name}? / ¿Quitar la insignia ${title} de ${person.name}?`)) return;
  person.manualBadges = person.manualBadges.filter((entry) => entry.id !== badgeRecordId);
  logActivity("Manual operator badge removed", { employee: person.name, badge: title });
  saveState();
  render();
  showToast(`${title} badge removed from ${person.name}`);
}

function submitReimbursementRequest() {
  const amount = Number($("reimbursementAmount")?.value) || 0;
  if (!amount) {
    showToast("Enter a reimbursement amount");
    return;
  }
  const jobs = reimbursementJobOptions();
  const jobId = $("reimbursementJob")?.value || jobs[0]?.id || "";
  const request = {
    id: `r${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    area: state.selectedArea,
    foreman: isFieldEntryMode() ? state.currentForeman : productionForemanName() || state.currentForeman,
    jobId,
    employee: $("reimbursementEmployee")?.value || state.currentForeman || actorName(),
    date: $("reimbursementDate")?.value || localDateInputValue(),
    category: $("reimbursementCategory")?.value || "Other",
    amount,
    note: $("reimbursementNote")?.value.trim() || "",
    status: "Pending",
    payrollNote: "",
    createdBy: actorName(),
    createdAt: timestamp(),
    reviewedBy: "",
    reviewedAt: ""
  };
  state.reimbursementRequests = state.reimbursementRequests || [];
  state.reimbursementRequests.unshift(request);
  logActivity("Reimbursement requested", {
    foreman: request.foreman,
    employee: request.employee,
    job: jobName(request.jobId),
    field: request.category,
    value: money(request.amount)
  });
  saveState();
  render();
  showToast("Reimbursement request submitted");
}

function updateReimbursementStatus(id, status) {
  if (!canManagePayrollAdjustments()) return;
  const request = state.reimbursementRequests?.find((entry) => entry.id === id);
  if (!request) return;
  const previous = request.status || "Pending";
  request.status = status;
  request.reviewedBy = actorName();
  request.reviewedAt = timestamp();
  logActivity("Reimbursement status changed", {
    foreman: request.foreman,
    employee: request.employee,
    job: jobName(request.jobId),
    field: request.category,
    from: previous,
    to: status
  });
  saveState();
  render();
  showToast("Reimbursement status updated");
}

function updateReimbursementNote(id, note) {
  if (!canManagePayrollAdjustments()) return;
  const request = state.reimbursementRequests?.find((entry) => entry.id === id);
  if (!request) return;
  request.payrollNote = note.trim();
  request.reviewedBy = actorName();
  request.reviewedAt = timestamp();
  logActivity("Reimbursement note updated", {
    foreman: request.foreman,
    employee: request.employee,
    job: jobName(request.jobId),
    field: request.category
  });
  saveState();
  showToast("Payroll note saved");
}

function deleteReimbursementRequest(id) {
  if (!canManagePayrollAdjustments()) return;
  const request = state.reimbursementRequests?.find((entry) => entry.id === id);
  if (!request) return;
  if (!confirm(`Delete reimbursement request for ${request.employee}?`)) return;
  state.reimbursementRequests = state.reimbursementRequests.filter((entry) => entry.id !== id);
  logActivity("Reimbursement request deleted", {
    foreman: request.foreman,
    employee: request.employee,
    job: jobName(request.jobId),
    field: request.category,
    value: money(request.amount)
  });
  saveState();
  render();
  showToast("Reimbursement request deleted");
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function updateOtherDocumentTypeVisibility() {
  const isOther = $("documentTypeSelect")?.value === "Other";
  $("otherDocumentTypeField")?.classList.toggle("hidden", !isOther);
}

async function uploadJobDocuments(event) {
  if (!canManageJobDocuments()) return;
  const jobId = $("documentJobSelect")?.value || state.selectedDocumentJob;
  const job = jobPacketJobs().find((entry) => entry.id === jobId);
  const files = Array.from(event.target.files || []);
  if (!job || !files.length) return;

  const oversized = files.find((file) => file.size > MAX_DEMO_DOCUMENT_BYTES);
  if (oversized) {
    showToast(`${oversized.name} is over the 25 MB attachment limit`);
    event.target.value = "";
    return;
  }

  const company = state.companyCode;
  const user = state.auth?.uid;
  const selectedType = $("documentTypeSelect")?.value || "Other";
  const type = selectedType === "Other" ? $("otherDocumentType")?.value.trim() || "Other" : selectedType;
  const uploads = [];
  for (const file of files) {
    const dataUrl = await readFileAsDataUrl(file);
    if (company !== state.companyCode || user !== state.auth?.uid || !canManageJobDocuments() ||
        !jobPacketJobs().includes(job) || $("documentJobSelect")?.value !== jobId) return;
    uploads.push({file, dataUrl});
  }
  for (const {file, dataUrl} of uploads) {
    job.documents = job.documents || [];
    job.documents.push({
      id: `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type,
      name: file.name,
      mime: file.type || "application/octet-stream",
      size: file.size,
      dataUrl,
      uploadedAt: new Date().toLocaleDateString("en-US"),
      uploadedBy: state.auth?.name || state.selectedRole
    });
    logActivity("Document uploaded", { area: job.area, job: job.name, field: type, to: file.name });
  }
  event.target.value = "";
  state.selectedDocumentJob = job.id;
  saveState();
  render();
  showToast(`${files.length} document${files.length === 1 ? "" : "s"} uploaded`);
}

async function filesToStoredAttachments(files) {
  const incoming = Array.from(files || []);
  const oversized = incoming.find((file) => file.size > MAX_DEMO_DOCUMENT_BYTES);
  if (oversized) {
    showToast(`${oversized.name} is over the 25 MB attachment limit`);
    return null;
  }
  const attachments = [];
  for (const file of incoming) {
    attachments.push({
      id: `file-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name: file.name,
      mime: file.type || "application/octet-stream",
      size: file.size,
      dataUrl: await readFileAsDataUrl(file)
    });
  }
  return attachments;
}

function incidentRecordNumber(date) {
  const compactDate = String(date || localDateInputValue()).replace(/-/g, "");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `INC-${compactDate}-${suffix}`;
}

function employeeIncidentOptionLabel(value, options) {
  const match = options.find(([en]) => en === value);
  return match ? `${match[0]} / ${match[1]}` : value || "";
}

async function saveEmployeeIncident() {
  if (!["Safety", "Admin"].includes(state.selectedRole)) return showToast("Safety or Admin access required");
  const employee = $("incidentManualEmployee")?.value.trim() || $("incidentEmployee")?.value || "";
  const date = $("incidentDate")?.value || localDateInputValue();
  const location = $("incidentLocation")?.value.trim() || "";
  const facts = $("incidentFacts")?.value.trim() || "";
  if (!employee) return showToast("Choose or type the employee name");
  if (!location) return showToast("Enter the incident location");
  if (!facts) return showToast("Enter the observed facts");
  const files = await filesToStoredAttachments($("incidentFiles")?.files);
  if (!files) return;
  const record = {
    id: `employee-incident-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recordNumber: incidentRecordNumber(date),
    area: state.selectedArea,
    employee,
    date,
    time: $("incidentTime")?.value || "",
    location,
    category: $("incidentCategory")?.value || "Other",
    equipment: $("incidentEquipment")?.value.trim() || "",
    sopReference: $("incidentSop")?.value.trim() || "",
    facts,
    immediateAction: $("incidentImmediateAction")?.value.trim() || "",
    employeeStatement: $("incidentEmployeeStatement")?.value.trim() || "",
    witnesses: $("incidentWitnesses")?.value.trim() || "",
    correctiveAction: $("incidentCorrectiveAction")?.value.trim() || "",
    followUpDate: $("incidentFollowUpDate")?.value || "",
    supervisor: $("incidentSupervisor")?.value.trim() || "",
    safetyDirector: $("incidentSafetyDirector")?.value.trim() || "",
    recommendedAction: $("incidentRecommendedAction")?.value || "Coaching",
    status: $("incidentStatus")?.value || "Draft",
    files,
    createdBy: actorName(),
    createdRole: actorRole(),
    createdAt: timestamp(),
    createdIso: new Date().toISOString(),
    statusHistory: []
  };
  state.employeeIncidents.unshift(record);
  logActivity("Employee incident recorded", {
    area: record.area,
    employee: record.employee,
    field: record.recordNumber,
    to: record.status
  });
  saveState();
  render();
  showToast(`${record.recordNumber} saved`);
}

function updateEmployeeIncidentStatus(id, status) {
  const incident = state.employeeIncidents?.find((entry) => entry.id === id);
  if (!incident || !employeeIncidentStatuses.includes(status)) return;
  const previous = incident.status || "Draft";
  if (previous === status) return;
  incident.status = status;
  incident.statusHistory = incident.statusHistory || [];
  incident.statusHistory.unshift({ from: previous, to: status, by: actorName(), at: timestamp() });
  logActivity("Employee incident status changed", {
    area: incident.area,
    employee: incident.employee,
    field: incident.recordNumber,
    from: previous,
    to: status
  });
  saveState();
  showToast(`Incident marked ${status}`);
}

function printEmployeeIncident(id) {
  const incident = state.employeeIncidents?.find((entry) => entry.id === id);
  if (!incident) return;
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to print this incident record");
  const areaLabel = areas[incident.area]?.label || incident.area || "";
  const attachmentList = incident.files?.length
    ? incident.files.map((file) => `<li>${escapeHtml(file.name)} · ${fileSize(file.size)}</li>`).join("")
    : "<li>No attachments / Sin archivos adjuntos</li>";
  const photoEvidence = (incident.files || [])
    .filter((file) => String(file.mime || "").startsWith("image/"))
    .map((file, index) => `<figure><img src="${file.dataUrl}" alt="Evidence ${index + 1}" /><figcaption>${escapeHtml(file.name)}</figcaption></figure>`)
    .join("");
  const statusHistory = incident.statusHistory?.length
    ? incident.statusHistory.map((entry) => `<li>${escapeHtml(entry.at)} · ${escapeHtml(entry.from)} to ${escapeHtml(entry.to)} · ${escapeHtml(entry.by)}</li>`).join("")
    : "<li>No status changes / Sin cambios de estado</li>";
  const box = (en, es, value, className = "box") => `<div class="${className}"><strong>${escapeHtml(en)} / ${escapeHtml(es)}</strong><div>${escapeHtml(value || "")}</div></div>`;
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(incident.recordNumber)} - ${escapeHtml(incident.employee)}</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, sans-serif; margin: 24px; color: #0b1828; }
          header { border-bottom: 3px solid #0b1828; padding-bottom: 12px; margin-bottom: 16px; }
          h1 { margin: 0; font-size: 25px; }
          h2 { margin: 20px 0 8px; font-size: 15px; text-transform: uppercase; }
          p, li, div { font-size: 12px; line-height: 1.42; }
          .subtitle { margin: 5px 0 0; color: #53606a; font-weight: 700; }
          .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
          .box { border: 1px solid #9aa5ad; padding: 9px; min-height: 52px; }
          .box strong { display: block; margin-bottom: 5px; font-size: 10px; text-transform: uppercase; }
          .narrative { grid-column: 1 / -1; min-height: 78px; white-space: pre-wrap; }
          .notice { border: 1px solid #c68716; background: #fff5d8; padding: 9px; margin: 12px 0; }
          .signatures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 18px; margin-top: 28px; }
          .signature { min-height: 62px; border-bottom: 1px solid #0b1828; display: flex; align-items: end; justify-content: space-between; gap: 8px; padding-bottom: 4px; }
          .signature span { font-size: 10px; font-weight: 700; }
          .photos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
          figure { margin: 0; break-inside: avoid; }
          figure img { display: block; max-width: 100%; max-height: 420px; margin: 0 auto; object-fit: contain; }
          figcaption { margin-top: 4px; color: #53606a; text-align: center; }
          @media print { body { margin: 14px; } .photos figure { break-inside: avoid; } }
        </style>
      </head>
      <body>
        <header>
          <h1>Employee Incident Record / Registro de incidente del empleado</h1>
          <p class="subtitle">${escapeHtml(incident.recordNumber)} · ${escapeHtml(employeeIncidentStatusLabels[incident.status] || incident.status)} · ${escapeHtml(areaLabel)}</p>
        </header>
        <div class="notice">This document records reported or observed facts and follow-up. Signatures acknowledge receipt and discussion; they do not necessarily indicate agreement.<br><strong>Este documento registra hechos reportados u observados y el seguimiento. Las firmas confirman recibo y conversacion; no necesariamente indican acuerdo.</strong></div>
        <div class="grid">
          ${box("Employee", "Empleado", incident.employee)}
          ${box("Incident date and time", "Fecha y hora del incidente", `${incident.date || ""} ${incident.time || ""}`.trim())}
          ${box("Location", "Ubicacion", incident.location)}
          ${box("Category", "Categoria", employeeIncidentOptionLabel(incident.category, employeeIncidentCategories))}
          ${box("Machine / equipment", "Maquina / equipo", incident.equipment)}
          ${box("SOP, rule, or policy", "SOP, regla o politica", incident.sopReference)}
          ${box("Observed facts", "Hechos observados", incident.facts, "box narrative")}
          ${box("Immediate response", "Respuesta inmediata", incident.immediateAction, "box narrative")}
          ${box("Employee statement", "Declaracion del empleado", incident.employeeStatement, "box narrative")}
          ${box("Witnesses and statements", "Testigos y declaraciones", incident.witnesses, "box narrative")}
          ${box("Corrective action / retraining", "Accion correctiva / reentrenamiento", incident.correctiveAction, "box narrative")}
          ${box("Recommended action", "Accion recomendada", employeeIncidentOptionLabel(incident.recommendedAction, employeeIncidentActions))}
          ${box("Follow-up date", "Fecha de seguimiento", incident.followUpDate)}
          ${box("Supervisor", "Supervisor", incident.supervisor)}
          ${box("Safety Director", "Director de seguridad", incident.safetyDirector)}
        </div>
        <h2>Attachments / Archivos adjuntos</h2>
        <ul>${attachmentList}</ul>
        ${photoEvidence ? `<h2>Photo evidence / Evidencia fotografica</h2><div class="photos">${photoEvidence}</div>` : ""}
        <h2>Status history / Historial de estado</h2>
        <ul>${statusHistory}</ul>
        <p>Created by / Creado por: <strong>${escapeHtml(incident.createdBy || "")}</strong> (${escapeHtml(incident.createdRole || "")}) · ${escapeHtml(incident.createdAt || "")}</p>
        <h2>Acknowledgments / Firmas de recibido</h2>
        <div class="signatures">
          <div class="signature"><span>Employee signature / Firma del empleado</span><span>Date / Fecha</span></div>
          <div class="signature"><span>Witness signature / Firma del testigo</span><span>Date / Fecha</span></div>
          <div class="signature"><span>Supervisor signature / Firma del supervisor</span><span>Date / Fecha</span></div>
          <div class="signature"><span>Safety Director signature / Firma del Director de seguridad</span><span>Date / Fecha</span></div>
        </div>
        <script>window.addEventListener("load", () => setTimeout(() => window.print(), 250));<\/script>
      </body>
    </html>
  `);
  win.document.close();
}

function addQualityBendRow() {
  const tbody = $("qcBendRows");
  if (!tbody) return;
  const index = tbody.querySelectorAll("tr").length;
  const letter = qcBendLetters[index] || `Size ${index + 1}`;
  tbody.insertAdjacentHTML("beforeend", `
    <tr>
      <td><input data-qc-bend="label" value="${letter}" /></td>
      <td><input data-qc-bend="card" placeholder="Size on card" /></td>
      <td><input data-qc-bend="actual" placeholder="Actual size" /></td>
    </tr>
  `);
}

function collectQualityBends() {
  return Array.from(document.querySelectorAll("#qcBendRows tr"))
    .map((row) => {
      const label = row.querySelector('[data-qc-bend="label"]')?.value.trim() || "";
      const cardSize = row.querySelector('[data-qc-bend="card"]')?.value.trim() || "";
      const actualSize = row.querySelector('[data-qc-bend="actual"]')?.value.trim() || "";
      return { label, cardSize, actualSize };
    })
    .filter((bend) => bend.label || bend.cardSize || bend.actualSize);
}

function saveQualityCheck() {
  if (!canUseQualityControl()) return showToast("QUALITY, Admin, or Management access required");
  const areaId = $("qcAreaSelect")?.value || state.selectedQualityArea || state.selectedArea;
  const jobCode = $("qcJobCode")?.value.trim() || "";
  if (!jobCode) return showToast("Enter the job control code");
  const cardCode = $("qcCardCode")?.value.trim() || "";
  if (!cardCode) return showToast("Enter the card number");
  const record = {
    id: `qc-${Date.now()}`,
    area: areaId,
    jobId: "",
    jobCode,
    cardCode,
    operator: $("qcOperator")?.value.trim() || "",
    machineType: $("qcMachine")?.value || "",
    bends: collectQualityBends(),
    result: $("qcResult")?.value || "Pass",
    notes: $("qcNotes")?.value.trim() || "",
    createdAt: timestamp(),
    createdBy: actorName()
  };
  state.qualityChecks.unshift(record);
  state.selectedQualityArea = areaId;
  state.selectedQualityJob = "";
  logActivity("Quality control check saved", { area: areaId, field: `${jobCode} · ${cardCode}`, to: record.result });
  saveState();
  render();
  showToast("QC check saved");
}

function bindAccidentReportEdit() {
  document.querySelectorAll("[data-edit-accident]").forEach((button) => {
    button.addEventListener("click", () => {
      const report = editableAccidentReport(button.dataset.editAccident);
      if (!report) return;
      if (currentAccidentReportEdit() && !confirm("Discard unsaved edits? / Desechar cambios sin guardar?")) return;
      accidentReportEdit = { id: report.id, company: state.companyCode, user: state.auth?.uid };
      if (state.activeTab === "safetyCases") changeTab("safety");
      else render();
      $("safetyLocation")?.focus();
    });
  });
  $("cancelAccidentEdit")?.addEventListener("click", () => {
    accidentReportEdit = null;
    render();
  });
  const report = currentAccidentReportEdit();
  if (!report) return;
  const accident = report.accident || {};
  const employeeSelect = $("accidentEmployee");
  const employee = accident.employee || "";
  const listedEmployee = Array.from(employeeSelect?.options || []).some((option) => option.value === employee);
  const values = {
    safetyLocation: report.location || accident.location || "",
    safetyDate: report.date,
    safetyNotes: report.notes,
    accidentEmployee: listedEmployee ? employee : "",
    accidentManualEmployee: listedEmployee ? "" : employee,
    accidentSex: accident.sex,
    accidentTime: accident.time,
    accidentDepartment: accident.department ?? areas[report.area]?.label,
    accidentLocation: accident.location,
    accidentOtherPeople: accident.otherPeople,
    accidentStatus: accident.status || report.status || "Draft",
    accidentBodyParts: accident.bodyParts,
    accidentTreatment: accident.treatment,
    accidentWhatHappened: accident.whatHappened,
    accidentCause: accident.cause,
    accidentCorrectiveAction: accident.correctiveAction,
    accidentWitnesses: accident.witnesses
  };
  Object.entries(values).forEach(([id, value]) => { if ($(id)) $(id).value = value ?? ""; });
  if (!$("accidentStatus")?.value && $("accidentStatus")) $("accidentStatus").value = "Draft";
  document.querySelectorAll("[data-accident-yn]").forEach((input) => {
    input.value = accident.yesNo?.[input.dataset.accidentYn] || "N/A";
  });
  document.querySelectorAll("[data-accident-injury]").forEach((input) => {
    input.checked = (accident.injuryTypes || []).includes(input.dataset.accidentInjury);
  });
  document.querySelectorAll("[data-accident-body-region]").forEach((button) => {
    button.setAttribute("aria-pressed", String((accident.bodyPartSelections || []).includes(button.dataset.accidentBodyRegion)));
  });
}

async function addSafetyFormRecord() {
  if (!canManageSafetyForms()) return;
  const editing = currentAccidentReportEdit();
  const company = state.companyCode;
  const user = state.auth?.uid;
  const areaId = state.selectedArea;
  const location = $("safetyLocation")?.value.trim() || "";
  if (!location) return showToast("Enter a location or GPS coordinate");
  const type = $("safetyTypeSelect")?.value || "JHA";
  const accident = type === "Accident Report" ? collectAccidentReportData(location) : null;
  if (type === "Accident Report" && !accident.employee) return showToast("Choose or type the injured employee");
  const record = {
    id: `safety-${Date.now()}`,
    area: state.selectedArea,
    jobId: "",
    location,
    type,
    date: $("safetyDate")?.value || dateInputValue(state.selectedWeek, state.selectedWeek),
    notes: $("safetyNotes")?.value.trim() || "",
    accident,
    createdAt: timestamp(),
    createdBy: actorName(),
    status: accident?.status || "Saved"
  };
  const saveButton = $("addSafetyForm");
  if (saveButton) saveButton.disabled = true;
  try {
    const files = await filesToStoredAttachments($("safetyFiles")?.files);
    if (!files || state.companyCode !== company || state.auth?.uid !== user || state.selectedArea !== areaId || !canManageSafetyForms()) return;
    if (editing) {
      if (currentAccidentReportEdit() !== editing) return showToast("Report changed. Reopen it before saving / Vuelva a abrir el reporte antes de guardar");
      const index = state.safetyForms.indexOf(editing);
      state.safetyForms[index] = {
        ...editing,
        location: record.location,
        date: record.date,
        notes: record.notes,
        accident: { ...editing.accident, ...accident },
        status: record.status,
        files: [...(editing.files || []), ...files]
      };
      setLastEdited(state.safetyForms[index], "Incident report edited");
      accidentReportEdit = null;
    } else {
      state.safetyForms.unshift({ ...record, files });
    }
    state.selectedSafetyFormType = record.type;
    logActivity(editing ? "Incident report edited" : record.type === "Accident Report" ? "Incident report saved" : "Safety record saved", {
      area: state.selectedArea,
      location,
      field: safetyIncidentLabel(record),
      recordId: editing?.id || record.id,
      employee: accident?.employee || ""
    });
    saveState();
    render();
    showToast(editing ? "Incident report updated / Reporte actualizado" : record.type === "Accident Report" ? "Incident report saved" : "Safety record saved");
  } finally {
    if (saveButton) saveButton.disabled = false;
  }
}

function useSafetyGpsLocation() {
  if (!navigator.geolocation) {
    showToast("GPS is not available on this device");
    return;
  }
  navigator.geolocation.getCurrentPosition((position) => {
    const { latitude, longitude, accuracy } = position.coords;
    const value = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}${accuracy ? ` (accuracy ${Math.round(accuracy)} m)` : ""}`;
    if ($("safetyLocation")) $("safetyLocation").value = value;
    if ($("accidentLocation") && !$("accidentLocation").value.trim()) $("accidentLocation").value = value;
    $("safetyLocation")?.dispatchEvent(new Event("input", { bubbles: true }));
    showToast("GPS location added");
  }, () => {
    showToast("GPS permission was denied or unavailable");
  }, {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 60000
  });
}

function collectAccidentReportData(defaultLocation = "") {
  const yesNo = {};
  document.querySelectorAll("[data-accident-yn]").forEach((input) => {
    yesNo[input.dataset.accidentYn] = input.value || "N/A";
  });
  const injuryTypes = [...document.querySelectorAll("[data-accident-injury]:checked")].map((input) => input.dataset.accidentInjury);
  const bodyPartSelections = [...new Set([...document.querySelectorAll('[data-accident-body-region][aria-pressed="true"]')].map((button) => button.dataset.accidentBodyRegion))];
  const employee = $("accidentManualEmployee")?.value.trim() || $("accidentEmployee")?.value || "";
  return {
    employee,
    sex: $("accidentSex")?.value || "",
    time: $("accidentTime")?.value || "",
    department: $("accidentDepartment")?.value.trim() || "",
    location: $("accidentLocation")?.value.trim() || defaultLocation,
    otherPeople: $("accidentOtherPeople")?.value.trim() || "",
    status: $("accidentStatus")?.value || "Draft",
    yesNo,
    injuryTypes,
    bodyPartSelections,
    bodyParts: $("accidentBodyParts")?.value.trim() || "",
    treatment: $("accidentTreatment")?.value.trim() || "",
    whatHappened: $("accidentWhatHappened")?.value.trim() || "",
    cause: $("accidentCause")?.value.trim() || "",
    correctiveAction: $("accidentCorrectiveAction")?.value.trim() || "",
    witnesses: $("accidentWitnesses")?.value.trim() || ""
  };
}

function bindAccidentBodySelector() {
  const buttons = [...document.querySelectorAll("[data-accident-body-region]")];
  if (!buttons.length) return;
  const updateSummary = () => {
    const selected = [...new Set(buttons.filter((button) => button.getAttribute("aria-pressed") === "true").map((button) => button.dataset.accidentBodyRegion))];
    const summary = $("accidentBodySelectionSummary");
    if (!summary) return;
    summary.innerHTML = selected.length
      ? `<strong>${selected.length} selected<span class="es">${selected.length} seleccionadas</span></strong><div class="accident-body-selection-tags">${selected.map((key) => { const [en, es] = accidentBodyPartLabel(key); return `<span class="tag">${escapeHtml(en)}<small>${escapeHtml(es)}</small></span>`; }).join("")}</div>`
      : `<strong>No body parts selected<span class="es">No hay partes seleccionadas</span></strong>`;
  };
  buttons.forEach((button) => button.addEventListener("click", () => {
    const key = button.dataset.accidentBodyRegion;
    const selected = button.getAttribute("aria-pressed") !== "true";
    buttons.filter((entry) => entry.dataset.accidentBodyRegion === key).forEach((entry) => entry.setAttribute("aria-pressed", String(selected)));
    updateSummary();
  }));
  $("clearAccidentBodyParts")?.addEventListener("click", () => {
    buttons.forEach((button) => button.setAttribute("aria-pressed", "false"));
    updateSummary();
  });
  updateSummary();
}

function setAllShopInspectionRatings(value) {
  document.querySelectorAll(`[data-shop-rating][value="${value}"]`).forEach((input) => { input.checked = true; });
}

function updateShopInspectionTemplate(templateId) {
  const template = window.ShopInspections?.templateById(templateId);
  if (!template || !template.departments.includes(state.selectedArea)) return;
  state.selectedShopInspectionTemplate = template.id;
  if ($("shopInspectionTemplate")) $("shopInspectionTemplate").value = template.id;
  if ($("shopInspectionQuestionRows")) $("shopInspectionQuestionRows").innerHTML = renderShopInspectionQuestionRows(template);
  if ($("shopInspectionFrequency")) $("shopInspectionFrequency").textContent = template.frequency;
  persistLocalState();
}

function handleShopInspectionFileSelection(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > MAX_DEMO_DOCUMENT_BYTES) {
    showToast(`${file.name} is over the 25 MB limit`);
    event.target.value = "";
    return;
  }
  const inferred = window.ShopInspections?.inferTemplate(file.name, state.selectedArea);
  if (inferred) updateShopInspectionTemplate(inferred);
  const template = selectedShopInspectionTemplate();
  showToast(`${template?.en || "Inspection form"} suggested. Verify every rating before saving.`);
}

function bindShopInspectionEvents() {
  if ($("shopInspectionEquipment")) window.ShopInspections.bindMachinePicker($("shopInspectionEquipment"), state.companyCode, () => state.selectedArea);
  if ($("shopInspectionFrom")) $("shopInspectionFrom").addEventListener("change", (event) => { state.shopInspectionFrom = event.target.value; saveState(); render(); });
  if ($("shopInspectionTo")) $("shopInspectionTo").addEventListener("change", (event) => { state.shopInspectionTo = event.target.value; saveState(); render(); });
  if ($("shopInspectionFilterTemplate")) $("shopInspectionFilterTemplate").addEventListener("change", (event) => { state.shopInspectionFilterTemplate = event.target.value; saveState(); render(); });
  if ($("shopInspectionTemplate")) $("shopInspectionTemplate").addEventListener("change", (event) => updateShopInspectionTemplate(event.target.value));
  if ($("shopInspectionFile")) $("shopInspectionFile").addEventListener("change", handleShopInspectionFileSelection);
  if ($("shopMarkAllOk")) $("shopMarkAllOk").addEventListener("click", () => setAllShopInspectionRatings("2"));
  if ($("shopMarkAllNa")) $("shopMarkAllNa").addEventListener("click", () => setAllShopInspectionRatings("N/A"));
  if ($("saveShopInspection")) $("saveShopInspection").addEventListener("click", saveShopInspectionRecord);
  if ($("exportShopInspectionCsv")) $("exportShopInspectionCsv").addEventListener("click", exportShopInspectionCsv);
  if ($("printShopInspectionDashboard")) $("printShopInspectionDashboard").addEventListener("click", printShopInspectionDashboard);
  document.querySelectorAll("[data-shop-file]").forEach((button) => button.addEventListener("click", () => openRecordFile("shopInspections", button.dataset.shopFile, button.dataset.fileId)));
  document.querySelectorAll("[data-print-shop-inspection]").forEach((button) => button.addEventListener("click", () => printShopInspectionRecord(button.dataset.printShopInspection)));
  document.querySelectorAll("[data-shop-inspection-csv]").forEach((button) => button.addEventListener("click", () => exportShopInspectionRecordCsv(button.dataset.shopInspectionCsv)));
  document.querySelectorAll("[data-delete-shop-inspection]").forEach((button) => button.addEventListener("click", () => deleteShopInspectionRecord(button.dataset.deleteShopInspection)));
  document.querySelectorAll("[data-shop-action-status]").forEach((select) => select.addEventListener("change", () => updateShopInspectionActionStatus(select.dataset.shopActionStatus, select.value)));
}

async function saveShopInspectionRecord() {
  if (!["Admin", "Safety", "Quality"].includes(state.selectedRole)) return showToast("Safety, Quality, or Admin access required");
  const template = window.ShopInspections?.templateById($("shopInspectionTemplate")?.value);
  if (!template || !template.departments.includes(state.selectedArea)) return showToast("Choose an inspection template");
  const operator = $("shopInspectionOperator")?.value.trim() || "";
  const equipmentId = $("shopInspectionEquipment")?.value.trim() || "";
  const date = $("shopInspectionDate")?.value || "";
  if (!operator || !equipmentId || !date) return showToast("Operator, equipment ID, and inspection date are required");
  const selectedFile = $("shopInspectionFile")?.files?.[0];
  if (!selectedFile) return showToast("Upload the completed PDF or photo before saving");
  const ratings = {};
  template.items.forEach((entry, index) => {
    ratings[index] = document.querySelector(`[data-shop-rating="${index}"]:checked`)?.value || "N/A";
  });
  const values = Object.values(ratings);
  if (!values.some((value) => value !== "N/A")) return showToast("Verify the marked circles; at least one applicable rating is required");
  const correctiveActionRequired = values.some((value) => value === "0" || value === "1");
  const finding = $("shopInspectionFinding")?.value.trim() || "";
  const correctiveAction = $("shopInspectionAction")?.value.trim() || "";
  if (correctiveActionRequired && (!finding || !correctiveAction)) return showToast("Every 0 or 1 requires a deficiency description and corrective action");
  let actionStatus = $("shopInspectionActionStatus")?.value || "Not required";
  if (correctiveActionRequired && actionStatus === "Not required") actionStatus = "Open";
  if (!correctiveActionRequired) actionStatus = "Not required";
  const files = await filesToStoredAttachments([selectedFile]);
  if (!files) return;
  const record = {
    id: `shop-inspection-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    area: state.selectedArea,
    templateId: template.id,
    templateName: template.en,
    operator,
    phone: $("shopInspectionPhone")?.value.trim() || "",
    shift: $("shopInspectionShift")?.value || "Day",
    equipmentId,
    date,
    time: $("shopInspectionTime")?.value || "",
    supervisor: $("shopInspectionSupervisor")?.value.trim() || "",
    supervisorDate: $("shopInspectionSupervisorDate")?.value || "",
    ratings,
    finding,
    correctiveAction,
    correctiveActionRequired,
    actionStatus,
    notes: $("shopInspectionNotes")?.value.trim() || "",
    files,
    extractionStatus: "Human verified",
    createdBy: actorName(),
    createdRole: actorRole(),
    createdAt: timestamp(),
    createdIso: new Date().toISOString()
  };
  state.shopInspections.unshift(record);
  logActivity("Shop inspection verified", { area: record.area, field: template.en, job: equipmentId, to: actionStatus });
  saveState();
  render();
  showToast(`${template.en} saved and included in KPIs`);
}

function updateShopInspectionActionStatus(recordId, status) {
  const record = state.shopInspections?.find((entry) => entry.id === recordId);
  if (!record || !shopInspectionActionStatuses.includes(status)) return;
  const previous = record.actionStatus;
  record.actionStatus = status;
  record.actionUpdatedAt = timestamp();
  record.actionUpdatedBy = actorName();
  logActivity("Shop inspection action updated", { area: record.area, field: record.equipmentId, from: previous, to: status });
  saveState();
  render();
}

function deleteShopInspectionRecord(recordId) {
  const record = state.shopInspections?.find((entry) => entry.id === recordId);
  if (!record || !confirm(`Delete the verified ${record.templateName || "inspection"} record for ${record.equipmentId}?`)) return;
  state.shopInspections = state.shopInspections.filter((entry) => entry.id !== recordId);
  logActivity("Shop inspection deleted", { area: record.area, field: record.templateName, job: record.equipmentId });
  saveState();
  render();
  showToast("Inspection record deleted");
}

function shopInspectionFilteredRecords() {
  return window.ShopInspections.dashboard(state.shopInspections || [], shopInspectionFilters()).records.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function exportShopInspectionCsv() {
  const records = shopInspectionFilteredRecords();
  if (!records.length) return showToast("No inspections in the selected range");
  const rows = [["Department", "Date", "Time", "Shift", "Inspection", "Equipment ID", "Operator", "Item #", "Inspection item", "Rating", "Finding", "Corrective action", "Action status", "Supervisor", "Verified by"]];
  records.forEach((record) => {
    const template = window.ShopInspections.templateById(record.templateId);
    (template?.items || []).forEach((entry, index) => rows.push([areas[record.area]?.label || record.area, record.date, record.time, record.shift, template.en, record.equipmentId, record.operator, index + 1, entry.en, record.ratings?.[index] ?? "N/A", record.finding, record.correctiveAction, record.actionStatus, record.supervisor, record.createdBy]));
  });
  downloadFile(`CrewForge-${state.selectedArea}-shop-inspections-${localDateInputValue()}.csv`, rows.map((row) => row.map(csvCell).join(",")).join("\n"));
}

function shopInspectionResultRows(record, template) {
  if (!template) {
    return Object.entries(record.ratings || {}).map(([index, rating]) => [Number(index) + 1, "", "", rating ?? "N/A"]);
  }
  return template.items.map((item, index) => [index + 1, item.en, item.es, record.ratings?.[index] ?? "N/A"]);
}

function exportShopInspectionRecordCsv(id) {
  const original = state.shopInspections?.find((entry) => entry.id === id && entry.area === state.selectedArea);
  if (!original) return;
  const record = original.templateId==="skids-walkthrough" ? original : {...original,
    finding:exportEnglishNote(original.finding), correctiveAction:exportEnglishNote(original.correctiveAction), notes:exportEnglishNote(original.notes)};
  const template = window.ShopInspections.templateById(record.templateId);
  const results = shopInspectionResultRows(record, template);
  const meta = [record.id, areas[record.area]?.label || record.area, record.date, record.time, record.shift,
    template?.en || record.templateName || "Shop Inspection", record.equipmentId, record.operator,
    record.phone, record.createdBy, record.finding, record.correctiveAction, record.actionStatus,
    record.supervisor, record.supervisorDate, record.notes, record.files?.map((file) => file.name).join("; ")];
  downloadSafetyCsv("shop-inspection", record.id, record.date,
    ["Record ID", "Department", "Date", "Time", "Shift", "Inspection", "Equipment ID", "Operator", "Phone",
      "Verified by", "Finding", "Corrective action", "Action status", "Supervisor", "Supervisor date", "Notes",
      "Attachments", "Item #", "Inspection item", "Inspection item (Spanish)", "Rating"],
    (results.length ? results : [[null, null, null, null]]).map((row) => [...meta, ...row]));
}

function shopInspectionPrintStyles() {
  return `@page{size:letter portrait;margin:.45in}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Arial,sans-serif;color:#101b2b;margin:0}header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #b88618;padding-bottom:10px;margin-bottom:14px}header img{width:120px;max-height:55px;object-fit:contain}h1{margin:0;font-size:22px}h2{font-size:15px;margin:16px 0 7px}p,td,th{font-size:9px;line-height:1.3}.meta,.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:10px 0}.box{border:1px solid #98a2ab;padding:8px;min-height:42px}.box span{display:block;font-size:7px;text-transform:uppercase;color:#59636d}.box strong{font-size:14px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #aab2b9;padding:5px;text-align:left;vertical-align:top}th{background:#163651;color:white}tr:nth-child(even) td{background:#f2f4f5}.unsafe{color:#b42318;font-weight:bold}.deficient{color:#9a6700;font-weight:bold}.page-break{page-break-before:always}.sign{margin-top:24px;border-top:1px solid #111;padding-top:4px;width:45%}`;
}

function printShopInspectionRecord(recordId) {
  const original = state.shopInspections?.find((entry) => entry.id === recordId && entry.area === state.selectedArea);
  if (!original) return;
  const record = original.templateId==="skids-walkthrough" ? original : {...original,
    finding:exportEnglishNote(original.finding), correctiveAction:exportEnglishNote(original.correctiveAction), notes:exportEnglishNote(original.notes)};
  const template = window.ShopInspections.templateById(record.templateId);
  if (!template) return printSafetyExport(record.templateName || "Shop Inspection",
    [["Date", record.date], ["Equipment", record.equipmentId], ["Operator", record.operator],
      ["Finding", record.finding], ["Corrective action", record.correctiveAction], ["Notes", record.notes]],
    ["Item #", "Item", "Item (Spanish)", "Rating"], shopInspectionResultRows(record, template));
  const metrics = window.ShopInspections.recordMetrics(record);
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to print this inspection");
  const brand = currentCompanyPrintBrand();
  const logo = new URL(brand.logo, window.location.href).href;
  const rows = shopInspectionResultRows(record, template).map(([number, en, es, rating]) => {
    const cls = rating === "0" ? "unsafe" : rating === "1" ? "deficient" : "";
    return `<tr><td>${number}</td><td>${escapeHtml(en)}<small style="display:block">${escapeHtml(es)}</small></td><td class="${cls}">${escapeHtml(rating)}</td></tr>`;
  }).join("");
  win.document.write(`<!doctype html><html><head><title>${escapeHtml(template.en)} - ${escapeHtml(record.equipmentId)}</title><style>${shopInspectionPrintStyles()}</style></head><body><header><div><h1>${escapeHtml(template.en)}</h1><p>${escapeHtml(template.es)} · ${escapeHtml(areas[record.area]?.label || "")}</p></div><img src="${escapeHtml(logo)}" alt="${escapeHtml(brand.name)} logo"></header><div class="meta"><div class="box"><span>Date / Fecha</span><strong>${escapeHtml(record.date)}</strong><br>${escapeHtml(record.time || "")}</div><div class="box"><span>Equipment / Equipo</span><strong>${escapeHtml(record.equipmentId)}</strong></div><div class="box"><span>Operator / Operador</span><strong>${escapeHtml(record.operator)}</strong></div><div class="box"><span>Shift / Turno</span><strong>${escapeHtml(record.shift)}</strong></div></div><div class="metrics"><div class="box"><span>Score / Puntuacion</span><strong>${metrics.score}%</strong></div><div class="box"><span>Unsafe / Inseguro</span><strong>${metrics.unsafe}</strong></div><div class="box"><span>Deficient / Deficiente</span><strong>${metrics.deficient}</strong></div><div class="box"><span>Action / Accion</span><strong>${escapeHtml(record.actionStatus)}</strong></div></div><table><thead><tr><th>#</th><th>Inspection item / Elemento</th><th>Rating / Calificacion</th></tr></thead><tbody>${rows}</tbody></table><h2>Finding / Hallazgo</h2><p>${escapeHtml(record.finding || "None / Ninguno")}</p><h2>Corrective action / Accion correctiva</h2><p>${escapeHtml(record.correctiveAction || "None / Ninguna")}</p><h2>Notes / Notas</h2><p>${escapeHtml(record.notes || "")}</p><div class="sign">Supervisor review / Revision: ${escapeHtml(record.supervisor || "")} · ${escapeHtml(record.supervisorDate || "")}</div><script>window.addEventListener("load",()=>setTimeout(()=>window.print(),250));<\/script></body></html>`);
  win.document.close();
}

function printShopInspectionDashboard() {
  const records = shopInspectionFilteredRecords();
  if (!records.length) return showToast("No inspections in the selected range");
  const summary = window.ShopInspections.dashboard(records, { area: state.selectedArea });
  const brand = currentCompanyPrintBrand();
  const logo = new URL(brand.logo, window.location.href).href;
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to print the KPI report");
  const recordRows = records.map((record) => { const template = window.ShopInspections.templateById(record.templateId); const metrics = window.ShopInspections.recordMetrics(record); return `<tr><td>${escapeHtml(record.date)}</td><td>${escapeHtml(template?.en || record.templateName)}</td><td>${escapeHtml(record.equipmentId)}</td><td>${escapeHtml(record.shift)}</td><td>${metrics.score}%</td><td>${metrics.unsafe}</td><td>${metrics.deficient}</td><td>${escapeHtml(record.actionStatus)}</td></tr>`; }).join("");
  win.document.write(`<!doctype html><html><head><title>Shop Inspection KPI Report</title><style>${shopInspectionPrintStyles()}</style></head><body><header><div><h1>Shop Inspection KPI Report</h1><p>${escapeHtml(area().label)} · ${escapeHtml(state.shopInspectionFrom || "All dates")} through ${escapeHtml(state.shopInspectionTo || localDateInputValue())}</p></div><img src="${escapeHtml(logo)}" alt="${escapeHtml(brand.name)} logo"></header><div class="metrics"><div class="box"><span>Inspections</span><strong>${summary.inspections}</strong></div><div class="box"><span>Condition score</span><strong>${summary.score}%</strong></div><div class="box"><span>Unsafe ratings</span><strong>${summary.unsafe}</strong></div><div class="box"><span>Open actions</span><strong>${summary.openActions}</strong></div></div><table><thead><tr><th>Date</th><th>Inspection</th><th>Equipment</th><th>Shift</th><th>Score</th><th>0</th><th>1</th><th>Action</th></tr></thead><tbody>${recordRows}</tbody></table><p>Scores exclude N/A responses. Every uploaded form was verified by a CrewForge user before inclusion.</p><script>window.addEventListener("load",()=>setTimeout(()=>window.print(),250));<\/script></body></html>`);
  win.document.close();
}

async function saveFieldAuditRecord() {
  if (state.selectedArea !== "rebarInstall" || !["Admin", "Quality", "Safety"].includes(state.selectedRole)) return;
  const companyCode = state.companyCode;
  const userId = state.auth?.uid;
  const jobId = $("auditJobSelect")?.value;
  const job = state.jobs.find((entry) => entry.id === jobId);
  if (!job) return showToast("Choose a job first");
  const auditType = activeFieldAuditType();
  const checks = {};
  document.querySelectorAll("[data-audit-check]").forEach((input) => {
    checks[input.dataset.auditCheck] = input.value || "N/A";
  });
  const responses = {};
  if (auditType.id === fieldAuditTypes.reliableRebarGeneral.id) {
    for (const item of reliableRebarSafetyInspectionChecks) {
      const answer = document.querySelector(`[data-reliable-audit-answer="${item.code}"]:checked`)?.value || "N/A";
      const finding = document.querySelector(`[data-reliable-audit-finding="${item.code}"]`)?.value.trim() || "";
      const action = document.querySelector(`[data-reliable-audit-action="${item.code}"]`)?.value.trim() || "";
      if (answer === "Needs Improvement" && (!finding || !action)) {
        return showToast(`${item.code} needs a finding and corrective action`);
      }
      if (finding && !action) return showToast(`${item.code} needs a corrective action for the finding`);
      responses[item.code] = { answer, finding, action };
    }
    if (!$("auditInspectorCompany")?.value.trim() || !$("auditLocation")?.value.trim()) {
      return showToast("Inspector company and inspection location are required");
    }
    if (!signaturePadHasInk("auditSignaturePad")) return showToast("Inspector signature is required");
  }
  const files = await filesToStoredAttachments($("auditFiles")?.files);
  if (!files || state.selectedArea !== "rebarInstall" || state.companyCode !== companyCode || state.auth?.uid !== userId) return;
  const summary = auditType.id === fieldAuditTypes.reliableRebarGeneral.id ? reliableRebarAuditSummary(responses) : auditStatusSummary(checks);
  const record = {
    id: `audit-${Date.now()}`,
    area: state.selectedArea,
    jobId,
    auditType: auditType.id,
    templateName: auditType.id === fieldAuditTypes.reliableRebarGeneral.id ? "Reliable Rebar General Safety Inspection" : auditType.label,
    date: $("auditDate")?.value || dateInputValue(state.selectedWeek, state.selectedWeek),
    time: $("auditTime")?.value || "",
    createdBy: $("auditUser")?.value.trim() || actorName(),
    checks,
    responses,
    inspectorCompany: $("auditInspectorCompany")?.value.trim() || "",
    location: $("auditLocation")?.value.trim() || "",
    attendees: $("auditAttendees")?.value.trim() || "",
    signature: signaturePadHasInk("auditSignaturePad") ? $("auditSignaturePad").toDataURL("image/png") : "",
    notes: $("auditNotes")?.value.trim() || "",
    files,
    createdAt: timestamp(),
    status: "Saved"
  };
  state.fieldAudits.unshift(record);
  state.selectedAuditJob = jobId;
  const summaryText = auditType.id === fieldAuditTypes.reliableRebarGeneral.id
    ? `${summary.meets} Meets / ${summary.needsImprovement} Needs Improvement / ${summary.na} N/A`
    : `${summary.yes} Yes / ${summary.no} No / ${summary.na} N/A`;
  logActivity("Field audit saved", { area: state.selectedArea, job: job.name, field: `${auditType.label}: ${summaryText}` });
  saveState();
  render();
  showToast("Field audit saved");
}

function fieldAuditResultRows(audit) {
  if (audit.auditType === fieldAuditTypes.reliableRebarGeneral.id) {
    return reliableRebarSafetyInspectionChecks.map(({ code, en, es }) => {
      const response = audit.responses?.[code];
      return [code, en, es, response?.answer || "N/A", response?.finding || "", response?.action || ""];
    });
  }
  return fieldAuditChecks.map(([code, en, es]) => [code, en, es, auditCheckValue(audit.checks?.[code]), "", ""]);
}

function exportFieldAuditCsv(id) {
  const audit = state.fieldAudits.find((entry) => entry.id === id && entry.area === state.selectedArea);
  if (!audit) return;
  const metadata = [audit.id, audit.templateName || "Quick Field Audit", areas[audit.area]?.label || audit.area,
    jobName(audit.jobId), audit.location, audit.date, audit.time, audit.createdBy, audit.inspectorCompany,
    audit.attendees, audit.notes, audit.files?.map((file) => file.name).join("; ")];
  downloadSafetyCsv("field-audit", audit.id, audit.date,
    ["Record ID", "Audit", "Department", "Job", "Location", "Date", "Time", "Inspector", "Inspector company",
      "Attendees", "Notes", "Attachments", "Item ID", "Question", "Question (Spanish)", "Response", "Finding", "Corrective action"],
    fieldAuditResultRows(audit).map((row) => [...metadata, ...row]));
}

function printFieldAudit(recordId) {
  const audit = state.fieldAudits.find((entry) => entry.id === recordId && entry.area === state.selectedArea);
  if (!audit) return;
  if (audit.auditType !== fieldAuditTypes.reliableRebarGeneral.id) {
    return printSafetyExport(audit.templateName || "Quick Field Audit",
      [["Job", jobName(audit.jobId)], ["Date", audit.date], ["Inspector", audit.createdBy], ["Notes", audit.notes],
        ["Attachments", audit.files?.map((file) => file.name).join(", ")]],
      ["Checklist item", "Response"], fieldAuditResultRows(audit).map(([, en, es, answer]) => [`${en}\n${es}`, answer]));
  }
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to print this audit");
  const companyBrand = currentCompanyPrintBrand();
  const logoUrl = new URL(companyBrand.logo, window.location.href).href;
  const findingsCount = reliableRebarSafetyInspectionChecks.filter((item) => audit.responses?.[item.code]?.finding).length;
  const actionsCount = reliableRebarSafetyInspectionChecks.filter((item) => audit.responses?.[item.code]?.action).length;
  const answerMarks = (answer) => [
    ["Meets Expectations", "Meets", "meets"],
    ["Needs Improvement", "Improve", "improve"],
    ["N/A", "N/A", "na"]
  ].map(([value, label, className]) => `<span class="answer-option ${answer === value ? "selected" : ""}"><i class="${className}"></i>${label}</span>`).join("");
  const rowHtml = (item) => {
    const response = audit.responses?.[item.code] || { answer: "N/A", finding: "", action: "" };
    return `<tr>
      <td>${escapeHtml(item.en)}<small>${escapeHtml(item.es)}</small></td>
      <td class="answer-cell">${answerMarks(response.answer)}</td>
      <td>${escapeHtml(response.finding || "")}</td>
      <td>${escapeHtml(response.action || "")}</td>
    </tr>`;
  };
  const firstPageRows = reliableRebarSafetyInspectionChecks.slice(0, 11).map(rowHtml).join("");
  const secondPageRows = reliableRebarSafetyInspectionChecks.slice(11).map(rowHtml).join("");
  const files = audit.files?.map((file) => `<li>${escapeHtml(file.name)} · ${fileSize(file.size)}</li>`).join("") || "<li>No attachments / Sin archivos adjuntos</li>";
  win.document.write(`<!doctype html>
    <html><head><title>${escapeHtml(audit.templateName)} - ${escapeHtml(jobName(audit.jobId))}</title><style>
      @page { size: letter portrait; margin: 0.34in; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { font-family: Arial, sans-serif; margin: 0; color: #17191c; }
      .page { width: 100%; }
      .page-break { break-before: page; page-break-before: always; }
      .audit-header { display: grid; grid-template-columns: 1fr 2fr 1fr; align-items: center; gap: 12px; margin-bottom: 12px; }
      .audit-header h1 { margin: 0; color: #555b62; font-size: 18px; text-align: center; text-transform: uppercase; }
      .audit-header h1 small { display: block; color: #3d559b; font-size: 11px; text-transform: none; }
      .reliable-mark { color: #153ad1; font-size: 22px; font-weight: 900; line-height: .9; }
      .reliable-mark small { display: block; font-size: 8px; letter-spacing: .08em; }
      .company-logo { justify-self: end; width: 112px; max-height: 54px; object-fit: contain; object-position: right center; }
      h2 { margin: 10px 0 4px; font-size: 10px; }
      h2 small { display: block; color: #5e6268; }
      p, li, td, th { font-size: 8px; line-height: 1.18; }
      .info-table { margin-bottom: 8px; }
      .info-table th { width: 24%; background: #3d559b; color: #fff; text-align: left; }
      .info-table td { height: 24px; }
      .results-table { width: 45%; margin: 6px auto 10px; }
      .results-table th { background: #3d559b; color: #fff; text-align: left; }
      .results-table td { height: 24px; font-size: 13px; font-weight: 700; text-align: center; }
      .instructions { margin: 5px 0; font-size: 8px; }
      .instructions em { display: block; color: #5e6268; }
      .key { display: flex; gap: 12px; margin: 6px 0 8px; font-size: 8px; font-weight: 700; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #b6bbc0; padding: 3px 4px; text-align: left; vertical-align: middle; }
      .question-table th { background: #3d559b; color: #fff; font-size: 9px; text-align: center; }
      .question-table td:nth-child(1) { width: 55%; } .question-table td:nth-child(2) { width: 12%; } .question-table td:nth-child(3), .question-table td:nth-child(4) { width: 16.5%; }
      .question-table td small { display: block; margin-top: 1px; font-style: italic; }
      .question-table tr:nth-child(even) td { background: #f2f3f4; }
      tr { break-inside: avoid; }
      .answer-cell { text-align: center; white-space: nowrap; }
      .answer-option { display: inline-flex; align-items: center; gap: 2px; margin-right: 4px; color: #9ca2a8; font-size: 6px; }
      .answer-option i, .key i { display: inline-block; width: 6px; height: 6px; border: 1px solid #616970; border-radius: 50%; }
      .answer-option.selected { color: #111; font-weight: 700; }
      .answer-option.selected i.meets, .key i.meets { border-color: #16a65a; background: #16a65a; }
      .answer-option.selected i.improve, .key i.improve { border-color: #e5a400; background: #e5a400; }
      .answer-option.selected i.na, .key i.na { border-color: #5e6870; background: #5e6870; }
      .signoff { margin-top: 12px; }
      .signoff h2 { font-size: 11px; }
      .signoff p { font-size: 8px; }
      .signature-block { margin-top: 16px; width: 52%; }
      .signature-block img { display: block; max-width: 260px; max-height: 62px; border-bottom: 1px solid #0b1828; }
      .signature-line { border-bottom: 1px solid #0b1828; min-height: 46px; }
      .attachments { margin-top: 8px; font-size: 7px; }
    </style></head><body>
      <section class="page">
        <header class="audit-header"><div class="reliable-mark">RR<small>RELIABLE RE-BAR</small></div><h1>Safety Audit Form<small>Formato de Inspeccion de Seguridad</small></h1><img class="company-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(companyBrand.name)} logo" /></header>
        <h2>Inspection Information<small>Informacion de la inspeccion</small></h2>
        <table class="info-table"><tbody><tr><th>Inspector Name<br>Nombre del inspector</th><td>${escapeHtml(audit.createdBy || "")}</td></tr><tr><th>Time & Date of Inspection<br>Hora y fecha de la inspeccion</th><td>${escapeHtml([audit.time, audit.date].filter(Boolean).join(" · "))}</td></tr><tr><th>Location of Inspection<br>Lugar de la inspeccion</th><td>${escapeHtml(audit.location || "")}</td></tr></tbody></table>
        <h2>Inspection<small>Inspeccion</small></h2>
        <table class="info-table"><tbody><tr><th>Name<br>Nombre</th><td>General Safety Inspection<br>Inspeccion General de Seguridad</td></tr><tr><th>Project<br>Proyecto</th><td>${escapeHtml(jobName(audit.jobId))}</td></tr></tbody></table>
        <h2>Results - include totals after completing your inspection.<small>Resultados: incluya los totales despues de completar la inspeccion.</small></h2>
        <table class="results-table"><thead><tr><th>Number of Findings<br>Numero de hallazgos</th><th>Number of Actions<br>Numero de acciones</th></tr></thead><tbody><tr><td>${findingsCount}</td><td>${actionsCount}</td></tr></tbody></table>
        <p class="instructions">For each question, use Meets Expectations, Needs Improvement, or N/A if not applicable.<em>Para cada pregunta, use Cumple con las expectativas, Necesita mejorar o N/A si no aplica.</em></p>
        <p class="instructions">A Needs Improvement response requires a finding, and every finding requires a corrective action.<em>Una respuesta Necesita mejorar requiere un hallazgo y cada hallazgo requiere una accion correctiva.</em></p>
        <div class="key"><span><i class="meets"></i> Meets / Cumple</span><span><i class="improve"></i> Improve / Mejorar</span><span><i class="na"></i> N/A / No aplica</span></div>
        <table class="question-table"><thead><tr><th>Question<br>Pregunta</th><th>Answer<br>Respuesta</th><th>Finding?<br>Hallazgo?</th><th>Action?<br>Accion?</th></tr></thead><tbody>${firstPageRows}</tbody></table>
      </section>
      <section class="page page-break">
        <header class="audit-header"><div class="reliable-mark">RR<small>RELIABLE RE-BAR</small></div><h1>Safety Audit Form<small>Formato de Inspeccion de Seguridad</small></h1><img class="company-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(companyBrand.name)} logo" /></header>
        <table class="question-table"><thead><tr><th>Question<br>Pregunta</th><th>Answer<br>Respuesta</th><th>Finding?<br>Hallazgo?</th><th>Action?<br>Accion?</th></tr></thead><tbody>${secondPageRows}</tbody></table>
        ${audit.notes ? `<h2>Overall Notes<small>Notas generales</small></h2><p>${escapeHtml(audit.notes)}</p>` : ""}
        <div class="signoff"><h2>Inspection Sign-Off<small>Firma de la inspeccion</small></h2><p>I acknowledge that the information above is accurate as reported and authorize distribution to appropriate company and project resources.<br><em>Reconozco que la informacion anterior es correcta segun lo reportado y autorizo su distribucion a los recursos correspondientes.</em></p><div class="signature-block">${audit.signature ? `<img src="${audit.signature}" alt="Inspector signature" />` : `<div class="signature-line"></div>`}<strong>Inspector Signature / Firma del inspector</strong></div></div>
        <div class="attachments"><strong>Evidence / Evidencia:</strong><ul>${files}</ul></div>
      </section>
      <script>window.addEventListener("load", () => setTimeout(() => window.print(), 300));<\/script>
    </body></html>`);
  win.document.close();
}

function openRecordFile(collectionName, recordId, fileId) {
  const record = state[collectionName]?.find((entry) => entry.id === recordId);
  const file = record?.files?.find((entry) => entry.id === fileId);
  if (!file) return;
  const win = window.open(file.dataUrl, "_blank");
  if (!win) showToast("Allow popups to open this file");
}

function deleteRecordFile(collectionName, recordId, fileId) {
  const record = state[collectionName]?.find((entry) => entry.id === recordId);
  const file = record?.files?.find((entry) => entry.id === fileId);
  if (!record || !file) return;
  if (!confirm(`Delete ${file.name}?`)) return;
  record.files = (record.files || []).filter((entry) => entry.id !== fileId);
  logActivity("Attachment deleted", {
    area: record.area || state.selectedArea,
    job: record.location || jobName(record.jobId),
    field: file.name
  });
  saveState();
  render();
  showToast("Attachment deleted");
}

function isSafetyInspection(record) {
  return ["Fire Extinguisher Inspection", "Equipment Inspection", "Client Safety Inspection", "Rigging Form"].includes(record.type);
}

function exportSafetyInspectionCsv(id) {
  const record = state.safetyForms.find((entry) => entry.id === id && entry.area === state.selectedArea);
  if (!record || !isSafetyInspection(record)) return;
  downloadSafetyCsv("safety-inspection", record.id, record.date,
    ["Record ID", "Inspection", "Department", "Location", "Date", "Saved by", "Notes", "Attachments"],
    [[record.id, record.type, areas[record.area]?.label || record.area, record.location || jobName(record.jobId),
      record.date, record.createdBy, record.notes, record.files?.map((file) => file.name).join("; ")]]);
}

function printSafetyRecord(recordId, { summaryOnly = false } = {}) {
  const record = state.safetyForms.find((entry) => entry.id === recordId);
  if (!record) return;
  if (record.type === "Accident Report") return printAccidentReport(record, { summaryOnly });
  if (summaryOnly) return;
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to print this record");
  const files = record.files?.map((file) => `<li>${escapeHtml(file.name)} · ${fileSize(file.size)}</li>`).join("") || "<li>No attachments</li>";
  const location = record.location || jobName(record.jobId);
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${escapeHtml(incidentDisplayLabel(record.type))} - ${escapeHtml(location)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 28px; color: #0b1828; }
          header { border-bottom: 2px solid #0b1828; padding-bottom: 12px; margin-bottom: 18px; }
          h1 { margin: 0; font-size: 28px; }
          p, li { font-size: 14px; line-height: 1.45; }
          .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 18px 0; }
          .box { border: 1px solid #b8c1c8; padding: 12px; border-radius: 8px; }
        </style>
      </head>
      <body>
        <header><h1>${escapeHtml(incidentDisplayLabel(record.type))}</h1><p>${escapeHtml(location)}</p></header>
        <div class="meta">
          <div class="box"><strong>Date</strong><br>${escapeHtml(record.date)}</div>
          <div class="box"><strong>Location</strong><br>${escapeHtml(location)}</div>
          <div class="box"><strong>Saved by</strong><br>${escapeHtml(record.createdBy || "")}</div>
        </div>
        <section class="box"><strong>Notes</strong><p>${escapeHtml(record.notes || "No notes")}</p></section>
        <section><h2>Attachments</h2><ul>${files}</ul></section>
        <script>window.onload = () => window.print();<\/script>
      </body>
    </html>
  `);
  win.document.close();
}

function accidentSummaryFields(record) {
  const accident = record.accident || {};
  const bodyParts = [...new Set(accident.bodyPartSelections || [])]
    .map((key) => accidentBodyPartLabel(key).join(" / "));
  return [
    ["Name", accident.employee],
    ["Date / Time", [record.date, accident.time].filter(Boolean).join(" ")],
    ["Department", accident.department],
    ["Treatment / doctor / hospital", accident.treatment],
    ["Employee able to continue work", accident.yesNo?.continuedWork],
    ["Affected body part(s) / Partes del cuerpo afectadas", [...bodyParts, accident.bodyParts].filter(Boolean).join("; ")],
    ["What happened", accident.whatHappened]
  ].map(([label, value]) => [label, String(value ?? "").trim() || "Not recorded"]);
}

function accidentEmailDraft(record) {
  const subject = ["Incident summary", record.accident?.department, record.date]
    .filter(Boolean).join(" | ").replace(/\s+/g, " ").trim();
  const [employee, date, department, treatment, continuedWork, bodyParts, narrative] =
    accidentSummaryFields(record).map(([, value]) => value);
  const incident = [
    date === "Not recorded" ? "An incident was reported, but the date was not recorded." : `An incident was reported for ${date}.`,
    employee === "Not recorded" ? "The employee's name was not recorded." : `The report identifies the employee as ${employee}.`,
    department === "Not recorded" ? "The department was not recorded." : `The department was recorded as ${department}.`
  ].join(" ");
  const workStatus = {
    yes: "The employee was able to continue working.",
    no: "The employee was not able to continue working.",
    "n/a": "Whether the employee could continue working was marked not applicable.",
    "not recorded": "The report does not say whether the employee could continue working."
  };
  const outcome = [
    treatment === "Not recorded" ? "Treatment was not recorded." : `The report lists the treatment as ${treatment}.`,
    Object.hasOwn(workStatus, continuedWork.toLowerCase()) ? workStatus[continuedWork.toLowerCase()] :
      `The report records the employee's ability to continue working as "${continuedWork}".`,
    bodyParts === "Not recorded" ? "No affected body parts were recorded." : `The report lists the affected areas as ${bodyParts}.`
  ].join(" ");
  const description = narrative === "Not recorded" ? "The report does not include a description of what happened." :
    `The report describes what happened as follows: "${narrative}"`;
  const body = ["Hello,", incident, description, outcome].join("\n\n");
  return { subject, body };
}

function openAccidentEmailDraft(recordId) {
  const dialog = $("accidentEmailDialog");
  const record = state.safetyForms.find((entry) => entry.id === recordId &&
    entry.area === state.selectedArea && entry.type === "Accident Report");
  if (!dialog || dialog.open || !record) return;
  const draft = accidentEmailDraft(record);
  dialog.innerHTML = `
    <h3 id="accidentEmailHeading">${t("Incident email draft", "Borrador de correo del incidente")}</h3>
    <label>${t("Subject", "Asunto")}<input id="accidentEmailSubject" type="text" /></label>
    <label>${t("Message", "Mensaje")}<textarea id="accidentEmailBody" rows="12"></textarea></label>
    <div class="action-row section-gap">
      <button id="copyAccidentSubject" class="secondary-action" type="button">${t("Copy subject", "Copiar asunto")}</button>
      <button id="copyAccidentBody" class="primary-action" type="button">${t("Copy message", "Copiar mensaje")}</button>
      <button id="closeAccidentEmail" class="secondary-action" type="button">${t("Close", "Cerrar")}</button>
    </div>
    <p id="accidentEmailStatus" class="sub" role="status"></p>`;
  const subject = $("accidentEmailSubject");
  const body = $("accidentEmailBody");
  const status = $("accidentEmailStatus");
  subject.value = draft.subject;
  body.value = draft.body;
  const copyField = async (field, confirmation) => {
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = confirmation;
    } catch {
      field.focus();
      field.select();
      status.textContent = "Text selected. Copy it manually. / Texto seleccionado. Copielo manualmente.";
    }
  };
  $("copyAccidentSubject").addEventListener("click", () => copyField(subject, "Subject copied. / Asunto copiado."));
  $("copyAccidentBody").addEventListener("click", () => copyField(body, "Message copied. / Mensaje copiado."));
  $("closeAccidentEmail").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (!dialog.open) dialog.replaceChildren();
  }, { once: true });
  dialog.showModal();
}

function printAccidentReport(record, { summaryOnly = false } = {}) {
  const accident = record.accident || {};
  const win = window.open("", "_blank");
  if (!win) return showToast("Allow popups to print this incident report");
  const companyBrand = currentCompanyPrintBrand();
  const companyLogoUrl = new URL(companyBrand.logo, window.location.href).href;
  const files = record.files?.map((file) => `<li>${escapeHtml(file.name)} &middot; ${fileSize(file.size)}</li>`).join("");
  const location = record.location || accident.location || jobName(record.jobId);
  const ynRows = accidentYesNoFields.filter(([key]) => key !== "continuedWork").map(([key, en, es]) => `
    <div class="response"><dt>${escapeHtml(en)}<small lang="es">${escapeHtml(es)}</small></dt><dd>${escapeHtml(accident.yesNo?.[key] || "N/A")}</dd></div>
  `).join("");
  const details = [
    ["What directly caused the incident", accident.cause],
    ["Other people injured / involved", accident.otherPeople],
    ["Witnesses", accident.witnesses],
    ["Corrective action", accident.correctiveAction],
    ["Notes", record.notes]
  ].filter(([, value]) => String(value || "").trim());
  const injuryTypes = (accident.injuryTypes || []).map((type) => {
    const match = accidentInjuryTypes.find(([en]) => en === type);
    return match ? `${match[0]} / ${match[1]}` : type;
  });
  const selected = new Set(accident.bodyPartSelections || []);
  const diagrams = summaryOnly || !selected.size ? [] : accidentBodyDiagramViews.flatMap((view) => {
    const markers = view.regions.filter(([key]) => selected.has(key));
    if (!markers.length) return [];
    const imageUrl = new URL(view.image, window.location.href).href;
    return `<figure>
      <figcaption>${escapeHtml(view.label)} / ${escapeHtml(view.labelEs)}</figcaption>
      <div class="injury-diagram">
        <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(markers.map(([key]) => accidentBodyPartLabel(key)[0]).join(", "))}" />
        ${markers.map(([, x, y]) => `<span class="injury-marker" style="left:${x}%;top:${y}%"></span>`).join("")}
      </div>
    </figure>`;
  });
  const title = summaryOnly ? "Incident Management Summary" : safetyIncidentLabel(record);
  const summaryFields = accidentSummaryFields(record);
  const [narrativeLabel, narrativeValue] = summaryFields.pop();
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${title} - ${escapeHtml(accident.employee || (summaryOnly ? record.date || "" : location))}</title>
        <style>
          @page { size: letter portrait; margin: 0.45in; }
          body { font: 10pt/1.3 Arial, sans-serif; margin: 24px; color: #0b1828; overflow-wrap: anywhere; }
          header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; border-bottom: 2px solid #0b1828; padding-bottom: 7px; margin-bottom: 8px; break-inside: avoid; }
          .report-heading { min-width: 0; }
          .company-name { margin: 0 0 3px; font-size: 9pt; font-weight: 700; text-transform: uppercase; }
          .company-logo { display: block; width: 138px; max-width: 30%; max-height: 54px; object-fit: contain; object-position: right top; }
          h1 { margin: 0; font-size: 18pt; }
          h2, h3 { margin: 8px 0 4px; font-size: 11pt; break-after: avoid; }
          h3 { font-size: 10pt; }
          p, dl, dd, ul { margin: 0; }
          ul { padding-left: 20px; }
          .grid, .responses { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 6px; }
          .box, .response { border: 1px solid #9aa5ad; padding: 3px 6px; break-inside: avoid; }
          .response { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; }
          .response small { display: block; color: #53606a; }
          dt { font-weight: 700; }
          .line-box { border-top: 1px solid #9aa5ad; padding: 4px 0; }
          .line-box dd { white-space: pre-wrap; orphans: 2; widows: 2; }
          .line-box dt { break-after: avoid; }
          .record-footer { margin-top: 8px; break-inside: avoid; }
          .muted { color: #53606a; font-weight: 700; }
          .investigation-heading { border-top: 2px solid #0b1828; padding-top: 6px; }
          .investigation-overview.single-diagram { display: grid; grid-template-columns: minmax(0, 1fr) 1.5in; gap: 10px; }
          .injury-diagrams { display: flex; flex-wrap: wrap; gap: 6px; break-inside: avoid; }
          .injury-diagrams figure { margin: 0; width: 1.25in; text-align: center; }
          .injury-diagrams figcaption { font-size: 8pt; font-weight: 700; }
          .injury-diagram { position: relative; }
          .injury-diagram img { display: block; width: 100%; height: auto; }
          .injury-marker { position: absolute; width: 6pt; height: 6pt; border: 1.5pt solid #b42318; border-radius: 50%; transform: translate(-50%, -50%); }
          @media screen and (max-width: 600px) { .investigation-overview.single-diagram { display: block; } }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <header>
          <div class="report-heading">
            <p class="company-name">${escapeHtml(companyBrand.name)}</p>
            <h1>${title}</h1>
          </div>
          <img class="company-logo" src="${escapeHtml(companyLogoUrl)}" alt="${escapeHtml(companyBrand.name)} logo" />
        </header>
        ${summaryOnly ? "" : "<h2>Management Summary / Resumen para gerencia</h2>"}
        <div class="grid">
          ${summaryFields.map(([label, value]) => `<div class="box"><strong>${label}</strong><br>${escapeHtml(value)}</div>`).join("")}
        </div>
        <dl><div class="line-box"><dt>${narrativeLabel}</dt><dd>${escapeHtml(narrativeValue)}</dd></div></dl>
        ${summaryOnly ? "" : `
        <h2 class="investigation-heading">Investigation Details / Detalles de la investigacion</h2>
        <div class="grid">
          <div class="box"><strong>Sex</strong><br>${escapeHtml(accident.sex || "")}</div>
          <div class="box"><strong>Location</strong><br>${escapeHtml(accident.location || location)}</div>
        </div>
        <div class="investigation-overview${diagrams.length === 1 ? " single-diagram" : ""}">
          <div>
            <h3>Incident Checks</h3>
            <dl class="responses">${ynRows}</dl>
            <h3>Injury Information</h3>
            <div class="box"><strong>Type of injury / illness</strong><br>${injuryTypes.map(escapeHtml).join(", ") || "None selected"}</div>
          </div>
          ${diagrams.length ? `<div><h3>Injury Diagram / Diagrama de lesiones</h3><div class="injury-diagrams">${diagrams.join("")}</div></div>` : ""}
        </div>
        ${details.length ? `<h3>Incident Details</h3><dl>${details.map(([label, value]) => `
          <div class="line-box"><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>` : ""}
        ${files ? `<h3>Attachments</h3><ul>${files}</ul>` : ""}
        <p class="muted record-footer">Created by ${escapeHtml(record.createdBy || "")} on ${escapeHtml(record.createdAt || "")}</p>
        `}
        <script>window.onload = () => window.print();<\/script>
      </body>
    </html>
  `);
  win.document.close();
}

function findJobDocument(jobId, docId) {
  const job = jobPacketJobs().find((entry) => entry.id === jobId);
  const doc = job?.documents?.find((entry) => entry.id === docId);
  return { job, doc };
}

function handleDocumentAction(action, jobId, docId) {
  const { job, doc } = findJobDocument(jobId, docId);
  if (!job || !doc) return;
  if (action === "view") return viewJobDocument(doc);
  if (action === "download") return downloadJobDocument(doc);
  if (action === "print") return printJobDocument(job, doc);
  if (action === "delete") return deleteJobDocument(job, doc);
}

function viewJobDocument(doc) {
  if (!jobFileInfo(doc).preview) return downloadJobDocument(doc);
  const win = window.open(doc.dataUrl, "_blank");
  if (!win) showToast("Allow popups to view this document");
}

function jobFileInfo(doc) {
  const types={docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",doc:"application/msword",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",xls:"application/vnd.ms-excel",pdf:"application/pdf",jpg:"image/jpeg",png:"image/png",webp:"image/webp"};
  const mime = (!doc.mime || doc.mime==="application/octet-stream" ? /^data:([^;,]+)/.exec(doc.dataUrl||"")?.[1] : doc.mime)||"";
  const raw=[doc.originalName,doc.filename,doc.fileName,doc.name].find(v=>typeof v==="string" && v.trim()&&!/^unknown(\.\w+)?$/i.test(v.trim()))||"";
  const clean=raw.replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,"_").replace(/^[. ]+|[. ]+$/g,"");
  const suffix=String(clean||doc.name||"").match(/\.(docx?|xlsx?|pdf|jpe?g|png|webp)$/i)?.[1];
  const ext=suffix?.toLowerCase().replace("jpeg","jpg")||Object.keys(types).find(k=>types[k]===mime)||"bin";
  const name=(clean||"CrewForge-document")+(clean&&suffix?"":"."+ext);
  return {name,mime:types[ext]||"application/octet-stream",preview:["png","jpg","pdf","webp"].includes(ext)};
}

function downloadJobDocument(doc) {
  const {name,mime}=jobFileInfo(doc);
  const bytes=doc.bytes||doc.dataUrl.split(",")[1];
  const link=document.createElement("a");
  const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:mime}));
  link.href=url;link.download=name;
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}

function printJobDocument(job, doc) {
  const isPdf = jobFileInfo(doc).mime === "application/pdf";
  const isImage = jobFileInfo(doc).mime.startsWith("image/");
  if (!isPdf && !isImage) {
    showToast("Download this file to print it");
    return;
  }
  const win = window.open("", "_blank");
  if (!win) {
    showToast("Allow popups to print this document");
    return;
  }
  const title = escapeHtml(`${job.name} - ${doc.name}`);
  const body = isPdf
    ? `<iframe src="${doc.dataUrl}" title="${title}"></iframe>`
    : `<img src="${doc.dataUrl}" alt="${title}" />`;
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          html, body { margin: 0; min-height: 100%; font-family: Arial, sans-serif; }
          header { padding: 14px 18px; border-bottom: 1px solid #ccd3d8; }
          strong { display: block; }
          span { color: #52606a; }
          iframe { width: 100%; height: calc(100vh - 64px); border: 0; }
          img { display: block; max-width: 100%; margin: 0 auto; }
          @media print { header { display: none; } iframe { height: 100vh; } }
        </style>
      </head>
      <body>
        <header><strong>${title}</strong><span>${escapeHtml(job.name)}</span></header>
        ${body}
        <script>window.addEventListener("load", () => setTimeout(() => window.print(), 400));<\/script>
      </body>
    </html>
  `);
  win.document.close();
}

function deleteJobDocument(job, doc) {
  if (!canManageJobDocuments() || !jobPacketJobs().includes(job)) return;
  if (!confirm(`Delete ${doc.name} from ${job.name}?`)) return;
  job.documents = (job.documents || []).filter((entry) => entry.id !== doc.id);
  logActivity("Document deleted", { area: job.area, job: job.name, field: doc.type, from: doc.name });
  saveState();
  render();
  showToast(`${doc.name} deleted`);
}

function saveJob() {
  const areaId = $("jobArea").value;
  const typedName = $("jobNameInput")?.value.trim() || "";
  const savedSolarName = $("solarJobNameSelect")?.value || "";
  const name = areaId === "solarPiles" ? typedName || savedSolarName : typedName;
  if (!name) {
    showToast("Enter a job name");
    return;
  }
  const baseId = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "job";
  let id = baseId;
  let counter = 2;
  while (state.jobs.some((job) => job.id === id)) {
    id = `${baseId}-${counter}`;
    counter += 1;
  }
  const customer = areaId === "solarPiles" ? $("jobCustomerInput")?.value || "" : $("jobCustomerInput")?.value.trim() || "";
  const jobType = areaId === "solarPiles" ? "" : $("jobTypeInput")?.value || defaultJobTypeForArea(areaId);
  const foundationIds = jobType === "Wind Farm" ? generateFoundationIds($("foundationPrefix")?.value.trim() || "T", $("foundationFrom")?.value, $("foundationTo")?.value) : [];
  const customTracking =
    jobType === "Commercial"
      ? [1, 2, 3]
          .map((index) => ({
            id: `ct-${Date.now()}-${index}`,
            name: $(`customTrackName${index}`)?.value.trim() || "",
            unit: $(`customTrackUnit${index}`)?.value.trim() || "each",
            planned: Number($(`customTrackPlanned${index}`)?.value) || 0
          }))
          .filter((item) => item.name)
      : [];
  const hasFoundationRange = $("foundationFrom")?.value || $("foundationTo")?.value;
  if (jobType === "Wind Farm" && hasFoundationRange && !foundationIds.length) {
    showToast("Check the foundation ID range");
    return;
  }
  const productionCode = $("jobProdCode")?.value.trim() || "";
  const productionDescription = $("jobProdDescription")?.value.trim() || "";
  const parsedQuantity = quantityFromDescription(productionDescription);
  const productionQuantityValue = Number($("jobProdQuantity")?.value) || parsedQuantity || 0;
  const productionWeight = Number($("jobProdWeight")?.value) || 0;
  const iraRequired = Boolean($("jobIraRequired")?.checked);
  const iraMinimumPercent = Math.max(0, Math.min(100, Number($("jobIraMinimum")?.value) || 15));
  const iraMaximumPercent = Math.max(0, Math.min(100, Number($("jobIraMaximum")?.value) || 20));
  if (iraRequired && iraMinimumPercent > iraMaximumPercent) {
    showToast("IRA minimum cannot exceed maximum / El minimo IRA no puede superar el maximo");
    return;
  }
  const hasProductionSetup = productionCode || productionDescription || productionQuantityValue || productionWeight;
  if (hasProductionSetup && !productionCode) {
    showToast("Optional production setup needs at least a control code");
    return;
  }
  if (areaId === "solarPiles" && typedName && !state.jobLists.solarJobNames.includes(typedName)) {
    state.jobLists.solarJobNames.push(typedName);
    state.jobLists.solarJobNames.sort((a, b) => a.localeCompare(b));
  }
  const job = {
    id,
    name,
    number: $("jobNumberInput").value.trim(),
    customer,
    area: areaId,
    jobType,
    foundationIds,
    customTracking,
    documents: [],
    iraRequired,
    iraMinimumPercent,
    iraMaximumPercent,
    iraRosterSourceDate: "",
    iraRoster: [],
    status: $("jobStatusInput").value
  };
  state.jobs.push(job);
  if (iraRequired) state.selectedIraJob = id;
  logActivity("Job added", { area: areaId, job: name, field: jobType || "Solar" });
  if (hasProductionSetup) {
    const productionItem = {
      id: `p${Date.now()}`,
      area: areaId,
      foreman: $("jobProdForeman")?.value || "",
      jobId: id,
      code: productionCode,
      description: productionDescription || productionCode,
      planned: productionWeight,
      quantity: productionQuantityValue,
      completedQty: 0,
      completed: 0,
      reviewStatus: "Draft",
      bundle: areaId === "rebarFab" ? "" : undefined,
      bundleStatus: areaId === "rebarFab" ? "Cut" : undefined,
      delay: "No delay",
      delayNote: "",
      status: "Not Started"
    };
    setLastEdited(productionItem, "Production setup added");
    state.production.push(productionItem);
    logActivity("Production setup added", { area: areaId, foreman: productionItem.foreman, job: name, field: productionCode });
  }
  if (areaId === state.selectedArea) {
    state.selectedProductionJob = id;
  }
  state.jobDraftType = "";
  saveState();
  render();
  showToast(hasProductionSetup ? `${name} added with production setup` : `${name} added`);
}

function updateJobStatus(jobId, status) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) return;
  const job = state.jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  const oldStatus = job.status;
  job.status = status;
  if (state.selectedProductionJob === jobId && status !== "Active") {
    state.selectedProductionJob = "";
  }
  logActivity("Job status changed", { job: job.name, field: "status", from: oldStatus, to: status });
  saveState();
  render();
  showToast(`${job.name} marked ${status}`);
}

function jobAssignedForeman(job) {
  if (job.foreman) return job.foreman;
  const item = state.production.find((entry) => entry.jobId === job.id && entry.foreman);
  return item ? item.foreman : "";
}

function foundationPrefixOf(job) {
  const first = job.foundationIds?.[0];
  const match = first ? String(first).match(/^([^\d]*)/) : null;
  return match && match[1] ? match[1] : "T";
}

function setJobFoundations(jobId) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) { render(); return; }
  const job = state.jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  const prefix = document.querySelector(`[data-fnd-prefix="${jobId}"]`)?.value.trim() || "T";
  const from = document.querySelector(`[data-fnd-from="${jobId}"]`)?.value;
  const to = document.querySelector(`[data-fnd-to="${jobId}"]`)?.value;
  const ids = generateFoundationIds(prefix, from, to);
  if (!ids.length) { showToast("Enter a valid prefix, from, and to (for example T, 1, 82)"); return; }
  const existing = state.production.filter((item) => item.jobId === jobId && item.productionMode === "foundation").length;
  const warn = existing ? ` This job already has ${existing} completed-part entr(y/ies); those keep their foundation IDs.` : "";
  if (!confirm(`Set ${job.name} to ${ids.length} foundations (${ids[0]}–${ids[ids.length - 1]})?${warn}`)) { render(); return; }
  job.foundationIds = ids;
  logActivity("Job foundations updated", { job: job.name, count: ids.length, prefix, from, to });
  saveState();
  render();
  showToast(`${job.name}: ${ids.length} foundations set (${ids[0]}–${ids[ids.length - 1]})`);
}

function reassignJobForeman(jobId, foreman) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) { render(); return; }
  const job = state.jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  const jobItems = state.production.filter((item) => item.jobId === jobId);
  const movable = jobItems.filter((item) => item.status !== "Complete");
  const completedCount = jobItems.length - movable.length;
  const note = completedCount ? ` ${completedCount} completed code(s) stay with their current foreman.` : "";
  if (!confirm(`Assign ${job.name} to ${foreman || "Unassigned"}? This moves ${movable.length} active control code(s).${note}`)) {
    render();
    return;
  }
  job.foreman = foreman;
  movable.forEach((item) => { item.foreman = foreman; });
  logActivity("Job foreman changed", { job: job.name, foreman: foreman || "Unassigned", moved: movable.length, kept: completedCount });
  saveState();
  render();
  showToast(`${job.name} assigned to ${foreman || "Unassigned"}`);
}

function updateJobCodeField(itemId, field, value) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) { render(); return; }
  const item = state.production.find((entry) => entry.id === itemId);
  if (!item) return;
  if (field === "description") item.description = value.trim();
  else if (field === "quantity") item.quantity = Math.max(0, Number(value) || 0);
  else if (field === "planned") item.planned = Math.max(0, Number(value) || 0);
  item.quantity = productionQuantity(item);
  const cap = productionQuantity(item);
  if (cap > 0 && Number(item.completedQty) > cap) item.completedQty = cap;
  item.completed = completedWeight(item);
  logActivity("Control code edited", { job: jobName(item.jobId), code: item.code, field });
  saveState();
  render();
}

function addJobControlCode(jobId) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) { render(); return; }
  const job = jobById(jobId);
  if (!job) return;
  const code = $("addCodeCode")?.value.trim() || "";
  if (!code) { showToast("Enter a control code"); return; }
  if (state.production.some((item) => item.jobId === jobId && item.code === code)) { showToast(`${code} already exists on this job`); return; }
  const description = $("addCodeDesc")?.value.trim() || code;
  const quantity = Math.max(0, Number($("addCodeQty")?.value) || 0);
  const planned = Math.max(0, Number($("addCodeWeight")?.value) || 0);
  state.production.push({
    id: `p${Date.now()}`,
    area: job.area,
    foreman: jobAssignedForeman(job),
    jobId,
    code,
    description,
    planned,
    quantity,
    completedQty: 0,
    completed: 0,
    weekly: 0,
    delay: "No delay",
    delayNote: "",
    status: "Not Started"
  });
  logActivity("Control code added", { job: job.name, code });
  saveState();
  render();
}

function updateJobField(jobId, field, value) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) { render(); return; }
  const job = state.jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  const clean = typeof value === "string" ? value.trim() : value;
  if (field === "name" && !clean) { render(); return; }
  job[field] = clean;
  logActivity("Job updated", { job: job.name, field, to: clean });
  saveState();
  render();
}

function deleteJob(jobId) {
  if (!["Admin", "Payroll"].includes(state.selectedRole)) return;
  const job = state.jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  const productionCount = state.production.filter((item) => item.jobId === jobId).length;
  const warning = productionCount ? ` This will also remove ${productionCount} production item(s) tied to it.` : "";
  if (!confirm(`Delete ${job.name}?${warning}`)) return;
  state.deletedSeedIds = state.deletedSeedIds || [];
  if (!state.deletedSeedIds.includes(jobId)) state.deletedSeedIds.push(jobId);
  state.jobs = state.jobs.filter((entry) => entry.id !== jobId);
  state.production = state.production.filter((item) => item.jobId !== jobId);
  Object.values(state.sheets || {}).forEach((sheet) => {
    if (sheet.jobId === jobId) {
      sheet.jobId = state.jobs.find((entry) => entry.area === sheet.area && (entry.status || "Active") === "Active")?.id || "";
    }
  });
  if (state.selectedProductionJob === jobId) state.selectedProductionJob = "";
  logActivity("Job deleted", { job: job.name });
  saveState();
  render();
  showToast(`${job.name} deleted`);
}

function duplicateWeek() {
  if (!canUseTimesheets()) return;
  const nextStart = addDays(selectedWeekStart(), 7);
  const weekStart = dateInputValue(prompt("Duplicate to week starting:", nextStart), "");
  if (!weekStart) return;
  const week = addDays(weekStart, 4);
  const copy = structuredClone(currentSheet());
  let key = sheetKey(week, state.selectedArea, copy.foreman);
  if (area().mode === "shift") key = shopTimesheetKey(key, copy.group, state.sheets[key]);
  if (state.sheets[key]?.status !== "Draft" && state.sheets[key]) return showToast("The destination week is already submitted or approved");
  if (state.sheets[key]?.rows.some(rowHasEnteredData)) return showToast("The destination week already contains hours or notes");
  copy.week = week;
  copy.weekStart = weekStart;
  copy.status = "Draft";
  copy.submittedBy = "";
  copy.submittedAt = "";
  setLastEdited(copy, "Timesheet duplicated");
  state.sheets[key] = copy;
  if (!state.weeks.includes(week)) state.weeks.push(week);
  state.weeks.sort();
  state.selectedWeek = week;
  saveState();
  render();
}

function updateProductionItem(event) {
  const item = state.production.find((entry) => entry.id === event.target.dataset.prod);
  if (!item) return;
  const field = event.target.dataset.field;
  if (["quantity", "planned"].includes(field) && !["Admin", "Payroll"].includes(state.selectedRole)) { render(); return; }
  const oldValue = event.target.dataset.startValue ?? item[field];
  item[field] = ["completed", "completedQty", "planned", "quantity"].includes(field) ? Number(event.target.value) : event.target.value;
  if (field === "completedQty") {
    const cap = item.productionMode === "custom" ? Number(item.planned) || 0 : productionQuantity(item);
    let val = Math.max(0, Number(item.completedQty) || 0);
    if (cap > 0) val = Math.min(val, cap);
    item.completedQty = val;
    if (event.target.value !== String(val)) event.target.value = String(val);
  }
  if (item.productionMode === "custom") {
    item.completed = Number(item.completedQty) || 0;
    item.quantity = Number(item.planned) || 0;
    item.status = item.planned && item.completed >= item.planned ? "Complete" : item.completed > 0 ? "In Progress" : "Not Started";
    item.reviewStatus = "Draft";
    item.submittedAt = "";
    item.submittedBy = "";
    setLastEdited(item, "Production edited");
    if (event.type === "change" && String(oldValue) !== String(item[field])) {
      logActivity("Production changed", { foreman: item.foreman, job: jobName(item.jobId), field, from: oldValue, to: item[field] });
    }
    saveState();
    const pct = item.planned ? Math.min(100, Math.round((item.completed / item.planned) * 100)) : 0;
    const pctBox = document.querySelector(`[data-prod-pct="${item.id}"]`);
    if (pctBox) pctBox.textContent = `${pct}%`;
    const progressText = document.querySelector(`[data-prod-progress-text="${item.id}"]`);
    if (progressText) progressText.textContent = `${preciseNumber(item.completed)} / ${preciseNumber(item.planned)} ${item.unit || ""}`;
    const fill = document.querySelector(`[data-prod="${item.id}"]`)?.closest(".production-card")?.querySelector(".progress-fill");
    if (fill) fill.style.width = `${pct}%`;
    const reviewTag = document.querySelector(`[data-prod-review="${item.id}"]`);
    if (reviewTag) reviewTag.textContent = item.reviewStatus;
    return;
  }
  item.quantity = productionQuantity(item);
  item.completed = completedWeight(item);
  if (field === "completedQty" && event.type === "change") {
    const prevQty = Number(oldValue) || 0;
    const newQty = Number(item.completedQty) || 0;
    const deltaWeight = (newQty - prevQty) * unitWeight(item);
    if (deltaWeight) {
      const chosenDate = document.querySelector(`[data-prod-date="${item.id}"]`)?.value || localDateInputValue();
      item.advances = item.advances || [];
      item.advances.push({ date: chosenDate, weight: deltaWeight, by: actorName(), at: timestamp() });
    }
  }
  item.status = item.completed >= item.planned ? "Complete" : item.completed > 0 ? "In Progress" : "Not Started";
  item.reviewStatus = "Draft";
  item.submittedAt = "";
  item.submittedBy = "";
  setLastEdited(item, "Production edited");
  if (event.type === "change" && String(oldValue) !== String(item[field])) {
    logActivity("Production changed", { foreman: item.foreman, job: jobName(item.jobId), field, from: oldValue, to: item[field] });
  }
  saveState();
  const dayTotalBox = document.querySelector("[data-day-total]");
  if (dayTotalBox) dayTotalBox.textContent = `${number(weightDoneToday())} lbs`;
  const jobPctBox = document.querySelector("[data-job-pct]");
  if (jobPctBox) {
    const rollup = productionTotals();
    jobPctBox.textContent = `${rollup.planned ? Math.round((rollup.completed / rollup.planned) * 100) : 0}%`;
  }
  const weightBox = document.querySelector(`[data-prod-weight="${item.id}"]`);
  if (weightBox) weightBox.value = `${number(item.completed)} lbs`;
  const facts = document.querySelector(`[data-prod-facts="${item.id}"]`);
  const remaining = Math.max((Number(item.planned) || 0) - item.completed, 0);
  if (facts) facts.innerHTML = `${productionFactsMarkup(item)}<span>Remaining: <strong data-prod-remaining="${item.id}">${number(remaining)} lbs</strong></span>`;
  const pct = item.planned ? Math.min(100, Math.round((item.completed / item.planned) * 100)) : 0;
  const pctBox = document.querySelector(`[data-prod-pct="${item.id}"]`);
  if (pctBox) pctBox.textContent = `${pct}%`;
  const progressText = document.querySelector(`[data-prod-progress-text="${item.id}"]`);
  if (progressText) progressText.textContent = `${number(item.completed)} / ${number(item.planned)} lbs`;
  const equation = document.querySelector(`[data-prod-equation="${item.id}"]`);
  if (equation) {
    const quantity = productionQuantity(item);
    equation.textContent = quantity ? `${preciseNumber(quantity)} total x ${preciseNumber(unitWeight(item))} lbs each = ${number(item.planned)} lbs` : `Total weight: ${number(item.planned)} lbs`;
  }
  const fill = document.querySelector(`[data-prod="${item.id}"]`)?.closest(".production-card")?.querySelector(".progress-fill");
  if (fill) fill.style.width = `${pct}%`;
  const reviewTag = document.querySelector(`[data-prod-review="${item.id}"]`);
  if (reviewTag) reviewTag.textContent = item.reviewStatus;
}

function render() {
  document.getElementById("safetyMail")?.remove();
  document.body.classList.remove("pillar-hub-bg");
  if (publicTrainingId) renderPublicTraining();
  else if (!state.companyVerified || !state.auth) renderLogin();
  else if (state.auth.role === "Custom") CustomAccess.work();
  else if (!workspaceReady) { $("app").innerHTML = `<main class="login-screen"><section class="login-card"><h1>Verifying workspace access / Verificando acceso</h1><p>Connect to the internet to load authorized records.</p><button class="primary-action" id="retryWorkspace">Retry / Reintentar</button><button class="text-button" id="cancelWorkspace">Log out / Salir</button></section></main>`; $("retryWorkspace").onclick=()=>initCloud(); $("cancelWorkspace").onclick=logoutUser; }
  else if (state.auth.role === "Foreman") renderForemanWorkspace();
  else if (isOwnerAccount() && state.activeTab === "ownerAdmin") renderOwnerConsole();
  else if (state.showIntro) renderIntro();
  else if (forceAreaPicker && !state.selectedArea) renderGate();
  else if (!state.selectedPillar || !workspaceNavGroups.some(([, , ids, pillar]) => pillar === state.selectedPillar && ids.some((id) => roleReachableTabIds().has(id)))) { state.selectedPillar = ""; renderPillarHub(); }
  else if (!state.selectedArea) {
    const remembered = rememberedArea();
    if (remembered) { applyRememberedArea(remembered); renderShell(); }
    else renderGate();
  }
  else renderShell();
}

window.addEventListener("popstate", (event) => {
  const route = event.state?.crewforgeRoute || window.location.hash.replace(/^#/, "") || routeFromState();
  applyRoute(route);
});

async function bootstrapApp() {
  if (explicitlySignedOut()) state.auth = null;
  else if (!publicTrainingId && cloud) {
    try {
      const { data } = await cloud.auth.getSession();
      const user = data?.session?.user;
      if (user) {
        const account = authFromSupabaseUser(user);
        const company = account.companyCode ? await resolveCompanyCode(account.companyCode) : null;
        if (company && company.code === account.companyCode && !explicitlySignedOut()) {
          if (!state.companyVerified || state.companyCode !== company.code) state = stateForCompany(company);
          state.auth = account;
          state.selectedRole = account.role;
          cacheWorkspaceForAccess();
        }
      }
    } catch (error) {
      console.warn("Could not restore sign-in.", error);
    }
  }
  render();
  syncHistory(true);
  if (state.auth?.uid) await initCloud();
}

bootstrapApp();

window.addEventListener("online", () => {
  setSyncStatus("pending", "Back online. Syncing pending CrewForge changes...");
  if (workspaceReady) pushCloud(true); else if (state.auth?.uid) initCloud();
  render();
});

window.addEventListener("offline", () => {
  setSyncStatus("offline", "Offline: keep this page open until your edits sync.");
  render();
});
