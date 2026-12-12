// Whether this device has already dealt with the review popup — submitted or
// dismissed, either way it shouldn't show again, so a refresh doesn't nag.
const STORAGE_KEY = "biodata.reviewPrompt";

type PromptState = { status: "submitted" | "dismissed"; at: string };

export function hasSeenReviewPrompt(): boolean {
    try {
        return window.localStorage.getItem(STORAGE_KEY) !== null;
    } catch {
        return false;
    }
}

export function markReviewPromptSeen(status: PromptState["status"]) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ status, at: new Date().toISOString() }));
    } catch {
        // Private mode / storage disabled — worst case the popup reappears next visit.
    }
}
