/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * Ancestor type indication for an ancestor or parent node.
 */
export type Ancestor<N> =
  | { type: 'Ancestor'; id: N }
  | { type: 'Parent'; id: N }
  | { type: 'Anonymous' };

export const Ancestor = {
  ancestor: <N>(id: N): Ancestor<N> => ({ type: 'Ancestor', id }),
  parent: <N>(id: N): Ancestor<N> => ({ type: 'Parent', id }),
  anonymous: <N>(): Ancestor<N> => ({ type: 'Anonymous' }),
};

/**
 * A column in the node row.
 */
export enum NodeLine {
  Blank = 'Blank',
  Ancestor = 'Ancestor',
  Parent = 'Parent',
  Node = 'Node',
}

/**
 * A column in a padding row.
 */
export enum PadLine {
  Blank = 'Blank',
  Ancestor = 'Ancestor',
  Parent = 'Parent',
}

/**
 * A column in a linking row.
 */
export enum LinkLine {
  NONE = 0,
  /** This cell contains a horizontal line that connects to a parent. */
  HORIZ_PARENT = 1 << 0,
  /** This cell contains a horizontal line that connects to an ancestor. */
  HORIZ_ANCESTOR = 1 << 1,
  /** The descendent of this cell is connected to the parent. */
  VERT_PARENT = 1 << 2,
  /** The descendent of this cell is connected to an ancestor. */
  VERT_ANCESTOR = 1 << 3,
  /** The parent of this cell is linked in this link row and the child is to the left. */
  LEFT_FORK_PARENT = 1 << 4,
  /** The ancestor of this cell is linked in this link row and the child is to the left. */
  LEFT_FORK_ANCESTOR = 1 << 5,
  /** The parent of this cell is linked in this link row and the child is to the right. */
  RIGHT_FORK_PARENT = 1 << 6,
  /** The ancestor of this cell is linked in this link row and the child is to the right. */
  RIGHT_FORK_ANCESTOR = 1 << 7,
  /** The child of this cell is linked to parents on the left. */
  LEFT_MERGE_PARENT = 1 << 8,
  /** The child of this cell is linked to ancestors on the left. */
  LEFT_MERGE_ANCESTOR = 1 << 9,
  /** The child of this cell is linked to parents on the right. */
  RIGHT_MERGE_PARENT = 1 << 10,
  /** The child of this cell is linked to ancestors on the right. */
  RIGHT_MERGE_ANCESTOR = 1 << 11,
  /** The target node of this link line is the child of this column. */
  CHILD = 1 << 12,
}

export const LinkLineUtils = {
  HORIZONTAL: LinkLine.HORIZ_PARENT | LinkLine.HORIZ_ANCESTOR,
  VERTICAL: LinkLine.VERT_PARENT | LinkLine.VERT_ANCESTOR,
  LEFT_FORK: LinkLine.LEFT_FORK_PARENT | LinkLine.LEFT_FORK_ANCESTOR,
  RIGHT_FORK: LinkLine.RIGHT_FORK_PARENT | LinkLine.RIGHT_FORK_ANCESTOR,
  LEFT_MERGE: LinkLine.LEFT_MERGE_PARENT | LinkLine.LEFT_MERGE_ANCESTOR,
  RIGHT_MERGE: LinkLine.RIGHT_MERGE_PARENT | LinkLine.RIGHT_MERGE_ANCESTOR,
  ANY_MERGE:
    LinkLine.LEFT_MERGE_PARENT |
    LinkLine.LEFT_MERGE_ANCESTOR |
    LinkLine.RIGHT_MERGE_PARENT |
    LinkLine.RIGHT_MERGE_ANCESTOR,
  ANY_FORK:
    LinkLine.LEFT_FORK_PARENT |
    LinkLine.LEFT_FORK_ANCESTOR |
    LinkLine.RIGHT_FORK_PARENT |
    LinkLine.RIGHT_FORK_ANCESTOR,
  ANY_FORK_OR_MERGE:
    LinkLine.LEFT_FORK_PARENT |
    LinkLine.LEFT_FORK_ANCESTOR |
    LinkLine.RIGHT_FORK_PARENT |
    LinkLine.RIGHT_FORK_ANCESTOR |
    LinkLine.LEFT_MERGE_PARENT |
    LinkLine.LEFT_MERGE_ANCESTOR |
    LinkLine.RIGHT_MERGE_PARENT |
    LinkLine.RIGHT_MERGE_ANCESTOR,
};

/**
 * An output graph row.
 */
export interface GraphRow<N> {
  node: N;
  glyph: string;
  message: string;
  merge: boolean;
  nodeLine: NodeLine[];
  linkLine?: LinkLine[] | undefined;
  termLine?: boolean[] | undefined;
  padLines: PadLine[];
}

export interface OutputRendererOptions {
  minRowHeight: number;
}

export interface Renderer<N, T = GraphRow<N>> {
  width(newNode?: N, newParents?: Ancestor<N>[]): number;
  reserve(node: N): void;
  nextRow(node: N, parents: Ancestor<N>[], glyph: string, message: string): T;
}
