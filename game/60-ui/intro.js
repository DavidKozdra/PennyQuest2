// ---- INTRO overlay (engine typewriter dialogue) ----
const tw = new TypewriterDialogueManager({
  defaultSpeaker: "RAYMOND THE BEAR",
  typeSpeed: 0.024,
  autoAdvanceEnabled: () => false,
  onWordRevealed: () => play("tick"),
});

let drawRaymondScene = null;
screensCtl.registerScreen("intro", {
  validStates: ["intro"],
  create() {
    const s = makeScreen(overlayRoot);
    s.el.innerHTML = `
        <section class="intro-scene" aria-label="Raymond's offer">
          <canvas id="intro-raymond" role="img" aria-label="A giant bear leans over the counter, glaring down at you."></canvas>
          <div class="intro-dialogue">
            <div class="intro-speaker">RAYMOND THE BEAR</div>
            <div id="intro-text" class="typewriter" aria-live="polite"></div>
            <div id="intro-buttons">
              <div id="intro-actions">
                <button id="intro-advance" type="button"></button>
                <button id="intro-yes" type="button" style="display:none;">YES, I'M IN</button>
                <button id="intro-no" type="button" style="display:none;" disabled title="Raymond doesn't accept no">NO</button>
              </div>
              <button id="intro-skip" type="button" aria-label="Skip Raymond's opening cutscene" style="margin-left:auto">SKIP CUTSCENE</button>
            </div>
          </div>
        </section>`;
    // Wired once, and never re-created: renderIntro() runs on every revealed
    // character, and a button rebuilt between mousedown and mouseup never emits
    // a click, so a button rebuilt mid-typing only worked once the line had
    // finished typing. SKIP, and now SHOW LINE/NEXT/YES, all stay in the static
    // markup and are only shown/hidden, never replaced, by renderIntro().
    s.el.querySelector("#intro-skip").addEventListener("click", skipIntro);
    s.el.querySelector("#intro-advance").addEventListener("click", () => {
      tw.advance();
      play("pop");
    });
    s.el.querySelector("#intro-yes").addEventListener("click", () => {
      tw.choose(0);
      play("pop");
    });
    return s;
  },
  show() {
    const scene = screensCtl.screens.intro.container.el;
    if (!tableView) {
      drawRaymondScene = createRaymondScene(
        scene.querySelector("#intro-raymond"),
      );
      drawRaymondScene(0, false);
    }
    renderIntro();
  },
  hide() {
    drawRaymondScene = null;
  },
});

const INTRO_LINES = [
  {
    id: "l1",
    text: "You lost all your pennies in a lawsuit. Now you’ve got to get rich again.",
    nextId: "l2",
  },
  {
    id: "l2",
    text: "Bring me copper in the form of pennies, and I’ll pay you exactly what they’re worth.",
    nextId: "l3",
  },
  {
    id: "l3",
    text: "I swear.",
    nextId: "l4",
  },
  {
    id: "l4",
    text: "Twenty seconds a day to crack packs. I collect at the end of the week. You in?",
    choices: [{ id: "yes", label: "YES, I'M IN" }],
  },
];

function showDifficultySelection(onDone) {
  if (overlayRoot.querySelector(".difficulty-selection")) return false;
  const wrap = document.createElement("div");
  wrap.className = "modal-wrap difficulty-selection";
  wrap.innerHTML = `
      <section class="paper-bg pixel-border difficulty-card" role="dialog" aria-modal="true" aria-labelledby="difficulty-title">
        <div class="difficulty-kicker">RAYMOND'S CONTRACT</div>
        <h2 id="difficulty-title">HOW BAD A DEAL?</h2>
        <p>Choose once for this run. You cannot change it after signing.</p>
        <div class="difficulty-options">
          ${Object.entries(DIFFICULTY_DEFS)
            .map(
              ([key, def]) => `
            <button type="button" class="difficulty-option difficulty-${key}" data-difficulty="${key}">
              <span class="difficulty-name">${escapeHtml(def.name)}</span>
              <span class="difficulty-tagline">${escapeHtml(def.tagline)}</span>
              <span class="difficulty-rules">Quota ×${def.goalMult.toFixed(2)} · ${def.energyMax}${icon("energy")} · Packs ×${def.packCostMult.toFixed(2)}</span>
              <span class="difficulty-rules">Lose after ${def.debtWeeksToLose} debt week${def.debtWeeksToLose === 1 ? "" : "s"} · Rewards ×${def.rewardMult.toFixed(2)}</span>
            </button>`,
            )
            .join("")}
        </div>
        <div class="difficulty-foot">MEH is the original balance. RED CHIP begins with Raymond's hostile clauses already active.</div>
      </section>`;
  paintIcons(wrap);
  wrap.querySelectorAll("[data-difficulty]").forEach((button) =>
    button.addEventListener("click", () => {
      G.difficulty = normalizeDifficulty(button.dataset.difficulty);
      G.packs.kozdra = 1;
      selPack = "kozdra";
      G.weeklyGoal = calculateCurrentWeeklyGoal();
      refillEnergy();
      G.contractSigned = true;
      play(G.difficulty === "redchip" ? "thud" : "win");
      if (G.difficulty === "redchip") {
        flash();
        shake();
      }
      wrap.remove();
      saveNow();
      renderTopbar();
      if (typeof onDone === "function") onDone(G.difficulty);
    }),
  );
  overlayRoot.appendChild(wrap);
  return true;
}

