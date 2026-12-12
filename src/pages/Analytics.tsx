import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Loader2, RefreshCw, Users, Eye, Clock, Bot, ChevronUp, ChevronDown, Image as ImageIcon } from "lucide-react";

const TOKEN_KEY = "biodata.analyticsToken";

type Breakdown = { label: string; visits: number };

type Visit = {
    id: number;
    created_at: string;
    visitor_id: string | null;
    ip: string | null;
    country: string | null;
    region: string | null;
    city: string | null;
    timezone: string | null;
    browser: string | null;
    browser_version: string | null;
    os: string | null;
    device_type: string | null;
    device_model: string | null;
    is_bot: boolean;
    path: string | null;
    referrer_host: string | null;
    duration_ms: number | null;
    user_agent: string | null;
    details: Record<string, unknown> | null;
};

type Stats = {
    totals: {
        total?: number;
        unique_visitors?: number;
        last_24h?: number;
        last_7d?: number;
        last_30d?: number;
        bots?: number;
        avg_duration_ms?: number | null;
    };
    daily: Array<{ day: string; visits: number; visitors: number }>;
    countries: Breakdown[];
    cities: Breakdown[];
    devices: Breakdown[];
    browsers: Breakdown[];
    operatingSystems: Breakdown[];
    referrers: Breakdown[];
    paths: Breakdown[];
    recent: Visit[];
};

