const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");

function loadModule(file, sandbox) {
  const source = fs.readFileSync(path.join(root, "app", file), "utf8");
  vm.runInNewContext(source, sandbox, { filename: file });
}

const sandbox = {
  window: {
    prompt: () => "1",
    MagicCardRules: {
      isPermanent: (types) => (types || []).some((t) => ["Creature", "Artifact", "Enchantment", "Land", "Planeswalker", "Battle"].includes(t)),
      manaValue: (cost) => {
        if (!cost) return 0;
        const s = String(cost);
        let total = 0;
        const generic = s.match(/\{(\d+)\}/g);
        if (generic) generic.forEach((m) => { total += Number(m.slice(1, -1)); });
        const pips = s.match(/\{[WUBRGC]\}/g);
        if (pips) total += pips.length;
        return total;
      }
    }
  }
};
loadModule("library-search.js", sandbox);
const api = sandbox.window.MagicLibrarySearch;

function makeState(players) {
  return {
    game: { activePlayerId: "user", priorityPlayerId: "user", stack: [] },
    players: players || [
      { id: "user", name: "Fran", hand: [], library: ["Island", "Mountain", "Forest", "Counterspell", "Cultivate"], libraryCount: 5, battlefield: [], graveyard: [], exile: [], commandZone: [] },
      { id: "opp", name: "Rival", hand: [], library: ["Plains", "Swamp"], libraryCount: 2, battlefield: [], graveyard: [], exile: [], commandZone: [] }
    ],
    ui: { librarySearch: null },
    log: []
  };
}

function makeContext(state) {
  return {
    state,
    el: { librarySearchModal: {}, librarySearchTitle: {}, librarySearchSummary: {}, librarySearchCarousel: { textContent: "", appendChild: () => {} }, librarySearchStatus: {} },
    playerById: (id) => state.players.find((p) => p.id === id),
    hydrateCardData: (name) => {
      const db = {
        Island: { name: "Island", card_types: ["Land"], supertypes: ["Basic"], subtypes: ["Island"], mana_cost: "" },
        Mountain: { name: "Mountain", card_types: ["Land"], supertypes: ["Basic"], subtypes: ["Mountain"], mana_cost: "" },
        Forest: { name: "Forest", card_types: ["Land"], supertypes: ["Basic"], subtypes: ["Forest"], mana_cost: "" },
        Plains: { name: "Plains", card_types: ["Land"], supertypes: ["Basic"], subtypes: ["Plains"], mana_cost: "" },
        Swamp: { name: "Swamp", card_types: ["Land"], supertypes: ["Basic"], subtypes: ["Swamp"], mana_cost: "" },
        Counterspell: { name: "Counterspell", card_types: ["Instant"], supertypes: [], subtypes: [], mana_cost: "{U}{U}" },
        Cultivate: { name: "Cultivate", card_types: ["Sorcery"], supertypes: [], subtypes: [], mana_cost: "{2}{G}" },
        Doom_Blade: { name: "Doom Blade", card_types: ["Instant"], supertypes: [], subtypes: [], mana_cost: "{1}{B}" },
        Force_Spike: { name: "Force Spike", card_types: ["Instant"], supertypes: [], subtypes: [], mana_cost: "{U}" },
        Dragon: { name: "Dragon", card_types: ["Creature"], supertypes: [], subtypes: ["Dragon"], mana_cost: "{4}{R}{R}" }
      };
      const key = String(name && (name.name || name)).replace(/ /g, "_");
      return db[key] || { name: String(name && (name.name || name) || ""), card_types: [], supertypes: [], subtypes: [], mana_cost: "" };
    },
    card: (name) => ({ name: String(name && (name.name || name) || ""), tapped: false }),
    registerSeen: () => {},
    stamp: () => "00:00",
    shuffleCards: (arr) => arr.slice(), // no-op en tests para orden predecible
    buildCardVisual: () => document.createElement ? document.createElement("div") : { nodeType: 1 },
    cardExpansion: () => "",
    playerName: (id) => { const p = state.players.find((pl) => pl.id === id); return p ? p.name : ""; },
    cardInitials: () => "?"
  };
}

// --- inferLibrarySearch via maybeOpen ---

function openSearch(oracleText, state) {
  const ctx = makeContext(state || makeState());
  api.maybeOpen(ctx.state.players[0], { name: "TestCard", oracle_text: oracleText }, ctx);
  return ctx.state.ui.librarySearch;
}

// basic land filter
{
  const s = openSearch("Search your library for a basic land card, reveal it, put it into your hand, then shuffle.");
  assert(s, "search opens");
  assert.strictEqual(s.filter.kind, "basic_land");
  assert.strictEqual(s.destination, "hand");
  assert.strictEqual(s.maxCount, 1);
}

// up to two basic lands
{
  const s = openSearch("Search your library for up to two basic land cards, reveal them, put them into your hand, then shuffle.");
  assert(s, "up-to-two search opens");
  assert.strictEqual(s.filter.kind, "basic_land");
  assert.strictEqual(s.maxCount, 2);
}

// mana_value_lte
{
  const s = openSearch("Search your library for a creature card with mana value 3 or less, reveal it, put it into your hand, then shuffle.");
  assert.strictEqual(s.filter.kind, "mana_value_lte");
  assert.strictEqual(s.filter.value, 3);
}

