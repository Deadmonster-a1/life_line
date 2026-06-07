import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

// Helper function to convert Firebase error codes to user-friendly messages
function getErrorMessage(error: any): string {
  const errorCode = error?.code || "";

  switch (errorCode) {
    case "auth/email-already-in-use":
      return "This email is already registered. Please sign in instead.";
    case "auth/invalid-email":
      return "Invalid email address.";
    case "auth/operation-not-allowed":
      return "Email/password accounts are not enabled.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
      return "No account found with this email.";
    case "auth/wrong-password":
      return "Incorrect password.";
    case "auth/invalid-credential":
      return "Invalid email or password.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection.";
    default:
      return error?.message || "An error occurred. Please try again.";
  }
}

export interface User {
  id: string
  email: string
  name: string
  role: "donor" | "recipient" | "admin"
  bloodType?: string | null
  phone?: string | null
  location?: {
    lat: number
    lng: number
    address: string
  }
  verified: boolean
  createdAt: string
}

export interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
}

export class AuthService {
  static async signIn(email: string, password: string): Promise<User> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Fetch user profile from Firestore
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // Return a basic user object if profile doesn't exist
        return {
          id: firebaseUser.uid,
          email: firebaseUser.email || "",
          name: firebaseUser.displayName || "",
          role: "donor",
          verified: false,
          createdAt: new Date().toISOString(),
        };
      }

      const userData = userDoc.data();
      return {
        id: firebaseUser.uid,
        email: firebaseUser.email || "",
        ...userData,
      } as User;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  }

  static async signUp(email: string, password: string, userData: any): Promise<User> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Create user profile document in Firestore with the auth UID
      const userProfile = {
        id: user.uid,
        email: user.email,
        name: userData.name,
        role: userData.role,
        bloodType: userData.bloodType || null,
        phone: userData.phone || null,
        verified: false,
        status: "active",
        available: false,
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
      };

      // Use setDoc with the user's UID as the document ID
      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, userProfile);

      return {
        id: user.uid,
        email: user.email!,
        ...userProfile,
      };
    } catch (error: any) {
      console.error("Sign up error:", error);
      throw new Error(getErrorMessage(error));
    }
  }

  static async signOut(): Promise<void> {
    await firebaseSignOut(auth);
  }

  static async getUserProfile(uid: string): Promise<User | null> {
    try {
      const userDocRef = doc(db, "users", uid);
      const userDoc = await getDoc(userDocRef);
      if (!userDoc.exists()) {
        return null;
      }
      return { id: uid, ...userDoc.data() } as User;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return null;
    }
  }
}
