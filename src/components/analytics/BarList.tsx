import { Card } from "@/components/ui/card";
import type { Breakdown } from "@/types/analytics";

type BarListProps = { title: string; rows: Breakdown[] };

const BarList = ({ title, rows }: BarListProps) => {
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

export default BarList;
