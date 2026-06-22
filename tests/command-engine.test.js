const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "app", "command-engine.js"), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: "command-engine.js" });

const state = {
  game: {
    priorityPlayerId: "opponent_a",
    stack: []
  },
  players: [
    { id: "user", name: "Fran", hand: [], handCount: 0, library: [], libraryCount: 0, battlefield: [], graveyard: [], exile: [], commandZone: [] },
    { id: "opponent_a", name: "Rival A", hand: ["Cultivate"], handCount: 1, library: [], libraryCount: 0, battlefield: [], graveyard: [], exile: [], commandZone: [] }
  ],
  log: []
};

let passedPriority = 0;
const context = {
  state,
  stamp: () => "10:00",
  cryptoId: () => "id_1",
  drawCards: () => {},
  advanceTurn: () => {},
  passPriority: () => { passedPriority += 1; },
  registerSeen: () => {},
  card: (name) => ({ name })
};

sandbox.window.MagicCommandEngine.applyCodexCommands("```json\n{\"reasoning_short\":\"ok\",\"confidence\":\"medium\",\"commands\":[{\"type\":\"passPriority\"}]}\n```", context);
sandbox.window.MagicCommandEngine.applyCodexCommands("Aqui va:\n```json\n{\"commands\":[{\"type\":\"passPriority\"}]}\n```\nListo.", context);
sandbox.window.MagicCommandEngine.applyCodexCommands("{\"type\":\"pass\"}", context);
sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"enginePassPriority\"}]}", context);
sandbox.window.MagicCommandEngine.applyCodexCommands("Respuesta:\n{\"commands\":[{\"type\":\"passPriority\"}]}\nFin.", context);

assert.equal(passedPriority, 5);
assert.match(state.log[0].text, /Codex aplica 1 orden/);

assert.throws(
  () => sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"moveCard\",\"player\":\"Rival A\",\"from\":\"hand\",\"to\":\"battlefield\"}]}", context),
  /Carta no encontrada/
);

assert.throws(
  () => sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"dance\"}]}", context),
  /Comando no soportado/
);

const beforeMixedFailure = passedPriority;
assert.throws(
  () => sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"passPriority\"},{\"type\":\"dance\"}]}", context),
  /Comando no soportado/
);
assert.equal(passedPriority, beforeMixedFailure);

let autoResolved = 0;
const autoContext = Object.assign({}, context, {
  state: {
    game: { priorityPlayerId: "opponent_a", stack: [{ controllerId: "opponent_a", card: "Sol Ring" }] },
    players: state.players,
    log: []
  },
  resolveTopStack: () => { autoResolved += 1; }
});
sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"engineResolveTop\"}]}", autoContext);
assert.equal(autoResolved, 1);

const counterState = {
  game: {
    stack: [
      { id: "spell_1", controllerId: "opponent_a", card: "Cultivate", target: "" },
      { id: "spell_2", controllerId: "user", card: "Counterspell", target: "Cultivate" }
    ]
  },
  players: state.players.map((player) => Object.assign({}, player, { graveyard: [] })),
  log: []
};
const counterContext = Object.assign({}, context, { state: counterState });
sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"counterStack\",\"target\":\"Cultivate\"}]}", counterContext);
assert.equal(counterState.game.stack.length, 1);
assert.equal(counterState.game.stack[0].card, "Counterspell");
assert.deepEqual(counterState.players[1].graveyard, [{ name: "Cultivate" }]);

const combatState = {
  game: {},
  players: [
    { id: "user", name: "Fran", life: 18, hand: [], handCount: 0, library: [], libraryCount: 0, battlefield: [], graveyard: [], exile: [], commandZone: [] },
    { id: "opponent_a", name: "Rival A", life: 30, hand: [], handCount: 0, library: [], libraryCount: 0, battlefield: [], graveyard: [], exile: [], commandZone: [] }
  ],
  log: []
};
const combatContext = Object.assign({}, context, { state: combatState });
sandbox.window.MagicCommandEngine.applyCodexCommands("{\"commands\":[{\"type\":\"combatDamage\",\"player\":\"Fran\",\"amount\":6,\"source\":\"Rival A\"}]}", combatContext);
assert.equal(combatState.players[0].life, 12);
assert.match(combatState.log[1].text, /6 de daño de combate/);

console.log("command-engine ok");
