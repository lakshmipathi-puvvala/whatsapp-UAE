import { useState, useEffect } from 'react'
import { useQuery, useMutation, useAction } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useApp } from '../../context/AppContext'
import {
    Bot, Zap, BrainCircuit, Eye, EyeOff, Copy,
    Check, Save, Loader, CheckCircle, XCircle,
    Sparkles, MessageSquare, Activity, Clock,
    Webhook, Send, ArrowDownLeft, ArrowUpRight, Link
} from 'lucide-react'

const MODELS = [
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', desc: '⚡ Fast & smart — recommended for WhatsApp auto-replies' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', desc: '🚀 Latest & fastest — best speed/quality balance' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', desc: '🧠 Most capable — highest quality responses' },
]

const DEFAULT_PROMPT = `You are a helpful WhatsApp business assistant. Reply concisely and professionally.
- Keep replies short (under 100 words)
- Be friendly and helpful
- If you don't know something, say so honestly
- Do not use markdown formatting`

// ─── Small field component ────────────────────────────────────────────────────
function Field({ label, id, value, onChange, placeholder, secret, hint, required, multiline, rows = 5 }) {
    const [visible, setVisible] = useState(false)
    const [copied, setCopied] = useState(false)

    function copy() {
        navigator.clipboard.writeText(value)
        setCopied(true); setTimeout(() => setCopied(false), 2000)
    }

    const inputClass = "w-full bg-[#f8f9fb] border border-[#e9edef] rounded-xl px-4 py-3 text-sm text-[#111b21] placeholder-[#8696a0] focus:outline-none focus:border-[#25d366] focus:ring-1 focus:ring-[#25d366]/20 transition-all"

    return (
        <div>
            <label htmlFor={id} className="flex items-center gap-1 text-xs font-semibold text-[#3b4a54] mb-1.5 uppercase tracking-wider">
                {label}{required && <span className="text-red-400">*</span>}
            </label>
            <div className="relative">
                {multiline ? (
                    <textarea
                        id={id} value={value}
                        onChange={e => onChange(e.target.value)}
                        placeholder={placeholder} rows={rows}
                        className={inputClass + " resize-none leading-relaxed"}
                    />
                ) : (
                    <input
                        id={id}
                        type={secret ? (visible ? 'text' : 'password') : 'text'}
                        value={value}
                        onChange={e => onChange(e.target.value)}
                        placeholder={placeholder}
                        className={inputClass + " pr-20"}
                    />
                )}
                {!multiline && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex">
                        {value && <button type="button" onClick={copy} className="p-1.5 text-[#8696a0] hover:text-[#111b21]">
                            {copied ? <Check className="w-3.5 h-3.5 text-[#25d366]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>}
                        {secret && <button type="button" onClick={() => setVisible(v => !v)} className="p-1.5 text-[#8696a0] hover:text-[#111b21]">
                            {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>}
                    </div>
                )}
            </div>
            {hint && <p className="text-[11px] text-[#8696a0] mt-1.5 leading-relaxed">{hint}</p>}
        </div>
    )
}

// ─── Toggle Switch ────────────────────────────────────────────────────────────
function Toggle({ enabled, onChange, disabled }) {
    return (
        <button
            type="button"
            id="ai-agent-toggle"
            onClick={() => !disabled && onChange(!enabled)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300 focus:outline-none
                ${enabled ? 'bg-[#25d366]' : 'bg-[#d1d7db]'}
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
        >
            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-300
                ${enabled ? 'translate-x-6' : 'translate-x-1'}
            `} />
        </button>
    )
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color }) {
    return (
        <div className="bg-white border border-[#e9edef] rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: color + '18' }}>
                <Icon className="w-5 h-5" style={{ color }} />
            </div>
            <div>
                <p className="text-[#111b21] font-bold text-lg leading-tight">{value}</p>
                <p className="text-[#8696a0] text-xs">{label}</p>
            </div>
        </div>
    )
}

// ─── Main AI Agent Page ───────────────────────────────────────────────────────
export default function AiAgent() {
    const { userId } = useApp()
    const cfg = useQuery(api.aiAgent.get, userId ? { userId } : "skip")
    const saveConfig = useMutation(api.aiAgent.save)
    const toggleAgent = useMutation(api.aiAgent.toggle)
    const testGemini = useAction(api.aiAgent.testGemini)

    // Webhook state
    const wh = useQuery(api.webhookForward.get, userId ? { userId } : "skip")
    const saveWebhook = useMutation(api.webhookForward.save)
    const toggleWebhook = useMutation(api.webhookForward.toggle)

    const [form, setForm] = useState({
        geminiApiKey: '',
        systemPrompt: DEFAULT_PROMPT,
        model: 'gemini-2.0-flash',
    })
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)
    const [toggling, setToggling] = useState(false)
    const [testing, setTesting] = useState(false)
    const [testMsg, setTestMsg] = useState('')
    const [testResult, setTestResult] = useState(null)

    // Webhook form state
    const [whForm, setWhForm] = useState({ url: '', secret: '', forwardInbound: true, forwardOutbound: true })
    const [whSaving, setWhSaving] = useState(false)
    const [whSaved, setWhSaved] = useState(false)
    const [whToggling, setWhToggling] = useState(false)

    // Pre-fill AI Agent config
    useEffect(() => {
        if (cfg) {
            setForm(f => ({
                ...f,
                systemPrompt: cfg.systemPrompt || DEFAULT_PROMPT,
                model: cfg.model || 'gemini-2.0-flash',
            }))
        }
    }, [cfg?._id])

    // Pre-fill Webhook config
    useEffect(() => {
        if (wh) {
            setWhForm(f => ({
                ...f,
                url: wh.url || '',
                forwardInbound: wh.forwardInbound ?? true,
                forwardOutbound: wh.forwardOutbound ?? true,
            }))
        }
    }, [wh?._id])

    const set = k => v => setForm(f => ({ ...f, [k]: v }))

    async function handleSave(e) {
        e.preventDefault()
        if (!form.systemPrompt.trim()) return
        if (!cfg?.hasKey && !form.geminiApiKey.trim()) return alert('Gemini API Key is required.')
        setSaving(true)
        try {
            await saveConfig({
                userId,
                geminiApiKey: form.geminiApiKey || undefined,
                systemPrompt: form.systemPrompt,
                model: form.model,
            })
            setSaved(true)
            setForm(f => ({ ...f, geminiApiKey: '' }))
            setTimeout(() => setSaved(false), 3000)
        } catch (err) {
            alert('Error: ' + err.message)
        } finally { setSaving(false) }
    }

    async function handleToggle(val) {
        if (!cfg?.hasKey) return alert('Save your Gemini API key first.')
        setToggling(true)
        try {
            await toggleAgent({ userId, isEnabled: val })
        } catch (err) {
            alert(err.message)
        } finally { setToggling(false) }
    }

    async function handleTest() {
        if (!cfg?.hasKey) return alert('Save your Gemini API key first.')
        setTesting(true)
        setTestResult(null)
        try {
            const result = await testGemini({ userId, testMessage: testMsg || undefined })
            setTestResult(result)
        } catch (err) {
            setTestResult({ success: false, error: err.message })
        } finally { setTesting(false) }
    }

    async function handleWebhookToggle(val) {
        if (!wh?.url) return alert('Save a webhook URL first.')
        setWhToggling(true)
        try { await toggleWebhook({ userId, isEnabled: val }) }
        catch (err) { alert(err.message) }
        finally { setWhToggling(false) }
    }

    async function handleWebhookSave(e) {
        e.preventDefault()
        if (!whForm.url.trim()) return alert('Webhook URL is required.')
        setWhSaving(true)
        try {
            await saveWebhook({
                userId,
                url: whForm.url.trim(),
                secret: whForm.secret || undefined,
                forwardInbound: whForm.forwardInbound,
                forwardOutbound: whForm.forwardOutbound,
            })
            setWhSaved(true)
            setTimeout(() => setWhSaved(false), 3000)
        } catch (err) { alert(err.message) }
        finally { setWhSaving(false) }
    }

    const lastReply = cfg?.lastReplyAt
        ? new Date(cfg.lastReplyAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : 'Never'

    return (
        <div className="p-6 min-h-screen" style={{ background: '#f0f2f5' }}>
            <div className="max-w-2xl">

                {/* ── Header with Toggle ── */}
                <div className="bg-white border border-[#e9edef] rounded-2xl p-5 mb-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm transition-all
                                ${cfg?.isEnabled
                                    ? 'bg-gradient-to-br from-[#25d366] to-[#128c7e]'
                                    : 'bg-gradient-to-br from-violet-500 to-purple-700'
                                }`}>
                                <Bot className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-[#111b21] font-bold text-lg leading-tight">AI Agent</h1>
                                <p className="text-[#8696a0] text-xs">Powered by Google Gemini</p>
                            </div>
                        </div>

                        {/* Big ON/OFF toggle */}
                        <div className="flex items-center gap-3">
                            <div className="text-right">
                                <p className={`text-sm font-bold ${cfg?.isEnabled ? 'text-[#25d366]' : 'text-[#d1d7db]'}`}>
                                    {cfg?.isEnabled ? 'ON' : 'OFF'}
                                </p>
                                <p className="text-[10px] text-[#8696a0]">Auto-reply</p>
                            </div>
                            <Toggle
                                enabled={cfg?.isEnabled ?? false}
                                onChange={handleToggle}
                                disabled={toggling || !cfg?.hasKey}
                            />
                        </div>
                    </div>

                    {/* Status bar */}
                    <div className={`mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
                        ${cfg?.isEnabled
                            ? 'bg-[#25d366]/10 text-[#25d366] border border-[#25d366]/20'
                            : 'bg-[#f0f2f5] text-[#8696a0] border border-[#e9edef]'
                        }`}>
                        <span className={`w-2 h-2 rounded-full ${cfg?.isEnabled ? 'bg-[#25d366] animate-pulse' : 'bg-[#d1d7db]'}`} />
                        {cfg?.isEnabled
                            ? '🤖 AI Agent is active — replying to all incoming messages automatically'
                            : cfg?.hasKey
                                ? 'AI Agent is OFF — toggle ON to start auto-replying'
                                : 'Configure your Gemini API key below to get started'
                        }
                    </div>
                </div>

                {/* ── Stats Row ── */}
                <div className="grid grid-cols-3 gap-3 mb-5">
                    <StatCard icon={MessageSquare} label="Total Replies" value={cfg?.totalReplies ?? 0} color="#25d366" />
                    <StatCard icon={BrainCircuit} label="AI Model" value={cfg?.model?.includes('flash') ? 'Flash' : 'Pro'} color="#8b5cf6" />
                    <StatCard icon={Clock} label="Last Reply" value={lastReply === 'Never' ? '—' : lastReply.split(',')[0]} color="#3b82f6" />
                </div>

                {/* ── Config Form ── */}
                <form onSubmit={handleSave} className="bg-white border border-[#e9edef] rounded-2xl p-5 shadow-sm space-y-5 mb-5">
                    <div className="flex items-center gap-2 pb-3 border-b border-[#f0f2f5]">
                        <Zap className="w-4 h-4 text-[#25d366]" />
                        <h2 className="text-[#111b21] font-semibold text-sm">Configuration</h2>
                    </div>

                    {/* API Key */}
                    {cfg?.hasKey && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-[#25d366]/8 border border-[#25d366]/20 rounded-xl">
                            <CheckCircle className="w-3.5 h-3.5 text-[#25d366]" />
                            <span className="text-xs text-[#25d366]">API Key saved: <span className="font-mono">{cfg.keyPreview}</span> — leave blank to keep</span>
                        </div>
                    )}
                    <Field
                        id="gemini-api-key"
                        label={cfg?.hasKey ? 'New Gemini API Key (leave blank to keep)' : 'Gemini API Key'}
                        value={form.geminiApiKey}
                        onChange={set('geminiApiKey')}
                        placeholder="AIzaSy..."
                        secret
                        required={!cfg?.hasKey}
                        hint="Get your free key at aistudio.google.com → Get API Key"
                    />

                    {/* Model Selector */}
                    <div>
                        <label className="text-xs font-semibold text-[#3b4a54] uppercase tracking-wider mb-2 block">Gemini Model</label>
                        <div className="space-y-2">
                            {MODELS.map(m => (
                                <label key={m.id} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all
                                    ${form.model === m.id
                                        ? 'border-[#25d366] bg-[#25d366]/5'
                                        : 'border-[#e9edef] hover:border-[#d1d7db]'
                                    }`}>
                                    <input
                                        type="radio"
                                        name="model"
                                        value={m.id}
                                        checked={form.model === m.id}
                                        onChange={() => set('model')(m.id)}
                                        className="mt-0.5 accent-[#25d366]"
                                    />
                                    <div>
                                        <p className="text-sm font-semibold text-[#111b21]">{m.label}</p>
                                        <p className="text-xs text-[#8696a0]">{m.desc}</p>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* System Prompt */}
                    <Field
                        id="system-prompt"
                        label="System Prompt (Agent Instructions)"
                        value={form.systemPrompt}
                        onChange={set('systemPrompt')}
                        placeholder="You are a helpful WhatsApp assistant..."
                        multiline
                        rows={6}
                        hint="Tell the AI how to behave — its personality, limitations, and goals"
                    />

                    {/* Save button */}
                    <button
                        type="submit"
                        id="save-ai-config-btn"
                        disabled={saving}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111b21] hover:bg-[#1f2c34] text-white text-sm font-medium transition-all disabled:opacity-50"
                    >
                        {saving
                            ? <><span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" /> Saving...</>
                            : saved
                                ? <><CheckCircle className="w-4 h-4 text-[#25d366]" /> Saved!</>
                                : <><Save className="w-4 h-4" /> Save Configuration</>
                        }
                    </button>
                </form>

                {/* ── Test Gemini ── */}
                <div className="bg-white border border-[#e9edef] rounded-2xl p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#f0f2f5]">
                        <Sparkles className="w-4 h-4 text-violet-500" />
                        <h2 className="text-[#111b21] font-semibold text-sm">Test Agent</h2>
                    </div>

                    <div className="flex gap-2 mb-3">
                        <input
                            id="test-message-input"
                            value={testMsg}
                            onChange={e => setTestMsg(e.target.value)}
                            placeholder="Type a test message..."
                            className="flex-1 bg-[#f0f2f5] border border-[#e9edef] rounded-xl px-4 py-2.5 text-sm text-[#111b21] placeholder-[#8696a0] focus:outline-none focus:border-[#25d366] transition-all"
                        />
                        <button
                            id="test-agent-btn"
                            type="button"
                            onClick={handleTest}
                            disabled={testing || !cfg?.hasKey}
                            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 flex items-center gap-2"
                            style={{ background: '#8b5cf6' }}
                        >
                            {testing
                                ? <><Loader className="w-4 h-4 animate-spin" /> Testing...</>
                                : <><BrainCircuit className="w-4 h-4" /> Test</>
                            }
                        </button>
                    </div>

                    {/* Test result */}
                    {testResult && (
                        <div className={`p-4 rounded-xl border ${testResult.success
                            ? 'bg-[#f0fdf4] border-[#25d366]/30'
                            : 'bg-red-50 border-red-200'
                            }`}>
                            {testResult.success ? (
                                <>
                                    <div className="flex items-center gap-2 mb-2">
                                        <Bot className="w-4 h-4 text-[#25d366]" />
                                        <span className="text-xs font-semibold text-[#25d366]">AI Reply</span>
                                    </div>
                                    <p className="text-sm text-[#111b21] leading-relaxed">{testResult.reply}</p>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2 mb-1">
                                        <XCircle className="w-4 h-4 text-red-400" />
                                        <span className="text-xs font-semibold text-red-500">Test Failed</span>
                                    </div>
                                    <p className="text-xs text-red-500">{testResult.error}</p>
                                </>
                            )}
                        </div>
                    )}

                    {!cfg?.hasKey && (
                        <p className="text-xs text-[#8696a0] mt-2">Save your Gemini API key first to test the agent</p>
                    )}
                </div>

                {/* ── Webhook Forwarder ── */}
                <div className="bg-white border border-[#e9edef] rounded-2xl p-5 shadow-sm mt-5">

                    {/* Header + toggle */}
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#f0f2f5]">
                        <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${wh?.isEnabled ? 'bg-blue-500' : 'bg-[#e9edef]'}`}>
                                <Link className={`w-4 h-4 ${wh?.isEnabled ? 'text-white' : 'text-[#8696a0]'}`} />
                            </div>
                            <div>
                                <h2 className="text-[#111b21] font-semibold text-sm">Webhook Forwarder</h2>
                                <p className="text-[10px] text-[#8696a0]">Forward messages to an external URL in real-time</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold ${wh?.isEnabled ? 'text-blue-500' : 'text-[#d1d7db]'}`}>
                                {wh?.isEnabled ? 'ON' : 'OFF'}
                            </span>
                            <button
                                id="webhook-toggle"
                                type="button"
                                onClick={() => handleWebhookToggle(!wh?.isEnabled)}
                                disabled={whToggling || !wh?.url}
                                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300
                                    ${wh?.isEnabled ? 'bg-blue-500' : 'bg-[#d1d7db]'}
                                    ${whToggling || !wh?.url ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                                `}
                            >
                                <span className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-300
                                    ${wh?.isEnabled ? 'translate-x-6' : 'translate-x-1'}`}
                                />
                            </button>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="flex items-center gap-2 p-3 bg-[#f0f2f5] rounded-xl">
                            <ArrowDownLeft className="w-4 h-4 text-[#25d366]" />
                            <div>
                                <p className="text-[#111b21] font-bold text-sm">{wh?.totalForwarded ?? 0}</p>
                                <p className="text-[10px] text-[#8696a0]">Events forwarded</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 p-3 bg-[#f0f2f5] rounded-xl">
                            <div className={`w-2 h-2 rounded-full ${wh?.isEnabled ? 'bg-blue-500 animate-pulse' : 'bg-[#d1d7db]'}`} />
                            <div>
                                <p className="text-[#111b21] font-bold text-sm">{wh?.isEnabled ? 'Live' : 'Paused'}</p>
                                <p className="text-[10px] text-[#8696a0]">Forwarder status</p>
                            </div>
                        </div>
                    </div>

                    {/* Status banner */}
                    {wh?.isEnabled && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-xl mb-4 text-xs text-blue-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                            Forwarding {wh.forwardInbound && wh.forwardOutbound ? 'inbound & outbound' : wh.forwardInbound ? 'inbound only' : 'outbound only'} messages → <span className="font-mono truncate max-w-[180px]">{wh.url}</span>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleWebhookSave} className="space-y-4">
                        <Field
                            id="webhook-url"
                            label="Webhook URL"
                            value={whForm.url}
                            onChange={v => setWhForm(f => ({ ...f, url: v }))}
                            placeholder="https://your-server.com/webhook"
                            required
                            hint="POST requests will be sent here with message events"
                        />
                        <Field
                            id="webhook-secret"
                            label="Secret (optional)"
                            value={whForm.secret}
                            onChange={v => setWhForm(f => ({ ...f, secret: v }))}
                            placeholder="my-secret-token"
                            secret
                            hint="Sent as X-Webhook-Secret header for verification"
                        />

                        {/* Direction toggles */}
                        <div>
                            <p className="text-xs font-semibold text-[#3b4a54] uppercase tracking-wider mb-2">Forward</p>
                            <div className="flex gap-3">
                                <label className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer transition-all flex-1
                                    ${whForm.forwardInbound ? 'border-[#25d366] bg-[#25d366]/5' : 'border-[#e9edef]'}`}>
                                    <input type="checkbox" checked={whForm.forwardInbound}
                                        onChange={e => setWhForm(f => ({ ...f, forwardInbound: e.target.checked }))}
                                        className="accent-[#25d366]" />
                                    <ArrowDownLeft className="w-3.5 h-3.5 text-[#25d366]" />
                                    <span className="text-xs font-medium text-[#111b21]">Inbound</span>
                                </label>
                                <label className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer transition-all flex-1
                                    ${whForm.forwardOutbound ? 'border-blue-400 bg-blue-50' : 'border-[#e9edef]'}`}>
                                    <input type="checkbox" checked={whForm.forwardOutbound}
                                        onChange={e => setWhForm(f => ({ ...f, forwardOutbound: e.target.checked }))}
                                        className="accent-blue-500" />
                                    <ArrowUpRight className="w-3.5 h-3.5 text-blue-500" />
                                    <span className="text-xs font-medium text-[#111b21]">Outbound</span>
                                </label>
                            </div>
                        </div>

                        <button type="submit" id="save-webhook-btn" disabled={whSaving}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111b21] hover:bg-[#1f2c34] text-white text-sm font-medium transition-all disabled:opacity-50">
                            {whSaving ? <><span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" /> Saving...</>
                                : whSaved ? <><CheckCircle className="w-4 h-4 text-[#25d366]" /> Saved!</>
                                    : <><Save className="w-4 h-4" /> Save Webhook</>}
                        </button>
                    </form>

                    {/* Payload preview */}
                    <div className="mt-4 p-3 bg-[#0d1526] rounded-xl">
                        <p className="text-[10px] text-[#25d366] font-mono mb-2">// Sample POST payload</p>
                        <pre className="text-[10px] text-slate-400 font-mono leading-relaxed overflow-x-auto">{`{
  "event": "message.received",
  "timestamp": "2026-03-05T11:00:00.000Z",
  "data": {
    "phone": "919999999999",
    "message": "Hello!",
    "direction": "inbound",
    "waMessageId": "wamid.xxx"
  }
}`}</pre>
                    </div>
                </div>

            </div>
        </div>
    )
}
