import { type Letter } from "@keybr/phonetic-model";
import { type KeyStats, type KeyStatsMap, speedToTime } from "@keybr/result";
import { type Settings } from "@keybr/settings";
import { type LessonKeys } from "./key.ts";
import { Target } from "./target.ts";

export function fakeKeyStatsMap(
  settings: Settings,
  items: [
    letter: Letter,
    confidence: number | null,
    bestConfidence: number | null,
  ][],
): KeyStatsMap {
  const target = new Target(settings);
  const map = new Map<Letter, KeyStats>(
    items.map(([letter, confidence, bestConfidence]) => {
      const timeToType =
        confidence == null
          ? null
          : speedToTime(target.targetSpeed) / confidence;
      const bestTimeToType =
        bestConfidence == null
          ? null
          : speedToTime(target.targetSpeed) / bestConfidence;
      return [
        letter,
        {
          letter,
          samples: [],
          timeToType,
          bestTimeToType,
        } as KeyStats,
      ];
    }),
  );
  return {
    letters: [...map.keys()],
    results: [],
    get: (letter) => map.get(letter),
    [Symbol.iterator]: () => map.values(),
  } as KeyStatsMap;
}

/**
 * Makes fake key stats with the given accuracy and speed confidence.
 * Each key gets a single sample with 100 key presses.
 */
export function fakeKeyStatsMapWithAccuracy(
  settings: Settings,
  items: [
    letter: Letter,
    accuracy: number | null,
    confidence: number | null,
  ][],
): KeyStatsMap {
  const target = new Target(settings);
  const map = new Map<Letter, KeyStats>(
    items.map(([letter, accuracy, confidence]) => {
      const timeToType =
        confidence == null
          ? null
          : speedToTime(target.targetSpeed) / confidence;
      const samples =
        accuracy == null || timeToType == null
          ? []
          : [
              {
                index: 0,
                timeStamp: 0,
                hitCount: 100,
                missCount: Math.round(100 * (1 - accuracy)),
                timeToType,
                filteredTimeToType: timeToType,
              },
            ];
      return [
        letter,
        {
          letter,
          samples,
          timeToType,
          bestTimeToType: timeToType,
        } as KeyStats,
      ];
    }),
  );
  return {
    letters: [...map.keys()],
    results: [],
    get: (letter) => map.get(letter),
    [Symbol.iterator]: () => map.values(),
  } as KeyStatsMap;
}

export function printLessonKeys(lessonKeys: LessonKeys) {
  return lessonKeys
    .findIncludedKeys()
    .map((key) => {
      let s = `${key.letter}`;
      if (key.isForced) {
        s = `!${s}`;
      }
      if (key.isFocused) {
        s = `[${s}]`;
      }
      return s;
    })
    .join("");
}
