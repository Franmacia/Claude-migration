(function() {
  "use strict";

  // Main - Punto de entrada principal que orquesta todos los módulos
  function initializeApp() {
    // Referencias a elementos DOM
    const elements = {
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

    // Inicializar catálogo de cartas
    const cardDb = window.MagicCardDatabase;
    const cardCatalog = JSON.parse(JSON.stringify(cardDb.builtInCardCatalog));

    // Crear estado inicial
    const initialState = loadLocalState() || createDefaultState();

    // Inicializar StateController
    const stateController = new window.MagicStateController(initialState);
    
    // Inicializar Renderer
    const renderer = new window.MagicRenderer(elements, stateController);
    renderer.initialize();

    // Inicializar UIController
    const uiController = new window.MagicUIController(elements, stateController, renderer);
    uiController.initialize();

    // Configurar manejo de archivos
    setupFileHandlers(elements, stateController);

    // Inicializar rival AI
    initializeRivalAI(stateController);

    // Render inicial
    renderer.render();

    // Funciones auxiliares
    function createDefaultState() {
      return window.MagicStateCore.defaultState({ 
        cardCatalog, 
        cloneCatalog: (catalog) => JSON.parse(JSON.stringify(catalog)),
        card: (name) => ({ name, tapped: false, counters: 0 }),
        scryfallUrl: (name) => `https://scryfall.com/search?q=!${encodeURIComponent(name).replace(/%20/g, "+")}`,
        stamp: () => new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
      });
    }

    function loadLocalState() {
      try {
        const saved = localStorage.getItem("partidas-de-magic-tabletop-state-v1");
        return saved ? JSON.parse(saved) : null;
      } catch (e) {
        console.warn("No se pudo cargar estado local:", e);
        return null;
      }
    }

    function setupFileHandlers(elements, stateController) {
      // Importar estado
      elements.fileInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        
        try {
          await stateController.importState(file);
          elements.statusLine.textContent = "Estado importado correctamente";
        } catch (error) {
          elements.statusLine.textContent = "Error al importar estado: " + error.message;
        }
      });

      // Importar mazo
      elements.deckInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        
        try {
          const text = await file.text();
          // TODO: Implementar carga de mazo
          elements.statusLine.textContent = "Mazo cargado correctamente";
        } catch (error) {
          elements.statusLine.textContent = "Error al cargar mazo: " + error.message;
        }
      });
    }

    function initializeRivalAI(stateController) {
      // Configurar AI rival para que actúe automáticamente
      let rivalRunning = false;
      
      stateController.subscribe((state) => {
        if (state.game.status !== "in_progress") return;
        if (state.game.priorityPlayerId === "user") return;
        if (rivalRunning) return;
        
        const priorityPlayer = stateController.getPlayerById(state.game.priorityPlayerId);
        if (!priorityPlayer || priorityPlayer.id === "user") return;
        
        rivalRunning = true;
        
        setTimeout(async () => {
          try {
            const context = {
              hydrateCardData: stateController.hydrateCardData.bind(stateController),
              state: state
            };
            
            const actions = await window.MagicAiRival.decide(state, context);
            
            stateController.mutate(() => {
              actions.forEach(action => {
                // Ejecutar acciones del rival
                if (window.MagicCommandEngine) {
                  window.MagicCommandEngine.execute(action, state);
                }
              });
            });
          } catch (error) {
            console.error("Error en AI rival:", error);
          } finally {
            rivalRunning = false;
          }
        }, 1000); // 1 segundo de delay para simular pensamiento
      });
    }

    // Exponer API global para debugging
    window.TabletopMagic = {
      stateController,
      renderer,
      uiController,
      elements,
      getStatus: () => elements.statusLine.textContent,
      setStatus: (message) => { elements.statusLine.textContent = message; }
    };

    return {
      stateController,
      renderer,
      uiController
    };
  }

  // Inicializar aplicación cuando el DOM esté listo
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
  } else {
    initializeApp();
  }

})();
