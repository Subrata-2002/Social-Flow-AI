import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { geminiModel } from "@/lib/gemini/gemini";
import { z } from "zod";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  prompt: z.string().min(1).max(1000),
  platforms: z.array(z.string()).min(1),
  type: z.enum(["caption", "hashtags", "repurpose"]).default("caption"),
  existingContent: z.string().optional(),
});

const PLATFORM_CONTEXT: Record<string, string> = {
  twitter: "Twitter/X (max 280 chars, casual tone, trending hashtags)",
  instagram: "Instagram (visual storytelling, 2200 chars max, lifestyle tone, 5-10 hashtags)",
  linkedin: "LinkedIn (professional tone, thought leadership, 3000 chars max, 3-5 hashtags)",
  facebook: "Facebook (conversational, community-focused, can be longer)",
  youtube: "YouTube (video description, SEO-friendly, include timestamps if relevant)",
  tiktok: "TikTok (trendy, Gen-Z tone, short punchy captions, viral hashtags)",
  pinterest: "Pinterest (inspirational, keyword-rich, 500 chars max)",
  discord: "Discord (community-focused, casual, emoji-friendly)",
  slack: "Slack (professional team communication, concise)",
};

export async function POST(req: NextRequest) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { prompt, platforms, type, existingContent } = parsed.data;

    const platformContext = platforms
      .map((p) => PLATFORM_CONTEXT[p] ?? p)
      .join(", ");

    let systemPrompt = "";

    if (type === "caption") {
      systemPrompt = `You are a social media expert. Generate an engaging post caption for the following platforms: ${platformContext}.

Topic/Keywords: ${prompt}

Requirements:
- Write a compelling, platform-appropriate caption
- Include relevant emojis where appropriate
- Add 3-7 relevant hashtags at the end
- Keep within the shortest platform's character limit if multiple platforms selected
- Make it authentic and engaging, not overly promotional
- Return ONLY the caption text with hashtags, no extra commentary`;
    } else if (type === "hashtags") {
      systemPrompt = `You are a social media hashtag expert. Suggest the best hashtags for the following content on: ${platformContext}.

Content: ${existingContent || prompt}

Requirements:
- Suggest 10-15 relevant hashtags
- Mix popular and niche hashtags
- Format as a space-separated list starting with #
- Return ONLY the hashtags, no extra commentary`;
    } else if (type === "repurpose") {
      systemPrompt = `You are a social media content strategist. Adapt the following content specifically for: ${platformContext}.

Original content: ${existingContent || prompt}

Requirements:
- Rewrite to match the platform's tone, style, and character limits
- Keep the core message but adapt the format
- Add platform-appropriate hashtags
- Return ONLY the adapted content, no extra commentary`;
    }

    const result = await geminiModel.generateContent(systemPrompt);
    const text = result.response.text();

    return NextResponse.json({ content: text.trim() });
  } catch (error: unknown) {
    console.error("AI generation error:", error);
    const message = error instanceof Error ? error.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
