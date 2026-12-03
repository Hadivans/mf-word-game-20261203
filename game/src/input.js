// Input for Word Alchemy: mouse clicks on tiles and buttons, plus keyboard shortcuts
// (number keys pick a tile, Enter fuses the two picked tiles, H spends a hint). The handler
// only calls into the state; the main loop repaints after every action.
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, backToTitle, pickTile, startGame, useHint } from './state.js';

/** Wire clicks and keys on `root`; `redraw` repaints after each action. */
export function createInput(root, game, redraw) {
  root.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.id === 'start-button' || target.id === 'again-button') {
      startGame(game);
      redraw();
      return;
    }
    if (target.id === 'hint-button') {
      useHint(game);
      redraw();
      return;
    }
    const tileId = target.dataset ? target.dataset.tileId : undefined;
    if (tileId !== undefined) {
      pickTile(game, Number(tileId));
      redraw();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (game.screen === SCREEN_TITLE && (event.key === 'Enter' || event.key === ' ')) {
      startGame(game);
      redraw();
      return;
    }
    if (game.screen === SCREEN_END && event.key === 'Enter') {
      backToTitle(game);
      redraw();
      return;
    }
    if (game.screen !== SCREEN_PLAY || game.ended) return;
    if (event.key >= '1' && event.key <= '9') {
      const tile = game.tray[Number(event.key) - 1];
      if (tile) {
        pickTile(game, tile.id);
        redraw();
      }
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      useHint(game);
      redraw();
    }
  });
}
