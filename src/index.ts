/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export * from './types.js';
export * from './render.js';
export * from './box_drawing.js';
export * from './svg_layout.js';

import { GraphRowRenderer } from './render.js';
import { BoxDrawingRenderer } from './box_drawing.js';
import type { GraphRow, Renderer, OutputRendererOptions } from './types.js';

export class OutputRendererBuilder<N, R extends Renderer<N, GraphRow<N>>> {
  private options: OutputRendererOptions = { minRowHeight: 2 };

  constructor(private inner: R) {}

  static new<N>(inner: GraphRowRenderer<N>): OutputRendererBuilder<N, GraphRowRenderer<N>> {
    return new OutputRendererBuilder(inner);
  }

  withMinRowHeight(minRowHeight: number): this {
    this.options.minRowHeight = minRowHeight;
    return this;
  }

  buildBoxDrawing(): BoxDrawingRenderer<N> {
    return new BoxDrawingRenderer(this.inner, this.options);
  }
}

// Add output() to GraphRowRenderer for convenience
declare module './render.js' {
  interface GraphRowRenderer<N> {
    output(): OutputRendererBuilder<N, GraphRowRenderer<N>>;
  }
}

GraphRowRenderer.prototype.output = function <N>(this: GraphRowRenderer<N>) {
  return new OutputRendererBuilder(this);
};
