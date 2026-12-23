// One first-person view handles both the staged opening and the live table.
// The roll in the save is the only authority for payouts, even when a player
// switches apps, skips a day or reloads while the wrapper is coming apart.
let tableView = null;
let tableOpening = null;
let tableResult = null;
let lastReceipt = null;
let phone = null;
let phoneFromMenu = false;
let fieldControls = null;
let deskSyncIn = 0;
const fieldStates = new Set(["counter", "open"]);
const phoneApps = new Map([
  ...TABS.filter(({ state }) => state !== "counter").map(({ state, key }) => [
    state,
    key,
  ]),
  // The duel lobby is launched from the title screen only.
  ["duel", "menu.duel"],
]);

function initFirstPerson() {
  phone = document.getElementById("phone");
  if (!phone) return;
  document.body.classList.add("with-phone");
  phone.querySelector("#phone-home").prepend(tabrow);
  const trigger = document.getElementById("btn-phone");
  trigger.querySelector("kbd").textContent =
    KE.UI.controlBindings.formatBinding("p");
  trigger.addEventListener("click", togglePhone);
  phone.querySelector("#phone-close").addEventListener("click", togglePhone);
  phone.addEventListener(
    "click",
    (event) => {
      if (
        event.target.closest(
          "[data-tree-category], [data-items-tab], [data-collection-tab], [data-shop-tab], [data-settings-tab]",
        )
      ) {
        phone.querySelector("#phone-body").scrollTop = 0;
        requestAnimationFrame(centerPhoneTab);
      }
    },
    true,
  );
  phone.querySelector("#phone-home-key").addEventListener("click", phoneHome);
  phone.querySelector("#phone-back").addEventListener("click", phoneBack);
  phone
    .querySelector("#phone-contracts")
    .addEventListener("click", openCollectionContracts);
  phone
    .querySelector("#phone-bell")
    .addEventListener("click", showOpeningBellPanel);
  document.getElementById("phone-shade").addEventListener("click", togglePhone);
  const sourceCanvas = document.getElementById("table-view");
  try {
    tableView =
      window.PennyTable?.createTable(
        sourceCanvas,
        KE,
        PACK_OPEN_MS / 1000,
        GUMBALL_COST_MP,
      ) || null;
  } catch (error) {
    console.warn(
      "Unable to initialize 3D rendering. Using the illustrated table.",
      error,
    );
  }
  if (!tableView) return;
  const canvas = tableView.canvas || sourceCanvas;
  if (tableView.mode) setupFieldControls();

  // Let the browser track one finger or mouse from press through release.
  // A drag looks around. A tap interacts with the object under the pointer.
  let lookPointer = null;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !tableInputActive() || lookPointer !== null)
      return;
    lookPointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    tableView.beginPointer(event.clientX, event.clientY);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (canvas.hasPointerCapture(event.pointerId))
      tableView.movePointer(event.clientX, event.clientY);
    else if (event.pointerType === "mouse" && tableInputActive()) {
      const hit = tableView.targetAt?.(event.clientX, event.clientY);
      canvas.classList.toggle("aiming", !!hit && hit !== "crack");
    }
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!canvas.hasPointerCapture(event.pointerId)) return;
    tableView.movePointer(event.clientX, event.clientY);
    if (!tableView.endPointer() || !tableInputActive()) return;
    const hit = tableView.targetAt
      ? tableView.targetAt(event.clientX, event.clientY)
      : "crack";
    if (hit === "chair") changeSeat();
    else if (hit === "machine") useMachine();
    else if (hit === "raymond") tableView.provoke();
    else if (hit?.kind) showItemDetail(hit);
    else if (hit === "crew" && G.crewUnlocked)
      tabrow.querySelector('[data-tab="crew"]')?.click();
    else if (hit === "crack" && atChair()) pressTableButton("btn-crack");
  });
  canvas.addEventListener("lostpointercapture", () => {
    tableView.endPointer();
    lookPointer = null;
  });
  addEventListener("blur", () => tableView.reset());
  addEventListener("keyup", (event) => tableView.key(event.code, false));
}

function atChair() {
  return !tableView?.mode || tableView.mode() === "seated";
}

function changeSeat() {
  if (!tableInputActive() || !tableView?.toggleSeat) return;
  if (
    !["walking", "seated", "approaching", "machine"].includes(tableView.mode())
  )
    return;
  clearTableResult();
  tableView.toggleSeat();
  play("chair");
  syncFieldControls();
}

