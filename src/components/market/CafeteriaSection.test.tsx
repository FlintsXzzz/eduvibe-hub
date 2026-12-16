import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  user: { id: "buyer-1" } as { id: string } | null,
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, rpc: mocks.rpc },
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

import CafeteriaSection from "./CafeteriaSection";

const item = {
  id: "item-1",
  title: "Fresh Smoothie",
  price: 5,
  stock: 3,
};

function fakeClient(items: unknown[] = [item]) {
  mocks.from.mockImplementation((table: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      then: (onFulfilled: (value: unknown) => unknown) =>
        Promise.resolve(
          table === "market_items" ? { data: items } : { data: null },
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
  mocks.user = { id: "buyer-1" };
  fakeClient();
});

describe("CafeteriaSection buy flow", () => {
  it("passes the selected quantity to the buy_item RPC", async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ transaction_id: "tx-1", new_balance: 40, remaining_stock: 1 }],
      error: null,
    });
    render(<CafeteriaSection />);

    await screen.findByText("Fresh Smoothie");
    fireEvent.click(screen.getByRole("button", { name: /increase quantity/i }));
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith("buy_item", {
        _item_id: "item-1",
        _buyer_id: "buyer-1",
        _quantity: 2,
      }),
    );
  });

  it("defaults to a quantity of 1", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ new_balance: 45, remaining_stock: 2 }], error: null });
    render(<CafeteriaSection />);

    await screen.findByText("Fresh Smoothie");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith("buy_item", {
        _item_id: "item-1",
        _buyer_id: "buyer-1",
        _quantity: 1,
      }),
    );
  });

  it("never selects more than the available stock", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ new_balance: 5, remaining_stock: 0 }], error: null });
    render(<CafeteriaSection />);

    await screen.findByText("Fresh Smoothie");
    const increase = screen.getByRole("button", { name: /increase quantity/i });
    fireEvent.click(increase);
    fireEvent.click(increase);
    fireEvent.click(increase);
    fireEvent.click(increase);
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith("buy_item", {
        _item_id: "item-1",
        _buyer_id: "buyer-1",
        _quantity: 3,
      }),
    );
  });

  it("shows a receipt with the new balance and remaining stock, then refetches", async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ transaction_id: "tx-1", new_balance: 40, remaining_stock: 1 }],
      error: null,
    });
    render(<CafeteriaSection />);

    await screen.findByText("Fresh Smoothie");
    fireEvent.click(screen.getByRole("button", { name: /increase quantity/i }));
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        "Bought 2x Fresh Smoothie - 40 coins left, 1 in stock",
      ),
    );
    expect(
      screen.getByText("Bought 2x Fresh Smoothie - 40 coins left, 1 in stock"),
    ).toBeTruthy();
    // Initial load + refetch after the purchase.
    await waitFor(() =>
      expect(
        mocks.from.mock.calls.filter(([table]) => table === "market_items"),
      ).toHaveLength(2),
    );
  });

  it("renders Sold out and disables buying when stock is 0", async () => {
    fakeClient([{ ...item, stock: 0 }]);
    render(<CafeteriaSection />);

    await screen.findByText("Sold out");
    const buy = screen.getByRole("button", { name: /buy/i }) as HTMLButtonElement;
    expect(buy.disabled).toBe(true);
    fireEvent.click(buy);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("surfaces the RPC error and does not claim success", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "Insufficient stock" } });
    render(<CafeteriaSection />);

    await screen.findByText("Fresh Smoothie");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith("Insufficient stock"),
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });
});
