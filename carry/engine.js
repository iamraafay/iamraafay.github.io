export const SIZE = 4;
export const BASE = 10;
export const RULES = {
  equals: "equals",
  addition: "addition",
};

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

export function emptyCount(grid) {
  return grid.flat().filter((value) => value === 0).length;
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

function cell(direction, line, slot) {
  if (direction === "left") return { row: line, column: slot };
  if (direction === "right") return { row: line, column: SIZE - 1 - slot };
  if (direction === "up") return { row: slot, column: line };
  return { row: SIZE - 1 - slot, column: line };
}

export function resolveLine(line, base = BASE, rules = RULES.equals) {
  const sources = [];
  for (let offset = 0; offset < line.length; offset += 1) {
    if (line[offset] !== 0) sources.push({ value: line[offset], offset });
  }

  const sums = [];
  const flags = [];
  let score = 0;
  const notes = [];
  const merges = [];
  const slides = [];
  let index = 0;

  while (index < sources.length) {
    const canPair =
      index + 1 < sources.length &&
      (rules === RULES.addition || sources[index].value === sources[index + 1].value);
    if (canPair) {
      const sum = sources[index].value + sources[index + 1].value;
      const slot = sums.length;
      merges.push({
        slot,
        left: sources[index].value,
        right: sources[index + 1].value,
        sum,
      });
      slides.push({ value: sources[index].value, from: sources[index].offset, to: slot });
      slides.push({ value: sources[index + 1].value, from: sources[index + 1].offset, to: slot });
      sums.push(sum);
      flags.push(true);
      score += sum;
      notes.push(`${sources[index].value} + ${sources[index + 1].value} = ${sum}`);
      index += 2;
    } else {
      slides.push({ value: sources[index].value, from: sources[index].offset, to: sums.length });
      sums.push(sources[index].value);
      flags.push(false);
      index += 1;
    }
  }

  const cells = sums.slice();
  const mergedFlags = flags.slice();
  while (cells.length < SIZE) {
    cells.push(0);
    mergedFlags.push(false);
  }
  const paired = cells.slice();

  const carries = [];
  let edgeCarry = 0;
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    if (cells[i] < base) continue;
    const carry = Math.floor(cells[i] / base);
    const remainder = cells[i] % base;
    cells[i] = remainder;
    if (i === 0) {
      edgeCarry += carry;
      carries.push({ from: i, to: null, carry, remainder });
      notes.push(`carry ${carry} leaves the board`);
    } else {
      cells[i - 1] += carry;
      carries.push({ from: i, to: i - 1, carry, remainder });
      notes.push(`carry ${carry} lands ahead`);
    }
  }

  const compact = [];
  const merged = [];
  for (let i = 0; i < SIZE; i += 1) {
    if (mergedFlags[i]) merged.push(compact.length);
    if (cells[i] !== 0) compact.push(cells[i]);
  }
  while (compact.length < SIZE) compact.push(0);

  const compactSlides = [];
  let compactSlot = 0;
  for (let i = 0; i < SIZE; i += 1) {
    if (cells[i] === 0) continue;
    compactSlides.push({ value: cells[i], from: i, to: compactSlot });
    compactSlot += 1;
  }

  return {
    line: compact,
    score: score + edgeCarry,
    edgeCarry,
    notes,
    merged,
    paired,
    carried: cells.slice(),
    merges,
    carries,
    slides,
    compactSlides,
  };
}

export function moveGrid(grid, direction, base = BASE, rules = RULES.equals) {
  const next = emptyGrid();
  const pairedGrid = emptyGrid();
  const carriedGrid = emptyGrid();
  let score = 0;
  const notes = [];
  const merged = [];
  const merges = [];
  const carries = [];
  const slides = [];
  const compactSlides = [];

  for (let index = 0; index < SIZE; index += 1) {
    const resolved = resolveLine(readLine(grid, direction, index), base, rules);
    writeLine(next, direction, index, resolved.line);
    writeLine(pairedGrid, direction, index, resolved.paired);
    writeLine(carriedGrid, direction, index, resolved.carried);
    score += resolved.score;
    notes.push(...resolved.notes);
    for (const slot of resolved.merged) merged.push(cell(direction, index, slot));
    for (const merge of resolved.merges) {
      merges.push({ cell: cell(direction, index, merge.slot), ...merge });
    }
    for (const carry of resolved.carries) {
      carries.push({
        from: cell(direction, index, carry.from),
        to: carry.to === null ? null : cell(direction, index, carry.to),
        carry: carry.carry,
        remainder: carry.remainder,
      });
    }
    for (const slide of resolved.slides) {
      slides.push({
        value: slide.value,
        from: cell(direction, index, slide.from),
        to: cell(direction, index, slide.to),
      });
    }
    for (const slide of resolved.compactSlides) {
      compactSlides.push({
        value: slide.value,
        from: cell(direction, index, slide.from),
        to: cell(direction, index, slide.to),
      });
    }
  }

  return {
    grid: next,
    score,
    notes,
    moved: !gridsEqual(grid, next),
    merged,
    pairedGrid,
    carriedGrid,
    merges,
    carries,
    slides,
    compactSlides,
    settledGrid: next,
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
  const cell = cells[Math.min(Math.floor(random() * cells.length), cells.length - 1)];
  const roll = random();
  const value = roll < 0.6 ? 1 : roll < 0.9 ? 2 : 3;
  grid[cell.r][cell.c] = value;
  return { ...cell, value };
}

export function canMove(grid, base = BASE, rules = RULES.equals) {
  return ["left", "right", "up", "down"].some((direction) => {
    const result = moveGrid(grid, direction, base, rules);
    if (!result.moved) return false;
    if (rules === RULES.addition && emptyCount(grid) === 0) {
      return emptyCount(result.grid) > 0;
    }
    return true;
  });
}

export function startGame(random = Math.random) {
  const grid = emptyGrid();
  spawnTile(grid, random);
  spawnTile(grid, random);
  return { grid, score: 0, over: false };
}
