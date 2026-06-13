(function () {
  "use strict";

  function zoneLabel(zone) {
    const labels = {
      hand: "Mano",
      battlefield: "Campo de batalla",
      graveyard: "Cementerio",
      exile: "Exilio",
      commandZone: "Zona de mando"
    };
    return labels[zone] || zone;
  }

  function zoneTone(zone) {
    const tones = {
      hand: "tone-hand",
      battlefield: "tone-battlefield",
      graveyard: "tone-graveyard",
      exile: "tone-exile",
      commandZone: "tone-command"
    };
    return tones[zone] || "tone-default";
  }

  function cardInitials(name) {
    return String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  }

  function actionButton(text, action, playerId, zone, index, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.dataset.action = action;
    if (playerId) button.dataset.player = playerId;
    if (zone) button.dataset.zone = zone;
    if (index !== null && index !== undefined) button.dataset.index = String(index);
    if (className) button.className = className;
    return button;
  }

  function cardExpansion(cardData, context, helpers) {
    const data = helpers.hydrateCardData(cardData);
    const typeInfo = helpers.parseTypeLine(data.type_line);
    const detail = document.createElement("div");
    detail.className = "mtg-card-detail";

    const typeLine = document.createElement("p");
    typeLine.className = "mtg-card-type-line";
    typeLine.textContent = data.type_line || "Tipo pendiente";

    const facts = document.createElement("dl");
    facts.className = "mtg-card-facts";
    detailFact(facts, "Legendaria", data.is_legendary || typeInfo.is_legendary ? "Si" : "No");
    detailFact(facts, "Tipo", readableTypes(data, typeInfo));
    detailFact(facts, "Subtipo", readableSubtypes(data, typeInfo));
    detailFact(facts, "Rareza", data.rarity || "pendiente");
    if (data.power || data.toughness) detailFact(facts, "F/R", (data.power || "?") + "/" + (data.toughness || "?"));
    if (data.stack_target) detailFact(facts, "Objetivo", data.stack_target);
    if (data.engine_note) detailFact(facts, "Nota", data.engine_note);
    detailFact(facts, "Zona", [context && context.zone, context && context.player].filter(Boolean).join(" - "));

    const oracle = document.createElement("div");
    oracle.className = "mtg-card-oracle";
    if (data.oracle_text) {
      data.oracle_text.split(/\n+/).forEach((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        oracle.appendChild(p);
      });
    } else {
      const p = document.createElement("p");
      p.textContent = "Texto pendiente en la base local.";
      oracle.appendChild(p);
    }

    detail.append(typeLine, facts, oracle);
    return detail;
  }

  function detailFact(list, label, value) {
    if (!value) return;
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    list.append(dt, dd);
  }

  function readableTypes(data, typeInfo) {
    const types = Array.isArray(data.card_types) && data.card_types.length ? data.card_types : typeInfo.card_types;
    return types.length ? types.join(" ") : "pendiente";
  }

  function readableSubtypes(data, typeInfo) {
    if (data.creature_type) return data.creature_type;
    const subtypes = Array.isArray(data.subtypes) && data.subtypes.length ? data.subtypes : typeInfo.subtypes;
    return subtypes.length ? subtypes.join(" ") : "sin subtipo";
  }

  window.MagicCardUi = {
    zoneLabel,
    zoneTone,
    cardInitials,
    actionButton,
    cardExpansion
  };
})();
