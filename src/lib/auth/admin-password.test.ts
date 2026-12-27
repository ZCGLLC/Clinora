import { afterEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import { createDemoSeed } from "@/data/demo-seed";
import { adminPasswordMatches, adminSessionMark } from "@/lib/auth/admin-password";

afterEach(() => vi.unstubAllEnvs());

describe("administrator password", () => {
  it("accepts only the separate administrator password", () => {
    vi.stubEnv("CLINOVA_DEMO_PASSWORD", "sample-demo-pass");
    vi.stubEnv("ADMIN_PASSWORD", "separate-admin-pass");
    expect(adminPasswordMatches("separate-admin-pass")).toBe(true);
    expect(adminPasswordMatches("sample-demo-pass")).toBe(false);
    const before = adminSessionMark("secret");
    vi.stubEnv("ADMIN_PASSWORD", "rotated-admin-pass");
    expect(adminSessionMark("secret")).not.toBe(before);
  });

  it("stays closed when unset, short, or shared with the demo accounts", () => {
    vi.stubEnv("CLINOVA_DEMO_PASSWORD", "shared-demo-pass");
    for (const value of ["", "short", "shared-demo-pass"]) {
      vi.stubEnv("ADMIN_PASSWORD", value);
      expect(adminPasswordMatches(value)).toBe(false);
      expect(adminSessionMark("secret")).toBeNull();
    }
  });

  it("does not seed the administrator with the demo password", () => {
    vi.stubEnv("CLINOVA_DEMO_PASSWORD", "sample-demo-pass");
    const admin = createDemoSeed().users.find((user) => user.roles.includes("admin"));
    expect(admin && bcrypt.compareSync("sample-demo-pass", admin.passwordHash)).toBe(false);
  });
});
