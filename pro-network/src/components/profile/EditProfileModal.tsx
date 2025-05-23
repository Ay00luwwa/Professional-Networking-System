"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

interface UserData {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  location: string;
  bio: string;
  role: string;
  mobile_number: string;
  website: string;
  linkedin: string;
  github: string;
  twitter: string;
  skills: string;
  experience: string;
}

interface EditProfileModalProps {
  userData: UserData;
  onUpdate: (updatedData: UserData) => void;
}

export function EditProfileModal({ userData, onUpdate }: EditProfileModalProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState<UserData>({
    username: userData.username || '',
    email: userData.email || '',
    first_name: userData.first_name || '',
    last_name: userData.last_name || '',
    location: userData.location || '',
    bio: userData.bio || '',
    role: userData.role || 'employer',
    mobile_number: userData.mobile_number || '',
    website: userData.website || '',
    linkedin: userData.linkedin || '',
    github: userData.github || '',
    twitter: userData.twitter || '',
    skills: userData.skills || '',
    experience: userData.experience || '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validateURL = (url: string) => {
    if (!url) return true;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate URLs
    if (!validateURL(formData.website) || !validateURL(formData.linkedin) || 
        !validateURL(formData.github) || !validateURL(formData.twitter)) {
      toast({
        title: "Error",
        description: "Please enter valid URLs for website and social media links",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        toast({
          title: "Authentication required",
          description: "Please sign in to update your profile",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch('http://127.0.0.1:8000/api/profiles/me/', {
        method: 'PATCH',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Server error:', errorData);
        throw new Error(
          errorData.detail || 
          Object.values(errorData).flat().join(', ') || 
          'Failed to update profile'
        );
      }

      const updatedData = await response.json();
      onUpdate(updatedData);
      setIsOpen(false);
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-primary text-primary">
          <span className="mr-2">Edit Profile</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>
            Update your profile information. All fields are optional.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[70vh] pr-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="first_name" className="text-sm">First Name</Label>
                <Input
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  className="h-9"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="last_name" className="text-sm">Last Name</Label>
                <Input
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  className="h-9"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="role" className="text-sm">Role/Title</Label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="employer">Employer</option>
                <option value="freelancer">Freelancer</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="location" className="text-sm">Location</Label>
              <Input
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="bio" className="text-sm">Bio</Label>
              <Textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={3}
                className="min-h-[60px]"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="skills" className="text-sm">Skills (comma separated)</Label>
              <Input
                id="skills"
                name="skills"
                value={formData.skills}
                onChange={handleChange}
                placeholder="e.g., React, TypeScript, Python"
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="experience" className="text-sm">Experience</Label>
              <Textarea
                id="experience"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                rows={3}
                className="min-h-[60px]"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="mobile_number" className="text-sm">Phone Number</Label>
              <Input
                id="mobile_number"
                name="mobile_number"
                value={formData.mobile_number}
                onChange={handleChange}
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="website" className="text-sm">Website</Label>
              <Input
                id="website"
                name="website"
                value={formData.website}
                onChange={handleChange}
                placeholder="https://"
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="linkedin" className="text-sm">LinkedIn</Label>
              <Input
                id="linkedin"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/username"
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="github" className="text-sm">GitHub</Label>
              <Input
                id="github"
                name="github"
                value={formData.github}
                onChange={handleChange}
                placeholder="https://github.com/username"
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="twitter" className="text-sm">Twitter</Label>
              <Input
                id="twitter"
                name="twitter"
                value={formData.twitter}
                onChange={handleChange}
                placeholder="https://twitter.com/username"
                className="h-9"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                className="h-9"
              >
                Cancel
              </Button>
              <Button type="submit" className="h-9">Save Changes</Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
} 