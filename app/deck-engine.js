(function () {
  "use strict";

  // Acepta exports de Moxfield, MTG Goldfish, Scryfall, MTGO y formato propio.
  //
  // Cabeceras reconocidas (todas case-insensitive):
  //   Commander section : "Commander:" | "Commander (N)" | "// Commander"
  //   Deck section      : "Deck:" | "Deck (N)" | "Mainboard:" | "Mainboard (N)"
  //                       | "// Deck" | "// Main" | "// Mainboard"
  //                       | categorias Goldfish: "Creatures (N)", "Lands (N)", etc.
  //   Ignorar           : "Sideboard" | "SB: ..." | "// Sideboard"
  //                       | "Changes applied" | "#..." | lineas vacias
  //
  // Lineas de carta: "N Name" o "Nx Name" (x opcional, MTGO/Scryfall)
  //   Tag inline de comandante: "1 Name *CMDR*"
  //   Sufijo de edicion ignorado: "1 Name (SET) 123" → "Name"
  function parseDecklist(text) {
    const result = { commander: "", deck: [], errors: [] };
    // Sin seccion inicial: las lineas de carta antes de cualquier cabecera van al mazo.
    let section = "deck";

    String(text || "").split(/\r?\n/).forEach((rawLine, lineIndex) => {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) return;

      // Cabeceras de seccion comandante
      if (/^\/\/\s*commander\b/i.test(line) ||
          /^commander\s*(\(\d+\))?:?\s*$/i.test(line)) {
        section = "commander";
        return;
      }

      // Cabeceras de seccion mazo principal
      if (/^\/\/\s*(deck|main(board)?)\b/i.test(line) ||
          /^(deck|mainboard)\s*(\(\d+\))?:?\s*$/i.test(line)) {
        section = "deck";
        return;
      }

      // Sideboard / notas / cambios → ignorar
      if (/^\/\/\s*(sideboard|sb|notes?|changes?)\b/i.test(line) ||
          /^(sideboard|changes?\s+applied)\s*(\(\d+\))?:?\s*$/i.test(line) ||
          /^SB:\s*/i.test(line)) {
        section = "ignore";
        return;
      }
      if (section === "ignore") return;

      // Cabeceras de categoria Goldfish: "Creatures (27)", "Lands (37)", etc.
      // No cambian la seccion activa; simplemente se saltan.
      if (/^[A-Za-z][A-Za-z ,'-]+\s*\(\d+\)\s*$/.test(line) && !/^\d/.test(line)) return;

      // Linea de carta: "N(x) Name ..."
      const match = line.match(/^(\d+)x?\s+(.+)$/i);
      if (!match) {
        result.errors.push("Linea " + (lineIndex + 1) + " ignorada: " + line);
        return;
      }

      const quantity = Number(match[1]);
      let name = match[2].trim();

      // Tag inline de comandante: "1 Name *CMDR*"
      const isCmdr = /\*CMDR\*$/i.test(name);
      if (isCmdr) name = name.replace(/\s*\*CMDR\*$/i, "").trim();

      // Eliminar sufijo de edicion/coleccion: "Name (SET) 123 [flags]"
      name = name.replace(/\s+\([A-Z0-9]{2,6}\)\s+\d+.*$/i, "").trim();

      if (!quantity || !name) return;

      if (isCmdr || section === "commander") {
        result.commander = name;
      } else {
        for (let i = 0; i < quantity; i += 1) result.deck.push(name);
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
