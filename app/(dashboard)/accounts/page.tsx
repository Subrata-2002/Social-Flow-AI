import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { users, socialAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { PLATFORMS } from "@/lib/social/platforms";
import { AccountsToastHandler } from "./toast-handler";
import { ConnectButton } from "./connect-button";
import { Users, Link2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";

// Pixel-perfect, brand-accurate SVG Social Icons
function PlatformIcon({ platformId, className = "h-5 w-5" }: { platformId: string; className?: string }) {
  const id = platformId.toLowerCase();
  switch (id) {
    case "instagram":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
        </svg>
      );
    case "youtube":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.519 0-9.388.508a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11c1.87.507 9.388.507 9.388.507s7.519 0 9.388-.507a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.58 4.23.95 1.2 2.27 2.04 3.75 2.4v3.92c-1.36-.02-2.71-.33-3.95-1-.95-.51-1.79-1.2-2.48-2.04v7.5c0 1.2-.23 2.39-.69 3.5-.46 1.12-1.12 2.12-1.95 2.95-.83.83-1.83 1.49-2.95 1.95-1.12.46-2.3.69-3.5.69-1.2 0-2.39-.23-3.5-.69-1.12-.46-2.12-1.12-2.95-1.95-.83-.83-1.49-1.83-1.95-2.95C.23 16.39 0 15.2 0 14c0-1.2.23-2.39.69-3.5.46-1.12 1.12-2.12 1.95-2.95.83-.83 1.83-1.49 2.95-1.95 1.12-.46 2.3-.69 3.5-.69.4 0 .8.03 1.2.08v3.9c-.4-.06-.8-.08-1.2-.08-.6 0-1.19.12-1.75.34-.56.23-1.06.56-1.48.98-.42.42-.75.92-.98 1.48C4.12 12.81 4 13.4 4 14c0 .6.12 1.19.34 1.75.23.56.56 1.06.98 1.48.42.42.92.75 1.48.98.56.22 1.15.34 1.75.34.6 0 1.19-.12 1.75-.34.56-.23 1.06-.56 1.48-.98.42-.42.75-.92.98-1.48.22-.56.34-1.15.34-1.75V0h.4z" />
        </svg>
      );
    case "facebook":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z" />
        </svg>
      );
    case "pinterest":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.204 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z" />
        </svg>
      );
    case "discord":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 002.32 4.37a.07.07 0 00-.032.027C-.56 8.605-.9 12.72.761 16.748a.078.078 0 00.033.056c2.443 1.8 4.88 2.903 7.263 3.65a.077.077 0 00.084-.027c.561-.766 1.074-1.588 1.518-2.46a.076.076 0 00-.041-.107c-.773-.294-1.51-.654-2.208-1.074a.077.077 0 01-.008-.128c.148-.112.297-.227.441-.346a.077.077 0 01.081-.011c4.82 2.21 9.66 2.21 14.422 0a.077.077 0 01.081.014c.143.117.293.233.44.346a.077.077 0 01-.006.127c-.696.422-1.433.78-2.209 1.073a.077.077 0 00-.04.109c.448.87 1.02 1.69 1.517 2.45a.077.077 0 00.084.028c2.4-.746 4.837-1.85 7.28-3.65a.078.078 0 00.033-.056c1.92-4.733 1.4-8.823-1.077-12.35a.07.07 0 00-.032-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.156 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.156 2.418z" />
        </svg>
      );
    case "twitter":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "slack":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
          <path d="M5.042 15.165a2.528 2.528 0 01-2.52 2.523 2.528 2.528 0 01-2.522-2.523 2.528 2.528 0 012.522-2.52h2.52v2.52zm1.261 0a2.528 2.528 0 012.52-2.52h5.043a2.528 2.528 0 012.522 2.52v5.042a2.528 2.528 0 01-2.522 2.52H8.823a2.528 2.528 0 01-2.52-2.52v-5.042zM8.823 5.043a2.528 2.528 0 012.52-2.522 2.528 2.528 0 012.522 2.522v2.52h-2.522a2.528 2.528 0 01-2.52-2.52zm0 1.261a2.528 2.528 0 012.52 2.52v5.043a2.528 2.528 0 01-2.522 2.522H3.781a2.528 2.528 0 01-2.52-2.522V8.824a2.528 2.528 0 012.52-2.52h5.042zm10.135 3.78a2.528 2.528 0 012.522-2.52 2.528 2.528 0 012.52 2.52 2.528 2.528 0 01-2.52 2.52h-2.522v-2.52zm-1.262 0a2.528 2.528 0 01-2.52 2.52h-5.043a2.528 2.528 0 01-2.522-2.52V3.781a2.528 2.528 0 012.522-2.52h5.043a2.528 2.528 0 012.52 2.52v5.042zm-3.78 10.136a2.528 2.528 0 01-2.522 2.522 2.528 2.528 0 01-2.52-2.522v-2.52h2.52a2.528 2.528 0 012.522 2.52zm0-1.262a2.528 2.528 0 01-2.52-2.52v-5.043a2.528 2.528 0 012.522-2.522h5.043a2.528 2.528 0 012.52 2.522v5.043a2.528 2.528 0 01-2.52 2.52h-5.043z" />
        </svg>
      );
    default:
      return <Users className={className} />;
  }
}

