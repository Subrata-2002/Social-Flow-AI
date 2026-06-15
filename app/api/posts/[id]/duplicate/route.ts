import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, posts, postTargets, socialAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

// POST /api/posts/[id]/duplicate — clone a post as a new DRAFT
export async function POST(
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

    const original = await db.query.posts.findFirst({
      where: and(eq(posts.id, id), eq(posts.userId, dbUser.id)),
      with: { postTargets: true },
    });
    if (!original) return NextResponse.json({ error: "Post not found" }, { status: 404 });

    // Create duplicate as DRAFT, no scheduledFor
    const [newPost] = await db
      .insert(posts)
      .values({
        userId: dbUser.id,
        content: original.content,
        mediaUrls: original.mediaUrls,
        scheduledFor: null,
        status: "DRAFT",
      })
      .returning();

    // Re-create post targets for the same platforms
    const platforms = [...new Set(original.postTargets.map((t) => t.platform))];
    const accounts = await db
      .select()
      .from(socialAccounts)
      .where(eq(socialAccounts.userId, dbUser.id));

    const targetAccounts = accounts.filter((a) => platforms.includes(a.platform));
    if (targetAccounts.length > 0) {
      await db.insert(postTargets).values(
        targetAccounts.map((acc) => ({
          postId: newPost.id,
          socialAccountId: acc.id,
          platform: acc.platform,
          status: "PENDING" as const,
        }))
      );
    }

    const created = await db.query.posts.findFirst({
      where: eq(posts.id, newPost.id),
      with: { postTargets: true },
    });

    return NextResponse.json({ post: created }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to duplicate post";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
