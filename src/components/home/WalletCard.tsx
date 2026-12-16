import { Wallet, ArrowUpRight, ArrowDownLeft, Loader2 } from "lucide-react";
import { useStudent } from "@/context/StudentContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

/**
 * Displays the current EduCoin balance and the three most recent transactions.
 *
 * When a user is authenticated, the balance is fetched from the `profiles`
 * table and kept live via a Supabase realtime UPDATE subscription. For
 * unauthenticated (demo) sessions the local `StudentContext` balance is shown
 * instead, and no network calls are made.
 */
const WalletCard = () => {
  const { state } = useStudent();
  const { user } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setBalance(null);
      setLoading(false);
      return;
    }

    // Initial fetch
    const fetchBalance = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("balance")
        .eq("id", user.id)
        .maybeSingle();
      if (data) setBalance(data.balance);
      setLoading(false);
    };
    fetchBalance();

    // Real-time subscription
    const channel = supabase
      .channel(`wallet-balance-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as { balance: number };
          setBalance(updated.balance);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const displayBalance = user ? (loading ? null : balance) : state.eduCoins;

  return (
    <div className="glass-card p-5 relative overflow-hidden" aria-busy={!!user && loading}>
      {/* Glow accent */}
      <div className="absolute -top-10 -right-10 w-32 h-32 bg-cyan/20 rounded-full blur-3xl pointer-events-none" aria-hidden />

      <div className="flex items-center justify-between gap-3 mb-4 relative z-10">
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-8 h-8 shrink-0 rounded-lg bg-cyan/20 flex items-center justify-center" aria-hidden>
            <Wallet size={16} className="text-cyan" />
          </div>
          <h3 className="truncate text-sm font-medium">EduCoins</h3>
        </div>
        {user && loading && (
          <Loader2 size={14} className="shrink-0 motion-safe:animate-spin text-muted-foreground" aria-hidden />
        )}
      </div>

      <p className="text-3xl font-display font-bold tabular-nums gradient-text-cyan relative z-10">
        {displayBalance === null ? (
          <>
            <span className="text-muted-foreground text-xl" aria-hidden>—</span>
            {user && loading && <span className="sr-only">Loading balance</span>}
          </>
        ) : (
          displayBalance.toLocaleString()
        )}
      </p>

      {/* Transaction list */}
      <div className="mt-4 space-y-2 relative z-10">
        {state.transactions.length === 0 ? (
          <p className="text-xs text-muted-foreground">No transactions yet</p>
        ) : (
          state.transactions.slice(0, 3).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="shrink-0" aria-hidden>
                  {tx.type === "earn" ? (
                    <ArrowDownLeft size={14} className="text-emerald" />
                  ) : (
                    <ArrowUpRight size={14} className="text-destructive" />
                  )}
                </span>
                <span className="min-w-0 truncate text-muted-foreground" title={tx.label}>{tx.label}</span>
              </div>
              <span className={`shrink-0 tabular-nums font-medium ${tx.type === "earn" ? "text-emerald" : "text-destructive"}`}>
                {tx.amount > 0 ? "+" : ""}{tx.amount}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default WalletCard;
