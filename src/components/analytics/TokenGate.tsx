import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type TokenGateProps = { error: string | null; onSubmit: (token: string) => void };

/** The "enter the access token" screen shown before the dashboard unlocks. */
const TokenGate = ({ error, onSubmit }: TokenGateProps) => {
    const [input, setInput] = useState("");

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4">
            <Card className="w-full max-w-sm p-6 space-y-4">
                <div>
                    <h1 className="text-lg font-semibold text-foreground">Visitor analytics</h1>
                    <p className="text-sm text-muted-foreground mt-1">Enter the access token to continue.</p>
                </div>
                <form
                    className="space-y-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onSubmit(input);
                    }}
                >
                    <Input
                        type="password"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Access token"
                        autoFocus
                    />
                    <Button type="submit" className="w-full">
                        Open dashboard
                    </Button>
                </form>
                {error && <p className="text-sm text-destructive">{error}</p>}
            </Card>
        </div>
    );
};

export default TokenGate;
