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

console.log("card-rules ok");
