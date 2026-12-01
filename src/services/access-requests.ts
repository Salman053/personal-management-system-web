import { addDoc, collection, getDocs, query, serverTimestamp, updateDoc, doc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

export interface AccessRequest {
  id: string;
  name: string;
  email: string;
  message?: string;
  status: "pending" | "invited" | "rejected";
  createdAt: Date;
  updatedAt: Date;
}

class AccessRequestsService {
  private toDate(v: any): Date { if (!v) return new Date(); if (v?.toDate) return v.toDate(); const d = new Date(v); return Number.isNaN(d.getTime()) ? new Date() : d; }

  async createRequest(data: { name: string; email: string; message?: string }) {
    await addDoc(collection(db, "accessRequests"), {
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      message: data.message?.trim() || "",
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  async getRequests(): Promise<AccessRequest[]> {
    const snap = await getDocs(query(collection(db, "accessRequests")));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name || "",
        email: data.email || "",
        message: data.message || "",
        status: data.status || "pending",
        createdAt: this.toDate(data.createdAt),
        updatedAt: this.toDate(data.updatedAt),
      } as AccessRequest;
    }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async updateStatus(id: string, status: AccessRequest["status"]) {
    await updateDoc(doc(db, "accessRequests", id), { status, updatedAt: serverTimestamp() });
  }
}

export const accessRequestsService = new AccessRequestsService();