"use client";

import { PLATFORMS } from "@/lib/social/platforms";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, MessageCircle, Share2, Bookmark, ThumbsUp, Repeat2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConnectedAccount {
  id: string;
  platform: string;
  profileName: string;
  profileImageUrl: string | null;
}

interface PostPreviewProps {
  content: string;
  mediaUrls: string[];
  selectedPlatforms: string[];
  connectedAccounts: ConnectedAccount[];
}

function TwitterPreview({
  content,
  mediaUrls,
  account,
}: {
  content: string;
  mediaUrls: string[];
  account: ConnectedAccount;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 max-w-sm">
      <div className="flex gap-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={account.profileImageUrl ?? undefined} />
          <AvatarFallback className="text-xs font-bold bg-sky-100 text-sky-700">
            {account.profileName.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
              {account.profileName}
            </span>
          </div>
          <p className="text-sm text-zinc-800 dark:text-zinc-200 mt-1 whitespace-pre-wrap leading-relaxed">
            {content || <span className="text-zinc-400 italic">Your post will appear here...</span>}
          </p>
          {mediaUrls.length > 0 && (
            <div className={cn("mt-3 grid gap-1 rounded-xl overflow-hidden", mediaUrls.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
              {mediaUrls.slice(0, 4).map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={url} alt="" className="w-full aspect-video object-cover" />
              ))}
            </div>
          )}
          <div className="flex items-center gap-5 mt-3 text-zinc-400">
            <button className="flex items-center gap-1.5 hover:text-sky-500 transition-colors" aria-label="Reply">
              <MessageCircle className="h-4 w-4" />
              <span className="text-xs">0</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-green-500 transition-colors" aria-label="Retweet">
              <Repeat2 className="h-4 w-4" />
              <span className="text-xs">0</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-pink-500 transition-colors" aria-label="Like">
              <Heart className="h-4 w-4" />
              <span className="text-xs">0</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-sky-500 transition-colors" aria-label="Bookmark">
              <Bookmark className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LinkedInPreview({
  content,
  mediaUrls,
  account,
}: {
  content: string;
  mediaUrls: string[];
  account: ConnectedAccount;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 max-w-sm">
      <div className="flex gap-3 mb-3">
        <Avatar className="h-12 w-12 shrink-0">
          <AvatarImage src={account.profileImageUrl ?? undefined} />
          <AvatarFallback className="text-xs font-bold bg-blue-100 text-blue-700">
            {account.profileName.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{account.profileName}</p>
          <p className="text-xs text-zinc-500">Just now · 🌐</p>
        </div>
      </div>
      <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed line-clamp-5">
        {content || <span className="text-zinc-400 italic">Your post will appear here...</span>}
      </p>
      {mediaUrls.length > 0 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrls[0]} alt="" className="mt-3 w-full rounded-lg object-cover max-h-48" />
      )}
      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-zinc-500">
        <button className="flex items-center gap-1.5 hover:text-blue-600 transition-colors text-xs font-medium" aria-label="Like">
          <ThumbsUp className="h-4 w-4" /> Like
        </button>
        <button className="flex items-center gap-1.5 hover:text-blue-600 transition-colors text-xs font-medium" aria-label="Comment">
          <MessageCircle className="h-4 w-4" /> Comment
        </button>
        <button className="flex items-center gap-1.5 hover:text-blue-600 transition-colors text-xs font-medium" aria-label="Share">
          <Share2 className="h-4 w-4" /> Share
        </button>
      </div>
    </div>
  );
}

function GenericPreview({
  content,
  mediaUrls,
  account,
  platform,
}: {
  content: string;
  mediaUrls: string[];
  account: ConnectedAccount;
  platform: string;
}) {
  const config = PLATFORMS[platform];
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 max-w-sm">
      <div className="flex gap-3 mb-3">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={account.profileImageUrl ?? undefined} />
          <AvatarFallback className="text-xs font-bold" style={{ background: config?.color + "20", color: config?.color }}>
            {account.profileName.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{account.profileName}</p>
          <p className="text-xs text-zinc-500 capitalize">{platform}</p>
        </div>
      </div>
      {mediaUrls.length > 0 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrls[0]} alt="" className="w-full rounded-lg object-cover max-h-48 mb-3" />
      )}
      <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
        {content || <span className="text-zinc-400 italic">Your post will appear here...</span>}
      </p>
      <div className="flex items-center gap-4 mt-3 text-zinc-400">
        <button className="hover:text-red-500 transition-colors" aria-label="Like">
          <Heart className="h-4 w-4" />
        </button>
        <button className="hover:text-zinc-600 transition-colors" aria-label="Comment">
          <MessageCircle className="h-4 w-4" />
        </button>
        <button className="hover:text-zinc-600 transition-colors" aria-label="Share">
          <Share2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function PostPreview({ content, mediaUrls, selectedPlatforms, connectedAccounts }: PostPreviewProps) {
  if (selectedPlatforms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center text-zinc-400">
        <p className="text-sm">Select a platform to see a preview</p>
      </div>
    );
  }

  const getAccount = (platform: string) =>
    connectedAccounts.find((a) => a.platform === platform);

  if (selectedPlatforms.length === 1) {
    const platform = selectedPlatforms[0];
    const account = getAccount(platform);
    if (!account) return null;

    if (platform === "twitter") return <TwitterPreview content={content} mediaUrls={mediaUrls} account={account} />;
    if (platform === "linkedin") return <LinkedInPreview content={content} mediaUrls={mediaUrls} account={account} />;
    return <GenericPreview content={content} mediaUrls={mediaUrls} account={account} platform={platform} />;
  }

  return (
    <Tabs defaultValue={selectedPlatforms[0]}>
      <TabsList className="mb-4 flex-wrap h-auto gap-1">
        {selectedPlatforms.map((platform) => {
          const config = PLATFORMS[platform];
          return (
            <TabsTrigger key={platform} value={platform} className="text-xs capitalize">
              {config?.name ?? platform}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {selectedPlatforms.map((platform) => {
        const account = getAccount(platform);
        if (!account) return null;
        return (
          <TabsContent key={platform} value={platform}>
            {platform === "twitter" && <TwitterPreview content={content} mediaUrls={mediaUrls} account={account} />}
            {platform === "linkedin" && <LinkedInPreview content={content} mediaUrls={mediaUrls} account={account} />}
            {platform !== "twitter" && platform !== "linkedin" && (
              <GenericPreview content={content} mediaUrls={mediaUrls} account={account} platform={platform} />
            )}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
