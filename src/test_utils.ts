/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MiniDag } from './drawdag.js';
import type { Ancestor, Renderer } from './index.js';
import type { TestFixture } from './test_fixtures.js';
import { Ancestor as AncestorFactory } from './types.js';

export function renderString(
  fixture: TestFixture,
  renderer: Renderer<string, string>,
  order?: string[],
): string {
  const { messages, reserve, ancestors: ancestorEdges } = fixture;

  const dag = new MiniDag(fixture.dag);

  // 1. Handle ancestors (specifically Anonymous, which clears parents, or named parents which add/replace an edge)
  if (fixture.ancestors) {
    for (const [node, parent] of fixture.ancestors) {
      if (parent === 'Anonymous') {
        dag.parents.set(node, new Set());
      } else {
        let nodeParents = dag.parents.get(node);
        if (!nodeParents) {
          nodeParents = new Set();
          dag.parents.set(node, nodeParents);
        }
        nodeParents.add(parent);
      }
    }
  }

  // Create a copy of edges for traversal to remove missing nodes without affecting rendering
  const traversalEdges = new Map<string, Set<string>>();
  for (const [node, parents] of dag.parents.entries()) {
    traversalEdges.set(node, new Set(parents));
  }

  // 2. Remove missing nodes from traversal edges
  const missingSet = new Set(fixture.missing || []);
  for (const parents of traversalEdges.values()) {
    for (const p of parents) {
      if (missingSet.has(p)) {
        parents.delete(p);
      }
    }
  }

  // 3. Compute heads dynamically (nodes not present in any parent set)
  const allParents = new Set<string>();
  for (const parents of traversalEdges.values()) {
    for (const p of parents) {
      allParents.add(p);
    }
  }
  const computedHeads = Array.from(traversalEdges.keys()).filter((n) => !allParents.has(n));
  computedHeads.sort();

  // Helper to assign revs using traversalEdges
  const assignRev = (name: string) => {
    if (dag.nameToRev.has(name)) return;
    const parents = traversalEdges.get(name);
    if (parents) {
      const pNames = Array.from(parents).sort();
      for (const parent of pNames) {
        assignRev(parent);
      }
    }
    dag.nameToRev.set(name, dag.revToName.length);
    dag.revToName.push(name);
  };

  // 4. Assign revs for heads
  for (const head of computedHeads) {
    assignRev(head);
  }

  // 5. Assign revs for missing nodes
  if (fixture.missing) {
    for (const missing of fixture.missing) {
      assignRev(missing);
    }
  }

  const ancestorSet = new Set(ancestorEdges.map(([n, p]) => `${n}:${p}`));

  reserve.forEach((s) => {
    renderer.reserve(s);
  });

  const messageMap = new Map(messages);

  const iter = order || dag.all();

  let out = '';
  for (const node of iter) {
    if (missingSet.has(node)) {
      continue;
    }
    const parents = dag.parentNames(node).map((parent): Ancestor<string> => {
      if (missingSet.has(parent)) {
        return AncestorFactory.anonymous<string>();
      } else if (ancestorSet.has(`${node}:${parent}`)) {
        return AncestorFactory.ancestor(parent);
      } else {
        return AncestorFactory.parent(parent);
      }
    });

    const name = node;
    const msg = messageMap.has(name) ? `${name}\n${messageMap.get(name)}` : name;

    // Check width (optional validation)
    // const width = renderer.width(node, parents);

    const row = renderer.nextRow(node, parents, 'o', msg);
    out += row;
  }

  return (
    '\n' +
    out
      .trimEnd()
      .split(/\r?\n/)
      .map((l) => `            ${l}`)
      .join('\n')
  );
}
