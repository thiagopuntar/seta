import { describe, expect, it } from "vitest";
import { filterAthletesByName, type Athlete } from "./athlete";

const athletes: Athlete[] = [
  { id: "1", name: "Mariana Costa", comments: "Treino quarta" },
  { id: "2", name: "Rafael Nogueira", comments: "" },
  { id: "3", name: "Beatriz Almeida", comments: "Confirmar presença" },
];

describe("filterAthletesByName", () => {
  it("matches regular expressions without case sensitivity", () => {
    expect(filterAthletesByName(athletes, "^maria|RAFA").map((athlete) => athlete.id)).toEqual(["1", "2"]);
  });

  it("searches names only and returns all athletes for an empty expression", () => {
    expect(filterAthletesByName(athletes, "quarta")).toEqual([]);
    expect(filterAthletesByName(athletes, "")).toHaveLength(3);
  });

  it("throws on invalid regular expressions so the UI can show a validation message", () => {
    expect(() => filterAthletesByName(athletes, "[")).toThrow(SyntaxError);
  });
});
