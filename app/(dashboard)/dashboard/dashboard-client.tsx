"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  LayoutGrid,
  Trash2,
  PenSquare,
  CalendarClock,
  Send,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface PostTarget {
  id: string;
  platform: string;
  status: string;
  externalPostId: string | null;
  error: string | null;
  publishedAt: Date | null;
}

interface Post {
  id: string;
  content: string;
  mediaUrls: unknown;
  status: string;
  scheduledFor: Date | null;
  createdAt: Date;
  updatedAt: Date;
  postTargets: PostTarget[];
}

interface Metrics {
  total: number;
  drafts: number;
  scheduled: number;
  published: number;
  failed: number;
}

interface DashboardClientProps {
  posts: Post[];
  metrics: Metrics;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; icon: React.ElementType; badgeClass: string }
> = {
  DRAFT: {
    label: "Draft",
    icon: FileText,
    badgeClass:
      "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
  },
  SCHEDULED: {
    label: "Scheduled",
    icon: CalendarClock,
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-800",
  },
  PUBLISHED: {
    label: "Published",
    icon: CheckCircle2,
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800",
  },
  FAILED: {
    label: "Failed",
    icon: XCircle,
    badgeClass:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
  },
};

const PLATFORM_TARGET_CONFIG: Record<
  string,
  { publishedClass: string; failedClass: string }
> = {
  default: {
    publishedClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
    failedClass: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  },
};

function PostStatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.DRAFT;
  const Icon = config.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold",
        config.badgeClass
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
}

function PlatformTargetBadge({ target }: { target: PostTarget }) {
  const isPublished = target.status === "PUBLISHED";
  const isFailed = target.status === "FAILED";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize",
        isPublished
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300"
          : isFailed
          ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
          : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
      )}
      title={target.error ?? undefined}
    >
      {isPublished ? (
        <CheckCircle2 className="h-2.5 w-2.5" />
      ) : isFailed ? (
        <XCircle className="h-2.5 w-2.5" />
      ) : (
        <Clock className="h-2.5 w-2.5" />
      )}
      {target.platform}
    </span>
  );
}

