(function () {
  "use strict";

  const mainPhases = ["Main 1", "Main 2"];
  const graveyardCastKeywords = [
    ["flashback", "Retrospectiva"],
    ["retrospectiva", "Retrospectiva"],
    ["jump-start", "Recargar"],
    ["escape", "Escapatoria"],
    ["escapatoria", "Escapatoria"],
    ["retrace", "Desandar"],
    ["aftermath", "Secuela"],
    ["disturb", "Perturbar"]
  ];
  const graveyardAbilityKeywords = [
    ["unearth", "Unearth"],
    ["desenterrar", "Desenterrar"],
    ["embalm", "Embalsamar"],
    ["embalsamar", "Embalsamar"],
    ["eternalize", "Eternalizar"],
    ["eternalizar", "Eternalizar"],
    ["encore", "Encore"],
    ["scavenge", "Carroñar"]
  ];
  const exileCastKeywords = [
    ["foretell", "Profetizar"],
    ["plot", "Plot"],
    ["suspend", "Suspender"],
    ["adventure", "Aventura"]
  ];

  function analyze(state, context) {
    const active = playerById(state, state.game.activePlayerId);
    const priority = playerById(state, state.game.priorityPlayerId);
    const stackTop = state.game.stack.length ? state.game.stack[state.game.stack.length - 1] : null;
    const phase = state.game.phase || "Setup";
    const next = nextPhase(phase, context.phases);
    const turnKey = drawTurnKey(state);
    const drawDone = state.game.turnDrawnKey === turnKey;
    const landDone = state.game.landPlayedKey === turnKey;
    const actions = [];
    const notes = [];

    if (state.game.status !== "in_progress") {
      actions.push(action("engineStart", "Empezar partida", "Entrar al primer turno y abrir prioridad.", true));
      notes.push("Prepartida: carga mazos y manos iniciales antes de empezar.");
    } else {
      if (priority && priority.id === "user") {
        if (stackTop) {
          actions.push(action("enginePassPriority", "Pasar prioridad", "Ceder prioridad al siguiente jugador.", false));
          notes.push("Hay un objeto en pila. Pasa prioridad para dejar resolver tras la ronda completa.");
        } else {
          if (phase === "Draw" && !drawDone) {
            actions.push(action("engineDrawTurn", "Robo de turno", active.name + " roba una carta.", true));
          }
          actions.push(action("engineAdvancePhase", next.wrapsTurn ? "Siguiente turno" : "Avanzar fase", next.label, phase !== "Draw" || drawDone, phase !== "Draw" || drawDone));
          actions.push(action("enginePassPriority", "Pasar prioridad", "Ceder prioridad al siguiente jugador.", false));
        }
        const playerActions = playablePlayerActions(state, context, { phase, stackTop, landDone });
        playerActions.actions.forEach((item) => actions.push(item));
        playerActions.notes.forEach((note) => notes.push(note));
      } else if (stackTop) {
        notes.push("Hay un objeto en pila. Esperando prioridad de " + (priority ? priority.name : "?") + ".");
      }
      if (phase === "Main 1" || phase === "Main 2") {
        notes.push("Fase principal: se pueden plantear tierra, permanentes y conjuros si la pila esta vacia.");
      }
      if (phase === "Combat") {
        notes.push("Combate: declara atacantes/bloqueos por log o comandos hasta que haya interfaz dedicada.");
      }
    }

    const passCount = state.game.priorityPassCount || 0;
    const passTotal = state.players.length;
    return {
      title: state.game.status === "in_progress" ? "Motor de juego activo" : "Motor listo",
      summary: buildSummary(state, active, priority, stackTop),
      activeName: active ? active.name : "sin activo",
      priorityName: priority ? priority.name : "sin prioridad",
      phase,
      nextPhase: next.name,
      stackText: stackTop ? stackTop.card + " (" + (playerById(state, stackTop.controllerId) || {}).name + ")" : "Pila vacia",
      windowText: state.game.status === "in_progress"
        ? "Pases " + passCount + "/" + passTotal + (stackTop ? " (responde a pila)" : " (avanza fase si todos pasan)")
        : "—",
      actions,
      notes
    };
  }

  function playablePlayerActions(state, context, turn) {
    const user = state.players.find((player) => player.id === "user");
    const actions = [];
    const notes = [];
    if (!user || state.game.priorityPlayerId !== "user") return { actions, notes };

    const isMain = mainPhases.includes(turn.phase);
    const stackEmpty = !turn.stackTop;
    const sorcerySpeed = isMain && stackEmpty && state.game.activePlayerId === "user";
    let hiddenByTiming = 0;
    let unknown = 0;
    let zoneActions = 0;

    user.hand.forEach((name, index) => {
      const data = hydrate(context, name);
      const profile = timingProfile(data);
      if (profile.isLand) {
        if (sorcerySpeed && !turn.landDone) {
          actions.push(action("enginePlayLand:" + index, "Jugar tierra: " + data.name, "Poner " + data.name + " en el campo.", true));
        } else {
          hiddenByTiming += 1;
        }
        return;
      }
      if (canCastNow(profile, sorcerySpeed)) {
        actions.push(action("engineCastZone:hand:" + index + ":normal", castLabel(data, "Lanzar"), "Poner " + data.name + " en la pila desde la mano.", false));
        return;
      }
      if (profile.knownSpell) {
        hiddenByTiming += 1;
        return;
      }
      if (profile.hasMadness) notes.push(data.name + " tiene Madness/Demencia: si se descarta, Codex debe abrir una ventana para lanzarla.");
      unknown += 1;
    });

    user.graveyard.forEach((cardData, index) => {
      const data = hydrate(context, cardData);
      const profile = timingProfile(data);
      const castMode = graveyardCastMode(profile);
      const abilityMode = graveyardAbilityMode(profile);
      if (castMode && canCastNow(profile, sorcerySpeed)) {
        actions.push(action("engineCastZone:graveyard:" + index + ":" + castMode.key, castLabel(data, castMode.label), "Lanzar " + data.name + " desde cementerio.", false));
        zoneActions += 1;
      } else if (castMode) {
        hiddenByTiming += 1;
      }
      if (abilityMode && sorcerySpeed) {
        actions.push(action("engineActivateZone:graveyard:" + index + ":" + abilityMode.key, abilityMode.label + ": " + data.name, "Activar habilidad desde cementerio.", false));
        zoneActions += 1;
      }
    });

    user.exile.forEach((cardData, index) => {
      const data = hydrate(context, cardData);
      const profile = timingProfile(data);
      const castMode = exileCastMode(profile);
      if (castMode && canCastNow(profile, sorcerySpeed)) {
        actions.push(action("engineCastZone:exile:" + index + ":" + castMode.key, castLabel(data, castMode.label), "Lanzar " + data.name + " desde exilio.", false));
        zoneActions += 1;
      } else if (castMode) {
        hiddenByTiming += 1;
      }
    });

    user.commandZone.forEach((cardData, index) => {
      const data = hydrate(context, cardData);
      const profile = timingProfile(data);
      if (canCastNow(profile, sorcerySpeed)) {
        actions.push(action("engineCastZone:commandZone:" + index + ":command", castLabel(data, "Lanzar desde mando"), "Lanzar " + data.name + " desde zona de mando.", false));
        zoneActions += 1;
      }
    });

    user.battlefield.forEach((cardData, index) => {
      const data = hydrate(context, cardData);
      if (hasActivatedAbility(data)) {
        actions.push(action("engineActivateZone:battlefield:" + index + ":ability", "Activar: " + data.name, "Poner una habilidad activada en la pila.", false));
        zoneActions += 1;
      }
    });

    if (actions.length) notes.push("Acciones detectadas por fase, pila, prioridad y zona de origen. Costes y condiciones finas quedan para Codex/jugador.");
    if (zoneActions) notes.push("El motor distingue lanzar desde mano, cementerio, exilio, mando y activar habilidades.");
    if (hiddenByTiming) notes.push(hiddenByTiming + " carta/accion no encaja con esta ventana de tiempo.");
    if (unknown) notes.push(unknown + " carta" + (unknown === 1 ? "" : "s") + " sin tipo local suficiente para sugerir accion.");
    if (actions.some((item) => item.id.includes("engineActivateZone:battlefield"))) notes.push("Las habilidades activadas se ponen en pila salvo que sean habilidades de mana; si dudas, Codex debe juzgarlo.");
    return { actions, notes };
  }

  function hydrate(context, value) {
    return context.hydrateCardData ? context.hydrateCardData(value) : value || {};
  }

  function timingProfile(data) {
    const types = Array.isArray(data.card_types) ? data.card_types : [];
    const oracle = String(data.oracle_text || "").toLowerCase();
    const hasFlash = types.includes("Instant") || /\bflash\b|\bdestello\b/.test(oracle);
    const knownSpell = types.includes("Sorcery") || types.includes("Instant") || window.MagicCardRules.isPermanent(types);
    return {
      data,
      types,
      oracle,
      isLand: types.includes("Land"),
      isPermanent: window.MagicCardRules.isPermanent(types),
      isInstantSpeed: hasFlash,
      knownSpell,
      hasMadness: /\bmadness\b|\bdemencia\b|\bmayhem\b/.test(oracle)
    };
  }

  function canCastNow(profile, sorcerySpeed) {
    if (!profile.knownSpell) return false;
    return profile.isInstantSpeed || sorcerySpeed;
  }

  function graveyardCastMode(profile) {
    return keywordMode(profile.oracle, graveyardCastKeywords);
  }

  function graveyardAbilityMode(profile) {
    return keywordMode(profile.oracle, graveyardAbilityKeywords);
  }

  function exileCastMode(profile) {
    return keywordMode(profile.oracle, exileCastKeywords) || (profile.oracle.includes("you may cast") && profile.oracle.includes("from exile") ? { key: "exile", label: "Lanzar desde exilio" } : null);
  }

  function keywordMode(oracle, list) {
    const hit = list.find(([key]) => oracle.includes(key));
    return hit ? { key: hit[0], label: hit[1] } : null;
  }

  function castLabel(data, prefix) {
    return prefix + ": " + data.name;
  }

  function hasActivatedAbility(data) {
    const oracle = String(data.oracle_text || "");
    return oracle.includes(":") && !oracle.toLowerCase().includes("http");
  }

  function action(id, label, description, primary, enabled) {
    return { id, label, description, primary: Boolean(primary), enabled: enabled !== false };
  }

  function buildSummary(state, active, priority, stackTop) {
    if (state.game.status !== "in_progress") return "Prepartida: el motor espera entrar al tablero.";
    if (stackTop) return "Prioridad sobre la pila: " + stackTop.card + ".";
    return "Turno " + state.game.turn + ", " + (active ? active.name : "?") + " en " + state.game.phase + ". Prioridad: " + (priority ? priority.name : "?") + ".";
  }

  function nextPhase(phase, phases) {
    const index = phases.indexOf(phase);
    if (index < 0 || index === phases.length - 1) {
      return { name: "Untap", label: "Cerrar turno y pasar a Untap.", wrapsTurn: true };
    }
    const name = phases[index + 1];
    return { name, label: "Pasar a " + name + ".", wrapsTurn: false };
  }

  function drawTurnKey(state) {
    return state.game.turn + "::" + state.game.activePlayerId;
  }

  function playerById(state, id) {
    return state.players.find((player) => player.id === id) || null;
  }

  function resolveDestination(cardData) {
    const types = Array.isArray(cardData.card_types) ? cardData.card_types : [];
    return window.MagicCardRules.isPermanent(types) ? "battlefield" : "graveyard";
  }

  window.MagicRulesEngine = {
    analyze,
    nextPhase,
    drawTurnKey,
    resolveDestination
  };
})();
