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
load("app/rules-engine.js");

const R = sandbox.window.MagicRulesEngine;

function baseState() {
  return {
    game: {
      status: "in_progress",
      turn: 1,
      phase: "Main 1",
      activePlayerId: "rival_a",
      priorityPlayerId: "rival_a",
      stack: [],
      priorityPassCount: 0
    },
    players: [
      { id: "user", name: "Fran", hand: [], battlefield: [], graveyard: [], exile: [], commandZone: [] },
      { id: "rival_a", name: "Rival", hand: ["Forest"], battlefield: [], graveyard: [], exile: [], commandZone: [] }
    ]
  };
}

{
  const state = baseState();
  const report = R.analyze(state, {
    phases: ["Main 1", "Main 2"],
    hydrateCardData: (name) => ({ name, card_types: ["Land"], oracle_text: "" })
  });
  const ids = report.actions.map((action) => action.id);
  assert.ok(!ids.includes("engineAdvancePhase"));
  assert.ok(!ids.includes("engineResolveTop"));
  assert.ok(!ids.includes("enginePassPriority"));
}

{
  const state = baseState();
  state.game.priorityPlayerId = "user";
  state.game.activePlayerId = "user";
  const report = R.analyze(state, {
    phases: ["Main 1", "Main 2"],
    hydrateCardData: (name) => ({ name, card_types: ["Land"], oracle_text: "" })
  });
  const ids = report.actions.map((action) => action.id);
  assert.ok(ids.includes("engineAdvancePhase"));
  assert.ok(ids.includes("enginePassPriority"));
}

console.log("rules-engine ok");
