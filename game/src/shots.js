// The screenshot scenes behind ?shot=howto|play|fusion|end. Each one plays the real rules
// forward from a fresh game with a fixed seed, so the frame is what a short game really looks
// like and the same seed always gives the same frame. The autopilot always fuses a real pair,
// so the play and fusion scenes show the game mid-flow with honest feedback on screen.
import { endGame, pickTile, startGame, tick } from './state.js';

/** Find two free tiles that belong to the same pair — the pair they fuse into. */
function findFreePair(game) {
  const free = game.tray.filter((t) => !t.used && t.pair);
  for (let i = 0; i < free.length; i += 1) {
    for (let j = i + 1; j < free.length; j += 1) {
      if (free[i].pair === free[j].pair) return [free[i], free[j]];
    }
  }
  return null;
}

/** Fuse one real pair through the real rules (score, streak, tray refill all happen). */
function fuseOnePair(game) {
  const pair = findFreePair(game);
  if (!pair) return false;
  pickTile(game, pair[0].id);
  pickTile(game, pair[1].id);
  return true;
}

/**
 * Set `game` to the named scene (howto, play, fusion or end; any other name is howto).
 * The caller paints whatever screen the game is on.
 */
export function stageShot(name, game) {
  if (name === 'play' || name === 'fusion' || name === 'end') {
    startGame(game);
    if (name === 'play') {
      fuseOnePair(game);
      tick(game, 38);
      return;
    }
    if (name === 'fusion') {
      fuseOnePair(game);
      fuseOnePair(game);
      fuseOnePair(game);
      tick(game, 61);
      return;
    }
    // end: play honestly until the level clears or the clock runs out, then show the end screen.
    for (let step = 0; step < 40 && !game.ended; step += 1) {
      if (!fuseOnePair(game)) break;
      tick(game, 9);
    }
    if (!game.ended) endGame(game, false);
    return;
  }
  game.screen = 'title';
}
