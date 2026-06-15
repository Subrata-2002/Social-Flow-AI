import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, posts, socialAccounts } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { CalendarClient } from "./calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)
    .then((res) => res[0]);

  if (!dbUser) redirect("/sign-in");

  // Fetch all posts with targets for the calendar
  const allPosts = await db.query.posts.findMany({
    where: eq(posts.userId, dbUser.id),
    with: { postTargets: true },
    orderBy: [desc(posts.createdAt)],
  });

  // Fetch connected accounts for platform filter
  const connectedAccounts = await db
    .select({
      id: socialAccounts.id,
      platform: socialAccounts.platform,
      profileName: socialAccounts.profileName,
      profileImageUrl: socialAccounts.profileImageUrl,
    })
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, dbUser.id));

  return (
    <CalendarClient
      initialPosts={allPosts}
      connectedAccounts={connectedAccounts}
    />
  );
}
