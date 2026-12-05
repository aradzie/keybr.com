import { test } from "node:test";
import { type KeySample } from "@keybr/result";
import { equal } from "rich-assert";
import { keyAccuracy } from "./accuracy.ts";

function sample(hitCount: number, missCount: number): KeySample {
  return {
    index: 0,
    timeStamp: 0,
    hitCount,
    missCount,
    timeToType: 100,
    filteredTimeToType: 100,
  };
}

test("no samples", () => {
  const { accuracy, bestAccuracy } = keyAccuracy([]);
  equal(accuracy, null);
  equal(bestAccuracy, null);
});

test("not enough key presses", () => {
  const { accuracy, bestAccuracy } = keyAccuracy([sample(5, 0)], 10, 20);
  equal(accuracy, null);
  equal(bestAccuracy, null);
});

test("sliding window", () => {
  const samples = [sample(10, 0), sample(10, 0), sample(10, 5), sample(10, 5)];
  const { accuracy, bestAccuracy } = keyAccuracy(samples, 2, 20);
  equal(accuracy, 0.5);
  equal(bestAccuracy, 1);
});
