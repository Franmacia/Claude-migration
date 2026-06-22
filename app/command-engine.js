(function () {
  "use strict";

  const supportedCommands = [
    "startGame",
    "draw",
    "setLife",
    "changeLife",
    "setMana",
    "setThreat",
    "setPhase",
    "setActivePlayer",
    "setPriority",
    "nextTurn",
    "passPriority",
    "addStack",
    "resolveStack",
    "counterStack",
    "combatDamage",
    "moveCard",
    "addCard",
    "tap",
    "untap",
    "setCommander",
    "setHandCount",
    "addCounter",
    "removeCounter",
    "addCommanderDamage",
    "registerSeen",
    "log"
  ];

  function applyCodexCommands(input, context) {
    const parsed = parseCommandInput(input);
    const commands = normalizeCommands(parsed);
    if (!Array.isArray(commands)) throw new Error("El JSON debe ser un array o tener { commands: [] }.");
    commands.forEach((command) => {
      const type = normalizeCommandType(command.type || command.action);
      if (type && !supportedCommands.includes(type)) throw new Error("Comando no soportado: " + type);
    });
    const applied = [];
    commands.forEach((command) => {
      const type = command.type || command.action;
      if (!type) return;
      const normalizedType = normalizeCommandType(type);
      applyOneCommand(normalizedType, command, context);
      applied.push(normalizedType);
    });
    context.state.log.unshift({
      time: context.stamp(),
      text: "Codex aplica " + applied.length + " orden" + (applied.length === 1 ? "" : "es") + ": " + applied.join(", ") + "."
    });
  }

  function parseCommandInput(input) {
    const text = String(input || "").trim();
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced) return JSON.parse(fenced[1]);
    try {
      return JSON.parse(text);
    } catch (error) {
      const objectStart = text.search(/[\[{]/);
      if (objectStart < 0) throw error;
      const fragment = balancedJsonFragment(text, objectStart);
      return JSON.parse(fragment || text.slice(objectStart));
    }
  }

  function balancedJsonFragment(text, start) {
    const open = text[start];
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = start; index < text.length; index += 1) {
      const char = text[index];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (char === "\\") {
          escaped = true;
        } else if (char === "\"") {
          inString = false;
        }
        continue;
      }
      if (char === "\"") {
        inString = true;
      } else if (char === open) {
        depth += 1;
      } else if (char === close) {
        depth -= 1;
        if (depth === 0) return text.slice(start, index + 1);
      }
    }
    return "";
  }

  function normalizeCommands(parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.commands)) return parsed.commands;
    if (parsed && (parsed.type || parsed.action)) return [parsed];
    return null;
  }

  function normalizeCommandType(type) {
    const key = String(type || "").trim();
    const aliases = {
      pass: "passPriority",
      priorityPass: "passPriority",
      pass_priority: "passPriority",
      enginePassPriority: "passPriority",
      engineResolveTop: "resolveStack",
      add_to_stack: "addStack",
      move: "moveCard"
    };
    return aliases[key] || key;
  }

  function applyOneCommand(type, command, context) {
    const state = context.state;
    const player = command.player ? findPlayer(command.player, context) : null;
    if (type === "startGame") {
      state.game.status = "in_progress";
      state.game.turn = command.turn || state.game.turn || 1;
      state.game.phase = command.phase || "Untap";
      if (command.activePlayer) state.game.activePlayerId = findPlayer(command.activePlayer, context).id;
      if (command.priorityPlayer) state.game.priorityPlayerId = findPlayer(command.priorityPlayer, context).id;
      return true;
    }
    if (type === "draw") {
      if (!player) throw new Error("draw necesita player.");
      context.drawCards(player, command.count || 1);
      return true;
    }
    if (type === "setLife") {
      if (!player) throw new Error("setLife necesita player.");
      player.life = Number(command.life);
      return true;
    }
    if (type === "changeLife") {
      if (!player) throw new Error("changeLife necesita player.");
      player.life += Number(command.amount || 0);
      return true;
    }
    if (type === "setMana") {
      if (!player) throw new Error("setMana necesita player.");
      player.manaOpen = command.mana || "";
      return true;
    }
    if (type === "setThreat") {
      if (!player) throw new Error("setThreat necesita player.");
      player.threat = Number(command.threat || 0);
      return true;
    }
    if (type === "setPhase") {
      state.game.phase = command.phase || state.game.phase;
      return true;
    }
    if (type === "setActivePlayer") {
      state.game.activePlayerId = findPlayer(command.player, context).id;
      return true;
    }
    if (type === "setPriority") {
      state.game.priorityPlayerId = findPlayer(command.player, context).id;
      return true;
    }
    if (type === "nextTurn") {
      context.advanceTurn(command.phase || "Untap");
      return true;
    }
    if (type === "passPriority") {
      context.passPriority();
      return true;
    }
    if (type === "addStack") {
      const controller = player || findPlayer(command.controller || state.game.priorityPlayerId, context);
      state.game.stack.push({
        id: context.cryptoId(),
        controllerId: controller.id,
        card: command.card || command.name || "Objeto sin nombre",
        target: command.target || ""
      });
      state.game.priorityPassCount = 0;
      context.registerSeen(command.card || command.name, controller.name, "stack", command.notes || "");
      return true;
    }
    if (type === "resolveStack") {
      if (!command.destination && typeof context.resolveTopStack === "function") {
        context.resolveTopStack();
        return true;
      }
      const resolved = state.game.stack.pop();
      if (!resolved) return true;
      const controller = findPlayer(resolved.controllerId, context);
      const destination = command.destination || "graveyard";
      if (["battlefield", "graveyard", "exile", "commandZone"].includes(destination)) {
        controller[destination].push(context.card(resolved.card));
        context.registerSeen(resolved.card, controller.name, destination, command.notes || "");
      }
      return true;
    }
    if (type === "counterStack") {
      const target = command.target || command.card || command.name || command.stackId;
      if (!target) {
        state.log.unshift({ time: context.stamp(), text: "Counterspell sin objetivo: no se modifica la pila." });
        return true;
      }
      const index = findStackIndex(state.game.stack, target);
      if (index < 0) {
        state.log.unshift({ time: context.stamp(), text: "No se encontro en pila: " + target + "." });
        return true;
      }
      const countered = state.game.stack.splice(index, 1)[0];
      const controller = findPlayer(countered.controllerId, context);
      if (controller && controller.graveyard) {
        controller.graveyard.push(context.card(countered.card));
        context.registerSeen(countered.card, controller.name, "graveyard", command.notes || "Contrarrestado.");
      }
      state.game.priorityPassCount = 0;
      state.log.unshift({ time: context.stamp(), text: "Contrarrestado: " + countered.card + "." });
      return true;
    }
    if (type === "combatDamage") {
      if (!player) throw new Error("combatDamage necesita player.");
      const amount = Number(command.amount || 0);
      player.life -= amount;
      state.log.unshift({
        time: context.stamp(),
        text: player.name + " recibe " + amount + " de da\u00f1o de combate" + (command.source ? " de " + command.source : "") + "."
      });
      return true;
    }
    if (type === "moveCard") {
      if (!player) throw new Error("moveCard necesita player.");
      moveByCommand(player, command, context);
      return true;
    }
    if (type === "addCard") {
      if (!player) throw new Error("addCard necesita player.");
      addCardByCommand(player, command.zone || "battlefield", command.card || command.name, command, context);
      return true;
    }
    if (type === "tap" || type === "untap") {
      if (!player) throw new Error(type + " necesita player.");
      setTappedByCommand(player, command.zone || "battlefield", command.card || command.name, type === "tap");
      return true;
    }
    if (type === "setCommander") {
      if (!player) throw new Error("setCommander necesita player.");
      player.commander = command.commander || command.card || player.commander;
      player.commandZone = player.commander ? [context.card(player.commander)] : [];
      context.registerSeen(player.commander, player.name, "command_zone", "Comandante definido por Codex.");
      return true;
    }
    if (type === "setHandCount") {
      if (!player) throw new Error("setHandCount necesita player.");
      player.handCount = Number(command.count || 0);
      return true;
    }
    if (type === "addCounter") {
      if (!player) throw new Error("addCounter necesita player.");
      const counterZone = command.zone || "battlefield";
      const counterCard = (player[counterZone] || []).find((c) => sameCardName(c.name, command.card || command.name));
      if (counterCard) {
        counterCard.counters = (counterCard.counters || 0) + Number(command.count || 1);
        if (command.counterType) counterCard.counterType = command.counterType;
      }
      return true;
    }
    if (type === "removeCounter") {
      if (!player) throw new Error("removeCounter necesita player.");
      const counterZone = command.zone || "battlefield";
      const counterCard = (player[counterZone] || []).find((c) => sameCardName(c.name, command.card || command.name));
      if (counterCard && counterCard.counters) {
        counterCard.counters = Math.max(0, counterCard.counters - Number(command.count || 1));
      }
      return true;
    }
    if (type === "addCommanderDamage") {
      const target = findPlayer(command.target, context);
      if (!target) throw new Error("addCommanderDamage necesita target.");
      if (!target.commanderDamage) target.commanderDamage = {};
      const src = command.source || command.card || "?";
      target.commanderDamage[src] = (target.commanderDamage[src] || 0) + Number(command.amount || 0);
      if (target.commanderDamage[src] >= 21) {
        state.log.unshift({ time: context.stamp(), text: target.name + " ha recibido 21 de daño de comandante de " + src + "." });
      }
      return true;
    }
    if (type === "registerSeen") {
      context.registerSeen(command.card || command.name, command.source || "Codex", command.zone || "relevant", command.notes || "");
      return true;
    }
    if (type === "log") {
      state.log.unshift({ time: context.stamp(), text: command.text || "" });
      return true;
    }
    return false;
  }

  function findPlayer(value, context) {
    const needle = String(value || "").toLowerCase();
    const player = context.state.players.find((candidate) =>
      candidate.id.toLowerCase() === needle || candidate.name.toLowerCase() === needle
    );
    if (!player) throw new Error("Jugador no encontrado: " + value);
    return player;
  }

  function findStackIndex(stack, target) {
    const needle = String(target || "").toLowerCase();
    for (let index = (stack || []).length - 1; index >= 0; index -= 1) {
      const entry = stack[index] || {};
      if (String(entry.id || "").toLowerCase() === needle) return index;
      if (sameCardName(entry.card, needle)) return index;
    }
    return -1;
  }

  function moveByCommand(player, command, context) {
    const from = normalizeZone(command.from || "hand");
    const to = normalizeZone(command.to || "battlefield");
    const moving = removeFromZone(player, from, command.card || command.name, command.index, context);
    if (!moving) throw new Error("Carta no encontrada para mover.");
    addCardObjectToZone(player, to, moving, context);
    if (to !== "hand" && to !== "library") context.registerSeen(moving.name || moving, player.name, to, command.notes || "");
  }

  function addCardByCommand(player, zone, name, command, context) {
    if (!name) throw new Error("addCard necesita card/name.");
    const targetZone = normalizeZone(zone);
    const value = context.card(name);
    value.tapped = Boolean(command.tapped);
    addCardObjectToZone(player, targetZone, value, context);
    if (targetZone !== "hand" && targetZone !== "library") context.registerSeen(name, player.name, targetZone, command.notes || "");
  }

  function addCardObjectToZone(player, zone, value, context) {
    if (zone === "hand") {
      player.hand.push(value.name || value);
      player.handCount = player.hand.length;
      return;
    }
    if (zone === "library") {
      player.library.push(value.name || value);
      player.libraryCount = player.library.length;
      return;
    }
    player[zone].push(typeof value === "string" ? context.card(value) : value);
  }

  function removeFromZone(player, zone, name, index, context) {
    const hasIndex = Number.isFinite(Number(index));
    if (!name && !hasIndex) return null;
    if (zone === "hand" || zone === "library") {
      const list = player[zone];
      const removeIndex = hasIndex ? Number(index) : list.findIndex((entry) => sameCardName(entry, name));
      if (removeIndex < 0) return null;
      const removed = list.splice(removeIndex, 1)[0];
      player[zone + "Count"] = list.length;
      if (zone === "hand") player.handCount = list.length;
      if (zone === "library") player.libraryCount = list.length;
      return context.card(removed);
    }
    const list = player[zone];
    const removeIndex = hasIndex ? Number(index) : list.findIndex((entry) => sameCardName(entry.name, name));
    if (removeIndex < 0) return null;
    return list.splice(removeIndex, 1)[0];
  }

  function setTappedByCommand(player, zone, name, tapped) {
    const targetZone = normalizeZone(zone);
    const list = player[targetZone] || [];
    const target = list.find((entry) => sameCardName(entry.name, name));
    if (!target) throw new Error("Carta no encontrada: " + name);
    target.tapped = tapped;
  }

  function sameCardName(actual, expected) {
    if (!expected) return true;
    return String(actual || "").toLowerCase() === String(expected || "").toLowerCase();
  }

  function normalizeZone(zone) {
    const key = String(zone || "").toLowerCase();
    const zones = {
      hand: "hand",
      mano: "hand",
      library: "library",
      biblioteca: "library",
      battlefield: "battlefield",
      campo: "battlefield",
      graveyard: "graveyard",
      cementerio: "graveyard",
      exile: "exile",
      exilio: "exile",
      commandzone: "commandZone",
      command_zone: "commandZone",
      mando: "commandZone"
    };
    return zones[key] || zone;
  }

  window.MagicCommandEngine = {
    applyCodexCommands,
    parseCommandInput,
    balancedJsonFragment,
    normalizeCommands,
    normalizeCommandType,
    normalizeZone
  };
})();
