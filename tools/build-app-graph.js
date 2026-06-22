const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

// Spec viva: id, fichero, intencion. depends_on se calcula leyendo el codigo.
const modules = [
  { id: "main",               file: "app/main.js",
    role: "DOM, eventos, render, estado vivo, prompts, guardado/carga",
    open_when: ["flujo UI", "sincronizacion", "acciones de botones", "pegamento entre modulos"] },
  { id: "rules-engine",       file: "app/rules-engine.js",
    role: "turnos, fases, prioridad, pila, acciones visibles",
    open_when: ["timing", "acciones legales visibles", "fase/prioridad", "destino de resolucion"] },
  { id: "command-engine",     file: "app/command-engine.js",
    role: "comandos JSON de agentes a mutaciones de estado",
    open_when: ["comandos IA", "movimientos por zonas", "validacion antes de mutar"] },
  { id: "card-analyzer",      file: "app/card-analyzer.js",
    role: "semantica local/cacheable de cartas",
    open_when: ["cardEngineIndex", "regex de oracle_text", "acciones por texto de carta"] },
  { id: "library-search",     file: "app/library-search.js",
    role: "busquedas en biblioteca, filtros, carrusel",
    open_when: ["tutores", "fetchlands", "Chaos Warp", "filtros de biblioteca"] },
  { id: "action-orchestrator", file: "app/action-orchestrator.js",
    role: "lista unica de acciones legales para actor X (UI, IA rival, agente estilo)",
    open_when: ["legal actions", "que puede hacer el rival", "que botones mostrar", "agente IA elige accion"] },
  { id: "spell-resolver",     file: "app/spell-resolver.js",
    role: "efectos heuristica de hechizos no permanentes",
    open_when: ["resolver hechizos", "counterspell", "damage/destroy/exile/tokens"] },
  { id: "ai-style-prototype", file: "app/ai-style-prototype.js",
    role: "packet publico para agente que imita estilo",
    open_when: ["F4", "hidden info", "perfil rival", "prompt IA"] },
  { id: "ai-rival",           file: "app/ai-rival.js",
    role: "rival heuristico offline",
    open_when: ["auto-pass", "combate rival", "robo rival"] },
  { id: "state-core",         file: "app/state-core.js",
    role: "estado inicial y normalizacion",
    open_when: ["carga de estado viejo", "forma de player/state"] },
  { id: "deck-engine",        file: "app/deck-engine.js",
    role: "decklists, shuffle seeded, robo base",
    open_when: ["parseo mazos", "mulligan", "biblioteca", "robo"] },
  { id: "card-database",      file: "app/card-database.js",
    role: "catalogo, hidratacion, type_line, oracle_text, URLs informativas",
    open_when: ["datos carta", "catalogo local", "normalizacion carta"] },
  { id: "card-rules",         file: "app/card-rules.js",
    role: "helpers compartidos de reglas + parser de costes de mana",
    open_when: ["isPermanent", "manaValue", "parseCostSymbols", "canPayCost", "detectAlternativeCosts"] },
  { id: "card-ui",            file: "app/card-ui.js",
    role: "proxy visual y expansion hover",
    open_when: ["visual carta", "detalle hover", "zona visual"] }
];

// Lee codigo y construye mapas:
//  - exportsOf[id] = Set<symbolGlobal>   (lo que el modulo expone como window.Magic*)
//  - usesOf[id]    = Set<symbolGlobal>   (lo que el modulo referencia)
const exportsOf = {};
const usesOf = {};
const sources = {};

for (const mod of modules) {
  const abs = path.join(root, mod.file);
  let src = "";
  try { src = fs.readFileSync(abs, "utf8"); }
  catch (e) { console.warn("WARN: missing", mod.file); }
  sources[mod.id] = src;

  exportsOf[mod.id] = new Set();
  usesOf[mod.id] = new Set();

  // Exports: `window.MagicXxx =` (asignacion). Permite ` ` o `\t` entre.
  const exportRe = /window\.(Magic[A-Z][A-Za-z0-9]*)\s*=/g;
  let m;
  while ((m = exportRe.exec(src)) !== null) exportsOf[mod.id].add(m[1]);

  // Uses: cualquier `window.MagicXxx` que NO sea la asignacion left-hand.
  const useRe = /window\.(Magic[A-Z][A-Za-z0-9]*)/g;
  while ((m = useRe.exec(src)) !== null) usesOf[mod.id].add(m[1]);
}

// Quita auto-uses (un modulo se referencia a si mismo dentro de su propio export
// no cuenta como dependencia externa).
for (const mod of modules) {
  for (const sym of exportsOf[mod.id]) usesOf[mod.id].delete(sym);
}