function useMachine() {
  if (!tableInputActive() || !tableView?.machine) return;
  if (tableView.mode() === "walking") {
    tableView.approachMachine();
    play("pop");
    syncFieldControls();
    return;
  }
  if (
    tableView.mode() !== "machine" ||
    tableView.machine.busy ||
    gumballRollPending
  )
    return;
  const result = rollGumball(undefined, true);
  if (!result) {
    play("thud");
    return;
  }
  play("stamp");
  tableView.machine.start(result);
  syncFieldControls();
}

function leaveMachine() {
  if (!tableInputActive()) return;
  tableView.leaveMachine();
  syncFieldControls();
}

function syncMachineControls(mode) {
  const { machine, go, exit, roll, status } = fieldControls;
  const atMachine = mode === "machine";
  const busy = tableView.machine?.busy || gumballRollPending;
  const result = tableView.machine?.result;
  const ready = G.packMasteryPoints >= GUMBALL_COST_MP;
  const version = [
    mode,
    G.settings.language,
    ready,
    busy,
    G.gumballRolls,
    !!result,
    G.gumballPity,
    G.dollarTree?.makeItRain,
  ].join("|");
  if (fieldControls.machineVersion === version) return;
  fieldControls.machineVersion = version;
  machine.hidden = !atMachine && mode !== "approaching";
  go.hidden = mode !== "walking" || !tableView.machine;
  fieldControls.button.hidden = !machine.hidden;
  go.querySelector("span").textContent = t("gumball.machine");
  go.title = t("gumball.machine") + " (E)";
  go.setAttribute("aria-label", t("gumball.machine"));
  exit.title = t("gumball.leave");
  exit.setAttribute("aria-label", exit.title);
  roll.parentElement.hidden = !atMachine;
  if (!atMachine) return;
  roll.disabled = busy || !ready;
  roll.setAttribute("aria-busy", String(busy));
  roll.querySelector("span").textContent =
    t("gumball.roll") + " · " + GUMBALL_COST_MP + " MP";
  const odds = gumballOdds(G.gumballPity);
  const terms = [
    ["item", "charmItem"],
    ["bundle", "title.bundle"],
    ["dollar", "dollar"],
    ["nothing", "nothing"],
  ];
  const chances = terms
    .map(
      ([outcome, key]) =>
        Math.round(odds[outcome] * 100) + "% " + t("gumball." + key),
    )
    .join(" · ");
  roll.title = chances;
  status.textContent = "";
  if (result) {
    const title = document.createElement("strong");
    title.textContent = result.label;
    status.append(title);
    if (result.outcome !== "nothing") {
      const effect = document.createElement("span");
      effect.textContent = gumballResultEffect(result);
      status.append(effect);
    }
  } else if (!busy) {
    status.textContent = ready ? chances : t("gumball.need");
  }
  status.hidden = busy && !result;
}

function setupFieldControls() {
  const root = document.getElementById("field-controls");
  const button = root.querySelector("#chair-control");
  const pad = root.querySelector("#walk-pad");
  const thumb = pad.firstElementChild;
  fieldControls = {
    root,
    button,
    label: button.querySelector("span"),
    tip: root.querySelector("#walk-tip"),
    pad,
    thumb,
  };
  Object.assign(fieldControls, {
    go: root.querySelector("#machine-go"),
    machine: root.querySelector("#machine-controls"),
    exit: root.querySelector("#machine-exit"),
    roll: root.querySelector("#machine-roll"),
    status: root.querySelector("#machine-status"),
  });
  fieldControls.go.addEventListener("click", useMachine);
  fieldControls.roll.addEventListener("click", useMachine);
  fieldControls.exit.addEventListener("click", leaveMachine);
  button.addEventListener("click", changeSeat);
  root.classList.toggle("touch", navigator.maxTouchPoints > 0);
  let pointer = null;
  function steer(event) {
    if (
      pointer !== event.pointerId ||
      !tableInputActive() ||
      tableView.mode() !== "walking"
    )
      return;
    const rect = pad.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    const r = Math.max(1, rect.width * 0.325);
    const div = Math.max(r, Math.hypot(dx, dy));
    thumb.style.transform = `translate(${(dx * r) / div}px,${(dy * r) / div}px)`;
    tableView.setStick(dx / div, dy / div);
  }
  pad.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointer !== null) return;
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    steer(event);
  });
  pad.addEventListener("pointermove", steer);
  function release() {
    thumb.style.transform = "";
    pointer = null;
    tableView.setStick(0, 0);
  }
  pad.addEventListener("lostpointercapture", release);
  addEventListener("blur", release);
}

