import { inngest } from "./client";
import { db } from "@/lib/db";
import { posts, postTargets, scheduledJobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// Platform character limits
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

// Publish a post to a specific platform
async function publishToplatform(
  platform: string,
  content: string,
  mediaUrls: string[],
  accessToken: string
): Promise<{ externalPostId?: string; error?: string }> {
  try {
    if (platform === "twitter") {
      const body: Record<string, unknown> = { text: content };
      const res = await fetch("https://api.x.com/1.1/tweets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.text();
        return { error: `Twitter: ${err}` };
      }
      const data = await res.json();
      return { externalPostId: data.data?.id };
    }

    if (platform === "linkedin") {
      // LinkedIn UGC post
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
      if (!res.ok) {
        const err = await res.text();
        return { error: `LinkedIn: ${err}` };
      }
      const data = await res.json();
      return { externalPostId: data.id };
    }

    // For other platforms, log as simulated publish
    console.log(`[Inngest] Simulated publish to ${platform}: "${content.substring(0, 50)}..."`);
    return { externalPostId: `sim_${Date.now()}` };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { error: message };
  }
}

// Inngest function: publish a post (immediate or scheduled)
export const publishPost = inngest.createFunction(
  { id: "publish-post", name: "Publish Post", triggers: [{ event: "post/publish" }] },
  async ({ event, step }) => {
    const { postId } = (event.data as { postId: string });

    // Step 1: Fetch post and targets
    const postRecord = await step.run("fetch-post", async () => {
      const result = await db.query.posts.findFirst({
        where: eq(posts.id, postId),
        with: {
          postTargets: {
            with: {
              socialAccount: true,
            },
          },
        },
      });
      return result;
    });

    if (!postRecord) {
      throw new Error(`Post ${postId} not found`);
    }

    // Step 2: Mark post as processing
    await step.run("mark-processing", async () => {
      await db.update(posts).set({ status: "PUBLISHED" }).where(eq(posts.id, postId));
    });

    // Step 3: Publish to each target platform
    const results = await step.run("publish-to-platforms", async () => {
      const publishResults = [];

      for (const target of postRecord.postTargets) {
        if (!target.socialAccount) {
          await db
            .update(postTargets)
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
          await db
            .update(postTargets)
            .set({ status: "FAILED", error })
            .where(eq(postTargets.id, target.id));
          publishResults.push({ targetId: target.id, success: false, error });
        } else {
          await db
            .update(postTargets)
            .set({
              status: "PUBLISHED",
              externalPostId: externalPostId ?? null,
              publishedAt: new Date(),
            })
            .where(eq(postTargets.id, target.id));
          publishResults.push({ targetId: target.id, success: true, externalPostId });
        }
      }

      return publishResults;
    });

    // Step 4: Update scheduled job record if exists
    await step.run("update-job-record", async () => {
      await db
        .update(scheduledJobs)
        .set({ status: "COMPLETED" })
        .where(eq(scheduledJobs.jobId, postId));
    });

    return { postId, results };
  }
);