function startIntro() {
  playCutsceneMusic("assets/audio/Raymonds_Theme.mp3");
  tw.start(INTRO_LINES, {
    onComplete() {
      stopCutsceneMusic();
      play("win");
      flash();
      shake();
      showDifficultySelection(() => gsm.setState("counter"));
    },
  });
}

function skipIntro() {
  if (!tw.isOpen()) return;
  stopCutsceneMusic();
  play("pop");
  tw.close();
}

function renderIntro() {
  const scr = screensCtl.screens.intro;
  if (!scr || !scr.container) return;
  const el = scr.container.el;
  const snap = tw.getSnapshot();
  const textEl = el.querySelector("#intro-text");
  const isQuestion = tw.current && tw.current.choices.length > 0;
  if (!snap.active) return;
  textEl.innerHTML = `“${escapeHtml(snap.visibleText)}${snap.isFullyTyped ? "”" : '<span class="cursor"></span>'}`;

  // The advance/yes/no buttons are static markup wired once in create(); this
  // only toggles which ones are visible so a click mid-typing never lands on a
  // node that renderIntro() just tore down (see the note in create()).
  const advanceBtn = el.querySelector("#intro-advance");
  const yesBtn = el.querySelector("#intro-yes");
  const noBtn = el.querySelector("#intro-no");
  if (!snap.isFullyTyped) {
    advanceBtn.textContent = "SHOW LINE ▶";
    advanceBtn.style.display = "";
    yesBtn.style.display = "none";
    noBtn.style.display = "none";
  } else if (isQuestion) {
    advanceBtn.style.display = "none";
    yesBtn.style.display = "";
    noBtn.style.display = "";
  } else {
    advanceBtn.textContent = "NEXT ▶";
    advanceBtn.style.display = "";
    yesBtn.style.display = "none";
    noBtn.style.display = "none";
  }
}
tw.onChange(() => {
  if (gsm.is("intro")) renderIntro();
});

const CREW_UNLOCK_CUTSCENE = [
  "Two weeks in and you haven't quit. That's two weeks longer than most, kid.",
  "You understand the spread now: bank pennies at face value, copper sold into a market that forgot how to calm down.",
  "The table is too small. Bank rolls stay our bread and butter, but a real copper operation needs pipes, old fittings, whatever the walls are hiding.",
  "Bring me copper pipes. Pipes hire assistants. Assistants mean more rolls opened before the market cools off.",
  "Each assistant gets a name, a bank-roll assignment, a budget, and an energy bar. You fund them, they buy packs, they open them at day end.",
  "If they run out of budget, they stop. If they run out of energy, they stop. Buy them drinks or let them sleep it off.",
  `I am giving you ${CREW_UNLOCK_PIPE_GRANT} pipes to start. Open CREW on your phone and build me a copper operation.`,
];

function showCrewUnlockCutscene(onDone) {
  // Progression cutscenes own the overlay layer. If a counter transition
  // opened the tutorial at the same time, dismiss it before mounting this
  // cutscene so neither dialog can swallow the other's buttons.
  if (typeof tw !== "undefined" && tw.isOpen()) tw.close();
  dismissTutorialForProgression();
  if (overlayRoot.querySelector(".crew-unlock-cutscene")) return;
  playCutsceneMusic("assets/audio/Raymonds_Theme.mp3");
  const wrap = document.createElement("div");
  wrap.className = "modal-wrap crew-unlock-cutscene";
  let step = 0;
  const render = () => {
    const last = step === CREW_UNLOCK_CUTSCENE.length - 1;
    wrap.innerHTML = `
        <div class="paper-bg pixel-border" style="max-width:38rem;width:100%;padding:1.25rem;">
          <div style="display:flex;gap:1rem;align-items:flex-start;flex-wrap:wrap;">
            ${pixelIcon("raymond", 5)}
            <div style="flex:1;min-width:14rem;color:#2a1a0f;">
              <div style="font-family:'Press Start 2P';font-size:0.75rem;margin-bottom:0.75rem;">RAYMOND THE BEAR</div>
              <div style="font-family:'VT323';font-size:1.45rem;line-height:1.25;min-height:7rem;">"${CREW_UNLOCK_CUTSCENE[step]}"</div>
              <div style="display:flex;justify-content:space-between;gap:0.75rem;align-items:center;flex-wrap:wrap;margin-top:0.875rem;">
                <div style="font-family:'Press Start 2P';font-size:0.5rem;opacity:.65;">${step + 1} / ${CREW_UNLOCK_CUTSCENE.length}</div>
                <div style="display:flex;gap:0.5rem;align-items:center;">
                  ${last ? "" : `<button id="crew-cutscene-skip" style="background:#ccc;color:#1a0f08;">SKIP</button>`}
                  <button id="crew-cutscene-next" style="background:${last ? "var(--accent)" : "var(--mint)"};color:${last ? "white" : "#1a0f08"};">${last ? "OPEN CREW ▶" : "NEXT ▶"}</button>
                </div>
              </div>
            </div>
          </div>
        </div>`;
    paintIcons(wrap);
    const finish = () => {
      stopCutsceneMusic();
      wrap.remove();
      if (onDone) onDone();
    };
    wrap.querySelector("#crew-cutscene-next").addEventListener("click", () => {
      play("pop");
      if (!last) {
        step += 1;
        render();
        return;
      }
      finish();
    });
    const skipBtn = wrap.querySelector("#crew-cutscene-skip");
    if (skipBtn)
      skipBtn.addEventListener("click", () => {
        play("pop");
        finish();
      });
  };
  render();
  overlayRoot.appendChild(wrap);
}

// -------------------------------------------------------------------------
// Raymond's weekly cut (engine countdown timer) + market hype drift
