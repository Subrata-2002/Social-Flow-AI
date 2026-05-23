"use client";

import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { PLATFORM_CHAR_LIMITS, PLATFORM_WARNINGS } from "./platform-selector";
import { AlertTriangle } from "lucide-react";

interface CaptionEditorProps {
  content: string;
  onChange: (value: string) => void;
  selectedPlatforms: string[];
}

export function CaptionEditor({ content, onChange, selectedPlatforms }: CaptionEditorProps) {
  // Find the most restrictive character limit among selected platforms
  const limits = selectedPlatforms
    .map((p) => ({ platform: p, limit: PLATFORM_CHAR_LIMITS[p] ?? Infinity }))
    .sort((a, b) => a.limit - b.limit);

  const mostRestrictive = limits[0];
  const charCount = content.length;
  const isOverLimit = mostRestrictive && charCount > mostRestrictive.limit;
  const isNearLimit = mostRestrictive && charCount > mostRestrictive.limit * 0.9;

  // Collect platform warnings for selected platforms
  const warnings = selectedPlatforms
    .filter((p) => PLATFORM_WARNINGS[p])
    .map((p) => ({ platform: p, message: PLATFORM_WARNINGS[p] }));

  return (
    <div className="space-y-2">
      <div className="relative">
        <Textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          placeholder="What's on your mind? Write your post here..."
          className={cn(
            "min-h-[160px] resize-none text-sm leading-relaxed pr-16",
            isOverLimit && "border-red-400 focus-visible:border-red-400 focus-visible:ring-red-400/30"
          )}
          aria-label="Post content"
          aria-describedby="char-counter"
        />

        {/* Character counter */}
        {mostRestrictive && mostRestrictive.limit !== Infinity && (
          <div
            id="char-counter"
            className={cn(
              "absolute bottom-2.5 right-3 text-xs font-mono font-semibold tabular-nums",
              isOverLimit
                ? "text-red-500"
                : isNearLimit
                ? "text-amber-500"
                : "text-zinc-400"
            )}
            aria-live="polite"
            aria-label={`${charCount} of ${mostRestrictive.limit} characters used`}
          >
            {mostRestrictive.limit - charCount}
          </div>
        )}
      </div>

      {/* Per-platform character counts */}
      {selectedPlatforms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {limits.map(({ platform, limit }) => {
            const remaining = limit - charCount;
            const over = remaining < 0;
            return (
              <span
                key={platform}
                className={cn(
                  "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                  over
                    ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800"
                    : "bg-zinc-50 text-zinc-500 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-700"
                )}
              >
                {platform}: {over ? `${Math.abs(remaining)} over` : `${remaining} left`}
              </span>
            );
          })}
        </div>
      )}

      {/* Platform-specific warnings */}
      {warnings.length > 0 && (
        <div className="space-y-1.5">
          {warnings.map(({ platform, message }) => (
            <div
              key={platform}
              className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2"
              role="alert"
            >
              <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span>
                <span className="font-semibold capitalize">{platform}:</span> {message}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
