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

  function shuffleCards(cards, seed) {
    const list = cards.slice();
    for (let index = list.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(randomFloat() * (index + 1));
      const current = list[index];
      list[index] = list[swapIndex];
      list[swapIndex] = current;
    }
    return list;
  }

  function seededRandom(seedText) {
    let hash = 2166136261;
    String(seedText || "seed").split("").forEach((char) => {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    });
    return function () {
      hash += 0x6D2B79F5;
      let value = hash;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function randomFloat() {
    if (window.crypto && crypto.getRandomValues) {
      const bucket = new Uint32Array(1);
      crypto.getRandomValues(bucket);
      return bucket[0] / 4294967296;
    }
    return Math.random();
  }

  function drawCards(player, count) {
    const drawn = [];
    for (let index = 0; index < count; index += 1) {
      if (!player.library.length) break;
      drawn.push(player.library.shift());
    }
    player.libraryCount = player.library.length;
    player.hand.push(...drawn);
    player.handCount = player.hand.length;
    return drawn;
  }

  window.MagicDeckEngine = {
    parseDecklist,
    summarizeDeckCards,
    shuffleCards,
    seededRandom,
    drawCards
  };
})();
