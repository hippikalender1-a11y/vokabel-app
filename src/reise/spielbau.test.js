import { describe, expect, it } from "vitest";
import { verwechselbar } from "./spielbau.js";

describe("595 Buchstabenspiele", () => {
  it("verwechselbare Buchstaben passen zur Sprache", () => {
    expect(verwechselbar("e", "fr")).toMatch(/^éèê/); expect(verwechselbar("ç", "fr")).toBe("cs");
    expect(verwechselbar("U", "de")).toMatch(/^ü/); for (const z of "aeiouc") { expect(verwechselbar(z, "de")).not.toMatch(/[éèêàâôùûîç]/); expect(verwechselbar(z, "en")).toMatch(/^[a-z]+$/); }
    expect(verwechselbar("s", "de")).toContain("ß"); expect(verwechselbar("S", "de")).not.toContain("ß");
    expect(verwechselbar("œ", "fr")).toBe(null);
  });
});
