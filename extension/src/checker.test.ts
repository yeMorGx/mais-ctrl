import { describe, expect, it, vi } from "vitest";
import { createChecker } from "./checker";
import type { Detected } from "./types";

const found = { store: "Netflix" } as Detected;

describe("createChecker", () => {
  it("keeps trying on the same page until the order shows up, then handles it once", () => {
    const detect = vi.fn<(u: URL) => Detected | null>().mockReturnValueOnce(null).mockReturnValue(found);
    const handle = vi.fn();
    const check = createChecker(() => "https://www.netflix.com/signup/welcome", detect, handle);
    check();
    expect(handle).not.toHaveBeenCalled();
    check(); check();
    expect(handle).toHaveBeenCalledTimes(1);
    expect(handle).toHaveBeenCalledWith(found);
  });
  it("handles again when the address changes", () => {
    let href = "https://a.com/1";
    const handle = vi.fn();
    const check = createChecker(() => href, () => found, handle);
    check(); href = "https://a.com/2"; check();
    expect(handle).toHaveBeenCalledTimes(2);
  });
});
