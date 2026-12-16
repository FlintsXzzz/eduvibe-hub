import { lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StudentProvider } from "@/context/StudentContext";
import { AuthProvider } from "@/hooks/useAuth";
import { CoinAnimationProvider } from "@/components/ui/CoinAnimation";
import MainLayout from "@/components/layout/MainLayout";
import { ProtectedRoute, TeacherRoute } from "@/components/routing/RouteGuards";

const Index = lazy(() => import("./pages/Index"));
const Learning = lazy(() => import("./pages/Learning"));
const Quests = lazy(() => import("./pages/Quests"));
const Market = lazy(() => import("./pages/Market"));
const Facilities = lazy(() => import("./pages/Facilities"));
const TeacherDashboard = lazy(() => import("./pages/TeacherDashboard"));
const Auth = lazy(() => import("./pages/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
  </div>
);

const App = () => (
  <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <StudentProvider>
            <CoinAnimationProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/auth" element={<Auth />} />
                    <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
                      <Route path="/" element={<Index />} />
                      <Route path="/learning" element={<Learning />} />
                      <Route path="/quests" element={<Quests />} />
                      <Route path="/market" element={<Market />} />
                      <Route path="/facilities" element={<Facilities />} />
                      <Route path="/admin" element={<TeacherRoute><TeacherDashboard /></TeacherRoute>} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </CoinAnimationProvider>
          </StudentProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </MotionConfig>
);

export default App;
