"use strict";
const fieldAuditChecks = [
  ["ppe", "PPE in use", "EPP en uso"],
  ["jha", "JHA available", "JHA disponible"],
  ["permits", "Required permits on hand", "Permisos requeridos disponibles"],
  ["housekeeping", "Housekeeping acceptable", "Orden y limpieza aceptable"],
  ["equipment", "Equipment inspected", "Equipo inspeccionado"],
  ["fire", "Fire extinguishers checked", "Extintores revisados"],
  ["rigging", "Rigging inspected", "Rigging inspeccionado"],
  ["client", "Client requirements met", "Requisitos del cliente cumplidos"]
];
const fieldAuditTypes = {
  standard: { id: "standard", label: "Quick Field Audit", labelEs: "Auditoria rapida de campo" },
  reliableRebarGeneral: { id: "reliable-rebar-general", label: "General Safety Inspection", labelEs: "Inspeccion general de seguridad" }
};
const reliableRebarSafetyInspectionChecks = [
  { code: "S.170", en: "Are workers adequately protected for cold conditions, with wind breaks where possible, reduced exposure, and a buddy system at 10 degrees F or below?", es: "Los trabajadores estan protegidos adecuadamente contra el frio, con barreras contra el viento cuando sea posible, menor exposicion y sistema de companeros a 10 grados F o menos?" },
  { code: "S.442", en: "Is safe and adequate access provided to all work areas, including elevated platforms and subgrade work locations?", es: "Se proporciona acceso seguro y adecuado a todas las areas de trabajo, incluidas plataformas elevadas y areas bajo nivel?" },
  { code: "S.443", en: "Are project access points designated and provided with overhead protection where necessary?", es: "Los puntos de acceso al proyecto estan designados y cuentan con proteccion superior cuando es necesario?" },
  { code: "S.444", en: "Are interior and exterior walking paths clear and free of slip and trip hazards?", es: "Los caminos peatonales interiores y exteriores estan despejados y libres de riesgos de resbalones y tropiezos?" },
  { code: "S.446", en: "Has the lift plan been reviewed with the crew and made available in the work area, with lifting operations and approved redlined deviations following the plan?", es: "El plan de izaje fue revisado con la cuadrilla y esta disponible en el area, y las operaciones y desviaciones aprobadas y marcadas siguen el plan?" },
  { code: "S.447", en: "Are taglines used on all loads?", es: "Se usan cuerdas guia en todas las cargas?" },
  { code: "S.450", en: "Is the swing radius properly marked and barricaded?", es: "El radio de giro esta debidamente marcado y acordonado?" },
  { code: "S.453", en: "Are temporary systems protected from damage, including elevated cords and distribution units kept out of equipment traffic?", es: "Los sistemas temporales estan protegidos contra danos, incluidos cables elevados y unidades de distribucion fuera del trafico de equipos?" },
  { code: "S.455", en: "Has all equipment been inspected before use?", es: "Todo el equipo fue inspeccionado antes de usarse?" },
  { code: "S.456", en: "Is equipment used according to the manufacturer's recommendations, including use of seat belts?", es: "El equipo se usa de acuerdo con las recomendaciones del fabricante, incluido el uso de cinturones de seguridad?" },
  { code: "S.457", en: "Are phones, tablets, and earbuds not being used while operating equipment, UTVs, or vehicles?", es: "Se evita el uso de telefonos, tabletas y audifonos al operar equipos, UTV o vehiculos?" },
  { code: "S.460", en: "Are workers at height protected from falls, and has the fall-protection plan been reviewed with the crews?", es: "Los trabajadores en altura estan protegidos contra caidas y el plan de proteccion contra caidas fue revisado con las cuadrillas?" },
  { code: "S.461", en: "Are all holes properly covered, marked, and secured?", es: "Todos los huecos estan debidamente cubiertos, marcados y asegurados?" },
  { code: "S.462", en: "Is alternate protection provided when guardrails or hole covers are removed, and are they promptly replaced before the area is left unattended?", es: "Se proporciona proteccion alterna al retirar barandales o cubiertas y se reinstalan antes de dejar el area sin vigilancia?" },
  { code: "S.463", en: "Are primary and secondary controls in place to prevent falling objects and protect workers at lower levels?", es: "Existen controles primarios y secundarios para prevenir objetos que caen y proteger a trabajadores en niveles inferiores?" },
  { code: "S.465", en: "Are all hot-work permit requirements being met, and does the fire watch have no other duties when required?", es: "Se cumplen todos los requisitos del permiso de trabajo en caliente y el vigilante de incendios no tiene otras tareas cuando se requiere?" },
  { code: "S.466", en: "Are portable fire extinguishers properly distributed, current on inspections, and accessible without obstructions or trip hazards?", es: "Los extintores portatiles estan bien distribuidos, con inspecciones vigentes y accesibles sin obstrucciones ni riesgos de tropiezo?" },
  { code: "S.467", en: "Are compressed fuel-gas cylinders secured, properly stored, and separated from oxygen cylinders in ventilated areas?", es: "Los cilindros de gas combustible estan asegurados, almacenados correctamente y separados de los cilindros de oxigeno en areas ventiladas?" },
  { code: "S.469", en: "Are only approved hand and power tools on site, used correctly and for their intended purpose?", es: "Solo hay herramientas manuales y electricas aprobadas y se usan correctamente para su proposito previsto?" },
  { code: "S.470", en: "Are tools in safe working condition with guards, handles, dust collection, and other safety features installed and functioning?", es: "Las herramientas estan en condiciones seguras, con guardas, mangos, recoleccion de polvo y otros dispositivos instalados y funcionando?" },
  { code: "S.471", en: "Is the proper PPE being used for each tool, including hearing protection and face shields when required?", es: "Se usa el EPP adecuado para cada herramienta, incluida proteccion auditiva y careta cuando se requiere?" },
  { code: "S.472", en: "Do all workers have access to and know the location of chemical Safety Data Sheets?", es: "Todos los trabajadores tienen acceso y conocen la ubicacion de las Hojas de Datos de Seguridad de productos quimicos?" },
  { code: "S.473", en: "Are chemical containers properly stored and labeled, with secondary containment present and free of leaks?", es: "Los recipientes quimicos estan almacenados y etiquetados correctamente, con contencion secundaria presente y sin fugas?" },
  { code: "S.474", en: "Is drinking water reasonably close to the work, with adequate shade or shelter and appropriate break frequency?", es: "Hay agua potable cerca del trabajo, sombra o refugio adecuado y descansos con frecuencia apropiada?" },
  { code: "S.475", en: "Are adequate debris containers available, work areas cleaned as work progresses, and containers emptied before overfilling?", es: "Hay recipientes adecuados para desechos, se limpian las areas conforme avanza el trabajo y se vacian antes de sobrellenarse?" },
  { code: "S.476", en: "Are all work areas adequately illuminated?", es: "Todas las areas de trabajo tienen iluminacion adecuada?" },
  { code: "S.477", en: "Has material-handling equipment and rigging been inspected by a competent person before use?", es: "El equipo de manejo de materiales y rigging fue inspeccionado por una persona competente antes de usarse?" },
  { code: "S.478", en: "Is material weighing 50 pounds or more handled by more than one team member or by mechanical means?", es: "El material de 50 libras o mas se maneja entre mas de una persona o con medios mecanicos?" },
  { code: "S.479", en: "Are pretask plan cards in the work area, complete, and signed by the crew?", es: "Las tarjetas del plan previo a la tarea estan en el area, completas y firmadas por la cuadrilla?" },
  { code: "S.480", en: "Does the work being performed follow the plan?", es: "El trabajo que se realiza sigue el plan?" },
  { code: "S.481", en: "Are rebar, pipe, conduit, fence posts, and similar materials capped or guarded to prevent impalement hazards?", es: "La varilla, tuberia, conduit, postes y materiales similares estan protegidos o cubiertos para evitar riesgos de empalamiento?" },
  { code: "S.482", en: "Are swing gates or chains installed at all access points so workers do not climb over or through guardrails?", es: "Hay puertas abatibles o cadenas en todos los accesos para que nadie tenga que pasar por encima o entre barandales?" }
];
