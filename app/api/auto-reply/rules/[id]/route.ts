import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, autoReplyRules } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  socialAccountId: z.string().uuid().optional().nullable(),
  platform: z.string().optional(),
  triggerType: z.enum(["keyword", "any"]).optional(),
  triggerKeywords: z.array(z.string()).optional(),
  replyTemplate: z.string().optional(),
  useAI: z.boolean().optional(),
  aiPrompt: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

// PATCH /api/auto-reply/rules/[id] — update a rule
export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updates: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };

    // Clear aiPrompt when AI is disabled
    if (parsed.data.useAI === false) {
      updates.aiPrompt = null;
    }

    const [updated] = await db
      .update(autoReplyRules)
      .set(updates)
      .where(
        and(eq(autoReplyRules.id, id), eq(autoReplyRules.userId, dbUser.id))
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }

    return NextResponse.json({ rule: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update rule";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE /api/auto-reply/rules/[id] — delete a rule
export async function DELETE(
  _req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const [deleted] = await db
      .delete(autoReplyRules)
      .where(
        and(eq(autoReplyRules.id, id), eq(autoReplyRules.userId, dbUser.id))
      )
      .returning({ id: autoReplyRules.id });

    if (!deleted) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete rule";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
