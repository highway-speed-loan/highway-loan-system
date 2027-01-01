import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AuthContext } from "./authContext";
import type { AuthStatus } from "./authContext";
import type { AuthUser } from "./types";

async function readUser(response: Response) {
  const body = (await response.json()) as { user?: AuthUser; error?: string };
  if (!response.ok || !body.user) {
    throw new Error(body.error || "Authentication request failed.");
  }
  return body.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/auth/me", { credentials: "include" })
      .then(async (response) => {
        if (response.status === 401) {
          if (active) {
            setUser(null);
            setStatus("unauthenticated");
          }
          return;
        }

        const signedInUser = await readUser(response);
        if (active) {
          setUser(signedInUser);
          setError("");
          setStatus("authenticated");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setUser(null);
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not connect to the authentication service.",
          );
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, remember }),
      });
      const signedInUser = await readUser(response);
      setUser(signedInUser);
      setError("");
      setStatus("authenticated");
    },
    [],
  );

  const logout = useCallback(async () => {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Could not sign out. Please try again.");
    }

    setUser(null);
    setStatus("unauthenticated");
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
