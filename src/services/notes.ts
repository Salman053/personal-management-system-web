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
import type { Note } from "@/types";

class NotesService {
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

  private mapDoc(d: any): Note {
    const data = d.data();
    return {
      id: d.id,
      userId: data.userId,
      title: data.title || "",
      content: data.content || "",
      tags: Array.isArray(data.tags) ? data.tags : [],
      pinned: !!data.pinned,
      color: data.color,
      deletedAt: this.toDate(data.deletedAt),
      createdAt: this.toDate(data.createdAt) || new Date(),
      updatedAt: this.toDate(data.updatedAt) || new Date(),
    } as Note;
  }

  async getNotes(): Promise<Note[]> {
    const userId = this.getCurrentUserId();
    const snap = await getDocs(query(collection(db, "notes"), where("userId", "==", userId)));
    return snap.docs.map((d) => this.mapDoc(d)).filter((n) => !n.deletedAt).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getDeletedNotes(): Promise<Note[]> {
    const userId = this.getCurrentUserId();
    const snap = await getDocs(query(collection(db, "notes"), where("userId", "==", userId)));
    return snap.docs.map((d) => this.mapDoc(d)).filter((n) => !!n.deletedAt).sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0));
  }

  async createNote(note: Omit<Note, "id" | "userId" | "createdAt" | "updatedAt">): Promise<void> {
    const userId = this.getCurrentUserId();
    await addDoc(collection(db, "notes"), this.clean({ ...note, userId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  }

  async updateNote(id: string, updates: Partial<Omit<Note, "id" | "userId" | "createdAt">>): Promise<void> {
    await updateDoc(doc(db, "notes", id), this.clean({ ...updates, updatedAt: serverTimestamp() }));
  }

  async deleteNote(id: string): Promise<void> {
    await updateDoc(doc(db, "notes", id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  async restoreNote(id: string): Promise<void> {
    await updateDoc(doc(db, "notes", id), { deletedAt: null, updatedAt: serverTimestamp() } as any);
  }

  async permanentlyDeleteNote(id: string): Promise<void> {
    await deleteDoc(doc(db, "notes", id));
  }
}

export const notesService = new NotesService();