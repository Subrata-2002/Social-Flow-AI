import { inngest } from "./client";
import { db } from "@/lib/db";
import { posts, postTargets, scheduledJobs, autoReplyRules, socialAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { geminiModel } from "@/lib/gemini/gemini";

// ─── Platform character limits ────────────────────────────────────────────────

export const PLATFORM_CHAR_LIMITS: Record<string, number> = {
  twitter: 280,
  instagram: 2200,
  linkedin: 3000,
  facebook: 63206,
  youtube: 5000,
  tiktok: 2200,
  pinterest: 500,
  discord: 2000,
  slack: 40000,
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface IncomingComment {
  commentId: string;       // tweet ID or LinkedIn comment URN
  commenterName: string;
  commentText: string;
  postId: string;          // the original post/tweet ID this comment is on
  postSnippet?: string;
}

// ─── Publish post to platform ─────────────────────────────────────────────────

async function publishToplatform(
  platform: string,
  content: string,
  _mediaUrls: string[],
  accessToken: string
): Promise<{ externalPostId?: string; error?: string }> {
  try {
    if (platform === "twitter") {
      const res = await fetch("https://api.x.com/2/tweets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: content }),
      });
      if (!res.ok) return { error: `Twitter: ${await res.text()}` };
      const data = await res.json();
      return { externalPostId: data.data?.id };
    }

    if (platform === "linkedin") {
      const res = await fetch("https://api.linkedin.com/v2/ugcPosts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "X-Restli-Protocol-Version": "2.0.0",
        },
        body: JSON.stringify({
          author: "urn:li:person:me",
          lifecycleState: "PUBLISHED",
          specificContent: {
            "com.linkedin.ugc.ShareContent": {
              shareCommentary: { text: content },
              shareMediaCategory: "NONE",
            },
          },
          visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
        }),
      });
      if (!res.ok) return { error: `LinkedIn: ${await res.text()}` };
      const data = await res.json();
      return { externalPostId: data.id };
    }

    // console.log(`[Inngest] Simulated publish to ${platform}: "${content.substring(0, 50)}..."`);
    return { externalPostId: `sim_${Date.now()}` };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ─── Publish Post function ────────────────────────────────────────────────────

export const publishPost = inngest.createFunction(
  { id: "publish-post", name: "Publish Post", triggers: [{ event: "post/publish" }] },
  async ({ event, step }: { event: { data: { postId: string } }; step: any }) => {
    const { postId } = event.data;

    const postRecord = await step.run("fetch-post", async () => {
      return db.query.posts.findFirst({
        where: eq(posts.id, postId),
        with: { postTargets: { with: { socialAccount: true } } },
      });
    });

    if (!postRecord) throw new Error(`Post ${postId} not found`);

    await step.run("mark-published", async () => {
      await db.update(posts).set({ status: "PUBLISHED" }).where(eq(posts.id, postId));
    });

    const results = await step.run("publish-to-platforms", async () => {
      const publishResults = [];
      for (const target of postRecord.postTargets) {
        if (!target.socialAccount) {
          await db.update(postTargets)
            .set({ status: "FAILED", error: "Social account not found" })
            .where(eq(postTargets.id, target.id));
          publishResults.push({ targetId: target.id, success: false });
          continue;
        }
        const { externalPostId, error } = await publishToplatform(
          target.platform,
          postRecord.content,
          postRecord.mediaUrls as string[],
          target.socialAccount.accessToken
        );
        if (error) {
          await db.update(postTargets).set({ status: "FAILED", error }).where(eq(postTargets.id, target.id));
          publishResults.push({ targetId: target.id, success: false, error });
        } else {
          await db.update(postTargets)
            .set({ status: "PUBLISHED", externalPostId: externalPostId ?? null, publishedAt: new Date() })
            .where(eq(postTargets.id, target.id));
          publishResults.push({ targetId: target.id, success: true, externalPostId });
        }
      }
      return publishResults;
    });

    await step.run("update-job-record", async () => {
      await db.update(scheduledJobs).set({ status: "COMPLETED" }).where(eq(scheduledJobs.jobId, postId));
    });

    return { postId, results };
  }
);

// ─── Comment Monitor function ─────────────────────────────────────────────────
//
// Triggered by sending the event:
//   inngest.send({ name: "comment-monitor/run", data: {
//     socialAccountId: "uuid",   // our DB id for the social account
//     platform: "twitter" | "linkedin",
//     accessToken: "...",
//     profileId: "...",           // twitter user id or linkedin person URN
//     userId: "uuid",             // our DB user id
//   }})
//
// Typical usage: call this after publishing a post so replies on that post
// are checked, or run it on a schedule via Inngest's cron support.

export const commentMonitor = inngest.createFunction(
  { id: "comment-monitor", name: "Comment Monitor" , triggers: [{ event: "comment-monitor/run" }] },
  async ({ event, step }: {
    event: {
      data: {
        socialAccountId: string;
        platform: "twitter" | "linkedin";
        accessToken: string;
        profileId: string;   // twitter numeric user id OR linkedin "urn:li:person:xxx"
        userId: string;
      };
    };
    step: any;
  }) => {
    const { socialAccountId, platform, accessToken, profileId, userId } = event.data;

    // ── Step 1: Fetch active rules for this account ──────────────────────────
    const rules = await step.run("fetch-rules", async () => {
      return db
        .select()
        .from(autoReplyRules)
        .where(
          and(
            eq(autoReplyRules.userId, userId),
            eq(autoReplyRules.platform, platform),
            eq(autoReplyRules.isActive, true)
          )
        );
    });

    if (!rules || rules.length === 0) {
      return { skipped: true, reason: "No active rules for this account" };
    }

    // ── Step 2: Fetch recent comments from the platform ──────────────────────
    const comments = await step.run("fetch-comments", async (): Promise<IncomingComment[]> => {
      if (platform === "twitter") {
        return fetchTwitterMentions(accessToken, profileId);
      }
      if (platform === "linkedin") {
        return fetchLinkedInComments(accessToken, profileId);
      }
      return [];
    });

    if (comments.length === 0) {
      return { processed: 0, reason: "No new comments found" };
    }

    // ── Step 3: Match rules & send replies ───────────────────────────────────
    const results = await step.run("process-and-reply", async () => {
      const processed = [];

      for (const comment of comments) {
        // Find the first matching rule
        const matchedRule = (rules as typeof autoReplyRules.$inferSelect[]).find((rule) => {
          // Account-scoped rule: must match this specific account (or be global)
          if (rule.socialAccountId && rule.socialAccountId !== socialAccountId) return false;

          if (rule.triggerType === "any") return true;

          const keywords = (rule.triggerKeywords as string[]) ?? [];
          if (keywords.length === 0) return false;
          const lower = comment.commentText.toLowerCase();
          return keywords.some((kw: string) => lower.includes(kw.toLowerCase()));
        });

        if (!matchedRule) {
          processed.push({ commentId: comment.commentId, matched: false });
          continue;
        }

        // Build the reply text
        let replyText: string;
        try {
          if (matchedRule.useAI) {
            const prompt = [
              matchedRule.aiPrompt || "Reply professionally to this comment on behalf of our social media account.",
              "",
              `Post context: ${comment.postSnippet ?? "(no context)"}`,
              `Comment from ${comment.commenterName}: "${comment.commentText}"`,
              "",
              "Write a short, friendly reply (1-2 sentences). Return only the reply text.",
            ].join("\n");

            const result = await geminiModel.generateContent(prompt);
            replyText = result.response.text().trim();
          } else {
            replyText = (matchedRule.replyTemplate ?? "")
              .replace(/\{\{commenter_name\}\}/gi, comment.commenterName)
              .replace(/\{\{post_content\}\}/gi, comment.postSnippet ?? "");
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "AI error";
          console.error(`[CommentMonitor] Reply generation failed for comment ${comment.commentId}:`, msg);
          processed.push({ commentId: comment.commentId, matched: true, error: msg });
          continue;
        }

        // Send the reply
        let replyError: string | undefined;
        try {
          if (platform === "twitter") {
            replyError = await replyToTwitterComment(accessToken, comment.commentId, replyText);
          } else if (platform === "linkedin") {
            replyError = await replyToLinkedInComment(accessToken, comment.commentId, replyText);
          }
        } catch (err) {
          replyError = err instanceof Error ? err.message : "Unknown error";
        }

        if (replyError) {
          console.error(`[CommentMonitor] Failed to send reply: ${replyError}`);
          processed.push({ commentId: comment.commentId, matched: true, replied: false, error: replyError });
        } else {
          // console.log(`[CommentMonitor] Replied to ${platform} comment ${comment.commentId}`);
          processed.push({ commentId: comment.commentId, matched: true, replied: true, replyText });
        }
      }

      return processed;
    });

    const replied = results.filter((r: any) => r.replied).length;
    return { comments: comments.length, replied, results };
  }
);

// ─── Twitter helpers ──────────────────────────────────────────────────────────

/**
 * Fetch recent mentions of the authenticated user (last 10).
 * Uses Twitter API v2: GET /2/users/:id/mentions
 */
async function fetchTwitterMentions(
  accessToken: string,
  twitterUserId: string
): Promise<IncomingComment[]> {
  const comments: IncomingComment[] = [];
  try {
    const res = await fetch(
      `https://api.twitter.com/2/users/${twitterUserId}/mentions` +
      `?max_results=10&tweet.fields=author_id,text,in_reply_to_user_id` +
      `&expansions=author_id&user.fields=name,username`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!res.ok) {
      console.error(`[Twitter] mentions fetch failed: ${await res.text()}`);
      return comments;
    }

    const body = await res.json();
    const tweets: any[] = body.data ?? [];
    const usersMap: Record<string, string> = {};
    for (const u of body.includes?.users ?? []) {
      usersMap[u.id] = u.name ?? u.username ?? "Unknown";
    }

    for (const tweet of tweets) {
      comments.push({
        commentId: tweet.id as string,
        commenterName: usersMap[tweet.author_id] ?? "Unknown",
        commentText: tweet.text as string ?? "",
        postId: tweet.in_reply_to_user_id ?? tweet.id,
      });
    }
  } catch (err) {
    console.error("[Twitter] fetchTwitterMentions error:", err);
  }
  return comments;
}

/**
 * Reply to a tweet (post a tweet quoting the original tweet ID).
 * Returns an error string on failure, undefined on success.
 */
async function replyToTwitterComment(
  accessToken: string,
  inReplyToTweetId: string,
  text: string
): Promise<string | undefined> {
  const res = await fetch("https://api.twitter.com/2/tweets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      reply: { in_reply_to_tweet_id: inReplyToTweetId },
    }),
  });
  if (!res.ok) return `Twitter reply failed: ${await res.text()}`;
  return undefined;
}

