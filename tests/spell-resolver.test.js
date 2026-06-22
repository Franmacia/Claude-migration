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

const wipeCommands = [];
const wipeState = {
  players: [
    {
      id: "user",
      name: "Fran",
      battlefield: [{ name: "Goblin" }, { name: "Sol Ring" }],
      graveyard: [],
      exile: []
    },
    {
      id: "opponent_a",
      name: "Rival A",
      battlefield: [{ name: "Dragon" }],
      graveyard: [],
      exile: []
    }
  ]
};

sandbox.window.MagicSpellResolver.applyEffects(
  { controllerId: "opponent_a", card: "Wrath of God" },
  { name: "Wrath of God", card_types: ["Sorcery"], oracle_text: "Destroy all creatures." },
  {
    state: wipeState,
    stamp: () => "10:00",
    hydrateCardData: (name) => {
      if (name === "Sol Ring") return { name, card_types: ["Artifact"] };
      return { name, card_types: ["Creature"] };
    },
    applyCommands: (cmds) => wipeCommands.push(...cmds),
    mutateApply: () => { throw new Error("async mutation should not run"); }
  }
);

assert.deepEqual(wipeCommands.slice(0, 2), [
  { type: "moveCard", player: "user", from: "battlefield", to: "graveyard", card: "Goblin" },
  { type: "moveCard", player: "opponent_a", from: "battlefield", to: "graveyard", card: "Dragon" }
]);
assert.equal(wipeCommands.some((cmd) => cmd.card === "Sol Ring"), false);

console.log("spell-resolver ok");
