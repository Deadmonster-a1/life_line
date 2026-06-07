"use client"

import { useEffect, useState, useCallback } from "react"
import {
    collection,
    doc,
    onSnapshot,
    updateDoc,
    setDoc,
    Timestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "./use-auth"

export interface UserProfile {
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
    status?: "active" | "inactive" | "suspended"
    available?: boolean
    lastDonation?: string
    totalDonations?: number
    createdAt: string
    lastActive?: string
}

export function useUserProfile(userId?: string) {
    const { user } = useAuth()
    const targetUserId = userId || user?.id

    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!targetUserId) {
            setProfile(null)
            setLoading(false)
            return
        }

        try {
            const userRef = doc(db, "users", targetUserId)

            const unsubscribe = onSnapshot(
                userRef,
                (snapshot) => {
                    if (snapshot.exists()) {
                        setProfile({
                            id: snapshot.id,
                            ...snapshot.data()
                        } as UserProfile)
                    } else {
                        setProfile(null)
                    }
                    setLoading(false)
                    setError(null)
                },
                (err) => {
                    console.error("Error fetching user profile:", err)
                    setError(err.message)
                    setLoading(false)
                }
            )

            return () => unsubscribe()
        } catch (err: any) {
            console.error("Error setting up profile listener:", err)
            setError(err.message)
            setLoading(false)
        }
    }, [targetUserId])

    const updateProfile = useCallback(
        async (updates: Partial<UserProfile>) => {
            if (!targetUserId) { // Changed from !currentUser to !targetUserId
                throw new Error("No user ID available") // Adjusted error message
            }

            try {
                const userRef = doc(db, "users", targetUserId) // Used targetUserId

                // Use setDoc with merge to create document if it doesn't exist
                await setDoc(userRef, {
                    ...updates,
                    updatedAt: Timestamp.now(), // Replaced lastActive with updatedAt
                }, { merge: true })

                console.log("Profile updated successfully")
            } catch (error: any) { // Added : any for type safety
                console.error("Error updating profile:", error)
                throw new Error(error.message || "Failed to update profile") // Reverted to original error message structure
            }
        },
        [targetUserId], // Changed dependencies to targetUserId
    )

    const toggleAvailability = useCallback(async () => {
        if (!targetUserId) {
            throw new Error("No user ID available")
        }

        try {
            const userRef = doc(db, "users", targetUserId)
            const newAvailability = !(profile?.available || false)

            // Use setDoc with merge to create document if it doesn't exist
            await setDoc(userRef, {
                available: newAvailability,
                updatedAt: Timestamp.now(),
            }, { merge: true })

            console.log(`Availability toggled to: ${newAvailability}`)
        } catch (error: any) {
            console.error("Error toggling availability:", error)
            throw new Error(error.message || "Failed to toggle availability")
        }
    }, [targetUserId, profile])

    return {
        profile,
        loading,
        error,
        updateProfile,
        toggleAvailability
    }
}
