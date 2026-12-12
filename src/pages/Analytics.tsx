import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, RefreshCw, Users, Eye, Clock, Bot, LogOut, Star } from "lucide-react";
import BarList from "@/components/analytics/BarList";
import FlushDataButton from "@/components/analytics/FlushDataButton";
import LoginGate from "@/components/analytics/LoginGate";
import PhotoManager from "@/components/analytics/PhotoManager";
import RecentVisitsTable from "@/components/analytics/RecentVisitsTable";
import ReviewsTable from "@/components/analytics/ReviewsTable";
import StatTile from "@/components/analytics/StatTile";
import VisitsChart from "@/components/analytics/VisitsChart";
import { useAnalyticsToken } from "@/hooks/use-analytics-token";
import { useReviews } from "@/hooks/use-reviews";
import { useStats } from "@/hooks/use-stats";
import { authedFetch } from "@/lib/api-client";
import { formatDuration } from "@/lib/format";

const Analytics = () => {
    const { token, setToken, logout } = useAnalyticsToken();
    const [includeBots, setIncludeBots] = useState(false);
    const [loginError, setLoginError] = useState<string | null>(null);
    const [loggingIn, setLoggingIn] = useState(false);

    const handleUnauthorized = () => {
        setLoginError("Your session expired — please sign in again.");
        logout();
    };

    const { stats, loading, error, reload, hasLoadedOnce } = useStats(token, includeBots, handleUnauthorized);
    const { reviews, loading: reviewsLoading, reload: reloadReviews } = useReviews(token, handleUnauthorized);

    const handleLogin = async (email: string, password: string) => {
        setLoggingIn(true);
        setLoginError(null);

        // /api/login checks email+password server-side and only ever returns a
        // token once they're confirmed valid — so the dashboard never mounts
        // on an unverified token in the first place (no credentials check is
        // done here).
        const result = await authedFetch<{ token: string }>("/api/login", "", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });

        setLoggingIn(false);
        if (!result.ok || !result.data?.token) {
            setLoginError(result.error ?? "Invalid email or password");
            return;
        }
        setToken(result.data.token);
    };

    if (!token) {
        return (
            <LoginGate
                error={loginError}
                loading={loggingIn}
                onSubmit={(email, password) => void handleLogin(email, password)}
            />
        );
    }

    // A login-verified token is always valid, but the first /api/stats call
    // still takes a moment — show a loading screen instead of a dashboard
    // full of zeros while that first response is in flight.
    if (!hasLoadedOnce) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const totals = stats?.totals ?? {};
    const avgRating = reviews?.length ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : "—";

    return (
        <div className="min-h-screen bg-background px-4 py-8">
            <div className="mx-auto max-w-5xl space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold text-foreground">Visitor analytics</h1>
                        <p className="text-sm text-muted-foreground">Every page load, with device and approximate location.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => setIncludeBots((value) => !value)}>
                            <Bot className="w-4 h-4 mr-1.5" />
                            {includeBots ? "Hide bots" : "Show bots"}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => void reload()} disabled={loading}>
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                        </Button>
                        <Button variant="outline" size="sm" onClick={logout}>
                            <LogOut className="w-4 h-4 mr-1.5" />
                            Log out
                        </Button>
                    </div>
                </header>

                {error && <Card className="p-4 text-sm text-destructive">{error}</Card>}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    <StatTile icon={Eye} label="Total visits" value={totals.total ?? 0} />
                    <StatTile icon={Users} label="Unique devices" value={totals.unique_visitors ?? 0} />
                    <StatTile icon={Eye} label="Last 24h" value={totals.last_24h ?? 0} />
                    <StatTile icon={Eye} label="Last 7 days" value={totals.last_7d ?? 0} />
                    <StatTile icon={Clock} label="Avg. time" value={formatDuration(totals.avg_duration_ms)} />
                    <StatTile icon={Star} label="Reviews" value={reviews?.length ?? 0} />
                    <StatTile icon={Star} label="Avg. rating" value={avgRating} />
                </div>

                <VisitsChart daily={stats?.daily ?? []} />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <BarList title="Countries" rows={stats?.countries ?? []} />
                    <BarList title="Cities" rows={stats?.cities ?? []} />
                    <BarList title="Device type" rows={stats?.devices ?? []} />
                    <BarList title="Browsers" rows={stats?.browsers ?? []} />
                    <BarList title="Operating systems" rows={stats?.operatingSystems ?? []} />
                    <BarList title="Referrers" rows={stats?.referrers ?? []} />
                </div>

                <PhotoManager token={token} onUnauthorized={handleUnauthorized} />

                <ReviewsTable reviews={reviews ?? []} loading={reviewsLoading} />

                <RecentVisitsTable visits={stats?.recent ?? []} loading={loading} />

                <Card className="p-4 border-destructive/30 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-semibold text-foreground">Danger zone</h3>
                        <p className="text-xs text-muted-foreground">
                            Permanently delete every recorded visit and review. Your photo gallery is unaffected.
                        </p>
                    </div>
                    <FlushDataButton
                        token={token}
                        onUnauthorized={handleUnauthorized}
                        onFlushed={() => {
                            void reload();
                            void reloadReviews();
                        }}
                    />
                </Card>
            </div>
        </div>
    );
};

export default Analytics;
