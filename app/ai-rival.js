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

  window.MagicAiRival = {
    decide: decide,
    MAX_CONSECUTIVE: MAX_CONSECUTIVE
  };
})();
