import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { Contact } from "@/types";

class ContactsService {
  private getCurrentUserId(): string {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");
    return user.uid;
  }

  private toDate(value: any): Date | undefined {
    if (!value) return undefined;
    if (value?.toDate) return value.toDate();
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }

  private clean<T extends Record<string, any>>(obj: T): T {
    return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
  }

  private mapDoc(d: any): Contact {
    const data = d.data();
    return {
      id: d.id, userId: data.userId, name: data.name || "", email: data.email || "", phone: data.phone || "",
      relationship: data.relationship || "", birthday: this.toDate(data.birthday), notes: data.notes || "",
      tags: Array.isArray(data.tags) ? data.tags : [], deletedAt: this.toDate(data.deletedAt),
      createdAt: this.toDate(data.createdAt) || new Date(), updatedAt: this.toDate(data.updatedAt) || new Date(),
    } as Contact;
  }

  async getContacts(): Promise<Contact[]> {
    const userId = this.getCurrentUserId();
    const snap = await getDocs(query(collection(db, "contacts"), where("userId", "==", userId)));
    return snap.docs.map((d) => this.mapDoc(d)).filter((c) => !c.deletedAt).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getDeletedContacts(): Promise<Contact[]> {
    const userId = this.getCurrentUserId();
    const snap = await getDocs(query(collection(db, "contacts"), where("userId", "==", userId)));
    return snap.docs.map((d) => this.mapDoc(d)).filter((c) => !!c.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0));
  }

  async createContact(contact: Omit<Contact, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> {
    const userId = this.getCurrentUserId();
    await addDoc(collection(db, "contacts"), this.clean({ ...contact, userId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  }

  async updateContact(id: string, updates: Partial<Omit<Contact, "id" | "userId" | "createdAt">>): Promise<void> {
    await updateDoc(doc(db, "contacts", id), this.clean({ ...updates, updatedAt: serverTimestamp() }));
  }

  async deleteContact(id: string): Promise<void> {
    await updateDoc(doc(db, "contacts", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  async restoreContact(id: string): Promise<void> {
    await updateDoc(doc(db, "contacts", id), { deletedAt: null, updatedAt: serverTimestamp() } as any);
  }

  async permanentlyDeleteContact(id: string): Promise<void> {
    await deleteDoc(doc(db, "contacts", id));
  }
}

export const contactsService = new ContactsService();