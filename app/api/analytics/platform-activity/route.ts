import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, posts, postTargets } from "@/lib/db/schema";
import { eq, and, gte } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select().from(users).where(eq(users.clerkId, clerkId)).limit(1).then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Last 30 days
    const since = new Date();
    since.setDate(since.getDate() - 30);

    const userPosts = await db.query.posts.findMany({
      where: and(eq(posts.userId, dbUser.id), gte(posts.createdAt, since)),
      with: { postTargets: true },
    });

    // Aggregate per-platform counts
    const platformCounts: Record<string, { total: number; published: number; failed: number }> = {};

    for (const post of userPosts) {
      for (const target of post.postTargets) {
        if (!platformCounts[target.platform]) {
          platformCounts[target.platform] = { total: 0, published: 0, failed: 0 };
        }
        platformCounts[target.platform].total++;
        if (target.status === "PUBLISHED") platformCounts[target.platform].published++;
        if (target.status === "FAILED") platformCounts[target.platform].failed++;
      }
    }

    const chartData = Object.entries(platformCounts).map(([platform, counts]) => ({
      platform,
      ...counts,
    }));

    return NextResponse.json({ chartData, since: since.toISOString() });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch platform activity";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
