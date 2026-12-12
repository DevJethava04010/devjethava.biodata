import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";

// Shown while /api/photos is loading, and if it ever fails — the gallery
// should never come up empty.
const FALLBACK_PHOTOS = [
    { filename: "gallery-4.png", alt: "Casual" },
    { filename: "20251022_180730.jpg", alt: "Traditional" },
    { filename: "gallery-3.jpg", alt: "Travel" },
];

type Photo = { filename: string; alt: string };

const PhotoGallery = () => {
    const [photos, setPhotos] = useState<Photo[]>(FALLBACK_PHOTOS);
    const [selected, setSelected] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;

        fetch("/api/photos")
            .then((response) => (response.ok ? response.json() : null))
            .then((data: { photos?: Photo[] } | null) => {
                if (cancelled || !data?.photos?.length) return;
                setPhotos(data.photos);
            })
            .catch(() => {
                // Keep showing the fallback photos.
            });

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {photos.map((photo, i) => (
                    <button
                        key={photo.filename}
                        onClick={() => setSelected(i)}
                        className="group relative aspect-[4/5] overflow-hidden rounded-lg border-2 border-gold-light/40 hover:border-gold transition-all duration-300"
                    >
                        <img
                            src={`/photos/${photo.filename}`}
                            alt={photo.alt}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 transition-colors duration-300" />
                    </button>
                ))}
            </div>

            <Dialog open={selected !== null} onOpenChange={() => setSelected(null)}>
                <DialogContent className="max-w-2xl border-gold/30 bg-card p-2">
                    {selected !== null && (
                        <img
                            src={`/photos/${photos[selected].filename}`}
                            alt={photos[selected].alt}
                            className="w-full rounded-md object-contain max-h-[80vh]"
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
};

export default PhotoGallery;
