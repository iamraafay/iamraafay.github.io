import assert from "node:assert/strict";
import test from "node:test";
import { BASE, RULES, SIZE, canMove, emptyGrid, moveGrid, resolveLine, startGame } from "./engine.js";

test("equals leaves unlike tiles unpaired", () => {
  const result = resolveLine([2, 3, 0, 0]);
  assert.deepEqual(result.line, [2, 3, 0, 0]);
  assert.equal(result.score, 0);
});

test("equals pairs matching tiles", () => {
  const result = resolveLine([2, 2, 0, 0]);
  assert.deepEqual(result.line, [4, 0, 0, 0]);
  assert.equal(result.score, 4);
  assert.deepEqual(result.merged, [0]);
});

test("equals carry keeps the ones place", () => {
  const edge = resolveLine([5, 5, 2, 0]);
  assert.deepEqual(edge.paired, [10, 2, 0, 0]);
  assert.deepEqual(edge.carried, [0, 2, 0, 0]);
  assert.deepEqual(edge.line, [2, 0, 0, 0]);
  assert.equal(edge.carries[0].carry, 1);
  assert.equal(edge.carries[0].remainder, 0);
  assert.equal(edge.carries[0].to, null);

  const ahead = resolveLine([1, 6, 6, 0]);
  assert.deepEqual(ahead.paired, [1, 12, 0, 0]);
  assert.deepEqual(ahead.carried, [2, 2, 0, 0]);
  assert.equal(ahead.carries[0].to, 0);
  assert.equal(ahead.carries[0].remainder, 2);
});

test("equals merge cell follows the swipe", () => {
  const grid = emptyGrid();
  grid[1] = [0, 0, 3, 3];
  const result = moveGrid(grid, "left");
  assert.deepEqual(result.grid[1], [6, 0, 0, 0]);
  assert.deepEqual(result.merged, [{ row: 1, column: 0 }]);
});

test("slides track each tile into the pair", () => {
  const grid = emptyGrid();
  grid[0] = [0, 2, 0, 2];
  const result = moveGrid(grid, "left");
  assert.deepEqual(result.slides.map((slide) => slide.value), [2, 2]);
  assert.deepEqual(result.slides.map((slide) => slide.from), [
    { row: 0, column: 1 },
    { row: 0, column: 3 },
  ]);
  assert.deepEqual(result.slides.map((slide) => slide.to), [
    { row: 0, column: 0 },
    { row: 0, column: 0 },
  ]);
});

test("a checkerboard of unlike tiles is stuck under equals and open under addition", () => {
  const grid = [
    [1, 2, 1, 2],
    [2, 1, 2, 1],
    [1, 2, 1, 2],
    [2, 1, 2, 1],
  ];
  assert.equal(canMove(grid), false);
  assert.equal(canMove(grid, BASE, RULES.addition), true);
});

test("addition still pairs unlike tiles when asked", () => {
  const result = resolveLine([4, 3, 0, 0], BASE, RULES.addition);
  assert.deepEqual(result.line, [7, 0, 0, 0]);
  assert.equal(result.score, 7);
});

test("equals score matches the independent oracle for every digit line", () => {
  let checked = 0;
  for (let a = 0; a <= 9; a += 1) {
    for (let b = 0; b <= 9; b += 1) {
      for (let c = 0; c <= 9; c += 1) {
        for (let d = 0; d <= 9; d += 1) {
          const line = [a, b, c, d];
          const engine = resolveLine(line);
          const oracle = equalsOracle(line);
          assert.equal(engine.score, oracle.score, `score ${line}`);
          assert.deepEqual(engine.line, oracle.settled, `line ${line}`);
          for (const cell of engine.line) assert.ok(cell >= 0 && cell <= 9);
          for (const merge of engine.merges) {
            assert.equal(merge.left, merge.right);
            assert.equal(merge.sum, merge.left + merge.right);
          }
          const mergeTotal = engine.merges.reduce((sum, merge) => sum + merge.sum, 0);
          const edgeTotal = engine.carries.reduce(
            (sum, carry) => sum + (carry.to === null ? carry.carry : 0),
            0,
          );
          assert.equal(engine.score, mergeTotal + edgeTotal);
          checked += 1;
        }
      }
    }
  }
  assert.equal(checked, 10_000);
});

test("starts with two tiles", () => {
  const game = startGame(() => 0);
  assert.equal(game.grid.flat().filter((value) => value !== 0).length, 2);
  assert.equal(game.score, 0);
});

function equalsOracle(line, base = BASE) {
  const sources = line.filter((value) => value !== 0);
  const sums = [];
  let score = 0;
  let index = 0;
  while (index < sources.length) {
    if (index + 1 < sources.length && sources[index] === sources[index + 1]) {
      const sum = sources[index] + sources[index + 1];
      sums.push(sum);
      score += sum;
      index += 2;
      continue;
    }
    sums.push(sources[index]);
    index += 1;
  }
  while (sums.length < SIZE) sums.push(0);

  const cells = sums.slice();
  let edgeCarry = 0;
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    if (cells[i] < base) continue;
    const carry = Math.floor(cells[i] / base);
    cells[i] %= base;
    if (i === 0) edgeCarry += carry;
    else cells[i - 1] += carry;
  }
  const settled = cells.filter((value) => value !== 0);
  while (settled.length < SIZE) settled.push(0);
  return { settled, score: score + edgeCarry };
}
