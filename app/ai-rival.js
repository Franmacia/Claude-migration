(function () {
  "use strict";

  var MAX_CONSECUTIVE = 10;

  function decide(state, context) {
    var actor = findPlayer(state, state.game.priorityPlayerId);
    if (!actor) return Promise.resolve([{ type: "passPriority" }]);

    return Promise.resolve(decideHeuristic(state, actor, context));
  }

  // --- Heuristica (offline) ---

  function decideHeuristic(state, actor, context) {
    var phase = state.game.phase;
    var isActive = state.game.activePlayerId === actor.id;
    var hydrate = context && context.hydrateCardData ? context.hydrateCardData : function (c) { return c || {}; };

    // Lógica especial para fases automáticas
    if (phase === "Untap") {
      var cmds = actor.battlefield
        .filter(function (c) { return c.tapped; })
        .map(function (c) { return { type: "untap", player: actor.id, zone: "battlefield", card: c.name }; });
      cmds.push({ type: "passPriority" });
      return cmds;
    }

    if (phase === "Draw" && isActive && state.game.turnDrawnKey !== drawTurnKey(state, actor)) {
      return [
        { type: "draw", player: actor.id, count: 1 },
        { type: "passPriority" }
      ];
    }

    if (phase === "Combat" && isActive) {
      var attackers = actor.battlefield.filter(function (c) {
        if (c.tapped) return false;
        var data = hydrate(c.name || c);
        var types = Array.isArray(data.card_types) ? data.card_types : [];
        return types.includes("Creature");
      });
      if (attackers.length) {
        var defender = chooseDefender(state, actor);
        var damage = attackers.reduce(function (sum, c) {
          return sum + parsePower(hydrate(c.name || c).power);
        }, 0);
        var tapCmds = attackers.map(function (c) {
          return { type: "tap", player: actor.id, zone: "battlefield", card: c.name };
        });
        var cmds = tapCmds;
        if (defender && damage > 0) {
          cmds = cmds.concat([{ type: "combatDamage", player: defender.id, amount: damage, source: actor.name }]);
          attackers.forEach(function (c) {
            if (actor.commander && sameName(c.name, actor.commander)) {
              cmds.push({ type: "addCommanderDamage", target: defender.id, source: c.name, amount: parsePower(hydrate(c.name || c).power) });
            }
          });
        }
        cmds.push({ type: "passPriority" });
        return cmds;
      }
    }

    // Para decisiones de cartas, usar action-orchestrator como fuente de verdad
    // pero aplicar heurística para elegir qué hacer
    if (state.game.priorityPlayerId === actor.id) {
      var legalActions = [];
      if (window.MagicActionOrchestrator && window.MagicActionOrchestrator.listLegalActions) {
        legalActions = window.MagicActionOrchestrator.listLegalActions(state, actor.id, context);
      } else {
        // Fallback: crear acciones básicas si action-orchestrator no está disponible
        legalActions = [{ id: "enginePassPriority", type: "passPriority", label: "Pasar prioridad" }];
      }
      
      // Filtrar solo acciones que el rival puede pagar
      var affordableActions = legalActions.filter(function (action) {
        return action.canAfford !== false && action.type !== "passPriority";
      });

      if (affordableActions.length === 0) {
        return [{ type: "passPriority" }];
      }

      // Heurística simple: preferir jugar tierras, luego criaturas, luego otros hechizos
      var prioritizedActions = affordableActions.sort(function (a, b) {
        var priorityOrder = {
          "playLand": 1,
          "castSpell": 2,
          "activateAbility": 3
        };
        var aPriority = priorityOrder[a.type] || 99;
        var bPriority = priorityOrder[b.type] || 99;
        
        if (aPriority !== bPriority) {
          return aPriority - bPriority;
        }
        
        // Si mismo tipo, preferir costes más bajos
        var aCost = a.manaCost || "";
        var bCost = b.manaCost || "";
        var aCMC = calculateCMC(aCost);
        var bCMC = calculateCMC(bCost);
        return aCMC - bCMC;
      });

      // Elegir la acción prioritaria y luego pasar prioridad
      var chosenAction = prioritizedActions[0];
      if (chosenAction) {
        var cmd = convertActionToCommand(chosenAction, actor.id);
        return [cmd, { type: "passPriority" }];
      }
    }

    return [{ type: "passPriority" }];
  }

  function findPlayer(state, id) {
    return (state.players || []).find(function (p) { return p.id === id; }) || null;
  }

  function chooseDefender(state, actor) {
    return (state.players || [])
      .filter(function (p) { return p.id !== actor.id; })
      .sort(function (a, b) { return Number(a.life || 0) - Number(b.life || 0); })[0] || null;
  }

  function parsePower(value) {
    var parsed = parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function drawTurnKey(state, actor) {
    return String(state.game.turn || 0) + "::" + actor.id;
  }

  function sameName(a, b) {
    return String(a || "").toLowerCase() === String(b || "").toLowerCase();
  }

  function calculateCMC(manaCost) {
    if (!manaCost || typeof manaCost !== "string") return 0;
    
    // Extraer números de símbolos de mana como {2}, {1}, etc
    var numbers = manaCost.match(/\{(\d+)\}/g);
    var cmc = 0;
    if (numbers) {
      numbers.forEach(function (num) {
        cmc += parseInt(num.replace(/[{}]/g, ''), 10);
      });
    }
    
    // Cada símbolo de color cuenta como 1
    var symbols = manaCost.match(/\{[^}]+\}/g);
    if (symbols) {
      cmc += symbols.length - (numbers ? numbers.length : 0);
    }
    
    return cmc;
  }

  function convertActionToCommand(action, playerId) {
    switch (action.type) {
      case "playLand":
        return {
          type: "playLand",
          player: playerId,
          zone: action.source,
          index: action.sourceIndex
        };
      case "castSpell":
        return {
          type: "cast",
          player: playerId,
          zone: action.source,
          index: action.sourceIndex,
          mode: action.mode || "normal"
        };
      case "activateAbility":
        return {
          type: "activate",
          player: playerId,
          zone: action.source,
          index: action.sourceIndex
        };
      case "drawCard":
        return {
          type: "draw",
          player: playerId,
          count: 1
        };
      default:
        return { type: "passPriority" };
    }
  }

  window.MagicAiRival = {
    decide: decide,
    MAX_CONSECUTIVE: MAX_CONSECUTIVE
  };
})();
