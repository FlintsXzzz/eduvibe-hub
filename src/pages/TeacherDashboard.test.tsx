import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
  user: { id: "teacher-1" } as { id: string } | null,
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, rpc: mocks.rpc },
}));
vi.mock("sonner", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
    info: mocks.toastInfo,
  },
}));
// EconomyOverview renders a recharts chart, which needs ResizeObserver in jsdom.
vi.mock("@/components/admin/EconomyOverview", () => ({ default: () => null }));

import TeacherDashboard from "./TeacherDashboard";

const submission = {
  id: "sub-1",
  quest_title: "Read a book",
  student_id: "student-1",
  status: "pending",
  xp_reward: 50,
  coins_reward: 10,
  submitted_at: "2026-01-01T00:00:00Z",
};

const profiles = [{ id: "student-1", name: "Sam Student", balance: 100 }];

function fakeClient(subs: unknown[] = [submission]) {
  mocks.from.mockImplementation((table: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      in: () => builder,
      gte: () => builder,
      then: (onFulfilled: (value: unknown) => unknown) =>
        Promise.resolve(
          table === "quest_submissions"
            ? { data: subs }
            : table === "profiles"
              ? { data: profiles }
              : { data: [] },
        ).then(onFulfilled),
    };
    return builder;
  });
}

beforeEach(() => {
  mocks.from.mockReset();
  mocks.rpc.mockReset();
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
  mocks.toastInfo.mockReset();
  mocks.user = { id: "teacher-1" };
  fakeClient();
});

describe("TeacherDashboard quest approval", () => {
  it("approves through the reward RPC and toasts the granted amounts", async () => {
    mocks.rpc.mockResolvedValue({
      data: [
        {
          submission_id: "sub-1",
          xp_granted: 50,
          coins_granted: 10,
          new_balance: 110,
          new_xp: 50,
        },
      ],
      error: null,
    });
    render(<TeacherDashboard />);

    await screen.findByText("Read a book");
    fireEvent.click(screen.getByRole("button", { name: /approve/i }));

    // Pins the client half of the contract the approve_quest_submission migration enforces.
    expect(mocks.rpc).toHaveBeenCalledWith("approve_quest_submission", {
      _submission_id: "sub-1",
    });
    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        expect.stringContaining("50 XP"),
      ),
    );
    expect(mocks.toastSuccess.mock.calls[0][0]).toContain("10 coins");
    await waitFor(() => expect(screen.queryByText("Read a book")).toBeNull());
  });

  it("shows an info toast and drops the row when the submission was already processed", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: "submission already processed" },
    });
    render(<TeacherDashboard />);

    await screen.findByText("Read a book");
    fireEvent.click(screen.getByRole("button", { name: /approve/i }));

    await waitFor(() =>
      expect(mocks.toastInfo).toHaveBeenCalledWith(
        expect.stringContaining("already processed"),
      ),
    );
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Read a book")).toBeNull());
  });
});
