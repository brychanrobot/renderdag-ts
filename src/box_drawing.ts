/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { padLines } from './pad.js';
import {
  type Ancestor,
  type GraphRow,
  LinkLine,
  LinkLineUtils,
  NodeLine,
  type OutputRendererOptions,
  PadLine,
  type Renderer,
} from './types.js';

enum Glyph {
  SPACE = 0,
  HORIZONTAL = 1,
  PARENT = 2,
  ANCESTOR = 3,
  MERGE_LEFT = 4,
  MERGE_RIGHT = 5,
  MERGE_BOTH = 6,
  FORK_LEFT = 7,
  FORK_RIGHT = 8,
  FORK_BOTH = 9,
  JOIN_LEFT = 10,
  JOIN_RIGHT = 11,
  JOIN_BOTH = 12,
  TERMINATION = 13,
  COUNT = 14,
}

const SQUARE_GLYPHS: string[] = [
  '  ',
  '──',
  '│ ',
  '· ',
  '┘ ',
  '└─',
  '┴─',
  '┐ ',
  '┌─',
  '┬─',
  '┤ ',
  '├─',
  '┼─',
  '~ ',
];

const CURVED_GLYPHS: string[] = [
  '  ',
  '──',
  '│ ',
  '╷ ',
  '╯ ',
  '╰─',
  '┴─',
  '╮ ',
  '╭─',
  '┬─',
  '┤ ',
  '├─',
  '┼─',
  '~ ',
];

const DEC_GLYPHS: string[] = [
  '  ',
  '\x1B(0qq\x1B(B',
  '\x1B(0x \x1B(B',
  '\x1B(0~ \x1B(B',
  '\x1B(0j \x1B(B',
  '\x1B(0mq\x1B(B',
  '\x1B(0vq\x1B(B',
  '\x1B(0k \x1B(B',
  '\x1B(0lq\x1B(B',
  '\x1B(0wq\x1B(B',
  '\x1B(0u \x1B(B',
  '\x1B(0tq\x1B(B',
  '\x1B(0nq\x1B(B',
  '~ ',
];

function padLineToGlyph(pl: PadLine): Glyph {
  switch (pl) {
    case PadLine.Parent:
      return Glyph.PARENT;
    case PadLine.Ancestor:
      return Glyph.ANCESTOR;
    case PadLine.Blank:
      return Glyph.SPACE;
  }
}

export class BoxDrawingRenderer<N> implements Renderer<N, string> {
  private extraPadLine: string | null = null;
  private glyphs: string[] = CURVED_GLYPHS;

  constructor(
    private inner: Renderer<N, GraphRow<N>>,
    private options: OutputRendererOptions = { minRowHeight: 2 },
  ) {}

  withSquareGlyphs(): this {
    this.glyphs = SQUARE_GLYPHS;
    return this;
  }

  withDecGraphicsGlyphs(): this {
    this.glyphs = DEC_GLYPHS;
    return this;
  }

  width(node?: N, parents?: Ancestor<N>[]): number {
    return this.inner.width(node, parents) * 2 + 1;
  }

  reserve(node: N): void {
    this.inner.reserve(node);
  }

