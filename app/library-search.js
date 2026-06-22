(function () {
  "use strict";

  function maybeOpen(player, sourceData, context) {
    if (!player || !sourceData || !sourceData.oracle_text) return;
    if (!/search .*library|search your library|searches? .* library|reveals? the top card of .*library/i.test(sourceData.oracle_text)) return;
    const search = inferLibrarySearch(sourceData);
    const eachAll = /\beach player searches\b/i.test(sourceData.oracle_text);
    const eachOpponent = /\beach opponent searches\b/i.test(sourceData.oracle_text);
    if (eachAll || eachOpponent) {
      const queue = eachAll
        ? context.state.players.slice()
        : context.state.players.filter((p) => p.id !== player.id);
      const configs = queue.map((p) => ({ playerId: p.id, sourceName: sourceData.name, search }));
      if (configs.length) openSearchConfig(configs[0], context, configs.slice(1));
      return;
    }
    openSearchConfig({ playerId: player.id, sourceName: sourceData.name, search }, context, []);
  }

  function openSearchConfig(config, context, pending) {
    const player = context.state.players.find((p) => p.id === config.playerId);
    if (!player) {
      if (pending.length) openSearchConfig(pending[0], context, pending.slice(1));
      return;
    }
    const search = config.search;
    if (search.shuffleBeforeReveal && context.shuffleCards) {
      player.library = context.shuffleCards(player.library);
      player.libraryCount = player.library.length;
      if (context.stamp) context.state.log.unshift({ time: context.stamp(), text: player.name + " baraja antes de revelar con " + config.sourceName + "." });
    }
    context.state.ui.librarySearch = {
      playerId: player.id,
      sourceName: config.sourceName,
      filter: search.filter,
      destination: search.destination,
      shuffle: search.shuffle,
      shuffleBeforeReveal: search.shuffleBeforeReveal,
      reveal: search.reveal,
      tapped: search.tapped,
      note: search.note,
      maxCount: search.maxCount || 1,
      pickedCount: 0,
      excludeNames: [],
      pendingSearches: pending
    };
  }

  function closeCurrent(context) {
    const search = context.state.ui.librarySearch;
    const pending = search && search.pendingSearches;
    context.state.ui.librarySearch = null;
    if (pending && pending.length) openSearchConfig(pending[0], context, pending.slice(1));
  }

  function searchPlayerForEffect(fallbackPlayer, sourceData, targetText, context) {
    const oracle = String(sourceData.oracle_text || "").toLowerCase();
    const needsTargetPlayer = /target player|target opponent|its controller|that player|opponent's library|owner of target|shuffles it into their library/.test(oracle);
    if (!needsTargetPlayer) return fallbackPlayer;
    const target = String(targetText || "").toLowerCase();
    const matched = context.state.players.find((player) =>
      target.includes(player.name.toLowerCase()) || target.includes(player.id.toLowerCase())
    );
    if (matched) return matched;
    if (context.state.players.length <= 1) return fallbackPlayer;
    const names = context.state.players.map((player, index) => (index + 1) + ". " + player.name).join("\n");
    const answer = window.prompt("¿Qué jugador busca en su biblioteca?\n" + names, "1");
    const chosen = context.state.players[Number(answer) - 1];
    return chosen || fallbackPlayer;
  }

  function inferLibrarySearch(sourceData) {
    const oracle = String(sourceData.oracle_text || "").toLowerCase();
    const special = inferSpecialLibrarySearch(sourceData, oracle);
    if (special) return special;
    const filter = { kind: "any", label: "cualquier carta" };
    const landTypes = ["plains", "island", "swamp", "mountain", "forest"];
    const matchedLandTypes = landTypes.filter((type) => oracle.includes(type));
    const namedMatch = String(sourceData.oracle_text || "").match(/card named ([^.]+)/i);
    const manaValueAtMost = oracle.match(/mana value (\d+) or less|mana value less than or equal to (\d+)|converted mana cost (\d+) or less/);
    const manaValueAtLeast = oracle.match(/mana value (\d+) or (?:greater|more)|converted mana cost (\d+) or (?:greater|more)/);
    const manaValueExact = oracle.match(/mana value (\d+)|converted mana cost (\d+)/);

    const typecycling = inferTypecyclingFilter(oracle);

    if (namedMatch) {
      filter.kind = "named";
      filter.name = namedMatch[1].trim().replace(/[".]+$/g, "");
      filter.label = "carta llamada " + filter.name;
    } else if (typecycling) {
      Object.assign(filter, typecycling);
    } else if (oracle.includes("basic land")) {
      filter.kind = "basic_land";
      filter.label = "tierra basica";
    } else if (matchedLandTypes.length) {
      filter.kind = "land_subtype";
      filter.subtypes = matchedLandTypes.map(capitalize);
      filter.label = "tierra " + filter.subtypes.join(" o ");
    } else if (oracle.includes("land card") || oracle.includes("landcycling")) {
      filter.kind = "land";
      filter.label = "tierra";
    } else if (oracle.includes("card with the same mana value") || oracle.includes("same converted mana cost") || oracle.includes("transmute")) {
      filter.kind = "mana_value";
      filter.value = manaValue(sourceData.mana_cost);
      filter.label = "valor de mana " + filter.value;
    } else if (manaValueAtMost) {
      filter.kind = "mana_value_lte";
      filter.value = Number(manaValueAtMost[1] || manaValueAtMost[2] || manaValueAtMost[3]);
      filter.label = "valor de mana " + filter.value + " o menos";
    } else if (manaValueAtLeast) {
      filter.kind = "mana_value_gte";
      filter.value = Number(manaValueAtLeast[1] || manaValueAtLeast[2]);
      filter.label = "valor de mana " + filter.value + " o mayor";
    } else if (manaValueExact) {
      filter.kind = "mana_value";
      filter.value = Number(manaValueExact[1] || manaValueExact[2]);
      filter.label = "valor de mana " + filter.value;
    } else if (oracle.includes("creature card") || oracle.includes("creaturecycling")) {
      filter.kind = "type";
      filter.types = ["Creature"];
      filter.label = "criatura";
    } else if (oracle.includes("instant or sorcery")) {
      filter.kind = "type";
      filter.types = ["Instant", "Sorcery"];
      filter.label = "instantaneo o conjuro";
    } else if (oracle.includes("instant card")) {
      filter.kind = "type";
      filter.types = ["Instant"];
      filter.label = "instantaneo";
    } else if (oracle.includes("sorcery card")) {
      filter.kind = "type";
      filter.types = ["Sorcery"];
      filter.label = "conjuro";
    } else if (oracle.includes("artifact card") || oracle.includes("artifactcycling")) {
      filter.kind = "type";
      filter.types = ["Artifact"];
      filter.label = "artefacto";
    } else if (oracle.includes("enchantment card") || oracle.includes("enchantmentcycling")) {
      filter.kind = "type";
      filter.types = ["Enchantment"];
      filter.label = "encantamiento";
    }

    const destination = inferLibraryDestination(oracle);
    const shuffleMentioned = oracle.includes("shuffle");
    // "shuffle ... and put ... on top" means shuffle first, then place on top
    const shuffleFirst = destination === "top" && shuffleMentioned && /shuffle.*on top|on top.*shuffle/.test(oracle);

    const upToMatch = oracle.match(/up to (one|two|three|four|five|six|seven|\d+)/);
    const numberWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
    const maxCount = upToMatch ? (numberWords[upToMatch[1]] || Number(upToMatch[1]) || 1) : 1;

    return {
      filter,
      destination,
      shuffle: shuffleMentioned && !shuffleFirst,
      shuffleFirst,
      reveal: oracle.includes("reveal"),
      tapped: /battlefield tapped|onto the battlefield tapped|enters? tapped/.test(oracle),
      maxCount,
      note: "Filtro inferido desde " + sourceData.name + "."
    };
  }

  function inferSpecialLibrarySearch(sourceData, oracle) {
    if (!/shuffles? it into (?:his|her|their|its)(?: owner's)? library/.test(oracle)) return null;
    if (!/reveals? the top card of (?:his|her|their|its|that player's|its owner's) library/.test(oracle)) return null;
    if (!/permanent card/.test(oracle)) return null;
    return {
      filter: { kind: "top_reveal", label: "carta superior revelada" },
      destination: "chaos_warp_reveal",
      shuffle: false,
      shuffleBeforeReveal: true,
      reveal: true,
      tapped: false,
      maxCount: 1,
      note: "Revela la carta superior tras barajar el permanente objetivo en la biblioteca."
    };
  }

  function inferTypecyclingFilter(oracle) {
    const match = oracle.match(/([a-z]+(?: [a-z]+)?)cycling\b/);
    if (!match) return null;
    const cyclingType = match[1].trim();
    const typeMap = {
      artifact: "Artifact",
      creature: "Creature",
      enchantment: "Enchantment",
      instant: "Instant",
      land: "Land",
      planeswalker: "Planeswalker",
      sorcery: "Sorcery"
    };
    if (cyclingType === "basic land") {
      return { kind: "basic_land", label: "tierra basica" };
    }
    if (typeMap[cyclingType]) {
      return { kind: "type", types: [typeMap[cyclingType]], label: typeMap[cyclingType].toLowerCase() };
    }
    const landSubtypes = ["plains", "island", "swamp", "mountain", "forest"];
    if (landSubtypes.includes(cyclingType)) {
      return { kind: "land_subtype", subtypes: [capitalize(cyclingType)], label: "tierra " + capitalize(cyclingType) };
    }
    return { kind: "subtype", subtypes: [capitalize(cyclingType)], label: "subtipo " + capitalize(cyclingType) };
  }

  function inferLibraryDestination(oracle) {
    if (/onto the battlefield|on to the battlefield/.test(oracle)) return "battlefield";
    if (/into your graveyard|into their graveyard|mill /.test(oracle)) return "graveyard";
    if (/exile /.test(oracle)) return "exile";
    if (/on top of your library|on top/.test(oracle)) return "top";
    return "hand";
  }

  function render(context) {
    const search = context.state.ui.librarySearch;
    context.el.librarySearchModal.hidden = !search;
    context.el.librarySearchCarousel.textContent = "";
    if (!search) return;
    const player = context.playerById(search.playerId);
    const library = player ? player.library : [];
    const filterWithExcludes = Object.assign({}, search.filter, { excludeNames: search.excludeNames });
    const eligible = library
      .map((name, index) => ({ name, index, data: context.hydrateCardData(name) }))
      .filter((entry) => matches(entry.name, filterWithExcludes, context, entry));
    context.el.librarySearchTitle.textContent = "Buscar en biblioteca";
    context.el.librarySearchSummary.textContent = [
      player ? player.name : "",
      search.sourceName,
      "Filtro: " + (search.filter && search.filter.label || "cualquier carta"),
      "Destino: " + search.destination,
      search.tapped ? "entra girada" : "",
      search.reveal ? "revelar" : "",
      search.shuffleBeforeReveal ? "barajado previo" : "",
      search.shuffle ? "barajar despues" : "",
      search.pendingSearches && search.pendingSearches.length ? (search.pendingSearches.length + " jugador/es pendiente/s") : ""
    ].filter(Boolean).join(" | ");
    const pickProgress = search.maxCount > 1
      ? (search.pickedCount + " de " + search.maxCount + " elegidas. "): "";
    context.el.librarySearchStatus.textContent = pickProgress + eligible.length + " elegible" + (eligible.length === 1 ? "" : "s") + " de " + library.length + " cartas.";

    if (!eligible.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No hay cartas elegibles para este efecto.";
      context.el.librarySearchCarousel.appendChild(empty);
      return;
    }

    eligible.forEach((entry) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "library-search-choice";
      button.dataset.libraryIndex = String(entry.index);
      button.appendChild(proxy(entry.data, context));
      context.el.librarySearchCarousel.appendChild(button);
    });
  }

  function proxy(cardData, context) {
    return context.buildCardVisual(cardData, {
      tone: "tone-library",
      metaText: cardData.type_line || "",
      expansion: context.cardExpansion(cardData, { zone: "Biblioteca", player: context.playerName(context.state.ui.librarySearch.playerId) })
    });
  }

  function complete(libraryIndex, context) {
    const search = context.state.ui.librarySearch;
    if (!search) return;
    const player = context.playerById(search.playerId);
    if (!player || !player.library[libraryIndex]) return;
    const name = player.library[libraryIndex];
    const filterWithExcludes = Object.assign({}, search.filter, { excludeNames: search.excludeNames });
    if (!matches(name, filterWithExcludes, context, { index: libraryIndex })) return;
    player.library.splice(libraryIndex, 1);
    player.libraryCount = player.library.length;
    if (search.shuffleFirst) shufflePlayerLibrary(player, "baraja antes de colocar encima con " + search.sourceName + ".", context);
    moveResult(player, name, search.destination, search, context);
    context.registerSeen(name, player.name, search.destination, "Buscada en biblioteca con " + search.sourceName + ".");
    context.state.log.unshift({ time: context.stamp(), text: player.name + " busca " + name + " con " + search.sourceName + " -> " + search.destination + "." });
    search.pickedCount += 1;
    search.excludeNames.push(name);
    if (search.pickedCount < search.maxCount && player.library.length > 0) return;
    if (search.shuffle) shufflePlayerLibrary(player, "baraja despues de buscar con " + search.sourceName + ".", context);
    closeCurrent(context);
  }

  function moveResult(player, name, destination, search, context) {
    if (destination === "battlefield") {
      const permanent = context.card(name);
      if (search && search.tapped) permanent.tapped = true;
      player.battlefield.push(permanent);
      return;
    }
    if (destination === "graveyard") {
      player.graveyard.push(context.card(name));
      return;
    }
    if (destination === "exile") {
      player.exile.push(context.card(name));
      return;
    }
    if (destination === "top") {
      player.library.unshift(name);
      player.libraryCount = player.library.length;
      return;
    }
    if (destination === "chaos_warp_reveal") {
      if (window.MagicCardRules.isPermanent(context.hydrateCardData(name).card_types)) {
        player.battlefield.push(context.card(name));
      } else {
        player.library.push(name);
        player.libraryCount = player.library.length;
      }
      return;
    }
    player.hand.push(name);
    player.handCount = player.hand.length;
  }

  function cancel(shuffleOnly, context) {
    const search = context.state.ui.librarySearch;
    if (!search) return;
    const player = context.playerById(search.playerId);
    if (shuffleOnly && player && search.shuffle) shufflePlayerLibrary(player, "baraja despues de buscar sin elegir.", context);
    context.state.log.unshift({ time: context.stamp(), text: "Busqueda de biblioteca cerrada" + (shuffleOnly ? " con barajado." : ".") });
    closeCurrent(context);
  }

  function shufflePlayerLibrary(player, reason, context) {
    player.library = context.shuffleCards(player.library);
    player.libraryCount = player.library.length;
    context.state.log.unshift({ time: context.stamp(), text: player.name + " " + reason });
  }

  function matches(name, filter, context, entry) {
    const data = context.hydrateCardData(name);
    const types = Array.isArray(data.card_types) ? data.card_types : [];
    const subtypes = Array.isArray(data.subtypes) ? data.subtypes : [];
    const supertypes = Array.isArray(data.supertypes) ? data.supertypes : [];
    if (filter && filter.excludeNames && filter.excludeNames.includes(data.name || name)) return false;
    if (!filter || filter.kind === "any") return true;
    if (filter.kind === "named") return data.name.toLowerCase() === String(filter.name || "").toLowerCase();
    if (filter.kind === "land") return types.includes("Land");
    if (filter.kind === "basic_land") return types.includes("Land") && supertypes.includes("Basic");
    if (filter.kind === "land_subtype") return types.includes("Land") && filter.subtypes.some((type) => subtypes.includes(type));
    if (filter.kind === "subtype") return filter.subtypes.some((type) => subtypes.includes(type));
    if (filter.kind === "type") return filter.types.some((type) => types.includes(type));
    if (filter.kind === "mana_value") return window.MagicCardRules.manaValue(data.mana_cost) === filter.value;
    if (filter.kind === "mana_value_lte") return window.MagicCardRules.manaValue(data.mana_cost) <= filter.value;
    if (filter.kind === "mana_value_gte") return window.MagicCardRules.manaValue(data.mana_cost) >= filter.value;
    if (filter.kind === "top_reveal") return entry && Number(entry.index) === 0;
    return false;
  }

  function manaValue(manaCost) {
    return window.MagicCardRules.manaValue(manaCost);
  }

  function capitalize(value) {
    return value.slice(0, 1).toUpperCase() + value.slice(1);
  }

  window.MagicLibrarySearch = {
    maybeOpen,
    searchPlayerForEffect,
    render,
    complete,
    cancel
  };
})();
