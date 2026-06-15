import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, posts, socialAccounts, autoReplyRules } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { DashboardClient } from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)
    .then((res) => res[0]);

  if (!dbUser) redirect("/sign-in");

  // All posts with targets
  const allPosts = await db.query.posts.findMany({
    where: eq(posts.userId, dbUser.id),
    with: { postTargets: true },
    orderBy: [desc(posts.createdAt)],
  });

  // Connected accounts
  const accounts = await db
    .select({ id: socialAccounts.id, platform: socialAccounts.platform })
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, dbUser.id));

  // Active auto-reply rules
  const replyRules = await db
    .select({ id: autoReplyRules.id })
    .from(autoReplyRules)
    .where(and(eq(autoReplyRules.userId, dbUser.id), eq(autoReplyRules.isActive, true)));

  const now = new Date();
  const published = allPosts.filter((p) => p.status === "PUBLISHED");
  const scheduled = allPosts.filter(
    (p) => p.status === "SCHEDULED" && p.scheduledFor && new Date(p.scheduledFor) > now
  );

  // Platform activity — last 30 days
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const recentPosts = allPosts.filter((p) => new Date(p.createdAt) >= since);
  const platformCounts: Record<string, { total: number; published: number; failed: number }> = {};
  for (const post of recentPosts) {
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

  // Upcoming 5 scheduled posts
  const upcomingPosts = scheduled
    .sort((a, b) => new Date(a.scheduledFor!).getTime() - new Date(b.scheduledFor!).getTime())
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      content: p.content,
      scheduledFor: p.scheduledFor!,
      platforms: [...new Set(p.postTargets.map((t) => t.platform))],
    }));

  return (
    <DashboardClient
      user={{ firstName: dbUser.firstName, email: dbUser.email, imageUrl: dbUser.imageUrl }}
      stats={{
        totalPublished: published.length,
        scheduled: scheduled.length,
        connectedAccounts: accounts.length,
        autoRepliesActive: replyRules.length,
      }}
      recentPosts={allPosts.slice(0, 10).map((p) => ({
        id: p.id,
        content: p.content,
        mediaUrls: p.mediaUrls as string[],
        status: p.status,
        scheduledFor: p.scheduledFor,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        platforms: [...new Set(p.postTargets.map((t) => t.platform))],
        postTargets: p.postTargets,
      }))}
      upcomingPosts={upcomingPosts}
      chartData={chartData}
    />
  );
}
