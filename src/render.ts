/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Column } from './column.js';
import { Columns, merge } from './column.js';
import {
  type Ancestor,
  type GraphRow,
  LinkLine,
  NodeLine,
  PadLine,
  type Renderer,
} from './types.js';

function ancestorIsDirect<N>(ancestor: Ancestor<N>): boolean {
  return ancestor.type === 'Parent' || ancestor.type === 'Anonymous';
}

function ancestorToColumn<N>(ancestor: Ancestor<N>): Column<N> {
  switch (ancestor.type) {
    case 'Ancestor':
      return { type: 'Ancestor', id: ancestor.id };
    case 'Parent':
      return { type: 'Parent', id: ancestor.id };
    case 'Anonymous':
      return { type: 'Blocked' };
  }
}

function ancestorToLinkLine<N>(
  ancestor: Ancestor<N>,
  direct: LinkLine,
  indirect: LinkLine,
): LinkLine {
  return ancestorIsDirect(ancestor) ? direct : indirect;
}

class AncestorColumnBounds {
  constructor(
    public target: number,
    public minAncestor: number,
    public minParent: number,
    public maxParent: number,
    public maxAncestor: number,
  ) {}

  static new<N>(columns: Map<number, Ancestor<N>>, target: number): AncestorColumnBounds | null {
    if (columns.size === 0) {
      return null;
    }

    const indices = Array.from(columns.keys()).sort((a, b) => a - b);
    const firstIndex = indices[0];
    const lastIndex = indices[indices.length - 1];

    if (firstIndex === undefined || lastIndex === undefined) {
      return null;
    }

    const minAncestor = Math.min(firstIndex, target);
    const maxAncestor = Math.max(lastIndex, target);

    let minParent = target;
    for (const i of indices) {
      const anc = columns.get(i);
      if (anc && ancestorIsDirect(anc)) {
        minParent = Math.min(i, target);
        break;
      }
    }

    let maxParent = target;
    for (let i = indices.length - 1; i >= 0; i--) {
      const idx = indices[i];
      if (idx === undefined) continue;
      const anc = columns.get(idx);
      if (anc && ancestorIsDirect(anc)) {
        maxParent = Math.max(idx, target);
        break;
      }
    }

    return new AncestorColumnBounds(target, minAncestor, minParent, maxParent, maxAncestor);
  }

  range(): number[] {
    const result: number[] = [];
    if (this.minAncestor < this.maxAncestor) {
      for (let i = this.minAncestor + 1; i < this.maxAncestor; i++) {
        result.push(i);
      }
    }
    return result;
  }

  horizontalLine(index: number): LinkLine {
    if (index === this.target) {
      return LinkLine.NONE;
    } else if (index > this.minParent && index < this.maxParent) {
      return LinkLine.HORIZ_PARENT;
    } else if (index > this.minAncestor && index < this.maxAncestor) {
      return LinkLine.HORIZ_ANCESTOR;
    } else {
      return LinkLine.NONE;
    }
  }
}

function toNodeLine<N>(c: Column<N>): NodeLine {
  switch (c.type) {
    case 'Ancestor':
      return NodeLine.Ancestor;
    case 'Parent':
      return NodeLine.Parent;
    default:
      return NodeLine.Blank;
  }
}

function toLinkLine<N>(c: Column<N>): LinkLine {
  switch (c.type) {
    case 'Ancestor':
      return LinkLine.VERT_ANCESTOR;
    case 'Parent':
      return LinkLine.VERT_PARENT;
    default:
      return LinkLine.NONE;
  }
}

function toPadLine<N>(c: Column<N>): PadLine {
  switch (c.type) {
    case 'Ancestor':
      return PadLine.Ancestor;
    case 'Parent':
      return PadLine.Parent;
    default:
      return PadLine.Blank;
  }
}

export class GraphRowRenderer<N> implements Renderer<N> {
  private columns = new Columns<N>();

  get activeColumns(): ReadonlyArray<Column<N>> {
    return this.columns.items;
  }

  width(node?: N, parents?: Ancestor<N>[]): number {
    let width = this.columns.length;
    let emptyColumns = 0;
    for (const col of this.columns.items) {
      if (col.type === 'Empty') {
        emptyColumns++;
      }
    }

    if (node !== undefined) {
      if (this.columns.find(node) === undefined) {
        if (emptyColumns === 0) {
          width++;
        } else {
          emptyColumns = Math.max(0, emptyColumns - 1);
        }
      }
    }

    if (parents !== undefined) {
      let unallocatedParents = 0;
      for (const p of parents) {
        if (p.type === 'Anonymous' || this.columns.find(p.id) === undefined) {
          unallocatedParents++;
        }
      }
      unallocatedParents = Math.max(0, unallocatedParents - emptyColumns);
      width += Math.max(0, unallocatedParents - 1);
    }

    return width;
  }

  reserve(node: N): void {
    if (this.columns.find(node) === undefined) {
      const index = this.columns.firstEmpty();
      if (index !== undefined) {
        this.columns.set(index, { type: 'Reserved', id: node });
      } else {
        this.columns.push({ type: 'Reserved', id: node });
      }
    }
  }

