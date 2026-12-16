import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import BottomNav from "./BottomNav";
import DesktopSidebar from "./DesktopSidebar";
import NotificationCenter from "./NotificationCenter";

const routeTitles: Record<string, string> = {
  "/": "Home",
  "/learning": "Learning",
  "/quests": "Quests",
  "/market": "Market",
  "/facilities": "Facilities",
  "/admin": "Command Center",
};

const MainLayout = () => {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const title = routeTitles[location.pathname];
    document.title = title ? `${title} · EduVibe` : "EduVibe";

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex w-full">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <DesktopSidebar />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 pb-20 md:pb-0 overflow-y-auto relative outline-none"
      >
        {/* Header bar with notification bell */}
        <div className="sticky top-0 z-40 flex items-center justify-end p-3 md:p-4">
          <NotificationCenter />
        </div>
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default MainLayout;
