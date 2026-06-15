import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, autoReplyRules, subscriptions } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { canCreateAutoReplyRule, getPlanFromRow } from "@/lib/plans";

export const dynamic = "force-dynamic";

const ruleSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  socialAccountId: z.string().uuid().optional().nullable(),
  platform: z.string().min(1, "Platform is required"),
  triggerType: z.enum(["keyword", "any"]),
  triggerKeywords: z.array(z.string()).default([]),
  replyTemplate: z.string().default(""),
  useAI: z.boolean().default(false),
  aiPrompt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

// GET /api/auto-reply/rules
export async function GET() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const rules = await db
      .select()
      .from(autoReplyRules)
      .where(eq(autoReplyRules.userId, dbUser.id))
      .orderBy(desc(autoReplyRules.createdAt));

    return NextResponse.json({ rules });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch rules";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST /api/auto-reply/rules
export async function POST(req: NextRequest) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Read plan directly from subscriptions.plan
    const sub = await db
      .select({ plan: subscriptions.plan, status: subscriptions.status })
      .from(subscriptions)
      .where(eq(subscriptions.userId, dbUser.id))
      .limit(1)
      .then((r) => r[0] ?? null);

    const plan = getPlanFromRow(sub);

    const existingCount = await db
      .select({ id: autoReplyRules.id })
      .from(autoReplyRules)
      .where(eq(autoReplyRules.userId, dbUser.id))
      .then((r) => r.length);

    if (!canCreateAutoReplyRule(plan, existingCount)) {
      return NextResponse.json(
        {
          error:
            plan === "free"
              ? "Auto-reply rules require a Pro or Business plan. Please upgrade."
              : `Your ${plan} plan allows 5 auto-reply rules. Upgrade to Business for unlimited.`,
          code: "PLAN_LIMIT",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = ruleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { useAI, aiPrompt, ...rest } = parsed.data;

    const [rule] = await db
      .insert(autoReplyRules)
      .values({
        userId: dbUser.id,
        useAI,
        aiPrompt: useAI ? (aiPrompt ?? null) : null,
        ...rest,
      })
      .returning();

    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create rule";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
