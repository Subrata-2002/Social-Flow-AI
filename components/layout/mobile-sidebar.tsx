"use client";

import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import { SidebarNav } from "./sidebar-nav";

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function MobileSidebar({ open, onClose }: MobileSidebarProps) {
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="p-0 w-72 max-w-[85vw] border-r border-zinc-200 bg-sidebar"
      >
        <SidebarNav onNavigate={onClose} />
      </SheetContent>
    </Sheet>
  );
}
