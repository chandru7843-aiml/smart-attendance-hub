import { describe, it, expect } from "vitest";
import { percent, studentStats, type AppState } from "@/lib/store";

describe("attendance percentage", () => {
  it("is present / total", () => expect(percent(3, 4)).toBe(75));
  it("is 0 with no records", () => expect(percent(0, 0)).toBe(0));
  it("counts only the chosen month", () => {
    const st: AppState = {
      students: [],
      attendance: { "2026-01-02": { a: "P" }, "2026-01-03": { a: "A" }, "2026-02-01": { a: "A" } },
    };
    expect(studentStats(st, "a", "2026-01")).toMatchObject({ present: 1, absent: 1, pct: 50 });
  });
});
