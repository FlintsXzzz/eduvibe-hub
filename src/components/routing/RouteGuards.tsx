import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
  </div>
);

/**
 * Redirects unauthenticated visitors to `/auth`. Shows a spinner while the
 * initial session check is in-flight to avoid a flash-of-unauthenticated state.
 */
export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

/**
 * Restricts access to users whose role is `"teacher"` or `"admin"`.
 * Admins are intentionally included so they can also reach staff-only pages.
 * Students are redirected to the home page.
 */
export const TeacherRoute = ({ children }: { children: ReactNode }) => {
  const { role, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (role !== "teacher" && role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
};
