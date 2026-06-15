"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Send, Clock, FileText, PenSquare, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PlatformSelector } from "@/components/compose/platform-selector";
import { CaptionEditor } from "@/components/compose/caption-editor";
import { MediaUploader } from "@/components/compose/media-uploader";
import { AIToolbar } from "@/components/compose/ai-toolbar";
import { PostPreview } from "@/components/compose/post-preview";
import { ScheduleToggle } from "@/components/compose/schedule-toggle";

interface ConnectedAccount {
  id: string;
  platform: string;
  profileName: string;
  profileImageUrl: string | null;
}

interface EditPost {
  id: string;
  content: string;
  mediaUrls: string[];
  scheduledFor: Date | null;
  status: string;
  platforms: string[];
}

interface ComposeClientProps {
  connectedAccounts: ConnectedAccount[];
  editPost?: EditPost | null;
}

export function ComposeClient({ connectedAccounts, editPost }: ComposeClientProps) {
  const router = useRouter();
  const [content, setContent] = useState(editPost?.content ?? "");
  const [mediaUrls, setMediaUrls] = useState<string[]>(editPost?.mediaUrls ?? []);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(editPost?.platforms ?? []);
  const [scheduledFor, setScheduledFor] = useState<Date | null>(
    editPost?.scheduledFor ? new Date(editPost.scheduledFor) : null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const isEditing = !!editPost;

  const submit = async (action: "draft" | "schedule" | "publish") => {
    if (!content.trim()) {
      toast.error("Please write some content before posting");
      return;
    }
    if (selectedPlatforms.length === 0) {
      toast.error("Please select at least one platform");
      return;
    }
    if (action === "schedule" && !scheduledFor) {
      toast.error("Please select a date and time to schedule");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        content,
        mediaUrls,
        platforms: selectedPlatforms,
        scheduledFor: action === "schedule" && scheduledFor ? scheduledFor.toISOString() : null,
        status: action === "draft" ? "DRAFT" : action === "schedule" ? "SCHEDULED" : "PUBLISHED",
      };

      let res: Response;
      if (isEditing && editPost) {
        // PATCH existing post
        res = await fetch(`/api/posts/${editPost.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            mediaUrls,
            scheduledFor: action === "schedule" && scheduledFor ? scheduledFor.toISOString() : null,
            status: action === "draft" ? "DRAFT" : action === "schedule" ? "SCHEDULED" : "PUBLISHED",
          }),
        });
      } else {
        res = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to save post");
      }

      const messages = {
        draft: "Draft saved successfully",
        schedule: `Post scheduled for ${scheduledFor?.toLocaleString()}`,
        publish: "Post published successfully!",
      };

      toast.success(messages[action]);
      router.push("/dashboard");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-purple-300 flex items-center gap-2">
            <PenSquare className="h-8 w-8 text-violet-500" />
            {isEditing ? "Edit Post" : "Compose Post"}
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1 text-sm">
            {isEditing
              ? "Update your post content, schedule, or platforms."
              : "Create and schedule content across all your connected platforms."}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowPreview((v) => !v)}
          className="text-xs font-semibold gap-2 hidden md:flex"
        >
          <Eye className="h-3.5 w-3.5" />
          {showPreview ? "Hide Preview" : "Show Preview"}
        </Button>
      </div>

      <div className={`grid gap-6 ${showPreview ? "lg:grid-cols-[1fr_380px]" : "grid-cols-1 max-w-3xl"}`}>
        {/* Left: Compose form */}
        <div className="space-y-5">
          {/* Platform Selector */}
          <Card className="border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <CardHeader className="pb-3 pt-4 px-5">
              <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                Select Platforms
              </h3>
              <p className="text-xs text-zinc-400">
                Choose which platforms to post to
              </p>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              <PlatformSelector
                connectedAccounts={connectedAccounts}
                selectedPlatforms={selectedPlatforms}
                onChange={setSelectedPlatforms}
              />
            </CardContent>
          </Card>

          {/* Content Editor */}
          <Card className="border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <CardHeader className="pb-3 pt-4 px-5">
              <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                Post Content
              </h3>
            </CardHeader>
            <CardContent className="px-5 pb-4 space-y-4">
              {/* AI Toolbar */}
              <AIToolbar
                content={content}
                selectedPlatforms={selectedPlatforms}
                onContentChange={setContent}
              />

              <Separator />

              {/* Caption Editor */}
              <CaptionEditor
                content={content}
                onChange={setContent}
                selectedPlatforms={selectedPlatforms}
              />
            </CardContent>
          </Card>

          {/* Media Uploader */}
          <Card className="border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <CardHeader className="pb-3 pt-4 px-5">
              <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                Media
              </h3>
              <p className="text-xs text-zinc-400">
                Attach images or videos to your post
              </p>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              <MediaUploader mediaUrls={mediaUrls} onMediaChange={setMediaUrls} />
            </CardContent>
          </Card>

          {/* Schedule Toggle */}
          <Card className="border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <CardContent className="px-5 py-4">
              <ScheduleToggle
                scheduledFor={scheduledFor}
                onScheduleChange={setScheduledFor}
              />
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-1">
            {scheduledFor ? (
              /* Schedule toggle is ON — show only Schedule Post */
              <Button
                type="button"
                onClick={() => submit("schedule")}
                disabled={isSubmitting || !scheduledFor}
                className="font-semibold text-sm gap-2 bg-linear-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white border-0 shadow-lg shadow-violet-500/20 hover:shadow-violet-500/35 transition-all duration-300 hover:-translate-y-0.5"
              >
                <Clock className="h-4 w-4" />
                {isSubmitting ? "Scheduling..." : "Schedule Post"}
              </Button>
            ) : (
              /* Schedule toggle is OFF — show Save as Draft + Publish Now */
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => submit("draft")}
                  disabled={isSubmitting}
                  className="font-semibold text-sm gap-2 border-zinc-300"
                >
                  <FileText className="h-4 w-4" />
                  Save as Draft
                </Button>

                <Button
                  type="button"
                  onClick={() => submit("publish")}
                  disabled={isSubmitting}
                  className="font-semibold text-sm gap-2 bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 transition-all duration-300 hover:-translate-y-0.5"
                >
                  <Send className="h-4 w-4" />
                  {isSubmitting ? "Publishing..." : "Publish Now"}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Right: Preview panel */}
        {showPreview && (
          <div className="hidden md:block">
            <Card className="border border-zinc-200 dark:border-zinc-800 shadow-xs sticky top-20">
              <CardHeader className="pb-3 pt-4 px-5">
                <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                  <Eye className="h-4 w-4 text-zinc-400" />
                  Live Preview
                </h3>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <PostPreview
                  content={content}
                  mediaUrls={mediaUrls}
                  selectedPlatforms={selectedPlatforms}
                  connectedAccounts={connectedAccounts}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
