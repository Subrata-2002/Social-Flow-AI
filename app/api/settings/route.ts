import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, userSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  timezone: z.string().optional(),
  language: z.string().optional(),
  notifyOnPublish: z.boolean().optional(),
  notifyOnFail: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
});

// GET /api/settings — fetch user settings
export async function GET() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select().from(users).where(eq(users.clerkId, clerkId)).limit(1).then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Upsert default settings if not exist
    const existing = await db
      .select().from(userSettings).where(eq(userSettings.userId, dbUser.id)).limit(1).then((r) => r[0]);

    if (!existing) {
      const [created] = await db.insert(userSettings).values({ userId: dbUser.id }).returning();
      return NextResponse.json({ settings: created });
    }

    return NextResponse.json({ settings: existing });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/settings — update user settings
export async function PATCH(req: NextRequest) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const dbUser = await db
      .select().from(users).where(eq(users.clerkId, clerkId)).limit(1).then((r) => r[0]);
    if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updates = { ...parsed.data, updatedAt: new Date() };

    const [updated] = await db
      .insert(userSettings)
      .values({ userId: dbUser.id, ...parsed.data })
      .onConflictDoUpdate({ target: userSettings.userId, set: updates })
      .returning();

    return NextResponse.json({ settings: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
