(function () {
  "use strict";

  // Called from resolveTopStackAuto after the card has moved to its destination zone.
  // Handles non-permanent spell effects (draw, damage, destroy, exile, tokens, etc.)
  // ctx = { state, stamp, applyCommands(cmdsArray), mutateApply(cmdsArray) }
  function applyEffects(resolved, data, ctx) {
    var types = data.card_types || [];
    if (isPermanent(types)) return;

    var oracle = (data.oracle_text || "").toLowerCase();
    var controller = findPlayer(resolved.controllerId, ctx.state);
    if (!controller) return;

    var cmds = buildHeuristicCmds(resolved, data, oracle, controller, ctx.state);
    if (cmds.length) ctx.applyCommands(cmds);
  }

  // ── Heuristic ─────────────────────────────────────────────────────────────────

  function buildHeuristicCmds(resolved, data, oracle, controller, state) {
    var cmds = [];
    var target = (resolved.target || "").trim();
    var isUser = controller.id === "user";

    if (/counter target .*spell|counter target spell/.test(oracle)) {
      if (target) cmds.push({ type: "counterStack", target: target });
      else cmds.push({ type: "log", text: data.name + " necesita objetivo en pila para contrarrestar." });
      return cmds;
    }

    // Each player draws N
    var eachDraw = oracle.match(/each player draws (\w+) card/);
    if (eachDraw) {
      var n = w2n(eachDraw[1]);
      state.players.forEach(function (p) { cmds.push({ type: "draw", player: p.id, count: n }); });
    } else {
      // You draw N cards (controller only)
      var selfDraw = oracle.match(/(?:^|you )draw (\w+) cards?/) || oracle.match(/draw (\w+) cards?/);
      if (selfDraw) cmds.push({ type: "draw", player: controller.id, count: w2n(selfDraw[1]) });
    }

    // You gain N life
    var gain = oracle.match(/(?:you gain|gains) (\d+) life/);
    if (gain) cmds.push({ type: "changeLife", player: controller.id, amount: parseInt(gain[1]) });

    // Each player gains N life
    var allGain = oracle.match(/each player gains (\d+) life/);
    if (allGain) {
      var n = parseInt(allGain[1]);
      state.players.forEach(function (p) { cmds.push({ type: "changeLife", player: p.id, amount: n }); });
    }

    // You lose N life
    var lose = oracle.match(/(?:you lose|loses) (\d+) life/);
    if (lose) cmds.push({ type: "changeLife", player: controller.id, amount: -parseInt(lose[1]) });

    // Damage to each opponent
    var eachDmg = oracle.match(/deals? (\d+) damage to each opponent/);
    if (eachDmg) {
      var n = parseInt(eachDmg[1]);
      state.players.forEach(function (p) {
        if (p.id !== controller.id) cmds.push({ type: "changeLife", player: p.id, amount: -n });
      });
      cmds.push({ type: "log", text: data.name + " hace " + n + " de daño a cada oponente." });
    } else if (oracle.match(/deals? (\d+) damage to each player/)) {
      // Damage to each player
      var n = parseInt(oracle.match(/deals? (\d+) damage to each player/)[1]);
      state.players.forEach(function (p) { cmds.push({ type: "changeLife", player: p.id, amount: -n }); });
      cmds.push({ type: "log", text: data.name + " hace " + n + " de daño a todos." });
    } else {
      // Damage to any target / target player or creature
      var dmg = oracle.match(/deals? (\d+) damage/);
      if (dmg) {
        var amount = parseInt(dmg[1]);
        var tid = resolveTargetPlayerId(target, state);
        if (tid) {
          cmds.push({ type: "changeLife", player: tid, amount: -amount });
          cmds.push({ type: "log", text: data.name + " hace " + amount + " de daño a " + tid + "." });
        } else {
          // target might be a creature — just log it, move card manually or edit
          cmds.push({ type: "log", text: data.name + " hace " + amount + " de daño a " + (target || "objetivo no declarado") + " (ajusta si es criatura)." });
        }
      }
    }

    // Destroy target permanent/creature
    if (/destroy target/.test(oracle) && !/destroys all/.test(oracle)) {
      var victim = target || askUser(isUser, "¿Qué destruye " + data.name + "? (nombre carta)");
      if (!victim && !isUser) victim = pickThreat(state, controller);
      if (victim) {
        var owner = findCardInBattlefields(victim, state);
        if (owner) {
          cmds.push({ type: "moveCard", player: owner.playerId, from: "battlefield", to: "graveyard", card: victim });
          cmds.push({ type: "log", text: data.name + " destruye " + victim + "." });
        } else {
          cmds.push({ type: "log", text: data.name + ": no se encontró '" + victim + "' en el campo." });
        }
      }
    }

    // Destroy all creatures (board wipe)
    if (/destroy all creatures/.test(oracle)) {
      state.players.forEach(function (p) {
        (p.battlefield || []).slice().forEach(function (c) {
          if (isCreatureCard(c)) {
            cmds.push({ type: "moveCard", player: p.id, from: "battlefield", to: "graveyard", card: c.name });
          }
        });
      });
      cmds.push({ type: "log", text: data.name + ": todas las criaturas al cementerio." });
    }

    // Exile target (can be in battlefield or graveyard)
    if (/exile target/.test(oracle)) {
      var victim = target || askUser(isUser, "¿Qué exilia " + data.name + "? (nombre carta)");
      if (!victim && !isUser) victim = pickThreat(state, controller);
      if (victim) {
        var owner = findCardInBattlefields(victim, state) || findCardInZone(victim, "graveyard", state);
        if (owner) {
          cmds.push({ type: "moveCard", player: owner.playerId, from: owner.zone, to: "exile", card: victim });
          cmds.push({ type: "log", text: data.name + " exilia " + victim + "." });
        } else {
          cmds.push({ type: "log", text: data.name + ": no se encontró '" + victim + "'." });
        }
      }
    }

    // Return target permanent to owner's hand (bounce)
    if (/return target.+to its owner.?s hand/.test(oracle) || /return target.+to your hand/.test(oracle)) {
      var victim = target || askUser(isUser, "¿Qué devuelve a la mano " + data.name + "? (nombre carta)");
      if (!victim && !isUser) victim = pickThreat(state, controller);
      if (victim) {
        var owner = findCardInBattlefields(victim, state);
        if (owner) {
          cmds.push({ type: "moveCard", player: owner.playerId, from: "battlefield", to: "hand", card: victim });
          cmds.push({ type: "log", text: data.name + " devuelve " + victim + " a la mano." });
        }
      }
    }

    // Return card from graveyard to battlefield or hand
    var reanimateMatch = oracle.match(/return target .+ from (?:your|a|its owner.?s) graveyard to the battlefield/);
    if (reanimateMatch) {
      var victim = target || askUser(isUser, "¿Qué reanima " + data.name + "? (nombre carta del cementerio)");
      if (!victim && !isUser) victim = pickFromGraveyard(state, controller);
      if (victim) {
        var owner = findCardInZone(victim, "graveyard", state);
        if (owner) {
          cmds.push({ type: "moveCard", player: owner.playerId, from: "graveyard", to: "battlefield", card: victim });
          cmds.push({ type: "log", text: data.name + " reanima " + victim + " desde el cementerio." });
        }
      }
    }

    // Create N X/X token(s)
    var tokM = oracle.match(/create (?:(?:a |an )|(\d+) )?([^.]+?) tokens?/);
    if (tokM) {
      var count = tokM[1] ? parseInt(tokM[1]) : 1;
      var desc = tokM[2].trim();
      for (var i = 0; i < count; i++) {
        cmds.push({ type: "addCard", player: controller.id, zone: "battlefield", card: "Token (" + desc + ")" });
      }
      cmds.push({ type: "log", text: data.name + " crea " + count + " token" + (count > 1 ? "s" : "") + ": " + desc + "." });
    }

    // Put +1/+1 counters
    var ctrM = oracle.match(/put (?:a |an |(\d+) )?\+1\/\+1 counters? on/);
    if (ctrM) {
      var n = ctrM[1] ? parseInt(ctrM[1]) : 1;
      var tgt = target || askUser(isUser, "¿En qué criatura pone contadores " + data.name + "? (nombre carta)");
      if (tgt) {
        var owner = findCardInBattlefields(tgt, state);
        if (owner) cmds.push({ type: "addCounter", player: owner.playerId, zone: "battlefield", card: tgt, count: n, counterType: "+1/+1" });
      }
    }

    // Discard N cards
    var discardM = oracle.match(/discard (\w+) cards?/);
    if (discardM && /you discard|target player discards/.test(oracle)) {
      var n = w2n(discardM[1]);
      var who = /target player/.test(oracle) ? resolveTargetPlayerId(target, state) || controller.id : controller.id;
      for (var d = 0; d < n; d++) {
        var cardName = askUser(who === "user", "¿Qué carta descarta " + playerName(who, state) + "? (carta " + (d + 1) + "/" + n + ")");
        if (cardName) {
          cmds.push({ type: "moveCard", player: who, from: "hand", to: "graveyard", card: cardName });
        }
      }
    }

    // Mill N
    var millM = oracle.match(/mill (\w+)/);
    if (millM) {
      var n = w2n(millM[1]);
      cmds.push({ type: "log", text: data.name + ": " + n + " carta" + (n > 1 ? "s" : "") + " del tope de la biblioteca al cementerio (actualiza manualmente si es necesario)." });
    }

    return cmds;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────

  function isPermanent(types) {
    return types.some(function (t) {
      return ["Creature", "Artifact", "Enchantment", "Planeswalker", "Land", "Battle"].includes(t);
    });
  }

  function isCreatureCard(c) {
    if (!c) return false;
    if (c.card_types && c.card_types.includes("Creature")) return true;
    if (c.type_line && /\bCreature\b/i.test(c.type_line)) return true;
    return false;
  }

  function findPlayer(id, state) {
    return (state.players || []).find(function (p) { return p.id === id; }) || null;
  }

  function playerName(id, state) {
    var p = findPlayer(id, state);
    return p ? p.name : id;
  }

  function resolveTargetPlayerId(target, state) {
    if (!target) return null;
    var t = target.toLowerCase();
    var p = (state.players || []).find(function (p) {
      return p.id.toLowerCase() === t || p.name.toLowerCase() === t;
    });
    return p ? p.id : null;
  }

  function findCardInBattlefields(name, state) {
    var lower = (name || "").toLowerCase();
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var found = (p.battlefield || []).some(function (c) {
        return String(c.name || "").toLowerCase() === lower;
      });
      if (found) return { playerId: p.id, zone: "battlefield" };
    }
    return null;
  }

  function findCardInZone(name, zone, state) {
    var lower = (name || "").toLowerCase();
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var found = (p[zone] || []).some(function (c) {
        return String(c.name || "").toLowerCase() === lower;
      });
      if (found) return { playerId: p.id, zone: zone };
    }
    return null;
  }

  function pickThreat(state, controller) {
    // Pick most threatening permanent in any opponent's battlefield
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.id === controller.id) continue;
      var permanents = (p.battlefield || []).filter(function (c) { return c.name; });
      if (permanents.length) return permanents[0].name;
    }
    return null;
  }

  function pickFromGraveyard(state, controller) {
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var cards = (p.graveyard || []).filter(function (c) { return c.name; });
      if (cards.length) return cards[cards.length - 1].name;
    }
    return null;
  }

  function askUser(isUser, message) {
    if (!isUser) return null;
    return (window.prompt(message, "") || "").trim() || null;
  }

  function w2n(word) {
    var map = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    return map[String(word || "").toLowerCase()] || parseInt(word) || 1;
  }

  window.MagicSpellResolver = { applyEffects: applyEffects };
})();
