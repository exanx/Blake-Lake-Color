import type { AabbCollider, FlickerLight, RoomLightBounds } from './worldBuilder';

export interface NavPoint {
  x: number;
  z: number;
}

export const MUTANT_BODY_RADIUS = 0.50;
const GRID_CELL_SIZE = 0.4;
const NAV_MARGIN = 1.2;

export function hasColliderOverlap(
  colliders: AabbCollider[],
  x: number,
  z: number,
  radius: number = MUTANT_BODY_RADIUS,
  ignoreCol?: AabbCollider
): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const col = colliders[i];
    if (!col.active || col === ignoreCol) continue;
    if (
      x + radius > col.minX &&
      x - radius < col.maxX &&
      z + radius > col.minZ &&
      z - radius < col.maxZ
    ) {
      return true;
    }
  }
  return false;
}

export function isPointInsideLitRooms(
  flickerLights: FlickerLight[],
  x: number,
  z: number,
  padding = 0
): boolean {
  for (let i = 0; i < flickerLights.length; i++) {
    const fl = flickerLights[i];
    if (!fl.active || !fl.roomBounds || fl.light.intensity <= 0.5) continue;
    const boundsList: RoomLightBounds[] = fl.roomBounds;
    for (let j = 0; j < boundsList.length; j++) {
      const b = boundsList[j];
      if (
        x >= b.minX - padding &&
        x <= b.maxX + padding &&
        z >= b.minZ - padding &&
        z <= b.maxZ + padding
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 2D Occupancy Grid & A* Pathfinder for Subject #408.
 * Guarantees inflated body clearance around walls, furniture, closed doors, and lit rooms.
 */
export class MutantNavGrid {
  private minX = -16;
  private maxX = 16;
  private minZ = -16;
  private maxZ = 16;
  private cols = 0;
  private rows = 0;
  private blocked = new Uint8Array(0);
  private wallNear = new Uint8Array(0);
  private lit = new Uint8Array(0);

  private colliders: AabbCollider[] = [];
  private flickerLights: FlickerLight[] = [];
  private lastSignature = '';

  public configure(colliders: AabbCollider[], flickerLights: FlickerLight[]): void {
    this.colliders = colliders;
    this.flickerLights = flickerLights;

    let minX = -12;
    let maxX = 12;
    let minZ = -12;
    let maxZ = 12;

    if (colliders.length > 0) {
      minX = Infinity;
      maxX = -Infinity;
      minZ = Infinity;
      maxZ = -Infinity;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        // Ignore obviously tiny stray bounds, include structural walls/props
        if (c.minX < minX) minX = c.minX;
        if (c.maxX > maxX) maxX = c.maxX;
        if (c.minZ < minZ) minZ = c.minZ;
        if (c.maxZ > maxZ) maxZ = c.maxZ;
      }
    }

    this.minX = Math.floor((minX - NAV_MARGIN) / GRID_CELL_SIZE) * GRID_CELL_SIZE;
    this.maxX = Math.ceil((maxX + NAV_MARGIN) / GRID_CELL_SIZE) * GRID_CELL_SIZE;
    this.minZ = Math.floor((minZ - NAV_MARGIN) / GRID_CELL_SIZE) * GRID_CELL_SIZE;
    this.maxZ = Math.ceil((maxZ + NAV_MARGIN) / GRID_CELL_SIZE) * GRID_CELL_SIZE;

    this.cols = Math.max(4, Math.ceil((this.maxX - this.minX) / GRID_CELL_SIZE));
    this.rows = Math.max(4, Math.ceil((this.maxZ - this.minZ) / GRID_CELL_SIZE));
    const total = this.cols * this.rows;
    this.blocked = new Uint8Array(total);
    this.wallNear = new Uint8Array(total);
    this.lit = new Uint8Array(total);
    this.lastSignature = '';
    this.syncDynamicState();
  }

  private computeDynamicSignature(): string {
    let colHash = 0;
    for (let i = 0; i < this.colliders.length; i++) {
      if (this.colliders[i].active) {
        colHash = (colHash * 31 + i + 1) | 0;
      }
    }
    let lightHash = 0;
    for (let i = 0; i < this.flickerLights.length; i++) {
      const fl = this.flickerLights[i];
      if (fl.active && fl.roomBounds && fl.light.intensity > 0.5) {
        lightHash = (lightHash * 31 + i + 1) | 0;
      }
    }
    return `${colHash}:${lightHash}`;
  }

  public syncDynamicState(force = false): void {
    if (this.cols === 0 || this.rows === 0) return;
    const sig = this.computeDynamicSignature();
    if (!force && sig === this.lastSignature) return;
    this.lastSignature = sig;

    const total = this.cols * this.rows;
    this.blocked.fill(0);
    this.wallNear.fill(0);
    this.lit.fill(0);

    // 1. Rasterize all active colliders inflated by MUTANT_BODY_RADIUS
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (!c.active) continue;
      const gx0 = Math.max(0, Math.floor((c.minX - MUTANT_BODY_RADIUS - this.minX) / GRID_CELL_SIZE));
      const gx1 = Math.min(this.cols - 1, Math.floor((c.maxX + MUTANT_BODY_RADIUS - this.minX) / GRID_CELL_SIZE));
      const gz0 = Math.max(0, Math.floor((c.minZ - MUTANT_BODY_RADIUS - this.minZ) / GRID_CELL_SIZE));
      const gz1 = Math.min(this.rows - 1, Math.floor((c.maxZ + MUTANT_BODY_RADIUS - this.minZ) / GRID_CELL_SIZE));
      for (let gz = gz0; gz <= gz1; gz++) {
        const rowOff = gz * this.cols;
        for (let gx = gx0; gx <= gx1; gx++) {
          const wx = this.cellCenterX(gx);
          const wz = this.cellCenterZ(gz);
          if (
            wx + MUTANT_BODY_RADIUS > c.minX &&
            wx - MUTANT_BODY_RADIUS < c.maxX &&
            wz + MUTANT_BODY_RADIUS > c.minZ &&
            wz - MUTANT_BODY_RADIUS < c.maxZ
          ) {
            this.blocked[rowOff + gx] = 1;
          }
        }
      }
    }

    // 2. Mark cells adjacent to obstacles so A* prefers corridor & doorway centers
    for (let gz = 0; gz < this.rows; gz++) {
      for (let gx = 0; gx < this.cols; gx++) {
        const idx = gz * this.cols + gx;
        if (this.blocked[idx]) continue;
        let nearCount = 0;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dz === 0) continue;
            const nx = gx + dx;
            const nz = gz + dz;
            if (nx < 0 || nx >= this.cols || nz < 0 || nz >= this.rows || this.blocked[nz * this.cols + nx]) {
              nearCount++;
            }
          }
        }
        this.wallNear[idx] = nearCount;
      }
    }

    // 3. Mark illuminated safe-room cells
    for (let i = 0; i < total; i++) {
      if (this.blocked[i]) continue;
      const gx = i % this.cols;
      const gz = Math.floor(i / this.cols);
      const wx = this.cellCenterX(gx);
      const wz = this.cellCenterZ(gz);
      if (isPointInsideLitRooms(this.flickerLights, wx, wz, 0.25)) {
        this.lit[i] = 1;
      }
    }
  }

  private worldToGridX(x: number): number {
    return Math.max(0, Math.min(this.cols - 1, Math.floor((x - this.minX) / GRID_CELL_SIZE)));
  }

  private worldToGridZ(z: number): number {
    return Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.minZ) / GRID_CELL_SIZE)));
  }

  private cellCenterX(gx: number): number {
    return this.minX + (gx + 0.5) * GRID_CELL_SIZE;
  }

  private cellCenterZ(gz: number): number {
    return this.minZ + (gz + 0.5) * GRID_CELL_SIZE;
  }

  public hasOverlap(x: number, z: number, radius = MUTANT_BODY_RADIUS): boolean {
    return hasColliderOverlap(this.colliders, x, z, radius);
  }

  /**
   * Checks both torso center and forward skull/claw reach so the elongated mesh never pokes into walls.
   */
  public hasPoseOverlap(x: number, z: number, headingRad: number): boolean {
    if (hasColliderOverlap(this.colliders, x, z, MUTANT_BODY_RADIUS)) return true;
    const fwdX = Math.sin(headingRad);
    const fwdZ = Math.cos(headingRad);
    return hasColliderOverlap(
      this.colliders,
      x + fwdX * 0.28,
      z + fwdZ * 0.28,
      0.32
    );
  }

  public resolveOverlap(x: number, z: number, radius = MUTANT_BODY_RADIUS): NavPoint {
    if (!hasColliderOverlap(this.colliders, x, z, radius)) {
      return { x, z };
    }
    for (let ring = 1; ring <= 8; ring++) {
      const dist = ring * 0.24;
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const cx = x + Math.cos(ang) * dist;
        const cz = z + Math.sin(ang) * dist;
        if (!hasColliderOverlap(this.colliders, cx, cz, radius)) {
          return { x: cx, z: cz };
        }
      }
    }
    this.syncDynamicState();
    const near = this.findNearestWalkableCell(x, z, true, 12);
    if (near) {
      return { x: this.cellCenterX(near.gx), z: this.cellCenterZ(near.gz) };
    }
    return { x, z };
  }

  private findNearestWalkableCell(
    wx: number,
    wz: number,
    allowLit: boolean,
    maxRadiusCells = 8
  ): { gx: number; gz: number } | null {
    const startX = this.worldToGridX(wx);
    const startZ = this.worldToGridZ(wz);

    const isValid = (gx: number, gz: number, checkLit: boolean): boolean => {
      if (gx < 0 || gx >= this.cols || gz < 0 || gz >= this.rows) return false;
      const idx = gz * this.cols + gx;
      if (this.blocked[idx]) return false;
      if (checkLit && this.lit[idx]) return false;
      return true;
    };

    if (isValid(startX, startZ, !allowLit)) {
      return { gx: startX, gz: startZ };
    }

    let best: { gx: number; gz: number } | null = null;
    let bestScore = Infinity;

    for (let r = 1; r <= maxRadiusCells; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
          const gx = startX + dx;
          const gz = startZ + dz;
          if (!isValid(gx, gz, !allowLit)) continue;
          const d2 =
            Math.hypot(this.cellCenterX(gx) - wx, this.cellCenterZ(gz) - wz) +
            this.wallNear[gz * this.cols + gx] * 0.08;
          if (d2 < bestScore) {
            bestScore = d2;
            best = { gx, gz };
          }
        }
      }
      if (best) return best;
    }

    if (!allowLit) {
      return this.findNearestWalkableCell(wx, wz, true, maxRadiusCells);
    }
    return null;
  }

  public hasClearLine(x0: number, z0: number, x1: number, z1: number, allowLit: boolean): boolean {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return true;
    const steps = Math.max(2, Math.ceil(dist / 0.2));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sx = x0 + dx * t;
      const sz = z0 + dz * t;
      if (hasColliderOverlap(this.colliders, sx, sz, MUTANT_BODY_RADIUS)) {
        return false;
      }
      if (!allowLit && isPointInsideLitRooms(this.flickerLights, sx, sz, 0.15)) {
        return false;
      }
    }
    return true;
  }

  /**
   * 8-connected A* with diagonal corner-cut prevention and string-pulled smoothing.
   */
  public findPath(
    startX: number,
    startZ: number,
    goalX: number,
    goalZ: number,
    allowLit: boolean
  ): NavPoint[] {
    if (this.cols === 0 || this.rows === 0) {
      return [{ x: goalX, z: goalZ }];
    }
    this.syncDynamicState();

    // Fast path when direct line of sight is completely clear
    if (this.hasClearLine(startX, startZ, goalX, goalZ, allowLit) && !this.hasOverlap(goalX, goalZ)) {
      return [{ x: goalX, z: goalZ }];
    }

    const startCell = this.findNearestWalkableCell(startX, startZ, true, 10);
    const goalCell = this.findNearestWalkableCell(goalX, goalZ, allowLit, 10);
    if (!startCell || !goalCell) {
      return [];
    }

    const total = this.cols * this.rows;
    const startIdx = startCell.gz * this.cols + startCell.gx;
    const goalIdx = goalCell.gz * this.cols + goalCell.gx;
    if (startIdx === goalIdx) {
      const gx = this.cellCenterX(goalCell.gx);
      const gz = this.cellCenterZ(goalCell.gz);
      return [{ x: gx, z: gz }];
    }

    const gScore = new Float32Array(total);
    gScore.fill(Infinity);
    const fScore = new Float32Array(total);
    fScore.fill(Infinity);
    const cameFrom = new Int32Array(total);
    cameFrom.fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    // Compact binary min-heap of cell indices
    const heap: number[] = [];
    const heapPos = new Int32Array(total);
    heapPos.fill(-1);

    const pushOrUpdate = (idx: number, fVal: number) => {
      fScore[idx] = fVal;
      let pos = heapPos[idx];
      if (pos === -1) {
        pos = heap.length;
        heap.push(idx);
        heapPos[idx] = pos;
        inOpen[idx] = 1;
      }
      while (pos > 0) {
        const parent = (pos - 1) >> 1;
        const pIdx = heap[parent];
        if (fScore[pIdx] <= fVal) break;
        heap[pos] = pIdx;
        heapPos[pIdx] = pos;
        pos = parent;
      }
      heap[pos] = idx;
      heapPos[idx] = pos;
    };

    const popMin = (): number => {
      const top = heap[0];
      const last = heap.pop()!;
      heapPos[top] = -1;
      inOpen[top] = 0;
      if (heap.length > 0) {
        let pos = 0;
        const val = fScore[last];
        while (true) {
          const left = (pos << 1) + 1;
          const right = left + 1;
          if (left >= heap.length) break;
          let smallest = left;
          if (right < heap.length && fScore[heap[right]] < fScore[heap[left]]) {
            smallest = right;
          }
          if (fScore[heap[smallest]] >= val) break;
          heap[pos] = heap[smallest];
          heapPos[heap[pos]] = pos;
          pos = smallest;
        }
        heap[pos] = last;
        heapPos[last] = pos;
      }
      return top;
    };

    const heuristic = (idx: number): number => {
      const gx = idx % this.cols;
      const gz = Math.floor(idx / this.cols);
      const dx = Math.abs(gx - goalCell.gx);
      const dz = Math.abs(gz - goalCell.gz);
      return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
    };

    gScore[startIdx] = 0;
    pushOrUpdate(startIdx, heuristic(startIdx));

    const dirs: Array<[number, number, number]> = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
      [1, -1, Math.SQRT2],
      [-1, -1, Math.SQRT2],
    ];

    let bestPartialIdx = startIdx;
    let bestPartialH = heuristic(startIdx);
    let found = false;
    let expansions = 0;

    while (heap.length > 0 && expansions < 6500) {
      expansions++;
      const cur = popMin();
      if (cur === goalIdx) {
        found = true;
        break;
      }
      closed[cur] = 1;

      const curH = heuristic(cur);
      if (curH < bestPartialH) {
        bestPartialH = curH;
        bestPartialIdx = cur;
      }

      const cx = cur % this.cols;
      const cz = Math.floor(cur / this.cols);

      for (let d = 0; d < dirs.length; d++) {
        const [dx, dz, stepCost] = dirs[d];
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nx >= this.cols || nz < 0 || nz >= this.rows) continue;
        const nIdx = nz * this.cols + nx;
        if (closed[nIdx] || this.blocked[nIdx]) continue;

        // Prevent diagonal clipping past corners of walls/desks/doorframes
        if (dx !== 0 && dz !== 0) {
          const adj1 = cz * this.cols + nx;
          const adj2 = nz * this.cols + cx;
          if (this.blocked[adj1] || this.blocked[adj2]) continue;
          if (!allowLit && (this.lit[adj1] || this.lit[adj2])) continue;
        }

        // If mutant is NOT allowed into lit rooms, block lit cells unless mutant started inside light and is exiting
        let litPenalty = 0;
        if (this.lit[nIdx]) {
          if (!allowLit && !this.lit[cur]) continue;
          litPenalty = allowLit ? 0 : 6.0;
        }

        // Mild wall-hugging penalty so path rides center of corridors & doorways
        const wallBias = this.wallNear[nIdx] * 0.28;
        const tentativeG = gScore[cur] + stepCost + litPenalty + wallBias;
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = cur;
          gScore[nIdx] = tentativeG;
          pushOrUpdate(nIdx, tentativeG + heuristic(nIdx));
        }
      }
    }

    const endIdx = found ? goalIdx : bestPartialIdx;
    if (endIdx === startIdx && !found) {
      return [];
    }

    const rawPoints: NavPoint[] = [];
    let trace = endIdx;
    let guard = 0;
    while (trace !== -1 && trace !== startIdx && guard < total) {
      const gx = trace % this.cols;
      const gz = Math.floor(trace / this.cols);
      rawPoints.push({ x: this.cellCenterX(gx), z: this.cellCenterZ(gz) });
      trace = cameFrom[trace];
      guard++;
    }
    rawPoints.reverse();

    if (rawPoints.length === 0) return [];

    // String-pulling: collapse collinear/unobstructed grid steps into crisp natural lines
    const smoothed: NavPoint[] = [];
    let anchorX = startX;
    let anchorZ = startZ;
    let idx = 0;
    while (idx < rawPoints.length) {
      let furthest = idx;
      for (let look = rawPoints.length - 1; look > idx; look--) {
        if (
          this.hasClearLine(anchorX, anchorZ, rawPoints[look].x, rawPoints[look].z, allowLit)
        ) {
          furthest = look;
          break;
        }
      }
      const chosen = rawPoints[furthest];
      smoothed.push(chosen);
      anchorX = chosen.x;
      anchorZ = chosen.z;
      idx = furthest + 1;
    }

    return smoothed;
  }

  /**
   * Picks a random walkable dark indoor point within [minDist, maxDist] of (refX, refZ).
   */
  public pickDarkPoint(
    refX: number,
    refZ: number,
    minDist: number,
    maxDist: number
  ): NavPoint {
    this.syncDynamicState();
    const candidates: NavPoint[] = [];
    const fallbackCandidates: NavPoint[] = [];

    for (let gz = 1; gz < this.rows - 1; gz++) {
      for (let gx = 1; gx < this.cols - 1; gx++) {
        const idx = gz * this.cols + gx;
        if (this.blocked[idx] || this.lit[idx]) continue;
        const wx = this.cellCenterX(gx);
        const wz = this.cellCenterZ(gz);
        if (hasColliderOverlap(this.colliders, wx, wz, MUTANT_BODY_RADIUS + 0.08)) continue;
        const d = Math.hypot(wx - refX, wz - refZ);
        if (d >= minDist && d <= maxDist) {
          // Prefer cells not wedged right against walls
          if (this.wallNear[idx] <= 2) {
            candidates.push({ x: wx, z: wz });
          } else {
            fallbackCandidates.push({ x: wx, z: wz });
          }
        }
      }
    }

    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    if (fallbackCandidates.length > 0) {
      return fallbackCandidates[Math.floor(Math.random() * fallbackCandidates.length)];
    }

    // Broad fallback: any unblocked dark cell in the zone
    const anyDark: NavPoint[] = [];
    for (let gz = 1; gz < this.rows - 1; gz++) {
      for (let gx = 1; gx < this.cols - 1; gx++) {
        const idx = gz * this.cols + gx;
        if (this.blocked[idx] || this.lit[idx]) continue;
        const wx = this.cellCenterX(gx);
        const wz = this.cellCenterZ(gz);
        if (!hasColliderOverlap(this.colliders, wx, wz, MUTANT_BODY_RADIUS)) {
          anyDark.push({ x: wx, z: wz });
        }
      }
    }
    if (anyDark.length > 0) {
      anyDark.sort(
        (a, b) =>
          Math.abs(Math.hypot(a.x - refX, a.z - refZ) - (minDist + maxDist) * 0.5) -
          Math.abs(Math.hypot(b.x - refX, b.z - refZ) - (minDist + maxDist) * 0.5)
      );
      return anyDark[Math.floor(Math.random() * Math.min(8, anyDark.length))];
    }

    return this.resolveOverlap(refX > 0 ? -6 : 6, refZ > 0 ? -6 : 6);
  }
}
