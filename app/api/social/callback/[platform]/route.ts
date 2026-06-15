import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { users, socialAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { PLATFORMS } from "@/lib/social/platforms";

export const dynamic = "force-dynamic";

export async function GET(
    req: NextRequest,
    props: { params: Promise<{ platform?: string }> }
) {
    const { platform } = await props.params;

    // console.log("platform is ",platform);
    if (!platform) {
        return NextResponse.redirect(new URL("/accounts?error=invalid_platform", req.url));
    }

    const config = PLATFORMS[platform.toLowerCase()];
    // console.log("config is ",config);

    if (!config) {
        return NextResponse.redirect(new URL("/accounts?error=invalid_platform", req.url));
    }

    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");

    // 1. Verify CSRF state
    const cookieStore = await cookies();
    const savedState = cookieStore.get("oauth_state")?.value;

    if (!state || !savedState || state !== savedState) {
        return NextResponse.redirect(new URL("/accounts?error=state_mismatch", req.url));
    }

    cookieStore.delete("oauth_state");

    // 2. Retrieve PKCE code verifier if applicable
    const codeVerifier = cookieStore.get("oauth_code_verifier")?.value;
    if (config.usePkce) {
        cookieStore.delete("oauth_code_verifier");
    }

    // 3. Authenticate user
    const { userId: clerkId } = await auth();
    if (!clerkId) {
        return NextResponse.redirect(new URL("/sign-in", req.url));
    }

    const dbUser = await db
        .select()
        .from(users)
        .where(eq(users.clerkId, clerkId))
        .limit(1)
        .then((res) => res[0]);

    if (!dbUser) {
        return NextResponse.redirect(new URL("/accounts?error=user_not_found", req.url));
    }

    const clientId = process.env[config.clientIdEnvVar];
    const clientSecret = process.env[config.clientSecretEnvVar];

  

    if (!clientId || !clientSecret || !code) {
        return NextResponse.redirect(
            new URL(
                "/accounts?error=configuration_error&message=Missing%20authorization%20code%20or%20platform%20credentials.",
                req.url
            )
        );
    }

    const origin = new URL(req.url).origin;
    // console.log("origin is the callback is ",origin);
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/social/callback/${platform}`;
    // console.log("origin is ", origin);
    // console.log("redirectUri is ", redirectUri);

    let accessToken = "";
    let refreshToken = "";
    let tokenExpiresAt: Date | null = null;
    let profileId = "";
    let profileName = "";
    let profileImageUrl = "";

    try {
        // 4. Exchange authorization code for tokens
        const headers: Record<string, string> = {
            "Content-Type": "application/x-www-form-urlencoded",
        };

        const bodyParams = new URLSearchParams({
            client_id: clientId,
            grant_type: "authorization_code",
            code,
            redirect_uri: redirectUri,
        });

        if (config.useBasicAuth) {
            const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
            headers["Authorization"] = `Basic ${credentials}`;
        } else {
            bodyParams.set("client_secret", clientSecret);
        }

        if (config.usePkce && codeVerifier) {
            bodyParams.set("code_verifier", codeVerifier);
        }

        const tokenRes = await fetch(config.tokenUrl, {
            method: "POST",
            headers,
            body: bodyParams,
        });

        // console.log("tokenRes is ",tokenRes);

        if (!tokenRes.ok) {
            const errorText = await tokenRes.text();
            console.error("Token exchange failed:", errorText);
            return NextResponse.redirect(new URL("/accounts?error=token_exchange_failed", req.url));
        }

        const data = await tokenRes.json();
        accessToken = data.access_token;
        refreshToken = data.refresh_token || "";
        const expiresIn = data.expires_in || 3600;
        tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

        // 5. Fetch profile info from the platform
        const p = platform.toLowerCase();

        if (p === "twitter") {
            const profileRes = await fetch(
                "https://api.twitter.com/2/users/me?user.fields=profile_image_url",
                { headers: { Authorization: `Bearer ${accessToken}` } }
            );
            if (profileRes.ok) {
                const { data: d } = await profileRes.json();
                profileId = d.id;
                profileName = `@${d.username}`;
                profileImageUrl = d.profile_image_url || "";
            }
        } else if (p === "instagram") {
            const profileRes = await fetch(
                `https://graph.instagram.com/me?fields=id,username,profile_picture_url&access_token=${accessToken}`
            );
            if (profileRes.ok) {
                const d = await profileRes.json();
                profileId = d.id;
                profileName = `@${d.username}`;
                profileImageUrl = d.profile_picture_url || "";
            }
        } else if (p === "youtube") {
            const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (profileRes.ok) {
                const d = await profileRes.json();
                profileId = d.id;
                profileName = d.name;
                profileImageUrl = d.picture || "";
            }
        } else if (p === "facebook") {
            const profileRes = await fetch(
                `https://graph.facebook.com/me?fields=id,name,picture.type(large)&access_token=${accessToken}`
            );
            if (profileRes.ok) {
                const d = await profileRes.json();
                profileId = d.id;
                profileName = d.name;
                profileImageUrl = d.picture?.data?.url || "";
            }
        } else if (p === "linkedin") {
            const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (profileRes.ok) {
                const d = await profileRes.json();
                profileId = d.sub;
                profileName = d.name || `${d.given_name} ${d.family_name}`;
                profileImageUrl = d.picture || "";
            }
        } else if (p === "discord") {
            const profileRes = await fetch("https://discord.com/api/users/@me", {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (profileRes.ok) {
                const d = await profileRes.json();
                profileId = d.id;
                profileName = d.username;
                profileImageUrl = d.avatar
                    ? `https://cdn.discordapp.com/avatars/${d.id}/${d.avatar}.png`
                    : "";
            }
        } else if (p === "pinterest") {
            const profileRes = await fetch("https://api.pinterest.com/v5/user_account", {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (profileRes.ok) {
                const d = await profileRes.json();
                profileId = d.username;
                profileName = d.username;
                profileImageUrl = d.profile_image || "";
            }
        } else if (p === "slack") {
            profileId = data.authed_user?.id || "slack_user";
            profileName = data.team?.name || "Slack Workspace";
        }

        // Fallback
        if (!profileId) {
            profileId = `id_${Math.random().toString(36).substring(7)}`;
            profileName = `${config.name} Account`;
        }
    } catch (error) {
        console.error("OAuth flow error:", error);
        return NextResponse.redirect(new URL("/accounts?error=oauth_execution_failed", req.url));
    }

    // 6. Upsert the social account record
    const existingAccount = await db
        .select()
        .from(socialAccounts)
        .where(
            and(
                eq(socialAccounts.userId, dbUser.id),
                eq(socialAccounts.platform, platform.toLowerCase()),
                eq(socialAccounts.profileId, profileId)
            )
        )
        .limit(1)
        .then((res) => res[0]);

    if (existingAccount) {
        await db
            .update(socialAccounts)
            .set({ accessToken, refreshToken, tokenExpiresAt, profileName, profileImageUrl, updatedAt: new Date() })
            .where(eq(socialAccounts.id, existingAccount.id));
    } else {
        await db.insert(socialAccounts).values({
            userId: dbUser.id,
            platform: platform.toLowerCase(),
            accessToken,
            refreshToken,
            tokenExpiresAt,
            profileId,
            profileName,
            profileImageUrl,
        });
    }

    // 7. Redirect to accounts page with success message
    const successUrl = new URL("/accounts", `${process.env.NEXT_PUBLIC_APP_URL}/accounts`);
    successUrl.searchParams.set("success", "connected");
    successUrl.searchParams.set("platform", config.name);
    return NextResponse.redirect(successUrl.toString());
}
