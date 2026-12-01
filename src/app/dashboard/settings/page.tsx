"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useMainContext } from "@/contexts/app-context";
import { authService } from "@/services/auth";
import { notesService } from "@/services/notes";
import { contactsService } from "@/services/contacts";
import { habitService } from "@/services/habits";
import { subscriptionsService } from "@/services/subscriptions";
import { budgetsService } from "@/services/budgets";
import { maintenanceService } from "@/services/maintenance";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shared/page-header";
import { Mail, User, CalendarClock, LogIn, Settings as SettingsIcon, Download, Database, Save, Shield } from "lucide-react";
import { toast } from "sonner";
import { updateProfile } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { TrashManager } from "@/components/system/trash-manager";
import { UserManagement } from "@/components/system/user-management";

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
        <p className="mt-1 break-all text-sm font-medium text-foreground">{value || "—"}</p>
      </div>
    </div>
  );
}

export default function Setting() {
  const { user } = useAuth();
  const { projects, projectPayments, finances, habits, dailyTasks, dailyTaskSubTask, learning, reminders, doubts, committees, committeeMembers, committeePayments, committeePayouts } = useMainContext();
  const [exporting, setExporting] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  if (!user) return null;

  const handleSaveProfile = async () => {
    if (!auth.currentUser) return;
    const name = (displayNameInput || user.displayName || "").trim();
    if (!name) { toast.error("Display name is required"); return; }
    setSavingProfile(true);
    try {
      await updateProfile(auth.currentUser, { displayName: name });
      await authService.updateUserProfile(user.uid, { displayName: name });
      toast.success("Profile updated");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const [notes, contacts, goals, subscriptions, budgets, maintenanceAssets, maintenanceServices] = await Promise.all([
        notesService.getNotes().catch(() => []),
        contactsService.getContacts().catch(() => []),
        habitService.getGoals().catch(() => []),
        subscriptionsService.getSubscriptions().catch(() => []),
        budgetsService.getBudgets().catch(() => []),
        maintenanceService.getAssets().catch(() => []),
        maintenanceService.getServiceRecords().catch(() => []),
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        user: { uid: user.uid, email: user.email, displayName: user.displayName },
        data: {
          projects, projectPayments, finances, habits, dailyTasks, dailyTaskSubTask, learning, reminders, doubts,
          committees, committeeMembers, committeePayments, committeePayouts,
          notes, contacts, goals, subscriptions, budgets, maintenanceAssets, maintenanceServices,
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `personal-management-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup exported");
    } catch (e) {
      console.error(e);
      toast.error("Failed to export backup");
    } finally {
      setExporting(false);
    }
  };

  const displayName = user.displayName || "Unnamed user";
  const email = user.email || "—";
  const photoURL = user.photoURL || "";
  const currentName = displayNameInput || displayName;
  const initials = (user.displayName || user.email || "U")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account information and preferences."
        icon={<SettingsIcon className="h-5 w-5" />}
      />

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Card className="border-border/70 shadow-none">
          <CardContent className="flex flex-col items-center p-6 text-center">
            <Avatar className="h-20 w-20">
              {photoURL ? <AvatarImage src={photoURL} alt={displayName} /> : null}
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <h2 className="mt-4 text-lg font-semibold">{displayName}</h2>
            <p className="text-sm text-muted-foreground">{email}</p>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Account details</CardTitle>
            <CardDescription>Your profile information from the authenticated account.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border/60">
            <InfoRow icon={<User className="h-4 w-4" />} label="Display name" value={displayName} />
            <InfoRow icon={<Mail className="h-4 w-4" />} label="Email" value={email} />
            <InfoRow icon={<Shield className="h-4 w-4" />} label="User ID (UID)" value={user.uid} />
            <InfoRow icon={<CalendarClock className="h-4 w-4" />} label="Account created" value={user.metadata?.creationTime || "—"} />
            <InfoRow icon={<LogIn className="h-4 w-4" />} label="Last sign-in" value={user.metadata?.lastSignInTime || "—"} />
            <div className="space-y-2 pt-4">
              <Label htmlFor="settings-display-name">Update display name</Label>
              <div className="flex gap-2">
                <Input id="settings-display-name" defaultValue={displayName} onChange={(e) => setDisplayNameInput(e.target.value)} placeholder="Your name" />
                <Button onClick={handleSaveProfile} disabled={savingProfile}><Save className="h-4 w-4" />{savingProfile ? "Saving..." : "Save"}</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <UserManagement />

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold"><Database className="h-4 w-4 text-muted-foreground" />Data backup</CardTitle>
          <CardDescription>Export your personal management data as a JSON backup file.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Includes projects, finances, habits, tasks, learning, reminders, notes, contacts, goals, subscriptions, budgets, maintenance, and committee data.</p>
          <Button onClick={handleExport} disabled={exporting} className="shrink-0"><Download className="h-4 w-4" />{exporting ? "Exporting..." : "Export JSON backup"}</Button>
        </CardContent>
      </Card>

      <TrashManager />
    </div>
  );
}
