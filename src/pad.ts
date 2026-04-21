/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 * Copyright (c) 2026 Bryant Chandler (https://github.com/brychanrobot)
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export function* padLines(message: string, minCount: number): Generator<string> {
  const lines = message.split(/\r?\n/);
  // In Rust, str::lines() doesn't include the last empty string if it ends with \n.
  // JS split() might. Let's be careful.
  // Actually "a\nb\n".lines() in Rust is ["a", "b"].
  // "a\nb\n".split("\n") in JS is ["a", "b", ""].
  if (message.endsWith('\n')) {
    lines.pop();
  }

  let index = 0;
  for (const line of lines) {
    yield line;
    index++;
  }

  while (index < minCount) {
    yield '';
    index++;
  }
}
