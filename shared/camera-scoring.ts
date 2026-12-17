export type CameraHit = {
  segment: number;
  multiplier: "single_outer" | "double" | "triple" | "outer_bull" | "inner_bull";
};
export type CameraSnapshot = { running: boolean; throws: Array<CameraHit | null> };

export function cameraHit(value: unknown): CameraHit | null {
  if (!value || typeof value !== "object" || !("segment" in value)) return null;
  const s = value.segment;
  if (!s || typeof s !== "object" || !("number" in s) || !("multiplier" in s)) return null;
  const { number, multiplier } = s;
  if (number === 25 && (multiplier === 1 || multiplier === 2)) {
    return { segment: 25, multiplier: multiplier === 1 ? "outer_bull" : "inner_bull" };
  }
  if (typeof number !== "number" || !Number.isInteger(number) || number < 1 || number > 20) return null;
  if (multiplier === 1) return { segment: number, multiplier: "single_outer" };
  if (multiplier === 2) return { segment: number, multiplier: "double" };
  if (multiplier === 3) return { segment: number, multiplier: "triple" };
  return null;
}

export function cameraSnapshot(value: unknown): CameraSnapshot {
  if (!value || typeof value !== "object" || !("running" in value) ||
      !("numThrows" in value) || typeof value.running !== "boolean") {
    throw new Error("Unexpected AutoDarts response");
  }
  const count = value.numThrows;
  const throws = "throws" in value ? value.throws : undefined;
  if (count === 0 && (throws === undefined || throws === null ||
      (Array.isArray(throws) && throws.length === 0))) return { running: value.running, throws: [] };
  if (!Array.isArray(throws) || count !== throws.length || throws.length < 1 || throws.length > 3) {
    throw new Error("AutoDarts is between updates");
  }
  return { running: value.running, throws: throws.map(cameraHit) };
}

const same = (a: CameraHit | null, b: CameraHit | null) =>
  a?.segment === b?.segment && a?.multiplier === b?.multiplier;

export function cameraAdvance(previous: CameraSnapshot["throws"] | null, current: CameraSnapshot["throws"]) {
  if (!current.length) return { ready: true as const, added: [], next: current };
  if (previous === null) return { ready: false as const, added: [], next: null };
  if (current.length < previous.length || previous.some((hit, index) => !same(hit, current[index]))) {
    throw new Error("Camera throws changed before takeout; check the scoreboard before re-enabling.");
  }
  const added = current.slice(previous.length);
  if (added.some((hit) => hit === null)) {
    throw new Error("AutoDarts reported a miss or unknown hit. Record it manually.");
  }
  return { ready: true as const, added: added as CameraHit[], next: current };
}
