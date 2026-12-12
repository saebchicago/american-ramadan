export type ProjectedPosition = readonly [number, number];

/**
 * Groups records whose projected map positions are close enough to overlap.
 * The returned groups preserve input order and every input record.
 */
export function groupNearbyRecords<T>(
  records: readonly T[],
  position: (record: T) => ProjectedPosition,
  radius = 42,
): T[][] {
  if (records.length < 2 || radius <= 0) return records.map((record) => [record]);

  const parents = records.map((_, index) => index);
  const find = (index: number): number => {
    let root = index;
    while (parents[root] !== root) root = parents[root]!;
    while (parents[index] !== index) {
      const next = parents[index]!;
      parents[index] = root;
      index = next;
    }
    return root;
  };
  const join = (left: number, right: number) => {
    const a = find(left);
    const b = find(right);
    if (a !== b) parents[b] = a;
  };
  const cells = new Map<string, number[]>();
  const positions = records.map(position);
  const radiusSquared = radius * radius;

  positions.forEach(([x, y], index) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const cellX = Math.floor(x / radius);
    const cellY = Math.floor(y / radius);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const nearby of cells.get(`${cellX + dx},${cellY + dy}`) ?? []) {
          const [otherX, otherY] = positions[nearby]!;
          const xDistance = x - otherX;
          const yDistance = y - otherY;
          if (xDistance * xDistance + yDistance * yDistance <= radiusSquared) join(index, nearby);
        }
      }
    }
    const key = `${cellX},${cellY}`;
    const cell = cells.get(key);
    if (cell) cell.push(index);
    else cells.set(key, [index]);
  });

  const groups = new Map<number, T[]>();
  records.forEach((record, index) => {
    const root = find(index);
    const group = groups.get(root);
    if (group) group.push(record);
    else groups.set(root, [record]);
  });
  return [...groups.values()];
}

/**
 * Groups records by a fixed screen grid. Unlike groupNearbyRecords, a group never grows past
 * one cell, so a dense continent stays a field of separate points instead of chaining into one.
 * The returned groups preserve input order and every input record.
 */
export function groupByGrid<T>(
  records: readonly T[],
  position: (record: T) => ProjectedPosition,
  cell = 30,
): T[][] {
  if (cell <= 0) return records.map((record) => [record]);
  const groups = new Map<string, T[]>();
  const loose: T[][] = [];
  records.forEach((record) => {
    const [x, y] = position(record);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      loose.push([record]);
      return;
    }
    const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
    const group = groups.get(key);
    if (group) group.push(record);
    else groups.set(key, [record]);
  });
  return [...groups.values(), ...loose];
}
