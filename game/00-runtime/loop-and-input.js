// -------------------------------------------------------------------------
// Animation loop and global keyboard shortcuts
// -------------------------------------------------------------------------
let lastT = performance.now();
const spriteTickBuf = [];
function loop(t) {
  // Physics is capped after a long frame. The day still gets real elapsed time.
  const elapsed = Math.max(0, t - lastT);
  const dt = Math.min(100, elapsed);
  lastT = t;
  updateDayClock(elapsed);
  updateFirstPerson(elapsed);
  fx.update(dt);
  drawFx();
  // Tick sprite players via a reused snapshot buffer — players self-remove
  // during tick(), so we can't iterate the live Set, but we also don't want
  // to allocate a fresh array every frame when it's usually empty.
  if (spritePlayers.size) {
    spriteTickBuf.length = 0;
    for (const p of spritePlayers) spriteTickBuf.push(p);
    for (let i = 0; i < spriteTickBuf.length; i++) spriteTickBuf[i].tick(dt);
  }
  tw.update(dt / 1000);
  if (drawCounterScene) drawCounterScene(dt, false);
  if (drawRaymondScene && tw.isOpen())
    drawRaymondScene(dt, !tw.getSnapshot().isFullyTyped);
  processAutoCharm(Date.now());
  requestAnimationFrame(loop);
}

// -------------------------------------------------------------------------
// Keyboard: Space/Enter = keep or advance dialogue, A = collect all
// -------------------------------------------------------------------------
addEventListener("keydown", (e) => {
  if (e.repeat || handleFieldKey(e) || tableOpening) return;
  if (e.code === "Space" || e.code === "Enter") {
    if (gsm.is("intro") && tw.isOpen() && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      if (!tw.getSnapshot().isFullyTyped) tw.advance();
      else if (tw.current && tw.current.choices.length) tw.choose(0);
      else tw.advance();
    } else if (
      gsm.is("open") &&
      G.openRoll?.phase === "reveal" &&
      !blockingModalIsOpen()
    ) {
      if (e.code === "Enter" && e.target.tagName === "BUTTON") return;
      e.preventDefault();
      keepCurrent();
    }
  } else if (e.code === "KeyA" && gsm.is("open") && !blockingModalIsOpen()) {
    collectAllAndContinue();
  }
});