function syncFieldControls(marker = null) {
  if (!fieldControls) return;
  const mode = tableView.mode();
  const { root, button, tip } = fieldControls;
  const walking = mode === "walking";
  const visible =
    tableInputActive() &&
    (walking ||
      mode === "seated" ||
      mode === "machine" ||
      mode === "approaching");
  if (document.body.dataset.posture !== mode) {
    document.body.dataset.posture = mode;
    if (mode !== "seated") clearTableResult();
  }
  if (root.hidden === visible) root.hidden = !visible;
  if (!visible) return;
  syncMachineControls(mode);
  if (
    fieldControls.posture !== mode ||
    fieldControls.language !== G.settings.language
  ) {
    fieldControls.posture = mode;
    fieldControls.language = G.settings.language;
    const label = walking ? t("hud.sit") : t("hud.stand");
    fieldControls.label.textContent = label;
    button.title = label + " (F)";
    tip.textContent = t(
      root.classList.contains("touch") ? "hud.walkTouch" : "hud.walk",
    );
  }
  // Dock the shortcut when projecting it onto the seat would crowd the
  // phone, movement stick, or top bar on a narrow display.
  const onChair = !!(
    walking &&
    marker?.visible &&
    Math.min(marker.x, 1 - marker.x) * innerWidth >= 62 &&
    marker.y * innerHeight >
      (innerWidth <= 700 && innerHeight > 480 ? 126 : 81) &&
    ((1 - marker.y) * innerHeight > 157 ||
      Math.min(marker.x, 1 - marker.x) * innerWidth >= 186)
  );
  if (onChair) {
    button.style.left = (marker.x * 100).toFixed(2) + "%";
    button.style.top = (marker.y * 100).toFixed(2) + "%";
  } else if (button.classList.contains("at-chair")) {
    button.style.removeProperty("left");
    button.style.removeProperty("top");
  }
  button.classList.toggle("at-chair", onChair);
}

// Desktop and touch use the same compact sub-navigation inside the handset.
// Scroll its own rail without moving the game or jumping up on an upgrade buy.
function centerPhoneTab() {
  const active = phone.querySelector(
    ".screen.on :is(#tree-category-tabs,#collection-tabs,#items-tabs,#shop-body,#settings-body) button.active",
  );
  if (!active) return;
  const rail = active.parentElement;
  if (rail.scrollWidth <= rail.clientWidth) return;
  const rect = active.getBoundingClientRect();
  rail.scrollLeft +=
    rect.left -
    rail.getBoundingClientRect().left +
    (rect.width - rail.clientWidth) / 2;
}

function phoneVisible() {
  return !!document.body.dataset.phone;
}
// Mirror each app that needs attention once. A stack of collected pennies
// is inventory, not hundreds of alerts. The latest receipt is one unread item.
function updatePhoneBadge() {
  if (!phone) return;
  const trigger = document.getElementById("btn-phone");
  const badge = trigger.querySelector("#phone-badge");
  const appAlerts = Object.values(phoneAppAlerts()).filter(Boolean).length;
  const buyerAlert = phone
    .querySelector("#phone-contracts")
    .hasAttribute("data-ready");
  const count = appAlerts + Number(buyerAlert) + (lastReceipt?.unread ? 1 : 0);
  badge.hidden = !count;
  badge.textContent = count ? String(count) : "";
  const label =
    t("hud.phone") + (count ? " · " + t("hud.alerts", { count }) : "");
  trigger.setAttribute("aria-label", label);
  trigger.title = label + " (P)";
}
function setPhone(mode) {
  deskSyncIn = 0;
  const trigger = document.getElementById("btn-phone");
  trigger.setAttribute("aria-expanded", String(!!mode));
  phone.hidden = !mode;
  document.getElementById("phone-shade").hidden = !mode;
  if (mode) {
    if (mode === "home" && lastReceipt) {
      lastReceipt.unread = false;
      updatePhoneBadge();
    }
    document.body.dataset.phone = mode;
    tableView?.reset();
    phone.querySelector("#phone-title").textContent =
      mode === "home"
        ? "KOZ OS"
        : mode === "inspect"
          ? t("hud.inspect")
          : t(phoneApps.get(gsm.getState()));
    phone.querySelector("#phone-body").scrollTop = 0;
    phone.querySelector("#phone-back").focus({ preventScroll: true });
  } else {
    delete document.body.dataset.phone;
  }
}
function syncFirstPerson(from, to) {
  if (!phone) return;
  const app = phoneApps.has(to);
  const field = fieldStates.has(to);
  if (app && !phoneApps.has(from))
    phoneFromMenu = from === "menu" || to === "duel";
  const world =
    !!tableView &&
    (field || app || to === "menu" || to === "intro" || to === "lost");
  document.body.classList.toggle("world", world);
  document.body.classList.toggle("immersive", world);
  document.body.classList.toggle("field", field || (app && !phoneFromMenu));
  if (from === "open" && to !== "open") tableOpening = null;
  if (!field && !app) resetTable();

  // Reparent the actual screen so every app uses the normal controller,
  // save state, deep links and live event handlers. No duplicate app UIs.
  if (app) {
    if (!phone.contains(screensRoot))
      phone.querySelector("#phone-body").append(screensRoot);
    setPhone("app");
    requestAnimationFrame(centerPhoneTab);
  } else {
    if (phone.contains(screensRoot)) topbar.after(screensRoot);
    setPhone("");
  }
  refreshPhoneLabels();
  syncFieldControls();
}

