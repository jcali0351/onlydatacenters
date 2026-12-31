import { MISSIONS, CHARACTERS, ACTS, resolveMission } from "/workspace/odc-matrix-game/lanes/07-campaign/missions.js";
const errors = [], lengths = [], ids = new Set();
const ok = (c, m) => { if (!c) errors.push(m); };
const chars = new Set(CHARACTERS.map(c => c.id));
const unique = id => { ok(typeof id === "string" && id.length > 0, "bad id"); ok(!ids.has(id), "duplicate id " + id); ids.add(id); };
const checkLine = (l, where, trigger = true) => {
  ok(chars.has(l.speaker), where + " unknown speaker " + l.speaker);
  ok(typeof l.line === "string" && l.line.trim(), where + " empty line");
  const n = l.line.trim().split(/\s+/).length;
  lengths.push(n);
  ok(n < 15, where + " long line: " + l.line);
  ok(!/[()\[\]]/.test(l.line), where + " possible stage direction");
  if (trigger) ok(typeof l.trigger === "string" && l.trigger, where + " missing trigger");
};
ok(CHARACTERS.length >= 4, "characters");
ok(ACTS.length === 5, "acts");
for (const a of ACTS) {
  ok(a.title && a.scale && a.scale.label && a.arc, "act fields " + a.id);
  for (const id of a.missions) ok(MISSIONS.some(m => m.id === id && m.act === a.id), "act mission " + id);
}
for (const m of MISSIONS) {
  unique(m.id);
  for (const k of ["id","act","title","scale","briefing","objectives","failStates","rewards","branch","beats","dialogue"]) ok(m[k] !== undefined && m[k] !== null, m.id + " missing " + k);
  ok(typeof m.scale === "number" && m.scale > 0, m.id + " scale");
  const a = ACTS.find(a => a.id === m.act);
  ok(a && m.scale >= a.scale.min && m.scale <= a.scale.max, m.id + " scale range");
  for (const k of ["objectives","failStates","beats","dialogue"]) ok(Array.isArray(m[k]) && m[k].length > 0, m.id + " " + k + " empty");
  const objs = [...m.objectives];
  for (const p of ["engineer","security"]) {
    const b = m.branch?.[p];
    ok(b && b.objective && b.dialogue?.length && b.reward, m.id + " branch " + p);
    if (!b) continue;
    ok(b.objective.replaces === undefined || m.objectives.some(x => x.id === b.objective.replaces), m.id + " replaces " + p);
    const r0 = resolveMission(m, p);
    const graph = new Map(r0.objectives.map(x => [x.id, x.after || []]));
    const visit = (id, stack = []) => {
      if (stack.includes(id)) { errors.push(m.id + " cycle " + id); return; }
      for (const dep of graph.get(id) || []) visit(dep, [...stack, id]);
    };
    for (const id of graph.keys()) visit(id);
    objs.push(b.objective, ...(b.extraObjectives || []));
    b.dialogue.forEach(l => checkLine(l, m.id + " " + p));
    const r = resolveMission(m, p);
    const set = new Set(r.objectives.map(x => x.id));
    for (const x of r.objectives) {
      for (const dep of x.after || []) ok(set.has(dep), m.id + " " + p + " unresolved dependency " + dep);
      if (x.encounterRef) ok(set.has(x.encounterRef), m.id + " encounter ref");
    }

    for (const l of r.dialogue) if (l.trigger.startsWith("objective:")) ok(r.objectives.some(x=>x.id===l.trigger.slice(10)), m.id+" resolved trigger "+l.trigger);  }
  const objIds = new Set(objs.map(x => x.id));
  for (const x of objs) {
    unique(x.id);
    ok(x.type && x.text, m.id + " objective fields");
    ok(x.target !== undefined || x.count !== undefined, x.id + " no target/count");
  }
  for (const f of m.failStates) ok(f.id && f.type && f.text, m.id + " fail");
  for (const at of ["intro","midpoint","outro","onFail"]) ok(m.beats.some(b => b.at === at), m.id + " missing beat " + at);
  for (const b of m.beats) {
    unique(b.id);
    ok(b.shot && b.description && Array.isArray(b.lines), b.id + " beat");
    b.lines.forEach(l => checkLine(l, b.id, false));
  }
  for (const l of m.dialogue) {
    checkLine(l, m.id);
    if (l.trigger.startsWith("objective:")) ok(objIds.has(l.trigger.slice(10)), m.id + " trigger " + l.trigger);
  }
}
const text = JSON.stringify({MISSIONS, CHARACTERS, ACTS});
for (const w of ["Google","Amazon","Microsoft","Apple","Meta","Nvidia","OpenAI","Madison","Chicago","Osaka","New York","Germany"]) if (new RegExp("\\b"+w+"\\b","i").test(text)) errors.push("real-world term " + w);
console.log(JSON.stringify({missions:MISSIONS.length, byAct:Object.fromEntries(ACTS.map(a=>[a.id,MISSIONS.filter(m=>m.act===a.id).length])), characters:CHARACTERS.length, lines:lengths.length, maxWords:Math.max(...lengths), averageWords:+(lengths.reduce((a,b)=>a+b,0)/lengths.length).toFixed(2), errors},null,2));
process.exitCode = errors.length ? 1 : 0;
