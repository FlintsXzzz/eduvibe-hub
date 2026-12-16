import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  toastError: vi.fn(),
  setMood: vi.fn(),
  user: { id: "student-1" } as { id: string } | null,
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/context/StudentContext", () => ({
  useStudent: () => ({ state: { mood: null }, setMood: mocks.setMood }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, rpc: mocks.rpc },
}));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError },
}));

import MoodCheckIn from "./MoodCheckIn";

function fakeClient(todayRow: { mood: string } | null = null) {
  mocks.from.mockImplementation(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      gte: () => builder,
      order: () => builder,
      limit: () => builder,
      maybeSingle: () => Promise.resolve({ data: todayRow, error: null }),
    };
    return builder;
  });
}

beforeEach(() => {
  mocks.from.mockReset();
  mocks.rpc.mockReset();
  mocks.toastError.mockReset();
  mocks.setMood.mockReset();
  mocks.user = { id: "student-1" };
  mocks.rpc.mockResolvedValue({ data: [{ inserted: true, mood: "Great" }], error: null });
  fakeClient();
});

describe("MoodCheckIn", () => {
  it("shows the mood buttons when there is no entry today", async () => {
    render(<MoodCheckIn />);

    expect(await screen.findByText("Great")).toBeInTheDocument();
    expect(screen.getByText("Angry")).toBeInTheDocument();
    expect(screen.queryByText(/checked in today/i)).toBeNull();
    expect(mocks.from).toHaveBeenCalledWith("mood_logs");
  });

  it("shows the checked-in gate with the logged mood instead of the buttons", async () => {
    fakeClient({ mood: "Low" });
    render(<MoodCheckIn />);

    expect(await screen.findByText(/checked in today/i)).toBeInTheDocument();
    expect(screen.getByText(/Low/)).toBeInTheDocument();
    expect(screen.queryByText("Great")).toBeNull();
    expect(screen.queryByText("Angry")).toBeNull();
  });

  it("persists through the RPC and gates only after it succeeds", async () => {
    render(<MoodCheckIn />);

    fireEvent.click(await screen.findByRole("button", { name: "Check in as Great" }));

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith("check_in_mood", { _mood: "Great" }),
    );
    expect(mocks.setMood).toHaveBeenCalledWith("Great");
    expect(await screen.findByText(/checked in today/i)).toBeInTheDocument();
    expect(screen.getByText(/Great/)).toBeInTheDocument();
  });

  it("shows the existing mood when the RPC reports an earlier check-in", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ inserted: false, mood: "Low" }], error: null });
    render(<MoodCheckIn />);

    fireEvent.click(await screen.findByRole("button", { name: "Check in as Great" }));

    expect(await screen.findByText(/checked in today/i)).toBeInTheDocument();
    expect(screen.getByText(/Low/)).toBeInTheDocument();
    // The clicked mood is not shown as checked in - the stored one wins.
    expect(screen.queryByText(/Great/)).toBeNull();
  });

  it("keeps the buttons usable and toasts when the RPC fails", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "permission denied" } });
    render(<MoodCheckIn />);

    fireEvent.click(await screen.findByRole("button", { name: "Check in as Great" }));

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(screen.queryByText(/checked in today/i)).toBeNull();
    // Still usable: a second mood can be picked after the failure.
    expect(screen.getByRole("button", { name: "Check in as Angry" })).toBeEnabled();
  });

  it("changes the mood locally without calling the RPC when signed out", async () => {
    mocks.user = null;
    render(<MoodCheckIn />);

    fireEvent.click(await screen.findByRole("button", { name: "Check in as Good" }));

    expect(mocks.setMood).toHaveBeenCalledWith("Good");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(screen.queryByText(/checked in today/i)).toBeNull();
    expect(screen.getByRole("button", { name: "Check in as Good" })).toBeInTheDocument();
  });
});
