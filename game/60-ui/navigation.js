// Keep the persistent top bar and tab navigation synchronized with game state.
// Individual screen renderers remain responsible for their own content.
function paintDayClock() {
  const clock = topbar.querySelector("#day-clock");
  if (!clock) return;
  const seconds = Math.ceil(G.dayRemainingMs / 1000);
  clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  clock.classList.toggle("urgent", seconds <= 15);
  clock.style.setProperty(
    "--remaining",
    `${(G.dayRemainingMs / DAY_DURATION_MS) * 100}%`,
  );
}

function paintEnergy() {
  const meter = topbar.querySelector("#hud-energy");
  if (!meter) return;
  const max = currentEnergyMax();
  const energy = `${G.energy}/${max}`;
  meter.querySelector("#energy-value").textContent = energy;
  const ledger = document.getElementById("ledger-energy");
  if (ledger) ledger.textContent = energy;
  meter.querySelector(".energy-fill").style.width =
    Math.min(100, (G.energy / max) * 100) + "%";
  meter.classList.toggle(
    "charging",
    G.energy < max && !G.openRoll && !(tableResult?.delay > 0),
  );
  meter.classList.toggle("low", G.energy < minimumOwnedPackEnergy());
}

function renderTopbar() {
  const brandText = "RAYMOND'S PENNY QUEST";
  const brandWave = [...brandText]
    .map(
      (ch, i) =>
        `<span style="animation-delay:${(i * 0.045).toFixed(3)}s;">${ch === " " ? "&nbsp;" : escapeHtml(ch)}</span>`,
    )
    .join("");
  const goal = weeklyRent();
  // endWeek pays old debt before this week's quota. The meter must use the
  // same ordering or it can light up green for cash Raymond will take before
  // the current goal is even touched.
  const debtFirst = Math.max(0, Number(G.debt) || 0);
  const quotaCash = Math.max(0, (Number(G.cash) || 0) - debtFirst);
  const goalPct = goal > 0 ? Math.min(100, (quotaCash / goal) * 100) : 100;
  const goalMet = quotaCash >= goal;
  const goalTitle = debtFirst
    ? `Cash ${fmt$(G.cash)}; ${fmt$(debtFirst)} debt is paid first, leaving ${fmt$(quotaCash)} toward Raymond's ${fmt$(goal)} weekly quota`
    : `Cash ${fmt$(G.cash)} toward Raymond's ${fmt$(goal)} weekly quota`;
  topbar.innerHTML = `
      <span class="brand">${pixelIcon("raymond", 1.75)}<span class="brand-wave">${brandWave}</span></span>
      <div class="chip chip-goal${goalMet ? " goal-met" : ""}" data-tutorial-target="quota" title="${escapeHtml(goalTitle)}">
        <span class="chip-cash">${icon("cash")} ${fmt$(G.cash)}</span>
        <span class="chip-sep"></span>
        <span class="goalbar-group">
          <span class="goalbar-caption">${icon("goal")} QUOTA ${fmt$(quotaCash)} / ${fmt$(goal)}</span>
          <span class="goalbar${goalMet ? " met" : ""}" role="progressbar" aria-label="Weekly quota" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(goal, quotaCash)}" aria-valuetext="${fmt$(quotaCash)} / ${fmt$(goal)}">
            <span class="goalbar-fill" style="width:${goalPct}%"></span>
            <span class="goalbar-label">${goalMet ? "QUOTA MET" : `${fmt$(Math.max(0, goal - quotaCash))} TO GO`}</span>
          </span>
        </span>
        <span class="chip-sep"></span>
        <span class="chip-red" data-tutorial-target="red-pennies">${pixelIcon("redpenny", 1)} ${G.redPennies}</span>
      </div>
      <div class="chip chip-date">${icon("calendar")} Wk ${G.week}·D${G.day}/${DAYS_PER_WEEK}
        <span class="chip-sep"></span>
        <span id="hud-energy" title="${escapeHtml(t("hud.recovery"))}">${icon("energy")}<span id="energy-value"></span>
          <span class="energy-track" aria-hidden="true"><span class="energy-fill"></span></span>
        </span>
      </div>
      <div class="chip chip-packs" data-tutorial-target="mp" title="Every opened pack earns one spendable Pack Mastery Point">
        ${icon("pack")} ${Object.values(G.packs).reduce((a, b) => a + b, 0)}
        <span class="chip-sep"></span>
        <button class="mp-balance" type="button" aria-label="${G.packMasteryPoints} Pack Mastery Points · ${escapeHtml(t("tree.cat.mastery"))}">
          ${masteryStar()} ${Math.max(0, Math.floor(Number(G.packMasteryPoints) || 0))}
        </button>
      </div>
      <div class="day-controls">
        <span id="day-clock" role="timer" aria-label="Time left today"></span>
        <button id="btn-end-day" type="button">${escapeHtml(t("counter.skip"))} ▶▶</button>
      </div>
      ${G.debt > 0 ? `<div class="chip debt">DEBT: ${fmt$(G.debt)}</div>` : ""}`;
  paintIcons(topbar);
  paintDayClock();
  paintEnergy();
  updatePhoneBadge();
  topbar.querySelector("#btn-end-day").addEventListener("click", skipDay);
  topbar.querySelector(".mp-balance").addEventListener("click", () => {
    if (!dayClockActive() || blockingModalIsOpen()) return;
    treeCategory = "mastery";
    if (gsm.is("run")) renderTree();
    else tabrow.querySelector('[data-tab="tree"]')?.click();
  });
}