export default async function AccountsPage() {
  // 1. Authenticate user
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    redirect("/sign-in");
  }

  // 2. Fetch user and connected accounts from DB
  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)
    .then((res) => res[0]);

  if (!dbUser) {
    redirect("/dashboard");
  }

  const accounts = await db
    .select()
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, dbUser.id));



  // 4. Server Action for disconnecting
  async function disconnectAccount(accountId: string) {
    "use server";
    const { userId: clerkId } = await auth();
    if (!clerkId) throw new Error("Unauthorized");

    const userRecord = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((res) => res[0]);

    if (!userRecord) throw new Error("User not found");

    // Perform deletion
    await db
      .delete(socialAccounts)
      .where(
        and(
          eq(socialAccounts.id, accountId),
          eq(socialAccounts.userId, userRecord.id)
        )
      );

    revalidatePath("/accounts");
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-6xl mx-auto pb-12">
      {/* Toast Handler Client Component */}
      <AccountsToastHandler />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-purple-300 flex items-center gap-2">
            <Link2 className="h-8 w-8 text-violet-500" />
            Connected Accounts
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1.5 text-sm">
            Link and manage your brand's social media platforms to schedule and automate posts.
          </p>
        </div>
      </div>



      {/* Platforms Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Object.values(PLATFORMS).map((platform) => {
          const connectedProfiles = accounts.filter(
            (acc) => acc.platform === platform.id
          );
          const isConnected = connectedProfiles.length > 0;

          return (
            <Card key={platform.id} className="border border-zinc-200 bg-white flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-sm transition-all duration-200">
              <div className="bg-white">
                {/* Minimalist Pure White Header */}
                <div className="p-4 flex items-start justify-between border-b border-zinc-150 bg-white">
                  <div className="flex items-center gap-3 bg-white">
                    {/* Brand Colored Icon on pure white container */}
                    <div
                      className="h-10 w-10 rounded-lg bg-white border border-zinc-250 flex items-center justify-center shadow-2xs"
                      style={{ color: platform.color }}
                    >
                      <PlatformIcon platformId={platform.id} className="w-6.5 h-6.5" />
                    </div>
                    <div className="bg-white">
                      <h3 className="font-extrabold text-sm text-black">
                        {platform.name}
                      </h3>
                      <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
                        {platform.id === "twitter" ? "microblog" : platform.id === "slack" || platform.id === "discord" ? "messaging" : "social sync"}
                      </p>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={`font-bold px-2 py-0.5 text-[10px] border
                      ${isConnected
                        ? "bg-green-100 text-green-700 border-green-300"
                        : "bg-white text-black border-zinc-300"
                      }`}
                  >
                    {isConnected ? "Connected" : "Inactive"}
                  </Badge>
                </div>

                {/* Profiles Display list inside Content */}
                <CardContent className="p-4 space-y-3 min-h-[100px] flex flex-col justify-center bg-white">
                  {isConnected ? (
                    <div className="space-y-2 w-full bg-white">
                      {connectedProfiles.map((profile) => (
                        <div
                          key={profile.id}
                          className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-zinc-200"
                        >
                          <Avatar className="h-10 w-10 border border-zinc-200 shrink-0">
                            <AvatarImage src={profile.profileImageUrl || undefined} alt={profile.profileName} />
                            <AvatarFallback className="text-[10px] font-bold bg-zinc-100 text-black border border-zinc-200">
                              {profile.profileName.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-1xl font-bold text-black truncate max-w-[160px]">
                              {profile.profileName}
                            </p>
                            <p className="text-[9px] text-zinc-500 font-semibold mt-0.5">
                               {profile.platform} Account
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-2 flex flex-col items-center justify-center text-center space-y-1.5 w-full bg-white">
                      <p className="text-xs text-zinc-500 font-medium">
                        No connected profiles.
                      </p>
                    </div>
                  )}
                </CardContent>
              </div>

              {/* Card Footer Actions */}
              <CardFooter className="p-4 pt-0 bg-white">
                {isConnected ? (
                  // Show Disconnect button — one account per platform, no "Link Another"
                  <form
                    action={disconnectAccount.bind(null, connectedProfiles[0].id)}
                    className="w-full"
                  >
                    <Button
                      variant="outline"
                      type="submit"
                      className="w-full font-extrabold text-xs h-9 border border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 bg-white transition-all cursor-pointer duration-200"
                    >
                      <Unlink className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                      Disconnect
                    </Button>
                  </form>
                ) : (
                  <ConnectButton
                    platformId={platform.id}
                    platformName={platform.name}
                  />
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
