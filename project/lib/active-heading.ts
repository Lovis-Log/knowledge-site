/** Find the last heading at or above the reading line in document order.
 * Keep only the index hint. Live bounds remain valid across reflow, zoom,
 * lazy images and reverse scroll without an offset cache to invalidate.
 */
export function activeHeadingIndex(length: number, hint: number, passed: (index: number) => boolean) {
  if (!length) return -1;
  let low = 0;
  let high = length;
  if (hint >= 0 && hint < length) {
    if (hint > 0 && !passed(hint)) high = hint;
    else if (hint + 1 === length || !passed(hint + 1)) return hint;
    else low = hint + 2;
  }
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (passed(mid)) low = mid + 1;
    else high = mid;
  }
  return Math.max(0, low - 1);
}
