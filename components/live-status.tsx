"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Activity, MapPin, Users, Clock } from "lucide-react"
import { useRealtime } from "@/hooks/use-realtime"
import { collection, query, where, onSnapshot } from "firebase/firestore"
import { db } from "@/lib/firebase"

interface LiveStatusProps {
  type: "donor_count" | "active_requests" | "response_time" | "coverage_area"
}

export function LiveStatus({ type }: LiveStatusProps) {
  const { isConnected } = useRealtime()
  const [value, setValue] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    let unsubscribe: (() => void) | undefined

    const setupListener = async () => {
      try {
        setIsLoading(true)

        switch (type) {
          case "donor_count": {
            // Count active donors in real-time
            const donorsQuery = query(
              collection(db, "users"),
              where("role", "==", "donor")
            )

            unsubscribe = onSnapshot(
              donorsQuery,
              (snapshot) => {
                setIsUpdating(true)
                setValue(snapshot.size)
                setIsLoading(false)
                setTimeout(() => setIsUpdating(false), 300)
              },
              (error) => {
                console.error("Error fetching donor count:", error)
                setValue(0)
                setIsLoading(false)
              }
            )
            break
          }

          case "active_requests": {
            // Count active blood requests in real-time
            const requestsQuery = query(
              collection(db, "blood_requests"),
              where("status", "==", "active")
            )

            unsubscribe = onSnapshot(
              requestsQuery,
              (snapshot) => {
                setIsUpdating(true)
                setValue(snapshot.size)
                setIsLoading(false)
                setTimeout(() => setIsUpdating(false), 300)
              },
              (error) => {
                console.error("Error fetching active requests:", error)
                setValue(0)
                setIsLoading(false)
              }
            )
            break
          }

          case "response_time": {
            // Calculate average response time from donations
            // For now, show N/A until we have donation data
            setValue(0)
            setIsLoading(false)
            break
          }

          case "coverage_area": {
            // Calculate coverage area from user locations
            // For now, show 0 until we have location data
            setValue(0)
            setIsLoading(false)
            break
          }
        }
      } catch (error) {
        console.error("Error setting up live status listener:", error)
        setValue(0)
        setIsLoading(false)
      }
    }

    setupListener()

    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [type])

  const getIcon = () => {
    switch (type) {
      case "donor_count":
        return <Users className="h-4 w-4" />
      case "active_requests":
        return <Activity className="h-4 w-4" />
      case "response_time":
        return <Clock className="h-4 w-4" />
      case "coverage_area":
        return <MapPin className="h-4 w-4" />
    }
  }

  const getLabel = () => {
    switch (type) {
      case "donor_count":
        return "Online Donors"
      case "active_requests":
        return "Active Requests"
      case "response_time":
        return "Avg Response (min)"
      case "coverage_area":
        return "Coverage Area (km²)"
    }
  }

  const getValueDisplay = () => {
    if (isLoading) return "..."

    switch (type) {
      case "coverage_area":
        return value > 0 ? `${value}k` : "N/A"
      case "response_time":
        return value > 0 ? value.toString() : "N/A"
      default:
        return value.toString()
    }
  }

  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getIcon()}
            <span className="text-sm font-medium">{getLabel()}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-lg font-bold transition-all duration-300 ${isUpdating ? "scale-110" : ""}`}>
              {getValueDisplay()}
            </span>
            <Badge variant={isConnected && !isLoading ? "default" : "secondary"} className="text-xs">
              {isLoading ? "..." : isConnected ? "LIVE" : "OFFLINE"}
            </Badge>
          </div>
        </div>
        {isUpdating && <div className="absolute inset-0 bg-blue-500/10 animate-pulse" />}
      </CardContent>
    </Card>
  )
}
