import { speedToTime } from "@keybr/result";
import { type Settings } from "@keybr/settings";
import { lessonProps } from "./settings.ts";

export class Target {
  readonly targetSpeed: number;
  /** Target accuracy as a fraction in the range [0, 1]. */
  readonly targetAccuracy: number;

  constructor(settings: Settings) {
    this.targetSpeed = settings.get(lessonProps.targetSpeed);
    this.targetAccuracy = settings.get(lessonProps.targetAccuracy) / 100;
  }

  confidence(timeToType: number): number;
  confidence(timeToType: null): null;
  confidence(timeToType: number | null): number | null;
  confidence(timeToType: number | null): number | null {
    if (timeToType == null) {
      return null;
    }
    if (!Number.isFinite(timeToType) || timeToType === 0) {
      throw new Error();
    }
    return speedToTime(this.targetSpeed) / timeToType;
  }

  /**
   * Returns a value which is greater than or equal to one
   * if the given accuracy meets the target accuracy.
   */
  accuracyConfidence(accuracy: number): number;
  accuracyConfidence(accuracy: null): null;
  accuracyConfidence(accuracy: number | null): number | null;
  accuracyConfidence(accuracy: number | null): number | null {
    if (accuracy == null) {
      return null;
    }
    if (this.targetAccuracy <= 0) {
      return 1;
    }
    return accuracy / this.targetAccuracy;
  }
}
