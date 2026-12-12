import { useState } from "react";
import { Card } from "@/components/ui/card";
import StarRating from "@/components/StarRating";
import type { Review } from "@/types/review";

const ReviewsTable = ({ reviews, loading }: { reviews: Review[]; loading: boolean }) => {
    const [expanded, setExpanded] = useState<number | null>(null);

    return (
        <Card className="p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">Reviews</h3>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                            <th className="py-2 pr-3 font-medium">When</th>
                            <th className="py-2 pr-3 font-medium">Reviewer</th>
                            <th className="py-2 pr-3 font-medium">Rating</th>
                            <th className="py-2 pr-3 font-medium">Comment</th>
                            <th className="py-2 pr-3 font-medium">Device</th>
                        </tr>
                    </thead>
                    <tbody>
                        {reviews.map((review) => (
                            <tr
                                key={review.id}
                                className="border-t border-border align-top cursor-pointer hover:bg-muted/50"
                                onClick={() => setExpanded(expanded === review.id ? null : review.id)}
                            >
                                <td className="py-2 pr-3 whitespace-nowrap">{new Date(review.created_at).toLocaleString()}</td>
                                <td className="py-2 pr-3">{review.name}</td>
                                <td className="py-2 pr-3">
                                    <StarRating value={review.rating} />
                                </td>
                                <td className="py-2 pr-3 max-w-xs">
                                    {review.comment || <span className="text-muted-foreground">—</span>}
                                </td>
                                <td className="py-2 pr-3">
                                    {[review.city, review.region, review.country].filter(Boolean).join(", ") || "Unknown"}
                                    <div className="text-xs text-muted-foreground">
                                        {review.device_model ?? review.device_type ?? "—"} · {review.browser ?? "—"}
                                    </div>
                                    {expanded === review.id && (
                                        <div className="mt-1 text-xs text-muted-foreground break-all">
                                            IP {review.ip ?? "—"} · {review.os ?? "—"} · visitor{" "}
                                            {review.visitor_id?.slice(0, 8) ?? "—"}
                                            <br />
                                            {review.user_agent}
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!loading && reviews.length === 0 && <p className="py-4 text-sm text-muted-foreground">No reviews yet.</p>}
            </div>
        </Card>
    );
};

export default ReviewsTable;
