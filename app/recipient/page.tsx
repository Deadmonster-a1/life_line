"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { useBloodRequests } from "@/hooks/use-blood-requests"
import { useWebSocket } from "@/hooks/use-websocket"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NotificationCenter } from "@/components/notification-center"
import { LiveStatus } from "@/components/live-status"
import { Heart, MapPin, LogOut, Clock, Phone, Plus, Trash2, AlertTriangle } from "lucide-react"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

export default function RecipientDashboard() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth()
  const router = useRouter()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    bloodType: "",
    urgency: "moderate",
    unitsNeeded: 1,
    location: "",
    description: "",
    contactPhone: "",
  })

  // Real-time Firestore hooks
  const { requests, loading: requestsLoading, createRequest, deleteRequest } = useBloodRequests()
  const { nearbyDonors } = useWebSocket()

  // Filter user's own requests
  const myRequests = requests.filter((req: any) => req.userId === user?.id)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth/signin")
    }
    if (!isLoading && user && user.role !== "recipient") {
      router.push("/dashboard")
    }
  }, [isLoading, isAuthenticated, user, router])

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

  if (!user || user.role !== "recipient") {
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

  const handleCreateRequest = async () => {
    if (!formData.bloodType || !formData.location || !formData.contactPhone) {
      alert("Please fill in all required fields")
      return
    }

    try {
      await createRequest({
        recipientName: user.name,
        bloodType: formData.bloodType,
        urgency: formData.urgency as "critical" | "urgent" | "moderate",
        unitsNeeded: formData.unitsNeeded,
        location: formData.location,
        description: formData.description,
        contactPhone: formData.contactPhone,
        userId: user.id,
      })
      setIsDialogOpen(false)
      setFormData({
        bloodType: "",
        urgency: "moderate",
        unitsNeeded: 1,
        location: "",
        description: "",
        contactPhone: "",
      })
      alert("Blood request created successfully!")
    } catch (error: any) {
      alert(error.message || "Failed to create request")
    }
  }

  const handleDeleteRequest = async (requestId: string) => {
    if (!confirm("Are you sure you want to delete this request?")) return

    try {
      await deleteRequest(requestId)
      alert("Request deleted successfully")
    } catch (error: any) {
      alert(error.message || "Failed to delete request")
    }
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
            <NotificationCenter />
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Welcome, {user.name}!</h1>
              <p className="text-muted-foreground">Manage your blood requests and find donors.</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Request
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Blood Request</DialogTitle>
                  <DialogDescription>Fill in the details for your blood request</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="bloodType">Blood Type *</Label>
                    <Select value={formData.bloodType} onValueChange={(value) => setFormData({ ...formData, bloodType: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select blood type" />
                      </SelectTrigger>
                      <SelectContent>
                        {bloodTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="urgency">Urgency</Label>
                    <Select value={formData.urgency} onValueChange={(value) => setFormData({ ...formData, urgency: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="units">Units Needed</Label>
                    <Input
                      id="units"
                      type="number"
                      min="1"
                      value={formData.unitsNeeded}
                      onChange={(e) => setFormData({ ...formData, unitsNeeded: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="City, Hospital"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Contact Phone *</Label>
                    <Input
                      id="phone"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="+1234567890"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Additional details..."
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateRequest}>Create Request</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Live Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <LiveStatus type="donor_count" />
            <LiveStatus type="active_requests" />
            <LiveStatus type="response_time" />
            <LiveStatus type="coverage_area" />
          </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="requests" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="requests">My Requests</TabsTrigger>
              <TabsTrigger value="donors">Nearby Donors</TabsTrigger>
            </TabsList>

            {/* My Requests Tab */}
            <TabsContent value="requests" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Blood Requests</h2>
                <Badge variant="outline">{myRequests.length} requests</Badge>
              </div>

              <div className="grid gap-4">
                {requestsLoading ? (
                  <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                      Loading requests...
                    </CardContent>
                  </Card>
                ) : myRequests.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <Heart className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Requests Yet</h3>
                      <p className="text-muted-foreground text-center max-w-md mb-4">
                        Create your first blood request to find donors in your area.
                      </p>
                      <Button onClick={() => setIsDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Request
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  myRequests.map((request: any) => (
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-lg">Blood Type: {request.bloodType}</CardTitle>
                              <Badge className={getUrgencyColor(request.urgency)}>
                                {request.urgency === "critical" && <AlertTriangle className="h-3 w-3 mr-1" />}
                                {request.urgency.charAt(0).toUpperCase() + request.urgency.slice(1)}
                              </Badge>
                            </div>
                            <CardDescription className="flex items-center gap-4">
                              <span className="flex items-center gap-1">
                                <Heart className="h-4 w-4" />
                                {request.unitsNeeded} units needed
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {request.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : "Recently"}
                              </span>
                            </CardDescription>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteRequest(request.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {request.description && <p className="text-sm">{request.description}</p>}
                          <p className="text-sm text-muted-foreground">Contact: {request.contactPhone}</p>
                          <Badge variant="secondary">Status: {request.status || "Active"}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Nearby Donors Tab */}
            <TabsContent value="donors" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Nearby Donors</h2>
                <Badge variant="outline">{nearbyDonors.length} donors</Badge>
              </div>

              <div className="grid gap-4">
                {nearbyDonors.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No Nearby Donors</h3>
                      <p className="text-muted-foreground text-center max-w-md">
                        No donors are currently sharing their location in your area.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  nearbyDonors.map((donor: any) => (
                    <Card key={donor.id}>
                      <CardContent className="flex items-center justify-between p-6">
                        <div>
                          <p className="font-medium">{donor.name}</p>
                          <p className="text-sm text-muted-foreground">Blood Type: {donor.bloodType}</p>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {donor.distance || "Nearby"}
                          </p>
                        </div>
                        <Button size="sm">
                          <Phone className="h-4 w-4 mr-2" />
                          Contact
                        </Button>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
