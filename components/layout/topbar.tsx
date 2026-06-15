"use client";

import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/theme-toggle";
import { PlusCircle, Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface TopbarProps {
  onMenuOpen?: () => void;
}

export const Topbar = ({ onMenuOpen }: TopbarProps) => {
  return (
    <div className="flex items-center px-4 h-16 border-b bg-background/80 backdrop-blur-md sticky top-0 z-40 shadow-xs">
      <div className="flex w-full items-center gap-3">
        {/* Hamburger — visible only on mobile/tablet */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden h-9 w-9 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 shrink-0"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Spacer pushes right-side items to the end */}
        <div className="flex-1" />

        {/* Right side actions */}
        <Link
          href="/compose"
          className="hidden sm:flex items-center text-sm font-semibold bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/30 border-0 px-4 py-2 transition-all duration-200 hover:-translate-y-0.5 gap-1.5"
        >
          <PlusCircle className="h-4 w-4" />
          New Post
        </Link>
        <ThemeToggle />
        <UserButton />
      </div>
    </div>
  );
};
