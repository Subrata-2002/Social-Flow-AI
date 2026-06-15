"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow, format, isPast } from "date-fns";
import { toast } from "sonner";
import {
  Send, CheckCircle2, XCircle, FileText, CalendarClock,
  Users, MessageSquareReply, PenSquare, Calendar,
  ArrowRight, Clock, TrendingUp, Image as ImageIcon,
  LayoutGrid, Trash2, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
} from "@/components/ui/chart";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell,
} from "recharts";
import { cn } from "@/lib/utils";
import { PLATFORMS } from "@/lib/social/platforms";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PostTarget {
  id: string;
  platform: string;
  status: string;
  error: string | null;
  publishedAt: Date | null;
}

interface RecentPost {
  id: string;
  content: string;
  mediaUrls: string[];
  status: string;
  scheduledFor: Date | null;
  createdAt: Date;
  updatedAt: Date;
  platforms: string[];
  postTargets: PostTarget[];
}

interface UpcomingPost {
  id: string;
  content: string;
  scheduledFor: Date;
  platforms: string[];
}

interface ChartDataPoint {
  platform: string;
  total: number;
  published: number;
  failed: number;
}

interface DashboardClientProps {
  user: { firstName: string | null; email: string; imageUrl: string | null };
  stats: {
    totalPublished: number;
    scheduled: number;
    connectedAccounts: number;
    autoRepliesActive: number;
  };
  recentPosts: RecentPost[];
  upcomingPosts: UpcomingPost[];
  chartData: ChartDataPoint[];
}

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; badge: string; icon: React.ElementType }> = {
  DRAFT: { label: "Draft", badge: "bg-zinc-100 text-zinc-600 border-zinc-200", icon: FileText },
  SCHEDULED: { label: "Scheduled", badge: "bg-violet-50 text-violet-700 border-violet-200", icon: CalendarClock },
  PUBLISHED: { label: "Published", badge: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  FAILED: { label: "Failed", badge: "bg-red-50 text-red-700 border-red-200", icon: XCircle },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.DRAFT;
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold", cfg.badge)}>
      <Icon className="h-2.5 w-2.5" />
      {cfg.label}
    </span>
  );
}

function platformAbbr(platform: string) {
  const map: Record<string, string> = {
    twitter: "TW", instagram: "IG", linkedin: "LI", facebook: "FB",
    youtube: "YT", tiktok: "TK", pinterest: "PT", discord: "DC", slack: "SL",
  };
  return map[platform] ?? platform.slice(0, 2).toUpperCase();
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label, value, icon: Icon, iconColor, bgColor, trend,
}: {
  label: string; value: number; icon: React.ElementType;
  iconColor: string; bgColor: string; trend?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 shadow-xs p-5 flex flex-col gap-3 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center", bgColor)}>
          <Icon className={cn("h-4.5 w-4.5", iconColor)} />
        </div>
      </div>
      <div>
        <p className="text-3xl font-extrabold text-zinc-900 tracking-tight">{value}</p>
        {trend && <p className="text-xs text-zinc-400 mt-0.5">{trend}</p>}
      </div>
    </div>
  );
}

// ─── Countdown Timer ──────────────────────────────────────────────────────────

function Countdown({ date }: { date: Date }) {
  const [label, setLabel] = useState(() => formatDistanceToNow(new Date(date), { addSuffix: true }));

  useEffect(() => {
    const id = setInterval(() => {
      setLabel(formatDistanceToNow(new Date(date), { addSuffix: true }));
    }, 30_000);
    return () => clearInterval(id);
  }, [date]);

  return <span className="text-violet-600 font-semibold text-xs">{label}</span>;
}

// ─── Recent Posts Table ───────────────────────────────────────────────────────

