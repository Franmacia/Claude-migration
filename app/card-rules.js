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

  // ── Costes y pool de mana ─────────────────────────────────────────
  // Pool serializado como string de letras WUBRGC (ej: "WWUR" = WW + U + R).

  function parseManaPool(str) {
    const pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 };
    for (const ch of String(str || "").toUpperCase()) {
      if (Object.prototype.hasOwnProperty.call(pool, ch)) pool[ch]++;
    }
    return pool;
  }

  function serializePool(pool) {
    return ["C", "G", "R", "B", "U", "W"]
      .flatMap((color) => Array(pool[color] || 0).fill(color))
      .join("");
  }

  // Devuelve { generic, colored, hybrid, hasX, phyrexian }.
  // hasX: si el coste tiene {X}, el llamante debe resolver el valor de X aparte.
  // phyrexian: puede pagarse con mana o 2 vidas; aqui no bloquea por vida.
  function parseCostSymbols(costString) {
    const symbols = (String(costString || "").match(/\{([^}]+)\}/g) || [])
      .map((m) => m.replace(/[{}]/g, "").toUpperCase());
    let generic = 0;
    const colored = [];
    const hybrid = [];
    let hasX = false;
    let phyrexian = 0;
    for (const sym of symbols) {
      if (sym === "X") { hasX = true; continue; }
      if (sym === "") continue;
      if (/^[0-9]+$/.test(sym)) { generic += parseInt(sym, 10); continue; }
      if (sym.endsWith("/P")) {
        const base = sym.slice(0, -2);
        if ("WUBRGC".includes(base)) phyrexian += 1;
        continue;
      }
      if (sym.includes("/")) {
        const opts = sym.split("/").filter((s) => "WUBRGC".includes(s) || /^[0-9]+$/.test(s));
        if (opts.length) hybrid.push(opts);
        continue;
      }
      if ("WUBRGC".includes(sym)) colored.push(sym);
    }
    return { generic, colored, hybrid, hasX, phyrexian };
  }

  // Check sin mutar. xValue = entero a aplicar si hasX (default 0).
  function canPayCost(poolStr, costString, xValue) {
    const pool = parseManaPool(poolStr);
    const parts = parseCostSymbols(costString);
    for (const sym of parts.colored) {
      if (pool[sym] > 0) pool[sym]--; else return false;
    }
    for (const opts of parts.hybrid) {
      const pick = opts.find((c) => pool[c] > 0);
      if (pick) {
        pool[pick]--;
      } else {
        const genericChoice = opts
          .filter((opt) => /^[0-9]+$/.test(opt))
          .map((opt) => parseInt(opt, 10))
          .sort((a, b) => a - b)[0];
        if (!Number.isFinite(genericChoice)) return false;
        parts.generic += genericChoice;
      }
    }
    const totalLeft = Object.values(pool).reduce((a, b) => a + b, 0);
    const generic = parts.generic + (parts.hasX ? Math.max(0, xValue | 0) : 0);
    return totalLeft >= generic;
  }

  // Devuelve string pool restante tras pagar. No verifica; usa canPayCost antes.
  function spendCost(poolStr, costString, xValue) {
    const pool = parseManaPool(poolStr);
    const parts = parseCostSymbols(costString);
    for (const sym of parts.colored) if (pool[sym] > 0) pool[sym]--;
    for (const opts of parts.hybrid) {
      const pick = opts.find((c) => pool[c] > 0);
      if (pick) {
        pool[pick]--;
      } else {
        const genericChoice = opts
          .filter((opt) => /^[0-9]+$/.test(opt))
          .map((opt) => parseInt(opt, 10))
          .sort((a, b) => a - b)[0];
        if (Number.isFinite(genericChoice)) parts.generic += genericChoice;
      }
    }
    for (let i = 0; i < parts.phyrexian; i += 1) {
      const pick = ["W", "U", "B", "R", "G", "C"].find((color) => pool[color] > 0);
      if (pick) pool[pick]--;
    }
    let remaining = parts.generic + (parts.hasX ? Math.max(0, xValue | 0) : 0);
    for (const color of ["C", "G", "R", "B", "U", "W"]) {
      while (remaining > 0 && pool[color] > 0) { pool[color]--; remaining--; }
    }
    return serializePool(pool);
  }

  // Detecta costes alternativos en oracle: kicker, additional, flashback, etc.
  // Devuelve array [{kind, cost, raw}]. Codex usa esto para UI de opciones.
  function detectAlternativeCosts(cardData) {
    const oracle = String((cardData && cardData.oracle_text) || "");
    const out = [];
    const patterns = [
      { kind: "kicker", re: /\bkicker\s+((?:\{[^}]+\})+)/gi },
      { kind: "flashback", re: /\bflashback\s+((?:\{[^}]+\})+)/gi },
      { kind: "escape", re: /\bescape[—\-\s]+((?:\{[^}]+\})+)/gi },
      { kind: "disturb", re: /\bdisturb\s+((?:\{[^}]+\})+)/gi },
      { kind: "buyback", re: /\bbuyback\s+((?:\{[^}]+\})+)/gi },
      { kind: "overload", re: /\boverload\s+((?:\{[^}]+\})+)/gi },
      { kind: "entwine", re: /\bentwine\s+((?:\{[^}]+\})+)/gi },
      { kind: "additional", re: /as an additional cost[^.]*?((?:\{[^}]+\})+)/gi }
    ];
    patterns.forEach(({ kind, re }) => {
      let m;
      while ((m = re.exec(oracle)) !== null) out.push({ kind, cost: m[1], raw: m[0] });
    });
    return out;
  }

  function effectiveCastCost(cardData, mode, extraGeneric) {
    const data = cardData || {};
    const key = String(mode || "normal").toLowerCase();
    let cost = data.mana_cost || "";
    if (key && key !== "normal" && key !== "command") {
      const match = detectAlternativeCosts(data).find((item) => item.kind === key);
      if (match && match.cost) cost = match.cost;
    }
    const extra = Math.max(0, Number(extraGeneric || 0));
    return extra ? "{" + extra + "}" + cost : cost;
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
    manaProduction,
    parseManaPool,
    parseCostSymbols,
    canPayCost,
    spendCost,
    detectAlternativeCosts,
    effectiveCastCost
  };
})();
