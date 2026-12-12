import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { formatDay } from "@/lib/format";
import type { Stats } from "@/types/analytics";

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

const VisitsChart = ({ daily }: { daily: Stats["daily"] }) => (
    <Card className="p-4">
        <h3 className="text-sm font-semibold text-foreground mb-4">Visits per day</h3>
        <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={daily} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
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
);

export default VisitsChart;
