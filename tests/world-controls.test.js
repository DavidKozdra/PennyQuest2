/** @jest-environment jsdom */
"use strict";

const { bootGame } = require("./helpers/boot-game");
const get = (selector) => document.querySelector(selector);
function key(code, repeat = false) {
  window.dispatchEvent(
    new KeyboardEvent("keydown", { code, repeat, bubbles: true }),
  );
}

let view, game, state;
beforeEach(() => {
  state = "walking";
  view = {
    frame: jest.fn(() => ({ x: 0.5, y: 0.68, visible: state === "walking" })),
    mode: () => state,
    key: jest.fn(() => true),
    clear: jest.fn(),
    reset: jest.fn(),
    syncDesk: jest.fn(),
    setStick: jest.fn(),
    toggleSeat: jest.fn(
      () => (state = state === "seated" ? "walking" : "seated"),
    ),
    approachMachine: jest.fn(() => (state = "machine")),
    leaveMachine: jest.fn(() => (state = "walking")),
    machine: {
      busy: false,
      result: null,
      start: jest.fn(function (result) {
        this.busy = true;
        this.result = result;
      }),
    },
    crack: jest.fn(),
  };
  window.PennyTable = { createTable: () => view };
  game = bootGame();
  game.G.settings.reduceMotion = true;
  game.G.settings.tutorialSeen = true;
  get("#menu-continue").click();
  get("#intro-skip").click();
  get('[data-difficulty="meh"]').click();
  game.updateFirstPerson(16);
});
afterEach(() => {
  delete window.PennyTable;
});

test("pack shortcuts require sitting and the phone blocks field actions", () => {
  expect(get("#chair-control").classList.contains("at-chair")).toBe(true);
  const original = { ...game.G.packs };
  key("KeyW");
  expect(view.key).toHaveBeenCalledWith("KeyW", true);
  key("Space");
  key("KeyB");
  expect(game.G.packs).toEqual(original);
  expect(game.G.openRoll).toBeNull();
  key("KeyP");
  key("KeyF");
  key("KeyE");
  expect(view.approachMachine).not.toHaveBeenCalled();
  expect(view.toggleSeat).not.toHaveBeenCalled();
  key("KeyP");
  get("#chair-control").click();
  expect(state).toBe("seated");
  key("Space");
  expect(view.crack).toHaveBeenCalledTimes(1);
  key("KeyF");
  expect(state).toBe("seated");
  game.updateFirstPerson(600);
  key("KeyF");
  expect(state).toBe("walking");
});

test("the machine charges at most once per spin and retains the outcome when the player leaves", () => {
  game.G.packMasteryPoints = 4;
  get("#machine-go").click();
  expect(state).toBe("machine");
  expect(game.G.gumballRolls).toBe(0);
  expect(get("#machine-roll").disabled).toBe(true);
  key("KeyE");
  expect(view.machine.start).not.toHaveBeenCalled();
  expect(game.G.packMasteryPoints).toBe(4);
  game.G.packMasteryPoints = 15;
  game.updateFirstPerson(16);
  key("KeyE", true);
  expect(game.G.gumballRolls).toBe(0);
  get("#machine-roll").click();
  key("KeyE");
  expect(game.G.gumballRolls).toBe(1);
  expect(view.machine.start).toHaveBeenCalledTimes(1);
  expect(view.machine.result).toMatchObject(game.G.gumballLastResult);
  expect(game.G.packMasteryPoints).toBe(game.G.gumballPity ? 12 : 10);
  key("Escape");
  expect(state).toBe("walking");
  game.saveNow();
  const saveKey = "raymond-quest-koz-v1";
  const restored = bootGame({
    localStorage: { [saveKey]: localStorage.getItem(saveKey) },
  });
  expect(restored.G.gumballRolls).toBe(1);
  expect(restored.G.gumballLastResult).toEqual(game.G.gumballLastResult);
  expect(restored.G.packMasteryPoints).toBe(game.G.packMasteryPoints);
});

