import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, RefreshCw, Users, Eye, Clock, Bot, LogOut } from "lucide-react";
import BarList from "@/components/analytics/BarList";
import PhotoManager from "@/components/analytics/PhotoManager";
import RecentVisitsTable from "@/components/analytics/RecentVisitsTable";
import StatTile from "@/components/analytics/StatTile";
import TokenGate from "@/components/analytics/TokenGate";
import VisitsChart from "@/components/analytics/VisitsChart";
import { useAnalyticsToken } from "@/hooks/use-analytics-token";
import { useStats } from "@/hooks/use-stats";
import { formatDuration } from "@/lib/format";

const Analytics = () => {
    const { token, setToken, logout } = useAnalyticsToken();
    const [includeBots, setIncludeBots] = useState(false);
    const [loginError, setLoginError] = useState<string | null>(null);

    const handleUnauthorized = () => {
        setLoginError("Wrong token.");
        logout();
    };

    const { stats, loading, error, reload } = useStats(token, includeBots, handleUnauthorized);

    if (!token) {
        return (
            <TokenGate
                error={loginError}
                onSubmit={(value) => {
                    setLoginError(null);
                    setToken(value);
                }}
            />
        );
    }

    const totals = stats?.totals ?? {};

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

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <StatTile icon={Eye} label="Total visits" value={totals.total ?? 0} />
                    <StatTile icon={Users} label="Unique devices" value={totals.unique_visitors ?? 0} />
                    <StatTile icon={Eye} label="Last 24h" value={totals.last_24h ?? 0} />
                    <StatTile icon={Eye} label="Last 7 days" value={totals.last_7d ?? 0} />
                    <StatTile icon={Clock} label="Avg. time" value={formatDuration(totals.avg_duration_ms)} />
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

                <RecentVisitsTable visits={stats?.recent ?? []} loading={loading} />
            </div>
        </div>
    );
};

export default Analytics;
