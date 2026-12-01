import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  updateProfile,
} from "firebase/auth"
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore"
import { auth, db } from "@/lib/firebase"

export type UserRole = "admin" | "member"

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  role?: UserRole
  isActive?: boolean
  createdAt: Date
  updatedAt: Date
}

export const authService = {
  // Register new user
  async register(email: string, password: string, displayName: string) {
    const { user } = await createUserWithEmailAndPassword(auth, email, password)

    // Update profile
    await updateProfile(user, { displayName })

    // Create user document in Firestore
    const userProfile: UserProfile = {
      uid: user.uid,
      email: user.email!,
      displayName,
      ...(user.photoURL ? { photoURL: user.photoURL } : {}),
      role: "member",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await setDoc(doc(db, "users", user.uid), userProfile)

    return user
  },

  // Sign in user
  async signIn(email: string, password: string) {
    const { user } = await signInWithEmailAndPassword(auth, email, password)
    return user
  },

  // Sign out user
  async signOut() {
    await signOut(auth)
  },

  // Reset password
  async resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email)
  },

  async sendEmailSignInLink(email: string) {
    const actionCodeSettings = {
      url: `${window.location.origin}/`,
      handleCodeInApp: true,
    }
    await sendSignInLinkToEmail(auth, email, actionCodeSettings)
    window.localStorage.setItem("emailForSignIn", email)
  },

  isEmailSignInLink(url: string) {
    return isSignInWithEmailLink(auth, url)
  },

  async completeEmailSignIn(email: string, url: string) {
    const result = await signInWithEmailLink(auth, email, url)
    window.localStorage.removeItem("emailForSignIn")
    return result.user
  },

  // Get user profile from Firestore
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const docRef = doc(db, "users", uid)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      const data = docSnap.data() as UserProfile
      return { ...data, uid: data.uid || uid, isActive: data.isActive !== false, role: data.role || "admin" }
    }

    return null
  },

  async ensureUserProfile(user: { uid: string; email?: string | null; displayName?: string | null; photoURL?: string | null }): Promise<UserProfile> {
    const existing = await this.getUserProfile(user.uid)
    if (existing) return existing
    const snap = await getDocs(collection(db, "users"))
    const isFirstUser = snap.empty
    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || user.email?.split("@")[0] || "User",
      ...(user.photoURL ? { photoURL: user.photoURL } : {}),
      role: isFirstUser ? "admin" : "member",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    await setDoc(doc(db, "users", user.uid), profile, { merge: true })
    return profile
  },

  // Update user profile
  async updateUserProfile(uid: string, updates: Partial<UserProfile>) {
    const userRef = doc(db, "users", uid)
    const clean = Object.fromEntries(Object.entries({ ...updates, updatedAt: new Date() }).filter(([, v]) => v !== undefined))
    await setDoc(userRef, clean, { merge: true })
  },

  async getAllUsers(): Promise<UserProfile[]> {
    const snap = await getDocs(collection(db, "users"))
    return snap.docs.map((d) => {
      const data = d.data() as UserProfile
      return { ...data, uid: data.uid || d.id, isActive: data.isActive !== false, role: data.role || "admin" }
    }).sort((a, b) => (a.displayName || a.email || "").localeCompare(b.displayName || b.email || ""))
  },

  async updateManagedUser(uid: string, updates: Partial<Pick<UserProfile, "role" | "isActive" | "displayName">>) {
    const clean = Object.fromEntries(Object.entries({ ...updates, updatedAt: new Date() }).filter(([, v]) => v !== undefined))
    await updateDoc(doc(db, "users", uid), clean as any)
  },
}
