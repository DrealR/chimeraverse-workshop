// Independent millimetre envelopes. Unknown dimensions always refuse a fit claim.
export const cases = {
  fit: (side, depth) => {
    if (side < 30 || side > 42 || depth < 6 || depth > 18) return 0
    // Offset in tenths of a mm from a guard's inside face to the middle of the fan.
    return (depth * 0.5 + 3) * 10
  },
  bed: (x, y) => Number(x > 0 && y > 0 && Math.max(x, y) + 2 * 5 <= 256)
}
