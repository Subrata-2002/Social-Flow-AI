import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users, userSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const clerkUser = await currentUser();

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)
    .then((r) => r[0]);

  if (!dbUser) redirect("/sign-in");

  // Upsert settings row so it always exists
  let settings = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, dbUser.id))
    .limit(1)
    .then((r) => r[0]);

  if (!settings) {
    const [created] = await db
      .insert(userSettings)
      .values({ userId: dbUser.id })
      .returning();
    settings = created;
  }

  return (
    <SettingsClient
      profile={{
        firstName: dbUser.firstName ?? "",
        lastName: dbUser.lastName ?? "",
        email: dbUser.email,
        imageUrl: dbUser.imageUrl ?? clerkUser?.imageUrl ?? null,
      }}
      settings={{
        timezone: settings.timezone,
        language: settings.language,
        notifyOnPublish: settings.notifyOnPublish,
        notifyOnFail: settings.notifyOnFail,
        weeklyDigest: settings.weeklyDigest,
      }}
    />
  );
}
