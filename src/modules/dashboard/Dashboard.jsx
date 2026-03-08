import { useApp } from '../../context/AppContext'
import { useNavigate } from 'react-router-dom'
import {
    MessageSquare, TrendingUp, Activity, ArrowRight,
    Inbox, Clock, Zap
} from 'lucide-react'

function StatCard({ icon: Icon, label, value, color, sub, onClick }) {
    return (
        <div
            onClick={onClick}
            className={`bg-[#0d1526] border border-[#1e2d45] rounded-2xl p-5 flex items-center gap-4 transition-all duration-200 hover:border-[#2a3d5a] hover:-translate-y-0.5 ${onClick ? 'cursor-pointer hover:shadow-lg hover:shadow-black/20' : ''}`}
        >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
                <Icon className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{label}</p>
                {sub && <p className="text-[10px] text-[#25d366] mt-0.5">{sub}</p>}
            </div>
            {onClick && <ArrowRight className="w-4 h-4 text-slate-600 flex-shrink-0" />}
        </div>
    )
}

export default function Dashboard() {
    const { conversations, loading } = useApp()
    const navigate = useNavigate()

    const unread = (conversations ?? []).filter(c => (c.unreadCount || 0) > 0).length

    const stats = [
        {
            icon: MessageSquare,
            label: 'Total Conversations',
            value: (conversations ?? []).length,
            color: 'bg-[#25d366]/80',
            sub: 'All time',
            onClick: () => navigate('/chats'),
        },
        {
            icon: Inbox,
            label: 'Unread Messages',
            value: unread,
            color: 'bg-violet-600',
            sub: unread > 0 ? 'Needs attention' : 'All caught up!',
            onClick: () => navigate('/chats'),
        },
        {
            icon: Clock,
            label: 'Last Activity',
            value: conversations?.[0]
                ? new Date(conversations[0].updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '—',
            color: 'bg-sky-600',
            sub: 'Most recent chat',
        },
        {
            icon: Zap,
            label: 'Realtime Sync',
            value: 'LIVE',
            color: 'bg-gradient-to-br from-[#25d366] to-[#128c7e]',
            sub: 'Convex powered',
        },
    ]

    return (
        <div className="p-8">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-2 mb-1">
                    <Activity className="w-5 h-5 text-[#25d366]" />
                    <span className="text-xs font-semibold text-[#25d366] uppercase tracking-widest">Live Analytics</span>
                </div>
                <h2 className="text-3xl font-bold text-white">Dashboard</h2>
                <p className="text-slate-400 text-sm mt-1">Real-time overview of your WhatsApp live chat</p>
            </div>

            {/* Stats */}
            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="bg-[#0d1526] border border-[#1e2d45] rounded-2xl p-5 h-24 animate-pulse" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {stats.map(s => <StatCard key={s.label} {...s} />)}
                </div>
            )}

            {/* Recent conversations */}
            <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-[#25d366]" />
                        Recent Conversations
                    </h3>
                    <button
                        type="button"
                        onClick={() => navigate('/chats')}
                        className="flex items-center gap-1.5 text-xs text-[#25d366] hover:text-white transition-colors"
                    >
                        View all <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                </div>

                <div className="bg-[#0d1526] border border-[#1e2d45] rounded-2xl overflow-hidden">
                    {(conversations ?? []).length === 0 ? (
                        <div className="p-12 text-center text-slate-500">
                            <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p className="text-sm font-medium">No conversations yet</p>
                            <p className="text-xs mt-1 text-slate-600">Incoming WhatsApp messages will appear here automatically</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-[#1e2d45]">
                            {(conversations ?? []).slice(0, 8).map(conv => {
                                const name = conv.contactName || conv.phone
                                const hue = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % 360
                                const time = new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                return (
                                    <div
                                        key={conv._id}
                                        onClick={() => navigate('/chats')}
                                        className="flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors cursor-pointer"
                                    >
                                        <div
                                            className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                                            style={{ background: `hsl(${hue}, 60%, 35%)` }}
                                        >
                                            {name[0].toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-white truncate">{name}</p>
                                            <p className="text-xs text-slate-500 truncate">{conv.lastMessage || 'No messages'}</p>
                                        </div>
                                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                            <span className="text-[10px] text-slate-500">{time}</span>
                                            {conv.unreadCount > 0 && (
                                                <span className="w-4 h-4 rounded-full bg-[#25d366] text-[9px] font-bold text-white flex items-center justify-center">
                                                    {conv.unreadCount}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
