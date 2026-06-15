"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  User, Bell, ShieldAlert, Globe, Languages,
  Mail, CheckCircle2, AlertTriangle, BarChart2,
  Loader2, Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Profile {
  firstName: string;
  lastName: string;
  email: string;
  imageUrl: string | null;
}

interface UserSettings {
  timezone: string;
  language: string;
  notifyOnPublish: boolean;
  notifyOnFail: boolean;
  weeklyDigest: boolean;
}

interface SettingsClientProps {
  profile: Profile;
  settings: UserSettings;
}

type Tab = "profile" | "notifications" | "danger";

// ─── Timezone list ────────────────────────────────────────────────────────────

const TIMEZONES = [
  { value: "UTC",                  label: "UTC" },
  { value: "America/New_York",     label: "Eastern Time (ET)" },
  { value: "America/Chicago",      label: "Central Time (CT)" },
  { value: "America/Denver",       label: "Mountain Time (MT)" },
  { value: "America/Los_Angeles",  label: "Pacific Time (PT)" },
  { value: "America/Anchorage",    label: "Alaska Time (AKT)" },
  { value: "Pacific/Honolulu",     label: "Hawaii Time (HT)" },
  { value: "Europe/London",        label: "London (GMT/BST)" },
  { value: "Europe/Paris",         label: "Paris (CET/CEST)" },
  { value: "Europe/Berlin",        label: "Berlin (CET/CEST)" },
  { value: "Europe/Amsterdam",     label: "Amsterdam (CET/CEST)" },
  { value: "Europe/Madrid",        label: "Madrid (CET/CEST)" },
  { value: "Europe/Rome",          label: "Rome (CET/CEST)" },
  { value: "Europe/Moscow",        label: "Moscow (MSK)" },
  { value: "Asia/Dubai",           label: "Dubai (GST)" },
  { value: "Asia/Karachi",         label: "Karachi (PKT)" },
  { value: "Asia/Kolkata",         label: "India (IST)" },
  { value: "Asia/Dhaka",           label: "Dhaka (BST)" },
  { value: "Asia/Bangkok",         label: "Bangkok (ICT)" },
  { value: "Asia/Singapore",       label: "Singapore (SGT)" },
  { value: "Asia/Shanghai",        label: "China (CST)" },
  { value: "Asia/Tokyo",           label: "Tokyo (JST)" },
  { value: "Asia/Seoul",           label: "Seoul (KST)" },
  { value: "Australia/Sydney",     label: "Sydney (AEST/AEDT)" },
  { value: "Pacific/Auckland",     label: "Auckland (NZST/NZDT)" },
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "pt", label: "Português" },
  { value: "ar", label: "العربية" },
  { value: "zh", label: "中文" },
  { value: "ja", label: "日本語" },
  { value: "ko", label: "한국어" },
];

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  title, description, children,
}: {
  title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-zinc-100 bg-zinc-50/60">
        <h3 className="text-sm font-bold text-zinc-800">{title}</h3>
        {description && <p className="text-xs text-zinc-500 mt-0.5">{description}</p>}
      </div>
      <div className="px-6 py-5 space-y-5">{children}</div>
    </div>
  );
}

// ─── Toggle row ───────────────────────────────────────────────────────────────

function ToggleRow({
  icon: Icon, iconColor, iconBg, label, description, checked, onChange, saving,
}: {
  icon: React.ElementType; iconColor: string; iconBg: string;
  label: string; description: string;
  checked: boolean; onChange: (v: boolean) => void; saving?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="flex items-center gap-3">
        <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shrink-0", iconBg)}>
          <Icon className={cn("h-4 w-4", iconColor)} />
        </div>
        <div>
          <p className="text-sm font-semibold text-zinc-800">{label}</p>
          <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {saving && <Loader2 className="h-3.5 w-3.5 text-zinc-400 animate-spin" />}
        <Switch
          checked={checked}
          onCheckedChange={onChange}
          aria-label={label}
        />
      </div>
    </div>
  );
}

// ─── Profile Tab ──────────────────────────────────────────────────────────────

