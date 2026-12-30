import { afterEach, describe, expect, it, vi } from "vitest";
import { maybe, need } from "@jm/shared/env";

afterEach(() => vi.unstubAllEnvs());

describe("settings", () => {
  it("reads a setting, and names the one that is missing", () => {
    vi.stubEnv("JM_TEST", "x");
    vi.stubEnv("JM_EMPTY", "");
    expect(need("JM_TEST")).toBe("x");
    expect(maybe("JM_EMPTY")).toBeNull();
    expect(() => need("JM_EMPTY")).toThrow("missing setting JM_EMPTY");
  });
});
