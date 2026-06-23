(function() {
  "use strict";

  // CardEngineIndexer - Auto-genera y mantiene el índice de cartas para optimizaciones
  function CardEngineIndexer() {
    this.index = null;
    this.isGenerating = false;
    this.generationQueue = [];
  }

  CardEngineIndexer.prototype.initialize = function() {
    this.loadExistingIndex();
    this.scheduleGeneration();
  };

  CardEngineIndexer.prototype.loadExistingIndex = function() {
    try {
      const response = fetch('./database/card-engine-index.json');
      if (response.ok) {
        response.then(r => r.json()).then(data => {
          this.index = data;
        }).catch(() => {
          this.createEmptyIndex();
        });
      } else {
        this.createEmptyIndex();
      }
    } catch (e) {
      this.createEmptyIndex();
    }
  };

  CardEngineIndexer.prototype.createEmptyIndex = function() {
    this.index = {
      version: 1,
      generated_at: new Date().toISOString(),
      source: "auto-generated",
      cards: {},
      pending_lookups: [],
      pending_total: 0
    };
  };

  CardEngineIndexer.prototype.scheduleGeneration = function() {
    if (this.isGenerating) return;
    
    // Esperar a que el DOM esté completamente cargado
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        setTimeout(() => this.generateIndex(), 1000);
      });
    } else {
      setTimeout(() => this.generateIndex(), 1000);
    }
  };

  CardEngineIndexer.prototype.generateIndex = function() {
    if (this.isGenerating) return;
    
    this.isGenerating = true;
    console.log("Generando card-engine-index...");
    
    try {
      const cardCatalog = this.getCardCatalog();
      const indexData = this.processCardCatalog(cardCatalog);
      
      this.index = {
        version: 1,
        generated_at: new Date().toISOString(),
        source: "auto-generated",
        cards: indexData.cards,
        pending_lookups: indexData.pending_lookups,
        pending_total: indexData.pending_total
      };
      
      // Guardar índice generado
      this.saveIndex();
      
      console.log("Card-engine-index generado con éxito:", {
        totalCards: Object.keys(this.index.cards).length,
        pendingLookups: this.index.pending_total
      });
      
    } catch (error) {
      console.error("Error generando card-engine-index:", error);
    } finally {
      this.isGenerating = false;
    }
  };

  CardEngineIndexer.prototype.getCardCatalog = function() {
    // Intentar obtener el catálogo de diferentes fuentes
    if (window.MagicCardDatabase && window.MagicCardDatabase.builtInCardCatalog) {
      return window.MagicCardDatabase.builtInCardCatalog;
    }
    
    if (window.TabletopMagic && window.TabletopMagic.stateController) {
      const state = window.TabletopMagic.stateController.getState();
      if (state.cardCatalog) {
        return state.cardCatalog;
      }
    }
    
    // Fallback: leer del estado local
    try {
      const localState = localStorage.getItem("partidas-de-magic-tabletop-state-v1");
      if (localState) {
        const parsed = JSON.parse(localState);
        if (parsed.cardCatalog) {
          return parsed.cardCatalog;
        }
      }
    } catch (e) {
      // Ignorar errores
    }
    
    return {};
  };

  CardEngineIndexer.prototype.processCardCatalog = function(catalog) {
    const cards = {};
    const pendingLookups = [];
    
    Object.keys(catalog).forEach(cardName => {
      const cardData = catalog[cardName];
      
      if (!cardData || typeof cardData !== "object") {
        pendingLookups.push({
          name: cardName,
          reason: "invalid_data",
          timestamp: new Date().toISOString()
        });
        return;
      }
      
      try {
        const processedCard = this.processCard(cardName, cardData);
        if (processedCard) {
          cards[cardName] = processedCard;
        } else {
          pendingLookups.push({
            name: cardName,
            reason: "processing_failed",
            timestamp: new Date().toISOString()
          });
        }
      } catch (error) {
        pendingLookups.push({
          name: cardName,
          reason: "processing_error",
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    });
    
    return {
      cards,
      pending_lookups: pendingLookups,
      pending_total: pendingLookups.length
    };
  };

  CardEngineIndexer.prototype.processCard = function(name, cardData) {
    const oracle = (cardData.oracle_text || "").toLowerCase();
    const types = Array.isArray(cardData.card_types) ? cardData.card_types : [];
    
    // Extraer información clave para optimizaciones
    const processed = {
      name: name,
      types: types,
      cmc: this.calculateCMC(cardData.mana_cost || ""),
      colors: this.extractColors(cardData.mana_cost || ""),
      keywords: this.extractKeywords(oracle),
      abilities: this.extractAbilities(oracle),
      alternative_costs: this.extractAlternativeCosts(oracle),
      power: cardData.power,
      toughness: cardData.toughness,
      loyalty: cardData.loyalty,
      is_permanent: this.isPermanent(types),
      is_creature: types.includes("Creature"),
      is_land: types.includes("Land"),
      is_instant: types.includes("Instant"),
      is_sorcery: types.includes("Sorcery"),
      has_flash: this.hasFlash(oracle),
      has_flying: oracle.includes("flying") || oracle.includes("vuelo"),
      has_trample: oracle.includes("trample") || oracle.includes("atropello"),
      has_haste: oracle.includes("haste") || oracle.includes("prisa"),
      has_deathtouch: oracle.includes("deathtouch") || oracle.includes("muerte al tacto"),
      has_first_strike: oracle.includes("first strike") || oracle.includes("golpe primero"),
      has_double_strike: oracle.includes("double strike") || oracle.includes("golpe doble"),
      has_vigilance: oracle.includes("vigilance") || oracle.includes("vigilia"),
      has_hexproof: oracle.includes("hexproof") || oracle.includes("prova hechicería"),
      has_indestructible: oracle.includes("indestructible") || oracle.includes("indestructible"),
      can_be_cast_from_graveyard: this.canBeCastFromGraveyard(oracle),
      can_be_cast_from_exile: this.canBeCastFromExile(oracle),
      has_activated_abilities: this.hasActivatedAbilities(oracle),
      mana_producers: this.extractManaProducers(oracle),
      card_draw: this.hasCardDraw(oracle),
      removal: this.hasRemoval(oracle),
      tokens: this.extractTokens(oracle)
    };
    
    return processed;
  };

  CardEngineIndexer.prototype.calculateCMC = function(manaCost) {
    if (!manaCost) return 0;
    
    let cmc = 0;
    const numbers = manaCost.match(/\{(\d+)\}/g);
    if (numbers) {
      numbers.forEach(num => {
        cmc += parseInt(num.replace(/[{}]/g, ''), 10);
      });
    }
    
    const symbols = manaCost.match(/\{[^}]+\}/g);
    if (symbols) {
      cmc += symbols.length - (numbers ? numbers.length : 0);
    }
    
    return cmc;
  };

  CardEngineIndexer.prototype.extractColors = function(manaCost) {
    if (!manaCost) return [];
    
    const colorMap = {
      'W': 'white',
      'U': 'blue', 
      'B': 'black',
      'R': 'red',
      'G': 'green'
    };
    
    const colors = [];
    Object.keys(colorMap).forEach(symbol => {
      if (manaCost.includes('{' + symbol + '}')) {
        colors.push(colorMap[symbol]);
      }
    });
    
    return colors;
  };

  CardEngineIndexer.prototype.extractKeywords = function(oracle) {
    const keywords = [];
    const keywordPatterns = [
      'deathtouch', 'defender', 'double strike', 'equip', 'first strike',
      'flash', 'flying', 'haste', 'hexproof', 'indestructible', 'intimidate',
      'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'ward',
      'muerte al tacto', 'defensor', 'golpe doble', 'equipar', 'golpe primero',
      'destello', 'vuelo', 'prisa', 'prova hechicería', 'indestructible',
      'intimidar', 'lazo vital', 'amenaza', 'alcance', 'atropello', 'vigilia', 'guardia'
    ];
    
    keywordPatterns.forEach(keyword => {
      if (oracle.includes(keyword)) {
        keywords.push(keyword);
      }
    });
    
    return keywords;
  };

  CardEngineIndexer.prototype.extractAbilities = function(oracle) {
    const abilities = [];
    
    // Detectar patrones de habilidades
    if (oracle.includes(':')) {
      const activatedAbilities = oracle.match(/[^.]*:[^.]*\./g) || [];
      abilities.push(...activatedAbilities.map(ability => ability.trim()));
    }
    
    // Triggered abilities
    if (oracle.includes('when') || oracle.includes('whenever') || oracle.includes('at')) {
      abilities.push('triggered_ability');
    }
    
    return abilities;
  };

  CardEngineIndexer.prototype.extractAlternativeCosts = function(oracle) {
    const costs = [];
    const patterns = [
      { kind: 'kicker', regex: /\bkicker\s+((?:\{[^}]+\})+)/gi },
      { kind: 'flashback', regex: /\bflashback\s+((?:\{[^}]+\})+)/gi },
      { kind: 'escape', regex: /\bescape[—\-\s]+((?:\{[^}]+\})+)/gi },
      { kind: 'disturb', regex: /\bdisturb\s+((?:\{[^}]+\})+)/gi },
      { kind: 'buyback', regex: /\bbuyback\s+((?:\{[^}]+\})+)/gi },
      { kind: 'overload', regex: /\boverload\s+((?:\{[^}]+\})+)/gi },
      { kind: 'entwine', regex: /\bentwine\s+((?:\{[^}]+\})+)/gi }
    ];
    
    patterns.forEach(({ kind, regex }) => {
      let match;
      while ((match = regex.exec(oracle)) !== null) {
        costs.push({
          kind: kind,
          cost: match[1],
          raw: match[0]
        });
      }
    });
    
    return costs;
  };

  CardEngineIndexer.prototype.isPermanent = function(types) {
    const permanentTypes = ["Creature", "Artifact", "Enchantment", "Land", "Planeswalker"];
    return permanentTypes.some(type => types.includes(type));
  };

  CardEngineIndexer.prototype.hasFlash = function(oracle) {
    return oracle.includes('flash') || oracle.includes('destello');
  };

  CardEngineIndexer.prototype.canBeCastFromGraveyard = function(oracle) {
    const keywords = ['flashback', 'escape', 'disturb', 'retrospectiva', 'recargar', 'escapatoria', 'secuela'];
    return keywords.some(keyword => oracle.includes(keyword));
  };

  CardEngineIndexer.prototype.canBeCastFromExile = function(oracle) {
    const keywords = ['foretell', 'suspend', 'adventure', 'profetizar', 'suspender', 'aventura'];
    return keywords.some(keyword => oracle.includes(keyword)) ||
           (oracle.includes('you may cast') && oracle.includes('from exile'));
  };

  CardEngineIndexer.prototype.hasActivatedAbilities = function(oracle) {
    return oracle.includes(':') && !oracle.toLowerCase().includes('http');
  };

  CardEngineIndexer.prototype.extractManaProducers = function(oracle) {
    const producers = [];
    const patterns = [
      /{t}: add ({[wubrgWUBRG]})./gi,
      /{t}: add one mana of any color/gi,
      /tap: add ({[wubrgWUBRG]})./gi
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(oracle)) !== null) {
        producers.push(match[1] || 'any');
      }
    });
    
    return [...new Set(producers)]; // Eliminar duplicados
  };

  CardEngineIndexer.prototype.hasCardDraw = function(oracle) {
    const patterns = [
      /draw \d+ cards?/gi,
      /draw a card/gi,
      /roba \d+ cartas?/gi,
      /roba una carta/gi
    ];
    
    return patterns.some(pattern => pattern.test(oracle));
  };

  CardEngineIndexer.prototype.hasRemoval = function(oracle) {
    const patterns = [
      /destroy target/gi,
      /exile target/gi,
      /deal \d+ damage to target/gi,
      /counter target/gi,
      /destruye objetivo/gi,
      /exilia objetivo/gi,
      /haz \d+ daños a objetivo/gi,
      /contrarresta objetivo/gi
    ];
    
    return patterns.some(pattern => pattern.test(oracle));
  };

  CardEngineIndexer.prototype.extractTokens = function(oracle) {
    const tokens = [];
    const patterns = [
      /create (\d+) .* token/gi,
      /create .* (\d+) .* tokens?/gi,
      /crea (\d+) .* ficha/gi,
      /crea .* (\d+) .* fichas?/gi
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(oracle)) !== null) {
        tokens.push({
          count: parseInt(match[1]) || 1,
          type: match[0]
        });
      }
    });
    
    return tokens;
  };

  CardEngineIndexer.prototype.saveIndex = function() {
    try {
      // En un entorno real, esto guardaría el archivo
      // Por ahora, solo lo guardamos en localStorage para referencia
      localStorage.setItem("card-engine-index-cache", JSON.stringify(this.index));
      
      // También lo exponemos globalmente para que otros módulos puedan usarlo
      window.CardEngineIndex = this.index;
      
      console.log("Card-engine-index guardado en cache local");
    } catch (error) {
      console.error("Error guardando card-engine-index:", error);
    }
  };

  CardEngineIndexer.prototype.getIndex = function() {
    return this.index;
  };

  CardEngineIndexer.prototype.getCard = function(name) {
    return this.index?.cards?.[name] || null;
  };

  CardEngineIndexer.prototype.searchCards = function(criteria) {
    if (!this.index?.cards) return [];
    
    const cards = Object.values(this.index.cards);
    
    return cards.filter(card => {
      // Filtrar por diferentes criterios
      if (criteria.types && !criteria.types.some(type => card.types.includes(type))) {
        return false;
      }
      
      if (criteria.colors && !criteria.colors.some(color => card.colors.includes(color))) {
        return false;
      }
      
      if (criteria.cmcMin !== undefined && card.cmc < criteria.cmcMin) {
        return false;
      }
      
      if (criteria.cmcMax !== undefined && card.cmc > criteria.cmcMax) {
        return false;
      }
      
      if (criteria.keywords && !criteria.keywords.some(keyword => card.keywords.includes(keyword))) {
        return false;
      }
      
      if (criteria.hasRemoval && !card.removal) {
        return false;
      }
      
      if (criteria.hasCardDraw && !card.card_draw) {
        return false;
      }
      
      return true;
    });
  };

  // Inicializar automáticamente
  const indexer = new CardEngineIndexer();
  
  // Exponer API global
  window.MagicCardEngineIndexer = indexer;
  
  // Auto-inicialización
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => indexer.initialize());
  } else {
    indexer.initialize();
  }

})();
