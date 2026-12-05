import { type KeySample } from "@keybr/result";

/** The number of the most recent lessons used to compute key accuracy. */
export const accuracyWindowSize = 10;

/** The minimal number of key presses required to trust key accuracy. */
export const minAccuracyKeyPresses = 20;

export type KeyAccuracy = {
  /** The accuracy over the most recent lessons, or null if not calibrated. */
  readonly accuracy: number | null;
  /** The best accuracy ever reached over a window of lessons. */
  readonly bestAccuracy: number | null;
};

/**
 * Computes per-key accuracy from key samples using a sliding window
 * over the most recent lessons. Each sample contains the total number
 * of key presses (`hitCount`) and the number of typos (`missCount`).
 */
export function keyAccuracy(
  samples: readonly KeySample[],
  windowSize = accuracyWindowSize,
  minKeyPresses = minAccuracyKeyPresses,
): KeyAccuracy {
  let accuracy: number | null = null;
  let bestAccuracy: number | null = null;
  let hitSum = 0;
  let missSum = 0;
  for (let i = 0; i < samples.length; i++) {
    hitSum += samples[i].hitCount;
    missSum += samples[i].missCount;
    if (i >= windowSize) {
      hitSum -= samples[i - windowSize].hitCount;
      missSum -= samples[i - windowSize].missCount;
    }
    if (hitSum >= minKeyPresses) {
      accuracy = Math.max(0, hitSum - missSum) / hitSum;
      bestAccuracy = Math.max(bestAccuracy ?? 0, accuracy);
    } else {
      accuracy = null;
    }
  }
  return { accuracy, bestAccuracy };
}
