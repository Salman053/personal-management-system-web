import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { RecurringTransaction } from "@/types";

class RecurringTransactionsService {
  private getCurrentUserId(): string { const user = auth.currentUser; if (!user) throw new Error("User not authenticated"); return user.uid; }
  private toDate(value: any): Date | undefined { if (!value) return undefined; if (value?.toDate) return value.toDate(); const d = new Date(value); return Number.isNaN(d.getTime()) ? undefined : d; }
  private clean<T extends Record<string, any>>(obj: T): T { return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T; }
  private mapDoc(d: any): RecurringTransaction {
    const data = d.data();
    return { id: d.id, userId: data.userId, type: data.type || "Expense", category: data.category || "Other Expense", amount: Number(data.amount || 0), currency: data.currency || "Rs.", medium: data.medium || "Cash", description: data.description || "", counterparty: data.counterparty || "", frequency: data.frequency || "monthly", nextDate: this.toDate(data.nextDate) || new Date(), active: data.active !== false, deletedAt: this.toDate(data.deletedAt), createdAt: this.toDate(data.createdAt) || new Date(), updatedAt: this.toDate(data.updatedAt) || new Date() } as RecurringTransaction;
  }
  async getRules(): Promise<RecurringTransaction[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "recurringTransactions"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapDoc(d)).filter((r) => !r.deletedAt).sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime()); }
  async getDeletedRules(): Promise<RecurringTransaction[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "recurringTransactions"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapDoc(d)).filter((r) => !!r.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0)); }
  async createRule(rule: Omit<RecurringTransaction, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> { const uid = this.getCurrentUserId(); await addDoc(collection(db, "recurringTransactions"), this.clean({ ...rule, userId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })); }
  async updateRule(id: string, updates: Partial<Omit<RecurringTransaction, "id" | "userId" | "createdAt">>): Promise<void> { await updateDoc(doc(db, "recurringTransactions", id), this.clean({ ...updates, updatedAt: serverTimestamp() })); }
  async deleteRule(id: string): Promise<void> { await updateDoc(doc(db, "recurringTransactions", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() }); }
  async restoreRule(id: string): Promise<void> { await updateDoc(doc(db, "recurringTransactions", id), { deletedAt: null, updatedAt: serverTimestamp() } as any); }
  async permanentlyDeleteRule(id: string): Promise<void> { await deleteDoc(doc(db, "recurringTransactions", id)); }
}
export const recurringTransactionsService = new RecurringTransactionsService();