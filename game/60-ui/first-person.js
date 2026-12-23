// One first-person view handles both the staged opening and the live table.
// The roll in the save is the only authority for payouts, even when a player
// switches apps, skips a day or reloads while the wrapper is coming apart.
let tableView = null;
let tableOpening = null;
let tableResult = null;
let phone = null;
let phoneFromMenu = false;
const fieldStates = new Set(["counter", "open"]);
const phoneApps = new Set(
  TABS.map((tab) => tab.state).filter((state) => state !== "counter"),
);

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
  phone.querySelector("#phone-home-key").addEventListener("click", phoneHome);
  phone.querySelector("#phone-back").addEventListener("click", phoneBack);
  phone
    .querySelector("#phone-contracts")
    .addEventListener("click", openCollectionContracts);
  phone
    .querySelector("#phone-bell")
    .addEventListener("click", showOpeningBellPanel);
  document.getElementById("phone-shade").addEventListener("click", togglePhone);
  const canvas = document.getElementById("table-view");
  try {
    tableView = window.PennyTable?.createTable(canvas, KE) || null;
  } catch (error) {
    console.warn(
      "Unable to initialize WebGL. Using the illustrated table.",
      error,
    );
  }
  if (!tableView) return;

  // Let the browser track one finger or mouse from press through release.
  // A drag looks around, a stationary primary press cracks the held pack.
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || !tableInputActive()) return;
    canvas.setPointerCapture(event.pointerId);
    tableView.beginPointer(event.clientX, event.clientY);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (canvas.hasPointerCapture(event.pointerId))
      tableView.movePointer(event.clientX, event.clientY);
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!canvas.hasPointerCapture(event.pointerId)) return;
    tableView.movePointer(event.clientX, event.clientY);
    if (tableView.endPointer() && tableInputActive())
      pressTableButton("btn-crack");
  });
  canvas.addEventListener("lostpointercapture", () => tableView.endPointer());
  addEventListener("blur", () => tableView.reset());
  addEventListener("keyup", (event) => tableView.key(event.code, false));
}

