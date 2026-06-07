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
    deleteDoc,
    doc,
    Timestamp,
    increment
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "./use-auth"

export interface BloodRequest {
    id: string
    userId: string
    recipientName: string
    bloodType: string
    urgency: "low" | "moderate" | "urgent" | "critical"
    unitsNeeded: number
    location: string
    distance?: string
    status: "pending" | "active" | "matched" | "fulfilled" | "cancelled"
    description?: string
    contactPhone: string
    createdAt: any
    timePosted?: string
    responses?: number
    matchedDonorId?: string
}

interface UseBloodRequestsOptions {
    userId?: string  // Filter by user (for recipients)
    status?: string  // Filter by status
    bloodType?: string  // Filter by blood type
}

export function useBloodRequests(options: UseBloodRequestsOptions = {}) {
    const { user } = useAuth()
    const [requests, setRequests] = useState<BloodRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!user) {
            setRequests([])
            setLoading(false)
            return
        }

        try {
            const requestsRef = collection(db, "blood_requests")
            let q = query(requestsRef, orderBy("createdAt", "desc"))

            // Apply filters
            if (options.userId) {
                q = query(requestsRef, where("userId", "==", options.userId), orderBy("createdAt", "desc"))
            } else if (options.status) {
                q = query(requestsRef, where("status", "==", options.status), orderBy("createdAt", "desc"))
            }

            const unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const requestsData = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    })) as BloodRequest[]

                    setRequests(requestsData)
                    setLoading(false)
                    setError(null)
                },
                (err) => {
                    console.error("Error fetching blood requests:", err)
                    setError(err.message)
                    setLoading(false)
                }
            )

            return () => unsubscribe()
        } catch (err: any) {
            console.error("Error setting up blood requests listener:", err)
            setError(err.message)
            setLoading(false)
        }
    }, [user, options.userId, options.status, options.bloodType])

    const createRequest = useCallback(async (data: Omit<BloodRequest, "id" | "createdAt" | "status" | "responses">) => {
        if (!user) throw new Error("Must be logged in to create request")

        try {
            await addDoc(collection(db, "blood_requests"), {
                ...data,
                userId: user.id,
                status: "active",
                responses: 0,
                createdAt: Timestamp.now()
            })
        } catch (err: any) {
            console.error("Error creating blood request:", err)
            throw new Error(err.message || "Failed to create request")
        }
    }, [user])

    const updateRequest = useCallback(async (requestId: string, updates: Partial<BloodRequest>) => {
        if (!user) throw new Error("Must be logged in")

        try {
            const requestRef = doc(db, "blood_requests", requestId)
            await updateDoc(requestRef, updates)
        } catch (err: any) {
            console.error("Error updating blood request:", err)
            throw new Error(err.message || "Failed to update request")
        }
    }, [user])

    const deleteRequest = useCallback(async (requestId: string) => {
        if (!user) throw new Error("Must be logged in")

        try {
            await deleteDoc(doc(db, "blood_requests", requestId))
        } catch (err: any) {
            console.error("Error deleting blood request:", err)
            throw new Error(err.message || "Failed to delete request")
        }
    }, [user])

    const respondToRequest = useCallback(async (requestId: string) => {
        if (!user) throw new Error("Must be logged in")

        try {
            const requestRef = doc(db, "blood_requests", requestId)
            await updateDoc(requestRef, {
                responses: increment(1),
                status: "matched",
                matchedDonorId: user.id
            })

            // Create donation record
            await addDoc(collection(db, "donations"), {
                donorId: user.id,
                requestId: requestId,
                status: "scheduled",
                createdAt: Timestamp.now()
            })
        } catch (err: any) {
            console.error("Error responding to request:", err)
            throw new Error(err.message || "Failed to respond to request")
        }
    }, [user])

    return {
        requests,
        loading,
        error,
        createRequest,
        updateRequest,
        deleteRequest,
        respondToRequest
    }
}
