const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "app", "spell-resolver.js"), "utf8");

let fetchCalls = 0;
const sandbox = {
  localStorage: { getItem: () => "secret-key" },
  fetch: () => { fetchCalls += 1; throw new Error("network should stay disabled"); },
  console,
  setTimeout,
  window: {}
};
vm.runInNewContext(source, sandbox, { filename: "spell-resolver.js" });

const commands = [];
const state = {
  players: [
    {
      id: "opponent_a",
      name: "Rival A",
      life: 40,
      battlefield: [],
      graveyard: [],
      exile: []
    }
  ]
};

sandbox.window.MagicSpellResolver.applyEffects(
  { controllerId: "opponent_a", card: "Divination" },
  { name: "Divination", card_types: ["Sorcery"], oracle_text: "Draw two cards." },
  {
    state,
    stamp: () => "10:00",
    applyCommands: (cmds) => commands.push(...cmds),
    mutateApply: () => { throw new Error("async mutation should not run"); }
  }
);

assert.equal(fetchCalls, 0);
assert.deepEqual(commands, [{ type: "draw", player: "opponent_a", count: 2 }]);

const counterCommands = [];
sandbox.window.MagicSpellResolver.applyEffects(
  { controllerId: "opponent_a", card: "Counterspell", target: "Cultivate" },
  { name: "Counterspell", card_types: ["Instant"], oracle_text: "Counter target spell." },
  {
    state,
    stamp: () => "10:00",
    applyCommands: (cmds) => counterCommands.push(...cmds),
    mutateApply: () => { throw new Error("async mutation should not run"); }
  }
);

assert.deepEqual(counterCommands, [{ type: "counterStack", target: "Cultivate" }]);

console.log("spell-resolver ok");