test("desk snapshots reflect wallet order, duplicates, consumption and actual crew turns", () => {
  const g = game.G;
  const snapshot = () => {
    game.updateFirstPerson(180);
    return view.syncDesk.mock.calls.at(-1)[0];
  };
  expect(snapshot()).toEqual(
    expect.objectContaining({ types: [], bills: [], workers: [] }),
  );
  game.grantCharm("bananaCharm");
  game.grantCharm("bananaCharm");
  game.grantCharm("panicButtonCharm");
  const first = game.grantDollar("redDollar", []);
  const second = game.grantDollar("allWork", []);
  expect(snapshot().types).toEqual(["bananaCharm", "panicButtonCharm"]);
  expect(snapshot().bills.map((b) => b.id)).toEqual([first.id, second.id]);
  game.removeDollarFromWallet(0);
  game.activateCharm("panicButtonCharm");
  const items = snapshot();
  expect(items.types).toEqual(["bananaCharm"]);
  expect(items.bills[0].id).toBe(second.id);
  expect(items.extra.id).toBe(first.id);
  g.crewUnlocked = true;
  g.pipes = 20;
  game.gsm.setState("crew");
  get("#crew-hire").click();
  key("KeyP");
  g.packs = { kozdra: 2 };
  const worker = g.pennyWorkers[0];
  const before = JSON.stringify(worker);
  const ready = snapshot().workers[0];
  expect(ready.next.size).toBe(5);
  expect(JSON.stringify(worker)).toBe(before);
  const turn = game.tickPennyCrew(game.CREW_TICK_MAX_MS);
  const after = snapshot().workers[0];
  expect(turn.workerId).toBe(after.id);
  expect(after.packs).toBe(1);
  expect(after.last).toEqual(ready.next);
  expect(g.packs.kozdra).toBe(1);
  expect(get("#pack-owned").textContent).toBe("1");
  worker.enabled = false;
  expect(snapshot().workers[0].next).toBeNull();
  expect(worker.packsOpened).toBe(1);
});

test("both machine interfaces share the actual items, miss protection and pack counts", () => {
  game.G.packMasteryPoints = 40;
  const charm = game.rollGumball(0.1, true);
  expect(game.G.charms[charm.itemType]).toBe(1);
  const bill = game.rollGumball(0.8, true);
  expect(game.G.wallet).toContain(bill.id);
  const bundle = game.rollGumball(0.54, true);
  expect(bundle.colors).toHaveLength(3);
  const miss = game.rollGumball(0.98, true);
  expect(miss.outcome).toBe("nothing");
  expect(game.G.gumballPity).toBe(true);
  get("#machine-go").click();
  expect(get("#machine-status").textContent).toContain("32% DOLLAR");
  expect(get("#machine-status").textContent).toContain("0% NOTHING");
  expect(game.rollGumball(0.98).outcome).toBe("dollar");
  game.updateFirstPerson(16);
  expect(get("#machine-status").textContent).toContain("22% DOLLAR");
  expect(get("#machine-status").textContent).toContain("10% NOTHING");
  expect(game.G.gumballHistory).toHaveLength(5);
});

test("the playable desk preview respects settings but leaves an existing run untouched", () => {
  const storageKey = "raymond-quest-koz-v1";
  game.G.settings.muteMusic = true;
  game.G.week = 14;
  game.G.dayRemainingMs = 50;
  game.G.packMasteryPoints = 789;
  game.G.gumballPity = true;
  game.grantDollar("printedDollar", []);
  game.grantCharm("panicButtonCharm");
  game.saveNow();
  const raw = localStorage.getItem(storageKey);
  expect(raw).toBeTruthy();
  const restore = () => bootGame({ localStorage: { [storageKey]: raw } });
  const path = location.pathname;
  try {
    history.replaceState(null, "", "?demo=desk");
    const preview = restore();
    expect(preview.G.settings.muteMusic).toBe(true);
    expect(preview.G.week).toBe(1);
    expect(preview.G.dayRemainingMs).toBe(preview.DAY_DURATION_MS);
    expect(preview.G.packMasteryPoints).toBe(35);
    expect(preview.G.gumballPity).toBe(false);
    expect(preview.G.pennyWorkers).toHaveLength(4);
    expect(preview.G.dollars).toHaveLength(4);
    expect(preview.G.charms.panicButtonCharm || 0).toBe(0);
    preview.rollGumball(0.2, true);
    preview.saveNow();
    expect(localStorage.getItem(storageKey)).toBe(raw);
  } finally {
    history.replaceState(null, "", path);
  }
  const loaded = restore();
  expect(loaded.G.week).toBe(14);
  expect(loaded.G.packMasteryPoints).toBe(789);
  expect(loaded.G.gumballPity).toBe(true);
  expect(loaded.G.dollars).toHaveLength(1);
});
