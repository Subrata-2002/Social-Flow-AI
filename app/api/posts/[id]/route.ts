import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, posts, postTargets, scheduledJobs } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updatePostSchema = z.object({
  content: z.string().min(1).optional(),
  mediaUrls: z.array(z.string()).optional(),
  scheduledFor: z.string().datetime().nullable().optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).optional(),
});

// GET /api/posts/[id] — fetch single post
export async function GET(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select().from(users).where(eq(users.clerkId, clerkId)).limit(1).then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, id), eq(posts.userId, dbUser.id)),
      with: { postTargets: true },
    });
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

    return NextResponse.json({ post });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch post";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/posts/[id] — update post (reschedule, edit draft)
export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((res) => res[0]);

    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Verify post belongs to user
    const existingPost = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), eq(posts.userId, dbUser.id)))
      .limit(1)
      .then((res) => res[0]);

    if (!existingPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updatePostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updates: Partial<typeof existingPost> = {};
    if (parsed.data.content !== undefined) updates.content = parsed.data.content;
    if (parsed.data.mediaUrls !== undefined) {
      (updates as Record<string, unknown>).mediaUrls = parsed.data.mediaUrls;
    }
    if (parsed.data.scheduledFor !== undefined) {
      updates.scheduledFor = parsed.data.scheduledFor ? new Date(parsed.data.scheduledFor) : null;
    }
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    (updates as Record<string, unknown>).updatedAt = new Date();

    const [updated] = await db
      .update(posts)
      .set(updates)
      .where(eq(posts.id, id))
      .returning();

    // If rescheduled, send new Inngest event
    if (parsed.data.scheduledFor && parsed.data.status === "SCHEDULED") {
      const scheduledDate = new Date(parsed.data.scheduledFor);
      await inngest.send({
        name: "post/publish",
        data: { postId: id },
        ts: scheduledDate.getTime(),
      });

      // Update scheduled job record
      await db
        .update(scheduledJobs)
        .set({ status: "PENDING", payload: { postId: id, scheduledFor: parsed.data.scheduledFor } })
        .where(eq(scheduledJobs.jobId, id));
    }

    return NextResponse.json({ post: updated });
  } catch (error: unknown) {
    console.error("Update post error:", error);
    const message = error instanceof Error ? error.message : "Failed to update post";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE /api/posts/[id] — delete post and cancel scheduled job
export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((res) => res[0]);

    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existingPost = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), eq(posts.userId, dbUser.id)))
      .limit(1)
      .then((res) => res[0]);

    if (!existingPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Cancel scheduled Inngest workflow by cancelling the event
    if (existingPost.status === "SCHEDULED") {
      try {
        await inngest.send({
          name: "post/cancel",
          data: { postId: id },
        });
      } catch {
        // Non-fatal — job may have already run
      }

      // Mark scheduled job as cancelled
      await db
        .update(scheduledJobs)
        .set({ status: "FAILED" })
        .where(eq(scheduledJobs.jobId, id));
    }

    // Delete post targets first (cascade should handle it, but explicit is safer)
    await db.delete(postTargets).where(eq(postTargets.postId, id));

    // Delete the post
    await db.delete(posts).where(eq(posts.id, id));

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete post error:", error);
    const message = error instanceof Error ? error.message : "Failed to delete post";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
