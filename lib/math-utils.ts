/**
 * Shared pure mathematical helper functions.
 *
 * @remarks
 * Kept free of framework or UI dependencies to respect architecture boundaries.
 */

/**
 * Calculates the population standard deviation of a numeric array.
 *
 * @param values - Input numeric values.
 * @returns Standard deviation, or `0` when `values` is empty.
 * @internal
 */
export function calculateStdDev(values: readonly number[]): number {
  const count = values.length
  if (count === 0) return 0

  const sum = values.reduce((acc, v) => acc + v, 0)
  const mean = sum / count
  const varianceSum = values.reduce((acc, v) => acc + (v - mean) ** 2, 0)
  return Math.sqrt(varianceSum / count)
}
