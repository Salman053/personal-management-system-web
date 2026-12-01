import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { Budget } from "@/types";

class BudgetsService {
  private getCurrentUserId(): string { const user = auth.currentUser; if (!user) throw new Error("User not authenticated"); return user.uid; }
  private toDate(value: any): Date | undefined { if (!value) return undefined; if (value?.toDate) return value.toDate(); const d = new Date(value); return Number.isNaN(d.getTime()) ? undefined : d; }
  private clean<T extends Record<string, any>>(obj: T): T { return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T; }
  private mapDoc(d: any): Budget {
    const data = d.data();
    return { id: d.id, userId: data.userId, category: data.category || "Other Expense", month: Number(data.month || 1), year: Number(data.year || new Date().getFullYear()), amount: Number(data.amount || 0), currency: data.currency || "Rs.", deletedAt: this.toDate(data.deletedAt), createdAt: this.toDate(data.createdAt) || new Date(), updatedAt: this.toDate(data.updatedAt) || new Date() } as Budget;
  }
  async getBudgets(): Promise<Budget[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "budgets"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapDoc(d)).filter((b) => !b.deletedAt).sort((a, b) => b.year - a.year || b.month - a.month || a.category.localeCompare(b.category)); }
  async getDeletedBudgets(): Promise<Budget[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "budgets"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapDoc(d)).filter((b) => !!b.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0)); }
  async createBudget(budget: Omit<Budget, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> { const uid = this.getCurrentUserId(); await addDoc(collection(db, "budgets"), this.clean({ ...budget, userId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })); }
  async updateBudget(id: string, updates: Partial<Omit<Budget, "id" | "userId" | "createdAt">>): Promise<void> { await updateDoc(doc(db, "budgets", id), this.clean({ ...updates, updatedAt: serverTimestamp() })); }
  async deleteBudget(id: string): Promise<void> { await updateDoc(doc(db, "budgets", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() }); }
  async restoreBudget(id: string): Promise<void> { await updateDoc(doc(db, "budgets", id), { deletedAt: null, updatedAt: serverTimestamp() } as any); }
  async permanentlyDeleteBudget(id: string): Promise<void> { await deleteDoc(doc(db, "budgets", id)); }
}
export const budgetsService = new BudgetsService();