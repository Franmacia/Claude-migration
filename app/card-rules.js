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

  window.MagicCardRules = {
    PERMANENT_TYPES,
    isPermanent,
    manaValue
  };
})();
