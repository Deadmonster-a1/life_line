"use client"

import { useEffect, useState, useCallback } from "react"
import {
    collection,
    query,
    orderBy,
    onSnapshot,
    updateDoc,
    deleteDoc,
    doc,
    where
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "./use-auth"

export interface AdminUser {
    id: string
    name: string
    email: string
    role: "donor" | "recipient" | "admin"
    bloodType?: string
    verified: boolean
    status: string
    joinDate: string
    lastActive: string
    donations?: number
    requests?: number
}

export interface AdminRequest {
    id: string
    recipient: string
    bloodType: string
    urgency: string
    status: string
    location: string
    createdAt: any
    responses: number
}

export interface PlatformStats {
    totalUsers: number
    totalDonors: number
    totalRecipients: number
    activeRequests: number
    completedDonations: number
    pendingVerifications: number
    emergencyAlerts: number
}

export function useAdminData() {
    const { user } = useAuth()
    const [users, setUsers] = useState<AdminUser[]>([])
    const [requests, setRequests] = useState<AdminRequest[]>([])
    const [stats, setStats] = useState<PlatformStats>({
        totalUsers: 0,
        totalDonors: 0,
        totalRecipients: 0,
        activeRequests: 0,
        completedDonations: 0,
        pendingVerifications: 0,
        emergencyAlerts: 0
    })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Fetch all users
    useEffect(() => {
        if (!user || user.role !== "admin") {
            setUsers([])
            setLoading(false)
            return
        }

        try {
            const usersRef = collection(db, "users")
            const q = query(usersRef, orderBy("createdAt", "desc"))

            const unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const usersData = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data(),
                        joinDate: doc.data().createdAt?.toDate?.()?.toISOString?.()?.split('T')[0] || "N/A",
                        lastActive: doc.data().lastActive?.toDate?.()?.toISOString?.()?.split('T')[0] || "N/A"
                    })) as AdminUser[]

                    setUsers(usersData)

                    // Calculate stats
                    const totalDonors = usersData.filter(u => u.role === "donor").length
                    const totalRecipients = usersData.filter(u => u.role === "recipient").length
                    const pendingVerifications = usersData.filter(u => !u.verified).length

                    setStats(prev => ({
                        ...prev,
                        totalUsers: usersData.length,
                        totalDonors,
                        totalRecipients,
                        pendingVerifications
                    }))

                    setError(null)
                },
                (err) => {
                    console.error("Error fetching users:", err)
                    setError(err.message)
                }
            )

            return () => unsubscribe()
        } catch (err: any) {
            console.error("Error setting up users listener:", err)
            setError(err.message)
        }
    }, [user])

    // Fetch all blood requests
    useEffect(() => {
        if (!user || user.role !== "admin") {
            setRequests([])
            setLoading(false)
            return
        }

        try {
            const requestsRef = collection(db, "blood_requests")
            const q = query(requestsRef, orderBy("createdAt", "desc"))

            const unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const requestsData = snapshot.docs.map(doc => ({
                        id: doc.id,
                        recipient: doc.data().recipientName || "Unknown",
                        bloodType: doc.data().bloodType,
                        urgency: doc.data().urgency,
                        status: doc.data().status,
                        location: doc.data().location,
                        createdAt: doc.data().createdAt,
                        responses: doc.data().responses || 0
                    })) as AdminRequest[]

                    setRequests(requestsData)

                    // Calculate request stats
                    const activeRequests = requestsData.filter(r => r.status === "active").length
                    const emergencyAlerts = requestsData.filter(r => r.urgency === "critical" && r.status === "active").length

                    setStats(prev => ({
                        ...prev,
                        activeRequests,
                        emergencyAlerts
                    }))

                    setLoading(false)
                    setError(null)
                },
                (err) => {
                    console.error("Error fetching requests:", err)
                    setError(err.message)
                    setLoading(false)
                }
            )

            return () => unsubscribe()
        } catch (err: any) {
            console.error("Error setting up requests listener:", err)
            setError(err.message)
            setLoading(false)
        }
    }, [user])

    // Fetch completed donations count
    useEffect(() => {
        if (!user || user.role !== "admin") return

        try {
            const donationsRef = collection(db, "donations")
            const q = query(donationsRef, where("status", "==", "completed"))

            const unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    setStats(prev => ({
                        ...prev,
                        completedDonations: snapshot.size
                    }))
                },
                (err) => {
                    console.error("Error fetching donations count:", err)
                }
            )

            return () => unsubscribe()
        } catch (err: any) {
            console.error("Error setting up donations listener:", err)
        }
    }, [user])

    const verifyUser = useCallback(async (userId: string) => {
        if (!user || user.role !== "admin") throw new Error("Admin access required")

        try {
            const userRef = doc(db, "users", userId)
            await updateDoc(userRef, {
                verified: true
            })
        } catch (err: any) {
            console.error("Error verifying user:", err)
            throw new Error(err.message || "Failed to verify user")
        }
    }, [user])

    const suspendUser = useCallback(async (userId: string) => {
        if (!user || user.role !== "admin") throw new Error("Admin access required")

        try {
            const userRef = doc(db, "users", userId)
            await updateDoc(userRef, {
                status: "suspended"
            })
        } catch (err: any) {
            console.error("Error suspending user:", err)
            throw new Error(err.message || "Failed to suspend user")
        }
    }, [user])

    const deleteUser = useCallback(async (userId: string) => {
        if (!user || user.role !== "admin") throw new Error("Admin access required")

        try {
            await deleteDoc(doc(db, "users", userId))
        } catch (err: any) {
            console.error("Error deleting user:", err)
            throw new Error(err.message || "Failed to delete user")
        }
    }, [user])

    return {
        users,
        requests,
        stats,
        loading,
        error,
        verifyUser,
        suspendUser,
        deleteUser
    }
}
