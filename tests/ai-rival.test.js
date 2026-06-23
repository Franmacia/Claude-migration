const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "app", "ai-rival.js"), "utf8");

async function run() {
  {
    // Crear mock de MagicActionOrchestrator para el test
    const mockActionOrchestrator = {
      listLegalActions: function(state, actorId, context) {
        // Simular acciones legales básicas
        const actions = [];
        if (state.game.phase === "Draw" && state.game.activePlayerId === actorId) {
          actions.push({
            id: "engineDrawTurn",
            type: "drawCard",
            label: "Robo de turno",
            canAfford: true
          });
        }
        actions.push({
          id: "enginePassPriority",
          type: "passPriority",
          label: "Pasar prioridad",
          canAfford: true
        });
        return actions;
      }
    };
    
    const sandbox = { 
      window: {
        MagicActionOrchestrator: mockActionOrchestrator
      },
      console: console
    };
    
    // Hacer el mock globalmente accesible
    sandbox.MagicActionOrchestrator = mockActionOrchestrator;
    
    // Verificar que el mock esté disponible
    console.log("Mock MagicActionOrchestrator:", sandbox.window.MagicActionOrchestrator);
    console.log("Global MagicActionOrchestrator:", sandbox.MagicActionOrchestrator);
    
    vm.runInNewContext(source, sandbox, { filename: "ai-rival.js" });
    
    // Verificar después de cargar
    console.log("After load - MagicActionOrchestrator:", sandbox.window.MagicActionOrchestrator);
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
    const sandbox = { window: {} };
    vm.runInNewContext(source, sandbox, { filename: "ai-rival.js" });
    const state = {
      game: { turn: 3, phase: "Draw", activePlayerId: "opponent_a", priorityPlayerId: "opponent_a", turnDrawnKey: "3::opponent_a" },
      players: [
        { id: "opponent_a", name: "Rival A", hand: [], handCount: 0, library: ["Forest"], battlefield: [] }
      ]
    };

    const commands = await sandbox.window.MagicAiRival.decide(state, {});
    assert.deepEqual(commands, [{ type: "passPriority" }]);
  }

  {
    const sandbox = { window: {} };
    vm.runInNewContext(source, sandbox, { filename: "ai-rival.js" });
    const state = {
      game: { phase: "Combat", activePlayerId: "opponent_a", priorityPlayerId: "opponent_a" },
      players: [
        { id: "user", name: "Fran", life: 12, battlefield: [] },
        { id: "opponent_a", name: "Rival A", life: 20, commander: "Dragon Boss", battlefield: [{ name: "Dragon Boss" }, { name: "Goblin" }] },
        { id: "opponent_b", name: "Rival B", life: 30, battlefield: [] }
      ]
    };
    const hydrateCardData = (name) => ({
      name,
      card_types: ["Creature"],
      power: name === "Dragon Boss" ? "4" : "2"
    });

    const commands = await sandbox.window.MagicAiRival.decide(state, { hydrateCardData });
    assert.deepEqual(commands.slice(0, 2), [
      { type: "tap", player: "opponent_a", zone: "battlefield", card: "Dragon Boss" },
      { type: "tap", player: "opponent_a", zone: "battlefield", card: "Goblin" }
    ]);
    assert.deepEqual(commands[2], { type: "combatDamage", player: "user", amount: 6, source: "Rival A" });
    assert.deepEqual(commands[3], { type: "addCommanderDamage", target: "user", source: "Dragon Boss", amount: 4 });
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
