(function () {
  "use strict";

  function buildStyleDecisionPacket(state, options) {
    options = options || {};
    const actorId = options.actorId || (state.game && state.game.priorityPlayerId) || "opponent_a";
    const actor = findPlayer(state, actorId) || findFirstOpponent(state) || (state.players || [])[0] || {};
    const profile = findProfile(options.profiles || state.opponentProfiles, actor);
    return {
      version: 1,
      prototype: "f4-style-imitation",
      objective: "Elegir una accion legal imitando estilo del jugador, sin inventar cartas ni mirar informacion oculta.",
      actor: publicPlayer(actor, true),
      actor_profile: profile,
      game: publicGame(state.game),
      players: (state.players || []).map(function (player) {
        return publicPlayer(player, true);
      }),
      stack: publicStack(state.game && state.game.stack, state),
      legal_actions: options.legalActions || [],
      command_schema: commandSchema(),
      recent_log: (state.log || []).slice(0, 12).map(function (entry) {
        return entry.text || "";
      })
    };
  }

  function buildStyleDecisionPrompt(packet) {
    return [
      "Juega una silla de Commander imitando el perfil indicado.",
      "",
      "Reglas duras:",
      "- Devuelve solo JSON valido.",
      "- No inventes cartas, mana, triggers ni informacion oculta.",
      "- Usa legal_actions como referencia de legalidad, pero responde siempre con commands del schema.",
      "- No muevas cartas desde mano ni biblioteca en este prototipo manual.",
      "- Si no hay accion claramente legal y buena, pasa prioridad.",
      "- Prioriza ganar, no ayudar a Fran.",
      "- Respeta el perfil, pero el estado real manda.",
      "",
      "Formato esperado:",
      JSON.stringify({
        reasoning_short: "maximo una frase",
        confidence: "low|medium|high",
        commands: [
          { type: "passPriority" }
        ]
      }, null, 2),
      "",
      "Estado:",
      JSON.stringify(packet, null, 2)
    ].join("\n");
  }

  function findFirstOpponent(state) {
    return (state.players || []).find(function (player) {
      return player.id !== "user";
    });
  }

  function findPlayer(state, id) {
    return (state.players || []).find(function (player) {
      return player.id === id || player.name === id;
    });
  }

  function findProfile(profilesRoot, actor) {
    const profiles = Array.isArray(profilesRoot) ? profilesRoot : (profilesRoot && profilesRoot.profiles) || [];
    return profiles.find(function (profile) {
      return profile.player_id === actor.id || profile.display_name === actor.name || profile.commander === actor.commander;
    }) || {
      player_id: actor.id,
      display_name: actor.name,
      commander: actor.commander,
      primary_plan: "Perfil aun no aprendido. Juega de forma legal, objetiva y coherente con comandante/mesa.",
      interaction_style: {},
      combat_style: {},
      decision_biases: {}
    };
  }

  function publicGame(game) {
    game = game || {};
    return {
      turn: game.turn || 0,
      phase: game.phase || "Setup",
      active_player_id: game.activePlayerId || "",
      priority_player_id: game.priorityPlayerId || "",
      seed: game.seed || "",
      stack_count: Array.isArray(game.stack) ? game.stack.length : 0
    };
  }

  function publicPlayer(player, hideHand) {
    const view = {
      id: player.id,
      name: player.name,
      commander: player.commander,
      life: player.life,
      hidden_hand_count: Number(player.handCount || (player.hand || []).length || 0),
      library_count: Number((player.library && player.library.length) || player.libraryCount || 0),
      mana_open: player.manaOpen || "",
      threat: Number(player.threat || 0),
      battlefield: publicZone(player.battlefield),
      graveyard: publicZone(player.graveyard),
      exile: publicZone(player.exile),
      command_zone: publicZone(player.commandZone)
    };
    if (!hideHand) view.hand = (player.hand || []).slice();
    return view;
  }

  function publicZone(zone) {
    return (zone || []).map(function (card) {
      if (typeof card === "string") return { name: card };
      return {
        name: card.name || "",
        tapped: Boolean(card.tapped)
      };
    });
  }

  function publicStack(stack, state) {
    return (stack || []).map(function (entry) {
      const controller = findPlayer(state, entry.controllerId) || {};
      return {
        card: entry.card || "",
        controller_id: entry.controllerId || "",
        controller_name: controller.name || "",
        target: entry.target || ""
      };
    });
  }

  function commandSchema() {
    return [
      { type: "passPriority" },
      { type: "addStack", player: "player id/name", card: "visible known card/object", target: "optional" },
      { type: "moveCard", player: "player id/name", from: "battlefield|graveyard|exile|commandZone", to: "battlefield|graveyard|exile|commandZone", card: "visible card name" },
      { type: "tap", player: "player id/name", zone: "battlefield", card: "card name" },
      { type: "setMana", player: "player id/name", mana: "open mana text" },
      { type: "log", text: "visible table note" }
    ];
  }

  window.MagicAiStylePrototype = {
    buildStyleDecisionPacket,
    buildStyleDecisionPrompt
  };
})();
