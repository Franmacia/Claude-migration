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
        // Usar action-orchestrator como fuente única de verdad
        let legalActions = [];
        if (window.MagicActionOrchestrator && window.MagicActionOrchestrator.listLegalActions) {
          legalActions = window.MagicActionOrchestrator.listLegalActions(state, "user", context);
        } else {
          // Fallback: crear acciones básicas si action-orchestrator no está disponible
          legalActions = [{ id: "enginePassPriority", type: "passPriority", label: "Pasar prioridad" }];
        }
        legalActions.forEach((item) => {
          actions.push({
            id: item.id,
            label: item.label,
            description: item.description || item.label,
            primary: item.type !== "passPriority",
            enabled: item.canAfford !== false
          });
        });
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

  
  function hydrate(context, value) {
    return context.hydrateCardData ? context.hydrateCardData(value) : value || {};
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
