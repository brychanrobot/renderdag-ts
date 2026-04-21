# renderdag-ts

A TypeScript port of the `renderdag` library from Sapling (EdenSCM).

> [!NOTE]
> This is a TypeScript port of the original Rust implementation found in the [Sapling repository](https://github.com/facebook/sapling/tree/main/eden/scm/lib/renderdag).
> The original code is Copyright (c) Meta Platforms, Inc. and affiliates.

## Overview

`renderdag` is a library for rendering Directed Acyclic Graphs (DAGs) in a terminal-friendly way, similar to `git log --graph`.

## Usage

```typescript
import { GraphRowRenderer, Ancestor, computeSvgLayout } from 'renderdag-ts';

const renderer = new GraphRowRenderer<string>();

// Render rows one by one
const row1 = renderer.nextRow('C', [Ancestor.parent('B')], 'o', 'Commit C');
const row2 = renderer.nextRow('B', [Ancestor.parent('A')], 'o', 'Commit B');
const row3 = renderer.nextRow('A', [], 'o', 'Commit A');

const rows = [row1, row2, row3];

// Get structured layout for SVG rendering
const layout = computeSvgLayout(rows);

// Or render to ASCII
const asciiRenderer = renderer.output().buildAscii();
// (Note: ASCII rendering state is managed by the renderer instance)
```

## License

MIT
