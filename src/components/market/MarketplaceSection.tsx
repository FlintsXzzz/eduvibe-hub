import { useEffect, useState } from "react";
import { Store, PackageOpen, Ticket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import MarketItemCard from "./MarketItemCard";

interface MarketItem {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  stock: number;
  image_url: string | null;
  is_from_portfolio: boolean;
  seller_name?: string;
}

type RedemptionStatus = "pending" | "ready" | "picked_up" | "refunded";

interface Redemption {
  id: string;
  item_id: string;
  buyer_id: string;
  seller_id: string;
  status: RedemptionStatus;
  pickup_note: string | null;
  created_at: string;
  item_title?: string;
}

// The `redemptions` table and `refund_redemption` RPC ship in the 20261216
// migration. The generated Database types are refreshed separately, so these
// calls go through a narrowly cast client until that happens.
type RedemptionResult = { data: Redemption[] | null; error: { message: string } | null };
interface RedemptionQuery extends PromiseLike<RedemptionResult> {
  select: (columns?: string) => RedemptionQuery;
  order: (column: string, opts?: { ascending?: boolean }) => RedemptionQuery;
  update: (row: Record<string, unknown>) => RedemptionQuery;
  eq: (column: string, value: unknown) => RedemptionQuery;
}

const redemptionDb = supabase as unknown as {
  from: (table: "redemptions") => RedemptionQuery;
  rpc: (
    fn: "refund_redemption",
    args: { _redemption_id: string },
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

const statusStyles: Record<RedemptionStatus, string> = {
  pending: "bg-amber/20 text-amber",
  ready: "bg-primary/20 text-primary",
  picked_up: "bg-emerald/20 text-emerald",
  refunded: "bg-secondary text-muted-foreground",
};

const MarketplaceSection = () => {
  const { user, role } = useAuth();
  const [items, setItems] = useState<MarketItem[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [busyRedemptionIds, setBusyRedemptionIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<string>("All");

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("market_items")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        const sellerIds = [...new Set(data.map((i) => i.seller_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name")
          .in("id", sellerIds);
        const nameMap = new Map(profiles?.map((p) => [p.id, p.name]) ?? []);
        setItems(data.map((i) => ({ ...i, seller_name: nameMap.get(i.seller_id) || "Unknown" })));
      } else {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Loads the redemptions the current user can see (their own purchases, the
   * ones they sell, or everything for staff - enforced by RLS) and joins the
   * item title for display.
   */
  const fetchRedemptions = async () => {
    if (!user) return;
    const { data } = await redemptionDb
      .from("redemptions")
      .select("*")
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      const itemIds = [...new Set(data.map((r: Redemption) => r.item_id))];
      const { data: itemRows } = await supabase
        .from("market_items")
        .select("id, title")
        .in("id", itemIds);
      const titleMap = new Map(itemRows?.map((i) => [i.id, i.title]) ?? []);
      setRedemptions(
        data.map((r: Redemption) => ({ ...r, item_title: titleMap.get(r.item_id) || "Item" })),
      );
    } else {
      setRedemptions([]);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // Re-run when the authenticated user arrives: on first mount useAuth may
  // still be resolving (user null), and fetchRedemptions is a no-op then.
  useEffect(() => {
    fetchRedemptions();
  }, [user?.id]);

  const handleBuy = async (itemId: string) => {
    if (!user) return;
    setBuying(true);
    try {
      const purchasedItem = items.find((i) => i.id === itemId);
      const { data, error } = await supabase.rpc("buy_item", {
        _item_id: itemId,
        _buyer_id: user.id,
      });

      if (error) {
        toast.error(error.message || "Purchase failed");
      } else if (data && data.length > 0) {
        const result = data[0];
        // buy_item creates the redemption server-side (non-Snack items), so
        // the client only reports it and refreshes the list.
        if (purchasedItem && purchasedItem.category !== "Snack") {
          toast.success("Purchased - redeem at the seller");
          fetchRedemptions();
        } else {
          toast.success(`Purchase successful! New balance: ${result.new_balance} coins 🎉`);
        }
        fetchItems();
      }
    } finally {
      setBuying(false);
    }
  };

  const setRedemptionBusy = (redemptionId: string, busy: boolean) => {
    setBusyRedemptionIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(redemptionId);
      else next.delete(redemptionId);
      return next;
    });
  };

  const updateRedemptionStatus = async (redemptionId: string, status: RedemptionStatus) => {
    setRedemptionBusy(redemptionId, true);
    try {
      const { error } = await redemptionDb
        .from("redemptions")
        .update({ status })
        .eq("id", redemptionId);

      if (error) {
        toast.error(error.message || "Could not update redemption");
      } else {
        toast.success(`Redemption marked ${status.replace(/_/g, " ")}`);
        fetchRedemptions();
      }
    } finally {
      setRedemptionBusy(redemptionId, false);
    }
  };

  const refundRedemption = async (redemptionId: string) => {
    setRedemptionBusy(redemptionId, true);
    try {
      const { error } = await redemptionDb.rpc("refund_redemption", {
        _redemption_id: redemptionId,
      });

      if (error) {
        toast.error(error.message || "Refund failed");
      } else {
        toast.success("Redemption refunded");
        fetchRedemptions();
      }
    } finally {
      setRedemptionBusy(redemptionId, false);
    }
  };

  const categories = ["All", "Snack", "Service", "Digital"];
  const filtered = filter === "All" ? items : items.filter((i) => i.category === filter);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Store size={16} className="text-primary" />
        <h2 className="text-sm font-medium text-muted-foreground">Student Marketplace</h2>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-4">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
              filter === cat
                ? "bg-primary/20 text-primary border border-primary/30"
                : "bg-secondary/40 text-muted-foreground hover:bg-secondary/60"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-8 flex flex-col items-center text-center">
          <PackageOpen size={32} className="text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium">No items yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            List your portfolio projects or wait for classmates to add items
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((item) => (
            <MarketItemCard
              key={item.id}
              item={item}
              onBuy={handleBuy}
              isSelf={item.seller_id === user?.id}
              buying={buying}
            />
          ))}
        </div>
      )}

      {redemptions.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-3">
            <Ticket size={16} className="text-primary" />
            <h2 className="text-sm font-medium text-muted-foreground">My redemptions</h2>
          </div>
          <div className="space-y-2">
            {redemptions.map((redemption) => {
              const canManage =
                redemption.seller_id === user?.id || role === "admin";
              const busy = busyRedemptionIds.has(redemption.id);
              return (
                <div
                  key={redemption.id}
                  className="glass-card p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {redemption.item_title ?? "Item"}
                    </p>
                    <span
                      className={`inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        statusStyles[redemption.status] ?? "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {redemption.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  {canManage && redemption.status !== "refunded" && (
                    <div className="flex gap-1.5 shrink-0">
                      {redemption.status === "pending" && (
                        <button
                          onClick={() => updateRedemptionStatus(redemption.id, "ready")}
                          disabled={busy}
                          className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Mark ready
                        </button>
                      )}
                      {redemption.status === "ready" && (
                        <button
                          onClick={() => updateRedemptionStatus(redemption.id, "picked_up")}
                          disabled={busy}
                          className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-emerald/10 text-emerald hover:bg-emerald/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Picked up
                        </button>
                      )}
                      <button
                        onClick={() => refundRedemption(redemption.id)}
                        disabled={busy}
                        className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Refund
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketplaceSection;
