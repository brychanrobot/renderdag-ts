# renderdag-ts

A TypeScript port of the `renderdag` library from Sapling (EdenSCM).

> [!NOTE]
> This is a TypeScript port of the original Rust implementation found in the [Sapling repository](https://github.com/facebook/sapling/tree/main/eden/scm/lib/renderdag).
> The original code is Copyright (c) Meta Platforms, Inc. and affiliates.

## Overview

`renderdag-ts` is a zero-dependency library for rendering Directed Acyclic Graphs (DAGs) into Unicode box-drawing output or structured row data, similar to `git log --graph`.

## Installation

```bash
pnpm add renderdag-ts
# or
npm install renderdag-ts
```

## Usage

### Unicode box-drawing output

```typescript
import { Ancestor, GraphRowRenderer } from 'renderdag-ts';

const box = new GraphRowRenderer<string>().output().buildBoxDrawing();

let out = '';
out += box.nextRow('C', [Ancestor.parent('B')], 'o', 'Commit C');
out += box.nextRow('B', [Ancestor.parent('A')], 'o', 'Commit B');
out += box.nextRow('A', [], 'o', 'Commit A');

console.log(out);
// o  Commit C
// │
// o  Commit B
// │
// o  Commit A
```

### Structured `GraphRow` output (for custom / SVG rendering)

```typescript
import { Ancestor, GraphRowRenderer } from 'renderdag-ts';

const renderer = new GraphRowRenderer<string>();

const rows = [
  renderer.nextRow('C', [Ancestor.parent('B')], 'o', 'Commit C'),
  renderer.nextRow('B', [Ancestor.parent('A')], 'o', 'Commit B'),
  renderer.nextRow('A', [], 'o', 'Commit A'),
];
// Each row contains nodeLine, linkLine, termLine, padLines, glyph, merge, and message.
```

## License

MIT
