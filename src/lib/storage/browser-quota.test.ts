import { describe, expect, it, vi } from "vitest";
import { readBrowserStorageQuota } from "./browser-quota";

describe("readBrowserStorageQuota", () => {
  it("returns unsupported when estimate is missing", async () => {
    const nav = { storage: undefined };
    vi.stubGlobal("navigator", nav);
    await expect(readBrowserStorageQuota()).resolves.toEqual({ usage: 0, quota: 0, supported: false });
    vi.unstubAllGlobals();
  });

  it("formats estimate when supported", async () => {
    vi.stubGlobal("navigator", {
      storage: {
        estimate: async () => ({ usage: 1024, quota: 1024 * 1024 }),
      },
    });
    await expect(readBrowserStorageQuota()).resolves.toMatchObject({
      usage: 1024,
      quota: 1024 * 1024,
      supported: true,
    });
    vi.unstubAllGlobals();
  });
});