function phoneVisible() {
  return !!document.body.dataset.phone;
}
function setPhone(mode) {
  const trigger = document.getElementById("btn-phone");
  trigger.setAttribute("aria-expanded", String(!!mode));
  phone.hidden = !mode;
  document.getElementById("phone-shade").hidden = !mode;
  if (mode) {
    document.body.dataset.phone = mode;
    tableView?.reset();
    phone.querySelector("#phone-title").textContent =
      mode === "home"
        ? "KOZ OS"
        : t(
            TABS.find((tab) => tab.state === gsm.getState())?.key ||
              "tab.settings",
          );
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
  const world =
    !!tableView && (field || app || to === "menu" || to === "intro");
  const immersive =
    world && !(to === "open" && (G.settings.inspectRolls || !G.openRoll));
  document.body.classList.toggle("world", world);
  document.body.classList.toggle("immersive", immersive);
  document.body.classList.toggle("field", field || app);
  if (from === "open" && to !== "open") tableOpening = null;
  if (!field && !app) {
    tableView?.clear();
    clearTableResult();
  }

  // Reparent the actual screen so every app uses the normal controller,
  // save state, deep links and live event handlers. No duplicate app UIs.
  if (app) {
    if (!phoneApps.has(from)) phoneFromMenu = from === "menu";
    if (!phone.contains(screensRoot))
      phone.querySelector("#phone-body").append(screensRoot);
    setPhone("app");
  } else {
    if (phone.contains(screensRoot)) topbar.after(screensRoot);
    setPhone("");
  }
  refreshPhoneLabels();
}

function refreshPhoneLabels() {
  if (!phone) return;
  const trigger = document.getElementById("btn-phone");
  trigger.title = t("hud.phone") + " (P)";
  trigger.querySelector("span").textContent = t("hud.phone");
  phone.querySelector("#phone-bell span").textContent = t("counter.dailyLead");
  phone.querySelector("#phone-contracts span").textContent =
    t("counter.buyerBoard");
  phone.querySelector("#phone-tip").textContent = tableView
    ? t("hud.look")
    : "";
  if (document.body.dataset.phone === "app")
    phone.querySelector("#phone-title").textContent = t(
      TABS.find((tab) => tab.state === gsm.getState()).key,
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
  phoneFromMenu = false;
  setPhone("home");
}
function phoneBack() {
  if (document.body.dataset.phone === "app") phoneHome();
  else togglePhone();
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
    if (phoneApps.has(gsm.getState()))
      gsm.setState(phoneFromMenu ? "menu" : "counter");
    else setPhone("");
    if (gsm.is("counter"))
      document.getElementById("btn-phone").focus({ preventScroll: true });
  } else if (fieldStates.has(gsm.getState())) phoneHome();
}

function tableInputActive() {
  return (
    tableView &&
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
    /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) ||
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
  else if (event.code === "KeyQ") pressTableButton("pack-prev");
  else if (event.code === "KeyE") pressTableButton("pack-next");
  else if (event.code === "KeyB") pressTableButton("btn-buy-pack");
  else if (event.code === "Space") pressTableButton("btn-crack");
  else if (!tableView.key(event.code, true)) return false;
  event.preventDefault();
  return true;
}

function startTableCrack(roll) {
  if (tableOpening?.roll === roll) return;
  clearTableResult();
  const reduced = rollSummaryReducedMotion();
  const reds = roll.pennies.flatMap((p, i) => (p.isRed ? [i] : []));
  tableOpening = { roll, remaining: reduced ? 220 : 1110 };
  tableView.crack(roll.pennies.length, reds, reduced);
  play("crack");
}

function clearTableResult() {
  if (!tableResult) return;
  tableResult = null;
  document.getElementById("roll-result").hidden = true;
}
function showTableResult({ total, count, errors, mp }, batch = false) {
  const result = document.getElementById("roll-result");
  const reduced = rollSummaryReducedMotion();
  result.innerHTML = `<b>+${fmt$(total)}</b>
    <span>${escapeHtml(t("summary.pennyCount", { count }))} · ${escapeHtml(t("summary.marked"))} ${errors}</span>
    ${mp ? `<strong>${masteryStar()} +${mp}</strong>` : ""}`;
  tableResult = {
    remaining: batch && !reduced ? 3500 : 2550,
    delay: batch && !reduced ? 910 : 0,
  };
  result.hidden = !!tableResult.delay;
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
  tableView.frame(elapsed / 1000, {
    pack: {
      key,
      size: pk.size,
      color: PACK_SPRITES[key]?.paper || pk.colors[0],
      label: key === "kozdra" ? "KOZDRA" : pk.name,
    },
    powered: powered && !atIntro && !gsm.is("menu"),
    canCrack: !!roll || powered || G.packs[key] > 0,
    atMenu: gsm.is("menu") || (phoneVisible() && phoneFromMenu),
    atIntro,
    speaking: atIntro && tw.isOpen() && !tw.getSnapshot().isFullyTyped,
    reduceMotion: rollSummaryReducedMotion(),
    phoneOpen: phoneVisible() || blockingModalIsOpen(),
  });
  if (tableResult) {
    tableResult.remaining -= elapsed;
    tableResult.delay -= elapsed;
    if (tableResult.remaining <= 0) clearTableResult();
    else if (tableResult.delay <= 0)
      document.getElementById("roll-result").hidden = false;
  }
  if (!tableOpening || tableOpening.roll !== roll || !gsm.is("open")) return;
  tableOpening.remaining -= elapsed;
  if (tableOpening.remaining > 0) return;
  roll.phase = "reveal";
  collectAllAndContinue(false);
  play("win");
  showTableResult({
    ...computeBreakdown(roll.collected),
    mp: roll.masteryEarned,
  });
  renderTopbar();
  gsm.setState("counter");
}