function bindHorizontalScrollCues(
  rail,
  host,
  variant = "inline",
  mediaQuery = "(max-width: 640px)",
) {
  if (!rail || !host) return;
  host.classList.add("scroll-cue-host", `scroll-cue-host-${variant}`);
  let leftCue = host.querySelector(`:scope > .scroll-cue-${variant}.left`);
  let rightCue = host.querySelector(`:scope > .scroll-cue-${variant}.right`);
  if (!leftCue || !rightCue) {
    leftCue = document.createElement("span");
    rightCue = document.createElement("span");
    leftCue.className = `scroll-cue scroll-cue-${variant} left`;
    rightCue.className = `scroll-cue scroll-cue-${variant} right`;
    leftCue.textContent = "‹";
    rightCue.textContent = "›";
    leftCue.setAttribute("aria-hidden", "true");
    rightCue.setAttribute("aria-hidden", "true");
    host.append(leftCue, rightCue);
  }
  const update = () => {
    const enabled = !window.matchMedia || window.matchMedia(mediaQuery).matches;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const scrollable = enabled && maxScroll > 2;
    leftCue.classList.toggle("show", scrollable && rail.scrollLeft > 2);
    rightCue.classList.toggle(
      "show",
      scrollable && rail.scrollLeft < maxScroll - 2,
    );
  };
  if (!rail.dataset.scrollCuesBound) {
    rail.dataset.scrollCuesBound = "true";
    rail.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    if (typeof ResizeObserver !== "undefined")
      new ResizeObserver(update).observe(rail);
  }
  requestAnimationFrame(update);
}

// The handset and its app icons must agree even when only the HUD updates.
function phoneAppAlerts() {
  return {
    shop: G.cash >= SHOP_PROMPT_CASH && !G.shopVisited,
    tree: G.packMasteryPoints >= TREE_PROMPT_MP && !G.treeVisited,
    crew:
      G.crewUnlocked &&
      (!G.crewVisited ||
        G.pennyWorkers.some(
          (worker) =>
            worker.enabled && worker.budget < workerPackCost(worker.packKey),
        )),
    items: G.dollars.length > 0 && walletDollarCount() === 0,
  };
}

function renderTabs() {
  tabrow.innerHTML = "";
  refreshPhoneLabels();
  tabrow.setAttribute("role", "tablist");
  if (gsm.is("lost") || gsm.is("menu")) return updatePhoneBadge();
  let activeTab = null;
  const rollInProgress = !!(G.openRoll && G.openRoll.phase !== "done");
  const alerts = phoneAppAlerts();
  for (const tab of TABS) {
    if (tab.id === "crew" && !G.crewUnlocked) continue;
    const b = document.createElement("button");
    const label = t(tab.key);
    const count =
      tab.id === "collection"
        ? G.collection.length
        : tab.id === "items" && G.dollars.length
          ? G.dollars.length
          : null;
    b.innerHTML = `${icon(tab.icon)}<span class="tab-label">${escapeHtml(label)}</span>${count == null ? "" : `<small class="tab-count" aria-hidden="true">${count}</small>`}`;
    b.type = "button";
    b.dataset.tab = tab.id;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", count == null ? label : `${label} (${count})`);
    b.setAttribute("aria-selected", tabIsActive(tab.state) ? "true" : "false");
    b.setAttribute("aria-controls", "screens");
    if (tabIsActive(tab.state)) {
      b.classList.add("active");
      activeTab = b;
    }
    if (alerts[tab.id]) {
      b.classList.add(
        tab.id === "shop" || tab.id === "tree"
          ? tab.id + "-attention"
          : "tab-notifier",
      );
      b.setAttribute("aria-label", `${label} (!)`);
    }
    b.addEventListener("click", () => {
      play("pop");
      if (rollInProgress && G.openRoll) {
        // Leaving the table means keeping the rest. Settle the roll without
        // interrupting navigation with the normal roll-summary modal.
        if (G.openRoll.phase === "crack") G.openRoll.phase = "reveal";
        collectAllAndContinue(false);
        renderTopbar();
      }
      if (phone && tab.id === "tree") treeCategory = "mastery";
      if (phone && tab.state === "counter" && gsm.is("counter")) setPhone("");
      else gsm.setState(tab.state);
    });
    tabrow.appendChild(b);
  }
  if (phone) return updatePhoneBadge();
  bindHorizontalScrollCues(tabrow, tabrow.parentElement, "mobile-nav");
  // The phone layout uses a horizontal tab rail. State changes can be driven
  // by overlays and demo/deep links as well as taps, so focus scrolling alone
  // is not enough to guarantee that the selected destination stays visible.
  if (activeTab && tabrow.scrollWidth > tabrow.clientWidth) {
    requestAnimationFrame(() => {
      const mobileNav =
        window.matchMedia && window.matchMedia("(max-width: 640px)").matches;
      activeTab.scrollIntoView({
        block: "nearest",
        inline: mobileNav ? "center" : "nearest",
        behavior: G.settings.reduceMotion ? "auto" : "smooth",
      });
    });
  }
}
