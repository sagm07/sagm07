// Tells the universe where things are on the page. The layout itself is all CSS,
// and a still picture shows until the first live frame is ready.
{
  const canvas = document.getElementById("sky"), still = document.getElementById("still"), links = [...document.querySelectorAll(".planet i")];
  const env = () => ({ w: canvas.clientWidth, h: canvas.clientHeight, dpr: devicePixelRatio, calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
  const STILL = { size: .42, y: .43 };            // where Sage is inside the still picture
  let layout, size = env(), look = 0, queued;

  function measure() {
    const s = still.getBoundingClientRect(), top = scrollY;
    layout = { cx: s.left + s.width / 2, cy: s.top + top + s.height * STILL.y, size: s.width * STILL.size, planets: links.map((el, k) => {
      const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + top + b.height / 2, r: b.width / 2, c: +el.dataset.c, ring: k % 2 === 0 };
    }) };
  }
  const state = () => ({ ...layout, scroll: scrollY, look });
  const live = () => document.documentElement.classList.add("live");
  let send;
  const update = () => { queued = queued || requestAnimationFrame(() => { queued = 0; send({ state: state() }); }); };
  const relayout = () => { const e = env(); measure(); if (e.w !== size.w || e.h !== size.h) { size = e; send({ env: e, state: state() }); } else update(); };

  function begin() {
    measure();
    if (canvas.transferControlToOffscreen && self.Worker && self.OffscreenCanvas) {
      const worker = new Worker("worker.js?v=6"), off = canvas.transferControlToOffscreen();
      worker.onmessage = live; worker.postMessage({ canvas: off, env: size, state: state() }, [off]); send = m => worker.postMessage(m);
    } else {
      const s = document.createElement("script"); s.src = "world.js?v=6"; send = () => {};
      s.onload = () => { const w = World(canvas, size); Object.assign(w.state, state()); w.onframe = live; w.start(); send = m => { if (m.env) w.resize(m.env, m.state); Object.assign(w.state, m.state); }; };
      document.head.append(s);
    }
    addEventListener("scroll", update, { passive: true }); addEventListener("resize", relayout);
    addEventListener("pointermove", e => { look = Math.max(-.5, Math.min(.5, (e.clientX - layout.cx) / innerWidth)); update(); }, { passive: true });
  }
  // Let the still picture reach the screen first.
  requestAnimationFrame(() => setTimeout(begin, 0));
}
