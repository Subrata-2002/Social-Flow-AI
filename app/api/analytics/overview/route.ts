import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, posts, postTargets, socialAccounts, autoReplyRules } from "@/lib/db/schema";
import { eq, and, gte, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select().from(users).where(eq(users.clerkId, clerkId)).limit(1).then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const uid = dbUser.id;

    // All posts
    const allPosts = await db.query.posts.findMany({
      where: eq(posts.userId, uid),
      with: { postTargets: true },
      orderBy: [desc(posts.createdAt)],
    });

    // Connected accounts count
    const accounts = await db
      .select({ id: socialAccounts.id })
      .from(socialAccounts)
      .where(eq(socialAccounts.userId, uid));

    // Auto-reply rules count
    const replyRules = await db
      .select({ id: autoReplyRules.id })
      .from(autoReplyRules)
      .where(and(eq(autoReplyRules.userId, uid), eq(autoReplyRules.isActive, true)));

    const now = new Date();
    const published = allPosts.filter((p) => p.status === "PUBLISHED");
    const scheduled = allPosts.filter(
      (p) => p.status === "SCHEDULED" && p.scheduledFor && new Date(p.scheduledFor) > now
    );
    const drafts = allPosts.filter((p) => p.status === "DRAFT");
    const failed = allPosts.filter((p) => p.postTargets.some((t) => t.status === "FAILED"));

    // Recent 10 posts
    const recentPosts = allPosts.slice(0, 10).map((p) => ({
      id: p.id,
      content: p.content,
      mediaUrls: p.mediaUrls,
      status: p.status,
      scheduledFor: p.scheduledFor,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      platforms: [...new Set(p.postTargets.map((t) => t.platform))],
      postTargets: p.postTargets,
    }));

    // Next 5 scheduled posts
    const upcomingPosts = scheduled
      .sort((a, b) => new Date(a.scheduledFor!).getTime() - new Date(b.scheduledFor!).getTime())
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        content: p.content,
        scheduledFor: p.scheduledFor,
        platforms: [...new Set(p.postTargets.map((t) => t.platform))],
      }));

    return NextResponse.json({
      stats: {
        totalPublished: published.length,
        scheduled: scheduled.length,
        drafts: drafts.length,
        failed: failed.length,
        connectedAccounts: accounts.length,
        autoRepliesActive: replyRules.length,
      },
      recentPosts,
      upcomingPosts,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch analytics";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
