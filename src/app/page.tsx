"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useAppTheme } from "@/components/theme-provider";
import { authService } from "@/services/auth";
import { LoginForm } from "@/components/auth/login-form";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AuthLoadingScreen from "./loading";

type AuthMode = "login" | "forgot-password";

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [emailLinkEmail, setEmailLinkEmail] = useState("");
  const [emailLinkError, setEmailLinkError] = useState("");
  const [completingLink, setCompletingLink] = useState(false);
  const [needsEmailForLink, setNeedsEmailForLink] = useState(false);
  const { user, loading } = useAuth();
  const { toggleTheme } = useAppTheme();
  const router = useRouter();

  useEffect(() => {
    if (user && !loading) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const href = window.location.href;
    if (!authService.isEmailSignInLink(href)) return;
    const stored = window.localStorage.getItem("emailForSignIn") || "";
    if (stored) {
      setCompletingLink(true);
      authService.completeEmailSignIn(stored, href)
        .then(() => router.replace("/dashboard"))
        .catch((e: any) => { setEmailLinkError(e?.message || "Failed to complete sign-in link"); setCompletingLink(false); });
    } else {
      setNeedsEmailForLink(true);
    }
  }, [router]);

  const handleCompleteEmailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailLinkEmail) return;
    setCompletingLink(true);
    setEmailLinkError("");
    try {
      await authService.completeEmailSignIn(emailLinkEmail, window.location.href);
      router.replace("/dashboard");
    } catch (err: any) {
      setEmailLinkError(err?.message || "Failed to complete sign-in link");
      setCompletingLink(false);
    }
  };

  if (loading || completingLink) return <AuthLoadingScreen />;
  if (user) return null;

  return (
    <div className="min-h-screen app-backdrop">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">Personal OS</p>
              <p className="text-xs text-muted-foreground">Personal management system</p>
            </div>
          </div>
          <Button variant="outline" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
          </Button>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1fr_minmax(0,440px)] lg:gap-16">
          <div className="max-w-xl space-y-6">
            <p className="inline-flex rounded-full border border-border/70 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground">
              Work, habits, finances, learning
            </p>
            <div className="space-y-4">
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                One place to run your personal system.
              </h1>
              <p className="max-w-lg text-base leading-7 text-muted-foreground">
                Track projects, plan daily tasks, manage finances, and keep habits moving without jumping between tools.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: "Plan", value: "Projects and daily tasks" },
                { label: "Track", value: "Habits and learning" },
                { label: "Review", value: "Finances and reports" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border/70 bg-card/60 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">{item.label}</p>
                  <p className="mt-2 text-sm font-medium leading-5 text-foreground">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full">
            {needsEmailForLink ? (
              <Card className="border-border/70 shadow-sm">
                <CardHeader className="space-y-1.5 pb-4">
                  <CardTitle className="text-2xl font-semibold tracking-tight">Confirm your email</CardTitle>
                  <CardDescription>Enter the email address you used to request the sign-in link.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCompleteEmailLink} className="space-y-4">
                    {emailLinkError && <Alert variant="destructive"><AlertDescription>{emailLinkError}</AlertDescription></Alert>}
                    <div className="space-y-2">
                      <Label htmlFor="email-link-email">Email</Label>
                      <Input id="email-link-email" type="email" value={emailLinkEmail} onChange={(e) => setEmailLinkEmail(e.target.value)} required />
                    </div>
                    <Button type="submit" className="w-full" disabled={completingLink}>Complete sign-in</Button>
                  </form>
                </CardContent>
              </Card>
            ) : (
              <>
                {mode === "login" && <LoginForm onForgotPassword={() => setMode("forgot-password")} />}
                {mode === "forgot-password" && <ForgotPasswordForm onBack={() => setMode("login")} />}
                {emailLinkError && <Alert variant="destructive" className="mt-4"><AlertDescription>{emailLinkError}</AlertDescription></Alert>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}