// Mapa symbol -> ownerId.
const symbolOwner = {};
for (const mod of modules) {
  for (const sym of exportsOf[mod.id]) symbolOwner[sym] = mod.id;
}

// Auto: enlace REAL via window.Magic* (no conceptual). Si Codex/Claude
// quieren expresar dependencia conceptual sin codigo, anyadirla aparte.
for (const mod of modules) {
  const deps = new Set();
  const symbols = [];
  for (const sym of usesOf[mod.id]) {
    const owner = symbolOwner[sym];
    if (owner && owner !== mod.id) { deps.add(owner); symbols.push(sym); }
  }
  mod.depends_on = Array.from(deps).sort();
  mod.uses_symbols = symbols.sort();
  mod.exports = Array.from(exportsOf[mod.id]).sort();
}

// Drift check: simbolos referenciados sin owner conocido.
const orphans = [];
for (const mod of modules) {
  for (const sym of usesOf[mod.id]) {
    if (!symbolOwner[sym]) orphans.push({ module: mod.id, symbol: sym });
  }
}

const seams = [
  { id: "command-seam", status: "use-now",
    interface: "MagicCommandEngine.applyCodexCommands(input, context)",
    modules: ["command-engine"],
    purpose: "Unica entrada para comandos de agentes.",
    next: "Extraer CommandValidator antes de mutar estado." },
  { id: "action-seam", status: "use-now",
    interface: "MagicActionOrchestrator.listLegalActions(state, actorId, context)",
    modules: ["action-orchestrator", "rules-engine", "ai-rival", "ai-style-prototype", "main"],
    purpose: "Unificar acciones legales para UI, rival heuristico y agente IA.",
    next: "Migrar callers (rules-engine.playablePlayerActions, ai-rival heuristica) a consumir esta lista." },
  { id: "card-semantics-seam", status: "partial",
    interface: "MagicCardAnalyzer.buildIndex(state, context)",
    modules: ["card-analyzer", "rules-engine", "library-search", "spell-resolver", "main"],
    purpose: "Evitar reparsing de oracle_text en cada modulo.",
    next: "Hacer cardEngineIndex autoritativo en runtime." },
  { id: "hidden-info-seam", status: "partial",
    interface: "MagicAiStylePrototype.buildStyleDecisionPacket(state, options)",
    modules: ["ai-style-prototype", "ai-rival"],
    purpose: "Separar vista publica y privada del actor.",
    next: "Crear adapters publicTableView y actorPrivateView." },
  { id: "mana-cost-seam", status: "use-now",
    interface: "MagicCardRules.{parseCostSymbols,canPayCost,spendCost,detectAlternativeCosts}",
    modules: ["card-rules", "main", "ai-rival", "spell-resolver"],
    purpose: "Parser unico de costes; antes habia duplicidad en main.js.",
    next: "Que ai-rival valide canPayCost antes de proponer cast." }
];

const loadingOrder = {
  default: ["HANDOFF.md", "database/app-graph.json", "context/app.md"],
  by_task: {
    "ui": ["app/main.js", "app/card-ui.js", "app/styles.css"],
    "legal-actions": ["app/rules-engine.js", "app/command-engine.js"],
    "ai-orchestration": ["app/ai-style-prototype.js", "app/ai-rival.js", "app/command-engine.js"],
    "card-semantics": ["app/card-analyzer.js", "database/card-engine-index.json"],
    "library-search": ["app/library-search.js", "context/library-search.md"],
    "mana": ["app/card-rules.js", "app/main.js"],
    "state": ["app/state-core.js", "work/tabletop-state.json"]
  },
  avoid_by_default: ["PROJECT_CONTEXT.md", "graphify-out/", "claude-pack/", "database/cards.json"]
};

const graph = {
  version: 2,
  generated_at: new Date().toISOString(),
  source: "tools/build-app-graph.js",
  purpose: "Token-light architecture graph for Codex/Claude orchestration.",
  notes: "modules[].depends_on/uses_symbols/exports auto-detectados via window.Magic* en el codigo. role/open_when son spec manual. depends_on refleja enlace REAL en runtime, no dependencias conceptuales.",
  modules,
  seams,
  loading_order: loadingOrder,
  drift: { orphan_symbols: orphans },
  top_recommendation: "Migrar rules-engine.playablePlayerActions y ai-rival a consumir MagicActionOrchestrator.listLegalActions; descargar main.js de logica duplicada."
};

const out = path.join(root, "database", "app-graph.json");
fs.writeFileSync(out, JSON.stringify(graph, null, 2) + "\n", "utf8");
console.log(out);
if (orphans.length) {
  console.warn("DRIFT: " + orphans.length + " symbol(s) referenced without owner:");
  orphans.forEach((o) => console.warn("  - " + o.module + " uses window." + o.symbol));
  process.exitCode = 1;
}
