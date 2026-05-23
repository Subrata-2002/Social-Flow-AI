import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/theme-toggle";
import { PlusCircle } from "lucide-react";
import Link from "next/link";

export const Topbar = () => {
  return (
    <div className="flex items-center p-4 h-16 border-b bg-background/50 backdrop-blur-md sticky top-0 z-50 shadow-sm">
      <div className="flex w-full justify-end items-center gap-x-4">
        <Link 
          href="/compose" 
          className="flex items-center text-sm font-medium bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 border-0 px-5 py-2.5 transition-all duration-300 hover:-translate-y-0.5"
        >
          <PlusCircle className="h-4 w-4 mr-2" />
          New Post
        </Link>
        <ThemeToggle />
        <UserButton />
      </div>
    </div>
  )
}
