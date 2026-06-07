"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { useBloodRequests } from "@/hooks/use-blood-requests"
import { useDonations } from "@/hooks/use-donations"
import { useUserProfile } from "@/hooks/use-user-profile"
import { useWebSocket } from "@/hooks/use-websocket"
import { useGeolocation } from "@/hooks/use-geolocation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { NotificationCenter } from "@/components/notification-center"
import { EmergencyAlert } from "@/components/emergency-alert"
import { LiveStatus } from "@/components/live-status"
import { Switch } from "@/components/ui/switch"
import {
  Heart,
  MapPin,
  Bell,
  User,
  LogOut,
  Clock,
  Phone,
  Navigation,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Award,
} from "lucide-react"

export default function DonorDashboard() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth()
  const router = useRouter()
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null)
  const [respondingTo, setRespondingTo] = useState<string | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    bloodType: "",
  })
  const [updating, setUpdating] = useState(false)

  // Real-time Firestore hooks
  const { requests, loading: requestsLoading, respondToRequest } = useBloodRequests({ status: "active" })
  const { donations, loading: donationsLoading } = useDonations()
  const { profile, toggleAvailability, updateProfile } = useUserProfile()

  const { isConnected, sendLocationUpdate, toggleDonorAvailability } = useWebSocket()
  const {
    latitude,
    longitude,
    getCurrentPosition,
    watchPosition,
    loading: locationLoading,
    error: locationError,
  } = useGeolocation()
  const [isLocationSharing, setIsLocationSharing] = useState(false)
  const [watchId, setWatchId] = useState<number | null>(null)

  const handleLocationToggle = async (enabled: boolean) => {
    setIsLocationSharing(enabled)
    toggleDonorAvailability(enabled)

    // Update Firestore availability
    try {
      await toggleAvailability()
    } catch (error) {
      console.error("Error toggling availability:", error)
    }

    if (enabled) {
      const id = watchPosition()
      if (id) setWatchId(id)
    } else {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId)
        setWatchId(null)
      }
    }
  }

  const handleRespondToRequest = async (requestId: string) => {
    try {
      setRespondingTo(requestId)
      await respondToRequest(requestId)
      alert("Successfully responded to request!")
    } catch (error: any) {
      alert(error.message || "Failed to respond to request")
    } finally {
      setRespondingTo(null)
    }
  }

  const handleEditProfile = () => {
    setEditForm({
      name: user.name || "",
      phone: user.phone || "",
      bloodType: user.bloodType || "",
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdateProfile = async () => {
    try {
      setUpdating(true)
      await updateProfile({
        name: editForm.name,
        phone: editForm.phone,
        bloodType: editForm.bloodType,
      })
      alert("Profile updated successfully!")
      setIsEditDialogOpen(false)
      // Reload to get updated user data
      window.location.reload()
    } catch (error: any) {
      alert(error.message || "Failed to update profile")
    } finally {
      setUpdating(false)
    }
  }

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/signin")
    }
    if (!isLoading && user && user.role !== "donor") {
      router.push("/dashboard")
    }
  }, [isLoading, isAuthenticated, user, router])

  useEffect(() => {
    if (isLocationSharing && latitude && longitude) {
      sendLocationUpdate({ lat: latitude, lng: longitude })
    }
  }, [latitude, longitude, isLocationSharing, sendLocationUpdate])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Heart className="h-8 w-8 text-primary animate-pulse mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if (!user || user.role !== "donor") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Heart className="h-8 w-8 text-primary animate-pulse mx-auto mb-4" />
          <p>Redirecting...</p>
        </div>
      </div>
    )
  }

  const handleSignOut = async () => {
    await signOut()
    router.push("/")
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200"
      case "urgent":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "moderate":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case "critical":
        return <AlertTriangle className="h-4 w-4" />
      case "urgent":
        return <Clock className="h-4 w-4" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  // Filter requests by donor's blood type compatibility
  const compatibleRequests = requests.filter((request: any) => {
    if (!user.bloodType) return false
    if (user.bloodType === "O-") return true // Universal donor
    if (user.bloodType === "O+") {
      return ["O+", "A+", "B+", "AB+"].includes(request.bloodType)
    }
    return request.bloodType === user.bloodType
  })

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary fill-current" />
            <span className="text-xl font-bold text-foreground">LifeLink</span>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className={isConnected ? "bg-green-50" : "bg-red-50"}>
              {isConnected ? "Connected" : "Disconnected"}
            </Badge>
            <NotificationCenter />
            <Button variant="ghost" size="icon">
              <User className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Welcome Section */}
          <div>
            <h1 className="text-3xl font-bold">Welcome back, {user.name}!</h1>
            <p className="text-muted-foreground">Thank you for being a life-saving donor.</p>
          </div>

          {/* Live Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <LiveStatus type="donor_count" />
            <LiveStatus type="active_requests" />
            <LiveStatus type="response_time" />
            <LiveStatus type="coverage_area" />
          </div>

          {/* Location Sharing Alert */}
          {isLocationSharing && (
            <Alert className="border-green-200 bg-green-50">
              <Navigation className="h-4 w-4" />
              <AlertDescription className="text-green-700">
                <strong>Location Sharing Active:</strong> Recipients can see your approximate location to find nearby
                donors.
              </AlertDescription>
            </Alert>
          )}

          {/* Main Content Tabs */}
          <Tabs defaultValue="requests" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="requests">Blood Requests</TabsTrigger>
              <TabsTrigger value="history">Donation History</TabsTrigger>
              <TabsTrigger value="profile">Profile</TabsTrigger>
            </TabsList>

            {/* Blood Requests Tab */}
            <TabsContent value="requests" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Nearby Blood Requests</h2>
                <Button size="sm">
                  <Navigation className="h-4 w-4 mr-2" />
                  Update Location
                </Button>
              </div>

              {compatibleRequests.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Heart className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Compatible Requests</h3>
                    <p className="text-muted-foreground text-center max-w-md">
                      There are currently no blood requests that match your blood type in your area. We'll notify you
                      when someone needs your help.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {compatibleRequests.map((request: any) => (
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-lg">{request.recipientName}</CardTitle>
                              <Badge className={getUrgencyColor(request.urgency)}>
                                {getUrgencyIcon(request.urgency)}
                                {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
                              </Badge>
                            </div>
                            <CardDescription className="flex items-center gap-4">
                              <span className="flex items-center gap-1">
                                <Heart className="h-4 w-4" />
                                {request.bloodType} • {request.unitsNeeded} units needed
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {request.distance || "Nearby"}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {request.timePosted || "Just now"}
                              </span>
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <p className="text-sm font-medium">{request.location}</p>
                            <p className="text-sm text-muted-foreground">Contact: {request.contactPhone || "N/A"}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              <MapPin className="h-4 w-4 mr-2" />
                              Directions
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleRespondToRequest(request.id)}
                              disabled={respondingTo === request.id}
                            >
                              <Phone className="h-4 w-4 mr-2" />
                              {respondingTo === request.id ? "Responding..." : "Respond"}
                            </Button>
                            {request.urgency === "critical" && (
                              <EmergencyAlert
                                requestId={request.id}
                                bloodType={request.bloodType}
                                location={request.location}
                                urgency={request.urgency}
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Donation History Tab */}
            <TabsContent value="history" className="space-y-4">
              <h2 className="text-xl font-semibold">Your Donation History</h2>

              <div className="grid gap-4">
                {donationsLoading ? (
                  <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                      Loading donation history...
                    </CardContent>
                  </Card>
                ) : donations.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <Heart className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Donations Yet</h3>
                      <p className="text-muted-foreground text-center max-w-md mb-4">
                        Respond to blood requests to start saving lives!
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  donations.map((donation: any) => (
                    <Card key={donation.id}>
                      <CardContent className="flex items-center justify-between p-6">
                        <div className="flex items-center gap-4">
                          <Avatar>
                            <AvatarFallback>
                              <Heart className="h-4 w-4" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{donation.recipientName || "Anonymous"}</p>
                            <p className="text-sm text-muted-foreground">
                              {donation.bloodType} • {donation.location}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {donation.date ? new Date(donation.date).toLocaleDateString() : "Date not available"}
                            </p>
                          </div>
                        </div>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          {donation.status || "Completed"}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-4">
              <h2 className="text-xl font-semibold">Donor Profile</h2>

              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Personal Information</CardTitle>
                    <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={handleEditProfile}>
                          Edit Profile
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Profile</DialogTitle>
                          <DialogDescription>
                            Update your personal information. Changes will be saved to your account.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="name">Full Name</Label>
                            <Input
                              id="name"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              placeholder="Enter your full name"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input
                              id="phone"
                              value={editForm.phone}
                              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                              placeholder="Enter your phone number"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="bloodType">Blood Type</Label>
                            <Input
                              id="bloodType"
                              value={editForm.bloodType}
                              onChange={(e) => setEditForm({ ...editForm, bloodType: e.target.value })}
                              placeholder="e.g., O+, A-, AB+"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button onClick={handleUpdateProfile} disabled={updating}>
                              {updating ? "Updating..." : "Save Changes"}
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Full Name</label>
                      <p className="text-sm text-muted-foreground">{user.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Email</label>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Blood Type</label>
                      <p className="text-sm text-muted-foreground">{user.bloodType || "Not specified"}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Phone</label>
                      <p className="text-sm text-muted-foreground">{user.phone || "Not specified"}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Donation Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Lives Saved</CardTitle>
                        <Award className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-primary">{donations.length}</div>
                        <p className="text-xs text-muted-foreground">Total donations completed</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Last Donation</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {donations.length > 0 && donations[0].date
                            ? new Date(donations[0].date).toLocaleDateString()
                            : "Never"}
                        </div>
                        <p className="text-xs text-muted-foreground">Most recent donation</p>
                      </CardContent>
                    </Card>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Availability Settings</CardTitle>
                  <CardDescription>Manage your donation availability and location sharing</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Share Location</p>
                      <p className="text-sm text-muted-foreground">
                        Allow recipients to see your approximate location
                      </p>
                    </div>
                    <Switch checked={isLocationSharing} onCheckedChange={handleLocationToggle} />
                  </div>
                  {locationError && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>{locationError}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
