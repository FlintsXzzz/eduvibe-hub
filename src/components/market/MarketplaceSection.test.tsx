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

import MarketplaceSection from "./MarketplaceSection";

const item = {
  id: "item-1",
  seller_id: "seller-1",
  title: "Sticker Pack",
  description: null,
  price: 10,
  category: "Snack",
  stock: 3,
  image_url: null,
  is_from_portfolio: false,
  created_at: "2026-01-01T00:00:00Z",
  is_active: true,
};

const profiles = [{ id: "seller-1", name: "Sam Seller" }];

function fakeClient(items: unknown[] = [item]) {
  mocks.from.mockImplementation((table: string) => {
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      in: () => builder,
      then: (onFulfilled: (value: unknown) => unknown) =>
        Promise.resolve(
          table === "market_items" ? { data: items } : { data: profiles },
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

describe("MarketplaceSection buy flow", () => {
  it("calls the buy_item RPC with the exact server contract", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ new_balance: 90 }], error: null });
    render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    // Pins the client half of the contract the buy_item migration enforces.
    expect(mocks.rpc).toHaveBeenCalledWith("buy_item", {
      _item_id: "item-1",
      _buyer_id: "buyer-1",
    });
  });

  it("reports the new balance and refetches the market on success", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ new_balance: 90 }], error: null });
    render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith(
        expect.stringContaining("New balance: 90"),
      ),
    );
    // Initial load + refetch after the purchase.
    await waitFor(() =>
      expect(
        mocks.from.mock.calls.filter(([table]) => table === "market_items"),
      ).toHaveLength(2),
    );
  });

  it("surfaces the RPC error and does not claim success", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "Insufficient balance" } });
    render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith("Insufficient balance"),
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("does nothing without an authenticated user", async () => {
    mocks.user = null;
    render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("disables buying your own listing", async () => {
    fakeClient([{ ...item, seller_id: "buyer-1" }]);
    render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    const button = screen.getByRole("button", { name: /your item/i }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
