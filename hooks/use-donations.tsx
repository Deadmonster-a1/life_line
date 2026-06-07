"use client"

import { useEffect, useState, useCallback } from "react"
import {
    collection,
    query,
    where,
    orderBy,
    onSnapshot,
    addDoc,
    updateDoc,
    doc,
    Timestamp
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "./use-auth"

export interface Donation {
    id: string
    donorId: string
    recipientId?: string
    requestId?: string
    bloodType?: string
    units: number
    location: string
    status: "scheduled" | "in_progress" | "completed" | "cancelled"
    date: string
    recipient?: string
    createdAt: any
    completedAt?: any
    notes?: string
}

export function useDonations() {
    const { user } = useAuth()
    const [donations, setDonations] = useState<Donation[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!user) {
            setDonations([])
            setLoading(false)
            return
        }

        try {
            const donationsRef = collection(db, "donations")
            const q = query(
                donationsRef,
                where("donorId", "==", user.id),
                orderBy("createdAt", "desc")
            )

            const unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const donationsData = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    })) as Donation[]

                    setDonations(donationsData)
                    setLoading(false)
                    setError(null)
                },
                (err) => {
                    console.error("Error fetching donations:", err)
                    setError(err.message)
                    setLoading(false)
                }
            )

            return () => unsubscribe()
        } catch (err: any) {
            console.error("Error setting up donations listener:", err)
            setError(err.message)
            setLoading(false)
        }
    }, [user])

    const createDonation = useCallback(async (data: Omit<Donation, "id" | "createdAt" | "donorId">) => {
        if (!user) throw new Error("Must be logged in to create donation")

        try {
            await addDoc(collection(db, "donations"), {
                ...data,
                donorId: user.id,
                createdAt: Timestamp.now()
            })
        } catch (err: any) {
            console.error("Error creating donation:", err)
            throw new Error(err.message || "Failed to create donation")
        }
    }, [user])

    const updateDonation = useCallback(async (donationId: string, updates: Partial<Donation>) => {
        if (!user) throw new Error("Must be logged in")

        try {
            const donationRef = doc(db, "donations", donationId)
            await updateDoc(donationRef, updates)
        } catch (err: any) {
            console.error("Error updating donation:", err)
            throw new Error(err.message || "Failed to update donation")
        }
    }, [user])

    return {
        donations,
        loading,
        error,
        createDonation,
        updateDonation
    }
}
