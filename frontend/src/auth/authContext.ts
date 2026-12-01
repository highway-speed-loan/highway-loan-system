import { createContext } from "react";
import type { AuthUser } from "./types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";
export type AuthContextValue = {
  user: AuthUser | null;
  status: AuthStatus;
  error: string;
  login: (email: string, password: string, remember: boolean) => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
