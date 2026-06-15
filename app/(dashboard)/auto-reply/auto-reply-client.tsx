"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  MessageSquareReply,
  Plus,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Bot,
  KeyRound,
  Sparkles,
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/plans";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SocialAccountRef {
  id: string;
  platform: string;
  profileName: string;
  profileImageUrl: string | null;
}

interface AutoReplyRule {
  id: string;
  name: string;
  socialAccountId: string | null;
  platform: string;
  triggerType: string;
  triggerKeywords: string[];
  replyTemplate: string;
  useAI: boolean;
  aiPrompt: string | null;
  isActive: boolean;
  createdAt: Date | string;
  socialAccount: {
    platform: string;
    profileName: string;
    profileImageUrl: string | null;
  } | null;
}

interface AutoReplyClientProps {
  rules: AutoReplyRule[];
  accounts: SocialAccountRef[];
  plan: Plan;
  ruleLimit: number;
}

// ─── Platform colors ──────────────────────────────────────────────────────────

const PLATFORM_COLORS: Record<string, string> = {
  twitter:   "bg-sky-100 text-sky-700",
  instagram: "bg-pink-100 text-pink-700",
  facebook:  "bg-blue-100 text-blue-700",
  youtube:   "bg-red-100 text-red-700",
  linkedin:  "bg-blue-100 text-blue-800",
  tiktok:    "bg-zinc-100 text-zinc-700",
  pinterest: "bg-red-100 text-red-700",
  discord:   "bg-indigo-100 text-indigo-700",
  slack:     "bg-purple-100 text-purple-700",
};

// ─── Rule form state ──────────────────────────────────────────────────────────

interface RuleForm {
  name: string;
  socialAccountId: string;
  platform: string;
  triggerType: "keyword" | "any";
  triggerKeywords: string[];
  replyTemplate: string;
  useAI: boolean;
  aiPrompt: string;
  isActive: boolean;
}

const EMPTY_FORM: RuleForm = {
  name: "",
  socialAccountId: "",
  platform: "",
  triggerType: "keyword",
  triggerKeywords: [],
  replyTemplate: "",
  useAI: false,
  aiPrompt: "",
  isActive: true,
};

// ─── Keyword tag input ────────────────────────────────────────────────────────

