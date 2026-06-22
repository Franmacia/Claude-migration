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

    if (phase === "Draw" && isActive) {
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
        var tapCmds = attackers.map(function (c) {
          return { type: "tap", player: actor.id, zone: "battlefield", card: c.name };
        });
        return [
          { type: "log", text: actor.name + " ataca con: " + attackers.map(function (c) { return c.name; }).join(", ") + "." }
        ].concat(tapCmds).concat([{ type: "passPriority" }]);
      }
    }

    return [{ type: "passPriority" }];
  }

  function findPlayer(state, id) {
    return (state.players || []).find(function (p) { return p.id === id; }) || null;
  }

  window.MagicAiRival = {
    decide: decide,
    MAX_CONSECUTIVE: MAX_CONSECUTIVE
  };
})();
