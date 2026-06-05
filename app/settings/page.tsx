"use client";

import { useEffect, useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { User, Image } from "lucide-react";
import { auth, updateProfile } from "@/lib/firebase";

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch("/api/user/dashboard");
        if (response.ok) {
          const result = await response.json();
          setName(result.user.name || "");
          setEmail(result.user.email || "");
          setProfileImage(result.user.profileImage || "");
          return;
        }
      } catch (error) {
        console.error("Profile load error:", error);
      }

      const user = auth.currentUser;
      if (user) {
        setName(user.displayName || "");
        setEmail(user.email || "");
        setProfileImage(user.photoURL || "");
      }
    };

    loadProfile().finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setMessage("");

    if (!auth.currentUser) {
      setMessage("Please login again to update your profile.");
      return;
    }

    if (!name.trim()) {
      setMessage("Name is required.");
      return;
    }

    setLoading(true);

    try {
      await updateProfile(auth.currentUser, {
        displayName: name,
        photoURL: profileImage,
      });

      const token = await auth.currentUser.getIdToken(true);

      const response = await fetch("/api/user/update", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, profileImage }),
      });

      const result = await response.json();
      if (!response.ok) {
        setMessage(result.message || "Unable to update profile.");
      } else {
        setMessage("Profile updated successfully.");
      }
    } catch (error) {
      console.error(error);
      setMessage("Failed to save settings. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-foreground/70">Update your profile and save it to your account permanently.</p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        <div className="space-y-4">
          <GlassCard className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-black/10 flex items-center justify-center">
                <User className="w-6 h-6 text-white/80" />
              </div>
              <div>
                <p className="text-sm text-foreground/70">Profile</p>
                <h2 className="text-xl font-semibold">Personal Details</h2>
              </div>
            </div>
            <p className="mt-4 text-sm text-foreground/70">Use this section to update your display name and profile image.</p>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex items-center gap-4">
              <Image className="w-6 h-6 text-white/80" />
              <div>
                <p className="text-sm text-foreground/70">Photo</p>
                <p className="text-sm text-white/80">Add a URL to show your profile image in the dashboard.</p>
              </div>
            </div>
          </GlassCard>
        </div>

        <GlassCard className="md:col-span-2 p-8">
          <h2 className="text-xl font-bold mb-6 border-b border-black/10 dark:border-white/10 pb-4">Personal Information</h2>

          <div className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="settings-name" className="text-sm font-medium text-foreground/70">Full Name</label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-xl border border-black/10 dark:border-white/10 text-black bg-background/50 px-4 py-3"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="settings-email" className="text-sm font-medium text-foreground/70">Email Address</label>
              <input
                id="settings-email"
                type="email"
                value={email}
                disabled
                placeholder="you@example.com"
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-background/50 px-4 py-3 text-foreground/70"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="settings-profile-image" className="text-sm font-medium text-foreground/70">Profile Image URL</label>
              <input
                id="settings-profile-image"
                type="text"
                value={profileImage}
                onChange={(e) => setProfileImage(e.target.value)}
                placeholder="https://example.com/avatar.png"
                className="w-full rounded-xl border border-black/10 text-black dark:border-white/10 bg-background/50 px-4 py-3"
              />
            </div>

            <div className="pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-foreground/70">Your changes are saved to Firebase and Prisma after clicking Save.</div>
              <GradientButton onClick={handleSave} disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </GradientButton>
            </div>

            {message && <p className="text-sm text-foreground/70">{message}</p>}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
