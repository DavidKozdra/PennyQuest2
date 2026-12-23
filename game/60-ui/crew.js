// ---- CREW screen ----
screensCtl.registerScreen("crew", {
  validStates: ["crew"],
  create() {
    const s = makeScreen(screensRoot);
    s.el.innerHTML = `<div class="table-bg" style="padding:1rem;min-height:70vh;"><div id="crew-body" style="max-width:61.25rem;margin:0 auto;"></div></div>`;
    return s;
  },
  show() {
    renderCrew();
  },
});

let crewTab = "workers";

function renderCrew() {
  const scr = screensCtl.screens.crew;
  if (!scr || !scr.container) return;
  const body = scr.container.el.querySelector("#crew-body");
  const poolCount = Object.values(G.packs).reduce(
    (sum, count) => sum + Math.max(0, Number(count) || 0),
    0,
  );
  const readyCount = G.pennyWorkers.filter(
    (worker) => worker.enabled && nextCrewPackKey(worker),
  ).length;
  const rows = G.pennyWorkers
    .map((worker) => {
      const nextKey = worker.enabled ? nextCrewPackKey(worker) : "";
      const energyPct = Math.min(
        100,
        (worker.energy / workerMaxEnergy()) * 100,
      );
      const nextBellRecovery = Math.max(
        0,
        Math.min(workerMaxEnergy(), worker.energy + WORKER_DAILY_RECOVERY) -
          worker.energy,
      );
      const xpPct = Math.min(100, ((worker.xp || 0) / 50) * 100);
      const specOptions = [
        `<option value="">${escapeHtml(t("crew.pickAt50"))}</option>`,
      ]
        .concat(
          Object.entries(WORKER_SPECS).map(
            ([key]) =>
              `<option value="${key}" ${worker.specialization === key ? "selected" : ""}>${escapeHtml(t(`spec.${key}.name`))} · ${escapeHtml(t(`spec.${key}.desc`))}</option>`,
          ),
        )
        .join("");
      const status = !worker.enabled
        ? t("crew.paused")
        : nextKey
          ? t("crew.ready")
          : poolCount <= 0
            ? t("crew.noPacks")
            : t("crew.needsEnergy");
      const statusBg = !worker.enabled
        ? "#5a2a0f"
        : nextKey
          ? "var(--mint)"
          : "#ffb000";
      const spriteFrame = (worker.id + G.day) % 3;
      const monkeySprite = ["monkey", "monkey-penny", "monkey-roll"][
        spriteFrame
      ];
      const nextPackLine = nextKey
        ? `<div class="crew-next-pack">${packMiniIcon(nextKey)}<span>${escapeHtml(t("crew.nextPack", { pack: packName(nextKey) }))} · ${workerPackEnergy(nextKey)}${icon("energy")}</span></div>`
        : "";
      return `
        <div class="crew-worker-card pixel-border">
          <div class="crew-worker-main">
            <div class="crew-worker-sprite sprite-${spriteFrame}">
              ${pixelIcon(monkeySprite, 4)}
              <div class="crew-worker-shadow"></div>
            </div>
            <div class="crew-worker-info">
              <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                <div style="font-family:'Press Start 2P';font-size:0.6875rem;">${escapeHtml(worker.name)}</div>
                <span style="font-family:'Press Start 2P';font-size:0.5rem;background:${statusBg};color:#1a0f08;padding:0.25rem 0.375rem;border:0.125rem solid #000;">${escapeHtml(status)}</span>
              </div>
              <div style="font-family:'VT323';font-size:1rem;opacity:.82;margin-top:0.25rem;">${escapeHtml(worker.specialization ? t(`spec.${worker.specialization}.name`) : t("crew.noSpecialty"))} · ${escapeHtml(t("crew.metaLine", { packs: worker.packsOpened, pennies: worker.opened, earned: fmt$(worker.earned) }))}</div>
              ${nextPackLine}
            </div>
            <div style="display:flex;gap:0.375rem;flex-wrap:wrap;">
              <button type="button" class="crew-action-btn ${worker.enabled ? "good" : "dark"}" data-worker-toggle="${worker.id}" aria-pressed="${worker.enabled ? "true" : "false"}">${escapeHtml(worker.enabled ? t("crew.on") : t("crew.off"))}</button>
              <button type="button" class="crew-action-btn" data-worker-rename="${worker.id}">${escapeHtml(t("crew.name"))}</button>
            </div>
          </div>
          <div class="crew-worker-grid">
            <div class="crew-panel-block">
              <div style="display:flex;justify-content:space-between;gap:0.5rem;">
                <span style="font-family:'Press Start 2P';font-size:0.5rem;">${escapeHtml(t("crew.energy"))}</span>
                <span style="font-family:'Press Start 2P';font-size:0.5rem;">${worker.energy}/${workerMaxEnergy()}${icon("energy")}</span>
              </div>
              <div style="height:0.75rem;background:#1a0f08;border:0.125rem solid #000;margin-top:0.375rem;"><div style="height:100%;width:${energyPct}%;background:${worker.enabled && !nextKey && poolCount > 0 ? "#ff4444" : "var(--mint)"};"></div></div>
              <div style="font-family:'VT323';font-size:1rem;margin-top:0.25rem;">${escapeHtml(t("crew.nextBellRecovery", { energy: nextBellRecovery }))}${icon("energy")}</div>
            </div>
            <div class="crew-panel-block">
              <div style="display:flex;justify-content:space-between;gap:0.5rem;">
                <span style="font-family:'Press Start 2P';font-size:0.5rem;">XP</span>
                <span style="font-family:'Press Start 2P';font-size:0.5rem;">${worker.xp || 0}</span>
              </div>
              <div style="height:0.75rem;background:#1a0f08;border:0.125rem solid #000;margin-top:0.375rem;"><div style="height:100%;width:${xpPct}%;background:${worker.xp >= 50 ? "var(--mint)" : "var(--accent)"};"></div></div>
              <div style="font-family:'VT323';font-size:1rem;margin-top:0.25rem;">${escapeHtml(worker.specialization ? t("crew.specialized") : worker.xp >= 50 ? t("crew.readyToSpec") : t("crew.xpToSpec", { xp: 50 - (worker.xp || 0) }))}</div>
            </div>
            <div class="crew-panel-block">
              <label class="pixel-field-label crew-specialization-field" for="worker-spec-${worker.id}">
                <span>${escapeHtml(t("crew.specialization"))}</span>
                <span class="pixel-select-wrap">
                  <select class="pixel-select" id="worker-spec-${worker.id}" data-worker-spec="${worker.id}" ${worker.xp >= 50 || worker.specialization ? "" : "disabled"}>${specOptions}</select>
                  <span class="pixel-select-arrow" aria-hidden="true">▼</span>
                </span>
              </label>
            </div>
          </div>
        </div>`;
    })
    .join("");
  const crewNav = [
    ["workers", t("crew.workers")],
    [
      "factories",
      factoryUnlocked() ? t("crew.factories") : t("crew.factoriesLocked"),
    ],
    ["mines", mineUnlocked() ? t("crew.mines") : t("crew.minesLocked")],
  ]
    .map(
      ([key, label]) =>
        `<button class="crew-side-btn ${crewTab === key ? "active" : ""}" data-crew-tab="${key}">${escapeHtml(label)}</button>`,
    )
    .join("");
  const factoriesPanel = `
      <div class="paper-bg pixel-border crew-scale-panel">
        <div class="crew-scale-title">${escapeHtml(t("crew.copperFactories"))}</div>
        <div class="crew-scale-copy">${escapeHtml(factoryUnlocked() ? t("crew.factoryBlurb") : t("crew.factoryLocked", { amount: fmt$(FACTORY_UNLOCK_EARNED) }))}</div>
        <div class="crew-scale-stats">
          <div class="crew-panel-block"><b>${escapeHtml(t("crew.owned"))}</b><span>${G.factories}</span></div>
          <div class="crew-panel-block"><b>${escapeHtml(t("crew.upgrade"))}</b><span>${escapeHtml(t("crew.lvl"))} ${G.factoryLevel}</span></div>
          <div class="crew-panel-block"><b>${escapeHtml(t("crew.daily"))}</b><span>${fmt$(factoryDailyIncome())}</span></div>
        </div>
        <div class="crew-scale-actions">
          <button class="crew-action-btn big" data-buy-factory ${!factoryUnlocked() || G.cash < factoryCost() ? "disabled" : ""}>${escapeHtml(t("crew.buyFactory"))} ${fmt$(factoryCost())}</button>
          <button class="crew-action-btn big" data-upgrade-factory ${G.factories <= 0 || G.cash < factoryUpgradeCost() ? "disabled" : ""}>${escapeHtml(t("crew.upgrade"))} ${fmt$(factoryUpgradeCost())}</button>
        </div>
      </div>`;
  const minesPanel = `
      <div class="paper-bg pixel-border crew-scale-panel">
        <div class="crew-scale-title">${escapeHtml(t("crew.copperMines"))}</div>
        <div class="crew-scale-copy">${escapeHtml(mineUnlocked() ? t("crew.mineBlurb") : t("crew.mineLocked"))}</div>
        <div class="crew-scale-stats">
          <div class="crew-panel-block"><b>${escapeHtml(t("crew.open"))}</b><span>${G.mines}</span></div>
          <div class="crew-panel-block"><b>${escapeHtml(t("crew.upgrade"))}</b><span>${escapeHtml(t("crew.lvl"))} ${G.mineLevel}</span></div>
          <div class="crew-panel-block"><b>${escapeHtml(t("crew.daily"))}</b><span>${icon("pipe")} ${mineDailyPipes()}</span></div>
        </div>
        <div class="crew-scale-actions">
          <button class="crew-action-btn big" data-buy-mine ${!mineUnlocked() || G.pipes < mineCost() ? "disabled" : ""}>${escapeHtml(t("crew.openMine"))} ${icon("pipe")} ${mineCost()}</button>
          <button class="crew-action-btn big" data-upgrade-mine ${G.mines <= 0 || G.pipes < mineUpgradeCost() ? "disabled" : ""}>${escapeHtml(t("crew.upgrade"))} ${icon("pipe")} ${mineUpgradeCost()}</button>
        </div>
      </div>`;
  const activePanel =
    crewTab === "factories"
      ? factoriesPanel
      : crewTab === "mines"
        ? minesPanel
        : `
      <div style="display:grid;gap:0.75rem;">
        ${rows || `<div class="pixel-border" style="background:#1a0f08;color:#f4e4bc;padding:1rem;text-align:center;font-family:'VT323';font-size:1.25rem;">${escapeHtml(t("crew.noCrew"))}</div>`}
      </div>`;

  body.innerHTML = `
      <div class="paper-bg pixel-border" style="padding:0.875rem;color:#1a0f08;margin-bottom:0.75rem;">
        <div style="display:flex;justify-content:space-between;gap:0.75rem;align-items:center;flex-wrap:wrap;">
          <div>
            <div style="font-family:'Press Start 2P';font-size:0.75rem;">${escapeHtml(t("crew.pennyCrew"))}</div>
            <div style="font-family:'VT323';font-size:1.125rem;margin-top:0.25rem;">${escapeHtml(t("crew.crewBlurb"))}</div>
          </div>
          <div class="crew-header-actions" style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
            <div class="chip">${icon("pipe")} ${G.pipes}</div>
            <div class="chip">${icon("pack")} ${escapeHtml(t("crew.pool"))} ${poolCount}</div>
            <div class="chip">${escapeHtml(t("crew.ready"))} ${readyCount}/${G.pennyWorkers.length}</div>
            <button class="crew-action-btn" id="crew-explain">${escapeHtml(t("crew.raymondExplains"))}</button>
            <button class="crew-action-btn big" id="crew-hire" ${G.pipes < WORKER_HIRE_PIPE_COST ? "disabled" : ""}>${escapeHtml(t("crew.hire"))} · ${icon("pipe")} ${WORKER_HIRE_PIPE_COST}</button>
          </div>
        </div>
      </div>
      <div class="crew-layout">
        <aside class="crew-side-nav">${crewNav}</aside>
        <section class="crew-panel">${activePanel}</section>
      </div>`;
  body.querySelectorAll("[data-crew-tab]").forEach((b) =>
    b.addEventListener("click", () => {
      crewTab = b.dataset.crewTab;
      play("pop");
      renderCrew();
    }),
  );
  const hire = body.querySelector("#crew-hire");
  if (hire) hire.addEventListener("click", hirePennyWorker);
  const explain = body.querySelector("#crew-explain");
  if (explain)
    explain.addEventListener("click", () =>
      showCrewUnlockCutscene(() => refreshAll()),
    );
  body
    .querySelectorAll("[data-worker-toggle]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        togglePennyWorker(Number(b.dataset.workerToggle)),
      ),
    );
  body
    .querySelectorAll("[data-worker-rename]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        renamePennyWorker(Number(b.dataset.workerRename)),
      ),
    );
  body
    .querySelectorAll("[data-worker-spec]")
    .forEach((sel) =>
      sel.addEventListener("change", () =>
        setWorkerSpec(Number(sel.dataset.workerSpec), sel.value),
      ),
    );
  const bf = body.querySelector("[data-buy-factory]");
  if (bf) bf.addEventListener("click", buyFactory);
  const uf = body.querySelector("[data-upgrade-factory]");
  if (uf) uf.addEventListener("click", upgradeFactory);
  const bm = body.querySelector("[data-buy-mine]");
  if (bm) bm.addEventListener("click", buyMine);
  const um = body.querySelector("[data-upgrade-mine]");
  if (um) um.addEventListener("click", upgradeMine);
  paintIcons(body);
  paintPackIcons(body);
}

