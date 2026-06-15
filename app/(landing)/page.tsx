"use client"

import * as React from "react"
import Link from "next/link"
import { useAuth, UserButton } from "@clerk/nextjs"
import { 
  Sparkles, 
  Send, 
  Calendar, 
  MessageSquare, 
  FolderHeart, 
  LineChart, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Link2, 
  PenTool, 
  TrendingUp, 
  Menu, 
  X, 
  ArrowRight, 
  Play, 
  Star,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { 
  Carousel, 
  CarouselContent, 
  CarouselItem, 
  CarouselNext, 
  CarouselPrevious 
} from "@/components/ui/carousel"

export default function LandingPage() {
  const [mounted, setMounted] = React.useState(false)
  const { isSignedIn } = useAuth()

  const [isAnnual, setIsAnnual] = React.useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false)
  const [isScrolled, setIsScrolled] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Track scroll position for navbar styling
  React.useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true)
      } else {
        setIsScrolled(false)
      }
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Smooth scroll to anchor links
  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const element = document.getElementById(id)
    if (element) {
      const navbarHeight = 80
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - navbarHeight

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      })
    }
    setIsMobileMenuOpen(false)
  }

  // 9 platform definitions for marquee
  const platforms = [
    { 
      name: "Twitter / X", 
      iconColor: "text-slate-100",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      )
    },
    { 
      name: "Instagram", 
      iconColor: "text-pink-500",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
        </svg>
      )
    },
    { 
      name: "LinkedIn", 
      iconColor: "text-blue-500",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z"/>
        </svg>
      )
    },
    { 
      name: "Threads", 
      iconColor: "text-slate-100",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 24c-6.627 0-12-5.373-12-12s5.373-12 12-12 12 5.373 12 12-5.373 12-12 12zm0-22c-5.523 0-10 4.477-10 10s4.477 10 10 10 10-4.477 10-10-4.477-10-10-10zm2.25 7c.414 0 .75-.336.75-.75s-.336-.75-.75-.75c-1.328 0-2.617.477-3.642 1.343l-.364.307c-1.074.908-1.744 2.183-1.887 3.593-.15 1.488.375 2.95 1.481 4.004l.115.111c1.238 1.189 3.01 1.765 4.793 1.554.408-.048.704-.418.656-.827-.048-.409-.42-.707-.827-.656-1.33.158-2.65-.27-3.57-1.155l-.105-.102c-.818-.78-1.206-1.859-1.096-2.955.106-1.042.6-1.983 1.393-2.653l.363-.307c.758-.64 1.71-.99 2.695-.99a.75.75 0 010 0z"/>
        </svg>
      )
    },
    { 
      name: "Facebook", 
      iconColor: "text-blue-600",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      )
    },
    { 
      name: "TikTok", 
      iconColor: "text-cyan-400",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.99-1.72-.08-.07-.17-.17-.24-.25v5.14c.03 2.1-.49 4.3-1.89 5.86-1.52 1.76-3.88 2.78-6.16 2.78-2.03.02-4.12-.66-5.63-2.02-1.71-1.58-2.65-3.95-2.49-6.26.17-2.28 1.43-4.53 3.39-5.74 1.62-1.02 3.63-1.43 5.51-1.15V8.8c-1.52-.22-3.18.07-4.42 1.02-1.2 1.05-1.78 2.72-1.57 4.3.18 1.52 1.16 2.94 2.53 3.56 1.31.62 2.94.57 4.17-.18 1.07-.67 1.71-1.89 1.71-3.16-.02-3.86-.01-7.72-.02-11.58.01-.24.03-.49.03-.74z"/>
        </svg>
      )
    },
    { 
      name: "YouTube", 
      iconColor: "text-red-600",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.518 0-9.388.508a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11c1.87.508 9.388.508 9.388.508s7.518 0 9.388-.508a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      )
    },
    { 
      name: "Pinterest", 
      iconColor: "text-red-500",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.907 2.17-2.907 1.02 0 1.513.769 1.513 1.686 0 1.026-.651 2.557-.988 3.978-.281 1.19.597 2.159 1.769 2.159 2.123 0 3.756-2.239 3.756-5.469 0-2.86-2.053-4.856-4.99-4.856-3.399 0-5.395 2.543-5.395 5.176 0 1.024.395 2.122.889 2.72.097.12.11.223.081.345-.089.37-.287 1.171-.326 1.328-.053.21-.174.254-.4.149-1.492-.693-2.424-2.871-2.424-4.619 0-3.763 2.735-7.218 7.886-7.218 4.14 0 7.356 2.95 7.356 6.892 0 4.116-2.595 7.429-6.199 7.429-1.21 0-2.348-.63-2.738-1.373 0 0-.599 2.282-.744 2.84-.27.1.33.639 1.196.639C20.394 24 24 17.625 24 12.017 24 5.396 18.625 0 12.017 0z"/>
        </svg>
      )
    },
    { 
      name: "Reddit", 
      iconColor: "text-orange-500",
      svg: (
        <svg className="size-5 fill-current" viewBox="0 0 24 24">
          <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.29-1.72l1.37-4.31 4.5.94c.06.88.78 1.58 1.68 1.58 1.1 0 2-1 2-2s-.9-2-2-2c-.84 0-1.56.52-1.84 1.26l-5.02-1.05c-.32-.07-.64.12-.73.44l-1.61 5.08c-2.49.04-4.75.68-6.43 1.69-.58-.78-1.5-1.26-2.48-1.26-1.65 0-3 1.35-3 3 0 1.12.62 2.1 1.54 2.6-.04.3-.06.6-.06.9 0 4.14 4.93 7.5 11 7.5s11-3.36 11-7.5c0-.3-.02-.6-.06-.9.92-.5 1.54-1.48 1.54-2.6zM9 11.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5-1.5-.67-1.5-1.5.67-1.5 1.5-1.5zm8.5 4.5c-1.33 1.83-3.83 2.5-5.5 2.5s-4.17-.67-5.5-2.5c-.17-.23-.11-.56.12-.73.23-.17.56-.11.73.12 1.08 1.48 3.12 2.11 4.65 2.11s3.58-.63 4.65-2.11c.17-.23.5-.29.73-.12.23.17.29.5.12.73zm-.5-1.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
        </svg>
      )
    }
  ]

  // Features list definition
  const features = [
    {
      title: "Multi-Platform Publishing",
      description: "Draft your content once and queue it to publish to all 9 platforms simultaneously. Customize captions, schedules, and media configurations per social network seamlessly.",
      icon: <Send className="size-6 text-indigo-400" />
    },
    {
      title: "Smart Scheduling",
      description: "Take the guesswork out of timing. Our smart algorithm automatically schedules your posts for maximum visibility and interaction when your followers are most active online.",
      icon: <Calendar className="size-6 text-purple-400" />
    },
    {
      title: "AI Content Assistant",
      description: "Instantly write high-quality posts, threads, and relevant hashtags using customized prompt options tailored to your distinct professional brand voice.",
      icon: <Sparkles className="size-6 text-pink-400" />
    },
    {
      title: "Auto-Reply Automation",
      description: "Enhance user engagement using our AI chatbot. Connect custom automated replies to address comments and direct messages instantly while building relationships.",
      icon: <MessageSquare className="size-6 text-cyan-400" />
    },
    {
      title: "Media Library",
      description: "Keep all your assets organized in a central, optimized repository. Save media files, manage tagging, and customize dimensions with drag-and-drop actions.",
      icon: <FolderHeart className="size-6 text-rose-400" />
    },
    {
      title: "Analytics Dashboard",
      description: "Track your impressions, audience growth, likes, and link clicks across all platform channels in one elegant, unified, and real-time dashboard view.",
      icon: <LineChart className="size-6 text-emerald-400" />
    }
  ]

  // How it works steps
  const steps = [
    {
      number: "01",
      title: "Connect Accounts",
      description: "Safely link all your platforms via official secure OAuth integrations in one simple click.",
      icon: <Link2 className="size-6" />
    },
    {
      number: "02",
      title: "Draft & Schedule",
      description: "Write custom posts with interactive AI templates, then choose ideal calendar queue slots.",
      icon: <PenTool className="size-6" />
    },
    {
      number: "03",
      title: "Automate & Grow",
      description: "Sit back and watch the smart engine publish and reply to your fans, scaling your brand presence.",
      icon: <TrendingUp className="size-6" />
    }
  ]

  // Testimonials content
  const testimonials = [
    {
      quote: "Social-Flow AI completely transformed our workflow. The AI generator produces captions that fit our technical brand voice perfectly, saving us over 15 hours every single week.",
      name: "Sarah Jenkins",
      role: "Social Media Manager, TechFlow",
      initials: "SJ",
      avatar: ""
    },
    {
      quote: "Automating comment responses using the AI Auto-Reply feature doubled our inbound leads on LinkedIn and Instagram in under 3 weeks. An absolutely essential growth tool!",
      name: "Marcus Chen",
      role: "Founder, GrowthLab",
      initials: "MC",
      avatar: ""
    },
    {
      quote: "I publish to 5 distinct channels daily. Doing this manually was incredibly stressful. Now I build posts on Sundays, load the copilot, and enjoy my week while the views roll in.",
      name: "Elena Rostova",
      role: "Digital Creator",
      initials: "ER",
      avatar: ""
    },
    {
      quote: "The unified analytics report alone is worth the subscription. I can present crystal-clear cross-network audience reports to my stakeholders with a single click.",
      name: "David Kojo",
      role: "Marketing Director, Horizon",
      initials: "DK",
      avatar: ""
    }
  ]

  // FAQs
  const faqs = [
    {
      question: "Which social media platforms do you support?",
      answer: "We fully support and integrate with Twitter/X, Instagram, LinkedIn, Threads, Facebook, TikTok, YouTube, Pinterest, and Reddit. You can link multiple distinct accounts per network."
    },
    {
      question: "How does the AI Content Assistant generate brand-accurate posts?",
      answer: "The assistant uses custom parameters you configure (like brand tone, vocabulary rules, target audience, and prompt directives) along with advanced generative AI. It creates draft captions, hashtags, and threads that match your exact style."
    },
    {
      question: "Is my account security guaranteed with so many platform links?",
      answer: "Absolutely. Security is our foundation. We integrate using official, certified social platform developer APIs and secure OAuth. Social-Flow AI never accesses or stores your passwords, and all session authentications are encrypted."
    },
    {
      question: "What is Auto-Reply Automation and does it work on all channels?",
      answer: "Auto-Reply scans your posts' comments and incoming messages. Using your designated knowledge library, it formulates helpful, context-rich replies automatically to drive engagement. It is currently supported on Instagram, Facebook, and LinkedIn."
    },
    {
      question: "Can I cancel my subscription, and is there a trial refund policy?",
      answer: "You can upgrade, downgrade, or cancel your plan at any time directly through the dashboard billing settings. Billed annual plans are eligible for a 14-day hassle-free refund window from date of purchase."
    }
  ]

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 selection:bg-indigo-500 selection:text-white relative overflow-x-hidden font-sans">
      
      {/* Background Subtle Radial Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[10%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse-slow" />
        <div className="absolute top-[10%] right-[10%] w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[120px] animate-pulse-slow" style={{ animationDelay: "-6s" }} />
      </div>

      {/* 1. Navbar Section */}
      <header 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled 
            ? "bg-[#0a0a0f]/80 backdrop-blur-md border-b border-white/[0.06] py-4 shadow-lg shadow-black/20" 
            : "bg-transparent py-6"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="size-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
              <Sparkles className="size-5 text-white animate-pulse" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-300">
              Social<span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">-Flow AI</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
            <a 
              href="#features" 
              onClick={(e) => handleScrollTo(e, "features")}
              className="hover:text-indigo-400 transition-colors duration-200"
            >
              Features
            </a>
            <a 
              href="#how-it-works" 
              onClick={(e) => handleScrollTo(e, "how-it-works")}
              className="hover:text-indigo-400 transition-colors duration-200"
            >
              How It Works
            </a>
            <a 
              href="#pricing" 
              onClick={(e) => handleScrollTo(e, "pricing")}
              className="hover:text-indigo-400 transition-colors duration-200"
            >
              Pricing
            </a>
            <a 
              href="#testimonials" 
              onClick={(e) => handleScrollTo(e, "testimonials")}
              className="hover:text-indigo-400 transition-colors duration-200"
            >
              Reviews
            </a>
            <a 
              href="#faq" 
              onClick={(e) => handleScrollTo(e, "faq")}
              className="hover:text-indigo-400 transition-colors duration-200"
            >
              FAQ
            </a>
          </nav>

          {/* Clerk Auth Navigation CTAs */}
          <div className="hidden md:flex items-center gap-4">
            {!mounted ? (
              <>
                <Link href="/sign-in">
                  <Button variant="ghost" className="text-slate-300 hover:text-white px-4 hover:bg-white/[0.03]">
                    Sign In
                  </Button>
                </Link>
                <Link href="/sign-up">
                  <Button className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white font-semibold shadow-lg shadow-indigo-500/25 px-5 py-2.5 rounded-lg border-0 transition-all duration-300 hover:-translate-y-0.5">
                    Get Started Free
                  </Button>
                </Link>
              </>
            ) : isSignedIn ? (
              <>
                <Link href="/dashboard">
                  <Button className="bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-white/20 transition-all duration-300 shadow-md">
                    Go to Dashboard <ArrowRight className="size-4 ml-1" />
                  </Button>
                </Link>
                <div className="scale-105 border border-white/10 rounded-full p-0.5">
                  <UserButton />
                </div>
              </>
            ) : (
              <>
                <Link href="/sign-in">
                  <Button variant="ghost" className="text-slate-300 hover:text-white px-4 hover:bg-white/[0.03]">
                    Sign In
                  </Button>
                </Link>
                <Link href="/sign-up">
                  <Button className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white font-semibold shadow-lg shadow-indigo-500/25 px-5 py-2.5 rounded-lg border-0 transition-all duration-300 hover:-translate-y-0.5">
                    Get Started Free
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-slate-400 hover:text-white focus:outline-none transition-colors"
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-[#0a0a0f]/95 border-b border-white/[0.08] backdrop-blur-lg px-6 py-8 flex flex-col gap-6 shadow-2xl z-40">
            <nav className="flex flex-col gap-5 text-base font-medium text-slate-300">
              <a href="#features" onClick={(e) => handleScrollTo(e, "features")} className="hover:text-indigo-400">Features</a>
              <a href="#how-it-works" onClick={(e) => handleScrollTo(e, "how-it-works")} className="hover:text-indigo-400">How It Works</a>
              <a href="#pricing" onClick={(e) => handleScrollTo(e, "pricing")} className="hover:text-indigo-400">Pricing</a>
              <a href="#testimonials" onClick={(e) => handleScrollTo(e, "testimonials")} className="hover:text-indigo-400">Reviews</a>
              <a href="#faq" onClick={(e) => handleScrollTo(e, "faq")} className="hover:text-indigo-400">FAQ</a>
            </nav>
            <div className="w-full h-px bg-white/[0.06]" />
            <div className="flex flex-col gap-3">
              {!mounted ? (
                <>
                  <Link href="/sign-in" className="w-full">
                    <Button variant="outline" className="w-full border-white/10 text-slate-200 hover:bg-white/[0.04]">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/sign-up" className="w-full">
                    <Button className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold shadow-md">
                      Get Started Free
                    </Button>
                  </Link>
                </>
              ) : isSignedIn ? (
                <>
                  <Link href="/dashboard" className="w-full mb-2">
                    <Button className="w-full bg-white/10 text-white hover:bg-white/20">
                      Go to Dashboard
                    </Button>
                  </Link>
                  <div className="flex items-center gap-3 px-3 py-1">
                    <UserButton />
                    <span className="text-sm font-medium text-slate-400">Manage Profile</span>
                  </div>
                </>
              ) : (
                <>
                  <Link href="/sign-in" className="w-full">
                    <Button variant="outline" className="w-full border-white/10 text-slate-200 hover:bg-white/[0.04]">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/sign-up" className="w-full">
                    <Button className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold shadow-md">
                      Get Started Free
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="pt-32 pb-20 md:pt-44 md:pb-28 max-w-7xl mx-auto px-6 relative z-10 text-center">
        {/* Animated Badge Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] hover:border-indigo-500/30 transition-all duration-300 mb-6 hover:bg-white/[0.06] cursor-pointer group shadow-inner">
          <span className="flex h-2 w-2 rounded-full bg-gradient-to-r from-indigo-400 to-purple-400 animate-pulse" />
          <span className="text-xs font-semibold tracking-wide bg-gradient-to-r from-indigo-200 to-slate-300 bg-clip-text text-transparent group-hover:text-indigo-200 transition-colors">
            ✦ AI-Powered Social Media Management
          </span>
          <ChevronRight className="size-3 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
        </div>

        {/* Large Headline with Gradient Text */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-5xl mx-auto leading-[1.1] mb-6">
          <span className="block text-white mb-2">One Unified Platform.</span>
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-sm">
            AI-Driven Success.
          </span>
        </h1>

        {/* Sub-headline Paragraph */}
        <p className="text-base sm:text-lg md:text-xl text-slate-400 max-w-3xl mx-auto font-normal leading-relaxed mb-10">
          Draft once, optimize instantly with artificial intelligence, and publish simultaneously to all 9 major social networks. Automate your posts, engage with comments, and track growth with one gorgeous dashboard.
        </p>

        {/* Hero CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          {!mounted ? (
            <Link href="/sign-up" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto h-12 px-8 text-base font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-xl shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1">
                Start for Free
              </Button>
            </Link>
          ) : isSignedIn ? (
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto h-12 px-8 text-base font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-xl shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1">
                Go to Dashboard <ArrowRight className="size-5 ml-1.5 inline" />
              </Button>
            </Link>
          ) : (
            <Link href="/sign-up" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto h-12 px-8 text-base font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white rounded-xl shadow-xl shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1">
                Start for Free
              </Button>
            </Link>
          )}
          <a href="#how-it-works" onClick={(e) => handleScrollTo(e, "how-it-works")} className="w-full sm:w-auto">
            <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 px-8 text-base font-semibold border-white/10 hover:bg-white/[0.04] text-slate-200 hover:text-white rounded-xl transition-all duration-300 hover:-translate-y-1">
              <Play className="size-4 mr-2 text-indigo-400 fill-indigo-400/20 inline" /> Watch Demo
            </Button>
          </a>
        </div>

        {/* Hero Interactive App Mockup Frame */}
        <div className="relative max-w-5xl mx-auto rounded-2xl border border-white/[0.08] bg-[#0c0c14] p-2 shadow-2xl shadow-indigo-500/5 group">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-purple-500/5 to-pink-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
          
          {/* Top Bar Accent */}
          <div className="h-9 w-full bg-[#11111e] rounded-t-xl border-b border-white/[0.04] px-4 flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="size-3 rounded-full bg-red-500/30" />
              <span className="size-3 rounded-full bg-yellow-500/30" />
              <span className="size-3 rounded-full bg-green-500/30" />
            </div>
            <div className="h-5 px-3 rounded bg-white/[0.02] border border-white/[0.04] text-[10px] text-slate-500 mx-auto w-40 flex items-center justify-center font-mono">
              Social-Flow AI.app/dashboard
            </div>
          </div>

          {/* Interactive Screen Mockup */}
          <div className="bg-[#0e0e18] rounded-b-xl overflow-hidden aspect-[16/10] md:aspect-[16/9] flex items-center justify-center p-6 relative">
            <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
            
            {/* Mock Dashboard Graphics */}
            <div className="w-full h-full flex flex-col gap-6 text-left relative z-10">
              <div className="flex justify-between items-center">
                <div className="space-y-1.5">
                  <div className="h-5 w-32 rounded bg-white/10 animate-pulse" />
                  <div className="h-3 w-48 rounded bg-white/5 animate-pulse" />
                </div>
                <div className="h-8 w-24 rounded bg-indigo-500/20 border border-indigo-500/30" />
              </div>

              {/* Layout splits */}
              <div className="flex-1 grid grid-cols-3 gap-6">
                {/* Left Queue Panel */}
                <div className="col-span-2 rounded-xl bg-white/[0.02] border border-white/[0.04] p-4 flex flex-col gap-4">
                  <div className="flex justify-between">
                    <div className="h-4 w-28 rounded bg-white/10" />
                    <div className="h-4 w-12 rounded bg-white/5" />
                  </div>
                  <div className="flex-1 flex flex-col gap-3">
                    <div className="rounded-lg bg-[#141424] border border-white/[0.04] p-3 flex flex-col gap-2.5">
                      <div className="flex items-center gap-2">
                        <div className="size-6 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] font-bold">X</div>
                        <div className="h-3 w-20 rounded bg-white/10" />
                        <div className="h-3 w-10 rounded bg-white/5 ml-auto" />
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-3 w-full rounded bg-white/[0.06]" />
                        <div className="h-3 w-4/5 rounded bg-white/[0.06]" />
                      </div>
                      <div className="h-3 w-28 rounded bg-indigo-500/20" />
                    </div>

                    <div className="rounded-lg bg-[#141424]/40 border border-white/[0.02] p-3 flex flex-col gap-2.5 opacity-60">
                      <div className="flex items-center gap-2">
                        <div className="size-6 rounded-full bg-pink-500 flex items-center justify-center text-[10px] font-bold">IG</div>
                        <div className="h-3 w-24 rounded bg-white/10" />
                        <div className="h-3 w-10 rounded bg-white/5 ml-auto" />
                      </div>
                      <div className="h-3 w-full rounded bg-white/[0.04]" />
                    </div>
                  </div>
                </div>

                {/* Right Analytics Graph Mock */}
                <div className="col-span-1 rounded-xl bg-white/[0.02] border border-white/[0.04] p-4 flex flex-col gap-4">
                  <div className="h-4 w-24 rounded bg-white/10" />
                  <div className="flex-1 flex items-end gap-2.5 pb-2">
                    <div className="flex-1 h-[20%] rounded bg-slate-800" />
                    <div className="flex-1 h-[40%] rounded bg-slate-700" />
                    <div className="flex-1 h-[35%] rounded bg-slate-800" />
                    <div className="flex-1 h-[65%] rounded bg-purple-500/40" />
                    <div className="flex-1 h-[50%] rounded bg-purple-500/60" />
                    <div className="flex-1 h-[85%] rounded bg-gradient-to-t from-indigo-500 to-purple-500" />
                  </div>
                  <div className="flex justify-between border-t border-white/[0.04] pt-3 text-[10px] text-slate-500">
                    <div className="flex flex-col">
                      <span>Followers</span>
                      <span className="text-white font-bold text-xs mt-0.5">+4,821</span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span>Engagement</span>
                      <span className="text-indigo-400 font-bold text-xs mt-0.5">8.4%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Play Button Overlay */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer">
              <div className="size-16 rounded-full bg-indigo-500 flex items-center justify-center shadow-2xl shadow-indigo-500/50 hover:scale-110 transition-transform duration-300">
                <Play className="size-7 text-white fill-white ml-1" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Platform Logos Marquee */}
      <section className="py-12 border-y border-white/[0.04] bg-[#08080c] overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-6 mb-6 text-center">
          <p className="text-xs uppercase tracking-widest font-semibold text-slate-500">
            Works with all your favorite platforms
          </p>
        </div>
        
        {/* Infinite Loop Scroller */}
        <div className="flex w-full select-none overflow-hidden relative">
          <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#08080c] to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#08080c] to-transparent z-10 pointer-events-none" />

          {/* Scrolling track */}
          <div className="animate-marquee whitespace-nowrap flex gap-12 items-center py-2">
            {/* Double the list to support seamless looping */}
            {[...platforms, ...platforms].map((platform, idx) => (
              <div 
                key={idx} 
                className="inline-flex items-center gap-3 px-5 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.05] hover:border-indigo-500/20 transition-all duration-300 group cursor-pointer"
              >
                <div className={`transition-transform duration-300 group-hover:scale-110 ${platform.iconColor}`}>
                  {platform.svg}
                </div>
                <span className="text-sm font-semibold tracking-wide text-slate-300 group-hover:text-white transition-colors">
                  {platform.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Features Grid Section */}
      <section id="features" className="py-24 md:py-32 max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-xs uppercase tracking-widest font-bold text-indigo-400 mb-3">
            Core capabilities
          </h2>
          <p className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-6">
            Engineered to automate your brand growth
          </p>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Everything you need to craft high-impact social content, schedule automatically at prime times, and auto-engage your community with generative AI.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="bg-[#12121f] border border-white/[0.04] rounded-2xl hover:border-indigo-500/30 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-500/5 group cursor-pointer"
            >
              <CardContent className="p-8 flex flex-col gap-5 h-full">
                <div className="size-12 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center group-hover:bg-indigo-500/10 group-hover:border-indigo-500/20 transition-colors">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-3 group-hover:text-indigo-300 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 5. How It Works Section */}
      <section id="how-it-works" className="py-20 md:py-28 bg-[#08080d] border-y border-white/[0.03] relative">
        <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-xs uppercase tracking-widest font-bold text-indigo-400 mb-3">
              How it works
            </h2>
            <p className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-5">
              Take off in three simple steps
            </p>
            <p className="text-slate-400 text-base sm:text-lg">
              Unlock hands-off automation and watch your engagement fly. We build the bridges, AI drives the cars.
            </p>
          </div>

          {/* Stepper Grid Container */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 relative">
            
            {/* Connector Lines between Steps (Desktop only) */}
            <div className="hidden lg:block absolute top-[52px] left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-indigo-500/30 via-purple-500/30 to-pink-500/10 z-0" />

            {steps.map((step, idx) => (
              <div key={idx} className="flex flex-col items-center lg:items-start text-center lg:text-left relative z-10 group">
                {/* Step Circle */}
                <div className="size-14 rounded-full bg-[#11111c] border-2 border-white/[0.08] group-hover:border-indigo-500/50 flex items-center justify-center text-indigo-400 group-hover:text-indigo-300 font-bold text-lg mb-6 shadow-xl transition-all duration-300 group-hover:scale-105">
                  {step.icon}
                </div>
                
                {/* Number & Title */}
                <div className="flex items-center gap-3 justify-center lg:justify-start mb-3">
                  <span className="text-xs font-mono font-bold text-indigo-500/50 bg-indigo-500/10 px-2 py-0.5 rounded">
                    {step.number}
                  </span>
                  <h3 className="text-xl font-bold text-white group-hover:text-indigo-200 transition-colors">
                    {step.title}
                  </h3>
                </div>
                
                {/* Description */}
                <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 6. Pricing Section */}
      <section id="pricing" className="py-24 md:py-32 max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs uppercase tracking-widest font-bold text-indigo-400 mb-3">
            Pricing plans
          </h2>
          <p className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-6">
            Transparent pricing for any scale
          </p>
          
          {/* Annual Toggle Switch */}
          <div className="inline-flex items-center justify-center gap-3 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] mt-4">
            <button 
              onClick={() => setIsAnnual(false)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                !isAnnual 
                  ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/15" 
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Monthly
            </button>
            <button 
              onClick={() => setIsAnnual(true)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 ${
                isAnnual 
                  ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/15" 
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Annually 
              <span className="bg-emerald-500/20 text-emerald-400 text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-bold">
                -20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">
          
          {/* Card 1: Free */}
          <Card className="bg-[#12121f] border border-white/[0.04] rounded-2xl p-8 flex flex-col justify-between hover:border-white/10 transition-all duration-300">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-300">Free Plan</h3>
                <p className="text-xs text-slate-500 mt-1">For personal accounts and testing</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white">$0</span>
                <span className="text-xs text-slate-500">/mo</span>
              </div>
              <div className="h-px bg-white/[0.06]" />
              <ul className="space-y-3.5 text-sm text-slate-400">
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>3 Platform Accounts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>10 Scheduled Posts / month</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Basic post scheduling</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>AI Assistant (5 drafts / mo)</span>
                </li>
              </ul>
            </div>
            <div className="mt-8">
              <Link href="/sign-up" className="w-full">
                <Button variant="outline" className="w-full h-11 border-white/10 text-slate-300 hover:bg-white/[0.04] rounded-xl font-semibold">
                  Get Started Free
                </Button>
              </Link>
            </div>
          </Card>

          {/* Card 2: Pro (Featured) */}
          <Card className="bg-[#141427] border-2 border-indigo-500 rounded-2xl p-8 flex flex-col justify-between relative shadow-xl shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300">
            <div className="absolute top-0 right-8 -translate-y-1/2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full shadow-lg">
              Most Popular
            </div>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">Pro Professional</h3>
                <p className="text-xs text-indigo-300 mt-1">For active creators and marketers</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white">
                  ${isAnnual ? "15.20" : "19"}
                </span>
                <span className="text-xs text-indigo-300">/mo</span>
              </div>
              <p className="text-[10px] text-indigo-400 font-medium">
                {isAnnual ? "Billed annually ($182.40/yr)" : "Billed monthly"}
              </p>
              <div className="h-px bg-white/[0.08]" />
              <ul className="space-y-3.5 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>10 Platform Accounts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span className="font-medium text-white">Unlimited Scheduled Posts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Smart Queue Optimization</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>AI Writing Assistant (Unlimited)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Auto-Reply AI (50 replies / mo)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Advanced Analytics Dashboard</span>
                </li>
              </ul>
            </div>
            
            <div className="mt-8">
              <Link href="/sign-up" className="w-full">
                <Button className="w-full h-11 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-indigo-500/20 transition-all duration-300">
                  Upgrade to Pro
                </Button>
              </Link>
            </div>
          </Card>

          {/* Card 3: Business */}
          <Card className="bg-[#12121f] border border-white/[0.04] rounded-2xl p-8 flex flex-col justify-between hover:border-white/10 transition-all duration-300">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-300">Business Enterprise</h3>
                <p className="text-xs text-slate-500 mt-1">For brands and agencies</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white">
                  ${isAnnual ? "39.20" : "49"}
                </span>
                <span className="text-xs text-slate-500">/mo</span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">
                {isAnnual ? "Billed annually ($470.40/yr)" : "Billed monthly"}
              </p>
              <div className="h-px bg-white/[0.06]" />
              <ul className="space-y-3.5 text-sm text-slate-400">
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>30 Platform Accounts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Unlimited Scheduled Posts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Multi-User Collaboration (3 slots)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Auto-Reply AI (Unlimited automations)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>Deep Custom Analytics Reports</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>White-label brand exporting</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="size-4 text-indigo-400" />
                  <span>24/7 Priority VIP Support</span>
                </li>
              </ul>
            </div>
            <div className="mt-8">
              <Link href="/sign-up" className="w-full">
                <Button variant="outline" className="w-full h-11 border-white/10 text-slate-300 hover:bg-white/[0.04] rounded-xl font-semibold">
                  Get Business Now
                </Button>
              </Link>
            </div>
          </Card>

        </div>
      </section>

      {/* 7. Testimonials Section */}
      <section id="testimonials" className="py-24 bg-[#08080d] border-y border-white/[0.03] overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs uppercase tracking-widest font-bold text-indigo-400 mb-3">
              Testimonials
            </h2>
            <p className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-6">
              Loved by creators and brands
            </p>
            <p className="text-slate-400 text-base sm:text-lg">
              Here is what marketers, developers, and online business owners are saying about our social pilot.
            </p>
          </div>

          {/* Testimonials Carousel Wrapper */}
          <div className="max-w-5xl mx-auto px-8 relative">
            <Carousel opts={{ align: "start", loop: true }} className="w-full">
              <CarouselContent className="-ml-4">
                {testimonials.map((t, idx) => (
                  <CarouselItem key={idx} className="pl-4 md:basis-1/2 lg:basis-1/2">
                    <div className="p-1 h-full">
                      <Card className="bg-[#11111d] border border-white/[0.04] rounded-2xl h-full flex flex-col justify-between p-8 hover:border-indigo-500/20 transition-all duration-300 select-none">
                        <CardContent className="p-0 space-y-6 flex-1 flex flex-col justify-between">
                          
                          {/* Stars and Quote */}
                          <div className="space-y-4">
                            <div className="flex gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className="size-4 text-yellow-500 fill-yellow-500" />
                              ))}
                            </div>
                            <p className="text-slate-300 text-sm leading-relaxed italic">
                              "{t.quote}"
                            </p>
                          </div>

                          {/* Profile */}
                          <div className="flex items-center gap-3 pt-6 mt-6 border-t border-white/[0.04]">
                            <Avatar size="lg" className="border border-white/10 bg-indigo-900 text-indigo-200">
                              <AvatarImage src={t.avatar} />
                              <AvatarFallback className="font-bold text-xs">{t.initials}</AvatarFallback>
                            </Avatar>
                            <div>
                              <h4 className="text-sm font-bold text-white leading-none mb-1">{t.name}</h4>
                              <p className="text-xs text-slate-500">{t.role}</p>
                            </div>
                          </div>

                        </CardContent>
                      </Card>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              
              {/* Carousel Buttons */}
              <div className="flex justify-end gap-3 mt-6 mr-1">
                <CarouselPrevious className="relative top-0 left-0 translate-y-0 border-white/10 bg-[#11111d] hover:bg-indigo-500/10 text-slate-400 hover:text-white" />
                <CarouselNext className="relative top-0 right-0 translate-y-0 border-white/10 bg-[#11111d] hover:bg-indigo-500/10 text-slate-400 hover:text-white" />
              </div>
            </Carousel>
          </div>

        </div>
      </section>

      {/* 8. FAQ Section */}
      <section id="faq" className="py-24 md:py-32 max-w-4xl mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-xs uppercase tracking-widest font-bold text-indigo-400 mb-3">
            Questions & Answers
          </h2>
          <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-6">
            Frequently Asked Questions
          </p>
          <p className="text-slate-400 text-sm sm:text-base">
            Got queries? We have answers. Find everything you need to know about setting up and automating your post pipeline.
          </p>
        </div>

        {/* ShadCN FAQ Accordion */}
        <Accordion className="w-full space-y-4">
          {faqs.map((faq, idx) => (
            <AccordionItem 
              key={idx} 
              value={`item-${idx}`} 
              className="bg-[#121221] border border-white/[0.04] rounded-xl px-5 py-2 hover:border-white/10 transition-colors"
            >
              <AccordionTrigger className="text-slate-200 hover:text-white font-semibold text-sm sm:text-base py-3">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-slate-400 text-xs sm:text-sm leading-relaxed pb-4">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* 9. CTA Banner Section */}
      <section className="py-16 md:py-24 max-w-7xl mx-auto px-6 relative z-10">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#14142d] to-[#251b3f] border border-white/[0.08] p-12 md:p-16 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-indigo-500/5">
          {/* Subtle cosmic circle overlay */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-indigo-500/10 blur-[100px] pointer-events-none" />

          <div className="space-y-4 relative z-10 text-center md:text-left max-w-2xl">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Ready to take control of your social presence?
            </h2>
            <p className="text-indigo-200 text-sm sm:text-base opacity-80 leading-relaxed">
              Connect your 9 favorite platforms today, draft automated content, and enjoy hassle-free posting. Join hundreds of growing social leaders.
            </p>
          </div>

          <div className="relative z-10 shrink-0">
            {!mounted ? (
              <Link href="/sign-up">
                <Button className="bg-white text-[#111124] hover:bg-slate-100 font-bold text-base h-13 px-8 rounded-xl transition-all duration-300 hover:scale-105 shadow-xl shadow-black/25 flex items-center gap-2">
                  Get Started Free <ArrowRight className="size-5" />
                </Button>
              </Link>
            ) : isSignedIn ? (
              <Link href="/dashboard">
                <Button className="bg-white text-[#111124] hover:bg-slate-100 font-bold text-base h-13 px-8 rounded-xl transition-all duration-300 hover:scale-105 shadow-xl shadow-black/25 flex items-center gap-2">
                  Go to Dashboard <ArrowRight className="size-5" />
                </Button>
              </Link>
            ) : (
              <Link href="/sign-up">
                <Button className="bg-white text-[#111124] hover:bg-slate-100 font-bold text-base h-13 px-8 rounded-xl transition-all duration-300 hover:scale-105 shadow-xl shadow-black/25 flex items-center gap-2">
                  Get Started Free <ArrowRight className="size-5" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 10. Footer Section */}
      <footer className="bg-[#050508] border-t border-white/[0.04] pt-16 pb-12 relative z-10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-12">
          
          {/* Tagline Column */}
          <div className="space-y-4 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="size-7 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center">
                <Sparkles className="size-4 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                Social<span className="text-indigo-400">-Flow AI</span>
              </span>
            </Link>
            <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
              Dribbble-quality social media automation designed to connect, publish, auto-reply, and track growth across 9 distinct social platforms effortlessly.
            </p>
            <div className="flex items-center gap-4 text-slate-500 text-xs">
              <div className="flex items-center gap-1.5 text-indigo-400 font-medium">
                <ShieldCheck className="size-4" /> SECURE OAUTH CONNECTION
              </div>
            </div>
          </div>

          {/* Column 1: Product */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-5">Product</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li><a href="#features" onClick={(e) => handleScrollTo(e, "features")} className="hover:text-slate-300 transition-colors">Features</a></li>
              <li><a href="#pricing" onClick={(e) => handleScrollTo(e, "pricing")} className="hover:text-slate-300 transition-colors">Pricing Options</a></li>
              <li><a href="#how-it-works" onClick={(e) => handleScrollTo(e, "how-it-works")} className="hover:text-slate-300 transition-colors">How It Works</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors flex items-center gap-1">Integrations <span className="text-[9px] bg-indigo-500/20 text-indigo-400 px-1 rounded">9 Total</span></a></li>
            </ul>
          </div>

          {/* Column 2: Company */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-5">Company</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li><a href="#" className="hover:text-slate-300 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors">Blog News</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors">Press Assets</a></li>
            </ul>
          </div>

          {/* Column 3: Legal */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-5">Legal & Security</h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li><a href="#" className="hover:text-slate-300 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors">Security Rules</a></li>
              <li><a href="#" className="hover:text-slate-300 transition-colors">Contact Support</a></li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom copyright */}
        <div className="max-w-7xl mx-auto px-6 border-t border-white/[0.04] pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-slate-600 text-xs">
            &copy; {new Date().getFullYear()} Social-Flow AI Inc. All rights reserved. Made with 💜 for digital leaders.
          </p>

          <div className="flex items-center gap-6 text-slate-500">
            {/* Minimalist social links */}
            <a href="#" className="hover:text-white transition-colors" aria-label="X Profile">
              <svg className="size-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <a href="#" className="hover:text-white transition-colors" aria-label="LinkedIn Profile">
              <svg className="size-4 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
            </a>
            <a href="#" className="hover:text-white transition-colors" aria-label="GitHub Repository">
              <svg className="size-4 fill-current" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
            </a>
          </div>
        </div>

      </footer>

    </div>
  )
}
