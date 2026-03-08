import { useState } from 'react'
import { SignIn } from '@clerk/react'
import {
    MessageSquare, Zap, Bot, BarChart3, Shield, Users,
    ChevronRight, Star, CheckCircle, Globe, ArrowRight, X
} from 'lucide-react'

// ─── Sign-In Modal ────────────────────────────────────────────────────────────
function SignInModal({ onClose }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

            {/* Modal */}
            <div
                className="relative z-10 w-full max-w-md"
                onClick={e => e.stopPropagation()}
            >
                <button
                    onClick={onClose}
                    className="absolute -top-4 -right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white z-20 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>

                <SignIn
                    appearance={{
                        elements: {
                            rootBox: 'w-full',
                            card: 'bg-[#0d1526] border border-[#1e2d45] shadow-2xl rounded-2xl',
                            headerTitle: 'text-white',
                            headerSubtitle: 'text-slate-400',
                            socialButtonsBlockButton: 'bg-[#1e2d45] border border-[#263a57] text-white hover:bg-[#263a57]',
                            dividerLine: 'bg-[#1e2d45]',
                            dividerText: 'text-slate-600',
                            formFieldLabel: 'text-slate-400',
                            formFieldInput: 'bg-[#0a0f1e] border-[#1e2d45] text-white focus:border-[#25d366]',
                            formButtonPrimary: 'bg-[#25d366] hover:bg-[#22c55e] text-white font-semibold',
                            footerActionLink: 'text-[#25d366] hover:text-[#22c55e]',
                            identityPreviewText: 'text-white',
                            identityPreviewEditButton: 'text-[#25d366]',
                        },
                    }}
                />
            </div>
        </div>
    )
}

// ─── Feature Card ─────────────────────────────────────────────────────────────
function FeatureCard({ icon: Icon, title, desc, color, delay = 0 }) {
    return (
        <div
            className="group p-6 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:-translate-y-1"
            style={{ animationDelay: `${delay}ms` }}
        >
            <div
                className="w-11 h-11 rounded-xl flex items-center justify-center mb-4 shadow-lg"
                style={{ background: color + '22', border: `1px solid ${color}44` }}
            >
                <Icon className="w-5 h-5" style={{ color }} />
            </div>
            <h3 className="text-white font-semibold text-base mb-2">{title}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
        </div>
    )
}

// ─── Stat Badge ───────────────────────────────────────────────────────────────
function Stat({ value, label }) {
    return (
        <div className="text-center">
            <p className="text-3xl font-bold text-white mb-1">{value}</p>
            <p className="text-slate-500 text-sm">{label}</p>
        </div>
    )
}

