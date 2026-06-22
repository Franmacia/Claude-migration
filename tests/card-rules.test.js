const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "app", "card-rules.js"), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: "card-rules.js" });

assert.equal(sandbox.window.MagicCardRules.manaProduction({
  name: "Sol Ring",
  card_types: ["Artifact"],
  oracle_text: "{T}: Add {C}{C}."
}), "CC");

assert.equal(sandbox.window.MagicCardRules.manaProduction({
  name: "Arcane Signet",
  card_types: ["Artifact"],
  oracle_text: "{T}: Add one mana of any color in your commander's color identity."
}, () => "U"), "U");

assert.equal(sandbox.window.MagicCardRules.hasManaAbility({
  name: "Sol Ring",
  oracle_text: "{T}: Add {C}{C}."
}), true);

assert.equal(sandbox.window.MagicCardRules.hasManaAbility({
  name: "Evolving Wilds",
  oracle_text: "{T}, Sacrifice Evolving Wilds: Search your library for a basic land card."
}), false);

assert.equal(sandbox.window.MagicCardRules.canPayCost("CC", "{2/W}"), true);
assert.equal(sandbox.window.MagicCardRules.canPayCost("", "{W/P}"), true);
assert.equal(sandbox.window.MagicCardRules.effectiveCastCost({
  name: "Faithless Looting",
  mana_cost: "{R}",
  oracle_text: "Draw two cards, then discard two cards. Flashback {2}{R}."
}, "flashback"), "{2}{R}");
assert.equal(sandbox.window.MagicCardRules.effectiveCastCost({
  name: "Atraxa",
  mana_cost: "{G}{W}{U}{B}",
  oracle_text: ""
}, "command", 4), "{4}{G}{W}{U}{B}");

// escape: coste diferente al mana_cost normal (Woe Strider: {2}{B} normal, {4}{B} escape)
assert.equal(sandbox.window.MagicCardRules.effectiveCastCost({
  name: "Woe Strider",
  mana_cost: "{2}{B}",
  oracle_text: "Escape—{4}{B}, Exile four other cards from your graveyard."
}, "escape"), "{4}{B}");

// disturb: coste de disturb distinto al del frente
assert.equal(sandbox.window.MagicCardRules.effectiveCastCost({
  name: "Cathartic Pyre",
  mana_cost: "{1}{R}",
  oracle_text: "Disturb {2}{W} (You may cast this card from your graveyard transformed for its disturb cost.)"
}, "disturb"), "{2}{W}");

// escape fallback: si coste escape == mana_cost, resultado correcto igualmente
assert.equal(sandbox.window.MagicCardRules.effectiveCastCost({
  name: "Uro",
  mana_cost: "{1}{G}{U}",
  oracle_text: "Escape—{1}{G}{U}, Exile five other cards from your graveyard."
}, "escape"), "{1}{G}{U}");

console.log("card-rules ok");
