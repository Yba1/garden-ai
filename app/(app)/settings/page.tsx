"use client"

import { useState, useEffect } from "react"
import { Settings, MapPin } from "lucide-react"
import { toast } from "sonner"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"

export default function SettingsPage() {
  const [supabase] = useState(createClient)
  const [user, setUser] = useState<User | null>(null)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const [hardinessZone, setHardinessZone] = useState("")
  const [locationName, setLocationName] = useState("")
  const [hemisphere, setHemisphere] = useState<"northern" | "southern">("northern")
  const [locationLoading, setLocationLoading] = useState(false)

  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data: { user: currentUser } }) => setUser(currentUser))
  }, [supabase])

  useEffect(() => {
    fetch("/api/location")
      .then((r) => r.json())
      .then((data) => {
        if (data) {
          setHardinessZone(data.hardiness_zone ?? "")
          setLocationName(data.location_name ?? "")
          setHemisphere(data.hemisphere ?? "northern")
        }
      })
      .catch(() => null)
  }, [])

  const initials = user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : "?"

  async function handlePasswordUpdate() {
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters")
      return
    }
    setPasswordLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      toast.success("Password updated successfully")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update password"
      )
    } finally {
      setPasswordLoading(false)
    }
  }

  async function handleLocationSave() {
    setLocationLoading(true)
    try {
      const res = await fetch("/api/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hardiness_zone: hardinessZone, location_name: locationName, hemisphere }),
      })
      if (!res.ok) throw new Error("Failed to save location")
      toast.success("Location saved")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save location")
    } finally {
      setLocationLoading(false)
    }
  }

  async function handleDeleteAccount() {
    setDeleteLoading(true)
    try {
      await supabase.auth.signOut()
      window.location.href = "/"
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete account"
      )
      setDeleteLoading(false)
    }
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8 space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="size-5" />
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user?.email ?? "Loading…"}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Email address
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-medium">Change Password</h3>
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
            </div>
            <Button
              onClick={handlePasswordUpdate}
              disabled={passwordLoading || !newPassword || !confirmPassword}
            >
              {passwordLoading ? "Updating…" : "Update Password"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="ring-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Permanently delete your account and all plant data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog>
            <DialogTrigger render={<Button variant="destructive" />}>
              Delete Account
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Account</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. Your account and all associated
                  plants, scans, and insights will be permanently deleted.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                  Cancel
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={deleteLoading}
                >
                  {deleteLoading ? "Deleting…" : "Yes, Delete Account"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Email notifications</p>
              <p className="text-xs text-muted-foreground">
                Get updates about your plants via email
              </p>
            </div>
            <Badge variant="secondary">Coming Soon</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Push notifications</p>
              <p className="text-xs text-muted-foreground">
                Receive push notifications on your device
              </p>
            </div>
            <Badge variant="secondary">Coming Soon</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Garden Location */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="size-4" />
            Garden Location
          </CardTitle>
          <CardDescription>
            Set your location and hardiness zone for seasonal care recommendations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="hardiness-zone">USDA Hardiness Zone</Label>
            <Input
              id="hardiness-zone"
              value={hardinessZone}
              onChange={(e) => setHardinessZone(e.target.value)}
              placeholder="e.g. 7b"
            />
            <p className="text-xs text-muted-foreground">
              Common zones: 5a, 5b, 6a, 6b, 7a, 7b, 8a, 8b.{" "}
              <a
                href="https://planthardiness.ars.usda.gov"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 hover:text-foreground transition-colors"
              >
                Find your zone →
              </a>
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="location-name">Location Name</Label>
            <Input
              id="location-name"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="e.g. Seattle, WA"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hemisphere">Hemisphere</Label>
            <Select
              value={hemisphere}
              onValueChange={(v) => setHemisphere(v as "northern" | "southern")}
            >
              <SelectTrigger id="hemisphere">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="northern">Northern Hemisphere</SelectItem>
                <SelectItem value="southern">Southern Hemisphere</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleLocationSave}
            disabled={locationLoading || !hardinessZone}
          >
            {locationLoading ? "Saving…" : "Save Location"}
          </Button>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle>About</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">GardenAI version</span>
            <span className="font-mono">v1.0.0</span>
          </div>
          <Separator />
          <div className="space-y-2 text-muted-foreground">
            <p>
              Plant identification powered by{" "}
              <a
                href="https://plantnet.org"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 hover:text-foreground transition-colors"
              >
                PlantNet API
              </a>
            </p>
            <p>
              Plant health analysis powered by{" "}
              <a
                href="https://kindwise.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 hover:text-foreground transition-colors"
              >
                Kindwise
              </a>
            </p>
            <p>AI insights generated with GPT-4o</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
