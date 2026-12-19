import { canMove, cloneGrid, moveGrid, spawnTile, startGame } from "./engine.js";

const boardEl = document.querySelector("#board");
const scoreEl = document.querySelector("#score");
const totalEl = document.querySelector("#total");
const movesEl = document.querySelector("#moves");
const undoEl = document.querySelector("#undo");
const statusEl = document.querySelector("#status");
const logEl = document.querySelector("#log");

let game = startGame();
let moves = 0;
let history = [];

function totalOf(grid) {
  return grid.flat().reduce((sum, value) => sum + value, 0);
}

function render() {
  boardEl.replaceChildren();
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const cell = document.createElement("div");
      const value = game.grid[r][c];
      cell.className = "cell";
      cell.dataset.value = String(value);
      cell.textContent = value === 0 ? "" : String(value);
      cell.setAttribute("aria-label", value === 0 ? `Empty row ${r + 1} column ${c + 1}` : `${value}, row ${r + 1}, column ${c + 1}`);
      boardEl.append(cell);
    }
  }
  scoreEl.textContent = String(game.score);
  totalEl.textContent = String(totalOf(game.grid));
  movesEl.textContent = String(moves);
  undoEl.disabled = history.length === 0;
  statusEl.textContent = game.over
    ? "No swipe can change the board."
    : "Swipe, or use the arrow keys.";
}

function applyMove(direction) {
  if (game.over) return;
  const result = moveGrid(game.grid, direction);
  if (!result.moved) return;
  history.push({ grid: cloneGrid(game.grid), score: game.score, moves, over: game.over });
  game.grid = result.grid;
  game.score += result.score;
  spawnTile(game.grid);
  moves += 1;
  game.over = !canMove(game.grid);
  const carryNote = result.notes.length ? result.notes.join(" · ") : "Tiles slid.";
  logEl.textContent = carryNote;
  render();
}

function undo() {
  const previous = history.pop();
  if (!previous) return;
  game = { grid: previous.grid, score: previous.score, over: previous.over };
  moves = previous.moves;
  logEl.textContent = "Undid the last move.";
  render();
}

let touchStart = null;
boardEl.addEventListener("pointerdown", (event) => {
  touchStart = { x: event.clientX, y: event.clientY };
});
boardEl.addEventListener("pointerup", (event) => {
  if (!touchStart) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) applyMove(dx > 0 ? "right" : "left");
  else applyMove(dy > 0 ? "down" : "up");
});

window.addEventListener("keydown", (event) => {
  const map = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
  };
  const direction = map[event.key];
  if (!direction) return;
  event.preventDefault();
  applyMove(direction);
});

document.querySelector("#new-game").addEventListener("click", () => {
  game = startGame();
  moves = 0;
  history = [];
  logEl.textContent = "";
  render();
});
undoEl.addEventListener("click", undo);

render();

window.carryDebug = {
  setBoard(values) {
    game.grid = values;
    game.over = !canMove(game.grid);
    render();
  },
  move: applyMove,
  state() {
    return { grid: cloneGrid(game.grid), score: game.score, moves, over: game.over };
  },
};
