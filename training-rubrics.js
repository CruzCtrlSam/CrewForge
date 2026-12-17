const trainingRubricTopics = {
  "bender-operator": [
    ["Die selection and guarding","Seleccion de dados y resguardos","Verify the tooling, guarding, and material support for the bend.","Verificar los dados, resguardos y soportes para el doblez."],
    ["Observed bend","Doblez observado","Observe positioning, the bend cycle, and the finished angle.","Observar la colocacion, el ciclo de doblez y el angulo final."]
  ],
  "radius-bender-operator": [
    ["Roll setup","Ajuste de rodillos","Verify roll condition, radius settings, and pinch-point controls.","Verificar los rodillos, el ajuste del radio y los controles de atrapamiento."],
    ["Radius verification","Verificacion del radio","Observe feeding and verify the finished radius and flat spots.","Observar la alimentacion y verificar el radio final y las zonas planas."]
  ],
  "shear-line-operator": [
    ["Shear readiness","Preparacion de la guillotina","Verify guards, hold-downs, blade condition, and length settings.","Verificar resguardos, sujetadores, cuchillas y ajustes de longitud."],
    ["Observed cut and staging","Corte y acomodo observados","Observe feeding, cutting, and safe stacking of sharp stock.","Observar la alimentacion, el corte y el apilado seguro de piezas con bordes filosos."]
  ],
  "bender-helper": [
    ["Press brake helper boundaries","Limites del ayudante de prensa","Identify safe hand positions, swing zones, and who controls the machine.","Identificar posiciones seguras de las manos, zonas de giro y quien controla la maquina."],
    ["Support and communication","Apoyo y comunicacion","Observe material support, signals, and stop-work response.","Observar el apoyo del material, las senales y la respuesta para detener el trabajo."]
  ],
  "radius-bender-helper": [
    ["Roller approach","Acercamiento a los rodillos","Identify roller pinch points and safe positions around curved stock.","Identificar puntos de atrapamiento y posiciones seguras cerca del material curvado."],
    ["Guiding stock","Guiado del material","Observe stock support and communication without touching controls or reaching into rolls.","Observar el apoyo y la comunicacion sin tocar controles ni acercarse a los rodillos."]
  ],
  "shear-line-helper": [
    ["Shear helper boundaries","Limites del ayudante de guillotina","Identify blade, hold-down, and sharp-edge hazards and safe standing zones.","Identificar los peligros de cuchillas, sujetadores y bordes, y las zonas seguras."],
    ["Material handoff","Entrega de material","Observe coordinated feeding and stacking from safe positions.","Observar la alimentacion y el apilado coordinados desde posiciones seguras."]
  ],
  "double-bender-operator": [
    ["Dual-head setup","Ajuste de dos cabezales","Verify both heads, tooling, and clearance through both swing zones.","Verificar ambos cabezales, dados y espacio libre en ambas zonas de giro."],
    ["Observed dual-head cycle","Ciclo de dos cabezales observado","Observe the bend sequence and verify angles and spacing.","Observar la secuencia de doblez y verificar angulos y separacion."]
  ],
  "automatic-bender-operator": [
    ["Feed system readiness","Preparacion del alimentador","Review the feed path, guards, and escalation for jams and unexpected motion.","Revisar la ruta de alimentacion, resguardos y respuesta ante atascos y movimientos inesperados."],
    ["Observed automatic run","Ciclo automatico observado","Verify program selection, sample dimensions, and controlled stop response.","Verificar la seleccion del programa, las dimensiones de muestra y la respuesta de paro."]
  ],
  "spiral-bender-operator": [
    ["Spiral setup and restraint","Ajuste y sujecion de espirales","Review guide settings, material restraint, and the rotating stock exclusion zone.","Revisar ajustes de guias, sujecion y zona de exclusion del material giratorio."],
    ["Observed spiral run","Ciclo de espiral observado","Verify dimensions, pitch, and safe handling of the finished spiral.","Verificar dimensiones, paso y manejo seguro de la espiral terminada."]
  ],
  "rigging-safety": [
    ["Rigging inspection and selection","Inspeccion y seleccion de aparejos","Verify sling and hardware condition, ratings, and suitability for the planned lift.","Verificar el estado, la capacidad y la idoneidad de eslingas y accesorios para el izaje."],
    ["Observed rigging and load control","Aparejo y control de carga observados","Observe load balance, communication, and keeping personnel out of the load path.","Observar el equilibrio de la carga, la comunicacion y la exclusion de personal de su trayectoria."]
  ],
  "forklift-operator": [
    ["Truck inspection and capacity","Inspeccion y capacidad del montacargas","Verify pre-use checks and interpretation of the data plate for the load and attachment.","Verificar la inspeccion previa y la interpretacion de la placa para la carga y el accesorio."],
    ["Observed pickup and travel","Recogida y traslado observados","Observe pickup, pedestrian awareness, travel, stacking, and parking.","Observar recogida, atencion a peatones, traslado, apilado y estacionamiento."]
  ],
  "crane-operator": [
    ["Crane and lift readiness","Preparacion de la grua y del izaje","Verify crane controls, pre-use inspection, and applicable load limits.","Verificar controles, inspeccion previa y limites de carga aplicables."],
    ["Observed lift and landing","Izaje y descenso observados","Observe the test lift, communication, load travel, and stable landing.","Observar el izaje de prueba, la comunicacion, el traslado y el descenso estable."]
  ],
  "telehandler-operator": [
    ["Boom configuration and load chart","Configuracion de pluma y tabla de cargas","Verify site conditions, attachment, and capacity for the planned reach.","Verificar condiciones del terreno, accesorio y capacidad para el alcance previsto."],
    ["Observed travel and placement","Traslado y colocacion observados","Observe travel, boom control, load placement, and parking.","Observar traslado, control de la pluma, colocacion y estacionamiento."]
  ],
  "signal-person": [
    ["Signals and communication plan","Senales y plan de comunicacion","Verify hand and radio signals, visibility, and the response to lost communication.","Verificar senales manuales y de radio, visibilidad y respuesta ante perdida de comunicacion."],
    ["Observed signaling exercise","Ejercicio de senales observado","Observe clear commands and stop signals during a simulated lift.","Observar comandos claros y senales de paro durante un izaje simulado."]
  ],
  "aerial-lift-operator": [
    ["Pre-use and site assessment","Inspeccion previa y evaluacion del area","Verify platform controls, capacity, surface conditions, and overhead hazards.","Verificar controles, capacidad, condiciones del suelo y peligros aereos."],
    ["Observed platform operation","Operacion de plataforma observada","Observe positioning, access, applicable fall protection, and lowering.","Observar colocacion, acceso, proteccion contra caidas aplicable y descenso."]
  ],
  "machine-guarding-loto": [
    ["Guards and energy sources","Resguardos y fuentes de energia","Identify hazards, safeguards, and authorized versus affected roles.","Identificar peligros, resguardos y funciones del personal autorizado y afectado."],
    ["Role-specific verification","Verificacion segun la funcion","Evaluate understanding of the site procedure and observe isolation verification only for authorized trainees.","Evaluar el procedimiento del sitio y observar la verificacion del aislamiento solo para personal autorizado."]
  ],
  "fall-protection": [
    ["Equipment and site hazards","Equipo y peligros del sitio","Review inspection, fit, anchor selection, clearance, and rescue arrangements.","Revisar inspeccion, ajuste, seleccion de anclaje, espacio libre y plan de rescate."],
    ["Observed fit and connection","Ajuste y conexion observados","Observe equipment fit and correct connection in a controlled exercise.","Observar el ajuste y la conexion correcta en un ejercicio controlado."]
  ],
  "heat-illness": [
    ["Heat risk and prevention","Riesgo por calor y prevencion","Review symptoms, acclimatization, water, rest, and cooling arrangements.","Revisar sintomas, aclimatacion, agua, descanso y opciones de enfriamiento."],
    ["Response scenario","Escenario de respuesta","Ask the trainee to recognize warning signs and explain how to get help promptly.","Pedir que reconozca senales de alerta y explique como pedir ayuda de inmediato."]
  ],
  "fire-extinguisher": [
    ["Alarm and evacuation","Alarma y evacuacion","Review site alarms, escape routes, and the limits of employee extinguisher use.","Revisar alarmas, rutas de evacuacion y limites del uso de extintores por empleados."],
    ["Role-specific scenario","Escenario segun la funcion","Verify evacuation decisions and, for designated users, evaluate the assigned extinguisher procedure.","Verificar decisiones de evacuacion y, para usuarios designados, evaluar el procedimiento asignado."]
  ],
  "welding-hot-work": [
    ["Hot work setup and permit","Preparacion y permiso de trabajo en caliente","Verify the permit, 35-ft combustible controls, ventilation, screens, and fire watch before work.","Verificar el permiso, el control de combustibles a 35 pies, la ventilacion, las pantallas y la vigilancia de incendios antes del trabajo."],
    ["Observed welding/cutting and shutdown","Soldadura/corte y cierre observados","Observe safe equipment use, PPE, cylinder handling, and proper shutdown with the fire-watch period.","Observar el uso seguro del equipo, el EPP, el manejo de cilindros y el cierre correcto con el periodo de vigilancia de incendios."]
  ],
  "custom-competency": [
    ["Task scope and hazards","Alcance y peligros de la tarea","Document company-specific duties, hazards, restrictions, and expected performance.","Documentar tareas, peligros, restricciones y desempeno esperado de la compania."],
    ["Observed task or knowledge check","Tarea observada o verificacion de conocimientos","Record the evidence against the company-defined evaluation criteria.","Registrar la evidencia segun los criterios definidos por la compania."]
  ]
};

function trainingTemplateRubric(templateId) {
  const topic = trainingRubricTopics[templateId];
  if (!topic) return [];
  const signoffs = [["Trainer", "Instructor"], ["Trainer + Safety", "Instructor y Seguridad"], ["Safety", "Seguridad"]];
  return [...topic, ["Record the outcome", "Registrar el resultado",
    "Record the evaluation outcome, any restrictions, and follow-up if needed.",
    "Registrar el resultado, las restricciones y el seguimiento si corresponde."]].map(
    ([title, titleEs, objective, objectiveEs], index) => ({
      id: ["hazards", "independent", "certification"][index], title, titleEs, objective, objectiveEs,
      signoffBy: signoffs[index][0], signoffByEs: signoffs[index][1]
    }));
}
