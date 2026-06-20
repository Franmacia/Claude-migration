(function () {
  "use strict";

  const builtInCardCatalog = {
    "Lord of the Nazgûl": {
      name: "Lord of the Nazgûl",
      mana_cost: "{3}{U}{B}",
      type_line: "Legendary Creature — Wraith Noble",
      oracle_text: "Flying\nWraiths you control have protection from Ring-bearers.\nWhenever you cast an instant or sorcery spell, create a 3/3 black Wraith creature token with menace. Then if you control nine or more Wraiths, Wraiths you control have base power and toughness 9/9 until end of turn.",
      rarity: "rare",
      color_identity: ["B", "U"],
      scryfall_url: "https://scryfall.com/card/ltc/60/lord-of-the-nazg%C3%BBl",
      image: {
        local_path: "",
        remote_url: "",
        status: "missing"
      },
      needs_data: false,
      is_legendary: true,
      supertypes: ["Legendary"],
      card_types: ["Creature"],
      subtypes: ["Wraith", "Noble"],
      creature_type: "Wraith Noble",
      power: "4",
      toughness: "3"
    },
    "Plains": basicLandEntry("Plains", "W"),
    "Island": basicLandEntry("Island", "U"),
    "Swamp": basicLandEntry("Swamp", "B"),
    "Mountain": basicLandEntry("Mountain", "R"),
    "Forest": basicLandEntry("Forest", "G"),
    "Arid Mesa": fetchlandEntry("Arid Mesa", ["Mountain", "Plains"]),
    "Bloodstained Mire": fetchlandEntry("Bloodstained Mire", ["Mountain", "Swamp"]),
    "Flooded Strand": fetchlandEntry("Flooded Strand", ["Island", "Plains"]),
    "Marsh Flats": fetchlandEntry("Marsh Flats", ["Plains", "Swamp"]),
    "Misty Rainforest": fetchlandEntry("Misty Rainforest", ["Forest", "Island"]),
    "Polluted Delta": fetchlandEntry("Polluted Delta", ["Island", "Swamp"]),
    "Scalding Tarn": fetchlandEntry("Scalding Tarn", ["Island", "Mountain"]),
    "Verdant Catacombs": fetchlandEntry("Verdant Catacombs", ["Forest", "Swamp"]),
    "Windswept Heath": fetchlandEntry("Windswept Heath", ["Forest", "Plains"]),
    "Wooded Foothills": fetchlandEntry("Wooded Foothills", ["Forest", "Mountain"]),
    "Flooded Shoreline": fetchlandEntry("Flooded Shoreline", ["Island", "Plains"]),
    "Fabled Passage": {
      name: "Fabled Passage",
      mana_cost: "",
      type_line: "Land",
      oracle_text: "{T}, Sacrifice Fabled Passage: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle. Then if you control four or more lands, untap that land.",
      rarity: "rare",
      color_identity: [],
      scryfall_url: scryfallUrl("Fabled Passage"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Land"],
      subtypes: []
    },
    "Evolving Wilds": {
      name: "Evolving Wilds",
      mana_cost: "",
      type_line: "Land",
      oracle_text: "{T}, Sacrifice Evolving Wilds: Search your library for a basic land card, reveal it, put it onto the battlefield tapped, then shuffle.",
      rarity: "common",
      color_identity: [],
      scryfall_url: scryfallUrl("Evolving Wilds"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Land"],
      subtypes: []
    },
    "Terramorphic Expanse": {
      name: "Terramorphic Expanse",
      mana_cost: "",
      type_line: "Land",
      oracle_text: "{T}, Sacrifice Terramorphic Expanse: Search your library for a basic land card, reveal it, put it onto the battlefield tapped, then shuffle.",
      rarity: "common",
      color_identity: [],
      scryfall_url: scryfallUrl("Terramorphic Expanse"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Land"],
      subtypes: []
    },
    "Path to Exile": {
      name: "Path to Exile",
      mana_cost: "{W}",
      type_line: "Instant",
      oracle_text: "Exile target creature. Its controller may search their library for a basic land card, put that card onto the battlefield tapped, then shuffle.",
      rarity: "uncommon",
      color_identity: ["W"],
      scryfall_url: scryfallUrl("Path to Exile"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Instant"],
      subtypes: []
    },
    "Chaos Warp": {
      name: "Chaos Warp",
      mana_cost: "{2}{R}",
      type_line: "Instant",
      oracle_text: "The owner of target permanent shuffles it into their library, then reveals the top card of their library. If it's a permanent card, they put it onto the battlefield.",
      rarity: "rare",
      color_identity: ["R"],
      scryfall_url: scryfallUrl("Chaos Warp"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Instant"],
      subtypes: []
    },
    "Demonic Tutor": {
      name: "Demonic Tutor",
      mana_cost: "{1}{B}",
      type_line: "Sorcery",
      oracle_text: "Search your library for a card, put it into your hand, then shuffle your library.",
      rarity: "uncommon",
      color_identity: ["B"],
      scryfall_url: scryfallUrl("Demonic Tutor"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Sorcery"],
      subtypes: []
    },
    "Vampiric Tutor": {
      name: "Vampiric Tutor",
      mana_cost: "{B}",
      type_line: "Instant",
      oracle_text: "Search your library for a card, then shuffle your library and put that card on top of it.",
      rarity: "mythic",
      color_identity: ["B"],
      scryfall_url: scryfallUrl("Vampiric Tutor"),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Instant"],
      subtypes: []
    }
  };

  function fetchlandEntry(name, subtypes) {
    return {
      name,
      mana_cost: "",
      type_line: "Land",
      oracle_text: "{T}, Pay 1 life, Sacrifice " + name + ": Search your library for " + articleFor(subtypes[0]) + " " + subtypes.join(" or ") + " card, put it onto the battlefield, then shuffle.",
      rarity: "rare",
      color_identity: [],
      scryfall_url: scryfallUrl(name),
      image: {
        local_path: "",
        remote_url: "",
        status: "missing"
      },
      needs_data: false,
      is_legendary: false,
      supertypes: [],
      card_types: ["Land"],
      subtypes: []
    };
  }

  function basicLandEntry(name, colorId) {
    return {
      name,
      mana_cost: "",
      type_line: "Basic Land — " + name,
      oracle_text: "({T}: Add {" + colorId + ".})",
      rarity: "common",
      color_identity: [colorId],
      scryfall_url: scryfallUrl(name),
      image: { local_path: "", remote_url: "", status: "missing" },
      needs_data: false,
      is_legendary: false,
      supertypes: ["Basic"],
      card_types: ["Land"],
      subtypes: [name]
    };
  }

  function articleFor(word) {
    return /^[aeiou]/i.test(String(word || "")) ? "an" : "a";
  }

  function normalizeCardCatalog(raw) {
    const source = raw && raw.cards && typeof raw.cards === "object" ? raw.cards : raw || {};
    const normalized = cloneCatalog(builtInCardCatalog);
    Object.keys(source).forEach((key) => {
      const incoming = source[key] || {};
      const cleanName = String(incoming.name || key || "").trim();
      if (!cleanName) return;
      const existingKey = findCatalogKey(normalized, cleanName) || cleanName;
      normalized[existingKey] = mergeCatalogEntries(normalized[existingKey], incoming, cleanName);
    });
    return normalized;
  }

  function getCardMeta(catalog, name) {
    const clean = String(name || "").trim();
    if (!clean) return {};
    const direct = catalog[clean];
    if (direct) return catalogEntryToCardMeta(direct);
    const lower = clean.toLowerCase();
    const key = Object.keys(catalog).find((candidate) => candidate.toLowerCase() === lower);
    return key ? catalogEntryToCardMeta(catalog[key]) : {};
  }

  function catalogEntryToCardMeta(entry) {
    const image = entry.image || {};
    const localImage = safeLocalImagePath(entry.image_local_path || image.local_path || entry.image_url);
    const typeInfo = parseTypeLine(entry.type_line || "");
    return {
      name: entry.name || "",
      image_url: localImage,
      image_local_path: localImage,
      mana_cost: entry.mana_cost || "",
      type_line: entry.type_line || "",
      oracle_text: entry.oracle_text || "",
      rarity: entry.rarity || "",
      scryfall_url: entry.scryfall_url || "",
      color_identity: Array.isArray(entry.color_identity) ? entry.color_identity : [],
      is_legendary: typeof entry.is_legendary === "boolean" ? entry.is_legendary : typeInfo.is_legendary,
      supertypes: Array.isArray(entry.supertypes) ? entry.supertypes : typeInfo.supertypes,
      card_types: Array.isArray(entry.card_types) ? entry.card_types : typeInfo.card_types,
      subtypes: Array.isArray(entry.subtypes) ? entry.subtypes : typeInfo.subtypes,
      creature_type: entry.creature_type || typeInfo.creature_type,
      power: entry.power || "",
      toughness: entry.toughness || ""
    };
  }

  function hydrateCardData(value, catalog) {
    const source = typeof value === "string" ? { name: value } : value || {};
    const name = String(source.name || "Carta sin nombre").trim();
    const meta = getCardMeta(catalog, name);
    const typeLine = source.type_line || meta.type_line || "";
    const typeInfo = parseTypeLine(typeLine);
    const localImage = safeLocalImagePath(source.image_local_path || source.image_url || meta.image_local_path || meta.image_url);
    return Object.assign({}, source, {
      name,
      tapped: Boolean(source.tapped),
      counters: Number.isFinite(Number(source.counters)) ? Number(source.counters) : 0,
      image_url: localImage,
      image_local_path: localImage,
      mana_cost: source.mana_cost || meta.mana_cost || "",
      type_line: typeLine,
      oracle_text: source.oracle_text || meta.oracle_text || "",
      rarity: source.rarity || meta.rarity || "",
      scryfall_url: source.scryfall_url || meta.scryfall_url || scryfallUrl(name),
      color_identity: Array.isArray(source.color_identity) ? source.color_identity : meta.color_identity || [],
      is_legendary: typeof source.is_legendary === "boolean" ? source.is_legendary : Boolean(meta.is_legendary || typeInfo.is_legendary),
      supertypes: Array.isArray(source.supertypes) ? source.supertypes : meta.supertypes || typeInfo.supertypes,
      card_types: Array.isArray(source.card_types) ? source.card_types : meta.card_types || typeInfo.card_types,
      subtypes: Array.isArray(source.subtypes) ? source.subtypes : meta.subtypes || typeInfo.subtypes,
      creature_type: source.creature_type || meta.creature_type || typeInfo.creature_type,
      power: source.power || meta.power || "",
      toughness: source.toughness || meta.toughness || ""
    });
  }

  function parseTypeLine(typeLine) {
    const clean = String(typeLine || "").trim();
    if (!clean) {
      return { is_legendary: false, supertypes: [], card_types: [], subtypes: [], creature_type: "" };
    }
    const parts = clean.split(/\s+[—-]\s+/);
    const left = (parts[0] || "").split(/\s+/).filter(Boolean);
    const subtypes = (parts[1] || "").split(/\s+/).filter(Boolean);
    const knownSupertypes = ["Basic", "Legendary", "Ongoing", "Snow", "World"];
    const supertypes = left.filter((word) => knownSupertypes.includes(word));
    const cardTypes = left.filter((word) => !knownSupertypes.includes(word));
    return {
      is_legendary: supertypes.includes("Legendary"),
      supertypes,
      card_types: cardTypes,
      subtypes,
      creature_type: cardTypes.includes("Creature") ? subtypes.join(" ") : ""
    };
  }

  function cloneCatalog(catalog) {
    const copy = {};
    Object.keys(catalog || {}).forEach((key) => {
      copy[key] = cloneCatalogEntry(catalog[key]);
    });
    return copy;
  }

  function cloneCatalogEntry(entry) {
    return JSON.parse(JSON.stringify(entry || {}));
  }

  function findCatalogKey(catalog, name) {
    const lower = String(name || "").toLowerCase();
    return Object.keys(catalog || {}).find((candidate) => candidate.toLowerCase() === lower) || "";
  }

  function mergeCatalogEntries(base, incoming, fallbackName) {
    const next = Object.assign({}, base || {}, incoming || {});
    const baseImage = (base && base.image) || {};
    const incomingImage = (incoming && incoming.image) || {};
    const typeLine = firstText(incoming && incoming.type_line, base && base.type_line);
    const typeInfo = parseTypeLine(typeLine);
    next.name = firstText(incoming && incoming.name, base && base.name, fallbackName);
    next.mana_cost = firstText(incoming && incoming.mana_cost, base && base.mana_cost);
    next.type_line = typeLine;
    next.oracle_text = firstText(incoming && incoming.oracle_text, base && base.oracle_text);
    next.rarity = firstText(incoming && incoming.rarity, base && base.rarity);
    next.scryfall_url = firstText(incoming && incoming.scryfall_url, base && base.scryfall_url, scryfallUrl(next.name));
    next.color_identity = firstArray(incoming && incoming.color_identity, base && base.color_identity);
    next.is_legendary = typeof next.is_legendary === "boolean" ? next.is_legendary : typeInfo.is_legendary;
    next.supertypes = firstArray(incoming && incoming.supertypes, base && base.supertypes, typeInfo.supertypes);
    next.card_types = firstArray(incoming && incoming.card_types, base && base.card_types, typeInfo.card_types);
    next.subtypes = firstArray(incoming && incoming.subtypes, base && base.subtypes, typeInfo.subtypes);
    next.creature_type = firstText(incoming && incoming.creature_type, base && base.creature_type, typeInfo.creature_type);
    next.power = firstText(incoming && incoming.power, base && base.power);
    next.toughness = firstText(incoming && incoming.toughness, base && base.toughness);
    next.image = {
      local_path: safeLocalImagePath(firstText(incomingImage.local_path, incoming && incoming.image_local_path, baseImage.local_path, base && base.image_local_path)),
      remote_url: firstText(incomingImage.remote_url, baseImage.remote_url),
      status: firstText(incomingImage.status, baseImage.status, "missing")
    };
    next.image_url = next.image.local_path;
    next.image_local_path = next.image.local_path;
    return next;
  }

  function ensureCatalogCards(catalog, names) {
    names.forEach((name) => {
      const clean = String(name || "").trim();
      if (!clean) return;
      const exists = Object.keys(catalog).some((candidate) => candidate.toLowerCase() === clean.toLowerCase());
      if (exists) return;
      catalog[clean] = {
        name: clean,
        mana_cost: "",
        type_line: "",
        oracle_text: "",
        rarity: "",
        color_identity: [],
        scryfall_url: scryfallUrl(clean),
        image: {
          local_path: "",
          remote_url: "",
          status: "missing"
        },
        needs_data: true
      };
    });
    return catalog;
  }

  function firstText() {
    for (let index = 0; index < arguments.length; index += 1) {
      const value = arguments[index];
      if (typeof value === "string" && value.trim()) return value;
    }
    return "";
  }

  function firstArray() {
    for (let index = 0; index < arguments.length; index += 1) {
      if (Array.isArray(arguments[index]) && arguments[index].length) return arguments[index];
    }
    return [];
  }

  function safeLocalImagePath(value) {
    const path = String(value || "").trim();
    if (!path || /^https?:\/\//i.test(path) || /^\/\//.test(path)) return "";
    return path;
  }

  function scryfallUrl(name) {
    return "https://scryfall.com/search?q=" + encodeURIComponent("!\"" + name + "\"");
  }

  window.MagicCardDatabase = {
    builtInCardCatalog,
    normalizeCardCatalog,
    hydrateCardData,
    parseTypeLine,
    cloneCatalog,
    ensureCatalogCards,
    scryfallUrl
  };
})();
