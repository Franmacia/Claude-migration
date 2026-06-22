const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const sandbox = { window: {} };

function load(rel) {
  const src = fs.readFileSync(path.join(root, rel), "utf8");
  vm.runInNewContext(src, sandbox, { filename: rel });
}

load("app/card-rules.js");
load("app/action-orchestrator.js");

const A = sandbox.window.MagicActionOrchestrator;
assert.ok(A, "MagicActionOrchestrator no expuesto");

function baseState(overrides) {
  return Object.assign({
    game: {
      status: "in_progress",
      turn: 1,
      phase: "Main 1",
      activePlayerId: "user",
      priorityPlayerId: "user",
      stack: [],
      landPlayedKey: null,
      turnDrawnKey: null,
      priorityPassCount: 0
    },
    players: [
      { id: "user", name: "You", hand: [], battlefield: [], graveyard: [], exile: [], commandZone: [], library: [], manaOpen: "" },
      { id: "rival_a", name: "Rival", hand: [], battlefield: [], graveyard: [], exile: [], commandZone: [], library: [], manaOpen: "" }
    ]
  }, overrides || {});
}

function ctx(catalog) {
  return {
    hydrateCardData: (value) => {
      const name = (value && value.name) ? value.name : value;
      return catalog[name] || { name: name, card_types: [], oracle_text: "" };
    }
  };
}

// 1. Sin partida -> engineStart.
{
  const s = baseState();
  s.game.status = "setup";
  const actions = A.listLegalActions(s, "user", ctx({}));
  assert.deepEqual(actions.map((a) => a.id), ["engineStart"]);
}

// 2. Sin prioridad -> vacio.
{
  const s = baseState({});
  s.game.priorityPlayerId = "rival_a";
  const actions = A.listLegalActions(s, "user", ctx({}));
  assert.equal(actions.length, 0);
}

// 3. Pila no vacia -> passPriority, sin advancePhase ni resolve directo.
{
  const s = baseState();
  s.game.stack = [{ id: "x", controllerId: "user", card: "Lightning Bolt" }];
  const actions = A.listLegalActions(s, "user", ctx({}));
  const ids = actions.map((a) => a.id);
  assert.ok(ids.includes("enginePassPriority"));
  assert.ok(!ids.includes("engineResolveTop"));
  assert.ok(!ids.includes("engineAdvancePhase"));
}

// 4. Pila vacia + tierra en mano + sorcery speed + landDone=false -> playLand.
{
  const s = baseState();
  s.players[0].hand = ["Forest"];
  const catalog = { Forest: { name: "Forest", card_types: ["Land"], oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  const playLand = actions.find((a) => a.type === "playLand");
  assert.ok(playLand, "esperaba playLand");
  assert.equal(playLand.sourceIndex, 0);
  assert.equal(playLand.source, "hand");
}

// 5. Tierra ya jugada en este turno -> no playLand.
{
  const s = baseState();
  s.game.landPlayedKey = "1::user";
  s.players[0].hand = ["Forest"];
  const catalog = { Forest: { name: "Forest", card_types: ["Land"], oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  assert.ok(!actions.some((a) => a.type === "playLand"));
}

// 6. Instant en mano con pila no vacia -> castSpell legal.
{
  const s = baseState();
  s.game.stack = [{ id: "x", controllerId: "rival_a", card: "Grizzly Bears" }];
  s.players[0].hand = ["Lightning Bolt"];
  s.players[0].manaOpen = "R";
  const catalog = { "Lightning Bolt": { name: "Lightning Bolt", card_types: ["Instant"], mana_cost: "{R}", oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  const cast = actions.find((a) => a.type === "castSpell");
  assert.ok(cast, "esperaba castSpell de Bolt");
  assert.equal(cast.canAfford, true);
}

// 7. Sorcery con pila no vacia -> no castSpell.
{
  const s = baseState();
  s.game.stack = [{ id: "x", controllerId: "rival_a", card: "Grizzly Bears" }];
  s.players[0].hand = ["Wrath of God"];
  const catalog = { "Wrath of God": { name: "Wrath of God", card_types: ["Sorcery"], mana_cost: "{2}{W}{W}", oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  assert.ok(!actions.some((a) => a.type === "castSpell"));
}

// 8. canAfford=false cuando pool no llega, pero sigue listada.
{
  const s = baseState();
  s.players[0].hand = ["Counterspell"];
  s.players[0].manaOpen = "R";
  const catalog = { Counterspell: { name: "Counterspell", card_types: ["Instant"], mana_cost: "{U}{U}", oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  const cast = actions.find((a) => a.type === "castSpell");
  assert.ok(cast);
  assert.equal(cast.canAfford, false);
}

// 9. Pila vacia + prioridad -> advancePhase legal.
{
  const s = baseState();
  const actions = A.listLegalActions(s, "user", ctx({}));
  assert.ok(actions.some((a) => a.type === "advancePhase"));
}

// 10. Actor inexistente -> vacio sin crash.
{
  const s = baseState();
  const actions = A.listLegalActions(s, "ghost", ctx({}));
  assert.equal(actions.length, 0);
}

// 11. Sorcery normal en cementerio (sin keyword) -> NO castSpell.
{
  const s = baseState();
  s.players[0].graveyard = [{ name: "Wrath of God" }];
  const catalog = { "Wrath of God": { name: "Wrath of God", card_types: ["Sorcery"], mana_cost: "{2}{W}{W}", oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  assert.ok(!actions.some((a) => a.type === "castSpell" && a.source === "graveyard"));
}

// 12. Hechizo con Flashback en cementerio -> SI castSpell desde graveyard.
{
  const s = baseState();
  s.players[0].graveyard = [{ name: "Faithless Looting" }];
  const catalog = { "Faithless Looting": { name: "Faithless Looting", card_types: ["Sorcery"], mana_cost: "{R}", oracle_text: "Draw two, discard two. Flashback {2}{R}." } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  const cast = actions.find((a) => a.type === "castSpell" && a.source === "graveyard");
  assert.ok(cast);
  assert.equal(cast.id, "engineCastZone:graveyard:0:flashback");
  assert.equal(cast.manaCost, "{2}{R}");
}

// 13. Comandante en commandZone -> siempre listada.
{
  const s = baseState();
  s.players[0].commanderCastCount = 2;
  s.players[0].manaOpen = "GWUBCCCC";
  s.players[0].commandZone = [{ name: "Atraxa" }];
  const catalog = { Atraxa: { name: "Atraxa", card_types: ["Creature"], mana_cost: "{G}{W}{U}{B}", oracle_text: "" } };
  const actions = A.listLegalActions(s, "user", ctx(catalog));
  const cast = actions.find((a) => a.type === "castSpell" && a.source === "commandZone");
  assert.ok(cast);
  assert.equal(cast.manaCost, "{4}{G}{W}{U}{B}");
  assert.equal(cast.canAfford, true);
}

// 14. parseCostSymbols no rompe con coste vacio ni con {} literal.
{
  const r = sandbox.window.MagicCardRules;
  const parts = r.parseCostSymbols("");
  assert.equal(parts.generic, 0);
  assert.equal(parts.colored.length, 0);
  assert.equal(parts.hasX, false);
  assert.ok(r.canPayCost("WWWW", "", 0));
}

console.log("action-orchestrator ok");
