import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { trackVisit } from "@/lib/analytics";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Dashboard-only; keeps recharts out of the bundle every visitor downloads.
const Analytics = lazy(() => import("./pages/Analytics"));

const queryClient = new QueryClient();

const App = () => {
    useEffect(() => {
        void trackVisit();
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                    <Routes>
                        <Route path="/" element={<Index />} />
                        <Route
                            path="/analytics"
                            element={
                                <Suspense fallback={<div className="min-h-screen bg-background" />}>
                                    <Analytics />
                                </Suspense>
                            }
                        />
                        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </BrowserRouter>
            </TooltipProvider>
        </QueryClientProvider>
    );
};

export default App;
