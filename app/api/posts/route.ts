import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, posts, postTargets, socialAccounts, scheduledJobs } from "@/lib/db/schema";
import { eq, and, desc, gte, lte } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createPostSchema = z.object({
  content: z.string().min(1, "Content is required"),
  mediaUrls: z.array(z.string()).default([]),
  platforms: z.array(z.string()).min(1, "Select at least one platform"),
  scheduledFor: z.string().datetime().optional().nullable(),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("DRAFT"),
});

// POST /api/posts — create a post
export async function POST(req: NextRequest) {
  try {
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

    const body = await req.json();
    const parsed = createPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { content, mediaUrls, platforms, scheduledFor, status } = parsed.data;

    // Fetch connected social accounts for the requested platforms
    const connectedAccounts = await db
      .select()
      .from(socialAccounts)
      .where(eq(socialAccounts.userId, dbUser.id));

    const targetAccounts = connectedAccounts.filter((acc) =>
      platforms.includes(acc.platform)
    );

    if (targetAccounts.length === 0) {
      return NextResponse.json(
        { error: "No connected accounts found for the selected platforms" },
        { status: 400 }
      );
    }

    // Determine final status
    let finalStatus = status;
    if (status === "PUBLISHED" && !scheduledFor) {
      finalStatus = "PUBLISHED";
    } else if (scheduledFor) {
      finalStatus = "SCHEDULED";
    }

    // Create the post record
    const [post] = await db
      .insert(posts)
      .values({
        userId: dbUser.id,
        content,
        mediaUrls: mediaUrls as unknown as typeof posts.$inferInsert["mediaUrls"],
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        status: finalStatus,
      })
      .returning();

    // Create post_targets for each connected platform account
    const targetValues = targetAccounts.map((acc) => ({
      postId: post.id,
      socialAccountId: acc.id,
      platform: acc.platform,
      status: "PENDING" as const,
    }));

    await db.insert(postTargets).values(targetValues);

    // Enqueue Inngest event
    if (finalStatus === "PUBLISHED") {
      // Immediate publish
      await inngest.send({
        name: "post/publish",
        data: { postId: post.id },
      });
    } else if (finalStatus === "SCHEDULED" && scheduledFor) {
      // Delayed publish — send with scheduledAt
      const scheduledDate = new Date(scheduledFor);
      await inngest.send({
        name: "post/publish",
        data: { postId: post.id },
        ts: scheduledDate.getTime(),
      });

      // Track in scheduledJobs table
      await db.insert(scheduledJobs).values({
        jobId: post.id,
        queueName: "post/publish",
        status: "PENDING",
        payload: { postId: post.id, scheduledFor },
      });
    }

    return NextResponse.json({ post }, { status: 201 });
  } catch (error: unknown) {
    console.error("Create post error:", error);
    const message = error instanceof Error ? error.message : "Failed to create post";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET /api/posts — list user's posts
export async function GET(req: NextRequest) {
  try {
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

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status");
    const platformFilter = searchParams.get("platform");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Build where conditions
    const conditions = [eq(posts.userId, dbUser.id)];
    if (statusFilter) conditions.push(eq(posts.status, statusFilter.toUpperCase()));
    if (startDate) conditions.push(gte(posts.scheduledFor, new Date(startDate)));
    if (endDate) conditions.push(lte(posts.scheduledFor, new Date(endDate)));

    // Build query
    const userPosts = await db.query.posts.findMany({
      where: and(...conditions),
      with: {
        postTargets: true,
      },
      orderBy: [desc(posts.createdAt)],
    });

    // Filter by platform if requested
    const filtered = platformFilter
      ? userPosts.filter((p) =>
          p.postTargets.some((t) => t.platform === platformFilter.toLowerCase())
        )
      : userPosts;

    return NextResponse.json({ posts: filtered });
  } catch (error: unknown) {
    console.error("List posts error:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch posts";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
