import { useState } from "react";
import { Card } from "@/components/ui/card";
import { formatDuration } from "@/lib/format";
import type { Visit } from "@/types/analytics";

const RecentVisitsTable = ({ visits, loading }: { visits: Visit[]; loading: boolean }) => {
    const [expanded, setExpanded] = useState<number | null>(null);

    return (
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
                        {visits.map((visit) => (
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
                                        <div className="mt-1 text-xs text-muted-foreground break-all">{visit.user_agent}</div>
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
                {!loading && visits.length === 0 && <p className="py-4 text-sm text-muted-foreground">No visits recorded yet.</p>}
            </div>
        </Card>
    );
};

export default RecentVisitsTable;
