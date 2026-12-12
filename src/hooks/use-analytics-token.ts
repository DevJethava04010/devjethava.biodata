import { useState } from "react";

const TOKEN_KEY = "biodata.analyticsToken";

/** The /analytics access token, persisted in localStorage across reloads. */
export function useAnalyticsToken() {
    const [token, setTokenState] = useState(() => localStorage.getItem(TOKEN_KEY) ?? "");

    const setToken = (next: string) => {
        localStorage.setItem(TOKEN_KEY, next);
        setTokenState(next);
    };

    const logout = () => {
        localStorage.removeItem(TOKEN_KEY);
        setTokenState("");
    };

    return { token, setToken, logout };
}
