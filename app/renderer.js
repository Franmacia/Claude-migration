(function() {
  "use strict";

  // Renderer - Maneja todo el renderizado del estado del juego a DOM
  function Renderer(elements, stateManager) {
    this.el = elements;
    this.stateManager = stateManager;
    this.renderCache = new Map(); // Cache para optimizar renders
  }

  Renderer.prototype.initialize = function() {
    // Suscribirse a cambios de estado
    this.stateManager.subscribe(() => this.render());
  };

  Renderer.prototype.render = function() {
    const state = this.stateManager.getState();
    const stateHash = this.getStateHash(state);
    
    // Si el estado no ha cambiado, no renderizar
    if (this.lastStateHash === stateHash) {
      return;
    }
    
    this.lastStateHash = stateHash;
    
    // Detectar qué partes del estado cambiaron
    const changes = this.detectChanges(this.lastState, state);
    this.lastState = JSON.parse(JSON.stringify(state)); // Deep clone
    
    // Renderizar solo las partes que cambiaron
    if (changes.gameStatus || changes.players) {
      this.renderStartScreen(state);
    }
    
    if (state.game.status === "in_progress") {
      if (changes.game || changes.players) {
        this.renderMatchStrip(state);
      }
      
      if (changes.game) {
        this.renderGameEngine(state);
      }
      
      if (changes.players) {
        this.renderPlayerGrid(state);
      }
      
      if (changes.game) {
        this.renderStack(state);
      }
      
      if (changes.cardsSeen) {
        this.renderSeenCards(state);
      }
      
      if (changes.log) {
        this.renderLog(state);
      }
    }
  };

  Renderer.prototype.renderStartScreen = function(state) {
    if (state.game.status === "in_progress") {
      this.el.startScreen.hidden = true;
      return;
    }

    this.el.startScreen.hidden = false;
    this.renderOpponentRows(state);
    this.renderDeckRows(state);
  };

  Renderer.prototype.renderGameBoard = function(state) {
    if (state.game.status !== "in_progress") return;

    this.renderMatchStrip(state);
    this.renderGameEngine(state);
    this.renderPlayerGrid(state);
  };

  Renderer.prototype.renderSidebar = function(state) {
    this.renderStack(state);
    this.renderSeenCards(state);
    this.renderLog(state);
  };

  Renderer.prototype.renderMatchStrip = function(state) {
    this.el.turnValue.textContent = state.game.turn || 0;
    
    // Actualizar selectores
    this.updateSelect(this.el.activePlayerSelect, state.players, state.game.activePlayerId);
    this.updateSelect(this.el.prioritySelect, state.players, state.game.priorityPlayerId);
    this.updateSelect(this.el.phaseSelect, this.getPhases(), state.game.phase);
  };

  Renderer.prototype.renderGameEngine = function(state) {
    if (!window.MagicRulesEngine) return;

    const analysis = window.MagicRulesEngine.analyze(state, this.getContext());
    this.el.gameEnginePanel.innerHTML = "";

    // Título
    const title = document.createElement("h3");
    title.textContent = analysis.title;
    this.el.gameEnginePanel.appendChild(title);

    // Resumen
    const summary = document.createElement("p");
    summary.className = "engine-summary";
    summary.textContent = analysis.summary;
    this.el.gameEnginePanel.appendChild(summary);

    // Hechos
    const facts = document.createElement("div");
    facts.className = "engine-facts";
    facts.innerHTML = `
      <div><strong>Activo:</strong> ${analysis.activeName}</div>
      <div><strong>Prioridad:</strong> ${analysis.priorityName}</div>
      <div><strong>Fase:</strong> ${analysis.phase}</div>
      <div><strong>Siguiente:</strong> ${analysis.nextPhase}</div>
      <div><strong>Pila:</strong> ${analysis.stackText}</div>
      <div><strong>Ventana:</strong> ${analysis.windowText}</div>
    `;
    this.el.gameEnginePanel.appendChild(facts);

    // Acciones
    if (analysis.actions.length) {
      const actions = document.createElement("div");
      actions.className = "engine-actions";
      analysis.actions.forEach(action => {
        const btn = this.createActionButton(action);
        actions.appendChild(btn);
      });
      this.el.gameEnginePanel.appendChild(actions);
    }

    // Notas
    if (analysis.notes.length) {
      const notes = document.createElement("div");
      notes.className = "engine-notes";
      analysis.notes.forEach(note => {
        const noteEl = document.createElement("div");
        noteEl.className = "engine-note";
        noteEl.textContent = note;
        notes.appendChild(noteEl);
      });
      this.el.gameEnginePanel.appendChild(notes);
    }
  };

  Renderer.prototype.renderPlayerGrid = function(state) {
    this.el.playerGrid.innerHTML = "";
    
    state.players.forEach(player => {
      const playerSection = this.createPlayerSection(player, state);
      this.el.playerGrid.appendChild(playerSection);
    });
  };

  Renderer.prototype.renderStack = function(state) {
    this.el.stackList.innerHTML = "";
    
    if (!state.game.stack.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "Pila vacía";
      this.el.stackList.appendChild(empty);
      return;
    }

    // Renderizar en orden inverso (el más reciente arriba)
    state.game.stack.slice().reverse().forEach((entry, visibleIndex) => {
      const originalIndex = state.game.stack.length - 1 - visibleIndex;
      const stackItem = this.createStackItem(entry, originalIndex);
      this.el.stackList.appendChild(stackItem);
    });
  };

  Renderer.prototype.renderSeenCards = function(state) {
    this.el.seenCards.innerHTML = "";
    
    if (!state.cardsSeen || !state.cardsSeen.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "sin cartas registradas";
      this.el.seenCards.appendChild(empty);
      return;
    }

    state.cardsSeen.forEach(entry => {
      const seenItem = this.createSeenCardItem(entry);
      this.el.seenCards.appendChild(seenItem);
    });
  };

  Renderer.prototype.renderLog = function(state) {
    this.el.logList.innerHTML = "";
    
    if (!state.log || !state.log.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "sin eventos";
      this.el.logList.appendChild(empty);
      return;
    }

    state.log.slice(0, 50).forEach(entry => {
      const logItem = this.createLogItem(entry);
      this.el.logList.appendChild(logItem);
    });
  };

  Renderer.prototype.renderOpponentRows = function(state) {
    this.el.opponentNameRows.innerHTML = "";
    
    state.players.filter(p => p.id !== "user").forEach((player, index) => {
      const row = this.createOpponentRow(player, index);
      this.el.opponentNameRows.appendChild(row);
    });
  };

  Renderer.prototype.renderDeckRows = function(state) {
    this.el.startDeckRows.innerHTML = "";
    
    state.players.forEach(player => {
      const row = this.createDeckRow(player);
      this.el.startDeckRows.appendChild(row);
    });
  };

  // Métodos de creación de elementos
  Renderer.prototype.createPlayerSection = function(player, state) {
    const section = document.createElement("section");
    section.className = "player-section";
    section.dataset.playerId = player.id;

    // Header del jugador
    const header = this.createPlayerHeader(player, state);
    section.appendChild(header);

    // Grid de zonas
    const zoneGrid = this.createZoneGrid(player);
    section.appendChild(zoneGrid);

    return section;
  };

  Renderer.prototype.createPlayerHeader = function(player, state) {
    const header = document.createElement("div");
    header.className = "player-header";

    const info = document.createElement("div");
    info.className = "player-info";
    info.innerHTML = `
      <h3>${player.name}</h3>
      <div class="player-stats">
        <span>Vida: ${player.life || 40}</span>
        <span>Mano: ${player.handCount || 0}</span>
        <span>Biblioteca: ${player.libraryCount || player.library?.length || 0}</span>
      </div>
    `;

    const mana = document.createElement("div");
    mana.className = "player-mana";
    mana.textContent = `Mana: ${player.manaOpen || "nada"}`;

    const actions = document.createElement("div");
    actions.className = "player-actions";
    actions.innerHTML = `
      <button data-action="lifeUp" data-player="${player.id}">+1</button>
      <button data-action="lifeDown" data-player="${player.id}">-1</button>
      <button data-action="drawOne" data-player="${player.id}">Robar</button>
      <button data-action="editMana" data-player="${player.id}">Mana</button>
    `;

    header.append(info, mana, actions);
    return header;
  };

  Renderer.prototype.createZoneGrid = function(player) {
    const grid = document.createElement("div");
    grid.className = "zone-grid";

    // Mano (oculta para oponentes)
    if (player.id === "user") {
      const handZone = this.createZone(player, "hand", "Mano");
      grid.appendChild(handZone);
    } else {
      const hiddenHand = this.createHiddenHandZone(player);
      grid.appendChild(hiddenHand);
    }

    // Campo de batalla
    const battlefieldZone = this.createZone(player, "battlefield", "Campo de batalla");
    grid.appendChild(battlefieldZone);

    // Cementerio
    const graveyardZone = this.createZone(player, "graveyard", "Cementerio");
    grid.appendChild(graveyardZone);

    // Exilio
    const exileZone = this.createZone(player, "exile", "Exilio");
    grid.appendChild(exileZone);

    // Zona de comandante (si aplica)
    if (player.commandZone && player.commandZone.length > 0) {
      const commandZone = this.createZone(player, "commandZone", "Zona de mando");
      grid.appendChild(commandZone);
    }

    return grid;
  };

  Renderer.prototype.createZone = function(player, zone, label) {
    const zoneBlock = document.createElement("section");
    zoneBlock.className = `zone zone-${zone}`;
    zoneBlock.dataset.playerId = player.id;
    zoneBlock.dataset.zone = zone;

    const head = document.createElement("div");
    head.className = "zone-head";
    
    const h = document.createElement("h3");
    const count = zone === "hand" ? player.hand.length : (player[zone]?.length || 0);
    h.textContent = `${label} (${count})`;
    
    const addBtn = document.createElement("button");
    addBtn.className = "small";
    addBtn.textContent = "Añadir";
    addBtn.dataset.action = "addCard";
    addBtn.dataset.player = player.id;
    addBtn.dataset.zone = zone;
    
    head.append(h, addBtn);
    zoneBlock.appendChild(head);

    const list = document.createElement("ul");
    list.className = "zone-list card-gallery";
    list.dataset.playerId = player.id;
    list.dataset.zone = zone;

    const items = zone === "hand" ? player.hand : (player[zone] || []);
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "vacío";
      list.appendChild(empty);
    } else {
      items.forEach((item, index) => {
        const cardItem = this.createZoneCardItem(player, zone, item, index);
        list.appendChild(cardItem);
      });
    }

    zoneBlock.appendChild(list);
    return zoneBlock;
  };

  Renderer.prototype.createHiddenHandZone = function(player) {
    const zoneBlock = document.createElement("section");
    zoneBlock.className = "zone zone-hand";

    const head = document.createElement("div");
    head.className = "zone-head";
    
    const h = document.createElement("h3");
    h.textContent = `Mano (${player.handCount || 0})`;
    
    head.appendChild(h);
    zoneBlock.appendChild(head);

    const empty = document.createElement("div");
    empty.className = "hand-hidden";
    
    // Crear cartas dadas vuelta
    for (let i = 0; i < (player.handCount || 0); i++) {
      const back = document.createElement("div");
      back.className = "card-back";
      back.style.setProperty("--fan", String(i));
      empty.appendChild(back);
    }

    const count = document.createElement("div");
    count.className = "hidden-count";
    count.textContent = `${player.handCount || 0} cartas`;
    empty.appendChild(count);

    zoneBlock.appendChild(empty);
    return zoneBlock;
  };

  Renderer.prototype.createZoneCardItem = function(player, zone, item, index) {
    const li = document.createElement("li");
    li.className = "card-slot";

    const cardData = this.stateManager.hydrateCardData(item);
    const actions = this.createCardActions(player, zone, index);
    
    const visual = this.createCardVisual(cardData, {
      tone: zone === "hand" ? "tone-hand" : "tone-battlefield",
      extraClass: `${zone}-card`,
      tabIndex: 0,
      title: `Detalle de ${cardData.name}`,
      dataset: { 
        playerName: player.name, 
        cardName: cardData.name,
        player: player.id,
        zone: zone,
        index: index
      },
      expansion: this.getCardExpansion(cardData, { zone, player: player.name }),
      actions: actions
    });

    // Añadir clase tapped si aplica
    if (item.tapped) {
      visual.classList.add("tapped");
    }

    // Añadir contadores si aplica
    if (item.counters && item.counters > 0) {
      const counterBadge = document.createElement("div");
      counterBadge.className = "counter-badge";
      counterBadge.textContent = item.counters;
      visual.appendChild(counterBadge);
    }

    li.appendChild(visual);
    return li;
  };

  Renderer.prototype.createCardActions = function(player, zone, index) {
    const actions = document.createElement("div");
    actions.className = "mini-actions";

    // Acciones básicas
    if (zone === "hand") {
      actions.appendChild(this.createActionButton({
        id: `play:${index}`,
        label: "Jugar",
        action: zone === "hand" ? "handToBattlefield" : "addToZone"
      }));
    }

    // Acciones de movimiento
    if (zone !== "hand" && zone !== "library") {
      actions.appendChild(this.createActionButton({
        id: `tap:${index}`,
        label: "Tap",
        action: "tap"
      }));
    }

    actions.appendChild(this.createActionButton({
      id: `counter-up:${index}`,
      label: "+",
      action: "counterUp"
    }));

    actions.appendChild(this.createActionButton({
      id: `counter-down:${index}`,
      label: "-",
      action: "counterDown"
    }));

    return actions;
  };

  Renderer.prototype.createStackItem = function(entry, index) {
    const li = document.createElement("li");
    li.className = "card-slot";

    const cardData = this.stateManager.hydrateCardData(entry.card);
    cardData.stack_target = entry.target || "";

    const actions = document.createElement("div");
    actions.className = "mini-actions";
    actions.appendChild(this.createActionButton({
      id: `removeStack:${index}`,
      label: "Quitar",
      action: "removeStack",
      extraClass: "danger"
    }));

    const visual = this.createCardVisual(cardData, {
      tone: "tone-stack",
      extraClass: "stack-card",
      tabIndex: 0,
      title: `Detalle de ${entry.card}`,
      dataset: { 
        cardName: entry.card, 
        stackIndex: index 
      },
      expansion: this.getCardExpansion(cardData, { 
        zone: "Pila", 
        player: this.getPlayerName(entry.controllerId) 
      }),
      actions: actions
    });

    li.appendChild(visual);
    return li;
  };

  Renderer.prototype.createSeenCardItem = function(entry) {
    const item = document.createElement("div");
    item.className = "seen-card";

    const link = document.createElement("a");
    link.href = entry.scryfall_url || this.stateManager.scryfallUrl(entry.name);
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = entry.name;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = [
      entry.first_seen, 
      entry.first_seen_zone, 
      (entry.seen_from || []).join(", ")
    ].filter(Boolean).join(" - ");

    item.append(link, meta);
    return item;
  };

  Renderer.prototype.createLogItem = function(entry) {
    const item = document.createElement("div");
    item.className = "log-item";

    const text = document.createElement("div");
    text.textContent = entry.text;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = entry.time;

    item.append(text, meta);
    return item;
  };

  Renderer.prototype.createOpponentRow = function(player, index) {
    const row = document.createElement("div");
    row.className = "name-row";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = `Rival ${index + 1}`;
    input.value = player.name;
    input.dataset.playerId = player.id;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "✕";
    removeBtn.className = "danger small";
    removeBtn.dataset.action = "removeOpponent";
    removeBtn.dataset.playerId = player.id;

    row.append(input, removeBtn);
    return row;
  };

  Renderer.prototype.createDeckRow = function(player) {
    const row = document.createElement("div");
    row.className = "start-deck-row";

    const info = document.createElement("div");
    info.className = "deck-info";
    info.innerHTML = `
      <strong>${player.name}</strong>
      <span>${player.deckName || "Sin mazo"}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "deck-actions";

    const loadBtn = document.createElement("button");
    loadBtn.textContent = "Cargar";
    loadBtn.className = "small";
    loadBtn.dataset.action = "loadDeck";
    loadBtn.dataset.playerId = player.id;

    const clearBtn = document.createElement("button");
    clearBtn.textContent = "Limpiar";
    clearBtn.className = "small danger";
    clearBtn.dataset.action = "clearDeck";
    clearBtn.dataset.playerId = player.id;

    actions.append(loadBtn, clearBtn);
    row.append(info, actions);
    return row;
  };

  Renderer.prototype.createActionButton = function(action) {
    const btn = document.createElement("button");
    btn.textContent = action.label;
    btn.dataset.action = action.action || action.id;
    if (action.id) btn.id = action.id;
    if (action.player) btn.dataset.player = action.player;
    if (action.zone) btn.dataset.zone = action.zone;
    if (action.index !== undefined) btn.dataset.index = action.index;
    if (action.extraClass) btn.className = action.extraClass;
    if (action.primary) btn.className = "primary";
    return btn;
  };

  Renderer.prototype.createCardVisual = function(cardData, options) {
    if (window.MagicCardUi && window.MagicCardUi.buildCardVisual) {
      return window.MagicCardUi.buildCardVisual(cardData, options);
    }

    // Fallback simple si no está disponible MagicCardUi
    const visual = document.createElement("div");
    visual.className = `mtg-card ${options.extraClass || ""}`;
    visual.textContent = cardData.name || "Carta";
    return visual;
  };

  // Métodos de utilidad
  Renderer.prototype.updateSelect = function(select, items, selectedValue) {
    select.innerHTML = "";
    items.forEach(item => {
      const option = document.createElement("option");
      option.value = item.id || item;
      option.textContent = item.name || item;
      if (item.id === selectedValue || item === selectedValue) {
        option.selected = true;
      }
      select.appendChild(option);
    });
  };

  Renderer.prototype.getPhases = function() {
    return ["Setup", "Untap", "Upkeep", "Draw", "Main 1", "Combat", "Main 2", "End", "Cleanup"];
  };

  Renderer.prototype.getPlayerName = function(playerId) {
    const player = this.stateManager.getPlayerById(playerId);
    return player ? player.name : "Desconocido";
  };

  Renderer.prototype.getCardExpansion = function(cardData, context) {
    if (window.MagicCardUi && window.MagicCardUi.cardExpansion) {
      return window.MagicCardUi.cardExpansion(cardData, context);
    }
    return {
      zone: context.zone,
      player: context.player,
      type: cardData.type_line || ""
    };
  };

  Renderer.prototype.getContext = function() {
    return {
      state: this.stateManager.getState(),
      hydrateCardData: (value) => this.stateManager.hydrateCardData(value),
      card: (name) => this.stateManager.card(name),
      scryfallUrl: (name) => this.stateManager.scryfallUrl(name),
      stamp: () => this.stateManager.stamp(),
      cloneCatalog: (catalog) => JSON.parse(JSON.stringify(catalog)),
      normalizeCardCatalog: (catalog) => catalog,
      normalizeCard: (card) => card,
      cryptoId: () => this.stateManager.cryptoId()
    };
  };

  // Métodos de optimización de renderizado
  Renderer.prototype.getStateHash = function(state) {
    // Crear hash simple del estado para detectar cambios
    const relevantParts = {
      gameStatus: state.game.status,
      turn: state.game.turn,
      phase: state.game.phase,
      activePlayerId: state.game.activePlayerId,
      priorityPlayerId: state.game.priorityPlayerId,
      stackLength: state.game.stack?.length || 0,
      logLength: state.log?.length || 0,
      cardsSeenLength: state.cardsSeen?.length || 0,
      playersHash: this.getPlayersHash(state.players)
    };
    
    return JSON.stringify(relevantParts);
  };

  Renderer.prototype.getPlayersHash = function(players) {
    if (!players) return "";
    
    return players.map(player => ({
      id: player.id,
      life: player.life,
      handCount: player.handCount,
      libraryCount: player.libraryCount || player.library?.length || 0,
      battlefieldLength: player.battlefield?.length || 0,
      graveyardLength: player.graveyard?.length || 0,
      exileLength: player.exile?.length || 0
    })).map(p => JSON.stringify(p)).join("|");
  };

  Renderer.prototype.detectChanges = function(oldState, newState) {
    const changes = {};
    
    if (!oldState) {
      // Primer render, todo cambia
      return {
        gameStatus: true,
        game: true,
        players: true,
        cardsSeen: true,
        log: true
      };
    }
    
    // Detectar cambios en el estado del juego
    if (oldState.game?.status !== newState.game?.status) {
      changes.gameStatus = true;
    }
    
    if (JSON.stringify(oldState.game) !== JSON.stringify(newState.game)) {
      changes.game = true;
    }
    
    // Detectar cambios en jugadores
    if (JSON.stringify(oldState.players) !== JSON.stringify(newState.players)) {
      changes.players = true;
    }
    
    // Detectar cambios en cartas vistas
    if (JSON.stringify(oldState.cardsSeen) !== JSON.stringify(newState.cardsSeen)) {
      changes.cardsSeen = true;
    }
    
    // Detectar cambios en log
    if (JSON.stringify(oldState.log) !== JSON.stringify(newState.log)) {
      changes.log = true;
    }
    
    return changes;
  };

  Renderer.prototype.renderPlayerGrid = function(state) {
    // Optimización: solo renderizar jugadores que cambiaron
    if (!this.lastPlayerStates) {
      this.lastPlayerStates = new Map();
    }
    
    this.el.playerGrid.innerHTML = "";
    
    state.players.forEach(player => {
      const playerHash = this.getPlayerHash(player);
      const lastHash = this.lastPlayerStates.get(player.id);
      
      if (lastHash !== playerHash) {
        // El jugador cambió, renderizarlo
        const playerSection = this.createPlayerSection(player, state);
        this.el.playerGrid.appendChild(playerSection);
        this.lastPlayerStates.set(player.id, playerHash);
      } else {
        // El jugador no cambió, crear una versión cacheada si existe
        const cached = this.renderCache.get(`player-${player.id}`);
        if (cached) {
          this.el.playerGrid.appendChild(cached.cloneNode(true));
        } else {
          const playerSection = this.createPlayerSection(player, state);
          this.el.playerGrid.appendChild(playerSection);
          this.renderCache.set(`player-${player.id}`, playerSection.cloneNode(true));
          this.lastPlayerStates.set(player.id, playerHash);
        }
      }
    });
  };

  Renderer.prototype.getPlayerHash = function(player) {
    return JSON.stringify({
      life: player.life,
      manaOpen: player.manaOpen,
      handCount: player.handCount,
      libraryCount: player.libraryCount || player.library?.length || 0,
      battlefieldLength: player.battlefield?.length || 0,
      graveyardLength: player.graveyard?.length || 0,
      exileLength: player.exile?.length || 0,
      battlefield: player.battlefield?.map(card => ({
        name: card.name,
        tapped: card.tapped,
        counters: card.counters
      }))
    });
  };

  Renderer.prototype.renderZone = function(player, zone, label) {
    const zoneKey = `zone-${player.id}-${zone}`;
    
    // Verificar si esta zona ya está en cache
    const cached = this.renderCache.get(zoneKey);
    const currentHash = this.getZoneHash(player, zone);
    
    if (cached && cached.hash === currentHash) {
      return cached.element.cloneNode(true);
    }
    
    // Crear nueva zona
    const zoneBlock = this.createZone(player, zone, label);
    
    // Guardar en cache
    this.renderCache.set(zoneKey, {
      element: zoneBlock.cloneNode(true),
      hash: currentHash
    });
    
    return zoneBlock;
  };

  Renderer.prototype.getZoneHash = function(player, zone) {
    const items = zone === "hand" ? player.hand : (player[zone] || []);
    return JSON.stringify({
      count: items.length,
      items: items.slice(0, 10).map(item => ({
        name: typeof item === "string" ? item : item.name,
        tapped: item.tapped,
        counters: item.counters
      }))
    });
  };

  Renderer.prototype.clearCache = function() {
    this.renderCache.clear();
    this.lastPlayerStates = new Map();
    this.lastState = null;
    this.lastStateHash = null;
  };

  // Throttling para renders frecuentes
  Renderer.prototype.throttledRender = function() {
    if (this.renderTimeout) {
      clearTimeout(this.renderTimeout);
    }
    
    this.renderTimeout = setTimeout(() => {
      this.render();
      this.renderTimeout = null;
    }, 16); // ~60fps
  };

  // Debounce para operaciones rápidas
  Renderer.prototype.debouncedRender = function() {
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }
    
    this.debounceTimeout = setTimeout(() => {
      this.render();
      this.debounceTimeout = null;
    }, 100);
  };

  window.MagicRenderer = Renderer;
})();
