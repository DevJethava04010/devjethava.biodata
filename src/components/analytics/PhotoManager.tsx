import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, ChevronUp, ChevronDown, Image as ImageIcon } from "lucide-react";
import { authedFetch } from "@/lib/api-client";
import type { ManagedPhoto } from "@/types/photo";

type PhotoManagerProps = { token: string; onUnauthorized: () => void };

const PhotoManager = ({ token, onUnauthorized }: PhotoManagerProps) => {
    const [photos, setPhotos] = useState<ManagedPhoto[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        authedFetch<{ photos: ManagedPhoto[] }>("/api/photos", token).then((result) => {
            if (cancelled) return;
            setLoading(false);
            if (!result.ok) {
                if (result.status === 401) return onUnauthorized();
                return setError(result.error ?? "Could not load photos.");
            }
            setPhotos(result.data?.photos ?? []);
        });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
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

        const result = await authedFetch<{ photos: ManagedPhoto[] }>("/api/photos", token, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                photos: photos.map((photo, index) => ({ filename: photo.filename, visible: photo.visible, sortOrder: index })),
            }),
        });

        setSaving(false);
        if (!result.ok) {
            if (result.status === 401) return onUnauthorized();
            const message = result.error ?? "Could not save the photo selection.";
            setError(message);
            toast.error(message);
            return;
        }

        setPhotos(result.data?.photos ?? photos);
        setDirty(false);
        toast.success("Gallery updated.");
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

export default PhotoManager;
