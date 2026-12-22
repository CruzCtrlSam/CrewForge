// Source text only. No job or attendance examples.
const installationSource = {
  screen: [
    ["1", "Required PPE Worn", "Uso del EPP requerido"],
    ["2", "Falling Objects", "Caída de objetos"],
    ["3", "Excessive Noise", "Ruido excesivo"],
    ["4", "Skytrak Use", "Uso de Skytrak"],
    ["5", "Hand & Power Tools", "Herramientas manuales y eléctricas"],
    ["6", "Welding", "Soldadura"],
    ["7", "Hot Work", "Trabajo en caliente"],
    ["8", "Personnel Badged", "Personal con gafete"],
    ["9", "First Aid Kit Available", "Botiquín disponible"],
    ["10", "Fuel Container in Good Condition", "Recipiente de combustible en buen estado"],
    ["11", "Spill Kit Accessible", "Kit para derrames accesible"],
    ["12", "Fall Hazard", "Riesgo de caída"],
    ["13", "Slippery Surfaces", "Superficies resbalosas"],
    ["14", "Hand Injury", "Lesión en las manos"],
    ["15", "Heat & Cold Stress", "Estrés por calor o frío"],
    ["16", "Ladders", "Escaleras"],
    ["17", "Silica Exposure", "Exposición a sílice"],
    ["18", "Unload Trucks", "Descarga de camiones"],
    ["19", "Welding Units in Good Condition", "Soldadoras en buen estado"],
    ["20", "Traffic Cones Available", "Conos de tránsito disponibles"],
    ["21", "Rigging Equipment Inspected", "Aparejos de izaje inspeccionados"],
    ["22", "Fire Extinguisher Available", "Extintor disponible"],
  ],
  audit: [
    [
      "S.170",
      "Workers adequately protected for cold conditions? Work area protected with wind breaks where possible. Work plan adjusted to reduce duration of exposure, and specify use of buddy system in temps of 10 degrees F or less?",
      "¿Hay protección contra el frío, barreras contra el viento donde sea posible, menos tiempo de exposición y trabajo en parejas a 10 °F o menos?",
    ],
    [
      "S.442",
      "Safe and adequate access is provided to all work areas including elevated platforms and subgrade work locations?",
      "¿Hay acceso seguro y adecuado a todas las áreas, incluidas plataformas elevadas y zonas bajo el nivel del suelo?",
    ],
    [
      "S.443",
      "Project access points are designated with overhead protection provided as necessary?",
      "¿Se identificaron los accesos y se instaló protección superior donde se necesita?",
    ],
    [
      "S.444",
      "Walking paths (interior and exterior) are clear, and free of slip/trip hazards?",
      "¿Están despejados los pasos interiores y exteriores, sin riesgos de resbalones ni tropiezos?",
    ],
    [
      "S.446",
      "Lift plan has been reviewed with crew and is available in the work area. Lifting operations are proceeding according to the plan? Any approved deviations have been redlined in the plan and signed off by responsible parties?",
      "¿Se revisó el plan de izaje con la cuadrilla, está disponible y se sigue? ¿Se marcaron en rojo y firmaron los cambios aprobados por los responsables?",
    ],
    ["S.447", "Taglines are used on all loads?", "¿Se usan cuerdas guía en todas las cargas?"],
    [
      "S.450",
      "Swing radius is properly marked and barricaded?",
      "¿Está marcado y delimitado con barreras el radio de giro?",
    ],
    [
      "S.453",
      "Temporary Systems are protected from damage? (cords elevated off walking/working surface, distribution units positioned out of path of equipment traffic, etc.)",
      "¿Están protegidos los sistemas temporales, con cables elevados y distribuidores fuera del paso de maquinaria?",
    ],
    [
      "S.455",
      "All equipment has been inspected prior to use?",
      "¿Se inspeccionó todo el equipo antes de usarlo?",
    ],
    [
      "S.456",
      "Equipment is used in accordance with manufacturer's recommendations including seat belts being worn?",
      "¿Se usa el equipo según el fabricante, incluido el cinturón de seguridad?",
    ],
    [
      "S.457",
      "Phones, tablets or earbuds are NOT being used while operating equipment, UTVs or vehicles?",
      "¿Se evita usar teléfonos, tabletas o audífonos al operar equipo, vehículos utilitarios u otros vehículos?",
    ],
    [
      "S.460",
      "All workers at heights are protected from falling and fall protection plan has been reviewed by crews?",
      "¿Todos los que trabajan en altura están protegidos y las cuadrillas revisaron el plan contra caídas?",
    ],
    [
      "S.461",
      "All holes are properly covered, marked and secured?",
      "¿Están cubiertos, señalados y asegurados todos los huecos?",
    ],
    [
      "S.462",
      "Alternate protection provided for temporarily removed guardrails and hole covers? Temporarily removed guardrails and hole covers are promptly replaced before leaving area unattended?",
      "¿Hay protección alterna al retirar barandales o tapas y se reinstalan antes de dejar el área sin vigilancia?",
    ],
    [
      "S.463",
      "Primary and Secondary controls are in place. Prevention measures utilized for work at heights (tool tethers, debris netting, edge barriers, hole covers etc.) Protective measures implemented to mitigate potential falling object hazards for workers at lower levels (catch nets/decks, canopies at entrance/egress points, delineation of restricted access/exclusion zones, etc.)?",
      "¿Hay controles primarios y secundarios en altura (amarres de herramientas, mallas, bordes, tapas) y protección para quienes trabajan abajo (redes, plataformas, techos en accesos o zonas restringidas)?",
    ],
    [
      "S.465",
      "All provisions of the Hot Work permit are being met, as authorized by the General Contractor? Fire watch, if required, has no other duties?",
      "¿Se cumple el permiso de trabajo en caliente autorizado por el contratista general y el vigía contra incendios se dedica solo a esa tarea cuando se requiere?",
    ],
    [
      "S.466",
      "Portable fire extinguishers are adequately distributed (travel distance no more than 100 ft.), are current on annual and monthly inspections, and paths to fire extinguishers are clear of obstruction or tripping hazards?",
      "¿Hay extintores a no más de 100 pies de recorrido, con inspecciones anuales y mensuales vigentes y acceso sin obstáculos ni tropiezos?",
    ],
    [
      "S.467",
      "Compressed fuel gas cylinders are properly stored; secured and separate from oxygen cylinders in well ventilated locations?",
      "¿Los cilindros de gas combustible están asegurados, separados del oxígeno y en lugares ventilados?",
    ],
    [
      "S.469",
      "Only approved hand and power tools are on site, used properly and for their intended purpose?",
      "¿Solo se usan herramientas manuales y eléctricas aprobadas, correctamente y para su fin previsto?",
    ],
    [
      "S.470",
      "Tools are in safe working condition; guards, handles, dust collection and other safety features are in place and functioning properly?",
      "¿Están en buen estado las herramientas y funcionan las guardas, mangos, colectores de polvo y demás protecciones?",
    ],
    [
      "S.471",
      "Proper PPE is in use for the tool being used? (Hearing protection, face shields, etc.)",
      "¿Se usa el EPP adecuado para la herramienta, como protección auditiva y caretas?",
    ],
    [
      "S.472",
      "All workers have access to, and know the location of the chemical Safety Data Sheets (SDS)?",
      "¿Todos tienen acceso a las hojas de datos de seguridad (SDS) y saben dónde están?",
    ],
    [
      "S.473",
      "Chemical containers are properly stored and labeled for contents? Secondary Containment is present and free of leaks?",
      "¿Se almacenan y etiquetan bien los productos químicos y hay contención secundaria sin fugas?",
    ],
    [
      "S.474",
      "Water is within reasonable distance of work activities? Adequate shade/shelter for breaks; adequate frequency of breaks?",
      "¿Hay agua cerca, sombra o refugio suficiente y descansos frecuentes?",
    ],
    [
      "S.475",
      "Adequate debris receptacles are available in work area? Active work areas are cleaned as work progresses? Scrap and debris are promptly placed into a receptacle or gondola so no trash hits the floor? Containers emptied frequently to avoid overfilling; no debris piles on floor?",
      "¿Hay suficientes recipientes para basura, se limpia durante el trabajo, se tira la chatarra directamente al contenedor sin dejarla en el piso y se vacían los recipientes antes de llenarse?",
    ],
    [
      "S.476",
      "All work areas are adequately illuminated?",
      "¿Hay iluminación suficiente en todas las áreas?",
    ],
    [
      "S.477",
      "Material handling equipment & rigging has been inspected by a competent person prior to use?",
      "¿Una persona competente inspeccionó el equipo de manejo de materiales y los aparejos de izaje?",
    ],
    [
      "S.478",
      "Material weighing at or above 50lbs is being manually handled by more than one Team Member or by other mechanical means?",
      "¿Se mueven los materiales de 50 libras o más entre varias personas o con ayuda mecánica?",
    ],
    [
      "S.479",
      "Pretask plan cards are in the work area, complete, and signed by crew?",
      "¿Están las tarjetas de planificación previa en el área, completas y firmadas por la cuadrilla?",
    ],
    ["S.480", "Work being performed adheres to the plan?", "¿El trabajo sigue el plan?"],
    [
      "S.481",
      "Rebar, pipe, conduit, fence posts, and similar materials maintained in a fashion that does not create an impalement hazard? (Capped, guarded, etc.)",
      "¿Se protegen las varillas, tubos, conductos, postes y similares con tapas, barreras u otros medios contra el empalamiento?",
    ],
    [
      "S.482",
      "Swing gates or chains are installed at all access points (workers are not required to climb over or through guardrails)?",
      "¿Hay puertas abatibles o cadenas en todos los accesos para evitar pasar por encima o entre barandales?",
    ],
  ],
  reference:
    "1 Mechanical        Damaged PPE/unsanitary PPE                      Maintain Clean. Store in Proper area. Inspect before use.\n4 Motion            Struck By                                       Use of monitor while moving.\n4 Motion            Blind Spots                                     Use of monitor while moving and place cones in the work area.\n4 Motion            Damaged or Not in Good Condition                Inspect before use, proper maintenance.\n5 Mechanical        Damaged or Not in Good Condition                Inspect before use.\n6 Temperature       Fire                                            Inspect welding area before welding. Have fire extinguishers available.\n6 Temperature       Burns                                           Use FR clothing and proper PPE. Ensure water is accessible\n6 Temperature       Welding Unit not in Good Condition              Inspect before use\n10 Temperature      Fire and Spill                                  Fuel kit accessible. Inspection of fire extinguishers must be accessible.\n12 Motion           Injury or Death                                 Protection above 4 feet.\n12 Motion           Falls                                           Use of harness and anchor points.\n12 Motion           Personal Fall Arrest System not damaged Inspect before use\n13 Motion           Falls                                           Inspection walks – working area for tripping hazards\n13 Motion           Falls                                           Use the proper foot protection with slip resistant feature\n14 Mechanical       Pinch Points, Cuts                              Use of proper PPE, Use of 2-man team when needed\n15 Temperature      Heat Stress/ Disorientation/ Heat Stroke        Hydrate, take breaks, monitor the well-being of workers on site\n16 Mechanical       Falls                                           Stay within the center of gravity\n16 Mechanical       Damaged                                         Inspect before use\n16 Mechanical       Accidental Displacement                         Secure from moving or swaying\n16 Mechanical       Improper Use                                    Use as directed by the manufacturer\n18 Motion           Struck By                                       Set up cones and use of monitor\n18 Motion           Skytrak Traffic                                 Set up cones and use of monitor\n18 Motion           Blind Side Injury                               Set up cones and use of monitor, enforce blind spot hazard mitigation\n\fOutside\n                Injury to other workers                    Maintain Cones in place and enforce the working area\nVisitors\nEquipment\n                Struck By                                  Use of high Visibility Vest, outline walking path\nTraffic\nSnakes          Bites                                      Inspect area for snakes\nDeliveries      Drivers injured by ongoing tasks           Ask drivers to stay inside the cab\n                                                           Track weather conditions for things that could affect the successful\nWeather         Mud, Cold, Heat, thunder                   assembly of the units",
  ack: "I hereby acknowledge that the information above is accurate as reported and I authorize publication and distribution of this documentation to appropriate company and project resources.",
};

