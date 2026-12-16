import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { format } from "date-fns";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  inserted: [] as Record<string, unknown>[],
  deleted: [] as string[],
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  user: { id: "student-1" } as { id: string } | null,
  // Optional gates: a select whose index has a gate here stays pending until
  // the gate's promise resolves, which lets a test control response order.
  selectGates: [] as Array<Promise<void>>,
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

import FacilityBooking from "./FacilityBooking";

interface FakeOptions {
  rows?: Array<Record<string, unknown>>;
  /** Per-select-call rows, for tests that need different data per request. */
  rowsByCall?: Array<Array<Record<string, unknown>>>;
  insertResult?: { error: { code?: string; message: string } | null };
  deleteResult?: { error: { message: string } | null };
}

/** Local calendar date as YYYY-MM-DD, mirroring the component's default date. */
const todayKey = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Minimal Supabase query-builder double: `select().eq()`, `insert(payload)` and
 * `delete().eq("id", id)` all resolve through the same thenable, and the
 * attempted writes are recorded for assertions.
 */
function fakeClient({
  rows = [],
  rowsByCall,
  insertResult = { error: null },
  deleteResult = { error: null },
}: FakeOptions = {}) {
  let selectIndex = 0;
  mocks.from.mockImplementation(() => {
    let op: "select" | "insert" | "delete" = "select";
    let value: unknown;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => builder,
      insert: (payload: Record<string, unknown>) => {
        op = "insert";
        value = payload;
        return builder;
      },
      delete: () => {
        op = "delete";
        return builder;
      },
      eq: (_column: string, filterValue: unknown) => {
        value = filterValue;
        return builder;
      },
      then: (onFulfilled: (result: unknown) => unknown) => {
        if (op === "insert") mocks.inserted.push(value as Record<string, unknown>);
        if (op === "delete") mocks.deleted.push(value as string);
        const callIndex = op === "select" ? selectIndex++ : -1;
        const result =
          op === "insert"
            ? insertResult
            : op === "delete"
              ? deleteResult
              : { data: rowsByCall ? rowsByCall[callIndex] ?? [] : rows, error: null };
        const gate = callIndex >= 0 ? mocks.selectGates[callIndex] : undefined;
        const settled = Promise.resolve(result);
        return (gate ? gate.then(() => result) : settled).then(onFulfilled);
      },
    };
    return builder;
  });
}

beforeEach(() => {
  mocks.from.mockReset();
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
  mocks.inserted = [];
  mocks.deleted = [];
  mocks.selectGates = [];
  mocks.user = { id: "student-1" };
  fakeClient();
});

describe("FacilityBooking persisted bookings", () => {
  it("renders slots booked in the database as disabled with the Check icon", async () => {
    fakeClient({
      rows: [{ id: "b1", facility_id: "lab", time_slot: "08:00", user_id: "someone-else" }],
    });
    render(<FacilityBooking />);

    fireEvent.click(screen.getByRole("button", { name: /science lab/i }));

    await waitFor(() => {
      const bookedSlot = screen.getByRole("button", { name: "08:00" });
      expect(bookedSlot).toBeDisabled();
      expect(bookedSlot.querySelector(".lucide-check")).not.toBeNull();
      expect(screen.getByRole("button", { name: "09:00" })).toBeEnabled();
    });
  });

  it("inserts a booking for the signed-in user", async () => {
    render(<FacilityBooking />);

    fireEvent.click(screen.getByRole("button", { name: /music room/i }));
    // The initial fetch disables the grid until it settles.
    const slot = screen.getByRole("button", { name: "10:00" });
    await waitFor(() => expect(slot).toBeEnabled());
    fireEvent.click(slot);
    fireEvent.click(screen.getByRole("button", { name: /book now/i }));

    await waitFor(() => expect(mocks.inserted).toHaveLength(1));
    expect(mocks.inserted[0]).toEqual({
      facility_id: "music",
      time_slot: "10:00",
      booking_date: todayKey(),
      user_id: "student-1",
    });
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalled());
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("shows the slot-already-booked toast on 23505 and refreshes", async () => {
    fakeClient({
      insertResult: {
        error: {
          code: "23505",
          message: 'duplicate key value violates unique constraint "facility_bookings_slot_unique"',
        },
      },
    });
    render(<FacilityBooking />);

    fireEvent.click(screen.getByRole("button", { name: /science lab/i }));
    const slot = screen.getByRole("button", { name: "14:00" });
    await waitFor(() => expect(slot).toBeEnabled());
    fireEvent.click(slot);
    fireEvent.click(screen.getByRole("button", { name: /book now/i }));

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith("That slot was just booked"),
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    // Initial load + insert + refresh after the conflict.
    await waitFor(() => expect(mocks.from).toHaveBeenCalledTimes(3));
  });

  it("cancels one of the user's bookings with a DELETE by id", async () => {
    fakeClient({
      rows: [{ id: "b1", facility_id: "lab", time_slot: "08:00", user_id: "student-1" }],
    });
    render(<FacilityBooking />);

    fireEvent.click(await screen.findByRole("button", { name: /cancel science lab 08:00/i }));

    await waitFor(() => expect(mocks.deleted).toEqual(["b1"]));
  });

  it("ignores a stale response when the date changes mid-flight", async () => {
    let release!: () => void;
    mocks.selectGates = [
      new Promise<void>((resolve) => {
        release = resolve;
      }),
    ];
    const booked = { id: "b2", facility_id: "lab", time_slot: "08:00", user_id: "student-1" };
    // The first (today) select stays pending; the second (tomorrow) resolves with a booking.
    fakeClient({ rowsByCall: [[], [booked]] });

    render(<FacilityBooking />);
    fireEvent.click(screen.getByRole("button", { name: /science lab/i }));

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    fireEvent.click(screen.getByText(format(tomorrow, "d MMM")).closest("button")!);

    // The newer request landed before the stale one returns.
    await screen.findByRole("button", { name: /cancel science lab 08:00/i });
    expect(screen.getByRole("button", { name: "08:00" })).toBeDisabled();

    // Release the stale today response: it must not overwrite tomorrow's slots.
    await act(async () => {
      release();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.getByRole("button", { name: /cancel science lab 08:00/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "08:00" })).toBeDisabled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });
});
