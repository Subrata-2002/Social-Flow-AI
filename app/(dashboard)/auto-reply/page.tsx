import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, autoReplyRules, socialAccounts, subscriptions } from "@/lib/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { AutoReplyClient } from "./auto-reply-client";
import { getPlanFromRow, PLAN_LIMITS } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function AutoReplyPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)
    .then((r) => r[0]);

  if (!dbUser) redirect("/sign-in");

  // Fetch rules
  const rawRules = await db
    .select()
    .from(autoReplyRules)
    .where(eq(autoReplyRules.userId, dbUser.id))
    .orderBy(desc(autoReplyRules.createdAt));

  // Fetch social accounts referenced by rules
  const accountIds = rawRules
    .map((r) => r.socialAccountId)
    .filter((id): id is string => !!id);

  const accountMap = new Map<string, { platform: string; profileName: string; profileImageUrl: string | null }>();
  if (accountIds.length > 0) {
    const accs = await db
      .select({
        id: socialAccounts.id,
        platform: socialAccounts.platform,
        profileName: socialAccounts.profileName,
        profileImageUrl: socialAccounts.profileImageUrl,
      })
      .from(socialAccounts)
      .where(inArray(socialAccounts.id, accountIds));
    for (const a of accs) accountMap.set(a.id, a);
  }

  // All connected accounts for the rule form
  const accounts = await db
    .select({
      id: socialAccounts.id,
      platform: socialAccounts.platform,
      profileName: socialAccounts.profileName,
      profileImageUrl: socialAccounts.profileImageUrl,
    })
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, dbUser.id));

  // Plan info — read from subscriptions.plan column directly
  const sub = await db
    .select({ plan: subscriptions.plan, status: subscriptions.status })
    .from(subscriptions)
    .where(eq(subscriptions.userId, dbUser.id))
    .limit(1)
    .then((r) => r[0] ?? null);

  const plan = getPlanFromRow(sub);
  const ruleLimit = PLAN_LIMITS[plan].autoReplyRules;

  return (
    <AutoReplyClient
      rules={rawRules.map((r) => ({
        ...r,
        triggerKeywords: (r.triggerKeywords as string[]) ?? [],
        socialAccount: r.socialAccountId ? (accountMap.get(r.socialAccountId) ?? null) : null,
      }))}
      accounts={accounts}
      plan={plan}
      ruleLimit={ruleLimit}
    />
  );
}
