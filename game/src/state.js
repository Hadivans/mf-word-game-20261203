// The rules and state of Word Alchemy: which screen is up, what the tray holds, the score,
// the streak, the timer and the level flow. The renderer only paints this state; it never
// changes it. Everything here is deterministic given the seed.
import { LEVELS, findFusion } from './words.js';
import { shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const TRAY_PAIRS = 4;
const POINTS_BASE = 100;
const POINTS_PER_STREAK = 50;
const HINT_COST = 25;
const HINTS_PER_LEVEL = 3;
const WRONG_PENALTY_SECONDS = 5;

/** A fresh game: title screen, level 1, no score, no words discovered yet. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    levelIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    fusionsThisLevel: 0,
    fusionsTotal: 0,
    discovered: [],
    tray: [],
    picked: [],
    message: '',
    messageKind: '',
    lastFusion: null,
    hintsLeft: HINTS_PER_LEVEL,
    hintTiles: [],
    secondsLeft: LEVELS[0].seconds,
    ended: false,
    won: false,
    remainingPairs: [],
  };
}

export function levelOf(game) {
  return LEVELS[game.levelIndex];
}

/** Deal a fresh tray: TRAY_PAIRS whole pairs (no shared halves), shuffled, plus decoys. */
export function dealTray(game) {
  const level = levelOf(game);
  if (game.remainingPairs.length < TRAY_PAIRS) {
    game.remainingPairs = shuffle(level.pairs, game.random);
  }
  const picked = [];
  const usedWords = new Set();
  while (picked.length < TRAY_PAIRS && game.remainingPairs.length > 0) {
    const pair = game.remainingPairs.pop();
    if (usedWords.has(pair[0]) || usedWords.has(pair[1])) {
      game.remainingPairs.unshift(pair);
      break;
    }
    usedWords.add(pair[0]);
    usedWords.add(pair[1]);
    picked.push(pair);
  }
  const tiles = [];
  for (const pair of picked) {
    tiles.push({ word: pair[0], pair, id: tiles.length, used: false });
    tiles.push({ word: pair[1], pair, id: tiles.length, used: false });
  }
  for (const word of shuffle(level.decoys, game.random).slice(0, 2)) {
    tiles.push({ word, pair: null, id: tiles.length, used: false, decoy: true });
  }
  game.tray = shuffle(tiles, game.random);
  game.tray.forEach((tile, index) => { tile.id = index; });
  game.picked = [];
  game.hintTiles = [];
}

/** Start level `index`: fresh timer, fresh hints, fresh tray, play screen. */
export function startLevel(game, index) {
  game.levelIndex = index;
  game.fusionsThisLevel = 0;
  game.hintsLeft = HINTS_PER_LEVEL;
  game.secondsLeft = levelOf(game).seconds;
  game.remainingPairs = [];
  game.message = '';
  game.lastFusion = null;
  dealTray(game);
  game.screen = SCREEN_PLAY;
}

/** Start the whole game from the title screen. */
export function startGame(game) {
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.fusionsTotal = 0;
  game.discovered = [];
  game.ended = false;
  game.won = false;
  startLevel(game, 0);
}

/** Pick a tile into the crucible; a second pick fuses. Returns 'picked' | 'fused' | 'wrong'. */
export function pickTile(game, tileId) {
  if (game.screen !== SCREEN_PLAY || game.ended) return 'picked';
  const tile = game.tray.find((t) => t.id === tileId);
  if (!tile || tile.used || game.picked.includes(tileId)) return 'picked';
  game.picked.push(tileId);
  game.hintTiles = [];
  if (game.picked.length < 2) {
    game.message = '';
    return 'picked';
  }
  const first = game.tray.find((t) => t.id === game.picked[0]);
  const second = game.tray.find((t) => t.id === game.picked[1]);
  const fusion = findFusion(levelOf(game), first.word, second.word);
  if (fusion) {
    const points = POINTS_BASE + game.streak * POINTS_PER_STREAK;
    game.score += points;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.fusionsThisLevel += 1;
    game.fusionsTotal += 1;
    game.discovered.push({ pair: fusion, points });
    game.lastFusion = { pair: fusion, points };
    game.message = `${fusion[0]} + ${fusion[1]} = ${fusion[2]}!  +${points}`;
    game.messageKind = 'good';
    first.used = true;
    second.used = true;
    game.picked = [];
    replaceUsedTiles(game);
    if (game.fusionsThisLevel >= levelOf(game).fusionsToAdvance) advanceLevel(game);
    return 'fused';
  }
  game.streak = 0;
  game.secondsLeft = Math.max(0, game.secondsLeft - WRONG_PENALTY_SECONDS);
  game.message = `${first.word} + ${second.word} is not a word. -${WRONG_PENALTY_SECONDS}s`;
  game.messageKind = 'bad';
  game.lastFusion = null;
  game.picked = [];
  if (game.secondsLeft <= 0) endGame(game, false);
  return 'wrong';
}

/** Swap each used tile for a fresh half of a new pair, keeping whole pairs on the tray. */
function replaceUsedTiles(game) {
  const level = levelOf(game);
  const used = game.tray.filter((t) => t.used);
  if (used.length === 0) return;
  const usedPairs = new Set(used.map((t) => t.pair));
  const onTray = new Set(game.tray.filter((t) => !t.used).map((t) => t.word));
  for (const pair of usedPairs) {
    if (game.remainingPairs.length === 0) game.remainingPairs = shuffle(level.pairs, game.random);
    let next = null;
    for (let i = 0; i < game.remainingPairs.length; i += 1) {
      const candidate = game.remainingPairs[i];
      if (!onTray.has(candidate[0]) && !onTray.has(candidate[1])) {
        next = candidate;
        game.remainingPairs.splice(i, 1);
        break;
      }
    }
    if (!next) continue;
    const slots = used.filter((t) => t.pair === pair);
    slots[0].word = next[0];
    slots[0].pair = next;
    slots[0].used = false;
    slots[0].decoy = false;
    slots[1].word = next[1];
    slots[1].pair = next;
    slots[1].used = false;
    slots[1].decoy = false;
    onTray.add(next[0]);
    onTray.add(next[1]);
  }
  game.tray = shuffle(game.tray, game.random);
  game.tray.forEach((tile, index) => { tile.id = index; });
}

/** Move to the next level, or win the game after the last one. */
function advanceLevel(game) {
  if (game.levelIndex + 1 >= LEVELS.length) {
    endGame(game, true);
    return;
  }
  const bonus = 250;
  game.score += bonus;
  game.message = `Level clear! +${bonus} bonus — ${LEVELS[game.levelIndex + 1].name}`;
  game.messageKind = 'good';
  startLevel(game, game.levelIndex + 1);
}

/** Spend points to highlight two tiles that fuse; returns false when out of hints. */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAY || game.ended || game.hintsLeft <= 0) return false;
  const free = game.tray.filter((t) => !t.used && !t.decoy);
  for (let i = 0; i < free.length; i += 1) {
    for (let j = i + 1; j < free.length; j += 1) {
      if (findFusion(levelOf(game), free[i].word, free[j].word)) {
        game.hintsLeft -= 1;
        game.score = Math.max(0, game.score - HINT_COST);
        game.hintTiles = [free[i].id, free[j].id];
        game.message = `Hint: those two fuse! (-${HINT_COST} pts, ${game.hintsLeft} left)`;
        game.messageKind = 'hint';
        return true;
      }
    }
  }
  return false;
}

/** Tick the clock down; time out ends the game. */
export function tick(game, seconds) {
  if (game.screen !== SCREEN_PLAY || game.ended) return;
  game.secondsLeft = Math.max(0, game.secondsLeft - seconds);
  if (game.secondsLeft <= 0) endGame(game, false);
}

/** Finish the game: won when every level is cleared, else time out. */
export function endGame(game, won) {
  game.ended = true;
  game.won = won;
  game.screen = SCREEN_END;
  game.message = won ? 'You forged every word. Master Alchemist!' : "Time's up — the crucible cools.";
  game.messageKind = won ? 'good' : 'bad';
}

/** Back to the title screen, keeping the score for the next run. */
export function backToTitle(game) {
  game.screen = SCREEN_TITLE;
  game.ended = false;
}