function RecentPostsTable({
  posts, onDelete,
}: {
  posts: RecentPost[];
  onDelete: (id: string) => void;
}) {
  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="h-12 w-12 rounded-xl bg-zinc-100 flex items-center justify-center mb-3">
          <FileText className="h-6 w-6 text-zinc-300" />
        </div>
        <p className="text-sm font-semibold text-zinc-500">No posts yet</p>
        <p className="text-xs text-zinc-400 mt-1">Create your first post to get started.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-100">
            <th className="text-left py-2.5 px-3 text-[11px] font-bold text-zinc-400 uppercase tracking-wider w-10">Media</th>
            <th className="text-left py-2.5 px-3 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Content</th>
            <th className="text-left py-2.5 px-3 text-[11px] font-bold text-zinc-400 uppercase tracking-wider hidden sm:table-cell">Platforms</th>
            <th className="text-left py-2.5 px-3 text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Status</th>
            <th className="text-left py-2.5 px-3 text-[11px] font-bold text-zinc-400 uppercase tracking-wider hidden md:table-cell">Date</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-50">
          {posts.map((post) => {
            const hasFailed = post.postTargets.some((t) => t.status === "FAILED");
            const effectiveStatus = hasFailed && post.status === "PUBLISHED" ? "FAILED" : post.status;
            const dateToShow = post.scheduledFor
              ? new Date(post.scheduledFor)
              : post.status === "PUBLISHED"
                ? new Date(post.updatedAt)
                : new Date(post.createdAt);

            return (
              <tr key={post.id} className="hover:bg-zinc-50/60 transition-colors group">
                {/* Thumbnail */}
                <td className="py-3 px-3">
                  {post.mediaUrls?.[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.mediaUrls[0]} alt="" className="h-9 w-9 rounded-lg object-cover border border-zinc-100" />
                  ) : (
                    <div className="h-9 w-9 rounded-lg bg-zinc-100 flex items-center justify-center">
                      <ImageIcon className="h-4 w-4 text-zinc-300" />
                    </div>
                  )}
                </td>
                {/* Content */}
                <td className="py-3 px-3 max-w-[200px]">
                  <p className="text-xs text-zinc-700 line-clamp-2 leading-relaxed">{post.content}</p>
                </td>
                {/* Platforms */}
                <td className="py-3 px-3 hidden sm:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {post.platforms.slice(0, 3).map((p) => {
                      const cfg = PLATFORMS[p];
                      return (
                        <span key={p}
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded-full border"
                          style={{ background: (cfg?.color ?? "#888") + "15", borderColor: (cfg?.color ?? "#888") + "40", color: cfg?.color ?? "#888" }}
                        >
                          {platformAbbr(p)}
                        </span>
                      );
                    })}
                    {post.platforms.length > 3 && (
                      <span className="text-[9px] text-zinc-400 font-semibold">+{post.platforms.length - 3}</span>
                    )}
                  </div>
                </td>
                {/* Status */}
                <td className="py-3 px-3">
                  <StatusBadge status={effectiveStatus} />
                </td>
                {/* Date */}
                <td className="py-3 px-3 hidden md:table-cell">
                  <span className="text-[11px] text-zinc-400 font-medium whitespace-nowrap">
                    {format(dateToShow, "MMM d, yyyy")}
                  </span>
                </td>
                {/* Delete */}
                <td className="py-3 px-2">
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button variant="ghost" size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 hover:bg-red-50 transition-all">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      }
                    />
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete post?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the post{post.status === "SCHEDULED" ? " and cancel the scheduled publish" : ""}. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(post.id)} className="bg-red-600 hover:bg-red-700 text-white">
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Platform Activity Chart ──────────────────────────────────────────────────

const CHART_CONFIG = {
  published: { label: "Published", color: "#10b981" },
  total: { label: "Total", color: "#8b5cf6" },
  failed: { label: "Failed", color: "#ef4444" },
};

function PlatformChart({ data }: { data: ChartDataPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center">
        <TrendingUp className="h-8 w-8 text-zinc-200 mb-2" />
        <p className="text-sm text-zinc-400 font-medium">No activity in the last 30 days</p>
        <p className="text-xs text-zinc-300 mt-1">Start posting to see your platform stats.</p>
      </div>
    );
  }

  const displayData = data.map((d) => ({
    ...d,
    platform: PLATFORMS[d.platform]?.name ?? d.platform,
  }));

  return (
    <ChartContainer config={CHART_CONFIG} className="h-52 w-full">
      <BarChart data={displayData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
        <XAxis
          dataKey="platform"
          tick={{ fontSize: 10, fill: "#a1a1aa", fontWeight: 600 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: "#a1a1aa" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="total" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={40} name="Total" />
        <Bar dataKey="published" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} name="Published" />
        <Bar dataKey="failed" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} name="Failed" />
      </BarChart>
    </ChartContainer>
  );
}

// ─── Upcoming Schedule ────────────────────────────────────────────────────────

