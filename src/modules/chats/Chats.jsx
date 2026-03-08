import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useAction } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useApp } from '../../context/AppContext'
import {
    Send, MessageSquare, Phone, Video,
    CheckCheck, Check, AlertCircle, Search, X,
    Smile, Paperclip, Mic
} from 'lucide-react'

// ─── Status ticks (WhatsApp style) ───────────────────────────────────────────
function StatusTick({ status }) {
    if (status === 'read') return <CheckCheck className="w-3.5 h-3.5" style={{ color: '#53bdeb' }} />
    if (status === 'delivered') return <CheckCheck className="w-3.5 h-3.5 text-[#667781]" />
    if (status === 'sent') return <Check className="w-3.5 h-3.5 text-[#667781]" />
    if (status === 'failed') return <AlertCircle className="w-3.5 h-3.5 text-red-400" />
    return null
}

// ─── Message bubble (WhatsApp style) ─────────────────────────────────────────
function MessageBubble({ msg, prevMsg }) {
    const isOut = msg.direction === 'outbound'
    const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    // Show tail only when previous message is from a different direction
    const showTail = !prevMsg || prevMsg.direction !== msg.direction

    return (
        <div className={`flex ${isOut ? 'justify-end' : 'justify-start'} px-4 mb-0.5`}>
            <div
                className={`
                    relative max-w-[65%] px-3 pt-2 pb-1.5
                    ${isOut
                        ? 'bg-[#d9fdd3] rounded-tl-2xl rounded-tr-sm rounded-bl-2xl rounded-br-2xl'
                        : 'bg-white rounded-tl-sm rounded-tr-2xl rounded-bl-2xl rounded-br-2xl'
                    }
                    ${showTail ? 'shadow-sm' : ''}
                `}
                style={{ minWidth: '60px' }}
            >
                {/* Tail */}
                {showTail && (
                    <div
                        className={`absolute top-0 w-2 h-3 ${isOut ? '-right-[7px]' : '-left-[7px]'}`}
                        style={{
                            backgroundImage: isOut
                                ? `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 13'%3E%3Cpath opacity='.13' d='M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z'/%3E%3Cpath fill='%23d9fdd3' d='M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z'/%3E%3C/svg%3E")`
                                : `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 13'%3E%3Cpath opacity='.13' d='M1.533 3.568 8 12.193V1H2.812C1.042 1 .474 2.156 1.533 3.568z'/%3E%3Cpath fill='white' d='M1.533 2.568 8 11.193V0H2.812C1.042 0 .474 1.156 1.533 2.568z'/%3E%3C/svg%3E")`,
                            backgroundRepeat: 'no-repeat',
                        }}
                    />
                )}

                {/* Message text */}
                <p className="text-[#111b21] text-sm leading-relaxed break-words pr-10">
                    {msg.message}
                </p>

                {/* Time + ticks */}
                <div className="flex items-center justify-end gap-0.5 mt-0.5 -mb-0.5">
                    <span className="text-[11px] text-[#667781] select-none">{time}</span>
                    {isOut && <StatusTick status={msg.status} />}
                </div>
            </div>
        </div>
    )
}

// ─── Date pill (WhatsApp style) ───────────────────────────────────────────────
function DatePill({ date }) {
    const today = new Date()
    const d = new Date(date)
    const isToday = today.toDateString() === d.toDateString()
    const isYesterday = new Date(today - 86400000).toDateString() === d.toDateString()
    const label = isToday ? 'Today'
        : isYesterday ? 'Yesterday'
            : d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })

    return (
        <div className="flex justify-center my-4 px-4">
            <span className="bg-white text-[#54656f] text-[11px] font-medium px-3 py-1 rounded-full shadow-sm">
                {label}
            </span>
        </div>
    )
}

