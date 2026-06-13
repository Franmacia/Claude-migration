(function () {
  "use strict";

  function parseDecklist(text) {
    const result = {
      commander: "",
      deck: [],
      errors: []
    };
    let section = "";
    String(text || "").split(/\r?\n/).forEach((rawLine, lineIndex) => {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) return;
      if (/^commander:?$/i.test(line)) {
        section = "commander";
        return;
      }
      if (/^deck:?$/i.test(line)) {
        section = "deck";
        return;
      }
      if (/^changes applied:?$/i.test(line)) {
        section = "notes";
        return;
      }
      if (section === "notes") return;
      const match = line.match(/^(\d+)\s+(.+)$/);
      if (!match) {
        result.errors.push("Linea " + (lineIndex + 1) + " ignorada: " + line);
        return;
      }
      const quantity = Number(match[1]);
      const name = match[2].trim();
      if (!quantity || !name) return;
      if (section === "commander") {
        result.commander = name;
      } else if (section === "deck") {
        for (let index = 0; index < quantity; index += 1) result.deck.push(name);
      }
    });
    return result;
  }

  function summarizeDeckCards(deck, commander) {
    const counts = {};
    if (commander) counts[commander] = (counts[commander] || 0) + 1;
    deck.forEach((name) => {
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.keys(counts).sort().map((name) => ({
      name,
      quantity: counts[name]
    }));
  }

  // Barajado Fisher-Yates con ALEATORIEDAD REAL (crypto), NO determinista.
  // Intencional: queremos RNG total como en una partida real, no reproducible.
  // El 2º argumento (seed) se ignora a propósito; no reintroducir determinismo aqui.
  function shuffleCards(cards) {
    const list = cards.slice();
    for (let index = list.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(randomFloat() * (index + 1));
      const current = list[index];
      list[index] = list[swapIndex];
      list[swapIndex] = current;
    }
    return list;
  }

  function randomFloat() {
    if (window.crypto && crypto.getRandomValues) {
      const bucket = new Uint32Array(1);
      crypto.getRandomValues(bucket);
      return bucket[0] / 4294967296;
    }
    return Math.random();
  }

  window.MagicDeckEngine = {
    parseDecklist,
    summarizeDeckCards,
    shuffleCards
  };
})();
