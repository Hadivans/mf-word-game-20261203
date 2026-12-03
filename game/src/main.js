// Boot and the one loop: the clock ticks once a second while the play screen is up, input
// repaints after every action, and the best streak is kept for the title screen.
// ?seed=N fixes the dealt trays. ?shot=howto|play|fusion|end (with &seed=N) stages that
// scene instead of running the loop, paints it, and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createGame, tick } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(document.body);

function redraw() {
  renderer.draw(game);
}

if (shot) {
  stageShot(shot, game);
  redraw();
  window.__shotReady = true;
} else {
  createInput(document.body, game, redraw);
  redraw();
  window.setInterval(() => {
    tick(game, 1);
    redraw();
  }, 1000);
}
