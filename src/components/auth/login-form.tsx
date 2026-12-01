"use client";

import type React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { accessRequestsService } from "@/services/access-requests";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LoginFormProps {
  onForgotPassword: () => void;
}

export function LoginForm({ onForgotPassword }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showRequest, setShowRequest] = useState(false);
  const [loading, setLoading] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);
  const [error, setError] = useState("");
  const [requestSent, setRequestSent] = useState(false);

  const { signIn } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await signIn(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to sign in");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = async () => {
    if (!name.trim()) { setError("Enter your name"); return; }
    if (!email.trim()) { setError("Enter your email"); return; }
    setRequestLoading(true);
    setError("");
    try {
      await accessRequestsService.createRequest({ name, email });
      setRequestSent(true);
      setShowRequest(false);
    } catch (err: any) {
      setError(err.message || "Failed to send access request");
    } finally {
      setRequestLoading(false);
    }
  };

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="space-y-1.5 pb-4">
        <CardTitle className="text-2xl font-semibold tracking-tight">Sign in</CardTitle>
        <CardDescription>Sign in with your account, or request access from the administrator.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          {requestSent && <Alert><AlertDescription>Access request sent. The administrator will review it and send you a sign-in link by email.</AlertDescription></Alert>}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading || requestLoading} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Button type="button" variant="link" onClick={onForgotPassword} className="h-auto px-0 py-0 text-xs text-muted-foreground">Forgot password?</Button>
            </div>
            <Input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading || requestLoading} />
          </div>

          <Button type="submit" className="w-full" disabled={loading || requestLoading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border/60" /></div>
            <div className="relative flex justify-center text-xs"><span className="bg-card px-2 text-muted-foreground">new user?</span></div>
          </div>

          {!showRequest ? (
            <Button type="button" variant="outline" className="w-full" onClick={() => setShowRequest(true)} disabled={loading || requestLoading}>
              Request access
            </Button>
          ) : (
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <div className="space-y-2">
                <Label htmlFor="req-name">Full name</Label>
                <Input id="req-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" disabled={requestLoading} />
              </div>
              <p className="text-xs text-muted-foreground">Your request will be sent to the administrator. After approval, you’ll receive a sign-in link by email.</p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowRequest(false)} disabled={requestLoading}>Cancel</Button>
                <Button type="button" className="flex-1" onClick={handleRequestAccess} disabled={requestLoading}>
                  {requestLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Send request
                </Button>
              </div>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}