function formatDuration(ms: number | null | undefined) {
    if (!ms || ms < 0) return "—";
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function formatDay(day: string) {
    return new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const StatTile = ({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: string | number }) => (
    <Card className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide">
            <Icon className="w-3.5 h-3.5" />
            {label}
        </div>
        <div className="mt-2 text-2xl font-semibold text-foreground">{value}</div>
    </Card>
);

const BarList = ({ title, rows }: { title: string; rows: Breakdown[] }) => {
    const max = Math.max(1, ...rows.map((row) => row.visits));
    return (
        <Card className="p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>
            {rows.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
            <div className="space-y-2">
                {rows.map((row) => (
                    <div key={row.label} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="truncate text-foreground">{row.label}</span>
                            <span className="tabular-nums text-muted-foreground">{row.visits}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted">
                            <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${Math.max(2, (row.visits / max) * 100)}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </Card>
    );
};

type ChartTooltipProps = {
    active?: boolean;
    payload?: Array<{ value: number }>;
    label?: string;
};

const ChartTooltip = ({ active, payload, label }: ChartTooltipProps) => {
    if (!active || !payload?.length || !label) return null;
    return (
        <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
            <div className="font-medium text-foreground">{formatDay(label)}</div>
            <div className="mt-1 text-muted-foreground">
                {payload[0].value} visit{payload[0].value === 1 ? "" : "s"}
            </div>
        </div>
    );
};

type Photo = { filename: string; alt: string; visible: boolean; sortOrder: number };

const PhotoManager = ({ token }: { token: string }) => {
    const [photos, setPhotos] = useState<Photo[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        fetch("/api/photos", { headers: { "x-analytics-token": token } })
            .then((response) => response.json())
            .then((data: { photos?: Photo[] }) => {
                if (!cancelled) setPhotos(data.photos ?? []);
            })
            .catch(() => !cancelled && setError("Could not load photos."))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [token]);

    const move = (index: number, direction: -1 | 1) => {
        setPhotos((current) => {
            if (!current) return current;
            const next = [...current];
            const target = index + direction;
            if (target < 0 || target >= next.length) return current;
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });
        setDirty(true);
    };

    const toggleVisible = (filename: string) => {
        setPhotos((current) =>
            current?.map((photo) => (photo.filename === filename ? { ...photo, visible: !photo.visible } : photo)) ?? current,
        );
        setDirty(true);
    };

    const save = async () => {
        if (!photos) return;
        setSaving(true);
        setError(null);
        try {
            const response = await fetch("/api/photos", {
                method: "PUT",
                headers: { "Content-Type": "application/json", "x-analytics-token": token },
                body: JSON.stringify({
                    photos: photos.map((photo, index) => ({ filename: photo.filename, visible: photo.visible, sortOrder: index })),
                }),
            });
            const data = await response.json().catch(() => null);
            if (!response.ok) {
                setError(data?.error ?? "Could not save the photo selection.");
                toast.error(data?.error ?? "Could not save the photo selection.");
                return;
            }
            setPhotos(data.photos ?? photos);
            setDirty(false);
            toast.success("Gallery updated.");
        } catch {
            setError("Could not reach the server.");
            toast.error("Could not reach the server.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4" />
                    Homepage gallery
                </h3>
                <Button size="sm" onClick={() => void save()} disabled={!dirty || saving || !photos}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                    Save changes
                </Button>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
                Checked photos show on the homepage gallery, in this order. Unchecked ones stay available here but won't be shown.
            </p>
            {error && <p className="text-sm text-destructive mb-3">{error}</p>}
            {loading && <p className="text-sm text-muted-foreground">Loading photos…</p>}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos?.map((photo, index) => (
                    <div
                        key={photo.filename}
                        className={`rounded-lg border p-2 space-y-2 ${photo.visible ? "border-primary/50 bg-primary/5" : "border-border"}`}
                    >
                        <div className="aspect-[4/5] overflow-hidden rounded-md bg-muted">
                            <img src={`/photos/${photo.filename}`} alt={photo.alt} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-1.5 text-xs text-foreground">
                                <Checkbox checked={photo.visible} onCheckedChange={() => toggleVisible(photo.filename)} />
                                Show
                            </label>
                            <div className="flex gap-1">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-6 w-6"
                                    disabled={index === 0}
                                    onClick={() => move(index, -1)}
                                >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-6 w-6"
                                    disabled={index === (photos?.length ?? 0) - 1}
                                    onClick={() => move(index, 1)}
                                >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </Card>
    );
};

const Analytics = () => {
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? "");
    const [input, setInput] = useState("");
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [includeBots, setIncludeBots] = useState(false);
    const [expanded, setExpanded] = useState<number | null>(null);

    const load = useMemo(
        () => async (currentToken: string, withBots: boolean) => {
            if (!currentToken) return;
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/stats?includeBots=${withBots}`, {
                    headers: { "x-analytics-token": currentToken },
                });
                if (response.status === 401) {
                    setError("Wrong token.");
                    localStorage.removeItem(TOKEN_KEY);
                    setToken("");
                    return;
                }
                if (!response.ok) {
                    const body = await response.json().catch(() => ({}));
                    setError(body.error ?? "Could not load stats.");
                    return;
                }
                setStats(await response.json());
            } catch {
                setError("Could not reach the stats endpoint.");
            } finally {
                setLoading(false);
            }
        },
        [],
    );

    useEffect(() => {
        void load(token, includeBots);
    }, [token, includeBots, load]);

    if (!token) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <Card className="w-full max-w-sm p-6 space-y-4">
                    <div>
                        <h1 className="text-lg font-semibold text-foreground">Visitor analytics</h1>
                        <p className="text-sm text-muted-foreground mt-1">Enter the access token to continue.</p>
                    </div>
                    <form
                        className="space-y-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            localStorage.setItem(TOKEN_KEY, input);
                            setToken(input);
                        }}
                    >
                        <Input
                            type="password"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            placeholder="Access token"
                            autoFocus
                        />
                        <Button type="submit" className="w-full">
                            Open dashboard
                        </Button>
                    </form>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                </Card>
            </div>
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
                        <Button variant="outline" size="sm" onClick={() => void load(token, includeBots)} disabled={loading}>
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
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

                <Card className="p-4">
                    <h3 className="text-sm font-semibold text-foreground mb-4">Visits per day</h3>
                    <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats?.daily ?? []} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                                <defs>
                                    <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.28} />
                                        <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="day"
                                    tickFormatter={formatDay}
                                    tickLine={false}
                                    axisLine={false}
                                    minTickGap={24}
                                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tickLine={false}
                                    axisLine={false}
                                    width={44}
                                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                                />
                                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(var(--border))" }} />
                                <Area
                                    type="monotone"
                                    dataKey="visits"
                                    stroke="hsl(var(--primary))"
                                    strokeWidth={2}
                                    fill="url(#visitsFill)"
                                    activeDot={{ r: 4, strokeWidth: 2, stroke: "hsl(var(--card))" }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <BarList title="Countries" rows={stats?.countries ?? []} />
                    <BarList title="Cities" rows={stats?.cities ?? []} />
                    <BarList title="Device type" rows={stats?.devices ?? []} />
                    <BarList title="Browsers" rows={stats?.browsers ?? []} />
                    <BarList title="Operating systems" rows={stats?.operatingSystems ?? []} />
                    <BarList title="Referrers" rows={stats?.referrers ?? []} />
                </div>

                <PhotoManager token={token} />

                <Card className="p-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">Recent visits</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                                    <th className="py-2 pr-3 font-medium">When</th>
                                    <th className="py-2 pr-3 font-medium">Location</th>
                                    <th className="py-2 pr-3 font-medium">Device</th>
                                    <th className="py-2 pr-3 font-medium">Browser</th>
                                    <th className="py-2 pr-3 font-medium">Stay</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(stats?.recent ?? []).map((visit) => (
                                    <tr
                                        key={visit.id}
                                        className="border-t border-border align-top cursor-pointer hover:bg-muted/50"
                                        onClick={() => setExpanded(expanded === visit.id ? null : visit.id)}
                                    >
                                        <td className="py-2 pr-3 whitespace-nowrap">
                                            {new Date(visit.created_at).toLocaleString()}
                                            {visit.is_bot && <span className="ml-1.5 text-xs text-muted-foreground">bot</span>}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {[visit.city, visit.region, visit.country].filter(Boolean).join(", ") || "Unknown"}
                                            {expanded === visit.id && (
                                                <div className="mt-1 text-xs text-muted-foreground break-all">
                                                    IP {visit.ip ?? "—"} · TZ {visit.timezone ?? "—"} · visitor{" "}
                                                    {visit.visitor_id?.slice(0, 8) ?? "—"}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {visit.device_model ?? visit.device_type ?? "—"}
                                            <div className="text-xs text-muted-foreground">{visit.os ?? "—"}</div>
                                            {expanded === visit.id && (
                                                <div className="mt-1 text-xs text-muted-foreground break-all">
                                                    {visit.user_agent}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {visit.browser ?? "—"}
                                            <div className="text-xs text-muted-foreground">{visit.browser_version ?? ""}</div>
                                            {expanded === visit.id && visit.details && (
                                                <div className="mt-1 text-xs text-muted-foreground break-all">
                                                    {JSON.stringify(visit.details)}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-2 pr-3 whitespace-nowrap">{formatDuration(visit.duration_ms)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {!loading && (stats?.recent?.length ?? 0) === 0 && (
                            <p className="py-4 text-sm text-muted-foreground">No visits recorded yet.</p>
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default Analytics;
