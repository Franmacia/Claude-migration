(function () {
  "use strict";

  const keywordPatterns = [
    ["flash", /\bflash\b|\bdestello\b/i],
    ["flashback", /\bflashback\b|\bretrospectiva\b/i],
    ["jump-start", /\bjump-start\b/i],
    ["escape", /\bescape\b|\bescapatoria\b/i],
    ["retrace", /\bretrace\b/i],
    ["aftermath", /\baftermath\b/i],
    ["disturb", /\bdisturb\b|\bperturbar\b/i],
    ["unearth", /\bunearth\b|\bdesenterrar\b/i],
    ["madness", /\bmadness\b|\bdemencia\b|\bmayhem\b/i],
    ["foretell", /\bforetell\b|\bprofetizar\b/i],
    ["plot", /\bplot\b/i],
    ["suspend", /\bsuspend\b|\bsuspender\b/i],
    ["adventure", /\badventure\b|\baventura\b/i]
  ];

  function buildIndex(state, context) {
    const names = collectNames(state);
    const cards = {};
    const pendingLookups = [];

    names.forEach((name) => {
      const data = context.hydrateCardData(name);
      const analysis = analyzeCard(data);
      cards[data.name] = analysis;
      if (shouldLookup(data, analysis)) {
        pendingLookups.push({
          name: data.name,
          reason: lookupReason(data, analysis),
          priority: lookupPriority(data, analysis)
        });
      }
    });

    pendingLookups.sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name));
    return {
      version: 1,
      generated_at: new Date().toISOString(),
      source: "local-export",
      cards,
      pending_lookups: pendingLookups.slice(0, 20),
      pending_total: pendingLookups.length
    };
  }

  function collectNames(state) {
    const names = new Set();
    Object.values(state.deckCards || {}).forEach((entries) => {
      if (Array.isArray(entries)) entries.forEach((entry) => entry && entry.name && names.add(entry.name));
    });
    (state.players || []).forEach((player) => {
      if (player.commander && player.commander !== "pendiente") names.add(player.commander);
      ["hand", "library"].forEach((zone) => (player[zone] || []).forEach((name) => names.add(String(name))));
      ["battlefield", "graveyard", "exile", "commandZone"].forEach((zone) => {
        (player[zone] || []).forEach((entry) => names.add(String(entry.name || entry)));
      });
    });
    (state.cardsSeen || []).forEach((entry) => entry && entry.name && names.add(entry.name));
    return Array.from(names).filter(Boolean).sort();
  }

  function analyzeCard(data) {
    const oracle = String(data.oracle_text || "");
    const lower = oracle.toLowerCase();
    const typeLine = String(data.type_line || "");
    const types = Array.isArray(data.card_types) ? data.card_types : [];
    const keywords = keywordPatterns.filter(([, pattern]) => pattern.test(oracle)).map(([name]) => name);
    const activated = extractActivatedAbilities(oracle);
    const manaAbilities = activated.filter(isManaAbility);
    const triggered = extractTriggeredAbilities(oracle);
    const searchLibrary = /search (your|target player's|an opponent's|its controller's) library|search your library/i.test(oracle);
    const shuffleLibrary = /\bshuffle\b/i.test(oracle);
    const reveal = /\breveal\b/i.test(oracle);
    const revealTopAfterShuffle = /\bshuffle\b[\s\S]*\breveal\b[\s\S]*top card|\breveal\b[\s\S]*top card/i.test(oracle);
    const castsFrom = ["hand"];

    if (keywords.some((key) => ["flashback", "jump-start", "escape", "retrace", "aftermath", "disturb"].includes(key))) castsFrom.push("graveyard");
    if (keywords.some((key) => ["foretell", "plot", "suspend", "adventure"].includes(key)) || /cast .* from exile/i.test(oracle)) castsFrom.push("exile");
    if (/commander/i.test(typeLine)) castsFrom.push("commandZone");

    return {
      confidence: oracle ? "medium" : "low",
      type_line: typeLine,
      keywords,
      timing: timingFor(types, lower),
      casts_from: unique(castsFrom),
      activated_abilities: activated,
      triggered_abilities: triggered,
      mana_abilities: manaAbilities,
      search_library: searchLibrary,
      shuffle_library: shuffleLibrary,
      reveal,
      reveal_top_after_shuffle: revealTopAfterShuffle,
      moves_from_library: libraryDestinations(lower),
      interaction_flags: interactionFlags(lower),
      notes: oracle ? [] : ["Falta oracle_text local; conviene consultar Oracle/Scryfall si la carta es relevante."]
    };
  }

  function timingFor(types, oracle) {
    const timing = [];
    if (types.includes("Instant") || /\bflash\b|\bdestello\b/.test(oracle)) timing.push("instant_speed");
    if (types.includes("Sorcery") || types.some((type) => ["Artifact", "Battle", "Creature", "Enchantment", "Planeswalker", "Land"].includes(type))) timing.push("sorcery_speed");
    return unique(timing);
  }

  function extractActivatedAbilities(oracle) {
    return oracle.split(/\n+/).filter((line) => line.includes(":")).map((line) => line.trim());
  }

  function isManaAbility(text) {
    return /add \{|\badd one mana\b|\badd (one|two|three)\b|\bfor mana of any color\b/i.test(text) && !/\btarget\b/i.test(text);
  }

  function extractTriggeredAbilities(oracle) {
    return oracle.split(/\n+/).filter((line) => /\bwhen\b|\bwhenever\b|\bat the beginning\b/i.test(line)).map((line) => line.trim());
  }

  function libraryDestinations(oracle) {
    const destinations = [];
    if (/put .* onto the battlefield|put .* on(to)? the battlefield/.test(oracle)) destinations.push("battlefield");
    if (/put .* into your hand|put .* into .* hand/.test(oracle)) destinations.push("hand");
    if (/put .* into your graveyard|mill /.test(oracle)) destinations.push("graveyard");
    if (/put .* on top|top of your library/.test(oracle)) destinations.push("top");
    if (/exile /.test(oracle)) destinations.push("exile");
    return unique(destinations);
  }

  function interactionFlags(oracle) {
    const flags = [];
    if (/\bcounter target\b|\bcounter .* spell\b/.test(oracle)) flags.push("counterspell");
    if (/\bdestroy target\b|\bexile target\b|\breturn target\b|\btap target\b/.test(oracle)) flags.push("targeted_interaction");
    if (/\bprotection\b|\bindestructible\b|\bhexproof\b|\bward\b/.test(oracle)) flags.push("protection");
    if (/\bdraw\b/.test(oracle)) flags.push("card_draw");
    if (/\btreasure\b|\badd \{|\badd one mana\b/.test(oracle)) flags.push("mana_or_treasure");
    return unique(flags);
  }

  function shouldLookup(data, analysis) {
    if (!data.oracle_text || !data.type_line) return true;
    return analysis.search_library || analysis.shuffle_library || analysis.triggered_abilities.length || analysis.activated_abilities.length || analysis.keywords.length;
  }

  function lookupReason(data, analysis) {
    if (!data.oracle_text || !data.type_line) return "missing_local_rules_text";
    if (analysis.search_library || analysis.shuffle_library || analysis.reveal_top_after_shuffle) return "library_search_or_shuffle";
    if (analysis.triggered_abilities.length) return "triggered_abilities";
    if (analysis.activated_abilities.length) return "activated_abilities";
    if (analysis.keywords.length) return "keyword_mechanics";
    return "rules_relevance";
  }

  function lookupPriority(data, analysis) {
    let score = 0;
    if (!data.oracle_text || !data.type_line) score += 10;
    if (analysis.search_library) score += 8;
    if (analysis.shuffle_library) score += 6;
    if (analysis.reveal_top_after_shuffle) score += 6;
    score += Math.min(analysis.triggered_abilities.length * 3, 9);
    score += Math.min(analysis.activated_abilities.length * 2, 8);
    score += analysis.keywords.length;
    return score;
  }

  function unique(values) {
    return Array.from(new Set(values.filter(Boolean)));
  }

  window.MagicCardAnalyzer = {
    buildIndex,
    analyzeCard
  };
})();
