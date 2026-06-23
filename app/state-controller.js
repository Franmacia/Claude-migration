(function() {
  "use strict";

  // StateController - Maneja el estado del juego, persistencia y operaciones de estado
  function StateController(initialState) {
    this.state = initialState;
    this.storageKey = "partidas-de-magic-tabletop-state-v1";
    this.listeners = [];
  }

  StateController.prototype.getState = function() {
    return this.state;
  };

  StateController.prototype.setState = function(newState) {
    this.state = newState;
    this.notifyListeners();
  };

  StateController.prototype.subscribe = function(listener) {
    this.listeners.push(listener);
  };

  StateController.prototype.notifyListeners = function() {
    this.listeners.forEach(listener => listener(this.state));
  };

  StateController.prototype.mutate = function(callback) {
    callback();
    this.persistLocal();
    this.notifyListeners();
  };

  StateController.prototype.persistLocal = function() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
    } catch (e) {
      console.warn("No se pudo guardar estado local:", e);
    }
  };

  StateController.prototype.loadLocal = function() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.warn("No se pudo cargar estado local:", e);
      return null;
    }
  };

  // Métodos de acceso al estado
  StateController.prototype.getPlayerById = function(id) {
    return (this.state.players || []).find(p => p.id === id) || null;
  };

  StateController.prototype.getActivePlayer = function() {
    return this.getPlayerById(this.state.game.activePlayerId);
  };

  StateController.prototype.getPriorityPlayer = function() {
    return this.getPlayerById(this.state.game.priorityPlayerId);
  };

  // Operaciones del juego
  StateController.prototype.beginGame = function() {
    this.mutate(() => {
      this.state.game.status = "in_progress";
      this.state.game.turn = 1;
      this.state.game.phase = "Untap";
      this.state.game.activePlayerId = "user";
      this.state.game.priorityPlayerId = "user";
      this.state.game.priorityPassCount = 0;
      this.state.game.stack = [];
      this.state.game.landPlayedKey = null;
      this.state.game.turnDrawnKey = null;
      
      // Dar manos iniciales
      this.state.players.forEach(player => {
        if (player.library && player.library.length > 0) {
          drawCardsFromLibrary(player, 7);
          player.handCount = player.hand.length;
        }
      });
      
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: "¡Partida comenzada! Turno 1." 
      });
    });
  };

  StateController.prototype.advancePhase = function() {
    this.mutate(() => {
      const phases = ["Untap", "Upkeep", "Draw", "Main 1", "Combat", "Main 2", "End", "Cleanup"];
      const currentIndex = phases.indexOf(this.state.game.phase);
      const nextIndex = (currentIndex + 1) % phases.length;
      const nextPhase = phases[nextIndex];
      
      // Resetear pases de prioridad al cambiar de fase
      this.state.game.priorityPassCount = 0;
      
      // Si volvemos a Untap, avanzar turno
      if (nextPhase === "Untap") {
        this.state.game.turn += 1;
        this.state.game.activePlayerId = this.getNextPlayerId();
        this.state.game.priorityPlayerId = this.state.game.activePlayerId;
        this.state.game.landPlayedKey = null;
        this.state.game.turnDrawnKey = null;
        
        // Auto-untap permanentes del jugador activo
        const active = this.getActivePlayer();
        if (active && active.battlefield) {
          active.battlefield.forEach(card => {
            if (card.tapped) card.tapped = false;
          });
        }
      }
      
      this.state.game.phase = nextPhase;
      
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: `Fase: ${nextPhase}.` 
      });
    });
  };

  StateController.prototype.passPriority = function() {
    if (!this.state.game.priorityPassCount) {
      this.state.game.priorityPassCount = 0;
    }
    this.state.game.priorityPassCount += 1;
    
    if (this.state.game.priorityPassCount >= this.state.players.length) {
      this.mutate(() => {
        this.state.game.priorityPassCount = 0;
        if (this.state.game.stack.length) {
          this.state.log.unshift({ 
            time: this.stamp(), 
            text: "Todos pasan prioridad — resuelve la pila." 
          });
          this.resolveTopStack();
        } else {
          this.state.log.unshift({ 
            time: this.stamp(), 
            text: "Todos pasan prioridad — avanza la fase." 
          });
          this.advancePhase();
        }
      });
      return;
    }
    
    const currentIndex = this.state.players.findIndex(p => p.id === this.state.game.priorityPlayerId);
    const next = this.state.players[(currentIndex + 1) % this.state.players.length];
    
    this.mutate(() => {
      this.state.game.priorityPlayerId = next.id;
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: `Prioridad pasa a ${next.name} (${this.state.game.priorityPassCount}/${this.state.players.length}).` 
      });
    });
  };

  StateController.prototype.resolveTopStack = function() {
    if (!this.state.game.stack.length) return;
    
    this.mutate(() => {
      const resolved = this.state.game.stack.pop();
      const controller = this.getPlayerById(resolved.controllerId);
      
      if (resolved.abilityMode) {
        this.resolveEngineAbility(resolved, controller);
        return;
      }
      
      const cardData = this.hydrateCardData(resolved.card);
      const destination = this.resolveDestination(cardData);
      const finalDestination = ["flashback", "jump-start", "aftermath"].includes(resolved.castMode) 
        ? "exile" 
        : destination;
      
      if (controller && ["battlefield", "graveyard", "exile"].includes(finalDestination)) {
        controller[finalDestination].push(this.card(resolved.card));
        this.registerSeen(resolved.card, controller.name, finalDestination, "");
      }
      
      // Aplicar efectos del hechizo
      if (window.MagicSpellResolver) {
        window.MagicSpellResolver.applyEffects(resolved, controller, this.state);
      }
    });
  };

  StateController.prototype.castFromZone = function(zone, index, mode) {
    const user = this.getPlayerById("user");
    if (!user || !user[zone] || !user[zone][index]) return;
    
    this.mutate(() => {
      const cardName = user[zone].splice(index, 1)[0];
      if (zone === "hand") {
        user.handCount = user.hand.length;
      }
      
      const stackEntry = {
        id: this.cryptoId(),
        controllerId: user.id,
        card: cardName,
        castMode: mode,
        xValue: 0 // TODO: implementar X value
      };
      
      this.state.game.stack.push(stackEntry);
      this.state.game.priorityPlayerId = user.id;
      this.state.game.priorityPassCount = 0;
      
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: `${user.name} lanza ${cardName}${mode !== "normal" ? " (" + mode + ")" : ""}.` 
      });
      
      this.registerSeen(cardName, user.name, "stack", "");
    });
  };

  StateController.prototype.playLandFromHand = function(index) {
    const user = this.getPlayerById("user");
    if (!user || !user.hand || !user.hand[index]) return;
    
    const turnKey = this.state.game.turn + "::" + user.id;
    if (this.state.game.landPlayedKey === turnKey) {
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: "Ya has jugado una tierra este turno." 
      });
      return;
    }
    
    this.mutate(() => {
      const cardName = user.hand.splice(index, 1)[0];
      user.handCount = user.hand.length;
      user.battlefield.push(this.card(cardName));
      this.state.game.landPlayedKey = turnKey;
      
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: `${user.name} juega ${cardName}.` 
      });
      
      this.registerSeen(cardName, user.name, "battlefield", "");
    });
  };

  StateController.prototype.castFromHand = function(index) {
    this.castFromZone("hand", index, "normal");
  };

  StateController.prototype.activateFromZone = function(zone, index, mode) {
    const user = this.getPlayerById("user");
    if (!user || !user[zone] || !user[zone][index]) return;
    
    this.mutate(() => {
      const cardName = user[zone][index];
      const stackEntry = {
        id: this.cryptoId(),
        controllerId: user.id,
        card: cardName,
        abilityMode: mode
      };
      
      this.state.game.stack.push(stackEntry);
      this.state.game.priorityPlayerId = user.id;
      this.state.game.priorityPassCount = 0;
      
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: `${user.name} activa habilidad de ${cardName}.` 
      });
    });
  };

  StateController.prototype.drawTurnCard = function() {
    const active = this.getActivePlayer();
    if (!active) return;
    
    const turnKey = this.drawTurnKey(this.state, active);
    if (this.state.game.turnDrawnKey === turnKey) return;
    
    this.mutate(() => {
      drawCardsFromLibrary(active, 1);
      this.state.game.turnDrawnKey = turnKey;
      this.state.log.unshift({ 
        time: this.stamp(), 
        text: `${active.name} roba 1 carta (robo automático).` 
      });
    });
  };

  // Métodos de utilidad
  StateController.prototype.getNextPlayerId = function() {
    const currentIndex = this.state.players.findIndex(p => p.id === this.state.game.activePlayerId);
    return this.state.players[(currentIndex + 1) % this.state.players.length].id;
  };

  StateController.prototype.resolveDestination = function(cardData) {
    if (window.MagicCardRules && window.MagicCardRules.isPermanent) {
      return window.MagicCardRules.isPermanent(cardData.card_types || []) ? "battlefield" : "graveyard";
    }
    // Fallback simple
    const types = cardData.card_types || [];
    return ["Creature", "Artifact", "Enchantment", "Land", "Planeswalker"].some(t => types.includes(t)) 
      ? "battlefield" 
      : "graveyard";
  };

  StateController.prototype.hydrateCardData = function(value) {
    if (window.MagicCardDatabase && window.MagicCardDatabase.hydrateCardData) {
      return window.MagicCardDatabase.hydrateCardData(value) || {};
    }
    return { name: value };
  };

  StateController.prototype.card = function(name) {
    return { name, tapped: false, counters: 0 };
  };

  StateController.prototype.cryptoId = function() {
    return Math.random().toString(36).substr(2, 9);
  };

  StateController.prototype.stamp = function() {
    return new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  };

  StateController.prototype.drawTurnKey = function(state, actor) {
    return String(state.game.turn || 0) + "::" + actor.id;
  };

  StateController.prototype.registerSeen = function(name, playerName, zone, note) {
    if (!this.state.cardsSeen) this.state.cardsSeen = [];
    
    const existing = this.state.cardsSeen.find(c => c.name === name);
    if (existing) {
      existing.seen_from = existing.seen_from || [];
      if (!existing.seen_from.includes(playerName)) {
        existing.seen_from.push(playerName);
      }
    } else {
      this.state.cardsSeen.push({
        name,
        first_seen: this.stamp(),
        first_seen_zone: zone,
        seen_from: [playerName],
        scryfall_url: this.scryfallUrl(name)
      });
    }
  };

  StateController.prototype.scryfallUrl = function(name) {
    return `https://scryfall.com/search?q=!${encodeURIComponent(name).replace(/%20/g, "+")}`;
  };

  // Métodos de persistencia y exportación
  StateController.prototype.exportState = function() {
    const dataStr = JSON.stringify(this.state, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tabletop-state.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  StateController.prototype.importState = function(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const imported = JSON.parse(e.target.result);
          this.setState(imported);
          this.persistLocal();
          resolve(imported);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  // Funciones auxiliares
  function drawCardsFromLibrary(player, count) {
    if (!player.library || player.library.length === 0) return;
    
    const drawn = player.library.splice(0, Math.min(count, player.library.length));
    player.hand.push(...drawn);
    player.handCount = player.hand.length;
    player.libraryCount = player.library.length;
  }

  window.MagicStateController = StateController;
})();
