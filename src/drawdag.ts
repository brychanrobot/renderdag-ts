/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

type Direction = 'BottomTop' | 'LeftRight';

function strSucc(s: string): string {
  if (s.length === 0) return 'a';
  const chars = Array.from(s);
  let i = chars.length - 1;
  while (i >= 0) {
    const c = chars[i];
    if (c === undefined) break;
    if (c === 'z') {
      chars[i] = 'a';
      i--;
    } else if (c === 'Z') {
      chars[i] = 'A';
      i--;
    } else if (c === '9') {
      chars[i] = '0';
      i--;
    } else {
      chars[i] = String.fromCharCode(c.charCodeAt(0) + 1);
      return chars.join('');
    }
  }
  return `a${chars.join('')}`;
}

/**
 * Port of drawdag::parse from Rust.
 */
export function parseDrawDag(text: string): Map<string, Set<string>> {
  const lines = text.split(/\r?\n/).map((line) => Array.from(line));
  const direction: Direction = text.includes('|') || text.includes(':') ? 'BottomTop' : 'LeftRight';

  const get = (y: number, x: number): string => {
    if (y < 0 || x < 0 || y >= lines.length) return ' ';
    const line = lines[y];
    if (!line || x >= line.length) return ' ';
    return line[x] ?? ' ';
  };

  const isName = (ch: string, dir: Direction): boolean => {
    if (ch === '.' && dir === 'BottomTop') return true;
    return /^[a-zA-Z0-9]$/.test(ch) || ',()_\'"'.includes(ch);
  };

  const getName = (y: number, x: number): string => {
    let left = '';
    for (let i = x - 1; i >= 0; i--) {
      const ch = get(y, i);
      if (isName(ch, direction)) left = ch + left;
      else break;
    }
    let right = '';
    for (let i = x; i < 1000; i++) {
      const ch = get(y, i);
      if (isName(ch, direction)) right += ch;
      else break;
    }
    return left + right;
  };

  const edges = new Map<string, Set<string>>();

  interface State {
    y: number;
    x: number;
    expected: string;
    isRange: boolean;
  }

  const getParents = (startY: number, startX: number): { parent: string; isRange: boolean }[] => {
    const parents: { parent: string; isRange: boolean }[] = [];
    const visited = new Set<string>();
    const toVisit: State[] =
      direction === 'BottomTop'
        ? [
            { y: startY + 1, x: startX - 1, expected: '/', isRange: false },
            { y: startY + 1, x: startX, expected: '|:', isRange: false },
            { y: startY + 1, x: startX + 1, expected: '\\\\', isRange: false },
          ]
        : [
            { y: startY - 1, x: startX - 1, expected: '\\\\', isRange: false },
            { y: startY, x: startX - 1, expected: '-.', isRange: false },
            { y: startY + 1, x: startX - 1, expected: '/', isRange: false },
          ];

    const queue = toVisit.filter((s) => s.expected.includes(get(s.y, s.x)));

    while (queue.length > 0) {
      const state = queue.pop();
      if (!state) break;
      const key = `${state.y},${state.x},${state.expected},${state.isRange}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const y = state.y;
      const x = state.x;
      const ch = get(y, x);
      if (isName(ch, direction) && state.expected.includes('t')) {
        parents.push({ parent: getName(y, x), isRange: state.isRange });
        continue;
      }

      if (!state.expected.includes(ch)) continue;

      const isRange = state.isRange || ch === ':' || ch === '.';

      if (direction === 'BottomTop') {
        if (ch === '|' || ch === ':') {
          queue.push({ y: y + 1, x: x - 1, expected: '/', isRange });
          queue.push({ y: y + 1, x: x, expected: ':|/\\\\t', isRange });
          queue.push({ y: y + 1, x: x + 1, expected: '\\\\', isRange });
        } else if (ch === '\\') {
          queue.push({ y: y + 1, x: x + 1, expected: ':|\\\\t', isRange });
          queue.push({ y: y + 1, x: x, expected: ':|t', isRange });
        } else if (ch === '/') {
          queue.push({ y: y + 1, x: x - 1, expected: ':|/t', isRange });
          queue.push({ y: y + 1, x: x, expected: ':|t', isRange });
        }
      } else {
        if (ch === '-' || ch === '.') {
          queue.push({ y: y - 1, x: x - 1, expected: '\\\\', isRange });
          queue.push({ y: y, x: x - 1, expected: '.-/\\\\t', isRange });
          queue.push({ y: y + 1, x: x - 1, expected: '/', isRange });
        } else if (ch === '\\') {
          queue.push({ y: y - 1, x: x - 1, expected: '.-\\\\t', isRange });
          queue.push({ y: y, x: x - 1, expected: '.-t', isRange });
        } else if (ch === '/') {
          queue.push({ y: y + 1, x: x - 1, expected: '.-/t', isRange });
          queue.push({ y: y, x: x - 1, expected: '.-t', isRange });
        }
      }
    }

    return parents;
  };

  for (let y = 0; y < lines.length; y++) {
    const line = lines[y];
    if (!line) continue;
    for (let x = 0; x < line.length; x++) {
      const ch = get(y, x);
      if (isName(ch, direction)) {
        const name = getName(y, x);
        let nameEdges = edges.get(name);
        if (!nameEdges) {
          nameEdges = new Set();
          edges.set(name, nameEdges);
        }
        for (const { parent, isRange } of getParents(y, x)) {
          if (!isRange) {
            nameEdges.add(parent);
          } else {
            let current = parent;
            while (true) {
              const next = strSucc(current);
              let nextEdges = edges.get(next);
              if (!nextEdges) {
                nextEdges = new Set();
                edges.set(next, nextEdges);
              }
              nextEdges.add(current);
              if (next === name) break;
              current = next;
            }
          }
        }
      }
    }
  }

  return edges;
}

/**
 * A DAG parsed from an ASCII diagram.
 */
export class MiniDag {
  public parents: Map<string, Set<string>>;
  public revToName: string[] = [];
  public nameToRev: Map<string, number> = new Map();

  constructor(text: string) {
    this.parents = parseDrawDag(text);
  }

  assignRev(name: string) {
    if (this.nameToRev.has(name)) return;

    // Using explicit alphabetical sorting of parent arrays during traversal
    // to strictly mirror the behavior of the BTreeMap traversal in the Rust reference
    const pNames = this.parentNames(name);

    for (const parent of pNames) {
      this.assignRev(parent);
    }

    this.nameToRev.set(name, this.revToName.length);
    this.revToName.push(name);
  }

  all(): string[] {
    return [...this.revToName].reverse();
  }

  parentNames(node: string): string[] {
    const parents = this.parents.get(node);
    if (!parents) return [];
    return Array.from(parents).sort();
  }
}
