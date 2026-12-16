import React, { createContext, useCallback, useContext, useState, ReactNode } from "react";

export type UserRole = "student" | "teacher" | "admin";

export interface Transaction {
  id: string;
  label: string;
  amount: number;
  type: "earn" | "spend";
  date: string;
}

export interface StudentState {
  name: string;
  avatar: string;
  role: UserRole;
  xp: number;
  level: number;
  eduCoins: number;
  mood: string | null;
  transactions: Transaction[];
}

interface StudentContextType {
  state: StudentState;
  addXP: (amount: number) => void;
  spendCoins: (amount: number, label: string) => boolean;
  earnCoins: (amount: number, label: string) => void;
  setMood: (mood: string) => void;
  /** Replaces the demo XP/level with server values (profiles.xp). */
  hydrateProgress: (totalXp: number) => void;
}

/** XP required to reach `level + 1`. Uses a 1.5-power curve so higher levels demand disproportionately more XP. */
const xpForLevel = (level: number) => Math.floor(100 * Math.pow(level, 1.5));

/**
 * Inverse of the addXP loop: splits cumulative XP (profiles.xp, credited by
 * approve_quest_submission) into a level and the XP remainder within it.
 */
const deriveProgressFromTotalXp = (totalXp: number) => {
  let level = 1;
  let xp = Math.max(0, Math.floor(totalXp || 0));
  while (xp >= xpForLevel(level + 1)) {
    xp -= xpForLevel(level + 1);
    level++;
  }
  return { level, xp };
};

const defaultState: StudentState = {
  name: "Alex Rivera",
  avatar: "AR",
  role: "student",
  xp: 450,
  level: 3,
  eduCoins: 120,
  mood: null,
  transactions: [
    { id: "1", label: "Quest: Math Challenge", amount: 15, type: "earn", date: "Today" },
    { id: "2", label: "Cafeteria: Smoothie", amount: -8, type: "spend", date: "Today" },
    { id: "3", label: "Portfolio Export", amount: 25, type: "earn", date: "Yesterday" },
  ],
};

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export const StudentProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<StudentState>(defaultState);

  /**
   * Awards XP and automatically handles multi-level-ups in a single state
   * update — the while loop ensures a large XP grant can advance the student
   * several levels at once.
   */
  const addXP = (amount: number) => {
    setState((prev) => {
      let newXP = prev.xp + amount;
      let newLevel = prev.level;
      while (newXP >= xpForLevel(newLevel + 1)) {
        newXP -= xpForLevel(newLevel + 1);
        newLevel++;
      }
      return { ...prev, xp: newXP, level: newLevel };
    });
  };

  const earnCoins = (amount: number, label: string) => {
    setState((prev) => ({
      ...prev,
      eduCoins: prev.eduCoins + amount,
      transactions: [
        { id: Date.now().toString(), label, amount, type: "earn", date: "Now" },
        ...prev.transactions,
      ],
    }));
  };

  /**
   * Deducts `amount` coins and records the transaction.
   * Returns `false` (without mutating state) when the balance is insufficient —
   * callers must check the return value before assuming the purchase succeeded.
   */
  const spendCoins = (amount: number, label: string) => {
    if (state.eduCoins < amount) return false;
    setState((prev) => ({
      ...prev,
      eduCoins: prev.eduCoins - amount,
      transactions: [
        { id: Date.now().toString(), label, amount: -amount, type: "spend", date: "Now" },
        ...prev.transactions,
      ],
    }));
    return true;
  };

  const setMood = (mood: string) => setState((prev) => ({ ...prev, mood }));

  const hydrateProgress = useCallback((totalXp: number) => {
    setState((prev) => ({ ...prev, ...deriveProgressFromTotalXp(totalXp) }));
  }, []);

  return (
    <StudentContext.Provider value={{ state, addXP, spendCoins, earnCoins, setMood, hydrateProgress }}>
      {children}
    </StudentContext.Provider>
  );
};

/** Consumes the StudentContext. Must be called within a `StudentProvider` subtree. */
export const useStudent = () => {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error("useStudent must be used within StudentProvider");
  return ctx;
};

export { xpForLevel, deriveProgressFromTotalXp };
