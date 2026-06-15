"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameDay, isSameMonth, isToday,
  addMonths, subMonths, addWeeks, subWeeks, addDays, subDays,
  startOfDay, endOfDay, eachHourOfInterval, getHours,
} from "date-fns";
import { toast } from "sonner";
import {
  ChevronLeft, ChevronRight, Calendar, CalendarDays, Clock,
  PenSquare, Trash2, CheckCircle2, XCircle, FileText,
  CalendarClock, Send, Filter, X, Copy, LayoutGrid,
  Image as ImageIcon, AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { PLATFORMS } from "@/lib/social/platforms";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PostTarget {
  id: string;
  platform: string;
  status: string;
  externalPostId: string | null;
  error: string | null;
  publishedAt: Date | null;
}

interface CalendarPost {
  id: string;
  content: string;
  mediaUrls: unknown;
  status: string;
  scheduledFor: Date | null;
  createdAt: Date;
  updatedAt: Date;
  postTargets: PostTarget[];
}

interface ConnectedAccount {
  id: string;
  platform: string;
  profileName: string;
  profileImageUrl: string | null;
}

interface CalendarClientProps {
  initialPosts: CalendarPost[];
  connectedAccounts: ConnectedAccount[];
}

type ViewMode = "month" | "week" | "day";
type PageView = "calendar" | "posts";
type PostFilter = "ALL" | "SCHEDULED" | "DRAFT" | "PUBLISHED" | "FAILED";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getEffectiveStatus(post: CalendarPost): string {
  if (post.postTargets.some((t) => t.status === "FAILED")) return "FAILED";
  return post.status;
}

function getPostDate(post: CalendarPost): Date | null {
  if (post.scheduledFor) return new Date(post.scheduledFor);
  if (post.status === "PUBLISHED" && post.updatedAt) return new Date(post.updatedAt);
  if (post.status === "DRAFT") return new Date(post.createdAt);
  return null;
}

function isDraggable(post: CalendarPost): boolean {
  const s = post.status;
  return s === "DRAFT" || s === "SCHEDULED";
}

function platformAbbr(platform: string): string {
  const map: Record<string, string> = {
    twitter: "TW", instagram: "IG", linkedin: "LI", facebook: "FB",
    youtube: "YT", tiktok: "TK", pinterest: "PT", discord: "DC", slack: "SL",
  };
  return map[platform] ?? platform.slice(0, 2).toUpperCase();
}

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, {
  pill: string; text: string; dot: string; badge: string; label: string; icon: React.ElementType;
}> = {
  SCHEDULED: {
    pill: "bg-blue-50 border border-blue-200 text-blue-700",
    text: "text-blue-700",
    dot: "bg-blue-500",
    badge: "bg-blue-100 text-blue-700 border-blue-200",
    label: "Scheduled",
    icon: CalendarClock,
  },
  PUBLISHED: {
    pill: "bg-emerald-50 border border-emerald-200 text-emerald-700",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
    badge: "bg-emerald-100 text-emerald-700 border-emerald-200",
    label: "Published",
    icon: CheckCircle2,
  },
  DRAFT: {
    pill: "bg-amber-50 border border-amber-200 text-amber-700",
    text: "text-amber-700",
    dot: "bg-amber-500",
    badge: "bg-amber-100 text-amber-700 border-amber-200",
    label: "Draft",
    icon: FileText,
  },
  FAILED: {
    pill: "bg-red-50 border border-red-200 text-red-700",
    text: "text-red-700",
    dot: "bg-red-500",
    badge: "bg-red-100 text-red-700 border-red-200",
    label: "Failed",
    icon: XCircle,
  },
};

// ─── Platform mini-icon (SVG inline) ─────────────────────────────────────────

function PlatformDot({ platform, size = 14 }: { platform: string; size?: number }) {
  const cfg = PLATFORMS[platform];
  const color = cfg?.color ?? "#888";
  return (
    <span
      className="inline-flex items-center justify-center rounded-full border border-white shadow-xs shrink-0"
      style={{ width: size, height: size, background: color + "22", borderColor: color + "44" }}
      title={cfg?.name ?? platform}
    >
      <span className="text-[7px] font-black" style={{ color }}>
        {platformAbbr(platform)}
      </span>
    </span>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.DRAFT;
  const Icon = cfg.icon;
  return (
    <span className={cn(
      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold",
      cfg.badge
    )}>
      <Icon className="h-2.5 w-2.5" />
      {cfg.label}
    </span>
  );
}

// ─── Delete Confirm Dialog ────────────────────────────────────────────────────

function DeleteConfirm({
  post,
  onDelete,
  trigger,
}: {
  post: CalendarPost;
  onDelete: (id: string) => void;
  trigger: React.ReactElement;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete post?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the post
            {post.status === "SCHEDULED" ? " and cancel the scheduled publish" : ""}.
            This cannot be undone.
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
  );
}

// ─── Post Detail Popover ──────────────────────────────────────────────────────

function PostDetailPopover({
  post,
  onDelete,
  onDuplicate,
  onPublishNow,
  onPostUpdated,
}: {
  post: CalendarPost;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void;
  onPostUpdated: (post: CalendarPost) => void;
}) {
  const router = useRouter();
  const status = getEffectiveStatus(post);
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.DRAFT;
  const platforms = [...new Set(post.postTargets.map((t) => t.platform))];
  const postDate = getPostDate(post);
  const StatusIcon = cfg.icon;
  const isPublished = status === "PUBLISHED";
  const isFailed = status === "FAILED";
  const isEditable = status === "DRAFT" || status === "SCHEDULED";

  return (
    <div className="flex flex-col text-sm">
      {/* Coloured header strip */}
      <div className={cn("px-4 py-2.5 flex items-center justify-between gap-2", cfg.badge, "rounded-t-lg")}>
        <span className={cn("inline-flex items-center gap-1.5 text-xs font-bold", cfg.text)}>
          <StatusIcon className="h-3.5 w-3.5" />
          {cfg.label}
        </span>
        {postDate && (
          <span className={cn("text-[10px] font-semibold opacity-80", cfg.text)}>
            {status === "SCHEDULED"
              ? format(postDate, "MMM d 'at' h:mm a")
              : format(postDate, "MMM d, yyyy")}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="px-4 py-3 space-y-2.5 bg-white">
        <p className="text-xs text-zinc-700 leading-relaxed line-clamp-5 whitespace-pre-wrap">
          {post.content}
        </p>

        {/* Platform badges */}
        {platforms.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {platforms.map((p) => {
              const pcfg = PLATFORMS[p];
              const target = post.postTargets.find((t) => t.platform === p);
              const tPublished = target?.status === "PUBLISHED";
              const tFailed = target?.status === "FAILED";
              return (
                <span
                  key={p}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                    tPublished ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : tFailed ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-zinc-50 text-zinc-600 border-zinc-200"
                  )}
                >
                  {tPublished ? <CheckCircle2 className="h-2.5 w-2.5" />
                    : tFailed ? <XCircle className="h-2.5 w-2.5" />
                    : <Clock className="h-2.5 w-2.5" />}
                  {pcfg?.name ?? p}
                </span>
              );
            })}
          </div>
        )}

        {/* Failed error */}
        {isFailed && (
          <div className="flex items-start gap-1.5 text-[10px] text-red-600 bg-red-50 border border-red-100 rounded-lg px-2.5 py-2">
            <AlertCircle className="h-3 w-3 mt-0.5 shrink-0" />
            <span>
              {post.postTargets.filter((t) => t.status === "FAILED" && t.error)
                .map((t) => `${t.platform}: ${t.error}`).join(" · ") || "Publish failed on one or more platforms."}
            </span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-3 pb-3 pt-2 bg-zinc-50 border-t border-zinc-100 rounded-b-lg flex flex-wrap gap-1.5">
        {isEditable && (
          <Button size="sm" variant="outline"
            className="flex-1 text-[11px] font-semibold gap-1 h-7 border-zinc-200 hover:border-violet-300 hover:text-violet-700"
            onClick={() => router.push(`/compose?edit=${post.id}`)}>
            <PenSquare className="h-3 w-3" /> Edit
          </Button>
        )}
        <Button size="sm" variant="outline"
          className="flex-1 text-[11px] font-semibold gap-1 h-7 border-zinc-200 hover:border-violet-300 hover:text-violet-700"
          onClick={() => onDuplicate(post.id)}>
          <Copy className="h-3 w-3" /> Duplicate
        </Button>
        {isEditable && (
          <Button size="sm" variant="outline"
            className="flex-1 text-[11px] font-semibold gap-1 h-7 border-zinc-200 hover:border-emerald-300 hover:text-emerald-700"
            onClick={() => onPublishNow(post.id)}>
            <Send className="h-3 w-3" /> Publish Now
          </Button>
        )}
        <DeleteConfirm
          post={post}
          onDelete={onDelete}
          trigger={
            <Button size="sm" variant="outline"
              className="flex-1 text-[11px] font-semibold gap-1 h-7 border-red-100 text-red-600 hover:bg-red-50 hover:border-red-300">
              <Trash2 className="h-3 w-3" /> Delete
            </Button>
          }
        />
      </div>
    </div>
  );
}

// ─── Post Pill (calendar cell) ────────────────────────────────────────────────

function PostPill({
  post,
  onDelete,
  onDuplicate,
  onPublishNow,
  onPostUpdated,
  onDragStart,
  isDragging,
}: {
  post: CalendarPost;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void;
  onPostUpdated: (post: CalendarPost) => void;
  onDragStart: (e: React.DragEvent, postId: string) => void;
  isDragging: boolean;
}) {
  const status = getEffectiveStatus(post);
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.DRAFT;
  const platforms = [...new Set(post.postTargets.map((t) => t.platform))];
  const canDrag = isDraggable(post);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <div
            draggable={canDrag}
            onDragStart={canDrag ? (e) => onDragStart(e, post.id) : undefined}
            className={cn(
              "w-full text-left rounded-md px-1.5 py-1 text-[10px] font-semibold flex items-center gap-1 transition-all select-none",
              cfg.pill,
              canDrag ? "cursor-grab active:cursor-grabbing hover:shadow-sm" : "cursor-pointer",
              isDragging && "opacity-40 scale-95",
            )}
            role="button"
            aria-label={`Post: ${post.content.slice(0, 40)}`}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", cfg.dot)} />
            {platforms.slice(0, 2).map((p) => (
              <PlatformDot key={p} platform={p} size={12} />
            ))}
            <span className="truncate flex-1">{post.content}</span>
          </div>
        }
      />
      <PopoverContent side="right" align="start" sideOffset={6} className="w-76 p-0 overflow-hidden rounded-lg shadow-lg border-zinc-200">
        <PostDetailPopover
          post={post}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onPublishNow={onPublishNow}
          onPostUpdated={onPostUpdated}
        />
      </PopoverContent>
    </Popover>
  );
}

// ─── Month View ───────────────────────────────────────────────────────────────

function MonthView({
  currentDate, posts, onDelete, onDuplicate, onPublishNow, onPostUpdated, onDrop,
}: {
  currentDate: Date; posts: CalendarPost[];
  onDelete: (id: string) => void; onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void; onPostUpdated: (p: CalendarPost) => void;
  onDrop: (postId: string, newDate: Date) => void;
}) {
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentDate), { weekStartsOn: 0 }),
    end: endOfWeek(endOfMonth(currentDate), { weekStartsOn: 0 }),
  });

  const getPostsForDay = (day: Date) =>
    posts.filter((p) => { const d = getPostDate(p); return d && isSameDay(d, day); });

  const handleDragStart = (e: React.DragEvent, postId: string) => {
    e.dataTransfer.setData("postId", postId);
    e.dataTransfer.effectAllowed = "move";
    setDraggingId(postId);
  };
  const handleDrop = (e: React.DragEvent, day: Date) => {
    e.preventDefault();
    const postId = e.dataTransfer.getData("postId");
    if (postId) onDrop(postId, day);
    setDragOverDay(null); setDraggingId(null);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="grid grid-cols-7 border-b border-zinc-100">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => (
          <div key={d} className="py-2 text-center text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 flex-1 auto-rows-fr">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const dayPosts = getPostsForDay(day);
          const inMonth = isSameMonth(day, currentDate);
          const isPast = startOfDay(day) < startOfDay(new Date());
          const over = dragOverDay === key;
          return (
            <div
              key={key}
              className={cn(
                "border-b border-r border-zinc-100 p-1.5 min-h-[90px] flex flex-col gap-0.5 transition-colors",
                !inMonth && "bg-zinc-50/60",
                isPast && "bg-zinc-50/80",
                over && !isPast && "bg-violet-50 ring-1 ring-inset ring-violet-200",
                over && isPast && "bg-red-50/60 ring-1 ring-inset ring-red-200 cursor-no-drop",
              )}
              onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = isPast ? "none" : "move"; setDragOverDay(key); }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => { if (!isPast) handleDrop(e, day); else { e.preventDefault(); setDragOverDay(null); setDraggingId(null); } }}
            >
              <div className="flex justify-end mb-0.5">
                <span className={cn(
                  "text-[11px] font-semibold h-5 w-5 flex items-center justify-center rounded-full",
                  isToday(day) ? "bg-violet-600 text-white" : inMonth ? "text-zinc-600" : "text-zinc-300"
                )}>
                  {format(day, "d")}
                </span>
              </div>
              {dayPosts.slice(0, 3).map((post) => (
                <PostPill key={post.id} post={post}
                  onDelete={onDelete} onDuplicate={onDuplicate}
                  onPublishNow={onPublishNow} onPostUpdated={onPostUpdated}
                  onDragStart={handleDragStart} isDragging={draggingId === post.id}
                />
              ))}
              {dayPosts.length > 3 && (
                <span className="text-[9px] text-zinc-400 font-semibold pl-1">+{dayPosts.length - 3} more</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Week View ────────────────────────────────────────────────────────────────

function WeekView({
  currentDate, posts, onDelete, onDuplicate, onPublishNow, onPostUpdated, onDrop,
}: {
  currentDate: Date; posts: CalendarPost[];
  onDelete: (id: string) => void; onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void; onPostUpdated: (p: CalendarPost) => void;
  onDrop: (postId: string, newDate: Date) => void;
}) {
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const days = eachDayOfInterval({
    start: startOfWeek(currentDate, { weekStartsOn: 0 }),
    end: endOfWeek(currentDate, { weekStartsOn: 0 }),
  });

  const getPostsForDay = (day: Date) =>
    posts.filter((p) => { const d = getPostDate(p); return d && isSameDay(d, day); });

  const handleDragStart = (e: React.DragEvent, postId: string) => {
    e.dataTransfer.setData("postId", postId);
    e.dataTransfer.effectAllowed = "move";
    setDraggingId(postId);
  };
  const handleDrop = (e: React.DragEvent, day: Date) => {
    e.preventDefault();
    const postId = e.dataTransfer.getData("postId");
    if (postId) onDrop(postId, day);
    setDragOverDay(null); setDraggingId(null);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="grid grid-cols-7 border-b border-zinc-100">
        {days.map((day) => (
          <div key={day.toISOString()} className="py-3 text-center border-r border-zinc-100 last:border-r-0">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{format(day, "EEE")}</p>
            <span className={cn(
              "mt-1 text-sm font-bold h-8 w-8 mx-auto flex items-center justify-center rounded-full",
              isToday(day) ? "bg-violet-600 text-white" : "text-zinc-700"
            )}>
              {format(day, "d")}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 flex-1">
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const dayPosts = getPostsForDay(day);
          const isPast = startOfDay(day) < startOfDay(new Date());
          const over = dragOverDay === key;
          return (
            <div key={key}
              className={cn(
                "border-r border-zinc-100 last:border-r-0 p-2 flex flex-col gap-1.5 min-h-[180px] transition-colors",
                isPast && "bg-zinc-50/80",
                over && !isPast && "bg-violet-50 ring-1 ring-inset ring-violet-200",
                over && isPast && "bg-red-50/60 ring-1 ring-inset ring-red-200 cursor-no-drop",
              )}
              onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = isPast ? "none" : "move"; setDragOverDay(key); }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => { if (!isPast) handleDrop(e, day); else { e.preventDefault(); setDragOverDay(null); setDraggingId(null); } }}
            >
              {dayPosts.length === 0
                ? <div className="flex-1 flex items-center justify-center"><span className="text-[10px] text-zinc-300">—</span></div>
                : dayPosts.map((post) => (
                  <PostPill key={post.id} post={post}
                    onDelete={onDelete} onDuplicate={onDuplicate}
                    onPublishNow={onPublishNow} onPostUpdated={onPostUpdated}
                    onDragStart={handleDragStart} isDragging={draggingId === post.id}
                  />
                ))
              }
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Day View ─────────────────────────────────────────────────────────────────

function DayView({
  currentDate, posts, onDelete, onDuplicate, onPublishNow, onPostUpdated,
}: {
  currentDate: Date; posts: CalendarPost[];
  onDelete: (id: string) => void; onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void; onPostUpdated: (p: CalendarPost) => void;
}) {
  const hours = eachHourOfInterval({ start: startOfDay(currentDate), end: endOfDay(currentDate) });
  const dayPosts = posts.filter((p) => { const d = getPostDate(p); return d && isSameDay(d, currentDate); });
  const untimedPosts = dayPosts.filter((p) => !p.scheduledFor);
  const getPostsForHour = (hour: Date) =>
    dayPosts.filter((p) => p.scheduledFor && getHours(new Date(p.scheduledFor)) === getHours(hour));

  const noop = (_e: React.DragEvent, _id: string) => {};

  return (
    <div className="flex flex-col flex-1 overflow-y-auto">
      {untimedPosts.length > 0 && (
        <div className="px-4 py-3 border-b border-zinc-100 bg-zinc-50/60">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">All Day</p>
          <div className="flex flex-col gap-1.5">
            {untimedPosts.map((post) => (
              <PostPill key={post.id} post={post}
                onDelete={onDelete} onDuplicate={onDuplicate}
                onPublishNow={onPublishNow} onPostUpdated={onPostUpdated}
                onDragStart={noop} isDragging={false}
              />
            ))}
          </div>
        </div>
      )}
      {hours.map((hour) => {
        const hourPosts = getPostsForHour(hour);
        const isCurrent = isToday(currentDate) && getHours(new Date()) === getHours(hour);
        return (
          <div key={hour.toISOString()}
            className={cn(
              "flex gap-3 px-4 py-2 border-b border-zinc-100 min-h-[52px]",
              isCurrent && "bg-violet-50/40"
            )}
          >
            <div className="w-12 shrink-0 text-right pt-0.5">
              <span className={cn("text-[11px] font-semibold", isCurrent ? "text-violet-600" : "text-zinc-400")}>
                {format(hour, "h a")}
              </span>
            </div>
            <div className="flex-1 flex flex-col gap-1">
              {hourPosts.map((post) => (
                <PostPill key={post.id} post={post}
                  onDelete={onDelete} onDuplicate={onDuplicate}
                  onPublishNow={onPublishNow} onPostUpdated={onPostUpdated}
                  onDragStart={noop} isDragging={false}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Post Card (Post View) ────────────────────────────────────────────────────

function PostCard({
  post, onDelete, onDuplicate, onPublishNow, onPostUpdated,
}: {
  post: CalendarPost;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void;
  onPostUpdated: (p: CalendarPost) => void;
}) {
  const router = useRouter();
  const status = getEffectiveStatus(post);
  const platforms = [...new Set(post.postTargets.map((t) => t.platform))];
  const postDate = getPostDate(post);
  const mediaUrls = (post.mediaUrls as string[]) ?? [];
  const isEditable = status === "DRAFT" || status === "SCHEDULED";

  return (
    <div className="bg-white rounded-xl border border-zinc-200 shadow-xs hover:shadow-sm transition-shadow flex flex-col overflow-hidden">
      {/* Top: platforms + status */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
        <div className="flex items-center gap-1.5">
          {platforms.map((p) => {
            const pcfg = PLATFORMS[p];
            return (
              <span
                key={p}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                style={{
                  background: (pcfg?.color ?? "#888") + "15",
                  borderColor: (pcfg?.color ?? "#888") + "40",
                  color: pcfg?.color ?? "#888",
                }}
              >
                {platformAbbr(p)}
              </span>
            );
          })}
          {platforms.length === 0 && (
            <span className="text-[10px] text-zinc-400">No platforms</span>
          )}
        </div>
        <StatusBadge status={status} />
      </div>

      {/* Middle: content + media */}
      <div className="px-4 pb-3 flex gap-3 flex-1">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-zinc-700 leading-relaxed line-clamp-3 whitespace-pre-wrap">
            {post.content}
          </p>
        </div>
        {mediaUrls.length > 0 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrls[0]}
            alt=""
            className="h-16 w-16 rounded-lg object-cover shrink-0 border border-zinc-100"
          />
        )}
        {mediaUrls.length === 0 && (
          <div className="h-16 w-16 rounded-lg bg-zinc-50 border border-zinc-100 flex items-center justify-center shrink-0">
            <ImageIcon className="h-5 w-5 text-zinc-300" />
          </div>
        )}
      </div>

      {/* Bottom: date/time + actions */}
      <div className="px-4 py-2.5 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between gap-2">
        <div className="flex flex-col">
          {postDate ? (
            <>
              <span className="text-[10px] font-semibold text-zinc-500">
                {status === "SCHEDULED" ? "Scheduled" : status === "PUBLISHED" ? "Published" : "Saved"}
              </span>
              <span className="text-[11px] font-bold text-zinc-700">
                {format(postDate, "MMM d, yyyy")}
                {post.scheduledFor && (
                  <span className="text-zinc-500 font-medium"> · {format(postDate, "h:mm a")}</span>
                )}
              </span>
            </>
          ) : (
            <span className="text-[10px] text-zinc-400">No date</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {isEditable && (
            <Button size="sm" variant="ghost"
              className="h-7 px-2 text-[11px] font-semibold text-zinc-500 hover:text-violet-700 hover:bg-violet-50"
              onClick={() => router.push(`/compose?edit=${post.id}`)}>
              <PenSquare className="h-3 w-3 mr-1" /> Edit
            </Button>
          )}
          <Button size="sm" variant="ghost"
            className="h-7 px-2 text-[11px] font-semibold text-zinc-500 hover:text-violet-700 hover:bg-violet-50"
            onClick={() => onDuplicate(post.id)}>
            <Copy className="h-3 w-3 mr-1" /> Duplicate
          </Button>
          {isEditable && (
            <Button size="sm" variant="ghost"
              className="h-7 px-2 text-[11px] font-semibold text-zinc-500 hover:text-emerald-700 hover:bg-emerald-50"
              onClick={() => onPublishNow(post.id)}>
              <Send className="h-3 w-3 mr-1" /> Publish
            </Button>
          )}
          <DeleteConfirm
            post={post}
            onDelete={onDelete}
            trigger={
              <Button size="sm" variant="ghost"
                className="h-7 w-7 p-0 text-zinc-400 hover:text-red-600 hover:bg-red-50">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
          />
        </div>
      </div>
    </div>
  );
}

// ─── Post View (feed/grid) ────────────────────────────────────────────────────

function PostView({
  posts, onDelete, onDuplicate, onPublishNow, onPostUpdated,
}: {
  posts: CalendarPost[];
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPublishNow: (id: string) => void;
  onPostUpdated: (p: CalendarPost) => void;
}) {
  const [filter, setFilter] = useState<PostFilter>("ALL");

  const filtered = posts.filter((p) => {
    if (filter === "ALL") return true;
    if (filter === "FAILED") return p.postTargets.some((t) => t.status === "FAILED");
    return getEffectiveStatus(p) === filter;
  });

  const counts: Record<PostFilter, number> = {
    ALL: posts.length,
    SCHEDULED: posts.filter((p) => getEffectiveStatus(p) === "SCHEDULED").length,
    DRAFT: posts.filter((p) => getEffectiveStatus(p) === "DRAFT").length,
    PUBLISHED: posts.filter((p) => getEffectiveStatus(p) === "PUBLISHED").length,
    FAILED: posts.filter((p) => p.postTargets.some((t) => t.status === "FAILED")).length,
  };

  const tabs: { key: PostFilter; label: string; icon: React.ElementType }[] = [
    { key: "ALL", label: "All", icon: LayoutGrid },
    { key: "SCHEDULED", label: "Scheduled", icon: CalendarClock },
    { key: "DRAFT", label: "Drafts", icon: FileText },
    { key: "PUBLISHED", label: "Published", icon: CheckCircle2 },
    { key: "FAILED", label: "Failed", icon: XCircle },
  ];

  return (
    <div className="space-y-4">
      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white border border-zinc-200 rounded-xl px-3 py-2.5 shadow-xs">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              filter === key
                ? "bg-violet-600 text-white shadow-sm"
                : "text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100"
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
            <span className={cn(
              "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
              filter === key ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-500"
            )}>
              {counts[key]}
            </span>
          </button>
        ))}
      </div>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-14 w-14 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
            <FileText className="h-7 w-7 text-zinc-300" />
          </div>
          <p className="text-sm font-semibold text-zinc-500">No posts found</p>
          <p className="text-xs text-zinc-400 mt-1">Posts you create will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onPublishNow={onPublishNow}
              onPostUpdated={onPostUpdated}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Calendar Filter Bar ──────────────────────────────────────────────────────

function CalendarFilterBar({
  connectedAccounts, platformFilter, statusFilter,
  onPlatformChange, onStatusChange,
}: {
  connectedAccounts: ConnectedAccount[];
  platformFilter: string | null;
  statusFilter: string | null;
  onPlatformChange: (p: string | null) => void;
  onStatusChange: (s: string | null) => void;
}) {
  const uniquePlatforms = [...new Set(connectedAccounts.map((a) => a.platform))];
  const hasFilters = platformFilter || statusFilter;

  return (
    <div className="flex flex-wrap items-center gap-2 bg-white border border-zinc-200 rounded-xl px-3 py-2 shadow-xs">
      <span className="text-[11px] font-bold text-zinc-400 flex items-center gap-1 mr-1">
        <Filter className="h-3 w-3" /> Filter
      </span>

      {uniquePlatforms.map((p) => {
        const cfg = PLATFORMS[p];
        const active = platformFilter === p;
        return (
          <button key={p} type="button"
            onClick={() => onPlatformChange(active ? null : p)}
            className={cn(
              "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all",
              active ? "text-white border-transparent shadow-sm" : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300"
            )}
            style={active && cfg ? { background: cfg.color, borderColor: cfg.color } : {}}
          >
            {cfg?.name ?? p}
          </button>
        );
      })}

      {uniquePlatforms.length > 0 && (
        <span className="h-4 w-px bg-zinc-200" />
      )}

      {(["SCHEDULED", "PUBLISHED", "DRAFT", "FAILED"] as const).map((s) => {
        const cfg = STATUS_CFG[s];
        const active = statusFilter === s;
        return (
          <button key={s} type="button"
            onClick={() => onStatusChange(active ? null : s)}
            className={cn(
              "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all",
              active ? cn(cfg.badge) : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300"
            )}
          >
            {cfg.label}
          </button>
        );
      })}

      {hasFilters && (
        <button type="button"
          onClick={() => { onPlatformChange(null); onStatusChange(null); }}
          className="ml-1 px-2 py-1 rounded-full text-[11px] font-semibold text-zinc-400 hover:text-zinc-600 flex items-center gap-1"
        >
          <X className="h-3 w-3" /> Clear
        </button>
      )}
    </div>
  );
}

// ─── Main CalendarClient ──────────────────────────────────────────────────────

export function CalendarClient({ initialPosts, connectedAccounts }: CalendarClientProps) {
  const router = useRouter();
  const [posts, setPosts] = useState<CalendarPost[]>(initialPosts);
  const [pageView, setPageView] = useState<PageView>("calendar");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [platformFilter, setPlatformFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  // ── Navigation ──────────────────────────────────────────────────────────────

  const navigate = (dir: "prev" | "next" | "today") => {
    if (dir === "today") { setCurrentDate(new Date()); return; }
    const fwd = dir === "next";
    if (viewMode === "month") setCurrentDate(fwd ? addMonths(currentDate, 1) : subMonths(currentDate, 1));
    else if (viewMode === "week") setCurrentDate(fwd ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1));
    else setCurrentDate(fwd ? addDays(currentDate, 1) : subDays(currentDate, 1));
  };

  const periodLabel = () => {
    if (viewMode === "month") return format(currentDate, "MMMM yyyy");
    if (viewMode === "week") {
      const ws = startOfWeek(currentDate, { weekStartsOn: 0 });
      const we = endOfWeek(currentDate, { weekStartsOn: 0 });
      return isSameMonth(ws, we)
        ? `${format(ws, "MMM d")} – ${format(we, "d, yyyy")}`
        : `${format(ws, "MMM d")} – ${format(we, "MMM d, yyyy")}`;
    }
    return format(currentDate, "EEEE, MMMM d, yyyy");
  };

  // ── Filtered posts for calendar ─────────────────────────────────────────────

  const calendarPosts = posts.filter((p) => {
    if (statusFilter && getEffectiveStatus(p) !== statusFilter) return false;
    if (platformFilter && !p.postTargets.some((t) => t.platform === platformFilter)) return false;
    return true;
  });

  // ── Delete ──────────────────────────────────────────────────────────────────

  const handleDelete = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to delete");
      setPosts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Post deleted");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  }, []);

  // ── Duplicate ───────────────────────────────────────────────────────────────

  const handleDuplicate = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/posts/${id}/duplicate`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to duplicate");
      const { post } = await res.json();
      setPosts((prev) => [post, ...prev]);
      toast.success("Post duplicated as draft");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  }, []);

  // ── Publish Now ─────────────────────────────────────────────────────────────

  const handlePublishNow = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PUBLISHED", scheduledFor: null }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to publish");
      const { post: updated } = await res.json();
      setPosts((prev) => prev.map((p) => p.id === id ? { ...p, ...updated } : p));
      toast.success("Post published");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    }
  }, []);

  // ── Post updated (from edit) ─────────────────────────────────────────────────

  const handlePostUpdated = useCallback((updated: CalendarPost) => {
    setPosts((prev) => prev.map((p) => p.id === updated.id ? updated : p));
  }, []);

  // ── Drag-and-drop reschedule (only DRAFT/SCHEDULED, preserve status) ─────────

  const handleDrop = useCallback(async (postId: string, newDate: Date) => {
    const post = posts.find((p) => p.id === postId);
    if (!post || !isDraggable(post)) return;

    // Block drops onto any date before today (start of today)
    if (newDate < startOfDay(new Date())) {
      toast.error("Cannot reschedule to a past date");
      return;
    }

    // Preserve original time; fall back to noon for drafts with no time
    const newScheduledFor = new Date(newDate);
    if (post.scheduledFor) {
      const orig = new Date(post.scheduledFor);
      newScheduledFor.setHours(orig.getHours(), orig.getMinutes(), 0, 0);
    } else {
      newScheduledFor.setHours(12, 0, 0, 0);
    }

    // Optimistic update — status stays unchanged
    setPosts((prev) =>
      prev.map((p) => p.id === postId ? { ...p, scheduledFor: newScheduledFor } : p)
    );

    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledFor: newScheduledFor.toISOString(),
          // Do NOT send status — preserve whatever it was
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to reschedule");
      toast.success(`Rescheduled to ${format(newScheduledFor, "MMM d 'at' h:mm a")}`);
    } catch (err: unknown) {
      // Revert
      setPosts((prev) =>
        prev.map((p) => p.id === postId ? { ...p, scheduledFor: post.scheduledFor } : p)
      );
      toast.error(err instanceof Error ? err.message : "Failed to reschedule");
    }
  }, [posts]);

  // ── Render ───────────────────────────────────────────────────────────────────

  const sharedProps = {
    onDelete: handleDelete,
    onDuplicate: handleDuplicate,
    onPublishNow: handlePublishNow,
    onPostUpdated: handlePostUpdated,
  };

  return (
    <div className="flex flex-col min-h-full animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4 pb-8">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 flex items-center gap-2">
            <Calendar className="h-8 w-8 text-violet-500" />
            Content Calendar
          </h2>
          <p className="text-zinc-500 mt-1 text-sm">
            Visualize, manage, and schedule your posts across all platforms.
          </p>
        </div>
        <Button
          onClick={() => router.push("/compose")}
          className="font-semibold text-sm gap-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-indigo-500/20 self-start sm:self-auto"
        >
          <PenSquare className="h-4 w-4" />
          New Post
        </Button>
      </div>

      {/* ── View toggle: Calendar / Posts ── */}
      <div className="flex items-center gap-1 bg-zinc-100 rounded-xl p-1 self-start">
        <button
          type="button"
          onClick={() => setPageView("calendar")}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm cursor-pointer font-semibold transition-all",
            pageView === "calendar"
              ? "bg-white text-violet-700 shadow-sm border border-zinc-200"
              : "text-zinc-500 hover:text-zinc-700"
          )}
        >
          <Calendar className="h-4 w-4" />
          Calendar View
        </button>
        <button
          type="button"
          onClick={() => setPageView("posts")}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm cursor-pointer font-semibold transition-all",
            pageView === "posts"
              ? "bg-white text-violet-700 shadow-sm border border-zinc-200"
              : "text-zinc-500 hover:text-zinc-700"
          )}
        >
          <LayoutGrid className="h-4 w-4" />
          Post View
        </button>
      </div>

      {/* ── Calendar View ── */}
      {pageView === "calendar" && (
        <>
          {/* Nav toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-zinc-200 rounded-xl px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="h-8 w-8 border-zinc-200" onClick={() => navigate("prev")} aria-label="Previous">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="text-xs font-semibold h-8 px-3 border-zinc-200" onClick={() => navigate("today")}>
                Today
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8 border-zinc-200" onClick={() => navigate("next")} aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </Button>
              <h3 className="text-sm font-bold text-zinc-800 ml-1 min-w-[160px]">
                {periodLabel()}
              </h3>
            </div>

            {/* View mode switcher */}
            <div className="flex items-center gap-1 bg-zinc-100 rounded-lg p-1">
              {(["month", "week", "day"] as ViewMode[]).map((mode) => {
                const Icon = mode === "month" ? Calendar : mode === "week" ? CalendarDays : Clock;
                return (
                  <button key={mode} type="button" onClick={() => setViewMode(mode)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all",
                      viewMode === mode
                        ? "bg-white text-violet-700 shadow-xs border border-zinc-200"
                        : "text-zinc-500 hover:text-zinc-700"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter bar */}
          <CalendarFilterBar
            connectedAccounts={connectedAccounts}
            platformFilter={platformFilter}
            statusFilter={statusFilter}
            onPlatformChange={setPlatformFilter}
            onStatusChange={setStatusFilter}
          />

          {/* Calendar grid */}
          <div className="bg-white border border-zinc-200 rounded-xl shadow-xs overflow-hidden flex flex-col min-h-[520px]">
            {viewMode === "month" && (
              <MonthView currentDate={currentDate} posts={calendarPosts} onDrop={handleDrop} {...sharedProps} />
            )}
            {viewMode === "week" && (
              <WeekView currentDate={currentDate} posts={calendarPosts} onDrop={handleDrop} {...sharedProps} />
            )}
            {viewMode === "day" && (
              <DayView currentDate={currentDate} posts={calendarPosts} {...sharedProps} />
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4">
            {Object.entries(STATUS_CFG).map(([key, cfg]) => (
              <span key={key} className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                <span className={cn("h-2 w-2 rounded-full", cfg.dot)} />
                {cfg.label}
              </span>
            ))}
            <span className="text-[11px] text-zinc-400 ml-1">
              · Drag draft/scheduled posts to reschedule
            </span>
          </div>
        </>
      )}

      {/* ── Post View ── */}
      {pageView === "posts" && (
        <PostView posts={posts} {...sharedProps} />
      )}
    </div>
  );
}
