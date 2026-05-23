import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users, mediaAssets } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { imagekit } from "@/lib/imagekit/client";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1)
      .then((res) => res[0]);

    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const aiTransform = formData.get("aiTransform") === "true";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ["image/png", "image/jpeg", "image/gif", "image/webp", "video/mp4"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: PNG, JPG, GIF, WebP, MP4" },
        { status: 400 }
      );
    }

    // Max 50MB
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: "File too large. Max 50MB." }, { status: 400 });
    }

    // Convert file to base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const fileName = `${dbUser.id}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    // Upload to ImageKit
    const uploadResponse = await imagekit.upload({
      file: base64,
      fileName,
      folder: `/social-copilot/${dbUser.id}`,
      useUniqueFileName: true,
      tags: ["social-copilot", dbUser.id],
    });

    // Build URL — apply AI smart crop transformation if requested
    let url = uploadResponse.url;
    if (aiTransform && file.type.startsWith("image/")) {
      url = imagekit.url({
        src: uploadResponse.url,
        transformation: [
          { focus: "auto", crop: "at_max", width: "1200", height: "1200", format: "webp" },
        ],
      });
    }

    // Store in media_assets table
    const [asset] = await db
      .insert(mediaAssets)
      .values({
        userId: dbUser.id,
        url,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      })
      .returning();

    return NextResponse.json({
      id: asset.id,
      url,
      originalUrl: uploadResponse.url,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      fileId: uploadResponse.fileId,
    });
  } catch (error: unknown) {
    console.error("Media upload error:", error);
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
