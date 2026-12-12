import { useState } from "react";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Trash2 } from "lucide-react";
import { authedFetch } from "@/lib/api-client";

type FlushDataButtonProps = { token: string; onFlushed: () => void; onUnauthorized: () => void };

const FlushDataButton = ({ token, onFlushed, onUnauthorized }: FlushDataButtonProps) => {
    const [open, setOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canConfirm = email.trim().length > 0 && password.length > 0;

    const reset = () => {
        setEmail("");
        setPassword("");
        setError(null);
    };

    const confirmFlush = async () => {
        if (!canConfirm) return;
        setSubmitting(true);
        setError(null);

        const result = await authedFetch<{ ok: boolean }>("/api/flush", token, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });

        setSubmitting(false);
        if (!result.ok) {
            // 401 = the session token itself is no longer valid -> full re-login.
            // Anything else (403 wrong credentials, 503 no DB, 500) is specific
            // to this action -> keep the dialog open so they can correct it.
            if (result.status === 401) return onUnauthorized();
            setError(result.error ?? "Could not flush data.");
            return;
        }

        setOpen(false);
        reset();
        toast.success("All visits and reviews have been deleted.");
        onFlushed();
    };

    return (
        <>
            <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
                <Trash2 className="w-4 h-4 mr-1.5" />
                Flush all data
            </Button>

            <AlertDialog
                open={open}
                onOpenChange={(next) => {
                    setOpen(next);
                    if (!next) reset();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Flush all visitor data?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This permanently deletes every recorded visit and review. It cannot be undone.
                            Your homepage photo gallery selection is not affected. Confirm with your email
                            and password to continue.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <div className="space-y-2">
                        <Input
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Email"
                            autoComplete="username"
                            autoFocus
                        />
                        <Input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="Password"
                            autoComplete="current-password"
                        />
                        {error && <p className="text-sm text-destructive">{error}</p>}
                    </div>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                void confirmFlush();
                            }}
                            disabled={!canConfirm || submitting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {submitting && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
                            Flush data
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default FlushDataButton;
