import { describe, expect, it } from "vitest";
import { appStateSchema, restoreState, sampleState } from "./schema";

describe("profile persistence", () => {
  it("accepts the sample and rejects an unknown version or a broken payload", () => {
    const sample = sampleState();
    expect(appStateSchema.safeParse(sample).success).toBe(true);
    expect(restoreState(sample)).toEqual(sample);
    expect(restoreState({ version: 2 })).toEqual(sample);
    expect(restoreState({ version: 1, origin: "sample" }).origin).toBe("sample");
    expect(restoreState(null).version).toBe(1);
  });
});
