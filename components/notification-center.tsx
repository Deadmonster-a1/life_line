"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Bell, Heart, AlertTriangle, Users, MapPin, Check } from "lucide-react"
import { useRealtime } from "@/hooks/use-realtime"

export function NotificationCenter() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, isConnected } = useRealtime()
  const [isOpen, setIsOpen] = useState(false)

  const getNotificationIcon = (type: string, urgent: boolean) => {
    if (urgent) return <AlertTriangle className="h-4 w-4 text-red-500" />

    switch (type) {
      case "blood_request":
        return <Heart className="h-4 w-4 text-primary" />
      case "emergency":
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case "match_found":
        return <Users className="h-4 w-4 text-green-500" />
      case "response":
        return <Bell className="h-4 w-4 text-blue-500" />
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />
    }
  }

  const formatTime = (timestamp: string) => {
    const now = new Date()
    const time = new Date(timestamp)
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="relative bg-transparent">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">Notifications</h3>
            <div className="flex items-center gap-1">
              <div className={`h-2 w-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
              <span className="text-xs text-muted-foreground">{isConnected ? "Live" : "Offline"}</span>
            </div>
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead}>
              <Check className="h-4 w-4 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        <ScrollArea className="h-96">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Bell className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No notifications yet</p>
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {notifications.map((notification) => (
                <Card
                  key={notification.id}
                  className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                    !notification.read ? "bg-blue-50 border-blue-200" : ""
                  } ${notification.urgent ? "border-red-200 bg-red-50" : ""}`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-start gap-3">
                      {getNotificationIcon(notification.type, notification.urgent)}
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">{notification.title}</p>
                          <span className="text-xs text-muted-foreground">{formatTime(notification.timestamp)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{notification.message}</p>
                        {notification.data && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {notification.data.bloodType && (
                              <span className="flex items-center gap-1">
                                <Heart className="h-3 w-3" />
                                {notification.data.bloodType}
                              </span>
                            )}
                            {notification.data.distance && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {notification.data.distance}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      {!notification.read && <div className="h-2 w-2 rounded-full bg-blue-500" />}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
