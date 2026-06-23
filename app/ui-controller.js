(function() {
  "use strict";

  // UIController - Maneja eventos DOM, interacciones del usuario y coordinación de UI
  function UIController(elements, stateManager, renderer) {
    this.el = elements;
    this.stateManager = stateManager;
    this.renderer = renderer;
    this.pendingDeckPlayerId = null;
    this.pendingCastAction = null;
  }

  UIController.prototype.initialize = function() {
    this.bindStartScreenEvents();
    this.bindGameEvents();
    this.bindModalEvents();
    this.bindKeyboardEvents();
  };

  UIController.prototype.bindStartScreenEvents = function() {
    const self = this;
    
    // Eventos de prepartida
    document.getElementById("startGameMainBtn").addEventListener("click", () => {
      self.startGame();
    });

    document.getElementById("randomOpponentsBtn").addEventListener("click", () => {
      self.generateRandomOpponents();
    });

    this.el.gameModeSelect.addEventListener("change", () => {
      self.onGameModeChange();
    });

    this.el.powerLevelSelect.addEventListener("change", () => {
      self.onPowerLevelChange();
    });

    this.el.opponentDifficultySelect.addEventListener("change", () => {
      self.onDifficultyChange();
    });
  };

  UIController.prototype.bindGameEvents = function() {
    const self = this;

    // Controles del tablero
    document.getElementById("nextTurnBtn").addEventListener("click", () => {
      self.stateManager.advancePhase();
    });

    document.getElementById("passPriorityBtn").addEventListener("click", () => {
      self.stateManager.passPriority();
    });

    // Controles manuales
    document.getElementById("connectFolderBtn").addEventListener("click", () => {
      self.connectFolder();
    });

    document.getElementById("saveProjectBtn").addEventListener("click", () => {
      self.stateManager.saveProject();
    });

    document.getElementById("syncProjectBtn").addEventListener("click", () => {
      self.stateManager.syncProject();
    });

    document.getElementById("codexPacketBtn").addEventListener("click", () => {
      self.stateManager.exportCodexPacket();
    });

    document.getElementById("editModeBtn").addEventListener("click", () => {
      self.toggleEditMode();
    });

    document.getElementById("importBtn").addEventListener("click", () => {
      self.importState();
    });

    document.getElementById("exportBtn").addEventListener("click", () => {
      self.stateManager.exportState();
    });

    document.getElementById("resetBtn").addEventListener("click", () => {
      self.resetGame();
    });

    // Panel de motor
    document.getElementById("addStackBtn").addEventListener("click", () => {
      self.addStackEntry();
    });

    document.getElementById("resolveStackBtn").addEventListener("click", () => {
      self.stateManager.resolveTopStack();
    });

    // Panel de cartas vistas y log
    document.getElementById("addSeenBtn").addEventListener("click", () => {
      self.addSeenCard();
    });

    document.getElementById("addLogBtn").addEventListener("click", () => {
      self.addLogEntry();
    });

    // Selectores del juego
    this.el.activePlayerSelect.addEventListener("change", () => {
      self.stateManager.setActivePlayer(this.el.activePlayerSelect.value);
    });

    this.el.prioritySelect.addEventListener("change", () => {
      self.stateManager.setPriorityPlayer(this.el.prioritySelect.value);
    });

    this.el.phaseSelect.addEventListener("change", () => {
      self.stateManager.setPhase(this.el.phaseSelect.value);
    });

    // Eventos de cartas
    this.bindCardEvents();
  };

  UIController.prototype.bindModalEvents = function() {
    const self = this;

    // Modal de búsqueda de biblioteca
    this.el.librarySearchCloseBtn.addEventListener("click", () => {
      self.stateManager.cancelLibrarySearch(false);
    });

    this.el.librarySearchShuffleBtn.addEventListener("click", () => {
      self.stateManager.cancelLibrarySearch(true);
    });

    // Modal de carga de mazos
    this.el.deckLoadCloseBtn.addEventListener("click", () => {
      self.hideDeckLoadModal();
    });

    this.el.deckLoadCancelBtn.addEventListener("click", () => {
      self.hideDeckLoadModal();
    });

    this.el.deckLoadApplyBtn.addEventListener("click", () => {
      self.applyDeckLoad();
    });

    this.el.deckLoadFileBtn.addEventListener("click", () => {
      self.loadDeckFromFile();
    });

    this.el.deckLoadBackdrop.addEventListener("click", () => {
      self.hideDeckLoadModal();
    });

    // Modal de costes alternativos
    this.el.alternativeCostCloseBtn.addEventListener("click", () => {
      self.hideAlternativeCostModal();
    });

    this.el.alternativeCostCancelBtn.addEventListener("click", () => {
      self.cancelAlternativeCost();
    });

    this.el.alternativeCostApplyBtn.addEventListener("click", () => {
      self.applyAlternativeCosts();
    });

    // Cerrar modales al hacer clic en backdrop
    this.el.alternativeCostModal.addEventListener("click", (e) => {
      if (e.target === this.el.alternativeCostModal || e.target.dataset.alternativeCostCancel === "true") {
        self.cancelAlternativeCost();
      }
    });
  };

  UIController.prototype.bindKeyboardEvents = function() {
    const self = this;

    // Atajos de teclado
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case "s":
            e.preventDefault();
            self.stateManager.saveProject();
            break;
          case "o":
            e.preventDefault();
            self.importState();
            break;
          case "e":
            e.preventDefault();
            self.stateManager.exportState();
            break;
        }
      }

      // ESC para cerrar modales
      if (e.key === "Escape") {
        self.closeAllModals();
      }

      // Espacio para pasar prioridad (si no está en un input)
      if (e.key === " " && !e.target.matches("input, textarea")) {
        e.preventDefault();
        self.stateManager.passPriority();
      }
    });
  };

  UIController.prototype.bindCardEvents = function() {
    const self = this;

    // Eventos delegados para cartas
    document.addEventListener("click", (e) => {
      self.handleCardClick(e);
    });

    document.addEventListener("dblclick", (e) => {
      self.handleCardDoubleClick(e);
    });

    // Drag and drop
    document.addEventListener("dragover", (e) => {
      self.handleDragOver(e);
    });

    document.addEventListener("dragleave", (e) => {
      self.handleDragLeave(e);
    });

    document.addEventListener("drop", (e) => {
      self.handleDrop(e);
    });
  };

  UIController.prototype.handleCardClick = function(e) {
    const button = e.target.closest("button");
    if (!button) return;

    const action = button.dataset.action;
    const player = button.dataset.player ? this.stateManager.getPlayerById(button.dataset.player) : null;
    const zone = button.dataset.zone;
    const index = button.dataset.index === undefined ? null : Number(button.dataset.index);

    if (action && this.stateManager.actionMap[action]) {
      this.stateManager.actionMap[action](player, zone, index);
    }

    // Acciones del motor
    if (action && action.startsWith("engine")) {
      this.handleEngineAction(action);
    }
  };

  UIController.prototype.handleCardDoubleClick = function(e) {
    const cardNode = e.target.closest(".mtg-card");
    if (!cardNode || !cardNode.dataset.player || !cardNode.dataset.zone) return;
    if (e.target.closest("button, summary, a")) return;
    e.preventDefault();
    this.primaryCardAction(cardNode);
  };

  UIController.prototype.handleDragOver = function(e) {
    const list = e.target.closest(".zone-list");
    if (!list) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    list.classList.add("drag-over");
  };

  UIController.prototype.handleDragLeave = function(e) {
    const list = e.target.closest(".zone-list");
    if (!list) return;
    if (!list.contains(e.relatedTarget)) {
      list.classList.remove("drag-over");
    }
  };

  UIController.prototype.handleDrop = function(e) {
    const list = e.target.closest(".zone-list");
    if (!list) return;
    e.preventDefault();
    list.classList.remove("drag-over");

    try {
      const data = JSON.parse(e.dataTransfer.getData("text/plain"));
      this.stateManager.dropCard(data.playerId, data.zone, data.index, 
        list.dataset.playerId || "user", list.dataset.zone);
    } catch (_) {
      // Ignorar errores de parseo
    }
  };

  UIController.prototype.handleEngineAction = function(action) {
    if (action.startsWith("engineCastZone:")) {
      const parts = action.split(":");
      const zone = parts[1];
      const index = Number(parts[2]);
      
      // Obtener datos de la carta para verificar costes alternativos
      const user = this.stateManager.getPlayerById("user");
      if (user && user[zone] && user[zone][index]) {
        const cardData = this.stateManager.hydrateCardData(user[zone][index]);
        
        // Mostrar modal de costes alternativos
        this.showAlternativeCostModal(cardData, zone, index, (result) => {
          this.stateManager.mutate(() => {
            this.stateManager.castFromZone(zone, index, result.mode);
          });
        });
      }
      return;
    }
    
    this.stateManager.mutate(() => {
      if (action.startsWith("enginePlayLand:")) {
        this.stateManager.playLandFromHand(Number(action.split(":")[1]));
      }
      if (action.startsWith("engineCastHand:")) {
        this.stateManager.castFromHand(Number(action.split(":")[1]));
      }
      if (action.startsWith("engineActivateZone:")) {
        const parts = action.split(":");
        this.stateManager.activateFromZone(parts[1], Number(parts[2]), parts[3] || "ability");
      }
      if (action === "engineStart") {
        this.stateManager.beginGame();
      }
      if (action === "engineAdvancePhase") {
        this.stateManager.advancePhase();
      }
      if (action === "enginePassPriority") {
        this.stateManager.passPriority();
      }
      if (action === "engineResolveTop") {
        this.stateManager.resolveTopStack();
      }
      if (action === "engineDrawTurn") {
        this.stateManager.drawTurnCard();
      }
    });
  };

  UIController.prototype.primaryCardAction = function(cardNode) {
    const player = this.stateManager.getPlayerById(cardNode.dataset.player);
    const zone = cardNode.dataset.zone;
    const index = Number(cardNode.dataset.index);

    if (!player || !player[zone] || player[zone][index] === undefined) return;

    const cardData = this.stateManager.hydrateCardData(player[zone][index]);
    const types = Array.isArray(cardData.card_types) ? cardData.card_types : [];

    if (zone === "hand") {
      if (types.includes("Land")) {
        this.stateManager.mutate(() => this.stateManager.playLandFromHand(index));
      } else {
        // Para hechizos, mostrar modal de costes alternativos
        this.showAlternativeCostModal(cardData, zone, index, (result) => {
          this.stateManager.mutate(() => {
            this.stateManager.castFromZone(zone, index, result.mode);
          });
        });
      }
    } else if (zone === "battlefield" && cardNode.classList.contains("tapped")) {
      this.stateManager.mutate(() => {
        player[zone][index].tapped = false;
      });
    } else if (zone === "battlefield") {
      this.stateManager.mutate(() => {
        player[zone][index].tapped = true;
      });
    }
  };

  // Métodos para modales
  UIController.prototype.showAlternativeCostModal = function(cardData, zone, index, callback) {
    const alternatives = window.MagicCardRules.detectAlternativeCosts(cardData);
    if (!alternatives.length) {
      callback({ mode: "normal", selectedCosts: [] });
      return;
    }

    this.pendingCastAction = { cardData, zone, index, callback };
    
    this.el.alternativeCostTitle.textContent = "Costes alternativos para " + (cardData.name || "Carta");
    this.el.alternativeCostSummary.textContent = "Selecciona los costes adicionales que quieres pagar:";
    
    this.el.alternativeCostOptions.textContent = "";
    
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
      description.textContent = this.getAlternativeCostDescription(alt.kind);
      
      content.append(title, cost, description);
      option.append(checkbox, content);
      
      option.addEventListener("click", (e) => {
        if (e.target.type !== "checkbox") {
          checkbox.checked = !checkbox.checked;
        }
        option.classList.toggle("selected", checkbox.checked);
      });
      
      this.el.alternativeCostOptions.appendChild(option);
    });
    
    this.el.alternativeCostModal.hidden = false;
  };

  UIController.prototype.getAlternativeCostDescription = function(kind) {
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
  };

  UIController.prototype.hideAlternativeCostModal = function() {
    this.el.alternativeCostModal.hidden = true;
    this.pendingCastAction = null;
  };

  UIController.prototype.cancelAlternativeCost = function() {
    if (this.pendingCastAction && this.pendingCastAction.callback) {
      this.pendingCastAction.callback({ mode: "normal", selectedCosts: [] });
    }
    this.hideAlternativeCostModal();
  };

  UIController.prototype.applyAlternativeCosts = function() {
    if (!this.pendingCastAction) return;
    
    const selectedCosts = [];
    const options = this.el.alternativeCostOptions.querySelectorAll(".alternative-cost-option");
    
    options.forEach((option) => {
      const checkbox = option.querySelector("input[type='checkbox']");
      if (checkbox.checked) {
        const altIndex = parseInt(option.dataset.altIndex);
        const alternatives = window.MagicCardRules.detectAlternativeCosts(this.pendingCastAction.cardData);
        if (alternatives[altIndex]) {
          selectedCosts.push(alternatives[altIndex]);
        }
      }
    });
    
    let mode = "normal";
    if (selectedCosts.length === 1) {
      mode = selectedCosts[0].kind;
    } else if (selectedCosts.length > 1) {
      mode = selectedCosts[0].kind;
    }
    
    this.pendingCastAction.callback({ mode, selectedCosts });
    this.hideAlternativeCostModal();
  };

  UIController.prototype.closeAllModals = function() {
    this.el.alternativeCostModal.hidden = true;
    this.el.librarySearchModal.hidden = true;
    this.el.deckLoadModal.hidden = true;
    this.pendingCastAction = null;
  };

  // Métodos de utilidad
  UIController.prototype.setStatus = function(message) {
    this.el.statusLine.textContent = message;
  };

  UIController.prototype.showDeckLoadModal = function(playerId) {
    this.pendingDeckPlayerId = playerId;
    this.el.deckLoadTitle.textContent = "Cargar mazo para " + (this.stateManager.getPlayerById(playerId)?.name || "Jugador");
    this.el.deckLoadModal.hidden = false;
  };

  UIController.prototype.hideDeckLoadModal = function() {
    this.el.deckLoadModal.hidden = true;
    this.pendingDeckPlayerId = null;
    this.el.deckLoadTextarea.value = "";
    this.el.deckLoadCommanderInput.value = "";
  };

  window.MagicUIController = UIController;
})();
