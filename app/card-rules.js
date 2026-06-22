(function () {
  "use strict";

  // Predicados de reglas compartidos por rules-engine, library-search y card-analyzer.
  // Fuente unica para evitar definiciones divergentes (antes isPermanent variaba
  // entre modulos: unos incluian Land y otros no).

  // En MTG son permanentes: artefacto, batalla, criatura, encantamiento, tierra y
  // planeswalker. (Instantaneo y conjuro NO son permanentes.)
  const PERMANENT_TYPES = ["Artifact", "Battle", "Creature", "Enchantment", "Land", "Planeswalker"];

  function isPermanent(types) {
    const list = Array.isArray(types) ? types : [];
    return list.some((type) => PERMANENT_TYPES.includes(type));
  }

  // Valor de mana a partir del coste "{2}{U}{B}". Cada simbolo numerico suma su
  // valor; cada simbolo no numerico (color, hibrido, etc.) suma 1. {X} cuenta 1.
  function manaValue(cost) {
    const text = String(cost || "");
    let total = 0;
    const symbols = text.match(/\{[^}]+\}/g) || [];
    symbols.forEach((symbol) => {
      const clean = symbol.replace(/[{}]/g, "");
      const numeric = Number(clean);
      total += Number.isFinite(numeric) ? numeric : 1;
    });
    return total;
  }

  function hasManaAbility(cardData) {
    const oracle = String((cardData && cardData.oracle_text) || "").toLowerCase();
    return /\badd\b/.test(oracle) && !/\btarget\b/.test(oracle);
  }

  function manaProduction(cardData, chooseColor) {
    if (!cardData) return null;
    const basicMap = { Forest: "G", Island: "U", Mountain: "R", Plains: "W", Swamp: "B" };
    const basicColors = (cardData.subtypes || []).map((subtype) => basicMap[subtype]).filter(Boolean);
    if ((cardData.card_types || []).includes("Land")) {
      if (basicColors.length > 1) return chooseManaColor(basicColors, cardData.name, chooseColor);
      if (basicColors.length === 1) return basicColors[0];
    }

    const oracle = String(cardData.oracle_text || "");
    const lower = oracle.toLowerCase();
    if (!hasManaAbility(cardData)) return null;

    const dual = lower.match(/add \{([wubrgc])\} or \{([wubrgc])\}/);
    if (dual) return chooseManaColor([dual[1].toUpperCase(), dual[2].toUpperCase()], cardData.name, chooseColor);
    if (/add one mana of any color/.test(lower)) return chooseManaColor(["W", "U", "B", "R", "G"], cardData.name, chooseColor);

    const addSymbols = oracle.match(/add ((?:\{[WUBRGC]\})+)/i);
    if (addSymbols) return (addSymbols[1].match(/\{[WUBRGC]\}/gi) || []).map((symbol) => symbol.replace(/[{}]/g, "").toUpperCase()).join("");
    return null;
  }

  function chooseManaColor(options, sourceName, chooseColor) {
    if (typeof chooseColor !== "function") return options[0] || null;
    const choice = String(chooseColor(options, sourceName) || "").toUpperCase();
    return options.includes(choice) ? choice : options[0] || null;
  }

  window.MagicCardRules = {
    PERMANENT_TYPES,
    isPermanent,
    manaValue,
    hasManaAbility,
    manaProduction
  };
})();
