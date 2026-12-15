import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute, TeacherRoute } from "./RouteGuards";
import { useAuth } from "@/hooks/useAuth";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

type AuthValue = ReturnType<typeof useAuth>;

const setAuth = (value: Partial<AuthValue>) => {
  mockedUseAuth.mockReturnValue(value as AuthValue);
};

const renderGuarded = (element: React.ReactNode, path = "/protected") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/auth" element={<div>auth page</div>} />
        <Route path="/" element={<div>home page</div>} />
        <Route path="/protected" element={element} />
        <Route path="/admin" element={element} />
      </Routes>
    </MemoryRouter>,
  );

const spinner = (container: HTMLElement) =>
  container.querySelector(".animate-spin");

beforeEach(() => {
  mockedUseAuth.mockReset();
});

describe("ProtectedRoute", () => {
  it("shows a spinner while auth is loading", () => {
    setAuth({ loading: true, user: null });
    const { container } = renderGuarded(
      <ProtectedRoute><div>secret</div></ProtectedRoute>,
    );
    expect(spinner(container)).not.toBeNull();
    expect(screen.queryByText("secret")).toBeNull();
  });

  it("redirects anonymous visitors to /auth", () => {
    setAuth({ loading: false, user: null });
    renderGuarded(<ProtectedRoute><div>secret</div></ProtectedRoute>);
    expect(screen.getByText("auth page")).toBeTruthy();
    expect(screen.queryByText("secret")).toBeNull();
  });

  it("renders children for an authenticated user", () => {
    setAuth({ loading: false, user: { id: "u1" } as AuthValue["user"] });
    renderGuarded(<ProtectedRoute><div>secret</div></ProtectedRoute>);
    expect(screen.getByText("secret")).toBeTruthy();
  });
});

describe("TeacherRoute", () => {
  it("shows a spinner while auth is loading", () => {
    setAuth({ loading: true, role: null });
    const { container } = renderGuarded(
      <TeacherRoute><div>staff</div></TeacherRoute>,
      "/admin",
    );
    expect(spinner(container)).not.toBeNull();
  });

  it("redirects students to the home page", () => {
    setAuth({ loading: false, role: "student" });
    renderGuarded(<TeacherRoute><div>staff</div></TeacherRoute>, "/admin");
    expect(screen.getByText("home page")).toBeTruthy();
    expect(screen.queryByText("staff")).toBeNull();
  });

  it("allows teachers", () => {
    setAuth({ loading: false, role: "teacher" });
    renderGuarded(<TeacherRoute><div>staff</div></TeacherRoute>, "/admin");
    expect(screen.getByText("staff")).toBeTruthy();
  });

  it("allows admins", () => {
    setAuth({ loading: false, role: "admin" });
    renderGuarded(<TeacherRoute><div>staff</div></TeacherRoute>, "/admin");
    expect(screen.getByText("staff")).toBeTruthy();
  });
});