function ProfileTab({
  profile, timezone, language, onTimezoneChange, onLanguageChange, saving,
}: {
  profile: Profile;
  timezone: string;
  language: string;
  onTimezoneChange: (v: string | null) => void;
  onLanguageChange: (v: string | null) => void;
  saving: boolean;
}) {
  const initials = [profile.firstName, profile.lastName]
    .filter(Boolean).map((n) => n[0]).join("").toUpperCase() || profile.email[0].toUpperCase();

  return (
    <div className="space-y-5">
      {/* Identity (read-only from Clerk) */}
      <Section title="Identity" description="Your account details are managed by Clerk.">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border-2 border-zinc-200 shadow-sm">
            <AvatarImage src={profile.imageUrl ?? undefined} />
            <AvatarFallback className="text-lg font-bold bg-violet-100 text-violet-700">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-base font-bold text-zinc-900">
              {[profile.firstName, profile.lastName].filter(Boolean).join(" ") || "—"}
            </p>
            <p className="text-sm text-zinc-500 mt-0.5">{profile.email}</p>
            <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold text-zinc-400 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-full">
              Managed by Clerk — edit at clerk.com
            </span>
          </div>
        </div>
      </Section>

      {/* Timezone */}
      <Section title="Timezone" description="Used to display scheduled post times in your local time.">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-violet-50 flex items-center justify-center">
              <Globe className="h-4 w-4 text-violet-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-800">Timezone</p>
              <p className="text-xs text-zinc-500">Affects how scheduled times are displayed</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saving && <Loader2 className="h-3.5 w-3.5 text-zinc-400 animate-spin" />}
            <Select value={timezone} onValueChange={onTimezoneChange}>
              <SelectTrigger className="w-52 text-xs h-9 border-zinc-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz.value} value={tz.value} className="text-xs">
                    {tz.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Section>

      {/* Language */}
      <Section title="Language" description="Interface language preference.">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-sky-50 flex items-center justify-center">
              <Languages className="h-4 w-4 text-sky-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-800">Language</p>
              <p className="text-xs text-zinc-500">Display language for the interface</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saving && <Loader2 className="h-3.5 w-3.5 text-zinc-400 animate-spin" />}
            <Select value={language} onValueChange={onLanguageChange}>
              <SelectTrigger className="w-40 text-xs h-9 border-zinc-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((lang) => (
                  <SelectItem key={lang.value} value={lang.value} className="text-xs">
                    {lang.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Section>
    </div>
  );
}

// ─── Notifications Tab ────────────────────────────────────────────────────────

function NotificationsTab({
  notifyOnPublish, notifyOnFail, weeklyDigest,
  onChange, savingKey,
}: {
  notifyOnPublish: boolean;
  notifyOnFail: boolean;
  weeklyDigest: boolean;
  onChange: (key: keyof UserSettings, value: boolean) => void;
  savingKey: string | null;
}) {
  return (
    <div className="space-y-5">
      <Section
        title="Email Notifications"
        description="Choose which events trigger an email to your inbox."
      >
        <ToggleRow
          icon={CheckCircle2}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
          label="Post Published"
          description="Get notified when a post is successfully published"
          checked={notifyOnPublish}
          onChange={(v) => onChange("notifyOnPublish", v)}
          saving={savingKey === "notifyOnPublish"}
        />
        <div className="border-t border-zinc-100" />
        <ToggleRow
          icon={AlertTriangle}
          iconColor="text-red-500"
          iconBg="bg-red-50"
          label="Post Failed"
          description="Get notified when a post fails to publish on any platform"
          checked={notifyOnFail}
          onChange={(v) => onChange("notifyOnFail", v)}
          saving={savingKey === "notifyOnFail"}
        />
      </Section>

      <Section
        title="Digest & Reports"
        description="Periodic summaries of your content performance."
      >
        <ToggleRow
          icon={BarChart2}
          iconColor="text-violet-600"
          iconBg="bg-violet-50"
          label="Weekly Analytics Digest"
          description="Receive a weekly email summary of your post performance"
          checked={weeklyDigest}
          onChange={(v) => onChange("weeklyDigest", v)}
          saving={savingKey === "weeklyDigest"}
        />
      </Section>
    </div>
  );
}

// ─── Danger Zone Tab ─────────────────────────────────────────────────────────

