// Every photo an admin can pick from, served statically from public/photos.
// Adding a new file here (and to public/photos) makes it selectable after the
// next deploy — no migration needed, it's picked up by ensurePhotosSchema().
export type ManifestPhoto = {
    filename: string;
    alt: string;
    defaultVisible: boolean;
};

export const PHOTO_MANIFEST: ManifestPhoto[] = [
    { filename: "gallery-4.png", alt: "Casual", defaultVisible: true },
    { filename: "20251022_180730.jpg", alt: "Traditional", defaultVisible: true },
    { filename: "gallery-3.jpg", alt: "Travel", defaultVisible: true },
    { filename: "gallery-1.png", alt: "Family Photo", defaultVisible: false },
    { filename: "gallery-2.png", alt: "Portrait", defaultVisible: false },
    { filename: "gallery-4-v2.png", alt: "Casual (alt)", defaultVisible: false },
    { filename: "20260202_211920.jpg", alt: "Candid", defaultVisible: false },
    { filename: "gallery-1-v1.jpg", alt: "Family Photo (alt)", defaultVisible: false },
    { filename: "gallery-2-v1.jpg", alt: "Portrait (alt)", defaultVisible: false },
    { filename: "gallery-3-v1.jpg", alt: "Travel (alt)", defaultVisible: false },
    { filename: "gallery-4-v1.jpg", alt: "Casual (alt 2)", defaultVisible: false },
];

export const MANIFEST_BY_FILENAME = new Map(PHOTO_MANIFEST.map((photo) => [photo.filename, photo]));