// ─── Landing Page ─────────────────────────────────────────────────────────────
export default function LandingPage() {
    const [showSignIn, setShowSignIn] = useState(false)

    return (
        <div className="min-h-screen bg-[#050a15] text-white overflow-x-hidden">

            {/* ── NAVBAR ─────────────────────────────────────────── */}
            <nav className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 md:px-12 py-4 backdrop-blur-md border-b border-white/5"
                style={{ background: 'rgba(5,10,21,0.85)' }}>
                {/* Logo */}
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#25d366] to-[#128c7e] flex items-center justify-center shadow-lg shadow-green-900/40">
                        <Zap className="w-5 h-5 text-white" />
                    </div>
                    <span className="font-bold text-lg tracking-tight">WhatsApp UAE</span>
                </div>

                {/* Nav Links */}
                <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
                    <a href="#features" className="hover:text-white transition-colors">Features</a>
                    <a href="#how" className="hover:text-white transition-colors">How it works</a>
                    <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
                </div>

                {/* CTA */}
                <div className="flex items-center gap-3">
                    <button
                        id="nav-signin-btn"
                        onClick={() => setShowSignIn(true)}
                        className="text-sm text-slate-300 hover:text-white transition-colors hidden md:block"
                    >
                        Log in
                    </button>
                    <button
                        id="nav-get-started-btn"
                        onClick={() => setShowSignIn(true)}
                        className="px-4 py-2 rounded-xl bg-[#25d366] hover:bg-[#22c55e] text-white text-sm font-semibold transition-all shadow-lg shadow-green-900/30 hover:shadow-green-900/50 hover:-translate-y-0.5"
                    >
                        Get started
                    </button>
                </div>
            </nav>

            {/* ── HERO ───────────────────────────────────────────── */}
            <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-24 pb-16">

                {/* Background radial gradients */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-20"
                        style={{ background: 'radial-gradient(circle, #25d366 0%, transparent 70%)' }} />
                    <div className="absolute top-1/3 left-1/4 w-80 h-80 rounded-full opacity-10"
                        style={{ background: 'radial-gradient(circle, #128c7e 0%, transparent 70%)' }} />
                    <div className="absolute top-1/2 right-1/4 w-64 h-64 rounded-full opacity-10"
                        style={{ background: 'radial-gradient(circle, #8b5cf6 0%, transparent 70%)' }} />
                </div>

                {/* Badge */}
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#25d366]/30 bg-[#25d366]/10 text-[#25d366] text-xs font-medium mb-8">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-pulse" />
                    AI-Powered WhatsApp Automation Platform
                </div>

                {/* Headline */}
                <h1 className="text-5xl md:text-7xl font-black leading-none tracking-tight mb-6 max-w-4xl">
                    WhatsApp,{' '}
                    <span className="relative">
                        <span className="bg-gradient-to-r from-[#25d366] to-[#128c7e] bg-clip-text text-transparent">
                            supercharged
                        </span>
                    </span>
                    <br />with AI
                </h1>

                {/* Subheadline */}
                <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-10">
                    Manage all your WhatsApp Business conversations in one dashboard.
                    Auto-reply with Gemini AI, run campaigns, and grow your business — 24/7.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
                    <button
                        id="hero-get-started-btn"
                        onClick={() => setShowSignIn(true)}
                        className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-[#25d366] hover:bg-[#22c55e] text-white font-bold text-base transition-all shadow-2xl shadow-green-900/40 hover:shadow-green-900/60 hover:-translate-y-1 group"
                    >
                        Get Started Free
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button
                        id="hero-signin-btn"
                        onClick={() => setShowSignIn(true)}
                        className="flex items-center gap-2 px-8 py-4 rounded-2xl border border-white/10 hover:border-white/30 text-slate-300 hover:text-white font-medium text-base transition-all hover:-translate-y-1"
                    >
                        Sign in →
                    </button>
                </div>

                {/* Trust badges */}
                <div className="flex items-center gap-6 text-xs text-slate-600">
                    {['No credit card required', 'Setup in 5 minutes', 'GDPR compliant'].map((t, i) => (
                        <span key={i} className="flex items-center gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5 text-[#25d366]" /> {t}
                        </span>
                    ))}
                </div>

                {/* Dashboard preview mockup */}
                <div className="mt-20 relative w-full max-w-5xl mx-auto">
                    <div className="absolute -inset-4 bg-gradient-to-b from-[#25d366]/10 to-transparent rounded-3xl blur-xl" />
                    <div className="relative bg-[#0d1526] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                        {/* Fake browser bar */}
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-[#080e1a]">
                            <div className="w-3 h-3 rounded-full bg-red-500/60" />
                            <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                            <div className="w-3 h-3 rounded-full bg-green-500/60" />
                            <div className="flex-1 mx-4 h-5 bg-white/5 rounded-md flex items-center justify-center">
                                <span className="text-[10px] text-slate-600">app.whatsappuae.com</span>
                            </div>
                        </div>
                        {/* Fake dashboard */}
                        <div className="flex h-56">
                            {/* Sidebar mock */}
                            <div className="w-16 bg-[#0a1020] border-r border-white/5 flex flex-col items-center py-4 gap-3">
                                {[MessageSquare, Users, Bot, BarChart3].map((Icon, i) => (
                                    <div key={i} className={`w-9 h-9 rounded-xl flex items-center justify-center ${i === 0 ? 'bg-[#25d366]/20 text-[#25d366]' : 'text-slate-600'}`}>
                                        <Icon className="w-4 h-4" />
                                    </div>
                                ))}
                            </div>
                            {/* Chat list mock */}
                            <div className="w-48 border-r border-white/5 p-3 space-y-2">
                                {['Ahmed Al-R...', 'Fatima K...', 'Emirates...', 'Dubai Shop...'].map((n, i) => (
                                    <div key={i} className={`flex items-center gap-2 p-2 rounded-xl ${i === 0 ? 'bg-[#25d366]/10' : ''}`}>
                                        <div className="w-7 h-7 rounded-full flex-shrink-0" style={{ background: `hsl(${i * 60 + 120}, 45%, 40%)` }} />
                                        <div>
                                            <div className="h-2 bg-white/20 rounded w-16 mb-1" />
                                            <div className="h-1.5 bg-white/10 rounded w-12" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {/* Chat window mock */}
                            <div className="flex-1 flex flex-col">
                                <div className="h-9 border-b border-white/5 flex items-center px-4 gap-2">
                                    <div className="w-6 h-6 rounded-full bg-green-700/60" />
                                    <div className="h-2 bg-white/20 rounded w-20" />
                                    <div className="ml-auto flex items-center gap-1 text-[10px] text-[#25d366]">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-pulse" />AI ON
                                    </div>
                                </div>
                                <div className="flex-1 p-4 space-y-2" style={{ background: '#efeae2' }}>
                                    <div className="flex justify-start"><div className="bg-white text-gray-800 text-[10px] px-3 py-1.5 rounded-xl rounded-tl-none max-w-[60%]">Hi! Do you deliver to Dubai?</div></div>
                                    <div className="flex justify-end"><div className="text-[10px] px-3 py-1.5 rounded-xl rounded-tr-none max-w-[60%]" style={{ background: '#d9fdd3', color: '#111' }}>Yes! We deliver across all UAE. 🚀 Shipping takes 1-2 days.</div></div>
                                    <div className="flex items-center gap-1 justify-end mr-2"><Bot className="w-2.5 h-2.5 text-violet-400" /><span className="text-[9px] text-violet-400">AI reply</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── STATS ──────────────────────────────────────────── */}
            <section className="py-16 border-y border-white/5">
                <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
                    <Stat value="24/7" label="AI Auto-Reply" />
                    <Stat value="< 1s" label="Response Time" />
                    <Stat value="100%" label="Message Delivery" />
                    <Stat value="∞" label="Conversations" />
                </div>
            </section>

            {/* ── FEATURES ───────────────────────────────────────── */}
            <section id="features" className="py-24 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <p className="text-[#25d366] text-sm font-semibold uppercase tracking-widest mb-3">Everything you need</p>
                        <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">Your WhatsApp,<br />on autopilot</h2>
                        <p className="text-slate-400 text-lg max-w-xl mx-auto">All the tools to manage, automate, and grow your WhatsApp Business in one place.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FeatureCard icon={Bot} title="Gemini AI Agent" color="#8b5cf6" delay={0}
                            desc="Powered by Google Gemini. Set your custom instructions and let AI handle customer queries 24/7 automatically." />
                        <FeatureCard icon={MessageSquare} title="Live Chat Inbox" color="#25d366" delay={50}
                            desc="All your WhatsApp conversations in one real-time dashboard. Reply instantly, see who's online, manage everything." />
                        <FeatureCard icon={Zap} title="Instant Webhooks" color="#f59e0b" delay={100}
                            desc="Messages arrive in milliseconds via Meta Cloud API webhooks. No polling, no delays — true real-time." />
                        <FeatureCard icon={Users} title="Contact Management" color="#3b82f6" delay={150}
                            desc="Store, search, and organize all your customer contacts. See full conversation history per contact." />
                        <FeatureCard icon={BarChart3} title="Campaign Broadcasts" color="#ec4899" delay={200}
                            desc="Send bulk WhatsApp messages to your contact list. Perfect for promotions, updates, and announcements." />
                        <FeatureCard icon={Shield} title="Secure & Private" color="#14b8a6" delay={250}
                            desc="Built on Convex with end-to-end security. Your access tokens are server-side only, never exposed." />
                    </div>
                </div>
            </section>

            {/* ── HOW IT WORKS ───────────────────────────────────── */}
            <section id="how" className="py-24 px-6 relative">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-5"
                        style={{ background: 'radial-gradient(circle, #25d366, transparent 70%)' }} />
                </div>
                <div className="max-w-3xl mx-auto relative">
                    <div className="text-center mb-16">
                        <p className="text-[#25d366] text-sm font-semibold uppercase tracking-widest mb-3">How it works</p>
                        <h2 className="text-4xl font-black tracking-tight">Up and running in minutes</h2>
                    </div>
                    <div className="space-y-6">
                        {[
                            { step: '01', title: 'Connect your Meta account', desc: 'Paste your Phone Number ID and Access Token from Meta Developer Console. Click "Test & Connect" — done.' },
                            { step: '02', title: 'Configure your AI Agent', desc: 'Add your Gemini API key (free from Google AI Studio). Write your system prompt — how you want the AI to behave.' },
                            { step: '03', title: 'Toggle ON and go live', desc: 'Flip the switch. Every incoming WhatsApp message now gets an instant, intelligent AI reply automatically.' },
                        ].map(({ step, title, desc }) => (
                            <div key={step} className="flex gap-6 p-6 rounded-2xl border border-white/5 bg-white/3 hover:bg-white/5 transition-colors">
                                <div className="text-4xl font-black text-white/10 flex-shrink-0 w-12">{step}</div>
                                <div>
                                    <h3 className="text-white font-bold mb-1">{title}</h3>
                                    <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── BOTTOM CTA ─────────────────────────────────────── */}
            <section className="py-24 px-6">
                <div className="max-w-2xl mx-auto text-center">
                    <div className="relative p-12 rounded-3xl border border-[#25d366]/20 overflow-hidden"
                        style={{ background: 'linear-gradient(135deg, rgba(37,211,102,0.08), rgba(18,140,126,0.05))' }}>
                        <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full opacity-20"
                                style={{ background: 'radial-gradient(circle, #25d366, transparent)' }} />
                        </div>
                        <div className="relative">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#25d366] to-[#128c7e] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-green-900/40">
                                <Zap className="w-8 h-8 text-white" />
                            </div>
                            <h2 className="text-4xl font-black mb-4">Start automating today</h2>
                            <p className="text-slate-400 mb-8">Join businesses using WhatsApp UAE to automate customer support and grow revenue.</p>
                            <button
                                id="bottom-cta-btn"
                                onClick={() => setShowSignIn(true)}
                                className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-[#25d366] hover:bg-[#22c55e] text-white font-bold text-base transition-all shadow-2xl shadow-green-900/40 hover:shadow-green-900/60 hover:-translate-y-1 group"
                            >
                                Get Started — it's free
                                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── FOOTER ─────────────────────────────────────────── */}
            <footer className="border-t border-white/5 py-8 px-6">
                <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#25d366] to-[#128c7e] flex items-center justify-center">
                            <Zap className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-bold text-sm">WhatsApp UAE</span>
                    </div>
                    <p className="text-slate-600 text-xs">© 2026 WhatsApp UAE. Built with Convex + Meta Cloud API.</p>
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                        <Globe className="w-3.5 h-3.5" /> UAE & India
                    </div>
                </div>
            </footer>

            {/* ── SIGN-IN MODAL ──────────────────────────────────── */}
            {showSignIn && <SignInModal onClose={() => setShowSignIn(false)} />}
        </div>
    )
}
