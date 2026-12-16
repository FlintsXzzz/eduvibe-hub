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

const redemption = {
  id: "redemption-1",
  transaction_id: "tx-1",
  item_id: "item-1",
  buyer_id: "buyer-1",
  seller_id: "seller-1",
  status: "pending",
  pickup_note: null,
  created_at: "2026-01-02T00:00:00Z",
};

// Every INSERT/UPDATE the component issues, captured when the query is awaited.
const writes: Array<{
  table: string;
  op: string;
  payload: unknown;
  filters: unknown[][];
}> = [];

function fakeClient(items: unknown[] = [item], redemptions: unknown[] = []) {
  mocks.from.mockImplementation((table: string) => {
    let op = "select";
    let payload: unknown;
    const filters: unknown[][] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select: () => {
        op = "select";
        return builder;
      },
      insert: (row: unknown) => {
        op = "insert";
        payload = row;
        return builder;
      },
      update: (row: unknown) => {
        op = "update";
        payload = row;
        return builder;
      },
      eq: (...args: unknown[]) => {
        filters.push(args);
        return builder;
      },
      order: () => builder,
      in: () => builder,
      then: (onFulfilled: (value: unknown) => unknown) => {
        if (op === "insert" || op === "update") {
          writes.push({ table, op, payload, filters: [...filters] });
          return Promise.resolve({ data: null, error: null }).then(onFulfilled);
        }
        const value =
          table === "market_items"
            ? { data: items }
            : table === "redemptions"
              ? { data: redemptions }
              : { data: profiles };
        return Promise.resolve(value).then(onFulfilled);
      },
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
  writes.length = 0;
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

describe("MarketplaceSection redemptions", () => {
  it("loads redemptions once the authenticated user arrives", async () => {
    mocks.user = null;
    fakeClient([item], [redemption]);
    const { rerender } = render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    // useAuth has not resolved yet, so no redemption query is issued.
    expect(mocks.from.mock.calls.filter(([table]) => table === "redemptions")).toHaveLength(0);

    mocks.user = { id: "buyer-1" };
    rerender(<MarketplaceSection />);

    expect(await screen.findByText("My redemptions")).toBeInTheDocument();
  });

  it("reports a non-Snack purchase without inserting a redemption client-side", async () => {
    fakeClient([{ ...item, category: "Service" }]);
    mocks.rpc.mockResolvedValue({
      data: [{ transaction_id: "tx-1", new_balance: 90, remaining_stock: 2 }],
      error: null,
    });
    render(<MarketplaceSection />);

    await screen.findByText("Sticker Pack");
    fireEvent.click(screen.getByRole("button", { name: /buy/i }));

    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Purchased - redeem at the seller"),
    );
    // buy_item creates the redemption server-side; the client never INSERTs.
    expect(writes.filter((w) => w.table === "redemptions" && w.op === "insert")).toHaveLength(0);
  });

  it.each(["Snack", "Service"])(
    "does not insert a redemption for a %s purchase",
    async (category) => {
      fakeClient([{ ...item, category }]);
      mocks.rpc.mockResolvedValue({
        data: [{ transaction_id: "tx-1", new_balance: 90, remaining_stock: 2 }],
        error: null,
      });
      render(<MarketplaceSection />);

      await screen.findByText("Sticker Pack");
      fireEvent.click(screen.getByRole("button", { name: /buy/i }));

      await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalled());
      expect(writes.filter((w) => w.table === "redemptions")).toHaveLength(0);
    },
  );

  it("lets the seller mark a pending redemption ready", async () => {
    mocks.user = { id: "seller-1" };
    fakeClient([item], [redemption]);
    render(<MarketplaceSection />);

    fireEvent.click(await screen.findByRole("button", { name: /mark ready/i }));

    await waitFor(() =>
      expect(writes).toContainEqual({
        table: "redemptions",
        op: "update",
        payload: { status: "ready" },
        filters: [["id", "redemption-1"]],
      }),
    );
  });
});
