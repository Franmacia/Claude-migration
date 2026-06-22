const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "app", "ai-rival.js"), "utf8");

async function run() {
  {
    const sandbox = { window: {} };
    vm.runInNewContext(source, sandbox, { filename: "ai-rival.js" });
    const state = {
      game: { phase: "Draw", activePlayerId: "opponent_a", priorityPlayerId: "opponent_a" },
      players: [
        { id: "opponent_a", name: "Rival A", hand: [], handCount: 0, library: ["Forest"], battlefield: [] }
      ]
    };

    const commands = await sandbox.window.MagicAiRival.decide(state, {});
    assert.deepEqual(commands[0], { type: "draw", player: "opponent_a", count: 1 });
  }

  {
    let fetchCalls = 0;
    const sandbox = {
      localStorage: { getItem: () => "secret-key" },
      fetch: () => { fetchCalls += 1; throw new Error("network should stay disabled"); },
      console,
      window: {
        MagicAiStylePrototype: {
          buildStyleDecisionPacket: () => ({}),
          buildStyleDecisionPrompt: () => "{}"
        },
        MagicRulesEngine: { analyze: () => ({ actions: [] }) }
      }
    };
    vm.runInNewContext(source, sandbox, { filename: "ai-rival.js" });
    const state = {
      game: { phase: "Main 1", activePlayerId: "opponent_a", priorityPlayerId: "opponent_a" },
      players: [
        { id: "opponent_a", name: "Rival A", hand: [], handCount: 0, library: [], battlefield: [] }
      ]
    };

    const commands = await sandbox.window.MagicAiRival.decide(state, {});
    assert.equal(fetchCalls, 0);
    assert.deepEqual(commands, [{ type: "passPriority" }]);
  }
}

run().then(() => {
  console.log("ai-rival ok");
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
