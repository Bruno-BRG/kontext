import { describe, expect, it } from "vitest";
import { cleanGloss, mapGender, mapPos, shouldKeepEntry } from "./lib/normalize";
import { generateContextExercise } from "./lib/exercise-templates";
import type { NormalizedWord } from "./lib/corpus-types";

describe("corpus normalize", () => {
  it("cleans long glosses to the first sense", () => {
    expect(cleanGloss("bread, loaf, foodstuff")).toBe("bread");
    expect(
      cleanGloss(
        "dilemma (a situation with two alternatives that are both unsatisfactory)",
      ),
    ).toBe("dilemma");
  });

  it("maps gender and POS", () => {
    expect(mapGender("der")).toEqual({ gender: "MASCULINE", article: "der" });
    expect(mapPos("noun")).toBe("NOUN");
    expect(mapPos("adjective")).toBe("ADJECTIVE");
  });

  it("rejects unusable dictionary dump rows", () => {
    expect(
      shouldKeepEntry({
        german: "April",
        english: "",
      }),
    ).toBe(false);
    expect(
      shouldKeepEntry({
        german: "Brot",
        english: "bread",
        pos: "noun",
        gender: "das",
      }),
    ).toBe(true);
  });
});

describe("exercise templates", () => {
  it("generates a validated CONTEXT exercise", () => {
    const word: NormalizedWord = {
      lemma: "Brot",
      article: "das",
      displayForm: "das Brot",
      translationEn: "bread",
      translationPt: "bread",
      partOfSpeech: "NOUN",
      gender: "NEUTER",
      cefrLevel: "A1",
      difficulty: 1,
      categorySlug: "food",
      frequencyRank: 10,
      examples: [],
    };
    const exercise = generateContextExercise(word, ["milk", "cheese", "water", "coffee"]);
    expect(exercise).not.toBeNull();
    expect(exercise?.mode).toBe("CONTEXT");
    expect(exercise?.options).toHaveLength(4);
    expect(exercise?.germanSegments).toEqual(["Brot"]);
  });
});
