import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, socialAccounts, posts, postTargets } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { ComposeClient } from "./compose-client";

export default async function ComposePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)
    .then((res) => res[0]);

  if (!dbUser) redirect("/dashboard");

  const accounts = await db
    .select({
      id: socialAccounts.id,
      platform: socialAccounts.platform,
      profileName: socialAccounts.profileName,
      profileImageUrl: socialAccounts.profileImageUrl,
    })
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, dbUser.id));

  // Pre-fill for edit mode
  const { edit: editId } = await searchParams;
  let editPost: {
    id: string;
    content: string;
    mediaUrls: string[];
    scheduledFor: Date | null;
    status: string;
    platforms: string[];
  } | null = null;

  if (editId) {
    const existing = await db.query.posts.findFirst({
      where: and(eq(posts.id, editId), eq(posts.userId, dbUser.id)),
      with: { postTargets: true },
    });
    if (existing) {
      editPost = {
        id: existing.id,
        content: existing.content,
        mediaUrls: (existing.mediaUrls as string[]) ?? [],
        scheduledFor: existing.scheduledFor,
        status: existing.status,
        platforms: existing.postTargets.map((t) => t.platform),
      };
    }
  }

  return <ComposeClient connectedAccounts={accounts} editPost={editPost} />;
}
