import { Star } from "lucide-react";

type StarRatingProps = { value: number; max?: number; size?: string; className?: string };

/** Read-only star display — for the interactive picker, see ReviewPrompt.tsx. */
const StarRating = ({ value, max = 5, size = "h-4 w-4", className = "" }: StarRatingProps) => (
    <div className={`flex gap-0.5 ${className}`}>
        {Array.from({ length: max }, (_, index) => index + 1).map((n) => (
            <Star key={n} className={`${size} ${n <= value ? "fill-gold text-gold" : "text-muted-foreground/40"}`} />
        ))}
    </div>
);

export default StarRating;
