(function () {
  "use strict";

  // Inyecta estilos críticos vía JS para que siempre ganen sobre cualquier CSS cacheado.
  (function () {
    var s = document.createElement("style");
    s.textContent = [
      ".mtg-card.tapped::after,.mtg-card.tapped::before{content:none!important;}",
      ".mtg-card.tapped{transform:rotate(90deg) scale(0.72)!important;filter:saturate(0.72)!important;transform-origin:center center!important;}"
    ].join("\n");
    document.head.appendChild(s);
  }());

  const STORAGE_KEY = "partidas-de-magic-tabletop-state-v1";
  const phases = [
    "Setup",
    "Untap",
    "Upkeep",
    "Draw",
    "Main 1",
    "Combat",
    "Main 2",
    "End",
    "Cleanup"
  ];


  const cardDb = window.MagicCardDatabase;

  let folderHandle = null;
  let pendingDeckPlayerId = null;
  let cardCatalog = cloneCatalog(cardDb.builtInCardCatalog);
  let state = loadLocalState() || defaultState();
  let pendingCastAction = null; // Guarda la acción de cast pendiente mientras se eligen costes alternativos

  const el = {
    statusLine: document.getElementById("statusLine"),
    startScreen: document.getElementById("startScreen"),
    gameModeSelect: document.getElementById("gameModeSelect"),
    powerLevelSelect: document.getElementById("powerLevelSelect"),
    opponentDifficultySelect: document.getElementById("opponentDifficultySelect"),
    opponentNameRows: document.getElementById("opponentNameRows"),
    startDeckRows: document.getElementById("startDeckRows"),
    turnValue: document.getElementById("turnValue"),
    activePlayerSelect: document.getElementById("activePlayerSelect"),
    phaseSelect: document.getElementById("phaseSelect"),
    prioritySelect: document.getElementById("prioritySelect"),
    gameEnginePanel: document.getElementById("gameEnginePanel"),
    playerGrid: document.getElementById("playerGrid"),
    stackList: document.getElementById("stackList"),
    seenCards: document.getElementById("seenCards"),
    logList: document.getElementById("logList"),
    codexCommandInput: document.getElementById("codexCommandInput"),
    librarySearchModal: document.getElementById("librarySearchModal"),
    librarySearchTitle: document.getElementById("librarySearchTitle"),
    librarySearchSummary: document.getElementById("librarySearchSummary"),
    librarySearchCarousel: document.getElementById("librarySearchCarousel"),
    librarySearchStatus: document.getElementById("librarySearchStatus"),
    librarySearchCloseBtn: document.getElementById("librarySearchCloseBtn"),
    librarySearchShuffleBtn: document.getElementById("librarySearchShuffleBtn"),
    deckLoadModal: document.getElementById("deckLoadModal"),
    deckLoadTitle: document.getElementById("deckLoadTitle"),
    deckLoadCommanderInput: document.getElementById("deckLoadCommanderInput"),
    deckLoadTextarea: document.getElementById("deckLoadTextarea"),
    deckLoadFileBtn: document.getElementById("deckLoadFileBtn"),
    deckLoadApplyBtn: document.getElementById("deckLoadApplyBtn"),
    deckLoadCancelBtn: document.getElementById("deckLoadCancelBtn"),
    deckLoadCloseBtn: document.getElementById("deckLoadCloseBtn"),
    deckLoadBackdrop: document.getElementById("deckLoadBackdrop"),
    alternativeCostModal: document.getElementById("alternativeCostModal"),
    alternativeCostTitle: document.getElementById("alternativeCostTitle"),
    alternativeCostSummary: document.getElementById("alternativeCostSummary"),
    alternativeCostOptions: document.getElementById("alternativeCostOptions"),
    alternativeCostCloseBtn: document.getElementById("alternativeCostCloseBtn"),
    alternativeCostCancelBtn: document.getElementById("alternativeCostCancelBtn"),
    alternativeCostApplyBtn: document.getElementById("alternativeCostApplyBtn"),
    fileInput: document.getElementById("fileInput"),
    deckInput: document.getElementById("deckInput")
  };

  function defaultState() {
    return window.MagicStateCore.defaultState({ cardCatalog, cloneCatalog, card, scryfallUrl, stamp });
  }

  function newPlayer(id, name, commander) {
    return window.MagicStateCore.newPlayer({ card }, id, name, commander);
  }

  function card(name) {
    return hydrateCardData({ name });
  }

  function normalizeState(raw) {
    const normalized = window.MagicStateCore.normalizeState(raw, {
      cardCatalog,
      cloneCatalog,
      card,
      normalizeCardCatalog,
      normalizeCard,
      scryfallUrl,
      stamp,
      cryptoId
    });
    cardCatalog = normalized.cardCatalog;
    return normalized.state;
  }

  function normalizePlayer(player) {
    return window.MagicStateCore.normalizePlayer(player, { card, normalizeCard, cryptoId });
  }

  function normalizeCard(value) {
    return hydrateCardData(value);
  }

  function normalizeCardCatalog(raw) {
    return cardDb.normalizeCardCatalog(raw);
  }



  function hydrateCardData(value) {
    return cardDb.hydrateCardData(value, cardCatalog);
  }

  function parseTypeLine(typeLine) {
    return cardDb.parseTypeLine(typeLine);
  }

  function cloneCatalog(catalog) {
    return cardDb.cloneCatalog(catalog);
  }







  function ensureCatalogCards(names) {
    cardCatalog = cardDb.ensureCatalogCards(cardCatalog, names);
    state.cardCatalog = cardCatalog;
  }

  const summarizeDeckCards = window.MagicDeckEngine.summarizeDeckCards;

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : null;
    } catch (error) {
      return null;
    }
  }

  function persistLocal() {
    state.updated = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state, null, 2));
  }

  function stamp() {
    return new Date().toLocaleString("es-ES", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function cryptoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id_" + Math.random().toString(16).slice(2);
  }

  function scryfallUrl(name) {
    return cardDb.scryfallUrl(name);
  }

  function setStatus(text) {
    el.statusLine.textContent = text;
  }

  function playerById(id) {
    return state.players.find((player) => player.id === id);
  }

  function playerName(id) {
    const player = playerById(id);
    return player ? player.name : id;
  }

  function addLog(text) {
    state.log.unshift({ time: stamp(), text });
    state.log = state.log.slice(0, 250);
    persistLocal();
    render();
  }

  function registerSeen(name, source, zone, notes) {
    const clean = String(name || "").trim();
    if (!clean) return;
    const existing = state.cardsSeen.find((entry) => entry.name.toLowerCase() === clean.toLowerCase());
    if (existing) {
      if (source && Array.isArray(existing.seen_from) && !existing.seen_from.includes(source)) {
        existing.seen_from.push(source);
      }
      return;
    }
    state.cardsSeen.unshift({
      name: clean,
      scryfall_url: scryfallUrl(clean),
      first_seen: "turno " + state.game.turn,
      first_seen_zone: zone || "unknown",
      seen_from: [source || "Mesa"],
      notes: notes || ""
    });
  }

  function promptText(message, fallback) {
    const value = window.prompt(message, fallback || "");
    return value === null ? null : value.trim();
  }

  function promptTargetText(message, data) {
    const options = targetOptionsFor(data);
    if (!options.length) return promptText(message, "");
    const value = promptText(
      message + "\n" + options.map((option, index) => (index + 1) + ". " + option).join("\n") + "\n\nNumero o texto libre",
      options[0]
    );
    const index = Number(value);
    if (Number.isInteger(index) && index >= 1 && index <= options.length) return options[index - 1];
    return value;
  }

  function targetOptionsFor(data) {
    const oracle = String((data && data.oracle_text) || "").toLowerCase();
    const options = [];
    if (/counter target .*spell|counter target spell/.test(oracle)) {
      state.game.stack.slice().reverse().forEach((entry) => options.push(entry.card));
    }
    if (/target (player|opponent)|each opponent/.test(oracle)) {
      state.players.forEach((player) => options.push(player.name));
    }
    if (/target (creature|permanent|artifact|enchantment|planeswalker|land)|any target/.test(oracle)) {
      state.players.forEach((player) => {
        (player.battlefield || []).forEach((permanent) => options.push(permanent.name || permanent));
      });
    }
    return options.filter((option, index) => option && options.indexOf(option) === index);
  }

  const parseDecklist = window.MagicDeckEngine.parseDecklist;

  function applyDeckToPlayer(player, parsed, filename) {
    if (!parsed || !parsed.deck.length) {
      setStatus("No se pudo cargar decklist.");
      return;
    }
    ensureCatalogCards(parsed.deck.concat(parsed.commander ? [parsed.commander] : []));
    player.commander = parsed.commander || player.commander || "pendiente";
    player.commandZone = parsed.commander ? [card(parsed.commander)] : player.commandZone;
    player.library = shuffleCards(parsed.deck);
    player.libraryCount = player.library.length;
    player.hand = [];
    player.handCount = 0;
    player.battlefield = [];
    player.graveyard = [];
    player.exile = [];
    player.mulligans = 0;
    player.deckLoaded = true;
    player.deckName = filename || player.commander || "Mazo cargado";
    state.deckCards[player.id] = summarizeDeckCards(parsed.deck, parsed.commander);
    if (parsed.commander) registerSeen(parsed.commander, player.name, "command_zone", "Comandante cargado desde decklist.");
    state.log.unshift({
      time: stamp(),
      text: player.name + " carga " + player.deckName + ": " + player.library.length + " cartas en biblioteca."
    });
  }

  const shuffleCards = window.MagicDeckEngine.shuffleCards;

  function drawCards(player, count) {
    const drawn = [];
    for (let index = 0; index < count; index += 1) {
      if (!player.library.length) break;
      drawn.push(player.library.shift());
    }
    player.libraryCount = player.library.length;
    if (player.id === "user") {
      player.hand.push(...drawn);
      player.handCount = player.hand.length;
      drawn.forEach((name) => registerSeen(name, player.name, "hand", "Robada por el usuario."));
    } else {
      player.hand.push(...drawn);
      player.handCount = player.hand.length;
    }
    if (drawn.length) {
      state.log.unshift({
        time: stamp(),
        text: player.name + " roba " + drawn.length + " carta" + (drawn.length === 1 ? "." : "s.")
      });
    }
    return drawn;
  }

  function drawTurnCard() {
    const active = playerById(state.game.activePlayerId);
    if (!active) return;
    const turnKey = window.MagicRulesEngine.drawTurnKey(state);
    if (state.game.turnDrawnKey === turnKey) return;
    drawCards(active, 1);
    state.game.turnDrawnKey = turnKey;
    state.log.unshift({ time: stamp(), text: "Robo de turno registrado para " + active.name + "." });
  }

  function refreshCardEngineIndex() {
    if (!window.MagicCardAnalyzer) return null;
    const index = window.MagicCardAnalyzer.buildIndex(state, { hydrateCardData });
    state.cardEngineIndex = index;
    state.pendingCardLookups = index.pending_lookups;
    return index;
  }

  function compactPacket() {
    const cardIndex = refreshCardEngineIndex();
    const lines = [];
    lines.push("# Paquete compacto para Codex");
    lines.push("");
    lines.push("- Turno: " + state.game.turn);
    lines.push("- Fase: " + state.game.phase);
    lines.push("- Activo: " + playerName(state.game.activePlayerId));
    lines.push("- Prioridad: " + playerName(state.game.priorityPlayerId));
    lines.push("- Seed: " + state.game.seed);
    const engine = window.MagicRulesEngine.analyze(state, { phases, hydrateCardData });
    const legalActions = legalActionsForActor(state.game.priorityPlayerId);
    lines.push("- Motor: " + engine.summary);
    lines.push("- Acciones legales: " + legalActions.map((action) => action.label).join(", "));
    lines.push("");
    lines.push("## Jugadores");
    state.players.forEach((player) => {
      lines.push("");
      lines.push("### " + player.name);
      lines.push("- Comandante: " + player.commander);
      lines.push("- Vida: " + player.life);
      lines.push("- Mano: " + (player.id === "user" ? player.hand.join(", ") || "vacia" : player.handCount + " cartas ocultas"));
      lines.push("- Biblioteca: " + (player.library.length || player.libraryCount || 0));
      lines.push("- Mana abierto: " + (player.manaOpen || "nada"));
      lines.push("- Campo: " + zoneNames(player.battlefield));
      lines.push("- Cementerio: " + zoneNames(player.graveyard));
      lines.push("- Exilio: " + zoneNames(player.exile));
      lines.push("- Mando: " + zoneNames(player.commandZone));
    });
    lines.push("");
    lines.push("## Pila");
    if (!state.game.stack.length) {
      lines.push("- Vacia");
    } else {
      state.game.stack.slice().reverse().forEach((entry) => {
        lines.push("- " + entry.card + " | Controlador: " + playerName(entry.controllerId) + (entry.target ? " | Objetivo: " + entry.target : ""));
      });
    }
    if (cardIndex) {
      lines.push("");
      lines.push("## Analisis local de cartas");
      lines.push("- Cartas indexadas: " + Object.keys(cardIndex.cards || {}).length);
      lines.push("- Consultas recomendadas: " + cardIndex.pending_total + " total, " + cardIndex.pending_lookups.length + " incluidas.");
      cardIndex.pending_lookups.slice(0, 20).forEach((entry) => {
        lines.push("- " + entry.name + " | " + entry.reason + " | prioridad " + entry.priority);
      });
    }
    lines.push("");
    lines.push("## Ultimo log");
    state.log.slice(0, 10).forEach((entry) => lines.push("- " + entry.time + " - " + entry.text));
    return lines.join("\n");
  }

  function aiStylePrompt() {
    if (!window.MagicAiStylePrototype) return compactPacket();
    refreshCardEngineIndex();
    const packet = window.MagicAiStylePrototype.buildStyleDecisionPacket(state, {
      actorId: state.game.priorityPlayerId,
      profiles: state.opponentProfiles,
      legalActions: legalActionsForActor(state.game.priorityPlayerId).map((action) => ({
        id: action.id,
        label: action.label,
        description: action.description || "",
        enabled: action.enabled !== false && action.canAfford !== false
      }))
    });
    return window.MagicAiStylePrototype.buildStyleDecisionPrompt(packet);
  }

  function legalActionsForActor(actorId) {
    if (!window.MagicActionOrchestrator) return [];
    return window.MagicActionOrchestrator.listLegalActions(state, actorId, { hydrateCardData });
  }

  function shouldCopyAiStylePrompt() {
    return state.game.status === "in_progress" && state.game.priorityPlayerId && state.game.priorityPlayerId !== "user";
  }

  function zoneNames(zone) {
    if (!zone || !zone.length) return "vacio";
    return zone.map((entry) => entry.name + (entry.tapped ? " (girada)" : "")).join(", ");
  }

  function applyCodexCommands(input) {
    return window.MagicCommandEngine.applyCodexCommands(input, {
      state,
      stamp,
      cryptoId,
      drawCards,
      advanceTurn,
      passPriority,
      resolveTopStack: resolveTopStackAuto,
      registerSeen,
      card
    });
  }










  function beginGame() {
    state.game.status = "in_progress";
    state.game.turn = state.game.turn || 1;
    state.game.phase = state.game.phase === "Setup" ? "Untap" : state.game.phase;
    state.game.activePlayerId = state.game.activePlayerId || "user";
    state.game.priorityPlayerId = state.game.activePlayerId;
    state.log.unshift({
      time: stamp(),
      text: "La partida empieza: " + gameModeLabel(state.game.mode) + ", nivel " + state.game.powerLevel + ", rivales " + difficultyLabel(state.game.opponentDifficulty) + "."
    });
  }

  function randomizeOpponentNames() {
    const pool = [
      "Alex", "Bea", "Dani", "Iria", "Leo", "Marta", "Noa", "Rafa",
      "Vega", "Nico", "Sara", "Hugo", "Clara", "Guille", "Luna", "Teo"
    ];
    const used = new Set();
    state.players.filter((player) => player.id !== "user").forEach((player) => {
      const available = pool.filter((name) => !used.has(name));
      const index = Math.floor(Math.random() * available.length);
      const name = available[index] || player.name;
      used.add(name);
      player.name = name;
    });
    state.log.unshift({ time: stamp(), text: "Nombres de rivales generados aleatoriamente." });
  }

  function gameModeLabel(mode) {
    if (mode === "two_headed_giant") return "Dos cabezas";
    return "Todos contra todos";
  }

  function difficultyLabel(value) {
    const labels = {
      relaxed: "relajados",
      balanced: "equilibrados",
      sharp: "exigentes"
    };
    return labels[value] || value;
  }

  function syncStartControlsToState() {
    state.game.mode = el.gameModeSelect.value;
    state.game.powerLevel = el.powerLevelSelect.value;
    state.game.opponentDifficulty = el.opponentDifficultySelect.value;
  }

  function advanceTurn(nextPhase) {
    const currentIndex = state.players.findIndex((player) => player.id === state.game.activePlayerId);
    const next = state.players[(currentIndex + 1) % state.players.length];
    if (currentIndex === state.players.length - 1) state.game.turn += 1;
    state.game.activePlayerId = next.id;
    state.game.priorityPlayerId = next.id;
    state.game.priorityPassCount = 0;
    state.game.phase = nextPhase || "Untap";
    // Auto-untap todos los permanentes del jugador activo y vaciar pool
    next.battlefield.forEach((c) => { c.tapped = false; });
    next.manaOpen = "";
    const untapCount = next.battlefield.length;
    state.log.unshift({ time: stamp(), text: "Turno de " + next.name + (untapCount ? " — " + untapCount + " permanente" + (untapCount !== 1 ? "s" : "") + " destapado" + (untapCount !== 1 ? "s" : "") : "") + "." });
  }

  function advancePhase() {
    state.game.priorityPassCount = 0;
    const next = window.MagicRulesEngine.nextPhase(state.game.phase, phases);
    if (next.wrapsTurn) {
      advanceTurn(next.name);
      return;
    }
    state.game.phase = next.name;
    state.game.priorityPlayerId = state.game.activePlayerId;
    // Auto-draw en el paso de robo
    if (next.name === "Draw") {
      const active = playerById(state.game.activePlayerId);
      if (active) {
        drawCards(active, 1);
        state.game.turnDrawnKey = window.MagicRulesEngine.drawTurnKey(state);
        state.log.unshift({ time: stamp(), text: active.name + " roba 1 carta (robo automático)." });
      }
    }
    state.log.unshift({ time: stamp(), text: "Fase: " + next.name + "." });
  }

  function passPriority() {
    if (!state.game.priorityPassCount) state.game.priorityPassCount = 0;
    state.game.priorityPassCount += 1;
    if (state.game.priorityPassCount >= state.players.length) {
      state.game.priorityPassCount = 0;
      if (state.game.stack.length) {
        state.log.unshift({ time: stamp(), text: "Todos pasan prioridad — resuelve la pila." });
        resolveTopStackAuto();
      } else {
        state.log.unshift({ time: stamp(), text: "Todos pasan prioridad — avanza la fase." });
        advancePhase();
      }
      return;
    }
    const currentIndex = state.players.findIndex((player) => player.id === state.game.priorityPlayerId);
    const next = state.players[(currentIndex + 1) % state.players.length];
    state.game.priorityPlayerId = next.id;
    state.log.unshift({ time: stamp(), text: "Prioridad pasa a " + next.name + " (" + state.game.priorityPassCount + "/" + state.players.length + ")." });
  }

  // Punto único para poner algo en la pila: quien lo lanza retiene prioridad
  // y la ronda de pases se reinicia (todos vuelven a tener oportunidad de responder).
  function pushToStack(entry) {
    state.game.stack.push(entry);
    if (entry.controllerId) state.game.priorityPlayerId = entry.controllerId;
    state.game.priorityPassCount = 0;
  }

  function resolveTopStackAuto() {
    if (!state.game.stack.length) return;
    const resolved = state.game.stack.pop();
    const controller = playerById(resolved.controllerId);
    if (resolved.abilityMode) {
      resolveEngineAbility(resolved, controller);
      return;
    }
    const data = hydrateCardData(resolved.card);
    const destination = window.MagicRulesEngine.resolveDestination(data);
    const finalDestination = ["flashback", "jump-start", "aftermath"].includes(resolved.castMode) ? "exile" : destination;
    if (controller && ["battlefield", "graveyard", "exile"].includes(finalDestination)) {
      controller[finalDestination].push(card(resolved.card));
      registerSeen(resolved.card, controller.name, finalDestination, "");
    }
    maybeOpenLibrarySearch(searchPlayerForEffect(controller, data, resolved.target), data);
    state.game.priorityPassCount = 0;
    state.game.priorityPlayerId = state.game.activePlayerId;
    state.log.unshift({ time: stamp(), text: "Resuelve " + resolved.card + " -> " + finalDestination + "." });
    if (window.MagicSpellResolver && finalDestination !== "battlefield") {
      window.MagicSpellResolver.applyEffects(resolved, data, {
        state: state,
        stamp: stamp,
        applyCommands: function (cmds) {
          try { applyCodexCommands(JSON.stringify(cmds)); } catch (e) {
            state.log.unshift({ time: stamp(), text: "Error efecto: " + e.message });
          }
        },
        hydrateCardData: hydrateCardData,
        mutateApply: function (cmds) {
          mutate(function () {
            try { applyCodexCommands(JSON.stringify(cmds)); } catch (e) {
              state.log.unshift({ time: stamp(), text: "Error efecto: " + e.message });
            }
          });
        }
      });
    }
  }

  function resolveEngineAbility(resolved, controller) {
    if (!controller) return;
    if (resolved.abilityMode === "unearth") {
      const index = controller.graveyard.findIndex((entry) => String(entry.name || entry).toLowerCase() === String(resolved.sourceCard || "").toLowerCase());
      if (index >= 0) {
        const moved = controller.graveyard.splice(index, 1)[0];
        const permanent = typeof moved === "string" ? card(moved) : moved;
        permanent.engine_note = "Unearth: exiliar al final del turno o si deja el campo.";
        controller.battlefield.push(permanent);
        registerSeen(permanent.name, controller.name, "battlefield", "Unearth resuelto desde cementerio.");
      }
    }
    const sourceData = hydrateCardData(resolved.sourceCard || resolved.card);
    maybeOpenLibrarySearch(searchPlayerForEffect(controller, sourceData, resolved.target), sourceData);
    state.game.priorityPlayerId = state.game.activePlayerId;
    state.log.unshift({ time: stamp(), text: "Resuelve habilidad: " + resolved.card + "." });
  }

  function playLandFromHand(index) {
    const user = playerById("user");
    if (!user || !user.hand[index]) return;
    const name = user.hand.splice(index, 1)[0];
    user.handCount = user.hand.length;
    const land = card(name);
    land.tapped = false;
    user.battlefield.push(land);
    state.game.landPlayedKey = window.MagicRulesEngine.drawTurnKey(state);
    registerSeen(name, user.name, "battlefield", "Tierra jugada desde el motor.");
    state.log.unshift({ time: stamp(), text: user.name + " juega tierra: " + name + "." });
  }

  function castFromHand(index) {
    castFromZone("hand", index, "normal");
  }

  function castFromZone(zone, index, mode) {
    const user = playerById("user");
    if (!user || !user[zone] || !user[zone][index]) return;
    const cardEntry = user[zone][index];
    const name = (cardEntry && cardEntry.name) ? cardEntry.name : cardEntry;
    const data = hydrateCardData(name);
    const modeKey = mode || "normal";
    const cost = castCostForPlayer(user, data, zone, modeKey);
    // Mana cost check
    let xValue = 0;
    if (cost) {
      const parts = window.MagicCardRules.parseCostSymbols(cost);
      if (parts.hasX) xValue = promptXValue(name);
      const canPay = checkManaCost(user, cost, xValue);
      if (!canPay) {
        const proceed = window.confirm(name + " cuesta " + cost + (xValue ? " (X=" + xValue + ")" : "") + "\nPool actual: " + (user.manaOpen || "vacío") + "\nNo tienes suficiente mana. ¿Continuar de todas formas?");
        if (!proceed) return;
      } else {
        deductManaCost(user, cost, xValue);
      }
    }
    const removed = removeEngineZoneCard(user, zone, index);
    if (zone === "commandZone") user.commanderCastCount = Number(user.commanderCastCount || 0) + 1;
    const target = promptTargetText("Objetivo o nota para " + name + (cost ? " (" + cost + (xValue ? " X=" + xValue : "") + ")" : ""), data);
    pushToStack({ id: cryptoId(), controllerId: user.id, card: name, target: target || "", fromZone: zone, castMode: modeKey, xValue: xValue });
    registerSeen(name, user.name, "stack", "Lanzada desde " + zone + " por el motor.");
    state.log.unshift({ time: stamp(), text: user.name + " lanza " + name + (cost ? " (" + cost + ")" : "") + " desde " + zone + "." });
  }

  function activateFromZone(zone, index, mode) {
    const user = playerById("user");
    if (!user || !user[zone] || !user[zone][index]) return;
    const source = user[zone][index];
    const name = source.name || source;
    const target = promptTargetText("Objetivo o nota para habilidad de " + name, hydrateCardData(name));
    pushToStack({
      id: cryptoId(),
      controllerId: user.id,
      card: "Habilidad de " + name,
      target: target || "",
      sourceCard: name,
      sourceZone: zone,
      abilityMode: mode || "ability"
    });
    registerSeen(name, user.name, "stack", "Habilidad activada desde " + zone + ".");
    state.log.unshift({ time: stamp(), text: user.name + " activa habilidad de " + name + "." });
  }

  // ── Mana helpers ──────────────────────────────────────────────────
  function landManaProduction(data) {
    return window.MagicCardRules.manaProduction(data, promptColorChoice);
  }

  function promptColorChoice(options, landName) {
    const choice = (window.prompt("¿Qué color produce " + landName + "? (" + options.join("/") + ")", options[0]) || "").toUpperCase();
    return options.includes(choice) ? choice : options[0];
  }

  function promptXValue(cardName) {
    const raw = window.prompt(cardName + " tiene coste {X}. ¿Valor de X?", "0");
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function checkManaCost(player, costString, xValue) {
    return window.MagicCardRules.canPayCost(player.manaOpen || "", costString, xValue || 0);
  }

  function deductManaCost(player, costString, xValue) {
    player.manaOpen = window.MagicCardRules.spendCost(player.manaOpen || "", costString, xValue || 0);
  }

  function castCostForPlayer(player, data, zone, mode) {
    const commanderTax = zone === "commandZone" ? 2 * Number(player.commanderCastCount || 0) : 0;
    return window.MagicCardRules.effectiveCastCost(data, mode || "normal", commanderTax);
  }
  // ──────────────────────────────────────────────────────────────────

  function removeEngineZoneCard(player, zone, index) {
    const removed = player[zone].splice(index, 1)[0];
    if (zone === "hand") player.handCount = player.hand.length;
    if (zone === "library") player.libraryCount = player.library.length;
    return removed;
  }

  function maybeOpenLibrarySearch(player, sourceData) {
    window.MagicLibrarySearch.maybeOpen(player, sourceData, { state, shuffleCards, stamp });
  }

  function searchPlayerForEffect(fallbackPlayer, sourceData, targetText) {
    return window.MagicLibrarySearch.searchPlayerForEffect(fallbackPlayer, sourceData, targetText, { state });
  }

  function render() {
    document.body.classList.toggle("edit-mode", Boolean(state.ui.editMode));
    document.body.classList.toggle("pregame", state.game.status !== "in_progress");
    renderStartScreen();
    renderSelectors();
    renderGameEngine();
    renderBoard();
    renderStack();
    renderSeenCards();
    renderLog();
    renderLibrarySearch();
    el.turnValue.textContent = String(state.game.turn);
    document.getElementById("editModeBtn").textContent = state.ui.editMode ? "Salir edición" : "Modo edición";
  }

  function renderSelectors() {
    fillPlayerSelect(el.activePlayerSelect, state.game.activePlayerId);
    fillPlayerSelect(el.prioritySelect, state.game.priorityPlayerId);
    fillPhaseSelect();
  }

  function fillPlayerSelect(select, selected) {
    const previous = select.value || selected;
    select.textContent = "";
    state.players.forEach((player) => {
      const option = document.createElement("option");
      option.value = player.id;
      option.textContent = player.name;
      select.appendChild(option);
    });
    select.value = selected || previous;
  }

  function fillPhaseSelect() {
    el.phaseSelect.textContent = "";
    phases.forEach((phase) => {
      const option = document.createElement("option");
      option.value = phase;
      option.textContent = phase;
      el.phaseSelect.appendChild(option);
    });
    el.phaseSelect.value = state.game.phase || "Setup";
  }

  function renderGameEngine() {
    const report = window.MagicRulesEngine.analyze(state, { phases, hydrateCardData });
    el.gameEnginePanel.textContent = "";

    const head = document.createElement("div");
    head.className = "engine-head";
    const title = document.createElement("div");
    const h = document.createElement("h2");
    h.textContent = report.title;
    const summary = document.createElement("p");
    summary.textContent = report.summary;
    title.append(h, summary);

    const actions = document.createElement("div");
    actions.className = "engine-actions";
    report.actions.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.engineAction = item.id;
      button.textContent = item.label;
      button.title = item.description;
      button.disabled = item.enabled === false;
      if (item.primary) button.className = "primary";
      actions.appendChild(button);
    });
    head.append(title, actions);

    const facts = document.createElement("div");
    facts.className = "engine-facts";
    [
      ["Activo", report.activeName],
      ["Fase", report.phase],
      ["Prioridad", report.priorityName],
      ["Pila", report.stackText],
      ["Ventana", report.windowText || "—"]
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = label;
      const span = document.createElement("span");
      span.textContent = value;
      item.append(strong, span);
      facts.appendChild(item);
    });

    const notes = document.createElement("ul");
    notes.className = "engine-notes";
    report.notes.forEach((note) => {
      const item = document.createElement("li");
      item.textContent = note;
      notes.appendChild(item);
    });

    el.gameEnginePanel.append(head, facts, notes);
  }

  function renderStartScreen() {
    el.gameModeSelect.value = state.game.mode || "free_for_all";
    el.powerLevelSelect.value = String(state.game.powerLevel || "7");
    el.opponentDifficultySelect.value = state.game.opponentDifficulty || "balanced";
    renderOpponentNameRows();
    renderStartDeckRows();
  }

  function renderOpponentNameRows() {
    el.opponentNameRows.textContent = "";
    state.players.filter((player) => player.id !== "user").forEach((player) => {
      const row = document.createElement("label");
      row.className = "name-row";
      const span = document.createElement("span");
      span.textContent = player.id.replace("opponent_", "Rival ").toUpperCase();
      const input = document.createElement("input");
      input.value = player.name;
      input.dataset.player = player.id;
      input.dataset.field = "name";
      input.placeholder = "Nombre del rival";
      row.append(span, input);
      el.opponentNameRows.appendChild(row);
    });
  }

  function renderStartDeckRows() {
    el.startDeckRows.textContent = "";
    state.players.forEach((player) => {
      const row = document.createElement("div");
      row.className = "start-deck-row";
      const info = document.createElement("div");
      info.className = "start-deck-info";
      const title = document.createElement("strong");
      title.textContent = player.name;
      const details = document.createElement("span");
      const handText = player.id === "user" ? player.hand.length + " en mano" : player.handCount + " en mano";
      details.textContent = player.deckLoaded
        ? (player.deckName || "Mazo cargado") + " | " + handText
        : "Sin mazo cargado";
      info.append(title, details);

      const actions = document.createElement("div");
      actions.className = "start-deck-actions";
      actions.appendChild(actionButton("Cargar mazo", "loadDeck", player.id, null, null, "small"));
      if (player.deckLoaded && !player.handCount && !player.hand.length) {
        actions.appendChild(actionButton("Mano inicial", "drawSeven", player.id, null, null, "small"));
      }
      if (player.deckLoaded && (player.handCount || player.hand.length)) {
        actions.appendChild(actionButton("Mulligan", "mulligan", player.id, null, null, "small"));
      }
      row.append(info, actions);
      el.startDeckRows.appendChild(row);
    });
  }

  function renderBoard() {
    el.playerGrid.textContent = "";
    state.players.forEach((player) => {
      el.playerGrid.appendChild(playerCard(player));
    });
  }

  function playerCard(player) {
    const root = document.createElement("article");
    root.className = "player-card";
    if (player.id === state.game.activePlayerId) root.classList.add("is-active");
    if (player.id === state.game.priorityPlayerId) root.classList.add("has-priority");

    const head = document.createElement("div");
    head.className = "player-head";

    const title = document.createElement("div");
    title.className = "player-title";
    const name = document.createElement("strong");
    name.textContent = player.name;
    const commander = document.createElement("div");
    commander.className = "commander";
    commander.textContent = player.commander || "Comandante pendiente";
    title.append(name, commander, playerBadges(player));

    const lifeBox = document.createElement("div");
    lifeBox.className = "life-box";
    lifeBox.append(
      actionButton("-", "lifeDown", player.id, null, null, "small"),
      span("life", String(player.life)),
      actionButton("+", "lifeUp", player.id, null, null, "small")
    );

    head.append(title, lifeBox);
    if (player.commanderDamage && Object.keys(player.commanderDamage).length) {
      const cdBox = document.createElement("div");
      cdBox.className = "commander-damage-box";
      Object.entries(player.commanderDamage).forEach(([src, dmg]) => {
        const entry = document.createElement("span");
        entry.className = "commander-damage-entry" + (dmg >= 21 ? " lethal" : "");
        entry.textContent = src.split(",")[0] + ": " + dmg;
        cdBox.appendChild(entry);
      });
      head.appendChild(cdBox);
    }
    root.appendChild(head);

    const stats = document.createElement("div");
    stats.className = "player-stats";
    stats.append(
      statBox("Mana abierto", player.manaOpen || "nada", "editMana", player.id)
    );
    root.appendChild(stats);

    root.appendChild(playerControls(player));

    const zones = document.createElement("div");
    zones.className = "zone-grid";
    if (player.id === "user") {
      zones.appendChild(zoneBlock(player, "hand", "Mano"));
    } else {
      zones.appendChild(hiddenHandBlock(player));
    }
    zones.appendChild(zoneBlock(player, "battlefield", "Campo"));
    zones.appendChild(zoneBlock(player, "graveyard", "Cementerio"));
    zones.appendChild(zoneBlock(player, "exile", "Exilio"));
    zones.appendChild(zoneBlock(player, "commandZone", "Mando"));
    root.appendChild(zones);
    return root;
  }

  function playerControls(player) {
    const controls = document.createElement("div");
    controls.className = "player-controls";
    controls.append(
      actionButton("Cargar mazo", "loadDeck", player.id, null, null, "small"),
      actionButton("Barajar", "shuffleLibrary", player.id, null, null, "small"),
      actionButton("Robar", "drawOne", player.id, null, null, "small"),
      actionButton("Robar 7", "drawSeven", player.id, null, null, "small"),
      actionButton("Mulligan", "mulligan", player.id, null, null, "small")
    );
    const deckInfo = document.createElement("span");
    deckInfo.className = "deck-info";
    deckInfo.textContent = player.deckLoaded ? (player.deckName || "Mazo cargado") : "Sin mazo cargado";
    controls.appendChild(deckInfo);
    return controls;
  }

  function playerBadges(player) {
    const badges = document.createElement("div");
    badges.className = "player-badges";
    if (player.id === state.game.activePlayerId) {
      const active = document.createElement("span");
      active.textContent = "Activo";
      badges.appendChild(active);
    }
    if (player.id === state.game.priorityPlayerId) {
      const priority = document.createElement("span");
      priority.textContent = "Prioridad";
      badges.appendChild(priority);
    }
    return badges;
  }

  function span(className, text) {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = text;
    return node;
  }

  function statBox(label, value, action, playerId) {
    const box = document.createElement("button");
    box.className = "stat";
    box.type = "button";
    if (action) {
      box.dataset.action = action;
      box.dataset.player = playerId;
    }
    const b = document.createElement("b");
    b.textContent = label;
    const text = document.createElement("span");
    text.textContent = value;
    box.append(b, text);
    return box;
  }

  function hiddenHandBlock(player) {
    const block = document.createElement("section");
    block.className = "zone zone-hand";
    const head = document.createElement("div");
    head.className = "zone-head";
    const h = document.createElement("h3");
    h.textContent = "Mano oculta";
    const edit = actionButton("Editar", "setHandCount", player.id, null, null, "small");
    head.append(h, edit);
    const empty = document.createElement("div");
    empty.className = "hidden-hand";
    const shown = Math.min(player.handCount, 7);
    for (let index = 0; index < shown; index += 1) {
      const back = document.createElement("div");
      back.className = "card-back";
      back.style.setProperty("--fan", String(index));
      empty.appendChild(back);
    }
    const count = document.createElement("div");
    count.className = "hidden-count";
    count.textContent = player.handCount + " cartas";
    empty.appendChild(count);
    block.append(head, empty);
    return block;
  }

  function zoneBlock(player, zone, label) {
    const block = document.createElement("section");
    block.className = "zone zone-" + zone;

    const head = document.createElement("div");
    head.className = "zone-head";
    const h = document.createElement("h3");
    const count = zone === "hand" ? player.hand.length : player[zone].length;
    h.textContent = label + " (" + count + ")";
    head.append(h, actionButton("Añadir", "addCard", player.id, zone, null, "small"));
    block.appendChild(head);

    const list = document.createElement("ul");
    list.className = "zone-list card-gallery";
    const items = zone === "hand" ? player.hand : player[zone];
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "vacio";
      list.appendChild(empty);
    } else {
      items.forEach((item, index) => {
        list.appendChild(zoneRow(player, zone, item, index));
      });
    }
    list.addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; list.classList.add("drag-over"); });
    list.addEventListener("dragleave", (e) => { if (!list.contains(e.relatedTarget)) list.classList.remove("drag-over"); });
    list.addEventListener("drop", (e) => {
      e.preventDefault();
      list.classList.remove("drag-over");
      try {
        const data = JSON.parse(e.dataTransfer.getData("text/plain"));
        dropCard(data.playerId, data.zone, data.index, player.id, zone);
      } catch (_) {}
    });
    block.appendChild(list);
    return block;
  }

  function zoneRow(player, zone, item, index) {
    const row = document.createElement("li");
    row.className = "card-slot";
    const cardData = zone === "hand" ? card(item) : normalizeCard(item);
    row.appendChild(miniCard(player, zone, cardData, index));
    return row;
  }

  function miniCard(player, zone, cardData, index) {
    const actions = document.createElement("div");
    actions.className = "mini-actions";

    if (zone === "hand") {
      const editActions = cardEditMenu();
      editActions.append(
        actionButton("Pila", "playFromHand", player.id, zone, index, "small"),
        actionButton("Campo", "handToBattlefield", player.id, zone, index, "small"),
        actionButton("Descartar", "handToGraveyard", player.id, zone, index, "small"),
        actionButton("Fondo", "handToBottom", player.id, zone, index, "small")
      );
      actions.appendChild(editActions);
    } else {
      const playActions = document.createElement("div");
      playActions.className = "card-play-actions";
      if (zone === "battlefield") {
        if (canActivateCard(cardData)) playActions.append(actionButton("Activar", "activateAbility", player.id, zone, index, "small primary"));
        playActions.append(actionButton(cardData.tapped ? "Enderezar" : "Girar", "toggleTap", player.id, zone, index, "small"));
      }
      if (playActions.childNodes.length) actions.appendChild(playActions);
      const editActions = document.createElement("div");
      editActions.className = "card-edit-actions";
      if (zone === "battlefield") {
        editActions.append(
          actionButton("+1", "counterUp", player.id, zone, index, "small"),
          actionButton("-1", "counterDown", player.id, zone, index, "small")
        );
      }
      if (zone !== "graveyard") editActions.append(actionButton("Cementerio", "moveToGraveyard", player.id, zone, index, "small"));
      if (zone !== "exile") editActions.append(actionButton("Exilio", "moveToExile", player.id, zone, index, "small"));
      editActions.append(actionButton("Quitar", "removeCard", player.id, zone, index, "small danger"));
      if (editActions.childNodes.length) {
        const menu = cardEditMenu();
        menu.append(...Array.from(editActions.childNodes));
        actions.appendChild(menu);
      }
    }
    const visual = buildCardVisual(cardData, {
      tone: zoneTone(zone),
      extraClass: isCardMenuOpen(player.id, zone, index) ? "context-open" : "",
      tabIndex: 0,
      title: "Detalle de " + cardData.name,
      tapped: cardData.tapped,
      dataset: { cardName: cardData.name, player: player.id, zone: zone, index: index },
      metaText: cardData.counters ? (cardData.counters > 0 ? "+" : "") + cardData.counters + " " + (cardData.counterType || "+1/+1") : "",
      expansion: cardExpansion(cardData, { zone: zoneLabel(zone), player: player.name }),
      actions: actions
    });
    visual.draggable = true;
    visual.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", JSON.stringify({ playerId: player.id, zone, index }));
      e.dataTransfer.effectAllowed = "move";
      setTimeout(() => visual.classList.add("dragging"), 0);
    });
    visual.addEventListener("dragend", () => visual.classList.remove("dragging"));
    return visual;
  }

  const zoneLabel = window.MagicCardUi.zoneLabel;
  const zoneTone = window.MagicCardUi.zoneTone;
  const cardInitials = window.MagicCardUi.cardInitials;
  const actionButton = window.MagicCardUi.actionButton;
  const buildCardVisual = window.MagicCardUi.buildCardVisual;

  function cardExpansion(cardData, context) {
    return window.MagicCardUi.cardExpansion(cardData, context, { hydrateCardData, parseTypeLine });
  }

  function isCardMenuOpen(playerId, zone, index) {
    const menu = state.ui && state.ui.cardMenu;
    return Boolean(menu && menu.playerId === playerId && menu.zone === zone && Number(menu.index) === Number(index));
  }

  function openCardMenu(cardNode) {
    state.ui.cardMenu = {
      playerId: cardNode.dataset.player,
      zone: cardNode.dataset.zone,
      index: Number(cardNode.dataset.index)
    };
    render();
  }

  function closeCardMenu() {
    if (!state.ui.cardMenu) return;
    state.ui.cardMenu = null;
    render();
  }

  function cardEditMenu() {
    const details = document.createElement("details");
    details.className = "card-edit-actions";
    const summary = document.createElement("summary");
    summary.textContent = "Editar";
    details.appendChild(summary);
    return details;
  }

  function canActivateCard(cardData) {
    const data = hydrateCardData(cardData);
    const oracle = String(data.oracle_text || "");
    return oracle.includes(":") && !oracle.toLowerCase().includes("http") && !window.MagicCardRules.hasManaAbility(data);
  }

  function isFetchlandAbility(cardData) {
    const oracle = String(hydrateCardData(cardData).oracle_text || "").toLowerCase();
    return oracle.includes("pay 1 life") && oracle.includes("sacrifice") && oracle.includes("search your library") && oracle.includes("shuffle");
  }

  function primaryCardAction(cardNode) {
    const player = playerById(cardNode.dataset.player);
    const zone = cardNode.dataset.zone;
    const index = Number(cardNode.dataset.index);
    if (!player || !player[zone] || !player[zone][index]) return;
    const data = hydrateCardData(zone === "hand" ? player[zone][index] : player[zone][index]);
    if (zone === "battlefield" && canActivateCard(data)) {
      actionMap.activateAbility(player, zone, index);
      return;
    }
    if (zone === "battlefield") {
      actionMap.toggleTap(player, zone, index);
    }
  }

  function renderStack() {
    el.stackList.textContent = "";
    if (!state.game.stack.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "pila vacia";
      el.stackList.appendChild(empty);
      return;
    }
    state.game.stack.slice().reverse().forEach((entry, visibleIndex) => {
      const originalIndex = state.game.stack.length - 1 - visibleIndex;
      const row = document.createElement("li");
      row.className = "card-slot";
      const cardData = hydrateCardData(entry.card);
      cardData.stack_target = entry.target || "";
      const actions = document.createElement("div");
      actions.className = "mini-actions";
      actions.appendChild(actionButton("Quitar", "removeStack", null, null, originalIndex, "small danger"));
      const visual = buildCardVisual(cardData, {
        tone: "tone-stack",
        extraClass: "stack-card",
        tabIndex: 0,
        title: "Detalle de " + entry.card,
        dataset: { cardName: entry.card, stackIndex: originalIndex },
        expansion: cardExpansion(cardData, { zone: "Pila", player: playerName(entry.controllerId) }),
        actions: actions
      });
      row.appendChild(visual);
      el.stackList.appendChild(row);
    });
  }

  function renderSeenCards() {
    el.seenCards.textContent = "";
    if (!state.cardsSeen.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "sin cartas registradas";
      el.seenCards.appendChild(empty);
      return;
    }
    state.cardsSeen.forEach((entry) => {
      const item = document.createElement("div");
      item.className = "seen-card";
      const link = document.createElement("a");
      link.href = entry.scryfall_url || scryfallUrl(entry.name);
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = entry.name;
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = [entry.first_seen, entry.first_seen_zone, (entry.seen_from || []).join(", ")].filter(Boolean).join(" - ");
      item.append(link, meta);
      el.seenCards.appendChild(item);
    });
  }

  function renderLog() {
    el.logList.textContent = "";
    state.log.forEach((entry) => {
      const item = document.createElement("div");
      item.className = "log-item";
      const text = document.createElement("div");
      text.textContent = entry.text;
      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = entry.time;
      item.append(text, meta);
      el.logList.appendChild(item);
    });
  }

  // --- Alternative Cost Modal Functions ---
  
  function showAlternativeCostModal(cardData, zone, index, callback) {
    const alternatives = window.MagicCardRules.detectAlternativeCosts(cardData);
    if (!alternatives.length) {
      // No hay costes alternativos, ejecutar callback directamente
      callback({ mode: "normal", selectedCosts: [] });
      return;
    }

    pendingCastAction = { cardData, zone, index, callback };
    
    // Configurar el modal
    el.alternativeCostTitle.textContent = "Costes alternativos para " + (cardData.name || "Carta");
    el.alternativeCostSummary.textContent = "Selecciona los costes adicionales que quieres pagar:";
    
    // Limpiar opciones anteriores
    el.alternativeCostOptions.textContent = "";
    
    // Crear opciones para cada coste alternativo
    alternatives.forEach((alt, altIndex) => {
      const option = document.createElement("div");
      option.className = "alternative-cost-option";
      option.dataset.altIndex = altIndex;
      
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = "alt-cost-" + altIndex;
      
      const content = document.createElement("div");
      content.className = "alternative-cost-option-content";
      
      const title = document.createElement("div");
      title.className = "alternative-cost-option-title";
      title.textContent = alt.kind.charAt(0).toUpperCase() + alt.kind.slice(1);
      
      const cost = document.createElement("div");
      cost.className = "alternative-cost-option-cost";
      cost.textContent = alt.cost || "{0}";
      
      const description = document.createElement("div");
      description.className = "alternative-cost-option-description";
      description.textContent = getAlternativeCostDescription(alt.kind);
      
      content.append(title, cost, description);
      option.append(checkbox, content);
      
      // Event listener para selección
      option.addEventListener("click", (e) => {
        if (e.target.type !== "checkbox") {
          checkbox.checked = !checkbox.checked;
        }
        option.classList.toggle("selected", checkbox.checked);
      });
      
      el.alternativeCostOptions.appendChild(option);
    });
    
    // Mostrar el modal
    el.alternativeCostModal.hidden = false;
  }

  function getAlternativeCostDescription(kind) {
    const descriptions = {
      "kicker": "Paga este coste adicional para mejorar el efecto del hechizo.",
      "flashback": "Paga este coste para lanzar esta carta desde tu cementerio. Se exilia al resolver.",
      "escape": "Paga este coste para lanzar esta carta desde tu cementerio. Se exilia al resolver.",
      "disturb": "Paga este coste para lanzar esta carta desde tu cementerio por su coste de disturb.",
      "buyback": "Paga este coste adicional para que esta carta regrese a tu mano en lugar de al cementerio.",
      "overload": "Paga este coste en lugar del coste de mana para afectar a todos los objetivos válidos.",
      "entwine": "Paga este coste adicional para obtener ambos modos de un hechizo con elección.",
      "additional": "Coste adicional requerido para lanzar este hechizo."
    };
    return descriptions[kind] || "Coste alternativo.";
  }

  function hideAlternativeCostModal() {
    el.alternativeCostModal.hidden = true;
    pendingCastAction = null;
  }

  function applyAlternativeCosts() {
    if (!pendingCastAction) return;
    
    const selectedCosts = [];
    const options = el.alternativeCostOptions.querySelectorAll(".alternative-cost-option");
    
    options.forEach((option) => {
      const checkbox = option.querySelector("input[type='checkbox']");
      if (checkbox.checked) {
        const altIndex = parseInt(option.dataset.altIndex);
        const alternatives = window.MagicCardRules.detectAlternativeCosts(pendingCastAction.cardData);
        if (alternatives[altIndex]) {
          selectedCosts.push(alternatives[altIndex]);
        }
      }
    });
    
    // Determinar el modo de lanzamiento
    let mode = "normal";
    if (selectedCosts.length === 1) {
      mode = selectedCosts[0].kind;
    } else if (selectedCosts.length > 1) {
      // Si hay múltiples costes, usar el primero como modo principal
      mode = selectedCosts[0].kind;
    }
    
    // Ejecutar callback con los costes seleccionados
    pendingCastAction.callback({ mode, selectedCosts });
    hideAlternativeCostModal();
  }

  function renderLibrarySearch() {
    return window.MagicLibrarySearch.render(librarySearchContext());
  }

  function completeLibrarySearch(libraryIndex) {
    return window.MagicLibrarySearch.complete(libraryIndex, librarySearchContext());
  }

  function cancelLibrarySearch(shuffleOnly) {
    return window.MagicLibrarySearch.cancel(shuffleOnly, librarySearchContext());
  }

  function librarySearchContext() {
    return { state, el, playerById, hydrateCardData, card, registerSeen, stamp, shuffleCards, cardInitials, cardExpansion, playerName, buildCardVisual };
  }

  function mutate(callback) {
    callback();
    persistLocal();
    render();
    scheduleRivalTurn();
  }

  // --- Auto-rival AI ---

  let rivalRunning = false;
  let rivalIterations = 0;

  function shouldAutoRival() {
    if (state.game.status !== "in_progress") return false;
    if (!state.game.priorityPlayerId || state.game.priorityPlayerId === "user") return false;
    if (state.ui.librarySearch) return false;
    return true;
  }

  function scheduleRivalTurn() {
    if (rivalRunning || !shouldAutoRival()) return;
    if (state.game.priorityPlayerId === "user") { rivalIterations = 0; return; }
    rivalRunning = true;
    setTimeout(runRivalTurn, 350);
  }

  function runRivalTurn() {
    if (!shouldAutoRival()) { rivalRunning = false; rivalIterations = 0; return; }
    if (rivalIterations >= window.MagicAiRival.MAX_CONSECUTIVE) {
      rivalRunning = false;
      rivalIterations = 0;
      mutate(() => {
        state.log.unshift({ time: stamp(), text: "IA rival alcanzó límite de acciones; prioridad forzada al jugador activo." });
        state.game.priorityPlayerId = state.game.activePlayerId;
      });
      return;
    }
    rivalIterations += 1;
    setStatus("IA rival pensando...");
    window.MagicAiRival.decide(state, { phases, hydrateCardData })
      .then(function (commands) {
        rivalRunning = false;
        if (!commands || !commands.length) return;
        const json = JSON.stringify(Array.isArray(commands) ? commands : [commands]);
        mutate(() => applyCodexCommands(json));
      })
      .catch(function (err) {
        rivalRunning = false;
        setStatus("Error IA rival: " + err.message);
      });
  }

  document.addEventListener("click", (event) => {
    const libraryChoice = event.target.closest(".library-search-choice");
    if (libraryChoice) {
      mutate(() => completeLibrarySearch(Number(libraryChoice.dataset.libraryIndex)));
      return;
    }
    if (event.target.closest("[data-library-search-cancel]")) {
      mutate(() => cancelLibrarySearch(false));
      return;
    }
    const button = event.target.closest("button");
    if (button) {
      if (button.dataset.engineAction) {
        handleEngineAction(button.dataset.engineAction);
        return;
      }
      const action = button.dataset.action;
        if (action) handleAction(button);
      }
    const cardNode = event.target.closest(".mtg-card");
    if (!cardNode) closeCardMenu();
  });

  document.addEventListener("contextmenu", (event) => {
    const cardNode = event.target.closest(".mtg-card");
    if (!cardNode || !cardNode.dataset.player || !cardNode.dataset.zone) return;
    event.preventDefault();
    openCardMenu(cardNode);
  });

  document.addEventListener("dblclick", (event) => {
    const cardNode = event.target.closest(".mtg-card");
    if (!cardNode || !cardNode.dataset.player || !cardNode.dataset.zone) return;
    if (event.target.closest("button, summary, a")) return;
    event.preventDefault();
    primaryCardAction(cardNode);
  });

  function handleEngineAction(action) {
    if (action.startsWith("engineCastZone:")) {
      const parts = action.split(":");
      const zone = parts[1];
      const index = Number(parts[2]);
      const mode = parts[3] || "normal";
      
      // Obtener datos de la carta para verificar costes alternativos
      const user = playerById("user");
      if (user && user[zone] && user[zone][index]) {
        const cardData = hydrateCardData(user[zone][index]);
        
        // Mostrar modal de costes alternativos
        showAlternativeCostModal(cardData, zone, index, (result) => {
          mutate(() => {
            castFromZone(zone, index, result.mode);
          });
        });
      }
      return;
    }
    
    mutate(() => {
      if (action.startsWith("enginePlayLand:")) playLandFromHand(Number(action.split(":")[1]));
      if (action.startsWith("engineCastHand:")) castFromHand(Number(action.split(":")[1]));
      if (action.startsWith("engineActivateZone:")) {
        const parts = action.split(":");
        activateFromZone(parts[1], Number(parts[2]), parts[3] || "ability");
      }
      if (action === "engineStart") beginGame();
      if (action === "engineAdvancePhase") advancePhase();
      if (action === "enginePassPriority") passPriority();
      if (action === "engineResolveTop") resolveTopStackAuto();
      if (action === "engineDrawTurn") drawTurnCard();
    });
  }

  function handleAction(button) {
    const player = button.dataset.player ? playerById(button.dataset.player) : null;
    const zone = button.dataset.zone;
    const index = button.dataset.index === undefined ? null : Number(button.dataset.index);

    if (actionMap[button.dataset.action]) {
      actionMap[button.dataset.action](player, zone, index);
    }
  }

  const actionMap = {
    loadDeck(player) {
      pendingDeckPlayerId = player.id;
      el.deckLoadTitle.textContent = "Cargar mazo — " + player.name;
      el.deckLoadTextarea.value = "";
      const existingCmdr = player.commander && player.commander !== "pendiente" ? player.commander : "";
      el.deckLoadCommanderInput.value = existingCmdr;
      el.deckLoadModal.hidden = false;
      el.deckLoadTextarea.focus();
    },
    shuffleLibrary(player) {
      mutate(() => {
        player.library = shuffleCards(player.library);
        player.libraryCount = player.library.length;
        state.log.unshift({ time: stamp(), text: player.name + " baraja su biblioteca." });
      });
    },
    drawOne(player) {
      mutate(() => drawCards(player, 1));
    },
    drawSeven(player) {
      mutate(() => drawCards(player, 7));
    },
    mulligan(player) {
      mutate(() => {
        player.library.push(...player.hand);
        player.hand = [];
        player.handCount = 0;
        player.mulligans += 1;
        player.library = shuffleCards(player.library);
        player.libraryCount = player.library.length;
        drawCards(player, 7);
        state.log.unshift({
          time: stamp(),
          text: player.name + " hace mulligan " + player.mulligans + ". Debe poner " + player.mulligans + " carta" + (player.mulligans === 1 ? "" : "s") + " en el fondo."
        });
      });
    },
    libraryInfo(player) {
      setStatus(player.name + " - Biblioteca: " + (player.library.length || player.libraryCount || 0) + " cartas. " + (player.deckName || ""));
    },
    lifeUp(player) {
      mutate(() => player.life += 1);
    },
    lifeDown(player) {
      mutate(() => player.life -= 1);
    },
    counterUp(player, zone, index) {
      mutate(() => {
        const card = player[zone] && player[zone][index];
        if (card) card.counters = (card.counters || 0) + 1;
      });
    },
    counterDown(player, zone, index) {
      mutate(() => {
        const card = player[zone] && player[zone][index];
        if (card && card.counters > 0) card.counters -= 1;
      });
    },
    editMana(player) {
      const value = promptText("Mana abierto de " + player.name, player.manaOpen || "");
      if (value === null) return;
      mutate(() => {
        player.manaOpen = value;
        state.log.unshift({ time: stamp(), text: player.name + " mana abierto: " + (value || "nada") });
      });
    },
    setHandCount(player) {
      const value = promptText("Cartas en mano de " + player.name, String(player.handCount));
      if (value === null) return;
      const number = Number(value);
      if (!Number.isFinite(number)) return;
      mutate(() => player.handCount = Math.max(0, number));
    },
    addCard(player, zone) {
      const value = promptText("Nombre completo de la carta", "");
      if (!value) return;
      mutate(() => {
        if (zone === "hand") {
          player.hand.push(value);
          player.handCount = player.hand.length;
        } else {
          player[zone].push(card(value));
        }
        registerSeen(value, player.name, zone, "");
        state.log.unshift({ time: stamp(), text: value + " se añade a " + zone + " de " + player.name + "." });
      });
    },
    removeCard(player, zone, index) {
      mutate(() => {
        if (zone === "hand") {
          player.hand.splice(index, 1);
          player.handCount = player.hand.length;
        } else {
          player[zone].splice(index, 1);
        }
      });
    },
    activateAbility(player, zone, index) {
      if (!player || !player[zone] || !player[zone][index]) return;
      const source = player[zone][index];
      const data = hydrateCardData(source);
      if (isFetchlandAbility(data) && zone === "battlefield") {
        mutate(() => {
          const removed = player[zone].splice(index, 1)[0];
          const permanent = normalizeCard(removed);
          permanent.tapped = true;
          player.life -= 1;
          player.graveyard.push(permanent);
          pushToStack({
            id: cryptoId(),
            controllerId: player.id,
            card: "Habilidad de " + data.name,
            target: "",
            sourceCard: data.name,
            sourceZone: zone,
            abilityMode: "fetchland"
          });
          registerSeen(data.name, player.name, "stack", "Fetchland activada: paga 1 vida y se sacrifica.");
          state.log.unshift({ time: stamp(), text: player.name + " activa " + data.name + ": paga 1 vida y la sacrifica." });
        });
        return;
      }
      const target = promptTargetText("Objetivo o nota para habilidad de " + data.name, data);
      mutate(() => {
        pushToStack({
          id: cryptoId(),
          controllerId: player.id,
          card: "Habilidad de " + data.name,
          target: target || "",
          sourceCard: data.name,
          sourceZone: zone,
          abilityMode: "ability"
        });
        registerSeen(data.name, player.name, "stack", "Habilidad activada desde " + zone + ".");
        state.log.unshift({ time: stamp(), text: player.name + " activa habilidad de " + data.name + "." });
      });
    },
    toggleTap(player, zone, index) {
      mutate(() => {
        const c = player[zone][index];
        const wasTapped = c.tapped;
        c.tapped = !c.tapped;
        // Si se está tapando (no destapando), detectar producción de mana
        if (!wasTapped && c.tapped && zone === "battlefield") {
          const data = hydrateCardData(c.name || c);
          const mana = landManaProduction(data);
          if (mana) {
            player.manaOpen = (player.manaOpen || "") + mana;
            state.log.unshift({ time: stamp(), text: player.name + " tapa " + c.name + " → +" + mana + " (pool: " + player.manaOpen + ")." });
          }
        }
      });
    },
    playFromHand(player, zone, index) {
      const name = player.hand[index];
      if (!name) return;
      const data = hydrateCardData(name);
      const cost = castCostForPlayer(player, data, "hand", "normal");
      let shouldDeduct = false;
      let xValue = 0;
      if (cost) {
        const parts = window.MagicCardRules.parseCostSymbols(cost);
        if (parts.hasX) xValue = promptXValue(name);
        const canPay = checkManaCost(player, cost, xValue);
        if (!canPay) {
          const proceed = window.confirm(name + " cuesta " + cost + (xValue ? " (X=" + xValue + ")" : "") + "\nPool actual: " + (player.manaOpen || "vacío") + "\nNo tienes suficiente mana. ¿Continuar de todas formas?");
          if (!proceed) return;
        } else {
          shouldDeduct = true;
        }
      }
      const target = promptTargetText("Objetivo o nota para " + name + (cost ? " (" + cost + (xValue ? " X=" + xValue : "") + ")" : ""), data);
      mutate(() => {
        if (shouldDeduct) deductManaCost(player, cost, xValue);
        player.hand.splice(index, 1);
        player.handCount = player.hand.length;
        pushToStack({ id: cryptoId(), controllerId: player.id, card: name, target: target || "", xValue: xValue });
        registerSeen(name, player.name, "stack", "");
        state.log.unshift({ time: stamp(), text: player.name + " lanza " + name + (cost ? " (" + cost + ")" : "") + "." });
      });
    },
    handToBattlefield(player, zone, index) {
      mutate(() => {
        const name = player.hand.splice(index, 1)[0];
        player.handCount = player.hand.length;
        player.battlefield.push(card(name));
        registerSeen(name, player.name, "battlefield", "");
      });
    },
    handToGraveyard(player, zone, index) {
      mutate(() => {
        const name = player.hand.splice(index, 1)[0];
        player.handCount = player.hand.length;
        player.graveyard.push(card(name));
        registerSeen(name, player.name, "graveyard", "");
      });
    },
    handToBottom(player, zone, index) {
      mutate(() => {
        const name = player.hand.splice(index, 1)[0];
        player.handCount = player.hand.length;
        player.library.push(name);
        player.libraryCount = player.library.length;
        state.log.unshift({ time: stamp(), text: player.name + " pone una carta en el fondo de su biblioteca: " + name + "." });
      });
    },
    moveToGraveyard(player, zone, index) {
      moveCard(player, zone, "graveyard", index);
    },
    moveToExile(player, zone, index) {
      moveCard(player, zone, "exile", index);
    },
    removeStack(_player, _zone, index) {
      mutate(() => state.game.stack.splice(index, 1));
    }
  };

  function moveCard(player, fromZone, toZone, index) {
    mutate(() => {
      const moving = player[fromZone].splice(index, 1)[0];
      if (!moving) return;
      moving.tapped = false;
      player[toZone].push(moving);
      registerSeen(moving.name, player.name, toZone, "");
      state.log.unshift({ time: stamp(), text: moving.name + " pasa de " + fromZone + " a " + toZone + " de " + player.name + "." });
    });
  }

  function dropCard(fromPlayerId, fromZone, fromIndex, _toPlayerId, toZone) {
    if (fromZone === toZone) return;
    const fromPlayer = playerById(fromPlayerId);
    if (!fromPlayer) return;
    if (fromZone === "hand") {
      if (toZone === "battlefield") return actionMap.handToBattlefield(fromPlayer, "hand", fromIndex);
      if (toZone === "graveyard")  return actionMap.handToGraveyard(fromPlayer, "hand", fromIndex);
      if (toZone === "exile") return mutate(() => {
        const name = fromPlayer.hand.splice(fromIndex, 1)[0];
        fromPlayer.handCount = fromPlayer.hand.length;
        fromPlayer.exile.push(card(name));
        registerSeen(name, fromPlayer.name, "exile", "");
        state.log.unshift({ time: stamp(), text: fromPlayer.name + " exilia " + name + " desde la mano." });
      });
      return;
    }
    if (toZone === "hand") {
      mutate(() => {
        const moving = fromPlayer[fromZone].splice(fromIndex, 1)[0];
        if (!moving) return;
        const name = moving.name || String(moving);
        fromPlayer.hand.push(name);
        fromPlayer.handCount = fromPlayer.hand.length;
        registerSeen(name, fromPlayer.name, "hand", "");
        state.log.unshift({ time: stamp(), text: name + " vuelve a la mano de " + fromPlayer.name + "." });
      });
      return;
    }
    moveCard(fromPlayer, fromZone, toZone, fromIndex);
  }

  document.getElementById("nextTurnBtn").addEventListener("click", () => {
    mutate(() => advancePhase());
  });

  document.getElementById("passPriorityBtn").addEventListener("click", () => {
    mutate(() => passPriority());
  });

  document.getElementById("editModeBtn").addEventListener("click", () => {
    mutate(() => {
      state.ui.editMode = !state.ui.editMode;
      state.log.unshift({
        time: stamp(),
        text: state.ui.editMode ? "Modo edicion activado." : "Modo partida activado."
      });
    });
  });

  document.getElementById("startGameMainBtn").addEventListener("click", () => {
    mutate(() => beginGame());
  });

  document.getElementById("randomOpponentsBtn").addEventListener("click", () => {
    mutate(() => randomizeOpponentNames());
  });

  [el.gameModeSelect, el.powerLevelSelect, el.opponentDifficultySelect].forEach((select) => {
    select.addEventListener("change", () => {
      mutate(() => syncStartControlsToState());
    });
  });

  el.opponentNameRows.addEventListener("input", (event) => {
    const input = event.target.closest("input[data-player][data-field='name']");
    if (!input) return;
    const player = playerById(input.dataset.player);
    if (!player) return;
    player.name = input.value.trim() || player.name;
    persistLocal();
    renderSelectors();
    renderBoard();
  });

  document.getElementById("copyCodexPacketBtn").addEventListener("click", async () => {
    const isAiPrompt = shouldCopyAiStylePrompt();
    const packet = isAiPrompt ? aiStylePrompt() : compactPacket();
    try {
      await navigator.clipboard.writeText(packet);
      setStatus(isAiPrompt ? "Prompt IA de rival copiado." : "Estado compacto copiado para Codex.");
    } catch (error) {
      downloadText(isAiPrompt ? "ai-style-prompt.md" : "codex-packet.md", packet);
      setStatus("No se pudo copiar; paquete descargado.");
    }
  });

  document.getElementById("applyCodexCommandsBtn").addEventListener("click", () => {
    const input = el.codexCommandInput.value.trim();
    if (!input) {
      setStatus("Pega ordenes JSON de Codex primero.");
      return;
    }
    try {
      mutate(() => applyCodexCommands(input));
      el.codexCommandInput.value = "";
      setStatus("Ordenes de Codex aplicadas.");
    } catch (error) {
      setStatus("Error aplicando ordenes: " + error.message);
    }
  });

  document.getElementById("addStackBtn").addEventListener("click", () => {
    const controllerName = promptText("Controlador", playerName(state.game.priorityPlayerId));
    if (!controllerName) return;
    const player = state.players.find((candidate) => candidate.name.toLowerCase() === controllerName.toLowerCase()) || playerById(state.game.priorityPlayerId);
    const name = promptText("Carta u objeto en pila", "");
    if (!name) return;
    const target = promptTargetText("Objetivo o nota", hydrateCardData(name));
    mutate(() => {
      pushToStack({ id: cryptoId(), controllerId: player.id, card: name, target: target || "" });
      registerSeen(name, player.name, "stack", "");
      state.log.unshift({ time: stamp(), text: name + " se añade a la pila." });
    });
  });

  document.getElementById("resolveStackBtn").addEventListener("click", () => {
    mutate(() => resolveTopStackAuto());
  });

  el.librarySearchCloseBtn.addEventListener("click", () => {
    mutate(() => cancelLibrarySearch(false));
  });

  el.librarySearchShuffleBtn.addEventListener("click", () => {
    mutate(() => cancelLibrarySearch(true));
  });

  // Alternative Cost Modal Event Listeners
  el.alternativeCostCloseBtn.addEventListener("click", () => {
    hideAlternativeCostModal();
  });

  el.alternativeCostCancelBtn.addEventListener("click", () => {
    if (pendingCastAction && pendingCastAction.callback) {
      // Ejecutar callback sin costes alternativos
      pendingCastAction.callback({ mode: "normal", selectedCosts: [] });
    }
    hideAlternativeCostModal();
  });

  el.alternativeCostApplyBtn.addEventListener("click", () => {
    applyAlternativeCosts();
  });

  // Cerrar al hacer clic en el backdrop
  el.alternativeCostModal.addEventListener("click", (e) => {
    if (e.target === el.alternativeCostModal || e.target.dataset.alternativeCostCancel === "true") {
      if (pendingCastAction && pendingCastAction.callback) {
        pendingCastAction.callback({ mode: "normal", selectedCosts: [] });
      }
      hideAlternativeCostModal();
    }
  });

  document.getElementById("addSeenBtn").addEventListener("click", () => {
    const name = promptText("Nombre completo de la carta", "");
    if (!name) return;
    const zone = promptText("Zona o motivo", "relevante");
    mutate(() => registerSeen(name, "Mesa", zone || "relevante", "Añadida manualmente."));
  });

  document.getElementById("addLogBtn").addEventListener("click", () => {
    const text = promptText("Nota de log", "");
    if (!text) return;
    addLog(text);
  });

  el.activePlayerSelect.addEventListener("change", () => {
    mutate(() => state.game.activePlayerId = el.activePlayerSelect.value);
  });

  el.prioritySelect.addEventListener("change", () => {
    mutate(() => state.game.priorityPlayerId = el.prioritySelect.value);
  });

  el.phaseSelect.addEventListener("change", () => {
    mutate(() => state.game.phase = el.phaseSelect.value);
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (!window.confirm("Reiniciar la mesa local?")) return;
    state = defaultState();
    persistLocal();
    render();
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    refreshCardEngineIndex();
    downloadJson("tabletop-state.json", state);
  });

  document.getElementById("codexPacketBtn").addEventListener("click", () => {
    downloadText("codex-packet.md", compactPacket());
    setStatus("Paquete compacto generado.");
  });

  document.getElementById("importBtn").addEventListener("click", () => {
    el.fileInput.click();
  });

  el.fileInput.addEventListener("change", async () => {
    const file = el.fileInput.files && el.fileInput.files[0];
    if (!file) return;
    const text = await file.text();
    state = normalizeState(JSON.parse(text));
    persistLocal();
    render();
    setStatus("Importado " + file.name);
    el.fileInput.value = "";
  });

  el.deckInput.addEventListener("change", async () => {
    const file = el.deckInput.files && el.deckInput.files[0];
    const player = pendingDeckPlayerId ? playerById(pendingDeckPlayerId) : null;
    pendingDeckPlayerId = null;
    if (!file || !player) return;
    const text = await file.text();
    const parsed = parseDecklist(text);
    mutate(() => applyDeckToPlayer(player, parsed, file.name));
    if (parsed.errors.length) setStatus("Mazo cargado con avisos: " + parsed.errors.length + " lineas ignoradas.");
    else setStatus("Mazo cargado: " + file.name);
    el.deckInput.value = "";
  });

  function closeDeckLoadModal() {
    el.deckLoadModal.hidden = true;
    pendingDeckPlayerId = null;
  }

  el.deckLoadCloseBtn.addEventListener("click", closeDeckLoadModal);
  el.deckLoadCancelBtn.addEventListener("click", closeDeckLoadModal);
  el.deckLoadBackdrop.addEventListener("click", closeDeckLoadModal);

  el.deckLoadFileBtn.addEventListener("click", () => {
    el.deckLoadModal.hidden = true;
    el.deckInput.click();
  });

  el.deckLoadApplyBtn.addEventListener("click", () => {
    const player = pendingDeckPlayerId ? playerById(pendingDeckPlayerId) : null;
    if (!player) { closeDeckLoadModal(); return; }
    const text = el.deckLoadTextarea.value;
    if (!text.trim()) { setStatus("El texto está vacío."); return; }
    const parsed = parseDecklist(text);
    const manualCmdr = el.deckLoadCommanderInput.value.trim();
    if (!parsed.commander && manualCmdr) parsed.commander = manualCmdr;
    mutate(() => applyDeckToPlayer(player, parsed, "texto pegado"));
    closeDeckLoadModal();
    if (parsed.errors.length) setStatus("Mazo cargado con avisos: " + parsed.errors.length + " lineas ignoradas.");
    else setStatus("Mazo cargado: " + (parsed.commander || "sin comandante") + ", " + parsed.deck.length + " cartas.");
  });

  document.getElementById("connectFolderBtn").addEventListener("click", async () => {
    if (!window.showDirectoryPicker) {
      setStatus("El navegador no permite conectar carpeta. Usa Importar/Exportar.");
      return;
    }
    try {
      folderHandle = await window.showDirectoryPicker({ mode: "readwrite" });
      await loadFromFolder();
      setStatus("Carpeta conectada. Guardado manual disponible.");
    } catch (error) {
      setStatus("Carpeta no conectada.");
    }
  });

  document.getElementById("saveProjectBtn").addEventListener("click", async () => {
    if (!folderHandle) {
      setStatus("Conecta una carpeta o usa Exportar.");
      return;
    }
    try {
      await saveToFolder();
      setStatus("Guardado con indice local de cartas.");
    } catch (error) {
      setStatus("No se pudo guardar en carpeta.");
    }
  });

  document.getElementById("syncProjectBtn").addEventListener("click", async () => {
    if (!folderHandle) {
      setStatus("Conecta la carpeta del proyecto primero.");
      return;
    }
    try {
      await loadFromFolder();
      setStatus("Estado sincronizado desde la carpeta.");
    } catch (error) {
      setStatus("No se pudo sincronizar desde carpeta.");
    }
  });

  async function loadFromFolder() {
    const tabletop = await tryReadJson(["work", "tabletop-state.json"]);
    if (tabletop) {
      state = normalizeState(tabletop);
    }
    const cardsSeen = await tryReadJson(["database", "cards-seen.json"]);
    if (cardsSeen && Array.isArray(cardsSeen.cards)) {
      state.cardsSeen = cardsSeen.cards;
    }
    const cardsCatalog = await tryReadJson(["database", "cards.json"]);
    if (cardsCatalog) {
      cardCatalog = normalizeCardCatalog(cardsCatalog);
      state.cardCatalog = cardCatalog;
    }
    const deckCards = await tryReadJson(["database", "deck-cards.json"]);
    if (deckCards && deckCards.decks) {
      state.deckCards = deckCards.decks;
    }
    const opponentProfiles = await tryReadJson(["database", "opponent-profiles.json"]);
    if (opponentProfiles) {
      state.opponentProfiles = opponentProfiles;
    }
    const userDeckText = await tryReadText(["decks", "user_lord_nazgul.txt"]);
    const user = playerById("user");
    if (userDeckText && user && !user.deckLoaded) {
      applyDeckToPlayer(user, parseDecklist(userDeckText), "user_lord_nazgul.txt");
    }
    persistLocal();
    render();
  }

  async function saveToFolder() {
    const cardIndex = refreshCardEngineIndex();
    await writeJson(["work", "tabletop-state.json"], state);
    await writeJson(["database", "cards.json"], {
      version: 1,
      updated: new Date().toISOString().slice(0, 10),
      source: "local-offline",
      policy: {
        no_network_from_work_app: true,
        images_are_local_only: true,
        missing_cards_use_proxy: true
      },
      cards: cardCatalog
    });
    await writeJson(["database", "deck-cards.json"], {
      version: 1,
      updated: new Date().toISOString().slice(0, 10),
      decks: state.deckCards || {}
    });
    if (cardIndex) {
      await writeJson(["database", "card-engine-index.json"], cardIndex);
    }
    await writeJson(["database", "cards-seen.json"], {
      version: 1,
      updated: new Date().toISOString().slice(0, 10),
      policy: {
        do_not_repeat_links_every_turn: true,
        use_full_card_names: true
      },
      cards: state.cardsSeen
    });
  }

  async function tryReadJson(pathParts) {
    try {
      const file = await getFileHandle(pathParts, false);
      const data = await file.getFile();
      return JSON.parse(await data.text());
    } catch (error) {
      return null;
    }
  }

  async function tryReadText(pathParts) {
    try {
      const file = await getFileHandle(pathParts, false);
      const data = await file.getFile();
      return data.text();
    } catch (error) {
      return null;
    }
  }

  async function writeJson(pathParts, value) {
    const file = await getFileHandle(pathParts, true);
    const writable = await file.createWritable();
    await writable.write(JSON.stringify(value, null, 2));
    await writable.close();
  }

  async function getFileHandle(pathParts, create) {
    let current = folderHandle;
    for (let index = 0; index < pathParts.length - 1; index += 1) {
      current = await current.getDirectoryHandle(pathParts[index], { create });
    }
    return current.getFileHandle(pathParts[pathParts.length - 1], { create });
  }

  function downloadJson(filename, value) {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function downloadText(filename, value) {
    const blob = new Blob([value], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  persistLocal();
  render();
}());