function PostCard({ post, onDelete }: { post: Post; onDelete: (id: string) => void }) {
  const hasFailed = post.postTargets.some((t) => t.status === "FAILED");
  const effectiveStatus = hasFailed && post.status === "PUBLISHED" ? "FAILED" : post.status;

  return (
    <Card className="border border-zinc-200 dark:border-zinc-800 shadow-xs hover:shadow-sm transition-shadow">
      <CardContent className="px-5 py-4 space-y-3">
        {/* Top row: status + date + actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <PostStatusBadge status={effectiveStatus} />
            {post.status === "SCHEDULED" && post.scheduledFor && (
              <span className="text-[11px] text-violet-600 dark:text-violet-400 font-medium flex items-center gap-1">
                <CalendarClock className="h-3 w-3" />
                {format(new Date(post.scheduledFor), "MMM d, yyyy 'at' h:mm a")}
              </span>
            )}
            {post.status === "PUBLISHED" && (
              <span className="text-[11px] text-zinc-400 font-medium">
                {format(new Date(post.updatedAt), "MMM d, yyyy 'at' h:mm a")}
              </span>
            )}
            {post.status === "DRAFT" && (
              <span className="text-[11px] text-zinc-400 font-medium">
                Saved {format(new Date(post.createdAt), "MMM d, yyyy")}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                    aria-label="Delete post"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete post?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete the post
                    {post.status === "SCHEDULED" ? " and cancel the scheduled publish" : ""}.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(post.id)}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Content preview */}
        <p className="text-sm text-zinc-700 dark:text-zinc-300 line-clamp-3 leading-relaxed">
          {post.content}
        </p>

        {/* Platform targets */}
        {post.postTargets.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {post.postTargets.map((target) => (
              <PlatformTargetBadge key={target.id} target={target} />
            ))}
          </div>
        )}

        {/* Failed error details */}
        {hasFailed && (
          <div className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
            <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>
              {post.postTargets
                .filter((t) => t.status === "FAILED" && t.error)
                .map((t) => `${t.platform}: ${t.error}`)
                .join(" · ") || "One or more platforms failed to publish."}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-400">
      <FileText className="h-10 w-10 mb-3 opacity-30" />
      <p className="text-sm font-medium">No {label} posts yet</p>
      <p className="text-xs mt-1">Posts you create will appear here.</p>
    </div>
  );
}

export function DashboardClient({ posts, metrics }: DashboardClientProps) {
  const router = useRouter();
  const [localPosts, setLocalPosts] = useState(posts);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to delete post");
      }
      setLocalPosts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Post deleted");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  // Derive counts from local state (updates after deletes)
  const counts = {
    total: localPosts.length,
    drafts: localPosts.filter((p) => p.status === "DRAFT").length,
    scheduled: localPosts.filter((p) => p.status === "SCHEDULED").length,
    published: localPosts.filter((p) => p.status === "PUBLISHED").length,
    failed: localPosts.filter((p) => p.postTargets.some((t) => t.status === "FAILED")).length,
  };

  const filterPosts = (tab: string) => {
    if (tab === "all") return localPosts;
    if (tab === "drafts") return localPosts.filter((p) => p.status === "DRAFT");
    if (tab === "scheduled") return localPosts.filter((p) => p.status === "SCHEDULED");
    if (tab === "published") return localPosts.filter((p) => p.status === "PUBLISHED");
    if (tab === "failed") return localPosts.filter((p) => p.postTargets.some((t) => t.status === "FAILED"));
    return localPosts;
  };

  const metricCards = [
    { label: "Total Posts", value: counts.total, icon: LayoutGrid, color: "text-zinc-600" },
    { label: "Scheduled", value: counts.scheduled, icon: CalendarClock, color: "text-violet-600" },
    { label: "Published", value: counts.published, icon: CheckCircle2, color: "text-emerald-600" },
    { label: "Drafts", value: counts.drafts, icon: FileText, color: "text-zinc-500" },
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-purple-300">
            Dashboard
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1 text-sm">
            Manage and track all your posts across platforms.
          </p>
        </div>
        <Button
          onClick={() => router.push("/compose")}
          className="font-semibold text-sm gap-2 bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-indigo-500/20"
        >
          <PenSquare className="h-4 w-4" />
          New Post
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white dark:bg-zinc-900 p-5 rounded-xl shadow-xs border border-zinc-200 dark:border-zinc-800"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
              <Icon className={cn("h-4 w-4", color)} />
            </div>
            <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">{value}</p>
          </div>
        ))}
      </div>

      {/* Posts list with tabs */}
      <Tabs defaultValue="all">
        <TabsList className="mb-4 flex-wrap h-auto gap-1">
          <TabsTrigger value="all" className="text-xs gap-1.5">
            <LayoutGrid className="h-3 w-3" />
            All
            <span className="ml-0.5 text-[10px] font-bold opacity-60">({counts.total})</span>
          </TabsTrigger>
          <TabsTrigger value="drafts" className="text-xs gap-1.5">
            <FileText className="h-3 w-3" />
            Drafts
            <span className="ml-0.5 text-[10px] font-bold opacity-60">({counts.drafts})</span>
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="text-xs gap-1.5">
            <CalendarClock className="h-3 w-3" />
            Scheduled
            <span className="ml-0.5 text-[10px] font-bold opacity-60">({counts.scheduled})</span>
          </TabsTrigger>
          <TabsTrigger value="published" className="text-xs gap-1.5">
            <Send className="h-3 w-3" />
            Published
            <span className="ml-0.5 text-[10px] font-bold opacity-60">({counts.published})</span>
          </TabsTrigger>
          <TabsTrigger value="failed" className="text-xs gap-1.5">
            <XCircle className="h-3 w-3" />
            Failed
            <span className="ml-0.5 text-[10px] font-bold opacity-60">({counts.failed})</span>
          </TabsTrigger>
        </TabsList>

        {["all", "drafts", "scheduled", "published", "failed"].map((tab) => {
          const tabPosts = filterPosts(tab);
          const tabLabel = tab === "all" ? "" : tab;
          return (
            <TabsContent key={tab} value={tab} className="space-y-3 mt-0">
              {tabPosts.length === 0 ? (
                <EmptyState label={tabLabel} />
              ) : (
                tabPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
