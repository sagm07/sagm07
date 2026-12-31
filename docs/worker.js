// Runs the universe off the main thread, so taps and scrolling never wait for it.
importScripts("world.js?v=6");
let world;
onmessage = ({ data }) => {
  if (data.canvas) {
    world = World(data.canvas, data.env); Object.assign(world.state, data.state);
    world.onframe = () => postMessage("live"); world.start();
  } else if (data.env) world.resize(data.env, data.state);
  if (data.state) Object.assign(world.state, data.state);
};