function refreshPhoneLabels() {
  if (!phone) return;
  const trigger = document.getElementById("btn-phone");
  trigger.querySelector("span").textContent = t("hud.phone");
  phone.querySelector("#phone-bell span").textContent = t("counter.dailyLead");
  phone.querySelector("#phone-contracts span").textContent =
    t("counter.buyerBoard");
  phone.querySelector("#phone-tip").textContent = tableView
    ? t("hud.look")
    : "";
  if (lastReceipt && lastReceipt.language !== G.settings.language)
    renderReceipt();
  if (document.body.dataset.phone === "app")
    phone.querySelector("#phone-title").textContent = t(
      phoneApps.get(gsm.getState()),
    );
}
function phoneHome() {
  if (phoneFromMenu && phoneApps.has(gsm.getState())) {
    gsm.setState("menu");
    return;
  }
  if (G.openRoll) {
    if (G.openRoll.phase === "crack") G.openRoll.phase = "reveal";
    collectAllAndContinue(false);
    renderTopbar();
  }
  if (!gsm.is("counter")) gsm.setState("counter");
  else renderTabs();
  phoneFromMenu = false;
  // Make the pack's rules available on touch screens before the first sale.
  const info = phone.querySelector("#phone-pack");
  info.hidden = !!lastReceipt || !tableView;
  if (!info.hidden) {
    info.querySelector("strong").textContent = packName(selPack);
    info.querySelector("span").textContent =
      document.getElementById("pack-desc").textContent;
  }
  setPhone("home");
}
function phoneBack() {
  if (document.body.dataset.phone !== "home") phoneHome();
  else togglePhone();
}
function mountCoinInspector() {
  if (document.body.dataset.phone === "inspect") return;
  phoneFromMenu = false;
  phone.querySelector("#phone-body").append(screensRoot);
  setPhone("inspect");
}
function togglePhone() {
  if (
    !phone ||
    blockingModalIsOpen() ||
    overlayRoot.querySelector(".menu-scene-transition")
  )
    return;
  play("pop");
  if (phoneVisible()) {
    if (document.body.dataset.phone === "inspect") {
      collectAllAndContinue(false);
      renderTopbar();
      gsm.setState("counter");
    } else if (phoneApps.has(gsm.getState()))
      gsm.setState(phoneFromMenu ? "menu" : "counter");
    else setPhone("");
    if (gsm.is("counter"))
      document.getElementById("btn-phone").focus({ preventScroll: true });
  } else if (fieldStates.has(gsm.getState())) phoneHome();
}

