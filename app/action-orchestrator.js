(function () {
  "use strict";

  // Unica fuente de verdad de "acciones legales para actor X ahora".
  // Antes la logica vivia duplicada en rules-engine (UI) y ai-rival (heuristica)
  // y main.js (botones). Centralizar evita drift y facilita que el agente IA
  // elija de una lista en vez de razonar sobre estado bruto.
  //
  // Cada accion devuelta:
  //   { id, type, label, source?, sourceIndex?, canAfford?, manaCost?, requires? }
  // type ∈ { engineStart, resolveTopStack, passPriority, advancePhase,
  //          playLand, castSpell, activateAbility }

  function listLegalActions(state, actorId, context) {
    const out = [];
    if (!state || !state.game) return out;

    if (state.game.status !== "in_progress") {
      out.push({ id: "engineStart", type: "engineStart", label: "Empezar partida" });
      return out;
    }

    const actor = (state.players || []).find((p) => p.id === actorId);
    if (!actor) return out;
    if (state.game.priorityPlayerId !== actorId) return out;

    const stackTop = state.game.stack && state.game.stack.length
      ? state.game.stack[state.game.stack.length - 1] : null;
    const phase = state.game.phase || "";
    const isMain = phase === "Main 1" || phase === "Main 2";
    const stackEmpty = !stackTop;
    const sorcerySpeed = isMain && stackEmpty && state.game.activePlayerId === actorId;
    const turnKey = state.game.turn + "::" + state.game.activePlayerId;
    const landDone = state.game.landPlayedKey === turnKey;

    // Acciones básicas del motor
    out.push({ id: "enginePassPriority", type: "passPriority", label: "Pasar prioridad" });
    if (stackEmpty) {
      out.push({ id: "engineAdvancePhase", type: "advancePhase", label: "Avanzar fase" });
    }

    // Robo de turno automático si no se ha hecho
    if (phase === "Draw" && actor.id === state.game.activePlayerId) {
      const drawTurnKey = state.game.turn + "::" + actor.id;
      if (state.game.turnDrawnKey !== drawTurnKey) {
        out.push({ 
          id: "engineDrawTurn", 
          type: "drawCard", 
          label: "Robo de turno", 
          source: "deck",
          description: actor.name + " roba una carta."
        });
      }
    }

    // Acciones de zonas (mano, cementerio, exilio, zona de mando)
    addZoneSpellActions(out, actor, "hand", context, sorcerySpeed, landDone);
    addZoneSpellActions(out, actor, "graveyard", context, sorcerySpeed, landDone);
    addZoneSpellActions(out, actor, "exile", context, sorcerySpeed, landDone);
    addZoneSpellActions(out, actor, "commandZone", context, sorcerySpeed, landDone);
    
    // Habilidades activadas del campo de batalla
    addActivatedAbilities(out, actor, context, sorcerySpeed);
    
    // Habilidades especiales desde cementerio (unearth, embalm, etc)
    addGraveyardAbilities(out, actor, context, sorcerySpeed);

    return out;
  }

  // Para zonas distintas de hand/commandZone solo se permite lanzar si el oracle
  // tiene una palabra clave que lo autorice (flashback, escape, foretell, etc).
  // De lo contrario un cementerio lleno generaria docenas de acciones falsas.
  function zoneCastGate(zone, oracle) {
    if (zone === "hand" || zone === "commandZone") return true;
    if (zone === "graveyard") {
      return /\b(flashback|retrospectiva|jump-start|recargar|escape|escapatoria|aftermath|secuela|disturb|perturbar|retrace|desandar)\b/.test(oracle);
    }
    if (zone === "exile") {
      return /\b(foretell|profetizar|plot|suspend|suspender|adventure|aventura)\b/.test(oracle)
        || (oracle.includes("you may cast") && oracle.includes("from exile"));
    }
    return false;
  }

  function addZoneSpellActions(out, actor, zone, context, sorcerySpeed, landDone) {
    const cards = actor[zone];
    if (!Array.isArray(cards)) return;
    cards.forEach((entry, index) => {
      const data = hydrate(context, entry);
      const types = Array.isArray(data.card_types) ? data.card_types : [];
      const oracle = String(data.oracle_text || "").toLowerCase();
      const rules = window.MagicCardRules;
      const isLand = types.includes("Land");
      const isPermanent = rules ? rules.isPermanent(types) : false;
      const isInstantSpeed = types.includes("Instant") || /\bflash\b|\bdestello\b/.test(oracle);
      const knownSpell = types.includes("Sorcery") || types.includes("Instant") || isPermanent;

      if (isLand) {
        if (zone === "hand" && sorcerySpeed && !landDone) {
          out.push({
            id: "enginePlayLand:" + index,
            type: "playLand",
            label: "Jugar tierra: " + (data.name || "?"),
            source: "hand",
            sourceIndex: index
          });
        }
        return;
      }

      if (!knownSpell) return;
      if (!zoneCastGate(zone, oracle)) return;
      const canCastNow = isInstantSpeed || sorcerySpeed;
      if (!canCastNow) return;

      const mode = castModeForZone(zone, oracle);
      const commanderTax = zone === "commandZone" ? 2 * Number(actor.commanderCastCount || 0) : 0;
      const cost = rules && rules.effectiveCastCost
        ? rules.effectiveCastCost(data, mode, commanderTax)
        : (data.mana_cost || "");
      const canAfford = cost && rules
        ? rules.canPayCost(actor.manaOpen || "", cost, 0)
        : true;

      out.push({
        id: "engineCastZone:" + zone + ":" + index + ":" + mode,
        type: "castSpell",
        label: "Lanzar: " + (data.name || "?"),
        source: zone,
        sourceIndex: index,
        manaCost: cost,
        canAfford: canAfford
      });
    });
  }

  function castModeForZone(zone, oracle) {
    if (zone === "commandZone") return "command";
    if (zone === "graveyard") {
      const hit = oracle.match(/\b(flashback|jump-start|escape|aftermath|disturb|retrace)\b/);
      if (hit) return hit[1];
      if (/\bretrospectiva\b/.test(oracle)) return "flashback";
      if (/\brecargar\b/.test(oracle)) return "jump-start";
      if (/\bescapatoria\b/.test(oracle)) return "escape";
      if (/\bsecuela\b/.test(oracle)) return "aftermath";
      if (/\bperturbar\b/.test(oracle)) return "disturb";
      if (/\bdesandar\b/.test(oracle)) return "retrace";
    }
    if (zone === "exile") {
      const hit = oracle.match(/\b(foretell|plot|suspend|adventure)\b/);
      if (hit) return hit[1];
      if (/\bprofetizar\b/.test(oracle)) return "foretell";
      if (/\bsuspender\b/.test(oracle)) return "suspend";
      if (/\baventura\b/.test(oracle)) return "adventure";
      return "exile";
    }
    return "normal";
  }

  function addActivatedAbilities(out, actor, context, sorcerySpeed) {
    const cards = actor.battlefield;
    if (!Array.isArray(cards)) return;
    cards.forEach((entry, index) => {
      const data = hydrate(context, entry);
      const oracle = String(data.oracle_text || "");
      // Heuristica: ":" en oracle = habilidad activada candidata.
      if (!oracle.includes(":")) return;
      // No diferencia mana abilities de otras; quien consuma decide cuando.
      out.push({
        id: "engineActivateZone:battlefield:" + index + ":ability",
        type: "activateAbility",
        label: "Activar: " + (data.name || "?"),
        source: "battlefield",
        sourceIndex: index,
        requires: sorcerySpeed ? "sorcery-or-instant" : "instant-only"
      });
    });
  }

  function addGraveyardAbilities(out, actor, context, sorcerySpeed) {
    const cards = actor.graveyard;
    if (!Array.isArray(cards)) return;
    if (!sorcerySpeed) return; // Solo en fase principal con pila vacía

    const graveyardAbilityKeywords = [
      ["unearth", "Unearth"],
      ["desenterrar", "Desenterrar"],
      ["embalm", "Embalsamar"],
      ["embalsamar", "Embalsamar"],
      ["eternalize", "Eternalizar"],
      ["eternizar", "Eternalizar"],
      ["encore", "Encore"],
      ["scavenge", "Carroñar"]
    ];

    cards.forEach((entry, index) => {
      const data = hydrate(context, entry);
      const oracle = String(data.oracle_text || "").toLowerCase();
      
      const abilityMode = keywordMode(oracle, graveyardAbilityKeywords);
      if (abilityMode) {
        out.push({
          id: "engineActivateZone:graveyard:" + index + ":" + abilityMode.key,
          type: "activateAbility",
          label: abilityMode.label + ": " + (data.name || "?"),
          source: "graveyard",
          sourceIndex: index,
          requires: "sorcery-only"
        });
      }
    });
  }

  function keywordMode(oracle, list) {
    const hit = list.find(([key]) => oracle.includes(key));
    return hit ? { key: hit[0], label: hit[1] } : null;
  }

  function hydrate(context, value) {
    if (context && typeof context.hydrateCardData === "function") {
      return context.hydrateCardData(value) || {};
    }
    if (value && typeof value === "object") return value;
    return { name: value };
  }

  window.MagicActionOrchestrator = { listLegalActions };
})();