  nextRow(node: N, parents: Ancestor<N>[], glyph: string, message: string): GraphRow<N> {
    let column = this.columns.find(node);
    if (column === undefined) {
      column = this.columns.firstEmpty();
      if (column === undefined) {
        column = this.columns.newEmpty();
      }
    }
    this.columns.set(column, { type: 'Empty' });

    const mergeCount = parents.length > 1;

    const nodeLine: NodeLine[] = this.columns.items.map(toNodeLine);
    nodeLine[column] = NodeLine.Node;

    const linkLine: LinkLine[] = this.columns.items.map(toLinkLine);
    const orLinkLine = (idx: number, flags: LinkLine): void => {
      linkLine[idx] = (linkLine[idx] ?? LinkLine.NONE) | flags;
    };
    let needLinkLine = false;

    const termLine: boolean[] = this.columns.items.map(() => false);
    let needTermLine = false;

    const padLines: PadLine[] = this.columns.items.map(toPadLine);

    const parentColumns = new Map<number, Ancestor<N>>();
    for (const p of parents) {
      let found = false;
      if (p.type !== 'Anonymous') {
        const index = this.columns.find(p.id);
        if (index !== undefined) {
          const existing = this.columns.get(index);
          if (existing) {
            this.columns.set(index, merge(existing, ancestorToColumn(p)));
          }
          parentColumns.set(index, p);
          found = true;
        }
      }

      if (!found) {
        const index = this.columns.findEmpty(column);
        if (index !== undefined) {
          const existing = this.columns.get(index);
          if (existing) {
            this.columns.set(index, merge(existing, ancestorToColumn(p)));
          }
          parentColumns.set(index, p);
        } else {
          const newIndex = this.columns.length;
          parentColumns.set(newIndex, p);
          nodeLine.push(NodeLine.Blank);
          padLines.push(PadLine.Blank);
          linkLine.push(LinkLine.NONE);
          termLine.push(false);
          this.columns.push(ancestorToColumn(p));
        }
      }
    }

    for (const [i, p] of parentColumns.entries()) {
      if (p.type === 'Anonymous') {
        termLine[i] = true;
        needTermLine = true;
      }
    }

    if (parents.length === 1) {
      const parentEntry = Array.from(parentColumns.entries())[0];
      if (parentEntry) {
        const [parentColumn, parent] = parentEntry;
        if (parentColumn > column) {
          this.columns.swap(column, parentColumn);
          parentColumns.delete(parentColumn);
          parentColumns.set(column, parent);

          const wasDirect =
            ((linkLine[parentColumn] ?? LinkLine.NONE) & LinkLine.VERT_PARENT) !== 0;
          orLinkLine(column, wasDirect ? LinkLine.RIGHT_FORK_PARENT : LinkLine.RIGHT_FORK_ANCESTOR);

          for (let i = column + 1; i < parentColumn; i++) {
            orLinkLine(i, wasDirect ? LinkLine.HORIZ_PARENT : LinkLine.HORIZ_ANCESTOR);
          }

          linkLine[parentColumn] = wasDirect
            ? LinkLine.LEFT_MERGE_PARENT
            : LinkLine.LEFT_MERGE_ANCESTOR;
          needLinkLine = true;
          padLines[parentColumn] = PadLine.Blank;
        }
      }
    }

    const bounds = AncestorColumnBounds.new(parentColumns, column);
    if (bounds) {
      for (const i of bounds.range()) {
        orLinkLine(i, bounds.horizontalLine(i));
        needLinkLine = true;
      }

      if (bounds.maxParent > column) {
        orLinkLine(column, LinkLine.RIGHT_MERGE_PARENT);
        needLinkLine = true;
      } else if (bounds.maxAncestor > column) {
        orLinkLine(column, LinkLine.RIGHT_MERGE_ANCESTOR);
        needLinkLine = true;
      }

      if (bounds.minParent < column) {
        orLinkLine(column, LinkLine.LEFT_MERGE_PARENT);
        needLinkLine = true;
      } else if (bounds.minAncestor < column) {
        orLinkLine(column, LinkLine.LEFT_MERGE_ANCESTOR);
        needLinkLine = true;
      }

      for (const [i, p] of parentColumns.entries()) {
        const col = this.columns.get(i);
        if (col) {
          padLines[i] = toPadLine(col);
        }

        if (i < column) {
          orLinkLine(
            i,
            ancestorToLinkLine(p, LinkLine.RIGHT_FORK_PARENT, LinkLine.RIGHT_FORK_ANCESTOR),
          );
        } else if (i === column) {
          orLinkLine(
            i,
            LinkLine.CHILD | ancestorToLinkLine(p, LinkLine.VERT_PARENT, LinkLine.VERT_ANCESTOR),
          );
        } else {
          orLinkLine(
            i,
            ancestorToLinkLine(p, LinkLine.LEFT_FORK_PARENT, LinkLine.LEFT_FORK_ANCESTOR),
          );
        }
      }
    }

    this.columns.reset();

    return {
      node,
      glyph,
      message,
      merge: mergeCount,
      nodeLine,
      linkLine: needLinkLine ? linkLine : undefined,
      termLine: needTermLine ? termLine : undefined,
      padLines,
    };
  }
}
