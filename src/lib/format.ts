/** "3m 45s", "12s", or "—" for missing/negative durations. */
export function formatDuration(ms: number | null | undefined): string {
    if (!ms || ms < 0) return "—";
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

/** A `YYYY-MM-DD` day string as "Jan 5". */
export function formatDay(day: string): string {
    return new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
