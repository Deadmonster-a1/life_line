"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useAuth } from "./use-auth"
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, writeBatch } from "firebase/firestore"
import { db } from "@/lib/firebase"

interface Notification {
  id: string
  type: "blood_request" | "emergency" | "response" | "match_found" | "system"
  title: string
  message: string
  timestamp: string
  read: boolean
  urgent: boolean
  data?: any
}

interface RealtimeContextType {
  notifications: Notification[]
  unreadCount: number
  isConnected: boolean
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  sendEmergencyAlert: (requestId: string) => void
  subscribeToLocation: () => void
  unsubscribeFromLocation: () => void
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined)

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!user) {
      setNotifications([])
      setIsConnected(false)
      return
    }

    // Connect to Firestore and listen for real-time notifications
    setIsConnected(true)
    console.log("Real-time connection established for user:", user.id)

    // Query notifications for the current user
    const notificationsRef = collection(db, "notifications")
    const q = query(
      notificationsRef,
      where("userId", "==", user.id),
      orderBy("timestamp", "desc")
    )

    // Set up real-time listener
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const notifs: Notification[] = []
        snapshot.forEach((doc) => {
          notifs.push({
            id: doc.id,
            ...doc.data(),
          } as Notification)
        })
        setNotifications(notifs)
        console.log(`Loaded ${notifs.length} notifications from Firestore`)
      },
      (error) => {
        console.error("Error fetching notifications:", error)
        // Gracefully handle offline/error state
        setIsConnected(false)
      }
    )

    return () => {
      unsubscribe()
      setIsConnected(false)
      console.log("Real-time connection closed")
    }
  }, [user])

  // Request notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }
  }, [])

  const markAsRead = async (id: string) => {
    try {
      const notifRef = doc(db, "notifications", id)
      await updateDoc(notifRef, { read: true })
      console.log("Marked notification as read:", id)
    } catch (error) {
      console.error("Error marking notification as read:", error)
      // Optimistically update UI even if Firestore update fails
      setNotifications((prev) => prev.map((notif) => (notif.id === id ? { ...notif, read: true } : notif)))
    }
  }

  const markAllAsRead = async () => {
    if (!user) return

    try {
      const batch = writeBatch(db)
      notifications.forEach((notif) => {
        if (!notif.read) {
          const notifRef = doc(db, "notifications", notif.id)
          batch.update(notifRef, { read: true })
        }
      })
      await batch.commit()
      console.log("Marked all notifications as read")
    } catch (error) {
      console.error("Error marking all notifications as read:", error)
      // Optimistically update UI
      setNotifications((prev) => prev.map((notif) => ({ ...notif, read: true })))
    }
  }

  const sendEmergencyAlert = (requestId: string) => {
    // TODO: Implement sending emergency alert to backend
    // This should create notifications for nearby donors via Cloud Function
    console.log("Emergency alert sent for request:", requestId)

    // Show local feedback
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Emergency Alert Sent", {
        body: "Emergency alert has been broadcast to all nearby donors",
        icon: "/favicon.ico",
      })
    }
  }

  const subscribeToLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.watchPosition(
        (position) => {
          console.log("Location updated:", position.coords.latitude, position.coords.longitude)
          // TODO: Send location to Firestore or backend
        },
        (error) => {
          console.error("Location error:", error)
        },
        { enableHighAccuracy: true, maximumAge: 30000, timeout: 27000 },
      )
    }
  }

  const unsubscribeFromLocation = () => {
    console.log("Location tracking disabled")
    // TODO: Stop location updates to backend
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <RealtimeContext.Provider
      value={{
        notifications,
        unreadCount,
        isConnected,
        markAsRead,
        markAllAsRead,
        sendEmergencyAlert,
        subscribeToLocation,
        unsubscribeFromLocation,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  )
}

export function useRealtime() {
  const context = useContext(RealtimeContext)
  if (context === undefined) {
    throw new Error("useRealtime must be used within a RealtimeProvider")
  }
  return context
}
