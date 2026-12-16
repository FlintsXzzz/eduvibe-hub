import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Coffee, Minus, Plus, ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const emojiMap: Record<string, string> = {
  "Fresh Smoothie": "🥤",
  "Sandwich": "🥪",
  "Fruit Bowl": "🍎",
  "Pasta": "🍝",
};

interface CafeteriaItem {
  id: string;
  title: string;
  price: number;
  stock: number;
}

interface BuyItemResult {
  transaction_id?: string;
  new_balance: number;
  remaining_stock: number;
}

interface Receipt {
  title: string;
  quantity: number;
  newBalance: number;
  remainingStock: number;
}

const CafeteriaSection = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<CafeteriaItem[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [buying, setBuying] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const fetchItems = async () => {
    const { data } = await supabase
      .from("market_items")
      .select("id, title, price, stock")
      .eq("category", "Snack")
      .eq("is_active", true)
      .order("price", { ascending: true });
    setItems(data ?? []);
  };

  useEffect(() => { fetchItems(); }, []);

  const quantityFor = (item: CafeteriaItem) => quantities[item.id] ?? 1;

  const changeQuantity = (item: CafeteriaItem, delta: number) => {
    setQuantities((prev) => {
      const current = prev[item.id] ?? 1;
      const max = Math.max(1, item.stock);
      const next = Math.min(max, Math.max(1, current + delta));
      return { ...prev, [item.id]: next };
    });
  };

  const handleBuy = async (item: CafeteriaItem) => {
    if (!user) return;
    const quantity = quantityFor(item);
    setBuying(item.id);
    const { data, error } = await supabase.rpc("buy_item", {
      _item_id: item.id,
      _buyer_id: user.id,
      _quantity: quantity,
    });

    if (error) {
      toast.error(error.message || "Purchase failed");
    } else {
      const row = (Array.isArray(data) ? data[0] : data) as BuyItemResult | null;
      if (row) {
        const message = `Bought ${quantity}x ${item.title} - ${row.new_balance} coins left, ${row.remaining_stock} in stock`;
        toast.success(message);
        setReceipt({
          title: item.title,
          quantity,
          newBalance: row.new_balance,
          remainingStock: row.remaining_stock,
        });
        setQuantities((prev) => ({ ...prev, [item.id]: 1 }));
        fetchItems();
      }
    }
    setBuying(null);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Coffee size={16} className="text-cyan" />
        <h2 className="text-sm font-medium text-muted-foreground">Cafeteria</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => {
          const quantity = quantityFor(item);
          const soldOut = item.stock <= 0;
          const isBuying = buying === item.id;

          return (
            <motion.div
              key={item.id}
              whileTap={{ scale: 0.97 }}
              className="glass-card-hover p-4 text-left relative"
            >
              <span className="text-2xl">{emojiMap[item.title] || "🍽️"}</span>
              <p className="text-sm font-medium mt-2">{item.title}</p>
              <div className="flex items-center justify-between mt-1">
                <p className="text-xs text-cyan">{item.price} Coins</p>
                {soldOut ? (
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Sold out</span>
                ) : (
                  <span className="text-[10px] text-muted-foreground">{item.stock} left</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 mt-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.title}`}
                    onClick={() => changeQuantity(item, -1)}
                    disabled={isBuying || quantity <= 1}
                    className="h-6 w-6 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground disabled:opacity-40"
                  >
                    <Minus size={10} />
                  </button>
                  <span className="w-5 text-center text-xs tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.title}`}
                    onClick={() => changeQuantity(item, 1)}
                    disabled={isBuying || quantity >= Math.max(1, item.stock)}
                    className="h-6 w-6 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground disabled:opacity-40"
                  >
                    <Plus size={10} />
                  </button>
                </div>

                <button
                  type="button"
                  aria-label={`Buy ${item.title}`}
                  onClick={() => handleBuy(item)}
                  disabled={isBuying || soldOut}
                  className="h-6 w-6 rounded-full flex items-center justify-center text-muted-foreground disabled:opacity-50"
                >
                  {isBuying ? (
                    <div className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  ) : (
                    <ShoppingCart size={12} />
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {receipt && (
        <div role="status" className="glass-card p-3 mt-3 text-xs">
          <p className="font-medium">Receipt</p>
          <p className="text-muted-foreground mt-1">
            Bought {receipt.quantity}x {receipt.title} - {receipt.newBalance} coins left, {receipt.remainingStock} in stock
          </p>
        </div>
      )}
    </div>
  );
};

export default CafeteriaSection;
