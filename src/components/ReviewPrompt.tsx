import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, MessageCircleHeart, Star, X } from "lucide-react";
import { getSessionId, getVisitorId } from "@/lib/visitor-id";
import { hasSeenReviewPrompt, markReviewPromptSeen } from "@/lib/review-prompt-state";

const SHOW_AFTER_MS = 5000;

const RATING_EMOJI = ["😞", "🙁", "😐", "🙂", "😍"];
const RATING_LABEL = ["Not great", "Could be better", "It's okay", "Pretty good", "Loved it"];

const ReviewPrompt = () => {
    const [open, setOpen] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [name, setName] = useState("");
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState("");

    useEffect(() => {
        if (hasSeenReviewPrompt()) return;
        const timer = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
        return () => clearTimeout(timer);
    }, []);

    const dismiss = () => {
        markReviewPromptSeen("dismissed");
        setOpen(false);
    };

    const canSubmit = name.trim().length > 0 && rating > 0;

    const submit = async () => {
        if (!canSubmit || submitting) return;
        setSubmitting(true);
        try {
            const response = await fetch("/api/reviews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    visitorId: getVisitorId(),
                    sessionId: getSessionId(),
                    name: name.trim(),
                    rating,
                    comment: comment.trim() || undefined,
                }),
            });
            if (!response.ok) throw new Error("Request failed");

            markReviewPromptSeen("submitted");
            setSubmitted(true);
            toast.success("Thanks for the review!");
            setTimeout(() => setOpen(false), 2200);
        } catch {
            toast.error("Could not submit your review — please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    if (!open) return null;

    const activeRating = hoverRating || rating;

    return (
        <Card
            role="dialog"
            aria-label="Leave a review"
            className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm border-gold-light/40 shadow-card animate-in fade-in slide-in-from-bottom-8 duration-300 print:hidden"
        >
            <button
                onClick={dismiss}
                aria-label="Dismiss"
                className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
                <X className="h-4 w-4" />
            </button>

            {submitted ? (
                <div className="p-5 text-center space-y-2">
                    <div className="text-3xl">{RATING_EMOJI[rating - 1]}</div>
                    <p className="text-sm font-medium text-foreground">Thanks for the review, {name.trim()}!</p>
                </div>
            ) : (
                <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2 pr-5">
                        <MessageCircleHeart className="h-4 w-4 text-gold shrink-0" />
                        <h3 className="text-sm font-semibold text-foreground">Enjoying this page?</h3>
                    </div>
                    <p className="text-xs text-muted-foreground">Leave a quick rating — it only takes a few seconds.</p>

                    <Input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Your name"
                        maxLength={100}
                    />

                    <div className="flex items-center justify-between">
                        <div className="flex gap-0.5" onMouseLeave={() => setHoverRating(0)}>
                            {[1, 2, 3, 4, 5].map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setRating(value)}
                                    onMouseEnter={() => setHoverRating(value)}
                                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                                    className="p-0.5"
                                >
                                    <Star
                                        className={`h-6 w-6 transition-colors ${
                                            value <= activeRating ? "fill-gold text-gold" : "text-muted-foreground/40"
                                        }`}
                                    />
                                </button>
                            ))}
                        </div>
                        {activeRating > 0 && (
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {RATING_EMOJI[activeRating - 1]} {RATING_LABEL[activeRating - 1]}
                            </span>
                        )}
                    </div>

                    <Textarea
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        placeholder="Add a comment (optional)"
                        maxLength={1000}
                        className="min-h-[60px] text-sm"
                    />

                    <Button onClick={() => void submit()} disabled={!canSubmit || submitting} className="w-full">
                        {submitting && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                        Submit
                    </Button>
                </div>
            )}
        </Card>
    );
};

export default ReviewPrompt;
