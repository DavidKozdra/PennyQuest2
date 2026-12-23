// ---- LOSS screen ----
screensCtl.registerScreen("lost", {
  validStates: ["lost"],
  create() {
    const s = makeScreen(screensRoot);
    s.el.innerHTML = `<section class="lost-screen"><div id="lost-body"></div></section>`;
    return s;
  },
  show() {
    renderLost();
  },
});

function renderLost() {
  const scr = screensCtl.screens.lost;
  if (!scr || !scr.container) return;
  const difficulty = difficultyDef();
  scr.container.el.querySelector("#lost-body").innerHTML = `
    <strong>WEEK ${G.week} · ${escapeHtml(difficulty.name)}</strong>
    <h1>GAME OVER</h1>
    <p>${escapeHtml(difficulty.lossMessage)}</p>
    <p>${escapeHtml(difficulty.lossLesson)}</p>
    <p>Final debt <b>${fmt$(G.debt)}</b></p>
    <button id="lost-start-over" type="button">START OVER</button>`;
  scr.container.el
    .querySelector("#lost-start-over")
    .addEventListener("click", () => {
      transitionWithCurtains(startOverAfterLoss);
    });
}
