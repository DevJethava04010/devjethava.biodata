import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";

type LoginGateProps = {
    error: string | null;
    loading: boolean;
    onSubmit: (email: string, password: string) => void;
};

/** The sign-in screen shown before the dashboard unlocks — checked server-side, never locally. */
const LoginGate = ({ error, loading, onSubmit }: LoginGateProps) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4">
            <Card className="w-full max-w-sm p-6 space-y-4">
                <div>
                    <h1 className="text-lg font-semibold text-foreground">Visitor analytics</h1>
                    <p className="text-sm text-muted-foreground mt-1">Sign in to continue.</p>
                </div>
                <form
                    className="space-y-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onSubmit(email, password);
                    }}
                >
                    <Input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="Email"
                        autoComplete="username"
                        autoFocus
                        required
                    />
                    <Input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Password"
                        autoComplete="current-password"
                        required
                    />
                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
                        {loading ? "Signing in…" : "Sign in"}
                    </Button>
                </form>
                {error && <p className="text-sm text-destructive">{error}</p>}
            </Card>
        </div>
    );
};

export default LoginGate;
