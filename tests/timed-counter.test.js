/** @jest-environment jsdom */
"use strict";

const { bootGame } = require("./helpers/boot-game");
const saveKey = "raymond-quest-koz-v1";
const get = (selector) => document.querySelector(selector);
function start() {
  const c = bootGame();
  c.G.settings.reduceMotion = true;
  c.G.settings.tutorialSeen = true;
  get("#menu-continue").click();
  get("#intro-skip").click();
  get('[data-difficulty="meh"]').click();
  return c;
}
function reload() {
  return bootGame({
    localStorage: { [saveKey]: window.localStorage.getItem(saveKey) },
  });
}

describe("first-person table", () => {
  let view;
  beforeEach(() => {
    view = {
      frame: jest.fn(),
      crack: jest.fn(),
      reset: jest.fn(),
      clear: jest.fn(),
      key: jest.fn(),
    };
    window.PennyTable = { createTable: () => view };
  });
  afterEach(() => {
    delete window.PennyTable;
  });

  test("menu duels use the phone without advancing the run and loss keeps the 3D table", () => {
    const c = bootGame();
    c.G.settings.reduceMotion = true;
    const remaining = c.G.dayRemainingMs;
    get("#menu-duel").click();
    expect(c.gsm.is("duel")).toBe(true);
    expect(get("#phone #duel-code")).toBeTruthy();
    expect(document.body.classList.contains("immersive")).toBe(true);
    c.updateDayClock(15000);
    expect(c.G.dayRemainingMs).toBe(remaining);
    get("#phone-close").click();
    expect(c.gsm.is("menu")).toBe(true);
    expect(get("#phone").hidden).toBe(true);
    c.G.lost = true;
    c.gsm.setState("lost");
    expect(document.body.classList.contains("immersive")).toBe(true);
    get("#lost-start-over").click();
    expect(c.gsm.is("intro")).toBe(true);
  });

  test("P opens the phone, its Tree spends live MP, and the phone closes back to play", () => {
    const c = start();
    const press = (code) =>
      window.dispatchEvent(
        new KeyboardEvent("keydown", { code, bubbles: true }),
      );
    expect(get("#btn-phone kbd").textContent).toBe("P");
    expect(get("#btn-phone").getAttribute("aria-expanded")).toBe("false");
    c.G.packMasteryPoints = 2;
    press("KeyP");
    expect(document.body.dataset.phone).toBe("home");
    expect(get("#phone-pack").hidden).toBe(false);
    expect(get("#phone-pack").textContent).toContain("duct tape");
    press("Space");
    expect(c.G.openRoll).toBeNull();
    get('#phone [data-tab="tree"]').click();
    expect(document.body.dataset.phone).toBe("app");
    expect(get("#phone #screens .screen.on")).toBeTruthy();
    get('#phone [data-mastery-upgrade="guiltyPockets"]').click();
    expect(c.G.packMasteryPoints).toBe(0);
    press("Escape");
    expect(document.body.dataset.phone).toBe("home");
    press("KeyP");
    expect(get("#phone").hidden).toBe(true);
    expect(get(".app #screens .screen.on")).toBeTruthy();
    expect(get("#pack-quantity").options).toHaveLength(2);
    get("#btn-phone").click();
    get("#phone-close").click();
    expect(get("#phone").hidden).toBe(true);
  });
  test("saving from the title screen or during the intro cannot bypass the first contract", () => {
    let c = bootGame();
    c.G.settings.reduceMotion = true;
    c.saveNow();
    c = reload();
    get("#menu-continue").click();
    expect(c.gsm.getState()).toBe("intro");
    c.saveNow();
    c = reload();
    get("#menu-continue").click();
    expect(c.gsm.getState()).toBe("intro");
    get("#intro-skip").click();
    get('[data-difficulty="meh"]').click();
    c = reload();
    get("#menu-continue").click();
    expect(c.gsm.getState()).toBe("counter");
    expect(c.G.packs.kozdra).toBe(1);
    c.startOverAfterLoss();
    c.saveNow();
    c = reload();
    get("#menu-continue").click();
    expect(c.gsm.getState()).toBe("intro");
  });
  test("replaying the phone walkthrough never spends a pack or bypasses signing", () => {
    const c = bootGame();
    c.G.settings.reduceMotion = true;
    const replay = () => {
      const before = { ...c.G.packs };
      get("#set-tutorial").click();
      for (let i = 0; i < 3; i++) get("#tut-next").click();
      expect(get("#tutorial-body").textContent).toContain("press P");
      for (let i = 0; i < 3; i++) get("#tut-next").click();
      expect(get("#tut-next").textContent).toBe("DONE");
      get("#tut-next").click();
      expect(c.G.packs).toEqual(before);
      expect(c.G.openRoll).toBeNull();
    };
    get("#menu-settings").click();
    replay();
    get("#phone-close").click();
    get("#menu-continue").click();
    expect(c.gsm.getState()).toBe("intro");
    get("#intro-skip").click();
    get('[data-difficulty="meh"]').click();
    get("#btn-phone").click();
    get('[data-tab="settings"]').click();
    replay();
    expect(c.gsm.getState()).toBe("counter");
  });
  test("one click animates five pennies and reports the final selling price once", () => {
    const c = start();
    const cash = c.G.cash;
    get("#btn-crack").click();
    expect(c.gsm.getState()).toBe("open");
    expect(view.crack).toHaveBeenCalledWith(
      c.G.openRoll.pennies.map((p) => ({
        red: !!p.isRed,
        marked: c.pennyMarkCount(p) > 0,
      })),
      true,
    );
    const expected = c.G.openRoll.pennies.reduce(
      (total, p) => total + c.finalPennyValue(p),
      0,
    );
    c.screensCtl.onStateChange("open");
    expect(view.crack).toHaveBeenCalledTimes(1);
    c.updateFirstPerson(1);
    expect(c.G.totalOpened).toBe(0);
    c.updateFirstPerson(240);
    expect(c.gsm.getState()).toBe("counter");
    expect(c.G.cash).toBe(cash + expected);
    expect(get("#roll-result").hidden).toBe(false);
    expect(get("#roll-result b").textContent).toBe(
      "+$" + (expected / 100).toFixed(2),
    );
    expect(get("#roll-result").textContent).toContain("5 pennies");
    c.updateFirstPerson(3000);
    expect(get("#roll-result").hidden).toBe(true);
    expect(c.G.cash).toBe(cash + expected);
    expect(c.G.totalOpened).toBe(5);
    expect(c.G.packMastery.kozdra).toBe(1);
    expect(c.G.openRoll).toBeNull();
  });
  test("opening the phone mid-crack sweeps the unpaid coins and cancels the pending reveal", () => {
    const c = start();
    c.G.settings.reduceMotion = false;
    get("#btn-crack").click();
    c.updateFirstPerson(420);
    get("#btn-phone").click();
    expect(c.G.totalOpened).toBe(5);
    const paid = c.G.cash;
    const receipt = get("#phone-receipt");
    expect(receipt.hidden).toBe(false);
    expect(receipt.textContent).toContain("5 pennies");
    expect(receipt.querySelector("b").textContent).toBe(
      get("#roll-result b").textContent,
    );
    c.updateFirstPerson(2000);
    expect(c.G.cash).toBe(paid);
    expect(c.G.openRoll).toBeNull();
    expect(document.body.dataset.phone).toBe("home");
  });
  test("the upgraded button uses real finds for the pile and pays every coin beyond the display cap", () => {
    const c = start();
    c.G.settings.reduceMotion = false;
    c.G.packs.standard = 17;
    c.G.packMasteryPoints = 30;
    c.buyPackMasteryUpgrade("bigRedButton");
    c.buyPackMasteryUpgrade("biggerRedButton");
    const balance = c.G.cash;
    get("#btn-crack").click();
    const gain = c.G.cash - balance;
    expect(c.G.totalOpened).toBe(855);
    const coins = view.crack.mock.calls[0][0];
    expect(coins.slice(0, 160)).toEqual(
      c.G.collection.slice(0, 160).map((p) => ({
        red: !!p.isRed,
        marked: c.pennyMarkCount(p) > 0,
      })),
    );
    expect(get("#roll-result").hidden).toBe(true);
    c.updateFirstPerson(950);
    expect(get("#roll-result").hidden).toBe(false);
    expect(get("#roll-result b").textContent).toBe(
      "+$" + (gain / 100).toFixed(2),
    );
    expect(get("#roll-result").textContent).toContain("855 pennies");
    expect(get("#roll-result").textContent).toContain(
      "Marked pennies " + c.G.weekStats.errors,
    );
    expect(c.G.cash).toBe(balance + gain);
  });
  test("resuming a saved 3D crack pays exactly the saved roll", () => {
    let c = start();
    get("#btn-crack").click();
    const ids = c.G.openRoll.pennies.map((p) => p.id);
    c.saveNow();
    c = reload();
    get("#menu-continue").click();
    expect(c.G.openRoll.pennies.map((p) => p.id)).toEqual(ids);
    c.updateFirstPerson(1300);
    expect(c.G.collection.map((p) => p.id)).toEqual(ids.reverse());
    expect(c.G.packs.kozdra).toBe(0);
    expect(c.G.totalOpened).toBe(5);
    expect(c.G.packMastery.kozdra).toBe(1);
  });
  test("a losing Lawsuit Pack has one minus sign and its receipt follows the language and run", () => {
    const c = start();
    c.G.packs.lawsuit = 1;
    c.G.stats.welcomeRollUsed = true;
    c.crackRoll("lawsuit");
    const pack = c.G.openRoll.pennies;
    expect(pack).toHaveLength(1);
    Object.assign(pack[0], { value: -126, fixedValue: true });
    const cash = c.G.cash;
    c.updateFirstPerson(240);
    expect(c.G.cash).toBe(cash - 126);
    expect(get("#roll-result b.loss").textContent).toBe("-$1.26");
    get("#btn-phone").click();
    expect(get("#phone-pack").hidden).toBe(true);
    expect(get("#phone-receipt b.loss").textContent).toBe("-$1.26");
    expect(get("#phone-receipt").textContent).toContain("1 penny");
    c.setLanguage("ja");
    expect(get("#phone-receipt").textContent).toContain("1 枚");
    const allow = jest.spyOn(window, "confirm").mockReturnValue(true);
    try {
      c.resetRun();
      expect(get("#phone-receipt").hidden).toBe(true);
      expect(get("#roll-result").hidden).toBe(true);
    } finally {
      allow.mockRestore();
    }
  });
  test("inspection follows the 3D crack and keeps individual reveals inside the handset", () => {
    const c = start();
    get("#btn-phone").click();
    get('#phone [data-tab="settings"]').click();
    get("#set-inspect").click();
    get("#phone-close").click();
    get("#btn-crack").click();
    expect(document.body.classList.contains("immersive")).toBe(true);
    expect(get("#phone").hidden).toBe(true);
    expect(view.crack).toHaveBeenCalledTimes(1);
    c.updateFirstPerson(120);
    expect(document.body.dataset.phone).toBe("inspect");
    expect(get("#phone #screens .screen.on #btn-collect-all")).toBeTruthy();
    expect(document.activeElement).toBe(get("#btn-keep"));
    expect(c.G.openRoll).toBeTruthy();
    get("#phone #btn-keep").click();
    expect(c.G.totalOpened).toBe(1);
    get("#phone #btn-collect-all").click();
    expect(c.G.openRoll).toBeNull();
    expect(c.G.totalOpened).toBe(5);
    expect(get("#phone").hidden).toBe(true);
    expect(c.gsm.getState()).toBe("counter");
    expect(get("#roll-result").hidden).toBe(false);
    expect(get("#roll-result").textContent).toContain("5 pennies");
  });
  test("the icon shows actionable apps and one unread receipt, never the raw collection size", () => {
    const c = start();
    const badge = get("#btn-phone #phone-badge");
    expect(badge.hidden).toBe(true);
    c.G.contracts = [];
    c.G.packMasteryPoints = c.TREE_PROMPT_MP;
    c.G.cash = c.SHOP_PROMPT_CASH;
    c.renderTopbar();
    expect(badge.textContent).toBe("2");
    get("#btn-crack").click();
    c.updateFirstPerson(110);
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe("3");
    expect(get("#btn-phone").getAttribute("aria-label")).toContain(
      "3 notifications",
    );
    get("#btn-phone").click();
    expect(badge.textContent).toBe("2");
    get('[data-tab="tree"]').click();
    expect(badge.textContent).toBe("1");
    get("#phone-back").click();
    get('[data-tab="shop"]').click();
    get("#phone-close").click();
    expect(badge.hidden).toBe(true);
    expect(get("#btn-phone").getAttribute("aria-label")).toBe("PHONE");
  });
  test("ready buyers count as one phone alert and the shortcut shows how many", () => {
    const c = start();
    c.G.contracts = c.G.contracts
      .slice(0, 2)
      .map((offer) => ({ ...offer, req: {}, count: 1 }));
    get("#btn-crack").click();
    c.updateFirstPerson(110);
    expect(get("#phone-badge").textContent).toBe("2");
    get("#btn-phone").click();
    expect(get("#phone-contracts").dataset.ready).toBe("2");
    expect(get("#phone-badge").textContent).toBe("1");
    get("#phone-contracts").click();
    expect(c.gsm.is("collection")).toBe(true);
    c.G.contracts = [];
    get("#phone-close").click();
    expect(get("#phone-badge").hidden).toBe(true);
  });
  test("one fast crack blocks energy recovery for the opening and only the opening", () => {
    const c = start();
    c.G.settings.reduceMotion = false;
    c.G.energy = 5;
    c.updateDayClock(375);
    get("#btn-crack").click();
    expect(c.G.energy).toBe(4);
    expect(c.PACK_OPEN_MS).toBe(560);
    c.updateDayClock(559);
    c.updateFirstPerson(559);
    expect(c.G.openRoll).toBeTruthy();
    expect(c.G.energyRecoveryMs).toBe(375);
    c.updateDayClock(1);
    c.updateFirstPerson(1);
    expect(c.G.openRoll).toBeNull();
    expect(c.G.totalOpened).toBe(5);
    expect(c.G.energy).toBe(4);
    c.updateDayClock(624);
    expect(c.G.energy).toBe(4);
    c.updateDayClock(1);
    expect(c.G.energy).toBe(5);
    expect(get("#energy-value").textContent).toBe("5/60");
    expect(get("#hud-energy").classList.contains("charging")).toBe(true);
  });
  test.each([false, true])(
    "a long frame credits idle time after the landing (batch %s)",
    (batch) => {
      const c = start();
      c.G.settings.reduceMotion = false;
      c.G.energy = 4;
      if (batch) {
        c.G.packMasteryPoints = 5;
        c.buyPackMasteryUpgrade("bigRedButton");
      }
      get("#btn-crack").click();
      const before = c.G.energy;
      const frameMs = c.PACK_OPEN_MS + 1040;
      c.updateDayClock(frameMs);
      c.updateFirstPerson(frameMs);
      expect(c.G.openRoll).toBeNull();
      expect(c.G.energy).toBe(before + 1);
      expect(c.G.energyRecoveryMs).toBe(40);
    },
  );
  test("recharging unlocks a tired crack in place and continues through the phone", () => {
    let c = start();
    c.G.energy = 0;
    c.gsm.setState("shop");
    c.gsm.setState("counter");
    expect(get("#btn-crack").disabled).toBe(true);
    expect(get("#btn-crack").textContent).toContain("1s");
    c.updateDayClock(1000);
    expect(get("#btn-crack").disabled).toBe(false);
    get("#btn-phone").click();
    c.updateDayClock(1245);
    get('[data-tab="tree"]').click();
    c.updateDayClock(2130);
    expect(c.G.energy).toBe(4);
    c.saveNow();
    c = reload();
    c.updateDayClock(5000);
    expect(c.G.energy).toBe(4);
    get("#menu-continue").click();
    c.updateDayClock(625);
    expect(c.G.energy).toBe(5);
    c.updateDayClock(68000);
    expect(c.G.energy).toBe(c.currentEnergyMax());
    expect(c.G.energyRecoveryMs).toBe(0);
    expect(get("#hud-energy").classList.contains("charging")).toBe(false);
    c.G.energy = c.currentEnergyMax() + 9;
    c.updateDayClock(2000);
    expect(c.G.energy).toBe(c.currentEnergyMax() + 9);
  });
  test("the plunger also pauses energy recovery until its pennies land", () => {
    const c = start();
    c.G.settings.reduceMotion = false;
    c.G.packMasteryPoints = 5;
    c.G.energy = 4;
    c.buyPackMasteryUpgrade("bigRedButton");
    c.updateDayClock(650);
    get("#btn-crack").click();
    c.updateDayClock(c.PACK_OPEN_MS);
    c.updateFirstPerson(c.PACK_OPEN_MS);
    expect(c.G.energy).toBe(4);
    expect(c.G.energyRecoveryMs).toBe(650);
    c.updateDayClock(350);
    expect(c.G.energy).toBe(5);
  });
  test("the ledger stays in sync and the phone settings still let you rest", () => {
    const c = start();
    c.G.energy = 0;
    get("#btn-phone").click();
    get('[data-tab="debt"]').click();
    c.updateDayClock(2000);
    expect(get("#ledger-energy").textContent).toBe("2/60");
    expect(get("#energy-value").textContent).toBe("2/60");
    get("#phone-back").click();
    get('[data-tab="settings"]').click();
    const remaining = c.G.dayRemainingMs;
    c.updateDayClock(3000);
    expect(c.G.dayRemainingMs).toBe(remaining);
    expect(c.G.energy).toBe(5);
  });
});