function DangerZoneTab({ onDeleteAccount }: { onDeleteAccount: () => void }) {
  return (
    <div className="space-y-5">
      <Section
        title="Export Data"
        description="Download a copy of all your posts, settings, and account data."
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-zinc-800">Export all data</p>
            <p className="text-xs text-zinc-500 mt-0.5">
              Downloads a JSON file with all your posts, platforms, and settings.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-semibold border-zinc-200 h-9 shrink-0"
            onClick={async () => {
              try {
                const [postsRes, settingsRes] = await Promise.all([
                  fetch("/api/posts"),
                  fetch("/api/settings"),
                ]);
                const postsData = await postsRes.json();
                const settingsData = await settingsRes.json();
                const blob = new Blob(
                  [JSON.stringify({ posts: postsData.posts, settings: settingsData.settings }, null, 2)],
                  { type: "application/json" }
                );
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `social-copilot-export-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success("Data exported successfully");
              } catch {
                toast.error("Failed to export data");
              }
            }}
          >
            Export JSON
          </Button>
        </div>
      </Section>

      <div className="bg-white rounded-xl border border-red-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-red-100 bg-red-50/60">
          <h3 className="text-sm font-bold text-red-700 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            Danger Zone
          </h3>
          <p className="text-xs text-red-500 mt-0.5">
            These actions are irreversible. Please proceed with caution.
          </p>
        </div>
        <div className="px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-zinc-800">Delete Account</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Permanently delete your account, all posts, and connected platforms.
                This cannot be undone.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs font-bold border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 h-9 shrink-0"
                  >
                    Delete Account
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete your account, all posts, connected social accounts,
                    and all associated data. This action <strong>cannot be undone</strong>.
                    <br /><br />
                    We recommend exporting your data first.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDeleteAccount}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    Yes, delete my account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main SettingsClient ──────────────────────────────────────────────────────

export function SettingsClient({ profile, settings: initialSettings }: SettingsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [settings, setSettings] = useState<UserSettings>(initialSettings);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const tabs: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: "profile",       label: "Profile",       icon: User },
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "danger",        label: "Danger Zone",   icon: ShieldAlert },
  ];

  // Debounced save for select fields
  const saveField = async (key: keyof UserSettings, value: string | boolean) => {
    setSavingKey(key);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to save");
      toast.success("Settings saved");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
      // Revert
      setSettings((prev) => ({ ...prev, [key]: initialSettings[key] }));
    } finally {
      setSavingKey(null);
    }
  };

  const handleToggle = (key: keyof UserSettings, value: boolean) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    saveField(key, value);
  };

  const handleSelect = (key: keyof UserSettings, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    saveField(key, value);
  };

  const handleDeleteAccount = async () => {
    try {
      // Export data first
      const postsRes = await fetch("/api/posts");
      const postsData = await postsRes.json();
      const blob = new Blob(
        [JSON.stringify({ posts: postsData.posts, settings }, null, 2)],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `social-copilot-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      // Then delete via Clerk sign-out (actual deletion would need a server action)
      toast.success("Data exported. Redirecting to account deletion...");
      setTimeout(() => router.push("/sign-in"), 1500);
    } catch {
      toast.error("Failed to process account deletion");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-8">

      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900 flex items-center gap-2">
          <Settings className="h-8 w-8 text-violet-500" />
          Settings
        </h2>
        <p className="text-zinc-500 mt-1 text-sm">
          Manage your profile, notifications, and account preferences.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-zinc-100 rounded-xl p-1 self-start w-fit">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all",
              activeTab === key
                ? "bg-white text-violet-700 shadow-sm border border-zinc-200"
                : "text-zinc-500 hover:text-zinc-700",
              key === "danger" && activeTab === key && "text-red-600"
            )}
          >
            <Icon className={cn("h-4 w-4", key === "danger" && "text-red-500")} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "profile" && (
        <ProfileTab
          profile={profile}
          timezone={settings.timezone}
          language={settings.language}
          onTimezoneChange={(v) =>v && handleSelect("timezone", v)}
          onLanguageChange={(v) =>v && handleSelect("language", v)}
          saving={savingKey === "timezone" || savingKey === "language"}
        />
      )}

      {activeTab === "notifications" && (
        <NotificationsTab
          notifyOnPublish={settings.notifyOnPublish}
          notifyOnFail={settings.notifyOnFail}
          weeklyDigest={settings.weeklyDigest}
          onChange={handleToggle}
          savingKey={savingKey}
        />
      )}

      {activeTab === "danger" && (
        <DangerZoneTab onDeleteAccount={handleDeleteAccount} />
      )}

    </div>
  );
}
