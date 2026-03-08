import { useState } from 'react'
import { useAction } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useApp } from '../../context/AppContext'
import { Megaphone, Play, Loader2, Info, Send } from 'lucide-react'

export default function Campaigns() {
    const { settings } = useApp()
    const sendMessage = useAction(api.messages.sendMessage)

    const [phone, setPhone] = useState('')
    const [message, setMessage] = useState('')
    const [phones, setPhones] = useState('')
    const [running, setRunning] = useState(false)
    const [log, setLog] = useState([])
    const [sending, setSending] = useState(false)

    function addLog(msg, type = 'info') {
        setLog(prev => [{ msg, type, ts: new Date().toLocaleTimeString() }, ...prev].slice(0, 100))
    }

    // Single message send
    async function handleSingleSend(e) {
        e.preventDefault()
        if (!phone || !message) return
        setSending(true)
        try {
            await sendMessage({ phone: phone.trim(), message: message.trim() })
            addLog(`✅ Sent to ${phone}`, 'success')
            setPhone('')
            setMessage('')
        } catch (err) {
            addLog(`❌ Failed to ${phone}: ${err.message}`, 'error')
        } finally {
            setSending(false)
        }
    }

    // Bulk broadcast
    async function startBroadcast() {
        const numbers = phones.split('\n').map(p => p.trim()).filter(Boolean)
        if (!numbers.length || !message) {
            addLog('⚠ Enter phone numbers and a message', 'warn')
            return
        }
        setRunning(true)
        setLog([])
        addLog(`📤 Starting broadcast to ${numbers.length} numbers...`)

        for (const num of numbers) {
            try {
                await sendMessage({ phone: num, message: message.trim() })
                addLog(`✅ Sent to ${num}`, 'success')
            } catch (err) {
                addLog(`❌ Failed to ${num}: ${err.message}`, 'error')
            }
            await new Promise(r => setTimeout(r, 300)) // rate limit
        }
        addLog('🎉 Broadcast complete!', 'success')
        setRunning(false)
    }

    return (
        <div className="p-8">
            <div className="mb-8">
                <div className="flex items-center gap-2 mb-1">
                    <Megaphone className="w-5 h-5 text-[#25d366]" />
                    <span className="text-xs font-semibold text-[#25d366] uppercase tracking-widest">Outreach</span>
                </div>
                <h2 className="text-3xl font-bold text-white">Campaigns</h2>
                <p className="text-slate-400 text-sm mt-1">Send messages or broadcast to multiple numbers</p>
            </div>

            {!settings?.hasToken && (
                <div className="mb-6 flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                    <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-300">Configure your WhatsApp Access Token in Settings before sending messages.</p>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Single send */}
                <div className="bg-[#0d1526] border border-[#1e2d45] rounded-2xl p-6">
                    <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                        <Send className="w-4 h-4 text-[#25d366]" /> Send to One Number
                    </h3>
                    <form onSubmit={handleSingleSend} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Phone Number</label>
                            <input
                                id="single-phone"
                                value={phone}
                                onChange={e => setPhone(e.target.value)}
                                placeholder="971501234567 (with country code)"
                                className="w-full bg-[#141f35] border border-[#1e2d45] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-[#25d366] transition-colors"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Message</label>
                            <textarea
                                id="single-message"
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                placeholder="Type your message..."
                                rows={4}
                                className="w-full bg-[#141f35] border border-[#1e2d45] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-[#25d366] transition-colors resize-none"
                            />
                        </div>
                        <button
                            type="submit"
                            id="single-send-btn"
                            disabled={sending || !phone || !message}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#25d366] hover:bg-[#20ba58] disabled:opacity-40 text-white font-semibold text-sm transition-all active:scale-95"
                        >
                            {sending
                                ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Sending...</>
                                : <><Send className="w-4 h-4" /> Send Message</>
                            }
                        </button>
                    </form>
                </div>

                {/* Bulk broadcast */}
                <div className="bg-[#0d1526] border border-[#1e2d45] rounded-2xl p-6">
                    <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-[#25d366]" /> Bulk Broadcast
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Phone Numbers (one per line)</label>
                            <textarea
                                id="bulk-phones"
                                value={phones}
                                onChange={e => setPhones(e.target.value)}
                                placeholder={"971501234567\n971509876543\n..."}
                                rows={4}
                                className="w-full bg-[#141f35] border border-[#1e2d45] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-[#25d366] transition-colors resize-none font-mono text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Message (applies to all)</label>
                            <textarea
                                id="bulk-message"
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                placeholder="Type your broadcast message..."
                                rows={3}
                                className="w-full bg-[#141f35] border border-[#1e2d45] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-[#25d366] transition-colors resize-none"
                            />
                        </div>
                        <button
                            type="button"
                            id="start-campaign-btn"
                            onClick={startBroadcast}
                            disabled={running}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 hover:shadow-lg hover:shadow-purple-900/30 disabled:opacity-40 text-white font-semibold text-sm transition-all active:scale-95"
                        >
                            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                            {running ? 'Broadcasting...' : 'Start Broadcast'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Log */}
            {log.length > 0 && (
                <div className="mt-6 bg-[#0d1526] border border-[#1e2d45] rounded-2xl p-6">
                    <h3 className="font-semibold text-white mb-4">Activity Log</h3>
                    <div className="bg-[#060c18] rounded-xl p-4 h-60 overflow-y-auto font-mono text-xs space-y-1.5">
                        {log.map((entry, i) => (
                            <div key={i} className={`flex gap-2 ${entry.type === 'success' ? 'text-[#25d366]' :
                                    entry.type === 'error' ? 'text-rose-400' :
                                        entry.type === 'warn' ? 'text-amber-400' : 'text-slate-400'
                                }`}>
                                <span className="text-slate-600 flex-shrink-0">{entry.ts}</span>
                                <span>{entry.msg}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