// ─── Conversation list item ───────────────────────────────────────────────────
function ConvItem({ conv, selected, onClick }) {
    const name = conv.contactName || conv.phone
    const initial = name[0].toUpperCase()
    const hue = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % 360
    const time = new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    return (
        <button
            type="button"
            onClick={onClick}
            id={`conv-${conv._id}`}
            className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left relative
                ${selected ? 'bg-[#f0f2f5]' : 'hover:bg-[#f5f6f6]'}
            `}
        >
            {/* Divider */}
            <div className="absolute bottom-0 right-0 left-[72px] h-px bg-[#e9edef]" />

            {/* Avatar */}
            <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
                style={{ background: `hsl(${hue}, 45%, 48%)` }}
            >
                {initial}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                    <p className="text-[#111b21] font-medium text-[15px] truncate">{name}</p>
                    <span className={`text-[12px] flex-shrink-0 ml-1 ${conv.unreadCount > 0 && !selected ? 'text-[#25d366]' : 'text-[#667781]'}`}>
                        {time}
                    </span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                    <p className="text-[#667781] text-[13px] truncate flex-1">{conv.lastMessage || ''}</p>
                    {conv.unreadCount > 0 && !selected && (
                        <span className="ml-2 w-5 h-5 rounded-full bg-[#25d366] text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                            {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                        </span>
                    )}
                </div>
            </div>
        </button>
    )
}

// ─── Main Chats page ──────────────────────────────────────────────────────────
export default function Chats() {
    const { conversations, userId } = useApp()
    const [selected, setSelected] = useState(null)
    const [input, setInput] = useState('')
    const [sending, setSending] = useState(false)
    const [search, setSearch] = useState('')
    const bottomRef = useRef(null)
    const inputRef = useRef(null)

    const messages = useQuery(
        api.messages.listByConversation,
        selected ? { conversationId: selected._id } : 'skip'
    ) ?? []

    const markRead = useMutation(api.conversations.markRead)
    const sendMessage = useAction(api.messages.sendMessage)

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    useEffect(() => {
        if (selected?._id) {
            markRead({ id: selected._id })
            inputRef.current?.focus()
        }
    }, [selected?._id])

    // Group messages by date
    function buildItems(msgs) {
        const items = []
        let lastDate = null
        for (let i = 0; i < msgs.length; i++) {
            const d = new Date(msgs[i].createdAt).toDateString()
            if (d !== lastDate) {
                items.push({ type: 'date', date: msgs[i].createdAt, key: `d-${msgs[i].createdAt}` })
                lastDate = d
            }
            items.push({ type: 'msg', msg: msgs[i], prev: msgs[i - 1] || null, key: msgs[i]._id })
        }
        return items
    }

    async function handleSend(e) {
        e?.preventDefault()
        if (!input.trim() || !selected || sending) return
        const text = input.trim()
        setInput('')
        setSending(true)
        try {
            await sendMessage({ userId, phone: selected.phone, message: text })
        } catch (err) {
            console.error('Send failed:', err)
            setInput(text)
        } finally {
            setSending(false)
            inputRef.current?.focus()
        }
    }

    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const filtered = (conversations ?? []).filter(c => {
        if (!search) return true
        const s = search.toLowerCase()
        return (c.contactName || '').toLowerCase().includes(s) || c.phone.includes(s)
    })

    const items = buildItems(messages)
    const selName = selected ? (selected.contactName || selected.phone) : ''
    const selHue = selName ? [...selName].reduce((s, c) => s + c.charCodeAt(0), 0) % 360 : 0

    return (
        <div className="flex h-screen" style={{ background: '#111b21' }}>

            {/* ── LEFT PANEL ─────────────────────────────────── */}
            <div className="w-[380px] flex-shrink-0 flex flex-col" style={{ background: '#fff', borderRight: '1px solid #e9edef' }}>

                {/* Header */}
                <div className="px-4 py-3 flex items-center justify-between flex-shrink-0" style={{ background: '#f0f2f5' }}>
                    <h2 className="text-[#111b21] font-semibold text-[17px]">Chats</h2>
                    <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#25d366] animate-pulse" />
                        <span className="text-[11px] text-[#25d366] font-medium">Live</span>
                    </div>
                </div>

                {/* Search */}
                <div className="px-3 py-2 flex-shrink-0" style={{ background: '#fff' }}>
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" />
                        <input
                            id="conv-search"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search or start new chat"
                            className="w-full pl-9 pr-8 py-2 rounded-xl text-sm text-[#111b21] placeholder-[#8696a0] focus:outline-none"
                            style={{ background: '#f0f2f5' }}
                        />
                        {search && (
                            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8696a0] hover:text-[#3b4a54]">
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Conversation list */}
                <div className="flex-1 overflow-y-auto">
                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center p-8">
                            <MessageSquare className="w-10 h-10 mb-3" style={{ color: '#8696a0' }} />
                            <p className="text-sm font-medium text-[#54656f]">No conversations</p>
                            <p className="text-xs text-[#8696a0] mt-1">
                                {search ? 'No matches found' : 'Waiting for incoming messages'}
                            </p>
                        </div>
                    ) : (
                        filtered.map(conv => (
                            <ConvItem
                                key={conv._id}
                                conv={conv}
                                selected={selected?._id === conv._id}
                                onClick={() => setSelected(conv)}
                            />
                        ))
                    )}
                </div>
            </div>

            {/* ── RIGHT: CHAT WINDOW ─────────────────────────── */}
            {selected ? (
                <div className="flex-1 flex flex-col min-w-0">

                    {/* Chat Header */}
                    <div
                        className="px-4 py-2.5 flex items-center gap-3 flex-shrink-0"
                        style={{ background: '#f0f2f5', borderBottom: '1px solid #e9edef' }}
                    >
                        {/* Avatar */}
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0"
                            style={{ background: `hsl(${selHue}, 45%, 48%)` }}
                        >
                            {selName[0]?.toUpperCase()}
                        </div>

                        {/* Name + phone */}
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-[#111b21] text-[15px] truncate leading-tight">{selName}</p>
                            <p className="text-[13px] text-[#667781] truncate">{selected.phone}</p>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-4">
                            <button className="text-[#54656f] hover:text-[#111b21] transition-colors">
                                <Video className="w-5 h-5" />
                            </button>
                            <button className="text-[#54656f] hover:text-[#111b21] transition-colors">
                                <Phone className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Messages area — WhatsApp wallpaper background */}
                    <div
                        className="flex-1 overflow-y-auto py-3"
                        style={{
                            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect width='400' height='400' fill='%23efeae2'/%3E%3Cg opacity='0.04'%3E%3Ccircle cx='50' cy='50' r='30' fill='%23075e54'/%3E%3Ccircle cx='150' cy='120' r='20' fill='%23075e54'/%3E%3Ccircle cx='300' cy='80' r='25' fill='%23075e54'/%3E%3Ccircle cx='350' cy='200' r='35' fill='%23075e54'/%3E%3Ccircle cx='100' cy='300' r='28' fill='%23075e54'/%3E%3Ccircle cx='250' cy='350' r='22' fill='%23075e54'/%3E%3C/g%3E%3C/svg%3E")`,
                            backgroundColor: '#efeae2',
                        }}
                    >
                        {/* Encryption notice */}
                        <div className="flex justify-center mb-3 px-4">
                            <div className="bg-[#fef9c3] text-[#54656f] text-[11.5px] text-center px-4 py-2 rounded-lg shadow-sm max-w-xs leading-relaxed">
                                🔒 Messages are end-to-end encrypted. Only people in this chat can read or listen to them.
                            </div>
                        </div>

                        {messages.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-48 text-center">
                                <p className="text-[#54656f] font-medium text-sm">No messages yet</p>
                                <p className="text-[#8696a0] text-xs mt-1">Send a message to start chatting</p>
                            </div>
                        ) : (
                            items.map(item =>
                                item.type === 'date'
                                    ? <DatePill key={item.key} date={item.date} />
                                    : <MessageBubble key={item.key} msg={item.msg} prevMsg={item.prev} />
                            )
                        )}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input bar */}
                    <div
                        className="px-4 py-2.5 flex items-end gap-3 flex-shrink-0"
                        style={{ background: '#f0f2f5' }}
                    >
                        {/* Emoji + attach */}
                        <div className="flex items-center gap-1 mb-1">
                            <button className="text-[#54656f] hover:text-[#111b21] p-1.5 transition-colors">
                                <Smile className="w-5 h-5" />
                            </button>
                            <button className="text-[#54656f] hover:text-[#111b21] p-1.5 transition-colors">
                                <Paperclip className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Text input */}
                        <div className="flex-1">
                            <textarea
                                id="message-input"
                                ref={inputRef}
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Type a message"
                                rows={1}
                                style={{
                                    resize: 'none',
                                    minHeight: '42px',
                                    maxHeight: '120px',
                                    background: '#fff',
                                    border: 'none',
                                }}
                                className="w-full rounded-3xl px-4 py-2.5 text-sm text-[#111b21] placeholder-[#8696a0] focus:outline-none leading-relaxed"
                                onInput={e => {
                                    e.target.style.height = '42px'
                                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
                                }}
                            />
                        </div>

                        {/* Send / Mic */}
                        {input.trim() ? (
                            <button
                                id="send-btn"
                                onClick={handleSend}
                                disabled={sending}
                                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-95 mb-0.5"
                                style={{ background: '#25d366' }}
                            >
                                {sending
                                    ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                                    : <Send className="w-4 h-4 text-white" />
                                }
                            </button>
                        ) : (
                            <button className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mb-0.5" style={{ background: '#25d366' }}>
                                <Mic className="w-4 h-4 text-white" />
                            </button>
                        )}
                    </div>
                </div>

            ) : (
                /* Empty state */
                <div className="flex-1 flex flex-col items-center justify-center" style={{ background: '#f0f2f5', borderLeft: '1px solid #e9edef' }}>
                    <div className="text-center">
                        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5"
                            style={{ background: 'linear-gradient(135deg, #25d366, #128c7e)' }}>
                            <MessageSquare className="w-10 h-10 text-white" />
                        </div>
                        <h3 className="text-[22px] font-light text-[#41525d] mb-2">WhatsApp UAE Dashboard</h3>
                        <p className="text-[#667781] text-sm max-w-xs">
                            Select a conversation from the left to start messaging your customers.
                        </p>
                        <div className="flex items-center justify-center gap-2 mt-5 text-xs text-[#8696a0]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-pulse" />
                            End-to-end encrypted
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
