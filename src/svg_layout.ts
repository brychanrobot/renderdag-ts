/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LinkLine, LinkLineUtils, NodeLine, PadLine, type GraphRow } from './types.js';

export interface SvgLayoutRow<N> {
  node: N;
  glyph: string;
  message: string;
  merge: boolean;
  /** X-coordinate of the node (column index) */
  nodeX: number;
  /** Y-coordinate of the row (row index) */
  nodeY: number;
  /** Active swimlanes in this row (vertical lines) */
  lanes: { x: number; type: 'Parent' | 'Ancestor' }[];
  /** Connections between columns in this row (forks, merges, horizontal lines) */
  links: SvgLink[];
  /** Terminating lines */
  terminations: number[];
}

export type SvgLink =
  | { type: 'horizontal'; xStart: number; xEnd: number; style: 'Parent' | 'Ancestor' }
  | { type: 'fork'; xSource: number; xTarget: number; style: 'Parent' | 'Ancestor' }
  | { type: 'merge'; xSource: number; xTarget: number; style: 'Parent' | 'Ancestor' }
  | { type: 'vertical'; x: number; style: 'Parent' | 'Ancestor' };

export function computeSvgLayout<N>(rows: GraphRow<N>[]): SvgLayoutRow<N>[] {
  return rows.map((row, y) => {
    const lanes: { x: number; type: 'Parent' | 'Ancestor' }[] = [];
    const links: SvgLink[] = [];
    const terminations: number[] = [];

    let nodeX = -1;
    row.nodeLine.forEach((nl, x) => {
      if (nl === NodeLine.Node) nodeX = x;
    });

    // Extract vertical lanes from nodeLine and padLines
    row.nodeLine.forEach((nl, x) => {
      if (nl === NodeLine.Parent) lanes.push({ x, type: 'Parent' });
      else if (nl === NodeLine.Ancestor) lanes.push({ x, type: 'Ancestor' });
    });

    if (row.linkLine) {
      const anyHorizontal = row.linkLine.some((l) => (l & LinkLineUtils.HORIZONTAL) !== 0);

      row.linkLine.forEach((l, x) => {
        const isParent =
          (l &
            (LinkLine.HORIZ_PARENT |
              LinkLine.VERT_PARENT |
              LinkLine.LEFT_FORK_PARENT |
              LinkLine.RIGHT_FORK_PARENT |
              LinkLine.LEFT_MERGE_PARENT |
              LinkLine.RIGHT_MERGE_PARENT)) !==
          0;
        const style = isParent ? 'Parent' : 'Ancestor';

        if ((l & LinkLineUtils.VERTICAL) !== 0) {
          links.push({ type: 'vertical', x, style });
        }

        if ((l & LinkLineUtils.LEFT_FORK) !== 0) {
          links.push({ type: 'fork', xSource: x, xTarget: nodeX, style });
        }
        if ((l & LinkLineUtils.RIGHT_FORK) !== 0) {
          links.push({ type: 'fork', xSource: x, xTarget: nodeX, style });
        }
        if ((l & LinkLineUtils.LEFT_MERGE) !== 0) {
          links.push({ type: 'merge', xSource: nodeX, xTarget: x, style });
        }
        if ((l & LinkLineUtils.RIGHT_MERGE) !== 0) {
          links.push({ type: 'merge', xSource: nodeX, xTarget: x, style });
        }

        // Horizontal lines usually span between columns
        if ((l & LinkLineUtils.HORIZONTAL) !== 0) {
          // Find the bounds of this horizontal segment if possible,
          // or just mark this column as having a horizontal component.
          // The original logic uses AncestorColumnBounds which we might want to expose more clearly.
        }
      });
    }

    if (row.termLine) {
      row.termLine.forEach((t, x) => {
        if (t) terminations.push(x);
      });
    }

    return {
      node: row.node,
      glyph: row.glyph,
      message: row.message,
      merge: row.merge,
      nodeX,
      nodeY: y,
      lanes,
      links,
      terminations,
    };
  });
}
