import Link from 'next/link'
import { 
  LayoutDashboard, 
  Calendar, 
  Image as ImageIcon, 
  MessageSquareReply, 
  Users, 
  CreditCard, 
  Settings,
  PlusCircle
} from 'lucide-react'

const routes = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', color: 'text-sky-500' },
  { label: 'Calendar', icon: Calendar, href: '/calendar', color: 'text-pink-700' },
  { label: 'Media', icon: ImageIcon, href: '/media', color: 'text-orange-700' },
  { label: 'Auto-Reply', icon: MessageSquareReply, href: '/auto-reply', color: 'text-emerald-500' },
  { label: 'Accounts', icon: Users, href: '/accounts', color: 'text-green-700' },
  { label: 'Billing', icon: CreditCard, href: '/billing', color: 'text-gray-300' },
  { label: 'Settings', icon: Settings, href: '/settings', color: 'text-gray-400' },
]

export const Sidebar = () => {
  return (
    <div className="space-y-4 py-4 flex flex-col h-full bg-sidebar border-r text-sidebar-foreground">
      <div className="px-3 py-2 flex-1">
        <Link href="/dashboard" className="flex items-center pl-3 mb-6">
          <h1 className="text-2xl font-bold">Social-Flow AI</h1>
        </Link>
        <div className="px-3 mb-6">
          <Link href="/compose" className="flex items-center justify-center w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 border-0 px-5 py-2.5 transition-all duration-300 hover:-translate-y-0.5">
            <PlusCircle className="h-5 w-5 mr-2" />
            Add New Post
          </Link>
           {/* <Link href="/compose" prefetch={false}>
          <Button className="font-extrabold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 border-0 px-5 py-2.5 transition-all duration-300 hover:-translate-y-0.5">
            <Plus className="h-4.5 w-4.5 mr-1.5 shrink-0" />
            Add New Post
          </Button>
        </Link> */}
        </div>
        <div className="space-y-1">
          {routes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className="text-sm group flex p-3 w-full justify-start font-medium cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-accent-foreground rounded-lg transition"
            >
              <div className="flex items-center flex-1">
                <route.icon className={`h-5 w-5 mr-3 ${route.color}`} />
                {route.label}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
