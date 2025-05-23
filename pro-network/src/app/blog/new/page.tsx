"use client";

import { BlogPostForm } from "@/components/blog/BlogPostForm";
import { MainLayout } from "@/components/layout/MainLayout";

export default function NewBlogPostPage() {
  const handleSubmit = async (formData: FormData) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      throw new Error("You must be logged in to create a blog post");
    }

    const response = await fetch("http://127.0.0.1:8000/api/blog/posts/", {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Failed to create blog post");
    }
  };

  return (
    <MainLayout>
      <div className="container max-w-4xl py-8">
        <h1 className="text-3xl font-bold mb-8">Create New Blog Post</h1>
        <BlogPostForm onSubmit={handleSubmit} />
      </div>
    </MainLayout>
  );
} 