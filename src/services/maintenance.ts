import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { MaintenanceAsset, MaintenanceServiceRecord } from "@/types";

class MaintenanceService {
  private getCurrentUserId(): string { const user = auth.currentUser; if (!user) throw new Error("User not authenticated"); return user.uid; }
  private toDate(value: any): Date | undefined { if (!value) return undefined; if (value?.toDate) return value.toDate(); const d = new Date(value); return Number.isNaN(d.getTime()) ? undefined : d; }
  private clean<T extends Record<string, any>>(obj: T): T { return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T; }

  private mapAsset(d: any): MaintenanceAsset {
    const data = d.data();
    return { id: d.id, userId: data.userId, name: data.name || "", type: data.type || "Other", makeModel: data.makeModel || "", identifier: data.identifier || "", notes: data.notes || "", deletedAt: this.toDate(data.deletedAt), createdAt: this.toDate(data.createdAt) || new Date(), updatedAt: this.toDate(data.updatedAt) || new Date() } as MaintenanceAsset;
  }
  private mapRecord(d: any): MaintenanceServiceRecord {
    const data = d.data();
    return { id: d.id, userId: data.userId, assetId: data.assetId || "", assetName: data.assetName || "", serviceType: data.serviceType || "", dueDate: this.toDate(data.dueDate), completedDate: this.toDate(data.completedDate), dueMileage: data.dueMileage != null ? Number(data.dueMileage) : undefined, cost: data.cost != null ? Number(data.cost) : undefined, intervalDays: data.intervalDays != null ? Number(data.intervalDays) : undefined, status: data.status || "upcoming", notes: data.notes || "", deletedAt: this.toDate(data.deletedAt), createdAt: this.toDate(data.createdAt) || new Date(), updatedAt: this.toDate(data.updatedAt) || new Date() } as MaintenanceServiceRecord;
  }

  async getAssets(): Promise<MaintenanceAsset[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "maintenanceAssets"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapAsset(d)).filter((a) => !a.deletedAt).sort((a, b) => a.name.localeCompare(b.name)); }
  async getDeletedAssets(): Promise<MaintenanceAsset[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "maintenanceAssets"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapAsset(d)).filter((a) => !!a.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0)); }
  async createAsset(asset: Omit<MaintenanceAsset, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> { const uid = this.getCurrentUserId(); await addDoc(collection(db, "maintenanceAssets"), this.clean({ ...asset, userId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })); }
  async updateAsset(id: string, updates: Partial<Omit<MaintenanceAsset, "id" | "userId" | "createdAt">>): Promise<void> { await updateDoc(doc(db, "maintenanceAssets", id), this.clean({ ...updates, updatedAt: serverTimestamp() })); }
  async deleteAsset(id: string): Promise<void> { await updateDoc(doc(db, "maintenanceAssets", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() }); }
  async restoreAsset(id: string): Promise<void> { await updateDoc(doc(db, "maintenanceAssets", id), { deletedAt: null, updatedAt: serverTimestamp() } as any); }
  async permanentlyDeleteAsset(id: string): Promise<void> { await deleteDoc(doc(db, "maintenanceAssets", id)); }

  async getServiceRecords(): Promise<MaintenanceServiceRecord[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "maintenanceServices"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapRecord(d)).filter((r) => !r.deletedAt).sort((a, b) => (a.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER)); }
  async getDeletedServiceRecords(): Promise<MaintenanceServiceRecord[]> { const uid = this.getCurrentUserId(); const snap = await getDocs(query(collection(db, "maintenanceServices"), where("userId", "==", uid))); return snap.docs.map((d) => this.mapRecord(d)).filter((r) => !!r.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0)); }
  async createServiceRecord(record: Omit<MaintenanceServiceRecord, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> { const uid = this.getCurrentUserId(); await addDoc(collection(db, "maintenanceServices"), this.clean({ ...record, userId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })); }
  async updateServiceRecord(id: string, updates: Partial<Omit<MaintenanceServiceRecord, "id" | "userId" | "createdAt">>): Promise<void> { await updateDoc(doc(db, "maintenanceServices", id), this.clean({ ...updates, updatedAt: serverTimestamp() })); }
  async deleteServiceRecord(id: string): Promise<void> { await updateDoc(doc(db, "maintenanceServices", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() }); }
  async restoreServiceRecord(id: string): Promise<void> { await updateDoc(doc(db, "maintenanceServices", id), { deletedAt: null, updatedAt: serverTimestamp() } as any); }
  async permanentlyDeleteServiceRecord(id: string): Promise<void> { await deleteDoc(doc(db, "maintenanceServices", id)); }
}
export const maintenanceService = new MaintenanceService();