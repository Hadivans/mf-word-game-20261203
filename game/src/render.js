// The look of Word Alchemy: every screen is plain DOM, painted from the game state, so the
// letters stay big and readable in a screenshot. Colours: deep indigo night, gold alchemy,
// cream word tiles. The renderer never changes state — it only shows it.
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, levelOf } from './state.js';

export function createRenderer(root) {
  const app = document.createElement('div');
  app.className = 'app';
  root.appendChild(app);
  let lastScreen = '';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function formatTime(seconds) {
    const s = Math.ceil(seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function drawHeader(game) {
    const header = el('header', 'header');
    const brand = el('div', 'brand', 'WORD ALCHEMY');
    header.appendChild(brand);
    if (game.screen === SCREEN_PLAY) {
      const level = el('div', 'stat', levelOf(game).name);
      const score = el('div', 'stat score', `SCORE ${game.score}`);
      const streak = el('div', 'stat streak', game.streak > 1 ? `🔥 STREAK ×${game.streak}` : 'STREAK ×1');
      const timer = el('div', 'stat timer' + (game.secondsLeft <= 20 ? ' low' : ''), `⏱ ${formatTime(game.secondsLeft)}`);
      header.append(level, score, streak, timer);
    }
    return header;
  }

  function drawTitle(game) {
    const wrap = el('div', 'title-screen');
    const hero = el('div', 'hero');
    hero.appendChild(el('h1', 'game-title', 'WORD ALCHEMY'));
    hero.appendChild(el('p', 'tagline', 'Fuse two words. Forge a brand-new one.'));
    const twist = el('div', 'twist');
    twist.appendChild(el('p', 'twist-line', 'Most word games ask you to FIND words.'));
    twist.appendChild(el('p', 'twist-line big', 'Here you FORGE them:'));
    const example = el('div', 'example');
    example.appendChild(el('span', 'mini-tile', 'SUN'));
    example.appendChild(el('span', 'plus', '+'));
    example.appendChild(el('span', 'mini-tile', 'FLOWER'));
    example.appendChild(el('span', 'arrow', '➜'));
    example.appendChild(el('span', 'mini-tile gold', 'SUNFLOWER'));
    twist.appendChild(example);
    hero.appendChild(twist);
    wrap.appendChild(hero);

    const howto = el('div', 'howto');
    howto.appendChild(el('h2', '', 'HOW TO PLAY'));
    const steps = [
      ['1 · PICK TWO', 'Click two word tiles to drop them into the crucible.'],
      ['2 · FUSE', 'If they join into a real compound word, you forge it and score.'],
      ['3 · CHAIN IT', 'Fuse 5 words to clear a level. Streaks multiply your points.'],
      ['⚠ WRONG FUSE', 'A pair that is not a word costs you 5 seconds. Decoys fuse with nothing.'],
    ];
    for (const [title, text] of steps) {
      const row = el('div', 'step');
      row.appendChild(el('strong', '', title));
      row.appendChild(el('span', '', ' — ' + text));
      howto.appendChild(row);
    }
    const controls = el('p', 'controls', 'CONTROLS — Mouse: click tiles to fuse · Keys 1–9: pick a tile · H: hint (−25 pts, 3 per level)');
    howto.appendChild(controls);
    wrap.appendChild(howto);

    const start = el('button', 'big-button', '▶  START FORGING');
    start.id = 'start-button';
    wrap.appendChild(start);
    const best = el('p', 'best-line', game.bestStreak > 0 ? `Best streak so far: ×${game.bestStreak}` : 'Three levels. One crucible. How many words can you forge?');
    wrap.appendChild(best);
    return wrap;
  }

  function drawPlay(game) {
    const wrap = el('div', 'play-screen');
    const level = levelOf(game);
    const progress = el('div', 'progress', `Fusions this level: ${game.fusionsThisLevel} / ${level.fusionsToAdvance}  ·  Level ${game.levelIndex + 1} of 3`);
    wrap.appendChild(progress);

    const crucible = el('div', 'crucible');
    const slotA = el('div', 'slot' + (game.picked.length > 0 ? ' filled' : ''), game.picked.length > 0 ? game.tray.find((t) => t.id === game.picked[0]).word : '—');
    const plus = el('div', 'crucible-plus', '+');
    const slotB = el('div', 'slot' + (game.picked.length > 1 ? ' filled' : ''), game.picked.length > 1 ? game.tray.find((t) => t.id === game.picked[1]).word : '—');
    const equals = el('div', 'crucible-plus', '=');
    const result = el('div', 'slot result' + (game.lastFusion ? ' fused' : ''), game.lastFusion ? game.lastFusion.pair[2] : '?');
    crucible.append(slotA, plus, slotB, equals, result);
    wrap.appendChild(crucible);

    const message = el('div', 'message ' + (game.messageKind || ''), game.message || 'Pick two tiles to fuse.');
    wrap.appendChild(message);

    const tray = el('div', 'tray');
    for (const tile of game.tray) {
      const button = el('button', 'tile' + (tile.used ? ' used' : '') + (game.picked.includes(tile.id) ? ' picked' : '') + (game.hintTiles.includes(tile.id) ? ' hint' : ''), tile.word);
      button.dataset.tileId = String(tile.id);
      button.disabled = tile.used;
      tray.appendChild(button);
    }
    wrap.appendChild(tray);

    const footer = el('div', 'play-footer');
    const hint = el('button', 'hint-button', `💡 HINT (${game.hintsLeft} left)`);
    hint.id = 'hint-button';
    hint.disabled = game.hintsLeft <= 0;
    footer.appendChild(hint);
    footer.appendChild(el('span', 'discovered-count', `Words forged: ${game.discovered.length}`));
    wrap.appendChild(footer);

    if (game.discovered.length > 0) {
      const found = el('div', 'discovered');
      found.appendChild(el('strong', '', 'FORGED: '));
      found.appendChild(el('span', '', game.discovered.slice(-6).map((d) => d.pair[2]).join(' · ')));
      wrap.appendChild(found);
    }
    return wrap;
  }

  function drawEnd(game) {
    const wrap = el('div', 'end-screen');
    wrap.appendChild(el('h1', 'end-title', game.won ? '🏆 MASTER ALCHEMIST!' : "⏱ TIME'S UP"));
    wrap.appendChild(el('p', 'end-message', game.message));
    const stats = el('div', 'end-stats');
    stats.appendChild(el('div', 'end-stat', `FINAL SCORE\n${game.score}`));
    stats.appendChild(el('div', 'end-stat', `WORDS FORGED\n${game.discovered.length}`));
    stats.appendChild(el('div', 'end-stat', `BEST STREAK\n×${game.bestStreak}`));
    wrap.appendChild(stats);
    if (game.discovered.length > 0) {
      const list = el('div', 'end-words');
      list.appendChild(el('strong', '', 'Your forged words: '));
      list.appendChild(el('span', '', game.discovered.map((d) => d.pair[2]).join(', ')));
      wrap.appendChild(list);
    }
    const again = el('button', 'big-button', '↻  PLAY AGAIN');
    again.id = 'again-button';
    wrap.appendChild(again);
    wrap.appendChild(el('p', 'best-line', 'Tip: streaks multiply points — fuse fast, fuse right.'));
    return wrap;
  }

  /** Repaint the whole screen from the current state. */
  function draw(game) {
    app.replaceChildren();
    app.appendChild(drawHeader(game));
    if (game.screen === SCREEN_TITLE) app.appendChild(drawTitle(game));
    else if (game.screen === SCREEN_PLAY) app.appendChild(drawPlay(game));
    else if (game.screen === SCREEN_END) app.appendChild(drawEnd(game));
    lastScreen = game.screen;
  }

  return { draw, root: app };
}
