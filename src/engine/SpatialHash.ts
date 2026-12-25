// Zero-allocation spatial hash grid using flat Int32Arrays for high-FPS crowd collisions.

export class SpatialHash {
  private readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly gridDim: number;
  private readonly halfSpan: number;
  private readonly heads: Int32Array;
  private readonly next: Int32Array;
  private readonly maxItems: number;

  constructor(worldSize: number, cellSize: number, maxItems: number) {
    this.cellSize = cellSize;
    this.invCellSize = 1 / cellSize;
    this.gridDim = Math.ceil(worldSize / cellSize);
    this.halfSpan = worldSize * 0.5;
    this.maxItems = maxItems;
    this.heads = new Int32Array(this.gridDim * this.gridDim);
    this.next = new Int32Array(maxItems);
    this.clear();
  }

  public clear(): void {
    this.heads.fill(-1);
  }

  private toCell(v: number): number {
    const c = Math.floor((v + this.halfSpan) * this.invCellSize);
    if (c < 0) return 0;
    if (c >= this.gridDim) return this.gridDim - 1;
    return c;
  }

  public insert(index: number, x: number, z: number): void {
    if (index < 0 || index >= this.maxItems) return;
    const cx = this.toCell(x);
    const cz = this.toCell(z);
    const bucket = cz * this.gridDim + cx;
    this.next[index] = this.heads[bucket];
    this.heads[bucket] = index;
  }

  /**
   * Calls visitor(index) for every entity whose cell overlaps the circle (x, z, radius).
   * Zero allocations.
   */
  public query(x: number, z: number, radius: number, visitor: (index: number) => void): void {
    const minX = this.toCell(x - radius);
    const maxX = this.toCell(x + radius);
    const minZ = this.toCell(z - radius);
    const maxZ = this.toCell(z + radius);

    for (let cz = minZ; cz <= maxZ; cz++) {
      const row = cz * this.gridDim;
      for (let cx = minX; cx <= maxX; cx++) {
        let idx = this.heads[row + cx];
        while (idx !== -1) {
          visitor(idx);
          idx = this.next[idx];
        }
      }
    }
  }

  /**
   * Collects entity indices within overlapping cells into caller-provided buffer.
   * Returns count written.
   */
  public queryInto(x: number, z: number, radius: number, out: Int32Array): number {
    const minX = this.toCell(x - radius);
    const maxX = this.toCell(x + radius);
    const minZ = this.toCell(z - radius);
    const maxZ = this.toCell(z + radius);
    let count = 0;
    const maxOut = out.length;

    for (let cz = minZ; cz <= maxZ; cz++) {
      const row = cz * this.gridDim;
      for (let cx = minX; cx <= maxX; cx++) {
        let idx = this.heads[row + cx];
        while (idx !== -1 && count < maxOut) {
          out[count++] = idx;
          idx = this.next[idx];
        }
      }
    }
    return count;
  }

  public getCellSize(): number {
    return this.cellSize;
  }
}
