import { Card } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

type StatTileProps = { icon: LucideIcon; label: string; value: string | number };

const StatTile = ({ icon: Icon, label, value }: StatTileProps) => (
    <Card className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide">
            <Icon className="w-3.5 h-3.5" />
            {label}
        </div>
        <div className="mt-2 text-2xl font-semibold text-foreground">{value}</div>
    </Card>
);

export default StatTile;
