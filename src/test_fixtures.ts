/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export interface TestFixture {
  dag: string;
  messages: [string, string][];
  heads: string[];
  reserve: string[];
  ancestors: [string, string][];
  missing: string[];
}

export const BASIC: TestFixture = {
  dag: 'A-B-C',
  messages: [],
  heads: ['C'],
  reserve: [],
  ancestors: [],
  missing: [],
};

export const BRANCHES_AND_MERGES: TestFixture = {
  dag: `
                      T /---------------N--O---\\           T
                     / /                        \\           \\
               /----E-F-\\    /-------L--M--------P--\\     S--U---\\
            A-B-C-D------G--H--I--J--K---------------Q--R---------V--W
                                   \\--N
    `,
  messages: [],
  heads: ['W'],
  reserve: [],
  ancestors: [],
  missing: [],
};

export const OCTOPUS_BRANCH_AND_MERGE: TestFixture = {
  dag: `
                        /-----\\
                       /       \\
                      D /--C--\\ I
                     / /---D---\\ \\
                    A-B----E----H-J
                       \\---F---/ /
                        \\--G--/ F
    `,
  messages: [],
  heads: ['J'],
  reserve: [],
  ancestors: [],
  missing: [],
};

export const RESERVED_COLUMN: TestFixture = {
  dag: `
                   A-B-C-F-G----\\
                    D-E-/   \\-W  \\-X-Y-Z
    `,
  messages: [],
  heads: ['W', 'Z'],
  reserve: ['G'],
  ancestors: [],
  missing: [],
};

export const ANCESTORS: TestFixture = {
  dag: `
                   A----B-D-----E----------F-\\
                    \\-C--/       \\-W  \\-X     \\-Y-Z
    `,
  messages: [],
  heads: ['W', 'X', 'Z'],
  reserve: ['F'],
  ancestors: [
    ['C', 'A'],
    ['D', 'C'],
    ['E', 'D'],
    ['F', 'E'],
  ],
  missing: [],
};

export const SPLIT_PARENTS: TestFixture = {
  dag: `
                    /-B-\\     A-\\
                   A     D-E  B--E
                    \\-C-/     C-/
    `,
  messages: [],
  heads: ['E'],
  reserve: ['B', 'D', 'C'],
  ancestors: [
    ['E', 'A'],
    ['E', 'B'],
  ],
  missing: [],
};

export const TERMINATIONS: TestFixture = {
  dag: `
                   A-B-C  D-E-\\
                            F---I--J
                        X-D-H-/  \\-K
    `,
  messages: [],
  heads: ['C', 'J', 'K'],
  reserve: ['E'],
  ancestors: [['B', 'A']],
  missing: ['A', 'F', 'X'],
};

const LONG_MESSAGE = 'long message 1\nlong message 2\nlong message 3\n\n';
const VERY_LONG_MESSAGE =
  'very long message 1\nvery long message 2\nvery long message 3\n\n' +
  'very long message 4\nvery long message 5\nvery long message 6\n\n';

export const LONG_MESSAGES: TestFixture = {
  dag: `
                         Y-\\
                  Z-A-B-D-E-F
                       \\-C-/
    `,
  messages: [
    ['A', LONG_MESSAGE],
    ['C', LONG_MESSAGE],
    ['F', VERY_LONG_MESSAGE],
  ],
  heads: ['F'],
  reserve: [],
  ancestors: [],
  missing: ['Y', 'Z'],
};

export const ORDERS1: TestFixture = {
  dag: `
                    K
                   /|
                  F J
                 / /|
                | E I
                |/ /|
                | D H
                |/ /|
                | C G
                |/ /|
                | B Z
                |/
                A
    `,
  messages: [],
  heads: ['K'],
  reserve: [],
  ancestors: [],
  missing: [],
};

export const ORDERS2: TestFixture = {
  dag: `
                    K
                   /|
                  J F
                 / /|
                | I E
                |/ /|
                | H D
                |/ /|
                | G C
                |/ /|
                | B Z
                |/
                A
    `,
  messages: [],
  heads: ['K'],
  reserve: [],
  ancestors: [],
  missing: [],
};
