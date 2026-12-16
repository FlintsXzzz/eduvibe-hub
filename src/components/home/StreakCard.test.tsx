import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { subDays } from "date-fns";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  user: { id: "student-1" } as { id: string } | null,
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));

import StreakCard from "./StreakCard";

/** ISO timestamp for `n` calendar days before today (DST-safe). */
const daysAgo = (n: number) => subDays(new Date(), n).toISOString();

function fakeClient(data: unknown[] = []) {
  mocks.from.mockImplementation(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      gte: () => builder,
      order: () => builder,
      then: (onFulfilled: (value: unknown) => unknown) =>
        Promise.resolve({ data }).then(onFulfilled),
    };
    return builder;
  });
}

beforeEach(() => {
  mocks.from.mockReset();
  mocks.user = { id: "student-1" };
  fakeClient();
});

describe("StreakCard", () => {
  it("counts the current streak when today has an entry", async () => {
    // 3 consecutive days ending today, plus a 4-day run earlier in the window.
    fakeClient(
      [0, 1, 2, 5, 6, 7, 8].map((n) => ({ created_at: daysAgo(n) })),
    );
    render(<StreakCard />);

    expect(await screen.findByText("3 day streak")).toBeInTheDocument();
    expect(screen.getByText("Best: 4 days")).toBeInTheDocument();
    expect(screen.getByText(/checked in today/i)).toBeInTheDocument();
    expect(mocks.from).toHaveBeenCalledWith("mood_logs");
  });

  it("shows a broken streak when the last entry is 3 days old", async () => {
    fakeClient([3, 4].map((n) => ({ created_at: daysAgo(n) })));
    render(<StreakCard />);

    expect(await screen.findByText("0 day streak")).toBeInTheDocument();
    expect(screen.getByText("check in to keep it alive")).toBeInTheDocument();
    expect(screen.getByText("Best: 2 days")).toBeInTheDocument();
  });

  it("counts a best streak that ends on the oldest fetched day", async () => {
    // The fetch window is today plus the previous 60 days; a run ending on the
    // oldest fetched day must still be counted (off-by-one regression).
    fakeClient([57, 58, 59, 60].map((n) => ({ created_at: daysAgo(n) })));
    render(<StreakCard />);

    expect(await screen.findByText("0 day streak")).toBeInTheDocument();
    expect(screen.getByText("Best: 4 days")).toBeInTheDocument();
  });

  it("renders the empty state with no entries", async () => {
    fakeClient([]);
    render(<StreakCard />);

    expect(await screen.findByText("0 day streak")).toBeInTheDocument();
    expect(screen.getByText("Best: 0 days")).toBeInTheDocument();
    expect(screen.getByText("check in to keep it alive")).toBeInTheDocument();
  });
});
