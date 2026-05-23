import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, socialAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ComposeClient } from "./compose-client";

export default async function ComposePage() {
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

  return <ComposeClient connectedAccounts={accounts} />;
}
