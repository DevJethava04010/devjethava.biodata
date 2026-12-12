import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Shown while /api/photos is loading, and if it ever fails — the gallery
// should never come up empty.
const FALLBACK_PHOTOS = [
    { filename: "gallery-4.png", alt: "Casual" },
    { filename: "20251022_180730.jpg", alt: "Traditional" },
    { filename: "gallery-3.jpg", alt: "Travel" },
];

type Photo = { filename: string; alt: string };

// iOS-style frosted glass: a light translucent tint plus blur, independent of
// the site's own light/dark theme since these buttons sit on top of photos.
const ARROW_BUTTON_CLASS =
    "absolute top-1/2 -translate-y-1/2 flex items-center justify-center h-9 w-9 rounded-full bg-background/70 border border-gold-light/50 text-foreground backdrop-blur-sm transition-all duration-200 hover:bg-background/90 hover:border-gold hover:scale-110 active:scale-95";

const PhotoGallery = () => {
    const [photos, setPhotos] = useState<Photo[]>(FALLBACK_PHOTOS);
    const [selected, setSelected] = useState<number | null>(null);
    // Tracks which way we just navigated, so the lightbox image slides in from that side.
    const [direction, setDirection] = useState<"prev" | "next">("next");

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

    const go = (step: 1 | -1) => {
        setDirection(step === 1 ? "next" : "prev");
        setSelected((current) => (current === null ? current : (current + step + photos.length) % photos.length));
    };

    // Arrow keys navigate the lightbox while it's open.
    useEffect(() => {
        if (selected === null) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "ArrowRight") go(1);
            if (event.key === "ArrowLeft") go(-1);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected, photos.length]);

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
                <DialogContent className="max-w-2xl border-gold/30 bg-card p-2 overflow-hidden">
                    {selected !== null && (
                        <div className="relative">
                            <img
                                key={selected}
                                src={`/photos/${photos[selected].filename}`}
                                alt={photos[selected].alt}
                                className={`w-full rounded-md object-contain max-h-[80vh] animate-in fade-in duration-300 ${
                                    direction === "next" ? "slide-in-from-right-8" : "slide-in-from-left-8"
                                }`}
                            />

                            {photos.length > 1 && (
                                <>
                                    <button
                                        onClick={() => go(-1)}
                                        aria-label="Previous photo"
                                        className={`left-2 ${ARROW_BUTTON_CLASS}`}
                                    >
                                        <ChevronLeft className="h-5 w-5" />
                                    </button>
                                    <button
                                        onClick={() => go(1)}
                                        aria-label="Next photo"
                                        className={`right-2 ${ARROW_BUTTON_CLASS}`}
                                    >
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
};

export default PhotoGallery;