function findPennyWorker(id) {
  return G.pennyWorkers.find((worker) => worker.id === id) || null;
}

function hirePennyWorker() {
  if (!G.crewUnlocked || G.pipes < WORKER_HIRE_PIPE_COST) return;
  const id = G.nextWorkerId++;
  G.pipes -= WORKER_HIRE_PIPE_COST;
  G.pennyWorkers.push({
    id,
    name: `Penny Monkey ${id}`,
    enabled: true,
    lastPack: "",
    energy: workerMaxEnergy(),
    earned: 0,
    opened: 0,
    packsOpened: 0,
    xp: 0,
    specialization: "",
  });
  play("buy");
  moneyBurst();
  toast("Crew hired. At day end they crack packs from your pool until tired.");
  grantBeerBoyDrink();
  scheduleSave();
  refreshAll();
}

function renamePennyWorker(id) {
  const worker = findPennyWorker(id);
  if (!worker) return;
  const existing = overlayRoot.querySelector(".crew-rename-modal");
  if (existing) existing.remove();
  const wrap = document.createElement("div");
  wrap.className = "modal-wrap crew-rename-modal";
  wrap.innerHTML = `
    <div class="paper-bg pixel-border menu-modal-card" role="dialog" aria-modal="true" aria-labelledby="crew-rename-title">
      <div class="menu-modal-head">
        <div>
          <div class="menu-modal-kicker">${escapeHtml(t("crew.name"))}</div>
          <h2 id="crew-rename-title">${escapeHtml(t("crew.renameTitle"))}</h2>
        </div>
        <button type="button" data-crew-rename-cancel aria-label="${escapeHtml(t("crew.cancel"))}">×</button>
      </div>
      <form class="crew-rename-form">
        <label class="pixel-field-label" for="crew-rename-input">
          <span>${escapeHtml(t("crew.renameHint"))}</span>
          <input class="pixel-input" id="crew-rename-input" maxlength="24" value="${escapeHtml(worker.name)}" autocomplete="off" required>
        </label>
        <div class="crew-rename-actions">
          <button type="button" data-crew-rename-cancel>${escapeHtml(t("crew.cancel"))}</button>
          <button type="submit" class="crew-action-btn good">${escapeHtml(t("crew.saveName"))}</button>
        </div>
      </form>
    </div>`;
  const close = () => wrap.remove();
  wrap.addEventListener("click", (event) => {
    if (event.target === wrap) close();
  });
  wrap.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  wrap
    .querySelectorAll("[data-crew-rename-cancel]")
    .forEach((button) => button.addEventListener("click", close));
  wrap.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = wrap.querySelector("#crew-rename-input");
    const clean = input.value.trim().slice(0, 24);
    if (!clean) {
      input.setCustomValidity(t("crew.renameRequired"));
      input.reportValidity();
      return;
    }
    worker.name = clean;
    close();
    play("pop");
    scheduleSave();
    renderCrew();
  });
  overlayRoot.appendChild(wrap);
  const input = wrap.querySelector("#crew-rename-input");
  input.focus();
  input.select();
}

function togglePennyWorker(id) {
  const worker = findPennyWorker(id);
  if (!worker) return;
  worker.enabled = !worker.enabled;
  play("pop");
  scheduleSave();
  refreshAll();
}

function setWorkerSpec(id, specKey) {
  const worker = findPennyWorker(id);
  if (!worker) return;
  if (specKey && !WORKER_SPECS[specKey]) return;
  if (!worker.specialization && (worker.xp || 0) < 50) return;
  worker.specialization = specKey;
  play("pop");
  toast(
    worker.specialization
      ? `${worker.name} is now a ${WORKER_SPECS[worker.specialization].name}.`
      : `${worker.name} forgot their specialty.`,
  );
  scheduleSave();
  renderCrew();
}