function tableInputActive() {
  return (
    gsm.is("counter") &&
    !phoneVisible() &&
    !blockingModalIsOpen() &&
    !overlayRoot.querySelector(".menu-scene-transition")
  );
}
function pressTableButton(id) {
  const button = document.getElementById(id);
  if (button && !button.disabled) button.click();
}
function handleFieldKey(event) {
  if (
    !phone ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.defaultPrevented ||
    event.target.isContentEditable ||
    event.target.matches?.(
      "textarea, input:not([type=checkbox],[type=range],[type=radio])",
    ) ||
    blockingModalIsOpen()
  )
    return false;
  if (
    event.code === "KeyP" &&
    (phoneVisible() || fieldStates.has(gsm.getState()))
  )
    togglePhone();
  else if (event.code === "Escape" && phoneVisible()) phoneBack();
  else if (!tableInputActive()) return false;
  else if (event.code === "KeyF" && tableView?.mode) changeSeat();
  else if (
    event.code === "Escape" &&
    ["approaching", "machine"].includes(tableView?.mode?.())
  )
    leaveMachine();
  else if (event.code === "KeyE" && tableView?.machine && !atChair())
    useMachine();
  else if (!atChair()) {
    if (!tableView?.key(event.code, true)) return false;
  } else if (event.code === "KeyQ") pressTableButton("pack-prev");
  else if (event.code === "KeyE") pressTableButton("pack-next");
  else if (event.code === "KeyB") pressTableButton("btn-buy-pack");
  else if (event.target.tagName === "SELECT") return false;
  else if (event.code === "Space") {
    if (event.target.matches?.(".view-marks")) return false;
    pressTableButton("btn-crack");
  } else if (!tableView?.key(event.code, true)) return false;
  event.preventDefault();
  return true;
}

// Pass a snapshot of just the physical features to the renderer. The mark
// names are stable across locales and include the legacy single-error field.
function pennyModel(p) {
  const grade = GRADES.findIndex((g) => g.name === p.grade?.name);
  const label = String(p.year);
  const variety = label.split(" ").slice(1).join(" ");
  // A named issue can specify a different mint from a pack's default.
  const mint = label.match(/^\d{4}-([DS])\b/)?.[1] || p.mint || "";
  return {
    id: p.id,
    year: String(p.baseYear || parseInt(p.year, 10) || ""),
    variety,
    mint: variety === "No D" ? "" : mint,
    grade: grade < 0 ? 2 : grade,
    copper: !!p.isCopper,
    red: !!p.isRed,
    marks: markNames(p),
  };
}

function scatterTableCoins(pennies, reduced) {
  const coins = pennies.slice(0, 160).map(pennyModel);
  const focusIndex = coins.findIndex((coin) => coin.marks.length > 0);
  tableView.crack(coins, reduced, focusIndex);
  if (!reduced) play("spill");
}

function startTableCrack(roll) {
  if (tableOpening?.roll === roll) return;
  clearTableResult();
  const reduced = rollSummaryReducedMotion();
  tableOpening = { roll, remaining: reduced ? 110 : PACK_OPEN_MS };
  scatterTableCoins(roll.pennies, reduced);
  play("crack");
}

function clearTableResult() {
  if (!tableResult) return;
  tableResult = null;
  document.getElementById("roll-result").hidden = true;
}
function resetTable() {
  tableView?.clear();
  tableOpening = null;
  lastReceipt = null;
  clearTableResult();
  if (phone) phone.querySelector("#phone-receipt").hidden = true;
  if (phone)
    phone.querySelector("#phone-contracts").removeAttribute("data-ready");
}
function pennyLensIcon() {
  return `<svg viewBox="0 0 20 20" width="18" height="18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="6"/><path d="m12.5 12.5 5 5M5.5 8h5"/><path class="lens-plus" d="M8 5.5v5"/>
  </svg>`;
}
function renderReceipt() {
  const { total, count, errors, mp, finds } = lastReceipt;
  lastReceipt.language = G.settings.language;
  const result = document.getElementById("roll-result");
  result.innerHTML = `<b${total < 0 ? ' class="loss"' : ""}>${total > 0 ? "+" : ""}${fmt$(total)}</b>
    <span>${escapeHtml(t("summary.pennyCount", { count }))} · <i class="marked-rim" aria-hidden="true"></i> ${escapeHtml(t("summary.marked"))} ${errors}</span>
    ${mp ? `<strong>${masteryStar()} +${mp}</strong>` : ""}`;
  // Keep the last receipt on the home screen after the HUD fades. This also
  // gives a player who pocketed a roll mid-animation the same price readout.
  const receipt = phone.querySelector("#phone-receipt");
  receipt.innerHTML = result.innerHTML;
  receipt.hidden = false;
  if (finds.length) {
    for (const host of [result, receipt]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "view-marks";
      const names = markDisplayNames(finds[0]);
      const label = names.join(" · ");
      button.title = label;
      button.innerHTML =
        pennyLensIcon() +
        escapeHtml(names[0]) +
        (names.length > 1 ? " +" + (names.length - 1) : "") +
        " ›";
      button.setAttribute("aria-label", t("penny.inspect") + " · " + label);
      button.addEventListener("click", () => showPennyDetail(finds[0], finds));
      host.append(button);
    }
  }
}
function showTableResult({ total, count, errors, mp, pennies }, batch = false) {
  const finds = pennies.filter((p) => pennyMarkCount(p) > 0);
  lastReceipt = { total, count, errors, mp, finds, unread: true };
  renderReceipt();
  updatePhoneBadge();
  const reduced = rollSummaryReducedMotion();
  tableResult = {
    remaining: batch && !reduced ? 2750 : 2200,
    delay: batch && !reduced ? PACK_OPEN_MS : 0,
  };
  document.getElementById("roll-result").hidden = !!tableResult.delay;
}

