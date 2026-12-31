const world = World(document.getElementById("sky")), st = world.state, cat = document.getElementById("cat");
function place() {
  const b = cat.getBoundingClientRect(), wide = innerWidth > 1080;
  st.scroll = scrollY; st.cx = b.left + b.width / 2 - (wide ? 0 : 10); st.size = Math.min(b.height * (wide ? .65 : .6), b.width * .68); st.cy = b.top + scrollY + b.height * (wide ? .5 : .47);
}
place(); addEventListener("scroll", place, { passive: true }); addEventListener("resize", place); new ResizeObserver(place).observe(document.body);
addEventListener("pointermove", e => { st.look = Math.max(-.5, Math.min(.5, (e.clientX - st.cx) / innerWidth)); });
world.start();
