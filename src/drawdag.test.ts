/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { describe, expect, it } from 'vitest';
import { parseDrawDag } from './drawdag.js';
import * as fixtures from './test_fixtures.js';

describe('parseDrawDag', () => {
  it('should parse basic dag', () => {
    const edges = parseDrawDag('A-B-C');
    expect(edges.get('C')).toContain('B');
    expect(edges.get('B')).toContain('A');
  });

  it('should parse LONG_MESSAGES dag', () => {
    const edges = parseDrawDag(fixtures.LONG_MESSAGES.dag);
    // Z-A-B-D-E-F
    expect(edges.get('F')).toContain('E');
    expect(edges.get('E')).toContain('D');
    expect(edges.get('D')).toContain('B');
    expect(edges.get('B')).toContain('A');
    expect(edges.get('A')).toContain('Z');
  });
});