function UpcomingSchedule({ posts }: { posts: UpcomingPost[] }) {
  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <CalendarClock className="h-8 w-8 text-zinc-200 mb-2" />
        <p className="text-sm text-zinc-400 font-medium">No upcoming posts</p>
        <p className="text-xs text-zinc-300 mt-1">Schedule a post to see it here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {posts.map((post) => {
        const d = new Date(post.scheduledFor);
        return (
          <div key={post.id}
            className="flex items-start gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-100 hover:border-violet-200 hover:bg-violet-50/30 transition-colors group"
          >
            <div className="h-9 w-9 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
              <CalendarClock className="h-4 w-4 text-violet-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-zinc-700 font-medium line-clamp-1">{post.content}</p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <Countdown date={d} />
                <span className="text-[10px] text-zinc-400">·</span>
                <span className="text-[10px] text-zinc-400">{format(d, "MMM d 'at' h:mm a")}</span>
              </div>
              {post.platforms.length > 0 && (
                <div className="flex gap-1 mt-1.5">
                  {post.platforms.map((p) => {
                    const cfg = PLATFORMS[p];
                    return (
                      <span key={p}
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded-full border"
                        style={{ background: (cfg?.color ?? "#888") + "15", borderColor: (cfg?.color ?? "#888") + "40", color: cfg?.color ?? "#888" }}
                      >
                        {platformAbbr(p)}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main DashboardClient ─────────────────────────────────────────────────────

export function DashboardClient({
  user, stats, recentPosts, upcomingPosts, chartData,
}: DashboardClientProps) {
  const router = useRouter();
  const [posts, setPosts] = useState(recentPosts);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to delete");
      setPosts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Post deleted");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const statCards = [
    {
      label: "Total Published",
      value: stats.totalPublished,
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      bgColor: "bg-emerald-50",
      trend: "All time",
    },
    {
      label: "Posts Scheduled",
      value: stats.scheduled,
      icon: CalendarClock,
      iconColor: "text-violet-600",
      bgColor: "bg-violet-50",
      trend: "Upcoming",
    },
    {
      label: "Auto-Replies Active",
      value: stats.autoRepliesActive,
      icon: MessageSquareReply,
      iconColor: "text-sky-600",
      bgColor: "bg-sky-50",
      trend: "Active rules",
    },
    {
      label: "Connected Accounts",
      value: stats.connectedAccounts,
      icon: Users,
      iconColor: "text-pink-600",
      bgColor: "bg-pink-50",
      trend: "Platforms linked",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-8">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900">
            {user.firstName ? `Welcome back, ${user.firstName} 👋` : "Dashboard"}
          </h2>
          <p className="text-zinc-500 mt-1 text-sm">
            Here's what's happening with your content today.
          </p>
        </div>
        {/* <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm"
            className="text-xs font-semibold gap-1.5 border-zinc-200 h-9"
            onClick={() => router.push("/calendar")}>
            <Calendar className="h-3.5 w-3.5" />
            View Calendar
          </Button>
          <Button size="sm"
            className="text-xs font-semibold gap-1.5 h-9 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white border-0 shadow-md shadow-indigo-500/20"
            onClick={() => router.push("/compose")}>
            <PenSquare className="h-3.5 w-3.5" />
            New Post
          </Button>
        </div> */}
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      {/* ── Main grid: chart + upcoming ── */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">

        {/* Platform Activity Chart */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-xs p-4 sm:p-5 overflow-hidden">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">

            <div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-800">
                Platform Activity
              </h3>

              <p className="text-xs text-zinc-400 mt-0.5">
                Posts per platform — last 30 days
              </p>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] font-semibold text-zinc-500">

              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-violet-500 inline-block shrink-0" />
                Total
              </span>

              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block shrink-0" />
                Published
              </span>

              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-400 inline-block shrink-0" />
                Failed
              </span>
            </div>
          </div>

          {/* Chart */}
          <div className="w-full overflow-x-auto">
            <PlatformChart data={chartData} />
          </div>
        </div>

        {/* Upcoming Schedule */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-xs p-4 sm:p-5">

          <div className="flex items-start justify-between gap-3 mb-4">

            <div>
              <h3 className="text-sm sm:text-base font-bold text-zinc-800">
                Upcoming Schedule
              </h3>

              <p className="text-xs text-zinc-400 mt-0.5">
                Next 5 scheduled posts
              </p>
            </div>

            <Link
              href="/calendar"
              className="shrink-0 text-[11px] font-semibold text-violet-600 hover:text-violet-700 flex items-center gap-1"
            >
              View all
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="overflow-hidden">
            <UpcomingSchedule posts={upcomingPosts} />
          </div>
        </div>
      </div>

      {/* ── Recent Posts Table ── */}
      <div className="bg-white rounded-xl border border-zinc-200 shadow-xs">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <div>
            <h3 className="text-sm font-bold text-zinc-800">Recent Posts</h3>
            <p className="text-xs text-zinc-400 mt-0.5">Last 10 posts across all platforms</p>
          </div>
          <Link href="/calendar"
            className="text-[11px] font-semibold text-violet-600 hover:text-violet-700 flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="px-2 py-1">
          <RecentPostsTable posts={posts} onDelete={handleDelete} />
        </div>
      </div>

      {/* ── Quick Actions ── */}
      {/* <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => router.push("/compose")}
          className="flex items-center gap-4 p-4 bg-gradient-to-br from-violet-50 to-indigo-50 border border-violet-100 rounded-xl hover:border-violet-200 hover:shadow-sm transition-all text-left group"
        >
          <div className="h-10 w-10 rounded-xl bg-violet-600 flex items-center justify-center shadow-sm shadow-violet-500/30 group-hover:scale-105 transition-transform">
            <PenSquare className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-800">Create New Post</p>
            <p className="text-xs text-zinc-500 mt-0.5">Write, schedule, or publish instantly</p>
          </div>
          <ArrowRight className="h-4 w-4 text-zinc-400 ml-auto group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          type="button"
          onClick={() => router.push("/calendar")}
          className="flex items-center gap-4 p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl hover:border-emerald-200 hover:shadow-sm transition-all text-left group"
        >
          <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm shadow-emerald-500/30 group-hover:scale-105 transition-transform">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-800">View Calendar</p>
            <p className="text-xs text-zinc-500 mt-0.5">See your full content schedule</p>
          </div>
          <ArrowRight className="h-4 w-4 text-zinc-400 ml-auto group-hover:translate-x-1 transition-transform" />
        </button>
      </div> */}

    </div>
  );
}
