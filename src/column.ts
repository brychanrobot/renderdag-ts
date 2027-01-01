/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type Column<N> =
  | { type: 'Empty' }
  | { type: 'Blocked' }
  | { type: 'Reserved'; id: N }
  | { type: 'Ancestor'; id: N }
  | { type: 'Parent'; id: N };

export function matches<N>(column: Column<N>, n: N): boolean {
  switch (column.type) {
    case 'Empty':
    case 'Blocked':
      return false;
    case 'Reserved':
    case 'Ancestor':
    case 'Parent':
      return column.id === n;
  }
}

function variant<N>(column: Column<N>): number {
  switch (column.type) {
    case 'Empty':
      return 0;
    case 'Blocked':
      return 1;
    case 'Reserved':
      return 2;
    case 'Ancestor':
      return 3;
    case 'Parent':
      return 4;
  }
}

export function merge<N>(column: Column<N>, other: Column<N>): Column<N> {
  if (variant(other) > variant(column)) {
    return { ...other };
  }
  return column;
}

export function reset<N>(column: Column<N>): Column<N> {
  if (column.type === 'Blocked') {
    return { type: 'Empty' };
  }
  return column;
}

export class Columns<N> {
  private columns: Column<N>[] = [];

  get items(): Column<N>[] {
    return this.columns;
  }

  get length(): number {
    return this.columns.length;
  }

  find(node: N): number | undefined {
    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i];
      if (col && matches(col, node)) {
        return i;
      }
    }
    return undefined;
  }

  findEmpty(index: number): number | undefined {
    if (this.columns[index]?.type === 'Empty') {
      return index;
    }
    return this.firstEmpty();
  }

  firstEmpty(): number | undefined {
    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i];
      if (col && col.type === 'Empty') {
        return i;
      }
    }
    return undefined;
  }

  newEmpty(): number {
    this.columns.push({ type: 'Empty' });
    return this.columns.length - 1;
  }

  reset(): void {
    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i];
      if (col) {
        this.columns[i] = reset(col);
      }
    }
    while (this.columns.length > 0) {
      const last = this.columns[this.columns.length - 1];
      if (last && last.type === 'Empty') {
        this.columns.pop();
      } else {
        break;
      }
    }
  }

  get(index: number): Column<N> | undefined {
    return this.columns[index];
  }

  set(index: number, column: Column<N>): void {
    this.columns[index] = column;
  }

  push(column: Column<N>): void {
    this.columns.push(column);
  }

  swap(i: number, j: number): void {
    const tmp = this.columns[i];
    const other = this.columns[j];
    if (tmp !== undefined && other !== undefined) {
      this.columns[i] = other;
      this.columns[j] = tmp;
    }
  }
}