// Read the same pool and worker costs as the Crew app. Rendering never
// spends energy, opens a pack, generates a roll or writes to a worker.
function tableInventory() {
  const nextByEnergy = new Map();
  const pack = (key) =>
    key && PACKS[key]
      ? {
          color: PACK_SPRITES[key]?.paper || PACKS[key].colors[0],
          size: PACKS[key].size,
        }
      : null;
  const workers = G.crewUnlocked
    ? G.pennyWorkers.map((w) => {
        if (w.enabled && !nextByEnergy.has(w.energy))
          nextByEnergy.set(w.energy, pack(nextCrewPackKey(w)));
        return {
          id: w.id,
          enabled: w.enabled,
          tired: w.energy <= 0,
          job: w.specialization,
          packs: w.packsOpened,
          next: w.enabled ? nextByEnergy.get(w.energy) : null,
          last: pack(w.lastPack),
        };
      })
    : [];
  const types = Object.keys(CHARM_DEFS).filter((key) => charmStacks(key) > 0);
  const dollars = deskDollars();
  const count = Math.min(
    dollars.length,
    Math.max(1, G.wallet.filter(Boolean).length),
  );
  const note = (d) => ({ kind: "dollar", type: d.type, id: d.id });
  return {
    workers,
    types,
    bills: dollars.slice(0, count).map(note),
    extra: dollars[count] ? note(dollars[count]) : null,
  };
}

function updateFirstPerson(elapsed) {
  if (
    !tableView ||
    !document.body.classList.contains("immersive") ||
    document.hidden
  )
    return;
  const roll = G.openRoll;
  const key = roll?.pack || selPack;
  const pk = PACKS[key] || PACKS.standard;
  const powered = !roll && redButtonUnlocked();
  const atIntro = gsm.is("intro");
  if (tableView.syncDesk && document.body.classList.contains("field")) {
    deskSyncIn -= elapsed;
    if (deskSyncIn <= 0) {
      tableView.syncDesk(tableInventory());
      deskSyncIn = 125;
    }
  }
  const marker = tableView.frame(elapsed / 1000, {
    pack: {
      key,
      size: pk.size,
      color: PACK_SPRITES[key]?.paper || pk.colors[0],
      label: key === "kozdra" ? "KOZDRA" : pk.name,
    },
    powered:
      powered && !atIntro && !gsm.is("menu")
        ? packMasteryUpgradeHas("biggerRedButton")
          ? 100
          : 20
        : 0,
    canCrack: !!roll || powered || G.packs[key] > 0,
    atMenu:
      gsm.is("menu") || gsm.is("lost") || (phoneVisible() && phoneFromMenu),
    atIntro,
    speaking: atIntro && tw.isOpen() && !tw.getSnapshot().isFullyTyped,
    reduceMotion: rollSummaryReducedMotion(),
    phoneOpen: phoneVisible(),
    blocked: blockingModalIsOpen(),
    urgent:
      fieldStates.has(gsm.getState()) &&
      (G.dayRemainingMs < 5500 || G.day === 7) &&
      G.cash - G.debt < weeklyRent(),
    sound: play,
  });
  syncFieldControls(marker);
  if (tableResult) {
    tableResult.remaining -= elapsed;
    tableResult.delay -= elapsed;
    if (tableResult.remaining <= 0) clearTableResult();
    else if (
      tableResult.delay <= 0 &&
      document.getElementById("roll-result").hidden
    ) {
      document.getElementById("roll-result").hidden = false;
      paintEnergy();
    }
  }
  if (!tableOpening || tableOpening.roll !== roll || !gsm.is("open")) return;
  tableOpening.remaining -= elapsed;
  if (tableOpening.remaining > 0) return;
  roll.phase = "reveal";
  if (G.settings.inspectRolls) {
    tableOpening = null;
    comboCount = 0;
    renderOpen();
    revealPenny(roll.index);
    scheduleSave();
    return;
  }
  collectAllAndContinue(false);
  renderTopbar();
  gsm.setState("counter");
}