// mana_value_gte
{
  const s = openSearch("Search your library for a creature card with mana value 4 or greater, reveal it, put it into your hand, then shuffle.");
  assert.strictEqual(s.filter.kind, "mana_value_gte", "mana_value_gte filter");
  assert.strictEqual(s.filter.value, 4);
}

// chaos warp special
{
  const s = openSearch("The owner of target permanent shuffles it into their library, then reveals the top card of their library. If it's a permanent card, it enters the battlefield under that player's control.");
  assert.strictEqual(s.destination, "chaos_warp_reveal");
  assert.strictEqual(s.shuffleBeforeReveal, true);
  assert.strictEqual(s.filter.kind, "top_reveal");
}

// destination battlefield
{
  const s = openSearch("Search your library for a basic land card and put it onto the battlefield tapped, then shuffle.");
  assert.strictEqual(s.destination, "battlefield");
  assert.strictEqual(s.tapped, true);
}

// --- matches via complete ---

// multi-pick: pick two basic lands, modal stays open after first pick
{
  const state = makeState();
  const ctx = makeContext(state);
  let shuffleCount = 0;
  ctx.shuffleCards = (arr) => {
    shuffleCount += 1;
    return arr.slice();
  };
  api.maybeOpen(state.players[0], { name: "Skyshroud", oracle_text: "Search your library for up to two basic land cards and put them onto the battlefield tapped, then shuffle." }, ctx);
  const search0 = state.ui.librarySearch;
  assert.strictEqual(search0.maxCount, 2);
  assert.strictEqual(search0.pickedCount, 0);
  // pick first (index 0 = Island)
  api.complete(0, ctx);
  assert.strictEqual(shuffleCount, 0, "does not shuffle until multi-pick search is complete");
  // modal should still be open
  assert(state.ui.librarySearch !== null, "modal stays open after first pick of two");
  assert.strictEqual(state.ui.librarySearch.pickedCount, 1);
  assert(state.ui.librarySearch.excludeNames.length === 1 && state.ui.librarySearch.excludeNames[0] === "Island", "excludeNames after first pick");
  // pick second (index 0 = Mountain now, Island was removed)
  api.complete(0, ctx);
  // modal closes after second pick
  assert.strictEqual(state.ui.librarySearch, null, "modal closes after maxCount picks");
  assert.strictEqual(state.players[0].battlefield.length, 2);
  assert.strictEqual(shuffleCount, 1, "shuffles once after final pick");
}

// excludeNames: second pick cannot repeat first card name
{
  const state = makeState([
    { id: "user", name: "Fran", hand: [], library: ["Island", "Island", "Mountain"], libraryCount: 3, battlefield: [], graveyard: [], exile: [], commandZone: [] }
  ]);
  const ctx = makeContext(state);
  api.maybeOpen(state.players[0], { name: "Gifts", oracle_text: "Search your library for up to two cards with different names, reveal them, then put them into your hand. Shuffle." }, ctx);
  api.complete(0, ctx); // picks first Island
  // second Island (now at index 0) should be excluded
  const search = state.ui.librarySearch;
  // verify excludeNames contains "Island"
  assert(search.excludeNames.includes("Island"), "excludeNames tracks picked card");
}

// each player searches: opens queue
{
  const state = makeState();
  const ctx = makeContext(state);
  api.maybeOpen(state.players[0], { name: "Tempt", oracle_text: "Each player searches their library for a basic land card, puts it onto the battlefield tapped, then shuffles." }, ctx);
  // first search opens for player[0]
  assert(state.ui.librarySearch, "first search opens");
  assert.strictEqual(state.ui.librarySearch.playerId, "user");
  assert.strictEqual(state.ui.librarySearch.pendingSearches.length, 1, "second player pending");
  // complete first search
  api.complete(0, ctx); // picks Island → battlefield
  // second search opens automatically
  assert(state.ui.librarySearch, "second search auto-opens");
  assert.strictEqual(state.ui.librarySearch.playerId, "opp");
}

// cancel advances pending queue
{
  const state = makeState();
  const ctx = makeContext(state);
  api.maybeOpen(state.players[0], { name: "Tempt", oracle_text: "Each player searches their library for a basic land card, puts it onto the battlefield tapped, then shuffles." }, ctx);
  api.cancel(false, ctx); // cancel first without shuffling
  assert(state.ui.librarySearch, "pending search opens after cancel");
  assert.strictEqual(state.ui.librarySearch.playerId, "opp");
}

// each opponent searches: excludes controller, not active player
{
  const state = makeState();
  state.game.activePlayerId = "user";
  state.game.priorityPlayerId = "opp";
  const ctx = makeContext(state);
  api.maybeOpen(state.players[1], { name: "OpponentGift", oracle_text: "Each opponent searches their library for a basic land card, puts it onto the battlefield tapped, then shuffles." }, ctx);
  assert(state.ui.librarySearch, "opponent search opens");
  assert.strictEqual(state.ui.librarySearch.playerId, "user");
  assert.strictEqual(state.ui.librarySearch.pendingSearches.length, 0);
}

console.log("library-search ok");
