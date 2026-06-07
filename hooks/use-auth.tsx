"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { type User, type AuthState, AuthService } from "@/lib/auth"
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, userData: {
    name: string
    role: "donor" | "recipient"
    bloodType?: string
    phone?: string
  }) => Promise<void>
  signOut: () => Promise<void>
  updateProfile?: (updates: Partial<User>) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  })

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          // User is signed in, fetch profile
          const userProfile = await AuthService.getUserProfile(firebaseUser.uid);

          if (userProfile) {
            setState({
              user: userProfile,
              isLoading: false,
              isAuthenticated: true,
            });
          } else {
            console.warn("User authenticated but profile missing in Firestore. Using fallback.");
            setState({
              user: {
                id: firebaseUser.uid,
                email: firebaseUser.email || "",
                name: firebaseUser.displayName || "User",
                role: "donor", // Default role
                verified: false,
                createdAt: new Date().toISOString()
              },
              isLoading: false,
              isAuthenticated: true,
            });
          }
        } else {
          // User is signed out
          setState({
            user: null,
            isLoading: false,
            isAuthenticated: false,
          });
        }
      } catch (error: any) {
        // Handle errors gracefully - don't block the UI
        const errorMessage = error?.message || '';
        if (errorMessage.includes('offline') || error?.code === 'unavailable') {
          console.warn("Firestore offline, using fallback auth state");
          // If we have a Firebase user but Firestore is offline, use basic info
          if (firebaseUser) {
            setState({
              user: {
                id: firebaseUser.uid,
                email: firebaseUser.email || "",
                name: firebaseUser.displayName || "User",
                role: "donor",
                verified: false,
                createdAt: new Date().toISOString()
              },
              isLoading: false,
              isAuthenticated: true,
            });
          } else {
            setState({
              user: null,
              isLoading: false,
              isAuthenticated: false,
            });
          }
        } else {
          console.error("Error in auth state listener:", error);
          setState({
            user: null,
            isLoading: false,
            isAuthenticated: false,
          });
        }
      }
    });

    return () => unsubscribe();
  }, [])

  const signIn = async (email: string, password: string) => {
    setState((prev) => ({ ...prev, isLoading: true }))
    try {
      const user = await AuthService.signIn(email, password)
      setState({
        user,
        isLoading: false,
        isAuthenticated: true
      })
    } catch (error) {
      setState((prev) => ({ ...prev, isLoading: false }))
      throw error
    }
  }

  const signUp = async (email: string, password: string, userData: {
    name: string
    role: "donor" | "recipient"
    bloodType?: string
    phone?: string
  }) => {
    console.log("signUp called with", email)
    setState((prev) => ({ ...prev, isLoading: true }))
    try {
      const user = await AuthService.signUp(email, password, userData)
      console.log("signUp success, user:", user)
      setState({
        user,
        isLoading: false,
        isAuthenticated: true
      })
    } catch (error) {
      console.error("signUp failed:", error)
      setState((prev) => ({ ...prev, isLoading: false }))
      throw error
    }
  }

  const signOut = async () => {
    await AuthService.signOut()
    setState({
      user: null,
      isLoading: false,
      isAuthenticated: false
    })
  }

  const updateProfile = async (updates: Partial<User>) => {
    if (!state.user) return;
    try {
      const updatedUser = await AuthService.updateProfile(state.user.id, updates);
      setState((prev) => ({
        ...prev,
        user: updatedUser,
      }));
    } catch (error) {
      console.error("Failed to update profile", error);
      throw error;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        ...state,
        signIn,
        signUp,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
