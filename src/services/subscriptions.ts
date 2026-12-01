import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { Subscription } from "@/types";

class SubscriptionsService {
  private getCurrentUserId(): string { const user = auth.currentUser; if (!user) throw new Error("User not authenticated"); return user.uid; }
  private toDate(value: any): Date | undefined { if (!value) return undefined; if (value?.toDate) return value.toDate(); const d = new Date(value); return Number.isNaN(d.getTime()) ? undefined : d; }
  private clean<T extends Record<string, any>>(obj: T): T { return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T; }
  private mapDoc(d: any): Subscription {
    const data = d.data();
    return { id: d.id, userId: data.userId, name: data.name || "", amount: Number(data.amount || 0), currency: data.currency || "Rs.", billingCycle: data.billingCycle || "monthly", nextRenewalDate: this.toDate(data.nextRenewalDate) || new Date(), category: data.category || "Other", paymentMethod: data.paymentMethod || "", status: data.status || "active", notes: data.notes || "", deletedAt: this.toDate(data.deletedAt), createdAt: this.toDate(data.createdAt) || new Date(), updatedAt: this.toDate(data.updatedAt) || new Date() } as Subscription;
  }
  async getSubscriptions(): Promise<Subscription[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "subscriptions"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapDoc(d)).filter((s) => !s.deletedAt).sort((a, b) => a.nextRenewalDate.getTime() - b.nextRenewalDate.getTime()); }
  async getDeletedSubscriptions(): Promise<Subscription[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "subscriptions"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapDoc(d)).filter((s) => !!s.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0)); }
  async createSubscription(sub: Omit<Subscription, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> { const uid = this.getCurrentUserId(); await addDoc(collection(db, "subscriptions"), this.clean({ ...sub, uid, userId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })); }
  async updateSubscription(id: string, updates: Partial<Omit<Subscription, "id" | "userId" | "createdAt">>): Promise<void> { await updateDoc(doc(db, "subscriptions", id), this.clean({ ...updates, updatedAt: serverTimestamp() })); }
  async deleteSubscription(id: string): Promise<void> { await updateDoc(doc(db, "subscriptions", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() }); }
  async restoreSubscription(id: string): Promise<void> { await updateDoc(doc(db, "subscriptions", id), { deletedAt: null, updatedAt: serverTimestamp() } as any); }
  async permanentlyDeleteSubscription(id: string): Promise<void> { await deleteDoc(doc(db, "subscriptions", id)); }
}
export const subscriptionsService = new SubscriptionsService();