// ─── LinkedIn helpers ─────────────────────────────────────────────────────────

/**
 * Fetch recent comments on the user's own recent posts.
 * 1. GET /v2/ugcPosts?q=authors&authors=List(urn:li:person:xxx) — last 5 posts
 * 2. For each post GET /v2/socialActions/{postUrn}/comments — last 10 comments
 */
async function fetchLinkedInComments(
  accessToken: string,
  personUrn: string          // e.g. "urn:li:person:ABC123"
): Promise<IncomingComment[]> {
  const comments: IncomingComment[] = [];
  try {
    // Step A: fetch user's recent UGC posts
    const postsRes = await fetch(
      `https://api.linkedin.com/v2/ugcPosts?q=authors&authors=List(${encodeURIComponent(personUrn)})&count=5`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "X-Restli-Protocol-Version": "2.0.0",
        },
      }
    );

    if (!postsRes.ok) {
      console.error(`[LinkedIn] posts fetch failed: ${await postsRes.text()}`);
      return comments;
    }

    const postsBody = await postsRes.json();
    const postElements: any[] = postsBody.elements ?? [];

    for (const post of postElements) {
      const postUrn: string = post.id ?? "";
      if (!postUrn) continue;

      const postSnippet: string =
        post.specificContent?.["com.linkedin.ugc.ShareContent"]
          ?.shareCommentary?.text?.substring(0, 80) ?? "";

      // Step B: fetch comments on this post
      const commentsRes = await fetch(
        `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(postUrn)}/comments?count=10`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "X-Restli-Protocol-Version": "2.0.0",
          },
        }
      );

      if (!commentsRes.ok) continue;

      const commentsBody = await commentsRes.json();
      for (const c of commentsBody.elements ?? []) {
        const actorUrn: string = c.actor ?? "";
        // Actor display name — best effort from the actor URN
        const commenterName = actorUrn.split(":").pop() ?? "LinkedIn User";
        const commentText: string = c.message?.text ?? "";
        const commentUrn: string = c.id ?? "";

        if (!commentText || !commentUrn) continue;

        comments.push({
          commentId: commentUrn,
          commenterName,
          commentText,
          postId: postUrn,
          postSnippet,
        });
      }
    }
  } catch (err) {
    console.error("[LinkedIn] fetchLinkedInComments error:", err);
  }
  return comments;
}

/**
 * Reply to a LinkedIn comment by posting a child comment under the same post.
 * LinkedIn API: POST /v2/socialActions/{postUrn}/comments
 */
async function replyToLinkedInComment(
  accessToken: string,
  commentUrn: string,   // used to derive the postUrn (urn:li:comment:(urn:li:ugcPost:xxx,yyy))
  text: string
): Promise<string | undefined> {
  // Extract the parent post URN from the comment URN
  // Format: urn:li:comment:(urn:li:ugcPost:POSTID,COMMENTID)
  const match = commentUrn.match(/urn:li:comment:\((urn:li:[^,]+),/);
  const postUrn = match?.[1];

  if (!postUrn) {
    return `Could not extract postUrn from comment URN: ${commentUrn}`;
  }

  const res = await fetch(
    `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(postUrn)}/comments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify({
        actor: "urn:li:person:me",
        message: { text },
        // parentComment links this as a reply to the specific comment
        parentComment: commentUrn,
      }),
    }
  );

  if (!res.ok) return `LinkedIn reply failed: ${await res.text()}`;
  return undefined;
}