describe("two-minute days", () => {
  test("only active elapsed time counts, including phone time, and zero starts the next day", () => {
    const c = start();
    expect(c.DAY_DURATION_MS).toBe(120000);
    expect(get("#day-clock").textContent).toBe("2:00");
    c.updateDayClock(60001);
    expect(get("#day-clock").textContent).toBe("1:00");
    get("#btn-phone").click();
    get('[data-tab="tree"]').click();
    c.updateDayClock(59998);
    expect(get("#day-clock").textContent).toBe("0:01");
    expect(c.G.day).toBe(1);
    c.gsm.setState("settings");
    c.updateDayClock(10000);
    expect(c.G.dayRemainingMs).toBe(1);
    c.gsm.setState("counter");
    c.showTutorial();
    c.updateDayClock(2000);
    expect(c.G.dayRemainingMs).toBe(1);
    c.dismissTutorialForProgression();
    c.updateDayClock(1);
    expect(c.G.day).toBe(2);
    expect(c.G.energy).toBe(c.currentEnergyMax());
    expect(c.G.dayRemainingMs).toBe(120000);
    expect(get("#day-clock").textContent).toBe("2:00");
  });
  test("saved timer and selected pack round trip, legacy saves get a full day", () => {
    const c = start();
    c.updateDayClock(41231);
    c.saveNow();
    const restored = reload();
    expect(restored.G.dayRemainingMs).toBe(78769);
    get("#menu-continue").click();
    expect(get("#pack-name").textContent).toBe("KOZDRA PACK");
    const old = bootGame({
      localStorage: {
        [saveKey]: JSON.stringify({ day: 3, week: 2, cash: 350 }),
      },
    });
    expect(old.G.dayRemainingMs).toBe(120000);
  });
  test("a single skip even at full energy pays only whole pennies on closing cash", () => {
    const c = start();
    c.G.cash = 199;
    get("#btn-end-day").click();
    expect(c.G.cash).toBe(199);
    c.G.packMasteryPoints = 10;
    c.buyPackMasteryUpgrade("dividendDeliveries");
    get("#btn-end-day").click();
    expect(c.G.cash).toBe(208);
    expect(c.G.day).toBe(3);
    c.updateDayClock(120000);
    expect(c.G.cash).toBe(218);
    expect(c.G.day).toBe(4);
  });
  test.each(["skip", "expire"])(
    "%s pays the rest of a roll once before dividends",
    (how) => {
      const c = start();
      c.G.packMasteryUpgrades.dividendDeliveries = 1;
      c.crackRoll("kozdra");
      const roll = c.G.openRoll;
      const first = c.collectPenny(roll.pennies[0]);
      roll.collected.push(first);
      roll.collectedCents += first.value;
      const balance =
        c.G.cash +
        roll.pennies.slice(1).reduce((n, p) => n + c.finalPennyValue(p), 0);
      if (how === "skip") get("#btn-end-day").click();
      else c.updateDayClock(120000);
      expect(c.G.totalOpened).toBe(5);
      expect(c.G.cash).toBe(balance + Math.floor(balance * 0.05));
      expect(c.G.openRoll).toBeNull();
      expect(c.gsm.getState()).toBe("counter");
      expect(c.G.day).toBe(2);
      expect(reload().G.cash).toBe(c.G.cash);
    },
  );
});

