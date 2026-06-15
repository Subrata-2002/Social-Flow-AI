"use client";

import { useState } from "react";
import { SidebarNav } from "./sidebar-nav";
import { MobileSidebar } from "./mobile-sidebar";
import { Topbar } from "./topbar";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* ── Desktop sidebar (fixed, hidden on mobile) ── */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:w-72 z-30 border-r border-zinc-200 bg-sidebar shadow-sm">
        <SidebarNav />
      </aside>

      {/* ── Mobile slide-over sidebar ── */}
      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      {/* ── Main content area ── */}
      <div className="md:pl-72 flex flex-col min-h-screen">
        <Topbar onMenuOpen={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
