const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

const modules = [
  {
    id: "main",
    file: "app/main.js",
    role: "DOM, eventos, render, estado vivo, prompts, guardado/carga",
    open_when: ["flujo UI", "sincronizacion", "acciones de botones", "pegamento entre modulos"],
    depends_on: ["state-core", "card-database", "card-ui", "deck-engine", "rules-engine", "command-engine", "card-analyzer", "library-search", "ai-style-prototype", "ai-rival", "spell-resolver"]
  },
  {
    id: "rules-engine",
    file: "app/rules-engine.js",
    role: "turnos, fases, prioridad, pila, acciones visibles",
    open_when: ["timing", "acciones legales visibles", "fase/prioridad", "destino de resolucion"],
    depends_on: ["card-rules", "card-database"]
  },
  {
    id: "command-engine",
    file: "app/command-engine.js",
    role: "comandos JSON de agentes a mutaciones de estado",
    open_when: ["comandos IA", "movimientos por zonas", "validacion antes de mutar"],
    depends_on: []
  },
  {
    id: "card-analyzer",
    file: "app/card-analyzer.js",
    role: "semantica local/cacheable de cartas",
    open_when: ["cardEngineIndex", "regex de oracle_text", "acciones por texto de carta"],
    depends_on: ["card-database"]
  },
  {
    id: "library-search",
    file: "app/library-search.js",
    role: "busquedas en biblioteca, filtros, carrusel",
    open_when: ["tutores", "fetchlands", "Chaos Warp", "filtros de biblioteca"],
    depends_on: ["card-rules", "card-database"]
  },
  {
    id: "spell-resolver",
    file: "app/spell-resolver.js",
    role: "efectos heuristica de hechizos no permanentes",
    open_when: ["resolver hechizos", "counterspell", "damage/destroy/exile/tokens"],
    depends_on: ["command-engine"]
  },
  {
    id: "ai-style-prototype",
    file: "app/ai-style-prototype.js",
    role: "packet publico para agente que imita estilo",
    open_when: ["F4", "hidden info", "perfil rival", "prompt IA"],
    depends_on: ["rules-engine", "command-engine"]
  },
  {
    id: "ai-rival",
    file: "app/ai-rival.js",
    role: "rival heuristico offline",
    open_when: ["auto-pass", "combate rival", "robo rival"],
    depends_on: ["command-engine"]
  },
  {
    id: "state-core",
    file: "app/state-core.js",
    role: "estado inicial y normalizacion",
    open_when: ["carga de estado viejo", "forma de player/state"],
    depends_on: []
  },
  {
    id: "deck-engine",
    file: "app/deck-engine.js",
    role: "decklists, shuffle seeded, robo base",
    open_when: ["parseo mazos", "mulligan", "biblioteca", "robo"],
    depends_on: []
  },
  {
    id: "card-database",
    file: "app/card-database.js",
    role: "catalogo, hidratacion, type_line, oracle_text, URLs informativas",
    open_when: ["datos carta", "catalogo local", "normalizacion carta"],
    depends_on: []
  },
  {
    id: "card-rules",
    file: "app/card-rules.js",
    role: "helpers compartidos de reglas de carta",
    open_when: ["isPermanent", "manaValue", "helpers de carta"],
    depends_on: []
  },
  {
    id: "card-ui",
    file: "app/card-ui.js",
    role: "proxy visual y expansion hover",
    open_when: ["visual carta", "detalle hover", "zona visual"],
    depends_on: ["card-database"]
  }
];

const seams = [
  {
    id: "command-seam",
    status: "use-now",
    interface: "MagicCommandEngine.applyCodexCommands(input, context)",
    modules: ["command-engine"],
    purpose: "Unica entrada para comandos de agentes.",
    next: "Extraer CommandValidator antes de mutar estado."
  },
  {
    id: "action-seam",
    status: "missing",
    interface: "MagicActionOrchestrator.listLegalActions(state, actorId)",
    modules: ["rules-engine", "ai-rival", "ai-style-prototype", "main"],
    purpose: "Unificar acciones legales para UI, rival heuristico y agente IA.",
    next: "Crear app/action-orchestrator.js con TDD."
  },
  {
    id: "card-semantics-seam",
    status: "partial",
    interface: "MagicCardAnalyzer.buildIndex(state, context)",
    modules: ["card-analyzer", "rules-engine", "library-search", "spell-resolver", "main"],
    purpose: "Evitar reparsing de oracle_text en cada modulo.",
    next: "Hacer cardEngineIndex autoritativo en runtime."
  },
  {
    id: "hidden-info-seam",
    status: "partial",
    interface: "MagicAiStylePrototype.buildStyleDecisionPacket(state, options)",
    modules: ["ai-style-prototype", "ai-rival"],
    purpose: "Separar vista publica y privada del actor.",
    next: "Crear adapters publicTableView y actorPrivateView."
  }
];

const loadingOrder = {
  default: ["HANDOFF.md", "database/app-graph.json", "context/app.md"],
  by_task: {
    "ui": ["app/main.js", "app/card-ui.js", "app/styles.css"],
    "legal-actions": ["app/rules-engine.js", "app/command-engine.js"],
    "ai-orchestration": ["app/ai-style-prototype.js", "app/ai-rival.js", "app/command-engine.js"],
    "card-semantics": ["app/card-analyzer.js", "database/card-engine-index.json"],
    "library-search": ["app/library-search.js", "context/library-search.md"],
    "state": ["app/state-core.js", "work/tabletop-state.json"]
  },
  avoid_by_default: ["PROJECT_CONTEXT.md", "graphify-out/", "claude-pack/", "database/cards.json"]
};

const graph = {
  version: 1,
  generated_at: new Date().toISOString(),
  source: "tools/build-app-graph.js",
  purpose: "Token-light architecture graph for Codex/Claude orchestration.",
  modules,
  seams,
  loading_order: loadingOrder,
  top_recommendation: "Create app/action-orchestrator.js so agents choose from legal action ids instead of reasoning from raw state."
};

const out = path.join(root, "database", "app-graph.json");
fs.writeFileSync(out, JSON.stringify(graph, null, 2) + "\n", "utf8");
console.log(out);