describe("Kozdra and counter upgrades", () => {
  test("Kozdra always costs five cents and smaller packs improve ordinary mark odds", () => {
    const c = start();
    c.G.difficulty = "redchip";
    expect(c.packCost("kozdra")).toBe(5);
    expect(c.generateRoll(151, c.G.upgrades, "kozdra")).toHaveLength(5);
    const cash = c.G.cash;
    c.buyPack("kozdra");
    expect(c.G.cash).toBe(cash - 5);
    expect(c.G.packs.kozdra).toBe(2);
    expect(c.baseMarkChance("kozdra")).toBeGreaterThan(
      c.baseMarkChance("estate"),
    );
    expect(c.baseMarkChance("estate")).toBeGreaterThan(
      c.baseMarkChance("standard"),
    );
    expect(c.baseMarkChance("standard")).toBeCloseTo(0.09);
    expect(c.baseMarkChance("standard")).toBeGreaterThan(
      c.baseMarkChance("bankbox"),
    );
  });
  test("five Guilty Pockets ranks permit specific quantities and charge the whole order", () => {
    const c = start();
    const sizes = [1, 2, 5, 10, 25, 50];
    c.G.packMasteryPoints = 100;
    c.buyPack("kozdra", 2);
    expect(c.G.packs.kozdra).toBe(1);
    for (const rank of [1, 2, 3, 4, 5]) {
      c.buyPackMasteryUpgrade("guiltyPockets");
      expect(c.packBuySizes("kozdra")).toEqual(sizes.slice(0, rank + 1));
    }
    expect(c.packBuySizes("red")).toEqual([1]);
    c.buyPackMasteryUpgrade("guiltyPockets");
    expect(c.packMasteryUpgradeLevel("guiltyPockets")).toBe(5);
    c.G.cash = 249;
    c.buyPack("kozdra", 50);
    c.buyPack("kozdra", 3);
    c.buyPack("kozdra", -1);
    expect(c.G.cash).toBe(249);
    c.G.cash = 250;
    get("#pack-quantity").value = "50";
    get("#pack-quantity").dispatchEvent(new Event("change"));
    get("#btn-buy-pack").click();
    expect(c.G.cash).toBe(0);
    expect(c.G.packs.kozdra).toBe(51);
  });
  test("the button takes 20% across types, rounds once and upgrades to open all without energy", () => {
    const c = start();
    c.G.packMasteryPoints = 30;
    c.G.energy = 0;
    c.G.packs.kozdra = 1;
    c.G.packs.standard = 4;
    c.G.packs.premium = 1;
    c.buyPackMasteryUpgrade("biggerRedButton");
    expect(c.G.packMasteryPoints).toBe(30);
    expect(c.crackStoredPacks()).toBe(0);
    c.buyPackMasteryUpgrade("bigRedButton");
    expect(c.redButtonPlan()).toMatchObject({
      count: 2,
      stored: 6,
      entries: [
        ["kozdra", 1],
        ["standard", 1],
      ],
    });
    get("#btn-crack.red-opener").click();
    expect(c.G.totalOpened).toBe(55);
    expect(c.G.weekStats.rolls).toBe(2);
    expect(c.G.energy).toBe(0);
    c.buyPackMasteryUpgrade("biggerRedButton");
    expect(c.crackStoredPacks()).toBe(4);
    expect(c.G.totalOpened).toBe(255);
    expect(c.G.weekStats.rolls).toBe(6);
    expect(c.redButtonPlan().stored).toBe(0);
    expect(c.crackStoredPacks()).toBe(0);
    expect(c.G.openRoll).toBeNull();
  });
  test("Rubber Bands and mastery gifts cannot re-enter the same button press", () => {
    const c = start();
    c.G.packs.standard = 0;
    c.G.packs.kozdra = 1;
    c.G.packMastery.kozdra = c.PACK_MASTERY_THRESHOLDS[0] - 1;
    c.G.packMasteryUpgrades = {
      bigRedButton: 1,
      biggerRedButton: 1,
      rubberBands: 13,
    };
    expect(c.crackStoredPacks()).toBe(1);
    expect(c.G.packs.kozdra).toBe(2);
    expect(c.G.totalOpened).toBe(5);
  });
});
