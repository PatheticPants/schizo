import { describe, expect, it } from "vitest";
import { official, question, theory } from "../content/build";
import { editDistance, normalize, resolve, suggest } from "./match";

const earth = question("classics", "earth", "What shape is the Earth?", [
  official("Round", ["sphere", "globe"], "-"),
  theory("Flat", 50, ["flat earth", "pancake"], "-"),
  theory("Hollow", 25, ["hollow earth"], "-"),
  theory("A simulation", 15, ["simulated", "the matrix"], "-"),
  theory("A donut", 10, ["doughnut", "torus"], "-"),
]);

const text = (raw: string) => resolve(earth, raw)?.text ?? null;

describe("normalize", () => {
  it.each([
    ["  It's the Illuminati!  ", "illuminati"],
    ["A DONUT", "donut"],
    ["Beyoncé", "beyonce"],
    ["Jay-Z & Beyoncé", "jay z and beyonce"],
    ["they're recharging", "recharging"],
    ["the", "the"],
    ["", ""],
  ])("%j becomes %j", (raw, expected) => {
    expect(normalize(raw)).toBe(expected);
  });
});

describe("editDistance", () => {
  it("counts a swapped pair of letters as one typo", () => {
    expect(editDistance("hollow", "hollwo", 2)).toBe(1);
  });

  it("gives up once the limit is passed", () => {
    expect(editDistance("flat", "simulation", 2)).toBe(3);
  });
});

describe("resolve", () => {
  it("matches the answer as written, in any case", () => {
    expect(text("FLAT")).toBe("Flat");
  });

  it("matches an alias", () => {
    expect(text("torus")).toBe("A donut");
  });

  it("ignores lead-in words and punctuation", () => {
    expect(text("it's a donut!")).toBe("A donut");
  });

  it("finds an answer inside a longer sentence", () => {
    expect(text("pretty sure we live in the matrix")).toBe("A simulation");
  });

  it("lets a longer phrase outrank a shorter one inside it", () => {
    const area51 = question("government", "x", "?", [
      official("Planes", [], "-"),
      theory("Aliens", 60, ["alien"], "-"),
      theory("Crashed UFOs", 40, ["alien technology"], "-"),
    ]);
    expect(resolve(area51, "probably alien technology")?.text).toBe("Crashed UFOs");
    expect(resolve(area51, "an alien, obviously")?.text).toBe("Aliens");
  });

  it("forgives a typo in a longer word", () => {
    expect(text("simulaton")).toBe("A simulation");
    expect(text("doughnutt")).toBe("A donut");
  });

  it("demands short words be exact", () => {
    expect(text("flap")).toBeNull();
  });

  it("refuses to guess between two answers", () => {
    expect(text("flat or hollow")).toBeNull();
  });

  it("rejects nonsense and empty input", () => {
    expect(text("triangle")).toBeNull();
    expect(text("   ")).toBeNull();
  });
});

describe("suggest", () => {
  it("offers nothing for one or two letters", () => {
    expect(suggest(earth, "fl")).toBeNull();
  });

  it("completes a unique prefix", () => {
    expect(suggest(earth, "dou")?.text).toBe("A donut");
    expect(suggest(earth, "matr")?.text).toBe("A simulation");
  });

  it("stays quiet while a prefix fits two answers", () => {
    const ambiguous = question("classics", "x", "?", [
      official("Nobody", [], "-"),
      theory("The Illuminati", 60, [], "-"),
      theory("Illinois", 40, [], "-"),
    ]);
    expect(suggest(ambiguous, "ill")).toBeNull();
    expect(suggest(ambiguous, "illu")?.text).toBe("The Illuminati");
  });
});
