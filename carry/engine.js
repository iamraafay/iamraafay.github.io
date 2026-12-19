export const SIZE = 4;
export const BASE = 10;

export function emptyGrid() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

export function gridsEqual(a, b) {
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (a[r][c] !== b[r][c]) return false;
    }
  }
  return true;
}

function readLine(grid, direction, index) {
  const line = [];
  for (let i = 0; i < SIZE; i += 1) {
    if (direction === "left") line.push(grid[index][i]);
    else if (direction === "right") line.push(grid[index][SIZE - 1 - i]);
    else if (direction === "up") line.push(grid[i][index]);
    else line.push(grid[SIZE - 1 - i][index]);
  }
  return line;
}

function writeLine(grid, direction, index, line) {
  for (let i = 0; i < SIZE; i += 1) {
    if (direction === "left") grid[index][i] = line[i];
    else if (direction === "right") grid[index][SIZE - 1 - i] = line[i];
    else if (direction === "up") grid[i][index] = line[i];
    else grid[SIZE - 1 - i][index] = line[i];
  }
}

export function resolveLine(line, base = BASE) {
  const packed = line.filter((value) => value !== 0);
  const sums = [];
  let index = 0;
  let score = 0;
  const notes = [];

  while (index < packed.length) {
    if (index + 1 < packed.length) {
      const sum = packed[index] + packed[index + 1];
      sums.push(sum);
      score += sum;
      notes.push(`${packed[index]} + ${packed[index + 1]} = ${sum}`);
      index += 2;
    } else {
      sums.push(packed[index]);
      index += 1;
    }
  }

  const cells = sums.slice();
  while (cells.length < SIZE) cells.push(0);

  let edgeCarry = 0;
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    if (cells[i] < base) continue;
    const carry = Math.floor(cells[i] / base);
    const remainder = cells[i] % base;
    cells[i] = remainder;
    if (i === 0) {
      edgeCarry += carry;
      notes.push(`carry ${carry} leaves the board`);
    } else {
      cells[i - 1] += carry;
      notes.push(`carry ${carry} lands ahead`);
    }
  }

  const compact = cells.filter((value) => value !== 0);
  while (compact.length < SIZE) compact.push(0);

  return { line: compact, score: score + edgeCarry, edgeCarry, notes };
}

export function moveGrid(grid, direction, base = BASE) {
  const next = emptyGrid();
  let score = 0;
  const notes = [];

  for (let index = 0; index < SIZE; index += 1) {
    const resolved = resolveLine(readLine(grid, direction, index), base);
    writeLine(next, direction, index, resolved.line);
    score += resolved.score;
    notes.push(...resolved.notes);
  }

  return {
    grid: next,
    score,
    notes,
    moved: !gridsEqual(grid, next),
  };
}

export function emptyCells(grid) {
  const cells = [];
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (grid[r][c] === 0) cells.push({ r, c });
    }
  }
  return cells;
}

export function spawnTile(grid, random = Math.random) {
  const cells = emptyCells(grid);
  if (cells.length === 0) return null;
  const cell = cells[Math.floor(random() * cells.length)];
  const roll = random();
  const value = roll < 0.6 ? 1 : roll < 0.9 ? 2 : 3;
  grid[cell.r][cell.c] = value;
  return { ...cell, value };
}

export function canMove(grid, base = BASE) {
  return ["left", "right", "up", "down"].some((direction) => moveGrid(grid, direction, base).moved);
}

export function startGame(random = Math.random) {
  const grid = emptyGrid();
  spawnTile(grid, random);
  spawnTile(grid, random);
  return { grid, score: 0, over: false };
}
