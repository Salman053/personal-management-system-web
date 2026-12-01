"use client";

import { useEffect, useState } from "react";
import { Shield, Users, UserCheck, UserX, Mail, Send, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";
import { authService, type UserProfile, type UserRole } from "@/services/auth";
import { accessRequestsService, type AccessRequest } from "@/services/access-requests";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function UserManagement() {
  const { user, isAdmin } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const load = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [u, r] = await Promise.all([authService.getAllUsers(), accessRequestsService.getRequests().catch(() => [])]);
      setUsers(u);
      setRequests(r);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isAdmin) return null;

  const updateUser = async (uid: string, updates: Partial<Pick<UserProfile, "role" | "isActive">>) => {
    setSavingUid(uid);
    try {
      await authService.updateManagedUser(uid, updates);
      setUsers((prev) => prev.map((u) => u.uid === uid ? { ...u, ...updates } : u));
      toast.success("User updated");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update user");
    } finally {
      setSavingUid(null);
    }
  };

  const sendInvite = async (req: AccessRequest) => {
    setSendingId(req.id);
    try {
      await authService.sendEmailSignInLink(req.email);
      await accessRequestsService.updateStatus(req.id, "invited");
      setRequests((prev) => prev.map((r) => r.id === req.id ? { ...r, status: "invited" } : r));
      toast.success(`Sign-in link sent to ${req.email}`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to send sign-in link");
    } finally {
      setSendingId(null);
    }
  };

  const rejectRequest = async (req: AccessRequest) => {
    setSendingId(req.id);
    try {
      await accessRequestsService.updateStatus(req.id, "rejected");
      setRequests((prev) => prev.map((r) => r.id === req.id ? { ...r, status: "rejected" } : r));
      toast.success("Request rejected");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update request");
    } finally {
      setSendingId(null);
    }
  };

  const pendingRequests = requests.filter((r) => r.status === "pending");

  return (
    <div className="space-y-4">
      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold"><Mail className="h-4 w-4 text-muted-foreground" />Access requests</CardTitle>
          <CardDescription>Users can request access from the sign-in page. Review requests and send a sign-in link by email.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-20 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
          ) : requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No access requests.</p>
          ) : (
            <div className="space-y-2">
              {requests.slice(0, 10).map((req) => (
                <div key={req.id} className="flex flex-col gap-3 rounded-lg border border-border/60 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium">{req.name || req.email}</p>
                      <Badge variant="outline" className="capitalize">{req.status}</Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{req.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {req.status === "pending" && (
                      <>
                        <Button variant="outline" size="sm" className="h-8" disabled={sendingId === req.id} onClick={() => rejectRequest(req)}>
                          <X className="h-3.5 w-3.5" />Reject
                        </Button>
                        <Button size="sm" className="h-8" disabled={sendingId === req.id} onClick={() => sendInvite(req)}>
                          <Send className="h-3.5 w-3.5" />{sendingId === req.id ? "Sending..." : "Send sign-in link"}
                        </Button>
                      </>
                    )}
                    {req.status !== "pending" && (
                      <Button variant="outline" size="sm" className="h-8" disabled={sendingId === req.id} onClick={() => sendInvite(req)}>
                        <Send className="h-3.5 w-3.5" />Resend link
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {pendingRequests.length > 0 && <p className="text-xs text-muted-foreground">{pendingRequests.length} pending request(s).</p>}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold"><Users className="h-4 w-4 text-muted-foreground" />User management</CardTitle>
          <CardDescription>Manage users who have access to this system. Control their role and access here.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-24 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground">No users found.</p>
          ) : (
            <div className="space-y-2">
              {users.map((u) => {
                const isSelf = u.uid === user?.uid;
                const active = u.isActive !== false;
                return (
                  <div key={u.uid} className="flex flex-col gap-3 rounded-lg border border-border/60 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{u.displayName || "Unnamed user"}</p>
                        {isSelf && <Badge variant="secondary">You</Badge>}
                        <Badge variant="outline" className="capitalize">{u.role || "member"}</Badge>
                        {!active && <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">Disabled</Badge>}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Select value={u.role || "member"} onValueChange={(v) => updateUser(u.uid, { role: v as UserRole })} disabled={isSelf || savingUid === u.uid}>
                        <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin"><div className="flex items-center gap-2"><Shield className="h-3.5 w-3.5" />Admin</div></SelectItem>
                          <SelectItem value="member"><div className="flex items-center gap-2"><Users className="h-3.5 w-3.5" />Member</div></SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" className="h-8" disabled={isSelf || savingUid === u.uid} onClick={() => updateUser(u.uid, { isActive: !active })}>
                        {active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                        {active ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}