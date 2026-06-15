"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Calendar,
  Image as ImageIcon,
  MessageSquareReply,
  Users,
  CreditCard,
  Settings,
  PlusCircle,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const routes = [
  { label: "Dashboard",  icon: LayoutDashboard,   href: "/dashboard",  color: "text-sky-500" },
  { label: "Calendar",   icon: Calendar,           href: "/calendar",   color: "text-pink-600" },
  // { label: "Media",      icon: ImageIcon,          href: "/media",      color: "text-orange-500" },
  { label: "Auto-Reply", icon: MessageSquareReply, href: "/auto-reply", color: "text-emerald-500" },
  { label: "Accounts",   icon: Users,              href: "/accounts",   color: "text-green-600" },
  // { label: "Billing",    icon: CreditCard,         href: "/billing",    color: "text-zinc-400" },
  { label: "Settings",   icon: Settings,           href: "/settings",   color: "text-zinc-400" },
];

interface SidebarNavProps {
  onNavigate?: () => void;
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [navigating, setNavigating] = useState<string | null>(null);

  const handleNavigate = (href: string) => {
    if (href === pathname) return;
    setNavigating(href);
    onNavigate?.();
    router.push(href);
    // Clear spinner after navigation completes (Next.js doesn't expose a done event easily)
    setTimeout(() => setNavigating(null), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      <div className="px-4 pt-5 pb-3 flex-1 overflow-y-auto">
        {/* Logo */}
        <Link
          href="/dashboard"
          onClick={() => handleNavigate("/dashboard")}
          className="flex items-center gap-2 px-2 mb-6"
        >
          <div className="h-8 w-8 rounded-lg bg-linear-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-sm">
            <span className="text-white font-black text-sm">S</span>
          </div>
          <h1 className="text-lg font-extrabold tracking-tight">Social-Flow AI</h1>
        </Link>

        {/* New Post CTA */}
        <div className="px-1 mb-5">
          <button
            type="button"
            onClick={() => handleNavigate("/compose")}
            className="flex items-center justify-center w-full gap-2 bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/30 px-4 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5"
          >
            {navigating === "/compose" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <PlusCircle className="h-4 w-4 shrink-0" />
            )}
            New Post
          </button>
        </div>

        {/* Nav links */}
        <nav className="space-y-0.5">
          {routes.map((route) => {
            const isActive =
              pathname === route.href ||
              (route.href !== "/dashboard" && pathname.startsWith(route.href));
            const isNavigating = navigating === route.href;

            return (
              <button
                key={route.href}
                type="button"
                onClick={() => handleNavigate(route.href)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                {isNavigating ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-violet-500" />
                ) : (
                  <route.icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isActive ? route.color : "text-sidebar-foreground/40"
                    )}
                  />
                )}
                {route.label}
                {isActive && !isNavigating && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-500" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