// Stable task, hazard and control keys. Add new keys instead of reusing retired IDs.
installationSource.tasks = [
  [
    "arrival",
    "Arrival & access|Llegada y acceso",
    [
      [
        "traffic",
        "Vehicle traffic|Tránsito vehicular",
        "routes:Separate walking and delivery routes|Separar rutas peatonales y de entrega",
        "spotter:Assign a trained spotter at blind spots|Asignar un señalero capacitado en puntos ciegos",
      ],
      [
        "slip",
        "Slips and falls|Resbalones y caídas",
        "clear:Clear walking surfaces|Despejar los pasos",
        "edge:Verify edge protection and ladder access|Verificar protecciones de borde y acceso por escalera",
      ],
    ],
  ],
  [
    "stage",
    "Unload & stage bundles|Descarga y acomodo de paquetes",
    [
      [
        "band",
        "Stored energy and rolling bundles|Tensión de flejes y rodamiento",
        "block:Chock and stabilize before release|Calzar y estabilizar antes de soltar",
        "release:Use approved band cutter outside recoil path|Usar cortaflejes aprobado fuera de la trayectoria de rebote",
      ],
      [
        "wildlife",
        "Snakes in bundles and insects|Víboras en paquetes e insectos",
        "inspect:Inspect visually before reaching in|Revisar a la vista antes de meter las manos",
        "isolate:Isolate animals and call trained responders|Aislar el área y llamar a personal capacitado",
      ],
    ],
  ],
  [
    "steel",
    "Carry, tie & place rebar|Acarreo, amarre y colocación",
    [
      [
        "long",
        "Long bar swing and strain|Giro de varillas largas y sobreesfuerzo",
        "route:Clear the full travel and turning path|Despejar la ruta y el espacio de giro",
        "team:Plan coordinated team or mechanical handling|Coordinar la carga en equipo o con maquinaria",
      ],
      [
        "pinch",
        "Pinch, crush and cuts|Atrapamiento, aplastamiento y cortes",
        "hands:Keep hands out of pinch zones using tools|Usar herramientas para alejar las manos",
        "ppe:Verify task-specific hand and eye protection|Verificar protección de manos y ojos",
      ],
      [
        "tie",
        "Repetitive bending and tying|Flexión y amarre repetitivos",
        "rotate:Rotate tasks and plan recovery breaks|Rotar tareas y planear descansos",
        "tools:Select suitable reach tools|Elegir herramientas de alcance adecuado",
      ],
      [
        "impale",
        "Exposed ends|Puntas expuestas",
        "guard:Verify impalement-rated protection|Verificar protección certificada contra empalamiento",
        "barrier:Restrict access to exposed steel|Restringir el acceso a puntas expuestas",
      ],
      [
        "cage",
        "Cage collapse during placement|Colapso de jaula durante la colocación",
        "brace:Verify engineered bracing plan|Verificar plan de arriostramiento de ingeniería",
        "release:Confirm stability before releasing rigging|Confirmar estabilidad antes de soltar aparejos",
      ],
    ],
  ],
  [
    "lift",
    "Rigging & lifting|Aparejos e izaje",
    [
      [
        "capacity",
        "Load weight and crane support|Peso de carga y apoyo de grúa",
        "weight:Verify weight, radius and capacity against lift plan|Verificar peso, radio y capacidad según el plan",
        "ground:Verify ground support and outrigger plan|Verificar terreno y plan de estabilizadores",
        "gear:Competent person checks rated rigging|Persona competente revisa capacidad y estado de aparejos",
      ],
      [
        "swing",
        "Suspended loads and swing radius|Cargas suspendidas y radio de giro",
        "zone:Barricade swing and drop zones, keep people clear|Delimitar giro y caída, retirar al personal",
        "radio:Confirm signal person, communication and stop signal|Confirmar señalero, comunicación y señal de alto",
      ],
    ],
  ],
  [
    "pier",
    "Piers & excavations|Pilas y excavaciones",
    [
      [
        "collapse",
        "Unstable soil and access|Terreno inestable y acceso",
        "system:Competent person verifies protective system|Persona competente verifica el sistema de protección",
        "exit:Confirm safe access and egress|Confirmar entrada y salida seguras",
      ],
      [
        "entry",
        "Water and hazardous atmosphere|Agua y atmósfera peligrosa",
        "water:Verify water control before entry|Verificar control de agua antes de entrar",
        "air:Review entry permit, monitoring and rescue requirements|Revisar permiso de entrada, monitoreo y rescate",
      ],
      [
        "utility",
        "Buried utilities|Servicios enterrados",
        "locate:Verify utility locations with owner|Confirmar ubicación con el propietario",
        "protect:Review excavation limits and isolation|Revisar límites de excavación y aislamiento",
      ],
    ],
  ],
  [
    "power",
    "Transmission & substations|Transmisión y subestaciones",
    [
      [
        "conduct",
        "Conductive rebar near energized lines|Varilla conductora cerca de líneas energizadas",
        "owner:Confirm isolation or approved clearances with utility and qualified person|Confirmar aislamiento o distancias autorizadas con compañía eléctrica y persona calificada",
        "limit:Mark boundaries accounting for full bar and boom reach|Marcar límites considerando alcance total de varilla y pluma",
      ],
    ],
  ],
  [
    "weather",
    "Weather & exposure|Clima y exposición",
    [
      [
        "thermal",
        "Heat and cold|Calor y frío",
        "rest:Plan hydration, shelter and recovery breaks|Planear hidratación, refugio y descansos",
        "buddy:Assign buddies to check symptoms|Asignar compañeros para vigilar síntomas",
      ],
      [
        "storm",
        "Lightning and wind|Rayos y viento",
        "monitor:Monitor weather and site stop criteria|Vigilar clima y criterios de suspensión",
        "shelter:Identify shelter and secure loose materials|Ubicar refugio y asegurar materiales sueltos",
      ],
    ],
  ],
  [
    "site",
    "Shared work areas|Áreas compartidas",
    [
      [
        "trades",
        "Adjacent trades and overhead hazards|Otros oficios y riesgos por arriba",
        "sequence:Coordinate schedules and overhead work|Coordinar horarios y trabajo en altura",
        "exclude:Establish exclusion zones below|Delimitar zonas de exclusión abajo",
      ],
      [
        "dust",
        "Silica and noise|Sílice y ruido",
        "silica:Verify dust controls and respiratory plan|Verificar control de polvo y plan respiratorio",
        "noise:Review exposure and hearing protection|Revisar exposición y protección auditiva",
      ],
      [
        "equipment",
        "Equipment and powered tools|Maquinaria y herramientas eléctricas",
        "pre:Inspect guards and remove defective units|Revisar guardas y retirar equipos defectuosos",
        "operator:Verify operator authorization|Verificar autorización del operador",
      ],
    ],
  ],
  [
    "remote",
    "Remote response|Respuesta en sitios remotos",
    [
      [
        "delay",
        "Delayed emergency response|Demora de auxilio",
        "gps:Verify coordinates and ambulance meeting point|Verificar coordenadas y punto de encuentro con ambulancia",
        "call:Test communications and backup plan|Probar comunicación y plan alterno",
      ],
    ],
  ],
  [
    "weld",
    "Welding & hot work|Soldadura y trabajo en caliente",
    [
      [
        "fire",
        "Fire and sparks|Incendio y chispas",
        "permit:Verify site authorization and qualified approved welder|Verificar autorización y soldador calificado y aprobado",
        "watch:Remove combustibles and verify fire watch and extinguishers|Retirar combustibles y verificar vigía y extintores",
      ],
      [
        "fume",
        "Fumes and galvanized coatings|Humos y galvanizado",
        "coat:Identify coatings and review SDS|Identificar recubrimientos y revisar hojas de seguridad",
        "vent:Verify ventilation and respiratory controls|Verificar ventilación y protección respiratoria",
      ],
      [
        "arc",
        "Arc and electrical exposure|Arco y riesgo eléctrico",
        "screen:Verify shields and welding PPE|Verificar pantallas y EPP de soldadura",
        "leads:Inspect leads, grounding and connections|Revisar cables, tierra y conexiones",
      ],
      [
        "gas",
        "Gas cylinders|Cilindros de gas",
        "secure:Secure and separate cylinders per site plan|Asegurar y separar cilindros según el plan",
        "leak:Check hoses and fittings for leaks|Revisar fugas en mangueras y conexiones",
      ],
    ],
  ],
];
