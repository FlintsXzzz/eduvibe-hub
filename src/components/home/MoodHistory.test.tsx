import { cloneElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  user: { id: "student-1" } as { id: string } | null,
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));
// jsdom has no layout, so ResponsiveContainer would measure 0x0 and render
// nothing; give the chart a fixed size instead.
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement }) =>
      cloneElement(children, { width: 400, height: 200 }),
  };
});

import MoodHistory from "./MoodHistory";

const now = Date.now();
const rows = [
  { mood: "Great", created_at: new Date(now).toISOString() },
  { mood: "Low", created_at: new Date(now - 86_400_000).toISOString() },
];

function fakeClient(data: unknown[] = []) {
  mocks.from.mockImplementation(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      limit: () => builder,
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

describe("MoodHistory", () => {
  it("shows the empty state when there are no mood entries", async () => {
    render(<MoodHistory />);

    expect(await screen.findByText("No mood entries yet")).toBeInTheDocument();
    expect(document.querySelector(".recharts-surface")).toBeNull();
  });

  it("renders the chart and recent entries for two mood rows", async () => {
    fakeClient(rows);
    render(<MoodHistory />);

    expect(await screen.findByText(/Great/)).toBeInTheDocument();
    expect(screen.getByText(/Low/)).toBeInTheDocument();

    await waitFor(() =>
      expect(document.querySelector(".recharts-surface")).not.toBeNull(),
    );
    expect(mocks.from).toHaveBeenCalledWith("mood_logs");
  });
});
