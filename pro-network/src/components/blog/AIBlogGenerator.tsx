"use client";

import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

interface AIBlogGeneratorProps {
  onGenerate: (title: string, content: string) => void;
}

export function AIBlogGenerator({ onGenerate }: AIBlogGeneratorProps) {
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [keywords, setKeywords] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedTitle, setGeneratedTitle] = useState("");
  const [generatedContent, setGeneratedContent] = useState("");

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast({
        title: "Error",
        description: "Please enter a topic",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("You must be logged in to use AI features");
      }

      const response = await fetch("http://127.0.0.1:8000/api/blog/generate/", {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topic,
          keywords: keywords.split(",").map(k => k.trim()).filter(k => k),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate blog post");
      }

      const data = await response.json();
      setGeneratedTitle(data.title);
      setGeneratedContent(data.content);
      onGenerate(data.title, data.content);
    } catch (error) {
      console.error("Error generating blog post:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate blog post",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="topic">Topic</Label>
        <Input
          id="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter the main topic of your blog post"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="keywords">Keywords (comma separated)</Label>
        <Input
          id="keywords"
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          placeholder="e.g., technology, programming, web development"
        />
      </div>

      <Button 
        onClick={handleGenerate} 
        disabled={loading}
        className="w-full"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generating...
          </>
        ) : (
          "Generate Blog Post"
        )}
      </Button>

      {generatedTitle && generatedContent && (
        <div className="space-y-4 mt-6">
          <div className="space-y-2">
            <Label>Generated Title</Label>
            <Input value={generatedTitle} readOnly />
          </div>
          <div className="space-y-2">
            <Label>Generated Content</Label>
            <Textarea
              value={generatedContent}
              readOnly
              className="min-h-[200px]"
            />
          </div>
          <div className="text-sm text-gray-500">
            <p>Review and edit the generated content before publishing.</p>
          </div>
        </div>
      )}
    </div>
  );
} 