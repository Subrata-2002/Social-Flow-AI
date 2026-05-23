import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, posts, postTargets } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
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

  const allPosts = await db.query.posts.findMany({
    where: eq(posts.userId, dbUser.id),
    with: {
      postTargets: true,
    },
    orderBy: [desc(posts.createdAt)],
  });

  const metrics = {
    total: allPosts.length,
    drafts: allPosts.filter((p) => p.status === "DRAFT").length,
    scheduled: allPosts.filter((p) => p.status === "SCHEDULED").length,
    published: allPosts.filter((p) => p.status === "PUBLISHED").length,
    failed: allPosts.filter((p) =>
      p.postTargets.some((t) => t.status === "FAILED")
    ).length,
  };

  return <DashboardClient posts={allPosts} metrics={metrics} />;
}
