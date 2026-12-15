import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  getSession: vi.fn(),
  maybeSingle: vi.fn(),
  from: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: mocks.onAuthStateChange,
      getSession: mocks.getSession,
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: mocks.signOut,
    },
    from: mocks.from,
  },
}));

import { AuthProvider, useAuth } from "./useAuth";

const session = (id: string) => ({ user: { id, email: `${id}@example.test` } });

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;
const renderAuth = () => renderHook(() => useAuth(), { wrapper });

beforeEach(() => {
  mocks.onAuthStateChange.mockReset();
  mocks.getSession.mockReset();
  mocks.maybeSingle.mockReset();
  mocks.from.mockReset();
  mocks.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  mocks.from.mockReturnValue({
    select: () => ({ eq: () => ({ maybeSingle: mocks.maybeSingle }) }),
  });
});

describe("AuthProvider role mapping", () => {
  it("defaults to student when the user has no user_roles row", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: session("u1") } });
    mocks.maybeSingle.mockResolvedValue({ data: null });

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.role).toBe("student"));
    expect(result.current.loading).toBe(false);
    expect(result.current.user?.id).toBe("u1");
    expect(mocks.from).toHaveBeenCalledWith("user_roles");
  });

  it("maps a teacher role row through", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: session("u2") } });
    mocks.maybeSingle.mockResolvedValue({ data: { role: "teacher" } });

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.role).toBe("teacher"));
  });

  it("leaves role null and user null when there is no session", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.role).toBeNull();
    expect(result.current.user).toBeNull();
    expect(mocks.maybeSingle).not.toHaveBeenCalled();
  });

  it("defers the role query out of the onAuthStateChange callback", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    mocks.maybeSingle.mockResolvedValue({ data: { role: "admin" } });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.loading).toBe(false));

    const callback = mocks.onAuthStateChange.mock.calls[0][0];
    act(() => callback("SIGNED_IN", session("u3")));

    // The query is queued on a timer, not issued synchronously inside the
    // Supabase subscription handler (which could deadlock).
    expect(mocks.maybeSingle).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.role).toBe("admin"));
  });
});
