import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { StudentProvider, useStudent, xpForLevel } from "./StudentContext";

const wrapper = ({ children }: { children: ReactNode }) => (
  <StudentProvider>{children}</StudentProvider>
);

const renderStudent = () => renderHook(() => useStudent(), { wrapper });

describe("xpForLevel", () => {
  it("follows the 1.5-power curve", () => {
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(2)).toBe(282);
    expect(xpForLevel(3)).toBe(519);
  });
});

describe("StudentProvider", () => {
  it("starts from the demo student state", () => {
    const { result } = renderStudent();
    expect(result.current.state).toMatchObject({
      name: "Alex Rivera",
      role: "student",
      level: 3,
      xp: 450,
      eduCoins: 120,
    });
  });

  it("adds XP and levels up when the threshold is crossed", () => {
    const { result } = renderStudent();
    // level 3 with 450 XP; level 4 needs 800 more.
    act(() => result.current.addXP(400));
    expect(result.current.state.level).toBe(4);
    expect(result.current.state.xp).toBe(50);
  });

  it("keeps the level when XP stays below the next threshold", () => {
    const { result } = renderStudent();
    act(() => result.current.addXP(10));
    expect(result.current.state.level).toBe(3);
    expect(result.current.state.xp).toBe(460);
  });

  it("refuses to spend more coins than the balance and leaves state untouched", () => {
    const { result } = renderStudent();
    let ok: boolean | undefined;
    act(() => {
      ok = result.current.spendCoins(500, "Too expensive");
    });
    expect(ok).toBe(false);
    expect(result.current.state.eduCoins).toBe(120);
    expect(result.current.state.transactions).toHaveLength(3);
  });

  it("spends coins and records a spend transaction", () => {
    const { result } = renderStudent();
    let ok: boolean | undefined;
    act(() => {
      ok = result.current.spendCoins(50, "Snack");
    });
    expect(ok).toBe(true);
    expect(result.current.state.eduCoins).toBe(70);
    expect(result.current.state.transactions[0]).toMatchObject({
      label: "Snack",
      amount: -50,
      type: "spend",
    });
  });

  it("earns coins and records an earn transaction", () => {
    const { result } = renderStudent();
    act(() => result.current.earnCoins(30, "Bonus"));
    expect(result.current.state.eduCoins).toBe(150);
    expect(result.current.state.transactions[0]).toMatchObject({
      label: "Bonus",
      amount: 30,
      type: "earn",
    });
  });

  it("updates the mood", () => {
    const { result } = renderStudent();
    act(() => result.current.setMood("happy"));
    expect(result.current.state.mood).toBe("happy");
  });

  it("throws when used outside the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useStudent())).toThrow(
      "useStudent must be used within StudentProvider",
    );
    spy.mockRestore();
  });
});
