"use client";

import { useState } from "react";
import { Sparkles, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AIToolbarProps {
  content: string;
  selectedPlatforms: string[];
  onContentChange: (content: string) => void;
}

type AIMode = "caption" | "hashtags" | "repurpose" | "create";

export function AIToolbar({ content, selectedPlatforms, onContentChange }: AIToolbarProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AIMode>("caption");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState("");

  const openDialog = (m: AIMode) => {
    setMode(m);
    setPreview("");
    setPrompt("");
    setOpen(true);
  };

  const generate = async () => {
    if (!prompt.trim() && mode !== "hashtags" && mode !== "repurpose") {
      toast.error("Please enter a topic or keywords");
      return;
    }
    if (selectedPlatforms.length === 0) {
      toast.error("Select at least one platform first");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt || content,
          platforms: selectedPlatforms,
          type: mode === "create" ? "caption" : mode,
          existingContent: content,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Generation failed");
      }

      const data = await res.json();
      // console.log("data is ",data);
      setPreview(data.content);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Generation failed";
      toast.error("Error occured "+message);
    } finally {
      setLoading(false);
    }
  };

  const applyContent = () => {
    if (!preview) return;
    if (mode === "hashtags") {
      // Append hashtags to existing content
      onContentChange(content ? `${content}\n\n${preview}` : preview);
    } else {
      onContentChange(preview);
    }
    setOpen(false);
    toast.success("AI content applied");
  };

  const dialogTitles: Record<AIMode, string> = {
    caption: "✦ Generate Caption",
    hashtags: "✦ Suggest Hashtags",
    repurpose: "✦ Repurpose for Platform",
    create: "✦ Write Post with AI",
  };

  const dialogDescriptions: Record<AIMode, string> = {
    caption: "Enter a topic or keywords and Gemini will write an engaging caption.",
    hashtags: "Gemini will suggest relevant hashtags based on your current content.",
    repurpose: "Gemini will adapt your content's tone and length for the selected platform.",
    create: "Describe what you want to post and Gemini will write it for you.",
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => openDialog("create")}
          className="text-xs font-semibold border-violet-200 text-violet-600 hover:bg-violet-50 hover:text-violet-700 dark:border-violet-800 dark:text-violet-400 dark:hover:bg-violet-950"
        >
          <Sparkles className="h-3.5 w-3.5 mr-1.5" />
          Write with AI
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{dialogTitles[mode]}</DialogTitle>
            <p className="text-xs text-zinc-500 mt-1">{dialogDescriptions[mode]}</p>
          </DialogHeader>

          <div className="space-y-3">
            {/* Prompt input — not needed for hashtags/repurpose if content exists */}
            {(mode === "caption" || mode === "create" || (mode === "hashtags" && !content) || (mode === "repurpose" && !content)) && (
              <div>
                <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5 block">
                  {mode === "hashtags" ? "Content to base hashtags on" : "Topic / Keywords"}
                </label>
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    mode === "create"
                      ? "Describe your post idea... e.g. 'Announcing our new product launch for eco-friendly water bottles'"
                      : mode === "hashtags"
                      ? "Paste your content here..."
                      : "e.g. 'product launch, eco-friendly, sustainability'"
                  }
                  className="min-h-[80px] text-sm resize-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generate();
                  }}
                />
                <p className="text-[10px] text-zinc-400 mt-1">Press ⌘+Enter to generate</p>
              </div>
            )}

            {/* Show existing content for repurpose/hashtags */}
            {(mode === "repurpose" || mode === "hashtags") && content && (
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 p-3">
                <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                  {mode === "repurpose" ? "Adapting this content" : "Generating hashtags for"}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-4">{content}</p>
              </div>
            )}

            {/* Selected platforms */}
            {selectedPlatforms.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedPlatforms.map((p) => (
                  <span
                    key={p}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 capitalize"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}

            {/* Generate button */}
            <Button
              type="button"
              onClick={generate}
              disabled={loading}
              className="w-full bg-linear-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-semibold text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate
                </>
              )}
            </Button>

            {/* Preview */}
            {preview && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Preview</p>
                <div className="rounded-lg border border-violet-200 dark:border-violet-600 bg-violet-100 p-3">
                  <p className="text-sm text-zinc-900 dark:text-zinc-700 whitespace-pre-wrap leading-relaxed">
                    {preview}
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={generate}
                  variant="ghost"
                  size="sm"
                  className="text-xs text-zinc-500"
                >
                  <RefreshCw className="h-3 w-3 mr-1.5" />
                  Regenerate
                </Button>
              </div>
            )}
          </div>

          <DialogFooter showCloseButton>
            {preview && (
              <Button
                type="button"
                onClick={applyContent}
                className={cn(
                  "font-semibold text-sm",
                  "bg-linear-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white"
                )}
              >
                Apply to Post
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
