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
export declare function calculateStdDev(values: readonly number[]): number;
