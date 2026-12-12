// Mirrors api/_photos-manifest.ts — kept here so the public gallery and the
// admin photo manager share one definition instead of redeclaring it.
export type Photo = { filename: string; alt: string };

// What the admin dashboard needs on top of the public shape, to toggle
// visibility and reorder the homepage gallery.
export type ManagedPhoto = Photo & { visible: boolean; sortOrder: number };
