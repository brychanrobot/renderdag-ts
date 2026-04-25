/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { describe, expect, it } from 'vitest';
import { padLines } from './pad.js';

describe('padLines', () => {
  it('should pad lines correctly', () => {
    const s = 'a\nb\n';

    // minCount 0, 1, 2
    for (let i = 0; i <= 2; i++) {
      const p = Array.from(padLines(s, i));
      expect(p).toEqual(['a', 'b']);
    }

    // minCount 3
    const p3 = Array.from(padLines(s, 3));
    expect(p3).toEqual(['a', 'b', '']);

    // minCount 5
    const p5 = Array.from(padLines(s, 5));
    expect(p5).toEqual(['a', 'b', '', '', '']);
  });
});
