const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "app", "ai-style-prototype.js"), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: "ai-style-prototype.js" });

const api = sandbox.window.MagicAiStylePrototype;

const state = {
  game: {
    turn: 4,
    phase: "Main 1",
    activePlayerId: "opponent_a",
    priorityPlayerId: "opponent_a",
    stack: [],
    seed: "abc"
  },
  players: [
    {
      id: "user",
      name: "Fran",
      commander: "Lord of the Nazgul",
      life: 38,
      hand: ["Counterspell"],
      handCount: 1,
      library: ["Island"],
      battlefield: [{ name: "Island", tapped: false }],
      graveyard: [],
      exile: [],
      commandZone: [{ name: "Lord of the Nazgul" }],
      manaOpen: "U"
    },
    {
      id: "opponent_a",
      name: "Rival A",
      commander: "Miirym, Sentinel Wyrm",
      life: 35,
      hand: ["Cultivate", "Forest"],
      handCount: 2,
      library: ["Mountain", "Dragon Tempest"],
      battlefield: [{ name: "Forest", tapped: false }],
      graveyard: [],
      exile: [],
      commandZone: [{ name: "Miirym, Sentinel Wyrm" }],
      manaOpen: "G"
    }
  ],
  log: [{ time: "10:00", text: "Rival A tiene prioridad." }]
};

const profiles = {
  profiles: [
    {
      player_id: "opponent_a",
      display_name: "Rival A",
      primary_plan: "Ramp y dragones.",
      interaction_style: { spot_removal: "medium" },
      combat_style: { risk_tolerance: "medium" }
    }
  ]
};

const packet = api.buildStyleDecisionPacket(state, {
  actorId: "opponent_a",
  profiles,
  legalActions: [{ id: "passPriority", label: "Pasar prioridad" }]
});

assert.equal(packet.actor.id, "opponent_a");
assert.equal(packet.actor.hidden_hand_count, 2);
assert.equal(packet.actor.hand, undefined);
assert.equal(packet.players[0].hand, undefined);
assert.equal(packet.players[0].hidden_hand_count, 1);
assert.deepEqual(packet.actor_profile.primary_plan, "Ramp y dragones.");
assert.equal(packet.legal_actions[0].id, "passPriority");

const prompt = api.buildStyleDecisionPrompt(packet);
assert.match(prompt, /Devuelve solo JSON/);
assert.match(prompt, /"commands"/);
assert.match(prompt, /No inventes cartas/);
assert.match(prompt, /responde siempre con commands/);
assert.match(prompt, /No muevas cartas desde mano ni biblioteca/);
assert.doesNotMatch(prompt, /Cultivate/);
assert.doesNotMatch(prompt, /Counterspell/);

console.log("ai-style-prototype ok");
