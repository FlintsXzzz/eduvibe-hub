import { Home, BookOpen, Swords, ShoppingBag, Building2, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Role = "student" | "teacher" | "admin";

export interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  /** When set, the link is only shown to these roles. */
  roles?: Role[];
}

/**
 * Single source of truth for app navigation.
 *
 * BottomNav and DesktopSidebar previously each declared the same five routes
 * independently, which had already drifted: the mobile bar labelled
 * `/learning` "Learn" and `/facilities` "Facility" while the desktop sidebar
 * used "Learning" and "Facilities". One list means one label.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/learning", icon: BookOpen, label: "Learning" },
  { to: "/quests", icon: Swords, label: "Quests" },
  { to: "/market", icon: ShoppingBag, label: "Market" },
  { to: "/facilities", icon: Building2, label: "Facilities" },
];

/** Role-gated, so it is not part of the main list. */
export const ADMIN_NAV_ITEM: NavItem = {
  to: "/admin",
  icon: Shield,
  label: "Command Center",
  roles: ["teacher", "admin"],
};

export const canSee = (item: NavItem, role: Role | null | undefined) =>
  !item.roles || (role != null && item.roles.includes(role));
