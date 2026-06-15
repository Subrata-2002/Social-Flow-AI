import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PLATFORMS } from "@/lib/social/platforms";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ platform?: string }> }
) {
  try {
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

    // 1. Authenticate Clerk User
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.redirect(new URL("/sign-in", req.url));
    }

    // 2. Fetch local DB user record
    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((res) => res[0]);

    if (!dbUser) {
      return NextResponse.redirect(new URL("/accounts?error=user_not_found", req.url));
    }

    // 3. Verify OAuth Credentials
    const clientId = process.env[config.clientIdEnvVar];
    const clientSecret = process.env[config.clientSecretEnvVar];

  //  console.log("client id is ",clientId?.toString());
    // console.log("client secret key is ", clientSecret);

    if (!clientId || !clientSecret) {
      return NextResponse.redirect(
        new URL(
          `/accounts?error=configuration_error&message=Platform%20credentials%20for%20${config.name}%20are%20not%20configured%20on%20the%20server.`,
          req.url
        )
      );
    }
    console.log("Working !");
    // 4. Generate CSRF state token
    const state = crypto.randomUUID();

    const cookieStore = await cookies();
    cookieStore.set("oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 300,
    });
    console.log("Working 2 !");


    // 5. Generate PKCE verifier + S256 challenge for platforms that need it (e.g. Twitter)
    let codeVerifier: string | undefined;
    let codeChallenge: string | undefined;
    if (config.usePkce) {
      codeVerifier = crypto.randomBytes(32).toString("base64url");
      codeChallenge = crypto
        .createHash("sha256")
        .update(codeVerifier)
        .digest("base64url");
      cookieStore.set("oauth_code_verifier", codeVerifier, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 300,
      });
    }
    console.log("working 3");
    // 6. Build the OAuth authorization URL
    const origin = new URL(req.url).origin;
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/social/callback/${platform}`;

    // console.log("origin and redirectUri are",origin," and ",redirectUri);

    const authUrlObj = new URL(config.authUrl);
    authUrlObj.searchParams.set("client_id", clientId);
    authUrlObj.searchParams.set("redirect_uri", redirectUri);
    authUrlObj.searchParams.set("response_type", "code");
    authUrlObj.searchParams.set("scope", config.scopes.join(" "));
    authUrlObj.searchParams.set("state", state);

    if (platform.toLowerCase() === "youtube") {
      authUrlObj.searchParams.set("access_type", "offline");
      authUrlObj.searchParams.set("prompt", "consent");
    }

    if (config.usePkce && codeChallenge) {
      authUrlObj.searchParams.set("code_challenge", codeChallenge);
      authUrlObj.searchParams.set("code_challenge_method", "S256");
    }

    return NextResponse.redirect(authUrlObj.toString());
  } catch (error: any) {
    console.error("Error in connect route:", error);
    return NextResponse.redirect(
      new URL(
        `/accounts?error=oauth_execution_failed&message=${encodeURIComponent(
          error.message || "An unexpected error occurred."
        )}`,
        req.url
      )
    );
  }
}
