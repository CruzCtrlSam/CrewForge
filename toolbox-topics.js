"use strict";
(function(root){
  const groups = [
    ["Equipment & tools","Equipo y herramientas",[
      ["Aerial Lifts","Plataformas elevadoras"],
      ["Forklifts and Powered Industrial Vehicles","Montacargas y vehículos industriales motorizados"],
      ["Hand and Power Tools","Herramientas manuales y eléctricas"],
      ["Mobile Equipment","Equipo móvil"],
      ["Welding Safety Program","Seguridad en trabajos de soldadura"]
    ]],
    ["Hazard prevention","Prevención de riesgos",[
      ["Compressed Gases Program","Seguridad con gases comprimidos"],
      ["Electrical Safety Awareness","Prevención de riesgos eléctricos"],
      ["Fall Protection","Protección contra caídas"],
      ["Hazard Communication","Comunicación de peligros (HazCom)"],
      ["Hazard Identification and Assessment","Identificación de peligros y evaluación de riesgos"],
      ["Lockout/Tagout (LOTO)","Bloqueo y etiquetado (LOTO)"]
    ]],
    ["Emergency response","Respuesta a emergencias",[
      ["Emergency Action Plan","Plan de acción ante emergencias"],
      ["Fire Protection","Protección contra incendios"],
      ["First Aid","Primeros auxilios"]
    ]],
    ["PPE & occupational health","EPP y salud ocupacional",[
      ["Bloodborne Pathogens","Patógenos transmitidos por la sangre"],
      ["Heat Illness Prevention","Prevención de enfermedades por calor"],
      ["Noise Awareness","Concientización sobre el ruido"],
      ["Noise, Hearing and Protection","Ruido y protección auditiva"],
      ["Personal Protective Equipment","Equipo de protección personal (EPP)"]
    ]]
  ];
  const catalog=groups.flatMap(g=>g[2]);
  const normalize=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  const search=(query)=>groups.map(([en,es,topics])=>[en,es,topics.filter(pair=>normalize([en,es,...pair].join(" ")).includes(normalize(query)))]).filter(g=>g[2].length);
  const label=value=>catalog.find(t=>t[0]===value)||[value,value.startsWith("Other: ")?"Otro: "+value.slice(7):value];
  const summary=values=>Array.isArray(values)&&values.length?values.join("; "):"";
  function mount(host,initial=[],onChange=()=>{}){
    if(!host)return null;
    let selected=[...new Set(initial)].filter(v=>typeof v==="string"&&(catalog.some(t=>t[0]===v)||v.startsWith("Other: ")));
    const doc=host.ownerDocument;
    const el=(tag,cls,text)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
    const button=(cls,text)=>{const b=el("button",cls,text);b.type="button";return b;};
    host.replaceChildren();host.classList.add("toolbox-topic-picker");
    const tags=el("div","topic-tags"),toggle=button("topic-toggle","Choose topics / Elegir temas");
    toggle.setAttribute("aria-expanded","false");
    const panel=el("div","topic-panel");panel.hidden=true;
    const input=el("input","topic-search");input.type="search";input.placeholder="Search / Buscar…";input.setAttribute("aria-label","Search topics / Buscar temas");input.autocomplete="off";
    const list=el("div","topic-options");list.setAttribute("role","group");list.setAttribute("aria-label","Topics / Temas");
    const other=el("input","topic-other");other.maxLength=100;other.placeholder="Other custom topic / Otro tema";other.setAttribute("aria-label","Custom topic / Otro tema");
    const add=button("topic-add","Add / Agregar"),done=button("topic-done","Done / Listo"),custom=el("div","topic-custom");
    custom.append(other,add);panel.append(input,list,custom,done);
    host.append(tags,toggle,panel);
    function notify(){renderTags();renderList();onChange([...selected]);}
    function renderTags(){
      tags.replaceChildren();
      selected.forEach(value=>{
        const [en,es]=label(value), chip=button("topic-chip",en+" · "+es+" ×");
        chip.setAttribute("aria-label","Remove "+en+" / Quitar "+es);
        chip.title=es;
        chip.addEventListener("click",()=>{selected=selected.filter(v=>v!==value);notify();});
        tags.append(chip);
      });
      toggle.textContent=selected.length?selected.length+" selected · Change / seleccionados · Cambiar":"Choose topics / Elegir temas";
    }
    function renderList(){
      list.replaceChildren();
      for(const [en,es,topics] of search(input.value)){
        const group=el("div","topic-group",en+" / "+es);list.append(group);
        for(const [value,spanish] of topics){
          const checked=selected.includes(value),item=button("topic-option","");
          item.setAttribute("aria-pressed",String(checked));
          item.append(el("span","topic-check",checked?"✓":"+"),el("span","topic-en",value),el("span","topic-es",spanish));
          item.addEventListener("click",()=>{if(checked)selected=selected.filter(v=>v!==value);else if(selected.length<20)selected.push(value);notify();});
          list.append(item);
        }
      }
      if(!list.children.length)list.append(el("p","topic-empty","No matches / Sin resultados"));
    }
    const close=()=>{panel.hidden=true;toggle.setAttribute("aria-expanded","false");};
    toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden){renderList();input.focus();}};
    done.onclick=()=>{close();toggle.focus();};
    input.addEventListener("input",renderList);
    panel.addEventListener("keydown",ev=>{if(ev.key==="Escape"){ev.preventDefault();close();toggle.focus();}if(ev.key==="Enter"&&(ev.target===input||ev.target===other)){ev.preventDefault();if(ev.target===other)add.click();}});
    add.onclick=()=>{const value=other.value.trim();if(value&&selected.length<20){const topic="Other: "+value;if(!selected.includes(topic))selected.push(topic);other.value="";notify();}};
    renderTags();renderList();
    return {get values(){return [...selected];}};
  }
  const api={groups,catalog,search,summary,mount};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.ToolboxTopics=api;
})(typeof globalThis!=="undefined"?globalThis:this);