function KeywordInput({
  keywords,
  onChange,
}: {
  keywords: string[];
  onChange: (kw: string[]) => void;
}) {
  const [input, setInput] = useState("");

  const add = () => {
    const val = input.trim();
    if (val && !keywords.includes(val)) onChange([...keywords, val]);
    setInput("");
  };

  return (
    <div>
      <div className="flex gap-2">
        <Input
          value={input}
          placeholder="Add keyword…"
          className="h-9 text-sm"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
        />
        <Button type="button" size="sm" variant="outline" className="h-9 shrink-0" onClick={add}>
          Add
        </Button>
      </div>
      {keywords.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {keywords.map((kw) => (
            <span key={kw} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-xs font-semibold">
              {kw}
              <button type="button" onClick={() => onChange(keywords.filter((k) => k !== kw))} aria-label={`Remove ${kw}`}>
                <X className="h-3 w-3 hover:text-red-600" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Rule Dialog ──────────────────────────────────────────────────────────────

function RuleDialog({
  open, onClose, onSave, accounts, editingRule, saving, plan,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (form: RuleForm) => void;
  accounts: SocialAccountRef[];
  editingRule: AutoReplyRule | null;
  saving: boolean;
  plan: Plan;
}) {
  const [form, setForm] = useState<RuleForm>(() =>
    editingRule
      ? {
          name: editingRule.name,
          socialAccountId: editingRule.socialAccountId ?? "",
          platform: editingRule.platform,
          triggerType: editingRule.triggerType as "keyword" | "any",
          triggerKeywords: editingRule.triggerKeywords,
          replyTemplate: editingRule.replyTemplate,
          useAI: editingRule.useAI,
          aiPrompt: editingRule.aiPrompt ?? "",
          isActive: editingRule.isActive,
        }
      : { ...EMPTY_FORM }
  );

  const set = <K extends keyof RuleForm>(k: K, v: RuleForm[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const canUseAI = plan === "pro" || plan === "business";

  const handleAccountChange = (id: string | null) => {
    if (!id) return;
    const acc = accounts.find((a) => a.id === id);
    set("socialAccountId", id);
    if (acc) set("platform", acc.platform);
  };

  const isValid =
    form.name.trim() &&
    form.platform &&
    (form.triggerType === "any" || form.triggerKeywords.length > 0) &&
    (form.useAI ? true : form.replyTemplate.trim().length > 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-extrabold">
            {editingRule ? "Edit Rule" : "Create Auto-Reply Rule"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Name */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Rule Name</Label>
            <Input value={form.name} placeholder="e.g. Greet commenters" className="h-9 text-sm"
              onChange={(e) => set("name", e.target.value)} />
          </div>

          {/* Account */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Social Account</Label>
            {accounts.length === 0 ? (
              <p className="text-xs text-zinc-500 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2">
                No connected accounts.{" "}
                <a href="/accounts" className="text-violet-600 underline underline-offset-2">Connect one</a>.
              </p>
            ) : (
              <Select value={form.socialAccountId} onValueChange={handleAccountChange}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Select account…" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id} className="text-sm">
                      <span className="flex items-center gap-2">
                        <span className={cn("text-[10px] font-bold uppercase px-1.5 py-0.5 rounded", PLATFORM_COLORS[acc.platform])}>
                          {acc.platform}
                        </span>
                        {acc.profileName}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Trigger type */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Trigger</Label>
            <div className="flex gap-2">
              {(["keyword", "any"] as const).map((t) => (
                <button key={t} type="button" onClick={() => set("triggerType", t)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all",
                    form.triggerType === t
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-white text-zinc-600 border-zinc-200 hover:border-violet-400"
                  )}>
                  {t === "keyword" ? <KeyRound className="h-3.5 w-3.5" /> : <MessageSquareReply className="h-3.5 w-3.5" />}
                  {t === "keyword" ? "Keyword Match" : "Any Comment"}
                </button>
              ))}
            </div>
          </div>

          {/* Keywords */}
          {form.triggerType === "keyword" && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Keywords <span className="text-zinc-400 font-normal">(press Enter or comma to add)</span>
              </Label>
              <KeywordInput keywords={form.triggerKeywords} onChange={(kw) => set("triggerKeywords", kw)} />
            </div>
          )}

          {/* AI toggle */}
          <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" />
              <div>
                <p className="text-sm font-semibold text-zinc-800">AI-Generated Reply</p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {canUseAI ? "Use Gemini to craft contextual replies" : "Pro / Business only"}
                </p>
              </div>
            </div>
            <Switch checked={form.useAI} disabled={!canUseAI} onCheckedChange={(v) => set("useAI", v)} aria-label="Use AI" />
          </div>

          {/* AI prompt */}
          {form.useAI && canUseAI && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">AI Prompt</Label>
              <Textarea value={form.aiPrompt} placeholder="e.g. Reply professionally and mention our product"
                className="text-sm min-h-[72px] resize-none"
                onChange={(e) => set("aiPrompt", e.target.value)} />
            </div>
          )}

          {/* Template */}
          {!form.useAI && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Reply Template{" "}
                <span className="text-zinc-400 font-normal">
                  — use <code className="bg-zinc-100 px-1 rounded">{"{{commenter_name}}"}</code>
                </span>
              </Label>
              <Textarea value={form.replyTemplate}
                placeholder="Hi {{commenter_name}}, thanks for your comment!"
                className="text-sm min-h-[80px] resize-none"
                onChange={(e) => set("replyTemplate", e.target.value)} />
            </div>
          )}

          {/* Active */}
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-zinc-700">Active</Label>
            <Switch checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} aria-label="Active" />
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button size="sm" className="bg-violet-600 hover:bg-violet-700 text-white"
            disabled={saving || !isValid}
            onClick={() => onSave(form)}>
            {saving && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
            {editingRule ? "Save Changes" : "Create Rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main AutoReplyClient ─────────────────────────────────────────────────────

export function AutoReplyClient({ rules: initialRules, accounts, plan, ruleLimit }: AutoReplyClientProps) {
  const [rules, setRules] = useState<AutoReplyRule[]>(initialRules);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutoReplyRule | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [, startTransition] = useTransition();

  const atLimit = ruleLimit !== -1 && rules.length >= ruleLimit;

  const openCreate = () => { setEditingRule(null); setDialogOpen(true); };
  const openEdit = (rule: AutoReplyRule) => { setEditingRule(rule); setDialogOpen(true); };

  // ── Save (create or update) ──────────────────────────────────────────────

  const handleSave = async (form: RuleForm) => {
    setSaving(true);
    try {
      const isEdit = !!editingRule;
      const url = isEdit ? `/api/auto-reply/rules/${editingRule.id}` : "/api/auto-reply/rules";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          socialAccountId: form.socialAccountId || null,
          platform: form.platform,
          triggerType: form.triggerType,
          triggerKeywords: form.triggerKeywords,
          replyTemplate: form.replyTemplate,
          useAI: form.useAI,
          aiPrompt: form.aiPrompt || null,
          isActive: form.isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save rule");
        return;
      }

      toast.success(isEdit ? "Rule updated" : "Rule created");
      setDialogOpen(false);

      startTransition(() => {
        if (isEdit) {
          setRules((prev) =>
            prev.map((r) => r.id === editingRule.id
              ? { ...data.rule, triggerKeywords: (data.rule.triggerKeywords as string[]) ?? [], socialAccount: r.socialAccount }
              : r
            )
          );
        } else {
          const acc = accounts.find((a) => a.id === form.socialAccountId);
          const newRule: AutoReplyRule = {
            ...data.rule,
            triggerKeywords: (data.rule.triggerKeywords as string[]) ?? [],
            socialAccount: acc ? { platform: acc.platform, profileName: acc.profileName, profileImageUrl: acc.profileImageUrl } : null,
          };
          setRules((prev) => [newRule, ...prev]);
        }
      });
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ───────────────────────────────────────────────────────────────

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/auto-reply/rules/${id}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Failed to delete rule"); return; }
    toast.success("Rule deleted");
    setRules((prev) => prev.filter((r) => r.id !== id));
    setDeleteId(null);
  };

  // ── Toggle active ────────────────────────────────────────────────────────

  const handleToggle = async (rule: AutoReplyRule) => {
    const res = await fetch(`/api/auto-reply/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    if (!res.ok) { toast.error("Failed to update rule"); return; }
    setRules((prev) => prev.map((r) => r.id === rule.id ? { ...r, isActive: !r.isActive } : r));
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-8">

      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 flex items-center gap-2">
          <MessageSquareReply className="h-8 w-8 text-emerald-500" />
          Auto-Reply
        </h2>
        <p className="text-zinc-500 mt-1 text-sm">
          Automatically reply to comments based on keyword triggers or AI-generated responses.
        </p>
      </div>

      {/* Plan upgrade warning */}
      {ruleLimit === 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Auto-Reply requires a Pro plan</p>
            <p className="text-xs text-amber-700 mt-0.5">
              Upgrade to Pro to create up to 5 auto-reply rules, or Business for unlimited.
            </p>
          </div>
        </div>
      )}

      {/* Actions bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-zinc-500">
          {ruleLimit === -1
            ? `${rules.length} rules — unlimited on Business`
            : `${rules.length} / ${ruleLimit === 0 ? "0 (upgrade required)" : ruleLimit} rules`}
        </p>
        <Button
          size="sm"
          className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold h-9 gap-1.5"
          onClick={openCreate}
          disabled={atLimit}
        >
          <Plus className="h-4 w-4" />
          Create Rule
        </Button>
      </div>

      {/* Rules table */}
      {rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 text-center">
          <MessageSquareReply className="h-10 w-10 text-zinc-300 mb-3" />
          <p className="text-sm font-semibold text-zinc-500">No auto-reply rules yet</p>
          <p className="text-xs text-zinc-400 mt-1">Create a rule to start automatically replying to comments.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 overflow-hidden shadow-xs">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide">Name</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide hidden sm:table-cell">Account</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide hidden md:table-cell">Trigger</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wide hidden md:table-cell">Type</th>
                <th className="px-4 py-3 text-center text-xs font-bold text-zinc-500 uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-zinc-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-zinc-50/70 transition-colors">
                  <td className="px-4 py-3 font-semibold text-zinc-800">{rule.name}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    {rule.socialAccount ? (
                      <span className="flex items-center gap-1.5">
                        <span className={cn("text-[10px] font-bold uppercase px-1.5 py-0.5 rounded", PLATFORM_COLORS[rule.platform] ?? "bg-zinc-100 text-zinc-600")}>
                          {rule.platform}
                        </span>
                        <span className="text-xs text-zinc-600 truncate max-w-[120px]">{rule.socialAccount.profileName}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {rule.triggerType === "any" ? (
                      <Badge variant="outline" className="text-[10px] border-zinc-200 font-semibold">Any comment</Badge>
                    ) : (
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {rule.triggerKeywords.slice(0, 3).map((kw) => (
                          <span key={kw} className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 text-[10px] font-semibold">{kw}</span>
                        ))}
                        {rule.triggerKeywords.length > 3 && (
                          <span className="text-[10px] text-zinc-400 self-center">+{rule.triggerKeywords.length - 3}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {rule.useAI ? (
                      <span className="flex items-center gap-1 text-xs text-violet-700 font-semibold">
                        <Bot className="h-3.5 w-3.5" /> AI
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-500">Template</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button type="button" onClick={() => handleToggle(rule)} aria-label={rule.isActive ? "Deactivate" : "Activate"} className="inline-flex items-center gap-1">
                      {rule.isActive ? (
                        <><ToggleRight className="h-5 w-5 text-emerald-500" /><span className="text-[10px] font-bold text-emerald-600 hidden sm:inline">Active</span></>
                      ) : (
                        <><ToggleLeft className="h-5 w-5 text-zinc-400" /><span className="text-[10px] font-bold text-zinc-400 hidden sm:inline">Inactive</span></>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-zinc-400 hover:text-violet-600" onClick={() => openEdit(rule)} aria-label="Edit">
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-zinc-400 hover:text-red-600" onClick={() => setDeleteId(rule.id)} aria-label="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Rule dialog */}
      {dialogOpen && (
        <RuleDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onSave={handleSave}
          accounts={accounts}
          editingRule={editingRule}
          saving={saving}
          plan={plan}
        />
      )}

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this rule?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the auto-reply rule. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => deleteId && handleDelete(deleteId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
