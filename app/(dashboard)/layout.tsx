import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-full relative bg-zinc-50">
      <div className="hidden h-full md:flex md:w-72 md:flex-col md:fixed md:inset-y-0 z-80 bg-gray-900 shadow-xl">
        <Sidebar />
      </div>
      <main className="md:pl-72 h-full flex flex-col min-h-screen">
        <Topbar />
        <div className="flex-1 p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
