"use client"

import { useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, Users, Zap } from "lucide-react"

interface DonorLocation {
  userId: string
  lat: number
  lng: number
  bloodType: string
  available: boolean
  distance?: string
  name?: string
}

interface DonorMapProps {
  donors: DonorLocation[]
  userLocation?: { lat: number; lng: number }
  onDonorSelect?: (donor: DonorLocation) => void
}

export function DonorMap({ donors, userLocation, onDonorSelect }: DonorMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [selectedDonor, setSelectedDonor] = useState<DonorLocation | null>(null)

  // Mock map implementation - in real app would use Google Maps or Mapbox
  const mockDonorNames = ["John D.", "Sarah M.", "Mike R.", "Lisa K.", "Tom W."]

  const donorsWithNames = donors.map((donor, index) => ({
    ...donor,
    name: mockDonorNames[index % mockDonorNames.length],
    distance: `${(Math.random() * 5 + 0.5).toFixed(1)} km`,
  }))

  const handleDonorClick = (donor: DonorLocation) => {
    setSelectedDonor(donor)
    onDonorSelect?.(donor)
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Live Donor Map
            <Badge variant="secondary" className="ml-auto">
              <Zap className="h-3 w-3 mr-1" />
              Live
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Mock Map Display */}
          <div
            ref={mapRef}
            className="w-full h-64 bg-gray-100 rounded-lg relative overflow-hidden border-2 border-dashed border-gray-300"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center space-y-2">
                <MapPin className="h-8 w-8 text-gray-400 mx-auto" />
                <p className="text-sm text-gray-500">Interactive Map</p>
                <p className="text-xs text-gray-400">{donors.length} donors nearby • Updates every 5s</p>
              </div>
            </div>

            {/* Mock donor markers */}
            {donorsWithNames.map((donor, index) => (
              <div
                key={donor.userId}
                className={`absolute w-4 h-4 rounded-full cursor-pointer transition-all hover:scale-125 ${
                  donor.available ? "bg-green-500" : "bg-gray-400"
                } ${selectedDonor?.userId === donor.userId ? "ring-2 ring-blue-500 scale-125" : ""}`}
                style={{
                  left: `${20 + ((index * 15) % 60)}%`,
                  top: `${30 + ((index * 10) % 40)}%`,
                }}
                onClick={() => handleDonorClick(donor)}
                title={`${donor.name} (${donor.bloodType})`}
              />
            ))}

            {/* User location marker */}
            {userLocation && (
              <div
                className="absolute w-3 h-3 bg-blue-600 rounded-full ring-2 ring-blue-200"
                style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}
                title="Your location"
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Donor List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Nearby Donors ({donorsWithNames.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {donorsWithNames.map((donor) => (
              <div
                key={donor.userId}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors hover:bg-gray-50 ${
                  selectedDonor?.userId === donor.userId ? "bg-blue-50 border-blue-200" : ""
                }`}
                onClick={() => handleDonorClick(donor)}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${donor.available ? "bg-green-500" : "bg-gray-400"}`} />
                  <div>
                    <p className="font-medium">{donor.name}</p>
                    <p className="text-sm text-gray-500">{donor.distance} away</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-red-100 text-red-800">{donor.bloodType}</Badge>
                  <Badge
                    variant="secondary"
                    className={donor.available ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                  >
                    {donor.available ? "Available" : "Busy"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
