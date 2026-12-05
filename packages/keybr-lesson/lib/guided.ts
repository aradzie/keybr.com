import { type WordList } from "@keybr/content";
import { type Keyboard } from "@keybr/keyboard";
import { Filter, Letter, type PhoneticModel } from "@keybr/phonetic-model";
import { type RNGStream } from "@keybr/rand";
import { type KeyStatsMap } from "@keybr/result";
import { type Settings } from "@keybr/settings";
import { Dictionary, filterWordList } from "./dictionary.ts";
import { LessonKey, LessonKeys } from "./key.ts";
import { Lesson } from "./lesson.ts";
import { lessonProps } from "./settings.ts";
import { Target } from "./target.ts";
import { generateFragment } from "./text/fragment.ts";
import {
  mangledWords,
  phoneticWords,
  randomWords,
  uniqueWords,
} from "./text/words.ts";

export class GuidedLesson extends Lesson {
  readonly dictionary: Dictionary;

  constructor(
    settings: Settings,
    keyboard: Keyboard,
    model: PhoneticModel,
    wordList: WordList,
  ) {
    super(settings, keyboard, model);
    this.dictionary = new Dictionary(
      filterWordList(wordList, this.codePoints).filter(
        (word) => word.length > 2,
      ),
    );
  }

  override get letters() {
    return this.model.letters;
  }

  override update(keyStatsMap: KeyStatsMap) {
    const alphabetSize = this.settings.get(lessonProps.guided.alphabetSize);
    const recoverKeys = this.settings.get(lessonProps.guided.recoverKeys);
    const accuracyFirst = this.settings.get(lessonProps.guided.accuracyFirst);

    const letters = this.#getLetters();

    const minSize = 6;
    const maxSize =
      minSize + Math.round((letters.length - minSize) * alphabetSize);

    const target = new Target(this.settings);

    const lessonKeys = new LessonKeys(
      letters.map((letter) => LessonKey.from(keyStatsMap.get(letter), target)),
    );

    // The primary goal decides when a new key is unlocked.
    // In the accuracy-first mode it is the target accuracy,
    // otherwise it is the target speed.
    const primaryOf = (key: LessonKey): number => {
      if (accuracyFirst) {
        return recoverKeys
          ? (key.accuracyConfidence ?? 0)
          : (key.bestAccuracyConfidence ?? 0);
      } else {
        return recoverKeys ? (key.confidence ?? 0) : (key.bestConfidence ?? 0);
      }
    };
    const bestPrimaryOf = (key: LessonKey): number => {
      return accuracyFirst
        ? (key.bestAccuracyConfidence ?? 0)
        : (key.bestConfidence ?? 0);
    };

    for (const lessonKey of lessonKeys) {
      const includedKeys = lessonKeys.findIncludedKeys();

      if (includedKeys.length < minSize) {
        // Meet the minimal required alphabet size.
        lessonKeys.include(lessonKey.letter);
        continue;
      }

      if (includedKeys.length < maxSize) {
        // Meet the maximal required alphabet size.
        lessonKeys.force(lessonKey.letter);
        continue;
      }

      if (bestPrimaryOf(lessonKey) >= 1) {
        // Must include all confident keys.
        lessonKeys.include(lessonKey.letter);
        continue;
      }

      if (includedKeys.every((key) => primaryOf(key) >= 1)) {
        // Include a new key only when all the previous keys
        // meet the primary goal (accuracy or speed).
        lessonKeys.include(lessonKey.letter);
        continue;
      }
    }

    // Find the weakest of all included keys and focus on it.
    // First focus on the keys which do not meet the primary goal.
    let weakestKeys = lessonKeys
      .findIncludedKeys()
      .filter((key) => primaryOf(key) < 1)
      .sort((a, b) => primaryOf(a) - primaryOf(b));
    if (weakestKeys.length === 0 && accuracyFirst) {
      // All keys are accurate enough, now work on the secondary goal, speed.
      const speedOf = (key: LessonKey): number => {
        return recoverKeys ? (key.confidence ?? 0) : (key.bestConfidence ?? 0);
      };
      weakestKeys = lessonKeys
        .findIncludedKeys()
        .filter((key) => speedOf(key) < 1)
        .sort((a, b) => speedOf(a) - speedOf(b));
    }
    if (weakestKeys.length > 0) {
      lessonKeys.focus(weakestKeys[0].letter);
    }

    return lessonKeys;
  }

  override generate(lessonKeys: LessonKeys, rng: RNGStream) {
    const filter = new Filter(
      lessonKeys.findIncludedKeys(),
      lessonKeys.findFocusedKey(),
    );
    const wordGenerator = this.#makeWordGenerator(filter, rng);
    const words = mangledWords(
      uniqueWords(wordGenerator),
      this.model.language,
      Letter.restrict(Letter.punctuators, this.codePoints),
      {
        withCapitals: this.settings.get(lessonProps.capitals),
        withPunctuators: this.settings.get(lessonProps.punctuators),
      },
      rng,
    );
    return generateFragment(this.settings, words, {
      repeatWords: this.settings.get(lessonProps.repeatWords),
    });
  }

  #getLetters() {
    const { letters } = this.model;
    const { codePoints } = this;
    if (this.settings.get(lessonProps.guided.keyboardOrder)) {
      return Letter.weightedFrequencyOrder(letters, ({ codePoint }) =>
        codePoints.weight(codePoint),
      );
    } else {
      return Letter.frequencyOrder(letters);
    }
  }

  #makeWordGenerator(filter: Filter, rng: RNGStream) {
    const pseudoWords = phoneticWords(this.model, filter, rng);
    if (this.settings.get(lessonProps.guided.naturalWords)) {
      const words = this.dictionary.find(filter).slice(0, 1000);
      while (words.length < 15) {
        const word = pseudoWords();
        if (word != null) {
          words.push(word);
        } else {
          break;
        }
      }
      if (words.length === 0) {
        words.push("?");
      }
      return randomWords(words, rng);
    }
    return pseudoWords;
  }
}