  nextRow(node: N, parents: Ancestor<N>[], glyph: string, message: string): string {
    const line = this.inner.nextRow(node, parents, glyph, message);
    let out = '';
    const messageLines = padLines(line.message.toString(), this.options.minRowHeight);
    let needExtraPadLine = false;

    if (this.extraPadLine !== null) {
      out += this.extraPadLine.trimEnd() + '\n';
      this.extraPadLine = null;
    }

    let nodeLineStr = '';
    for (const entry of line.nodeLine) {
      switch (entry) {
        case NodeLine.Node:
          nodeLineStr += line.glyph + ' ';
          break;
        case NodeLine.Parent:
          nodeLineStr += this.glyphs[Glyph.PARENT];
          break;
        case NodeLine.Ancestor:
          nodeLineStr += this.glyphs[Glyph.ANCESTOR];
          break;
        case NodeLine.Blank:
          nodeLineStr += this.glyphs[Glyph.SPACE];
          break;
      }
    }

    const firstMsg = messageLines.next();
    if (!firstMsg.done && firstMsg.value !== undefined) {
      nodeLineStr += ' ' + firstMsg.value;
    }
    out += nodeLineStr.trimEnd() + '\n';

    if (line.linkLine) {
      let linkLineStr = '';
      for (const cur of line.linkLine) {
        if ((cur & LinkLineUtils.HORIZONTAL) !== 0) {
          if ((cur & LinkLine.CHILD) !== 0) {
            linkLineStr += this.glyphs[Glyph.JOIN_BOTH];
          } else if (
            (cur & LinkLineUtils.ANY_FORK) !== 0 &&
            (cur & LinkLineUtils.ANY_MERGE) !== 0
          ) {
            linkLineStr += this.glyphs[Glyph.JOIN_BOTH];
          } else if (
            (cur & LinkLineUtils.ANY_FORK) !== 0 &&
            (cur & LinkLine.VERT_PARENT) !== 0 &&
            !line.merge
          ) {
            linkLineStr += this.glyphs[Glyph.JOIN_BOTH];
          } else if ((cur & LinkLineUtils.ANY_FORK) !== 0) {
            linkLineStr += this.glyphs[Glyph.FORK_BOTH];
          } else if ((cur & LinkLineUtils.ANY_MERGE) !== 0) {
            linkLineStr += this.glyphs[Glyph.MERGE_BOTH];
          } else {
            linkLineStr += this.glyphs[Glyph.HORIZONTAL];
          }
        } else if ((cur & LinkLine.VERT_PARENT) !== 0 && !line.merge) {
          // const left = (cur & (LinkLine.LEFT_MERGE_PARENT | LinkLine.LEFT_FORK_PARENT)) !== 0; // Simplified check
          // const right = (cur & (LinkLine.RIGHT_MERGE_PARENT | LinkLine.RIGHT_FORK_PARENT)) !== 0;
          const leftAny = (cur & (LinkLineUtils.LEFT_MERGE | LinkLineUtils.LEFT_FORK)) !== 0;
          const rightAny = (cur & (LinkLineUtils.RIGHT_MERGE | LinkLineUtils.RIGHT_FORK)) !== 0;

          switch (true) {
            case leftAny && rightAny:
              linkLineStr += this.glyphs[Glyph.JOIN_BOTH];
              break;
            case leftAny:
              linkLineStr += this.glyphs[Glyph.JOIN_LEFT];
              break;
            case rightAny:
              linkLineStr += this.glyphs[Glyph.JOIN_RIGHT];
              break;
            default:
              linkLineStr += this.glyphs[Glyph.PARENT];
              break;
          }
        } else if (
          (cur & (LinkLine.VERT_PARENT | LinkLine.VERT_ANCESTOR)) !== 0 &&
          (cur & (LinkLineUtils.LEFT_FORK | LinkLineUtils.RIGHT_FORK)) === 0
        ) {
          const left = (cur & LinkLineUtils.LEFT_MERGE) !== 0;
          const right = (cur & LinkLineUtils.RIGHT_MERGE) !== 0;
          switch (true) {
            case left && right:
              linkLineStr += this.glyphs[Glyph.JOIN_BOTH];
              break;
            case left:
              linkLineStr += this.glyphs[Glyph.JOIN_LEFT];
              break;
            case right:
              linkLineStr += this.glyphs[Glyph.JOIN_RIGHT];
              break;
            default:
              if ((cur & LinkLine.VERT_ANCESTOR) !== 0) {
                linkLineStr += this.glyphs[Glyph.ANCESTOR];
              } else {
                linkLineStr += this.glyphs[Glyph.PARENT];
              }
              break;
          }
        } else if (
          (cur & LinkLineUtils.LEFT_FORK) !== 0 &&
          (cur & (LinkLineUtils.LEFT_MERGE | LinkLine.CHILD)) !== 0
        ) {
          linkLineStr += this.glyphs[Glyph.JOIN_LEFT];
        } else if (
          (cur & LinkLineUtils.RIGHT_FORK) !== 0 &&
          (cur & (LinkLineUtils.RIGHT_MERGE | LinkLine.CHILD)) !== 0
        ) {
          linkLineStr += this.glyphs[Glyph.JOIN_RIGHT];
        } else if (
          (cur & LinkLineUtils.LEFT_MERGE) !== 0 &&
          (cur & LinkLineUtils.RIGHT_MERGE) !== 0
        ) {
          linkLineStr += this.glyphs[Glyph.MERGE_BOTH];
        } else if (
          (cur & LinkLineUtils.LEFT_FORK) !== 0 &&
          (cur & LinkLineUtils.RIGHT_FORK) !== 0
        ) {
          linkLineStr += this.glyphs[Glyph.FORK_BOTH];
        } else if ((cur & LinkLineUtils.LEFT_FORK) !== 0) {
          linkLineStr += this.glyphs[Glyph.FORK_LEFT];
        } else if ((cur & LinkLineUtils.LEFT_MERGE) !== 0) {
          linkLineStr += this.glyphs[Glyph.MERGE_LEFT];
        } else if ((cur & LinkLineUtils.RIGHT_FORK) !== 0) {
          linkLineStr += this.glyphs[Glyph.FORK_RIGHT];
        } else if ((cur & LinkLineUtils.RIGHT_MERGE) !== 0) {
          linkLineStr += this.glyphs[Glyph.MERGE_RIGHT];
        } else {
          linkLineStr += this.glyphs[Glyph.SPACE];
        }
      }

      const nextMsg = messageLines.next();
      if (!nextMsg.done && nextMsg.value !== undefined) {
        linkLineStr += ' ' + nextMsg.value;
      }
      out += linkLineStr.trimEnd() + '\n';
    }

    if (line.termLine) {
      const termStrs = [this.glyphs[Glyph.PARENT], this.glyphs[Glyph.TERMINATION]];
      for (const termStr of termStrs) {
        let termLineStr = '';
        for (let i = 0; i < line.termLine.length; i++) {
          if (line.termLine[i]) {
            termLineStr += termStr;
          } else {
            const pl = line.padLines[i];
            termLineStr += this.glyphs[padLineToGlyph(pl ?? PadLine.Blank)];
          }
        }
        const nextMsg = messageLines.next();
        if (!nextMsg.done && nextMsg.value !== undefined) {
          termLineStr += ' ' + nextMsg.value;
        }
        out += termLineStr.trimEnd() + '\n';
      }
      needExtraPadLine = true;
    }

    let basePadLine = '';
    for (const entry of line.padLines) {
      basePadLine += this.glyphs[padLineToGlyph(entry)];
    }

    for (const msg of messageLines) {
      let padLineStr = basePadLine;
      padLineStr += ' ' + msg;
      out += padLineStr.trimEnd() + '\n';
      needExtraPadLine = false;
    }

    if (needExtraPadLine) {
      this.extraPadLine = basePadLine;
    }

    return out;
  }
}
