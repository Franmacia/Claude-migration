(function () {
  "use strict";

  function defaultState(context) {
    return {
      version: 1,
      updated: new Date().toISOString(),
      app: "Partidas de Magic tabletop local",
      cardCatalog: context.cloneCatalog(context.cardCatalog),
      deckCards: {},
      ui: {
        editMode: false
      },
      game: {
        name: "Partidas de Magic",
        status: "not_started",
        seed: "partidas-de-magic-example-001",
        mode: "free_for_all",
        powerLevel: "7",
        opponentDifficulty: "balanced",
        turn: 0,
        activePlayerId: "user",
        phase: "Setup",
        priorityPlayerId: "user",
        stack: []
      },
      players: [
        newPlayer(context, "user", "Usuario", "Lord of the Nazgûl"),
        newPlayer(context, "opponent_a", "Rival A", "pendiente"),
        newPlayer(context, "opponent_b", "Rival B", "pendiente"),
        newPlayer(context, "opponent_c", "Rival C", "pendiente")
      ],
      cardsSeen: [
        {
          name: "Lord of the Nazgûl",
          scryfall_url: context.scryfallUrl("Lord of the Nazgûl"),
          first_seen: "setup",
          first_seen_zone: "command_zone",
          seen_from: ["Usuario"],
          notes: "Comandante del usuario."
        }
      ],
      log: [
        {
          time: context.stamp(),
          text: "Mesa local creada. No hay llamadas de red ni dependencias externas."
        }
      ]
    };
  }

  function newPlayer(context, id, name, commander) {
    return {
      id,
      name,
      commander,
      commanderCastCount: 0,
      life: 40,
      hand: [],
      handCount: 0,
      library: [],
      libraryCount: 0,
      mulligans: 0,
      deckLoaded: false,
      deckName: "",
      manaOpen: "",
      threat: 0,
      battlefield: [],
      graveyard: [],
      exile: [],
      commandZone: commander === "pendiente" ? [] : [context.card(commander)],
      notes: ""
    };
  }

  function normalizeState(raw, context) {
    raw = raw || {};
    raw = normalizeLegacyText(raw);
    const base = defaultState(context);
    const next = Object.assign(base, raw || {});
    next.cardCatalog = raw.cardCatalog || base.cardCatalog || {};
    const cardCatalog = context.normalizeCardCatalog(next.cardCatalog);
    next.cardCatalog = cardCatalog;
    next.deckCards = raw.deckCards || base.deckCards || {};
    next.ui = Object.assign(base.ui, raw.ui || {});
    next.game = Object.assign(base.game, raw.game || {});
    if (!next.game.seed) next.game.seed = base.game.seed;
    next.game.mode = next.game.mode || base.game.mode;
    next.game.powerLevel = String(next.game.powerLevel || base.game.powerLevel);
    next.game.opponentDifficulty = next.game.opponentDifficulty || base.game.opponentDifficulty;
    next.players = Array.isArray(raw.players) && raw.players.length ? raw.players : base.players;
    next.players = next.players.map((player) => normalizePlayer(player, context));
    next.cardsSeen = Array.isArray(raw.cardsSeen) ? raw.cardsSeen : base.cardsSeen;
    next.log = Array.isArray(raw.log) ? raw.log : base.log;
    next.game.stack = Array.isArray(next.game.stack) ? next.game.stack : [];
    return { state: next, cardCatalog };
  }

  function normalizePlayer(player, context) {
    const next = Object.assign(newPlayer(context, player.id || context.cryptoId(), player.name || "Jugador", player.commander || "pendiente"), player);
    ["battlefield", "graveyard", "exile", "commandZone"].forEach((zone) => {
      next[zone] = Array.isArray(next[zone]) ? next[zone].map(context.normalizeCard) : [];
    });
    next.hand = Array.isArray(next.hand) ? next.hand.map(String) : [];
    next.handCount = Number.isFinite(Number(next.handCount)) ? Number(next.handCount) : next.hand.length;
    next.library = Array.isArray(next.library) ? next.library.map(String) : [];
    next.libraryCount = Number.isFinite(Number(next.libraryCount)) ? Number(next.libraryCount) : next.library.length;
    next.mulligans = Number.isFinite(Number(next.mulligans)) ? Number(next.mulligans) : 0;
    next.deckLoaded = Boolean(next.deckLoaded || next.library.length);
    next.deckName = next.deckName || "";
    next.life = Number.isFinite(Number(next.life)) ? Number(next.life) : 40;
    next.commanderCastCount = Number.isFinite(Number(next.commanderCastCount)) ? Number(next.commanderCastCount) : 0;
    next.threat = Number.isFinite(Number(next.threat)) ? Number(next.threat) : 0;
    return next;
  }

  function normalizeLegacyText(value) {
    if (typeof value === "string") {
      return value
        .replace(/Lord of the NazgÃ»l/g, "Lord of the Nazgûl")
        .replace(/ediciÃ³n/g, "edición")
        .replace(/AÃ±adir/g, "Añadir")
        .replace(/aÃ±ade/g, "añade")
        .replace(/AÃ±adida/g, "Añadida")
        .replace(/â€”/g, "—");
    }
    if (Array.isArray(value)) return value.map(normalizeLegacyText);
    if (value && typeof value === "object") {
      Object.keys(value).forEach((key) => {
        const nextKey = normalizeLegacyText(key);
        const nextValue = normalizeLegacyText(value[key]);
        if (nextKey !== key) delete value[key];
        value[nextKey] = nextValue;
      });
    }
    return value;
  }

  window.MagicStateCore = {
    defaultState,
    newPlayer,
    normalizeState,
    normalizePlayer
  };
})();
