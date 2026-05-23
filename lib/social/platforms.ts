export interface PlatformConfig {
  id: string;
  name: string;
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  clientIdEnvVar: string;
  clientSecretEnvVar: string;
  color: string;
  gradient: string;
  usePkce?: boolean;
  useBasicAuth?: boolean;
}

export const PLATFORMS: Record<string, PlatformConfig> = {
  instagram: {
    id: "instagram",
    name: "Instagram",
    authUrl: "https://api.instagram.com/oauth/authorize",
    tokenUrl: "https://api.instagram.com/oauth/access_token",
    scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list"],
    clientIdEnvVar: "INSTAGRAM_CLIENT_ID",
    clientSecretEnvVar: "INSTAGRAM_CLIENT_SECRET",
    color: "#E1306C",
    gradient: "from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
  },
  youtube: {
    id: "youtube",
    name: "YouTube",
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopes: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/userinfo.profile"
    ],
    clientIdEnvVar: "YOUTUBE_CLIENT_ID",
    clientSecretEnvVar: "YOUTUBE_CLIENT_SECRET",
    color: "#FF0000",
    gradient: "from-red-600 to-rose-700",
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok",
    authUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    scopes: ["user.info.basic", "video.publish"],
    clientIdEnvVar: "TIKTOK_CLIENT_ID",
    clientSecretEnvVar: "TIKTOK_CLIENT_SECRET",
    color: "#000000",
    gradient: "from-neutral-800 to-black",
  },
  facebook: {
    id: "facebook",
    name: "Facebook",
    authUrl: "https://www.facebook.com/v19.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v19.0/oauth/access_token",
    scopes: ["public_profile", "email", "pages_show_list", "pages_read_engagement", "pages_manage_posts"],
    clientIdEnvVar: "FACEBOOK_CLIENT_ID",
    clientSecretEnvVar: "FACEBOOK_CLIENT_SECRET",
    color: "#1877F2",
    gradient: "from-blue-600 to-indigo-700",
  },
  linkedin: {
    id: "linkedin",
    name: "LinkedIn",
    authUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    scopes: ["w_member_social", "openid", "profile", "email"],
    clientIdEnvVar: "LINKEDIN_CLIENT_ID",
    clientSecretEnvVar: "LINKEDIN_CLIENT_SECRET",
    color: "#0A66C2",
    gradient: "from-blue-500 to-sky-700",
  },
  pinterest: {
    id: "pinterest",
    name: "Pinterest",
    authUrl: "https://www.pinterest.com/oauth/",
    tokenUrl: "https://api.pinterest.com/v5/oauth/token",
    scopes: ["boards:read", "pins:read", "pins:write"],
    clientIdEnvVar: "PINTEREST_CLIENT_ID",
    clientSecretEnvVar: "PINTEREST_CLIENT_SECRET",
    color: "#BD081C",
    gradient: "from-red-500 to-red-800",
  },
  discord: {
    id: "discord",
    name: "Discord",
    authUrl: "https://discord.com/api/oauth2/authorize",
    tokenUrl: "https://discord.com/api/oauth2/token",
    scopes: ["identify", "guilds"],
    clientIdEnvVar: "DISCORD_CLIENT_ID",
    clientSecretEnvVar: "DISCORD_CLIENT_SECRET",
    color: "#5865F2",
    gradient: "from-indigo-500 to-violet-700",
  },
  twitter: {
    id: "twitter",
    name: "Twitter/X",
    authUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    clientIdEnvVar: "TWITTER_CLIENT_ID",
    clientSecretEnvVar: "TWITTER_CLIENT_SECRET",
    color: "#1DA1F2",
    gradient: "from-[#15202B] to-[#1DA1F2]",
    usePkce: true,
    useBasicAuth: true,
  },
  slack: {
    id: "slack",
    name: "Slack",
    authUrl: "https://slack.com/oauth/v2/authorize",
    tokenUrl: "https://slack.com/api/oauth.v2.access",
    scopes: ["channels:read", "chat:write", "incoming-webhook"],
    clientIdEnvVar: "SLACK_CLIENT_ID",
    clientSecretEnvVar: "SLACK_CLIENT_SECRET",
    color: "#4A154B",
    gradient: "from-purple-600 to-indigo-900",
  },
};
