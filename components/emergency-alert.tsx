"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertTriangle, Siren, MapPin, Clock, Heart } from "lucide-react"
import { useRealtime } from "@/hooks/use-realtime"

interface EmergencyAlertProps {
  requestId: string
  bloodType: string
  location: string
  urgency: "critical" | "urgent" | "moderate"
}

export function EmergencyAlert({ requestId, bloodType, location, urgency }: EmergencyAlertProps) {
  const { sendEmergencyAlert } = useRealtime()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isAlertSent, setIsAlertSent] = useState(false)

  const handleSendAlert = () => {
    sendEmergencyAlert(requestId)
    setIsAlertSent(true)
    setTimeout(() => {
      setIsDialogOpen(false)
      setIsAlertSent(false)
    }, 2000)
  }

  const getUrgencyColor = () => {
    switch (urgency) {
      case "critical":
        return "text-red-600 bg-red-50 border-red-200"
      case "urgent":
        return "text-orange-600 bg-orange-50 border-orange-200"
      default:
        return "text-yellow-600 bg-yellow-50 border-yellow-200"
    }
  }

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button
          variant={urgency === "critical" ? "default" : "outline"}
          size="sm"
          className={urgency === "critical" ? "bg-red-600 hover:bg-red-700" : ""}
        >
          <Siren className="h-4 w-4 mr-2" />
          Emergency Alert
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Send Emergency Alert
          </DialogTitle>
          <DialogDescription>
            This will immediately notify all compatible donors within a 20km radius about this critical blood request.
          </DialogDescription>
        </DialogHeader>

        {!isAlertSent ? (
          <div className="space-y-4">
            <Card className={`border ${getUrgencyColor()}`}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  {bloodType} Blood Needed
                </CardTitle>
                <CardDescription className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {urgency} priority
                  </span>
                </CardDescription>
              </CardHeader>
            </Card>

            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Emergency alerts should only be used for life-threatening situations.</strong>
                <br />
                This will send push notifications, SMS, and email alerts to all compatible donors.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2 pt-4">
              <Button onClick={handleSendAlert} className="flex-1 bg-red-600 hover:bg-red-700">
                <Siren className="h-4 w-4 mr-2" />
                Send Emergency Alert
              </Button>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <Siren className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Emergency Alert Sent!</h3>
            <p className="text-muted-foreground">
              All compatible donors within 20km have been notified about this critical request.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
