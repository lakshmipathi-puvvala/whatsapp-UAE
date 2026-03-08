import { useState, useRef, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useUser, useClerk } from '@clerk/react'
import {
    LayoutDashboard, MessageSquare, Users, Megaphone,
    Zap, ChevronRight, LogOut, User, Mail,
    ChevronUp, Shield, Wifi, Settings, Bot
} from 'lucide-react'

const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/chats', icon: MessageSquare, label: 'Inbox' },
    { to: '/contacts', icon: Users, label: 'Contacts' },
    { to: '/ai-agent', icon: Bot, label: 'AI Agent' },
    { to: '/campaigns', icon: Megaphone, label: 'Campaigns' },
    // Settings moved to profile popup
]

// ─── Profile Popup Card ───────────────────────────────────────────────────────
function ProfilePopup({ user, onSignOut, onClose, onSettings }) {
    return (
        <div className="absolute bottom-full left-0 right-0 mb-2 mx-3">
            <div className="bg-[#111c30] border border-[#1e2d45] rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-2 duration-200">

                {/* Top banner + avatar */}
                <div className="relative bg-gradient-to-br from-[#25d366]/20 to-[#128c7e]/10 px-5 pt-5 pb-4">
                    <div className="flex items-start gap-4">
                        {/* Avatar */}
                        <div className="relative flex-shrink-0">
                            {user?.imageUrl ? (
                                <img
                                    src={user.imageUrl}
                                    alt={user.fullName}
                                    className="w-14 h-14 rounded-2xl ring-2 ring-[#25d366]/40 object-cover"
                                />
                            ) : (
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center text-xl font-bold text-white ring-2 ring-[#25d366]/40">
                                    {(user?.fullName || user?.firstName || 'U')[0].toUpperCase()}
                                </div>
                            )}
                            {/* Online indicator */}
                            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#25d366] border-2 border-[#111c30]" />
                        </div>

                        {/* Name + role */}
                        <div className="flex-1 min-w-0 pt-1">
                            <p className="font-bold text-white text-sm truncate">
                                {user?.fullName || user?.firstName || 'My Account'}
                            </p>
                            <div className="flex items-center gap-1 mt-1">
                                <Shield className="w-3 h-3 text-[#25d366]" />
                                <span className="text-[11px] text-[#25d366] font-medium">Admin</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Details */}
                <div className="px-4 py-3 space-y-2.5 border-b border-[#1e2d45]">
                    {/* Email */}
                    <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                            <Mail className="w-3.5 h-3.5 text-blue-400" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Email</p>
                            <p className="text-xs text-slate-300 truncate">
                                {user?.primaryEmailAddress?.emailAddress || '—'}
                            </p>
                        </div>
                    </div>

                    {/* User ID */}
                    <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                            <User className="w-3.5 h-3.5 text-violet-400" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 uppercase tracking-wider">User ID</p>
                            <p className="text-xs text-slate-400 truncate font-mono">
                                {user?.id?.slice(0, 22)}...
                            </p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="px-3 py-3 space-y-1">
                    {/* WhatsApp Settings */}
                    <button
                        id="profile-settings-btn"
                        onClick={onSettings}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-300 hover:bg-[#1e2d45] transition-all duration-200 group"
                    >
                        <Wifi className="w-4 h-4 text-[#25d366] group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-medium">WhatsApp Connection</span>
                    </button>

                    {/* Sign Out */}
                    <button
                        id="profile-sign-out-btn"
                        onClick={onSignOut}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-red-400 hover:bg-red-500/10 transition-all duration-200 group"
                    >
                        <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-medium">Sign Out</span>
                    </button>
                </div>
            </div>

            {/* Arrow pointer */}
            <div className="absolute bottom-0 left-8 translate-y-full w-3 h-3 -mt-1">
                <div className="w-3 h-3 bg-[#1e2d45] rotate-45 translate-y-[-50%]" />
            </div>
        </div>
    )
}

// ─── Main Sidebar ─────────────────────────────────────────────────────────────
export default function Sidebar() {
    const { user } = useUser()
    const { signOut } = useClerk()
    const navigate = useNavigate()
    const [showProfile, setShowProfile] = useState(false)
    const profileRef = useRef(null)

    // Close on outside click
    useEffect(() => {
        function handler(e) {
            if (profileRef.current && !profileRef.current.contains(e.target)) {
                setShowProfile(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    function handleSignOut() {
        setShowProfile(false)
        signOut({ redirectUrl: '/' })
    }

    function handleSettings() {
        setShowProfile(false)
        navigate('/settings')
    }

    return (
        <aside className="fixed left-0 top-0 h-full w-64 bg-[#0d1526] border-r border-[#1e2d45] flex flex-col z-50">
            {/* Logo */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-[#1e2d45]">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#25d366] to-[#128c7e] flex items-center justify-center shadow-lg shadow-green-900/30">
                    <Zap className="w-5 h-5 text-white" />
                </div>
                <div>
                    <h1 className="text-base font-bold text-white leading-tight">WhatsApp UAE</h1>
                    <p className="text-[10px] text-[#25d366] font-medium tracking-wide uppercase">Automation</p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navItems.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${isActive
                                ? 'bg-[#25d366]/15 text-[#25d366] shadow-sm'
                                : 'text-slate-400 hover:bg-white/5 hover:text-white'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <Icon className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${isActive ? '' : 'group-hover:scale-110'}`} />
                                <span className="flex-1 text-sm font-medium">{label}</span>
                                {isActive && <ChevronRight className="w-4 h-4 opacity-60" />}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Footer — Profile trigger */}
            <div className="relative border-t border-[#1e2d45]" ref={profileRef}>

                {/* Profile popup */}
                {showProfile && (
                    <ProfilePopup
                        user={user}
                        onSignOut={handleSignOut}
                        onSettings={handleSettings}
                        onClose={() => setShowProfile(false)}
                    />
                )}

                {/* Clickable profile row */}
                <button
                    id="profile-trigger-btn"
                    onClick={() => setShowProfile(v => !v)}
                    className="w-full flex items-center gap-3 px-4 py-4 hover:bg-white/5 transition-colors group"
                >
                    {/* Avatar */}
                    {user?.imageUrl ? (
                        <img
                            src={user.imageUrl}
                            alt={user?.fullName || ''}
                            className="w-8 h-8 rounded-full ring-2 ring-[#25d366]/30 flex-shrink-0 object-cover"
                        />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                            {(user?.fullName || user?.firstName || 'U')[0]?.toUpperCase()}
                        </div>
                    )}

                    {/* Name + email */}
                    <div className="flex-1 min-w-0 text-left">
                        <p className="text-xs font-semibold text-white truncate">
                            {user?.fullName || user?.firstName || 'My Account'}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                            {user?.primaryEmailAddress?.emailAddress || ''}
                        </p>
                    </div>

                    {/* Up/down chevron */}
                    <ChevronUp className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 flex-shrink-0 ${showProfile ? '' : 'rotate-180'}`} />
                </button>
            </div>
        </aside>
    )
}
