import { describe, expect, it } from "vitest";
import { cameraAdvance, cameraHit, cameraSnapshot } from "./camera-scoring";
const outer = { segment: 25, multiplier: "outer_bull" } as const;
const triple = { segment: 11, multiplier: "triple" } as const;
describe("AutoDarts scoring", () => {
  it("maps the observed Pi results, including single bull and Triple 11", () => {
    expect(cameraHit({ segment: { name: "25", number: 25, bed: "Single", multiplier: 1 } })).toEqual(outer);
    expect(cameraHit({ segment: { name: "T11", number: 11, multiplier: 3 } })).toEqual(triple);
    expect(cameraHit({ segment: { number: 0, multiplier: 0 } })).toBeNull();
  });
  it("doesn't replay darts already in the board when enabled", () => {
    expect(cameraAdvance(null, [outer])).toEqual({ ready: false, added: [], next: null });
    expect(cameraAdvance(null, []).ready).toBe(true);
  });
  it("counts a second identical dart only when the turn grows", () => {
    expect(cameraAdvance([triple], [triple]).added).toEqual([]);
    expect(cameraAdvance([triple], [triple, triple]).added).toEqual([triple]);
  });
  it("continues the football drive through the AutoDarts three-dart takeout", () => {
    let previous = cameraAdvance(null, []).next;
    previous = cameraAdvance(previous, [triple, outer, triple]).next;
    previous = cameraAdvance(previous, []).next;
    expect(cameraAdvance(previous, [triple]).added).toEqual([triple]);
  });
  it("fails closed on a corrected, missing, or malformed result", () => {
    expect(() => cameraAdvance([outer], [triple])).toThrow();
    expect(() => cameraAdvance([], [null])).toThrow();
    expect(() => cameraSnapshot({ running: true, numThrows: 2, throws: [] })).toThrow();
  });
});
