"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BlogPostForm } from "@/components/blog/BlogPostForm";
import { MainLayout } from "@/components/layout/MainLayout";

interface BlogPost {
  id: number;
  title: string;
  content: string;
  thumbnail: string;
  tags: string[];
}

export default function EditBlogPostPage() {
  const params = useParams();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("You must be logged in to edit a blog post");
      }

      const response = await fetch(`http://127.0.0.1:8000/api/blog/posts/${params.id}/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch blog post");
      }

      const data = await response.json();
      setPost({
        ...data,
        tags: data.tags.map((tag: { name: string }) => tag.name),
      });
      setLoading(false);
    };

    fetchPost().catch((error) => {
      console.error("Error fetching post:", error);
      setLoading(false);
    });
  }, [params.id]);

  const handleSubmit = async (formData: FormData) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      throw new Error("You must be logged in to edit a blog post");
    }

    const response = await fetch(`http://127.0.0.1:8000/api/blog/posts/${params.id}/`, {
      method: "PUT",
      headers: {
        Authorization: `Token ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Failed to update blog post");
    }
  };

  return (
    <MainLayout>
      <div className="container max-w-4xl py-8">
        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : !post ? (
          <div className="text-center py-8">Post not found</div>
        ) : (
          <>
            <h1 className="text-3xl font-bold mb-8">Edit Blog Post</h1>
            <BlogPostForm initialData={post} onSubmit={handleSubmit} />
          </>
        )}
      </div>
    </MainLayout>
  );
} 