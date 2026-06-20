(function () {
  "use strict";

  function applyCodexCommands(input, context) {
    const parsed = JSON.parse(input);
    const commands = Array.isArray(parsed) ? parsed : parsed.commands;
    if (!Array.isArray(commands)) throw new Error("El JSON debe ser un array o tener { commands: [] }.");
    const applied = [];
    commands.forEach((command) => {
      const type = command.type || command.action;
      if (!type) return;
      applyOneCommand(type, command, context);
      applied.push(type);
    });
    context.state.log.unshift({
      time: context.stamp(),
      text: "Codex aplica " + applied.length + " orden" + (applied.length === 1 ? "" : "es") + ": " + applied.join(", ") + "."
    });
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
      return;
    }
    if (type === "draw") {
      if (!player) throw new Error("draw necesita player.");
      context.drawCards(player, command.count || 1);
      return;
    }
    if (type === "setLife") {
      if (!player) throw new Error("setLife necesita player.");
      player.life = Number(command.life);
      return;
    }
    if (type === "changeLife") {
      if (!player) throw new Error("changeLife necesita player.");
      player.life += Number(command.amount || 0);
      return;
    }
    if (type === "setMana") {
      if (!player) throw new Error("setMana necesita player.");
      player.manaOpen = command.mana || "";
      return;
    }
    if (type === "setThreat") {
      if (!player) throw new Error("setThreat necesita player.");
      player.threat = Number(command.threat || 0);
      return;
    }
    if (type === "setPhase") {
      state.game.phase = command.phase || state.game.phase;
      return;
    }
    if (type === "setActivePlayer") {
      state.game.activePlayerId = findPlayer(command.player, context).id;
      return;
    }
    if (type === "setPriority") {
      state.game.priorityPlayerId = findPlayer(command.player, context).id;
      return;
    }
    if (type === "nextTurn") {
      context.advanceTurn(command.phase || "Untap");
      return;
    }
    if (type === "passPriority") {
      context.passPriority();
      return;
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
      return;
    }
    if (type === "resolveStack") {
      const resolved = state.game.stack.pop();
      if (!resolved) return;
      const controller = findPlayer(resolved.controllerId, context);
      const destination = command.destination || "graveyard";
      if (["battlefield", "graveyard", "exile", "commandZone"].includes(destination)) {
        controller[destination].push(context.card(resolved.card));
        context.registerSeen(resolved.card, controller.name, destination, command.notes || "");
      }
      return;
    }
    if (type === "moveCard") {
      if (!player) throw new Error("moveCard necesita player.");
      moveByCommand(player, command, context);
      return;
    }
    if (type === "addCard") {
      if (!player) throw new Error("addCard necesita player.");
      addCardByCommand(player, command.zone || "battlefield", command.card || command.name, command, context);
      return;
    }
    if (type === "tap" || type === "untap") {
      if (!player) throw new Error(type + " necesita player.");
      setTappedByCommand(player, command.zone || "battlefield", command.card || command.name, type === "tap");
      return;
    }
    if (type === "setCommander") {
      if (!player) throw new Error("setCommander necesita player.");
      player.commander = command.commander || command.card || player.commander;
      player.commandZone = player.commander ? [context.card(player.commander)] : [];
      context.registerSeen(player.commander, player.name, "command_zone", "Comandante definido por Codex.");
      return;
    }
    if (type === "setHandCount") {
      if (!player) throw new Error("setHandCount necesita player.");
      player.handCount = Number(command.count || 0);
      return;
    }
    if (type === "registerSeen") {
      context.registerSeen(command.card || command.name, command.source || "Codex", command.zone || "relevant", command.notes || "");
      return;
    }
    if (type === "log") {
      state.log.unshift({ time: context.stamp(), text: command.text || "" });
    }
  }

  function findPlayer(value, context) {
    const needle = String(value || "").toLowerCase();
    const player = context.state.players.find((candidate) =>
      candidate.id.toLowerCase() === needle || candidate.name.toLowerCase() === needle
    );
    if (!player) throw new Error("Jugador no encontrado: " + value);
    return player;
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
    if (zone === "hand" || zone === "library") {
      const list = player[zone];
      const removeIndex = Number.isFinite(Number(index)) ? Number(index) : list.findIndex((entry) => sameCardName(entry, name));
      if (removeIndex < 0) return null;
      const removed = list.splice(removeIndex, 1)[0];
      player[zone + "Count"] = list.length;
      if (zone === "hand") player.handCount = list.length;
      if (zone === "library") player.libraryCount = list.length;
      return context.card(removed);
    }
    const list = player[zone];
    const removeIndex = Number.isFinite(Number(index)) ? Number(index) : list.findIndex((entry) => sameCardName(entry.name, name));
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
    normalizeZone
  };
})();
