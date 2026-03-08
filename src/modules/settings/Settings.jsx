import { useState, useEffect } from 'react'
import { useMutation, useAction } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useApp } from '../../context/AppContext'
import {
    Wifi, WifiOff, CheckCircle, XCircle, AlertCircle,
    Eye, EyeOff, Copy, Check, Loader, Save,
    Key, Phone, Globe, Shield, Zap, ExternalLink
} from 'lucide-react'

// ─── Connection Status Badge ──────────────────────────────────────────────────
function ConnectionBadge({ isConnected, connectedAt }) {
    if (isConnected) {
        const time = connectedAt
            ? new Date(connectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : null
        return (
            <div className="flex items-center gap-2 px-4 py-2 bg-[#25d366]/15 border border-[#25d366]/30 rounded-xl">
                <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25d366] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#25d366]" />
                </span>
                <span className="text-[#25d366] text-sm font-semibold">Connected</span>
                {time && <span className="text-[#25d366]/60 text-xs">since {time}</span>}
            </div>
        )
    }
    return (
        <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
            <span className="text-red-400 text-sm font-semibold">Not Connected</span>
        </div>
    )
}

// ─── Input Field ───────────────────────────────────────────────────────────────
function Field({ label, id, value, onChange, placeholder, secret = false, hint, required = false }) {
    const [visible, setVisible] = useState(false)
    const [copied, setCopied] = useState(false)

    function copy() {
        if (!value) return
        navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div>
            <label htmlFor={id} className="flex items-center gap-1 text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                {label}
                {required && <span className="text-red-400">*</span>}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type={secret ? (visible ? 'text' : 'password') : 'text'}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full bg-[#0a0f1e] border border-[#1e2d45] rounded-xl px-4 py-3 text-sm text-white placeholder-slate-700 focus:outline-none focus:border-[#25d366]/60 focus:ring-1 focus:ring-[#25d366]/20 transition-all pr-20"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {value && (
                        <button type="button" onClick={copy} className="p-1.5 text-slate-600 hover:text-slate-300 transition-colors">
                            {copied ? <Check className="w-3.5 h-3.5 text-[#25d366]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                    )}
                    {secret && (
                        <button type="button" onClick={() => setVisible(!visible)} className="p-1.5 text-slate-600 hover:text-slate-300 transition-colors">
                            {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                    )}
                </div>
            </div>
            {hint && <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">{hint}</p>}
        </div>
    )
}

// ─── Info Row ─────────────────────────────────────────────────────────────────
function InfoRow({ label, value, color = '#25d366' }) {
    if (!value) return null
    return (
        <div className="flex items-center justify-between py-2 border-b border-[#1e2d45]/50 last:border-0">
            <span className="text-xs text-slate-500">{label}</span>
            <span className="text-xs font-semibold" style={{ color }}>{value}</span>
        </div>
    )
}

// ─── Main Settings Page ───────────────────────────────────────────────────────
export default function Settings() {
    const { settings, userId } = useApp()
    const saveSettings = useMutation(api.settings.save)
    const testConnection = useAction(api.settings.testConnection)

    const [form, setForm] = useState({
        accessToken: '',
        phoneNumberId: '',
        wabaId: '',
        appId: '',
        webhookVerifyToken: 'whatsapp_webhook_token',
    })
    const [saving, setSaving] = useState(false)
    const [testing, setTesting] = useState(false)
    const [saved, setSaved] = useState(false)
    const [testResult, setTestResult] = useState(null) // { success, phoneNumber, name, quality, error }

    // Pre-fill from saved settings
    useEffect(() => {
        if (settings) {
            setForm(f => ({
                ...f,
                phoneNumberId: settings.phoneNumberId || '',
                wabaId: settings.wabaId || '',
                appId: settings.appId || '',
                webhookVerifyToken: settings.webhookVerifyToken || 'whatsapp_webhook_token',
            }))
        }
    }, [settings])

    const set = key => val => setForm(f => ({ ...f, [key]: val }))

    async function handleSave(e) {
        e.preventDefault()
        if (!form.phoneNumberId) return alert('Phone Number ID is required.')
        if (!settings?.hasToken && !form.accessToken) return alert('Access Token is required for first-time setup.')
        setSaving(true)
        setTestResult(null)
        try {
            await saveSettings({
                userId,
                accessToken: form.accessToken || undefined,
                phoneNumberId: form.phoneNumberId,
                webhookVerifyToken: form.webhookVerifyToken || 'whatsapp_webhook_token',
                wabaId: form.wabaId || undefined,
                appId: form.appId || undefined,
            })
            setSaved(true)
            setTimeout(() => setSaved(false), 3000)
            setForm(f => ({ ...f, accessToken: '' }))
        } catch (err) {
            alert('Error saving: ' + err.message)
        } finally {
            setSaving(false)
        }
    }

    async function handleTest() {
        setTesting(true)
        setTestResult(null)
        try {
            const result = await testConnection({ userId })
            setTestResult(result)
        } catch (err) {
            setTestResult({ success: false, error: err.message })
        } finally {
            setTesting(false)
        }
    }

    const webhookUrl = settings?.webhookToken
        ? `${import.meta.env.VITE_CONVEX_SITE_URL || ''}/webhook?token=${settings.webhookToken}`
        : `${import.meta.env.VITE_CONVEX_SITE_URL || ''}/webhook?token=<save settings first>`

    return (
        <div className="p-8 max-w-2xl">

            {/* ── Header ── */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-2">
                    <div>
                        <h2 className="text-2xl font-bold text-white">WhatsApp Connection</h2>
                        <p className="text-slate-500 text-sm mt-0.5">Connect your Meta WhatsApp Cloud API account</p>
                    </div>
                    <ConnectionBadge isConnected={settings?.isConnected} connectedAt={settings?.connectedAt} />
                </div>
            </div>

            {/* ── Connected Info Card (shown when connected) ── */}
            {settings?.isConnected && testResult?.success && (
                <div className="mb-6 p-4 bg-[#25d366]/5 border border-[#25d366]/20 rounded-2xl">
                    <div className="flex items-center gap-2 mb-3">
                        <CheckCircle className="w-4 h-4 text-[#25d366]" />
                        <span className="text-sm font-semibold text-[#25d366]">Account Verified</span>
                    </div>
                    <InfoRow label="Phone Number" value={testResult.phoneNumber} />
                    <InfoRow label="Business Name" value={testResult.name} />
                    <InfoRow label="Quality Rating" value={testResult.quality} color={testResult.quality === 'GREEN' ? '#25d366' : '#f59e0b'} />
                    <InfoRow label="Verification" value={testResult.verificationStatus} color={testResult.verificationStatus === 'EXPIRED' ? '#ef4444' : '#25d366'} />
                </div>
            )}

            {/* ── Test Result Error ── */}
            {testResult && !testResult.success && (
                <div className="mb-6 flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-semibold text-red-300">Connection Failed</p>
                        <p className="text-xs text-red-400/80 mt-0.5">{testResult.error}</p>
                        {testResult.errorCode === 190 && (
                            <p className="text-xs text-red-400/60 mt-1">→ Your Access Token is expired or invalid. Generate a new permanent token.</p>
                        )}
                        {testResult.errorCode === 100 && (
                            <p className="text-xs text-red-400/60 mt-1">→ Phone Number ID is incorrect. Check API Setup in Meta Developer Console.</p>
                        )}
                    </div>
                </div>
            )}

            {/* ── Form ── */}
            <form onSubmit={handleSave} className="space-y-6">

                {/* Security note */}
                <div className="flex items-start gap-2.5 p-3.5 bg-amber-500/5 border border-amber-500/15 rounded-xl">
                    <Shield className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-300/70">
                        Your credentials are stored securely in Convex and never exposed to the browser. All API calls are server-side only.
                    </p>
                </div>

                {/* Token status */}
                {settings?.hasToken && (
                    <div className="flex items-center gap-2 p-3 bg-[#25d366]/8 border border-[#25d366]/20 rounded-xl">
                        <CheckCircle className="w-3.5 h-3.5 text-[#25d366]" />
                        <p className="text-xs text-[#25d366]/80">
                            Token saved: <span className="font-mono">{settings.tokenPreview}</span> — leave blank below to keep it
                        </p>
                    </div>
                )}

                {/* Access Token */}
                <Field
                    id="access-token"
                    label={settings?.hasToken ? 'New Access Token (leave blank to keep)' : 'Meta Access Token'}
                    value={form.accessToken}
                    onChange={set('accessToken')}
                    placeholder={settings?.hasToken ? 'Paste only if updating...' : 'EAAxxxxxxx...'}
                    secret
                    required={!settings?.hasToken}
                    hint="Meta Developer Console → WhatsApp → API Setup → Generate Token. Use a permanent System User token."
                />

                {/* Phone Number ID */}
                <Field
                    id="phone-number-id"
                    label="Phone Number ID"
                    value={form.phoneNumberId}
                    onChange={set('phoneNumberId')}
                    placeholder="1033007249885980"
                    required
                    hint="Meta Developer Console → WhatsApp → API Setup → select your number → copy Phone Number ID"
                />

                {/* WABA ID */}
                <Field
                    id="waba-id"
                    label="WhatsApp Business Account ID (WABA ID)"
                    value={form.wabaId}
                    onChange={set('wabaId')}
                    placeholder="884307854241919"
                    hint="WhatsApp Manager URL → asset_id=... OR Meta Business Manager → WhatsApp Accounts"
                />

                {/* App ID */}
                <Field
                    id="app-id"
                    label="Meta App ID"
                    value={form.appId}
                    onChange={set('appId')}
                    placeholder="1212790154253915"
                    hint="Meta Developer Console → top of page under your app name"
                />

                {/* Verify Token */}
                <Field
                    id="verify-token"
                    label="Webhook Verify Token"
                    value={form.webhookVerifyToken}
                    onChange={set('webhookVerifyToken')}
                    placeholder="whatsapp_webhook_token"
                    hint="Must match exactly what you enter in Meta → WhatsApp → Configuration → Webhook"
                />

                {/* Action buttons */}
                <div className="flex items-center gap-3 pt-2">
                    {/* Save */}
                    <button
                        type="submit"
                        id="save-settings-btn"
                        disabled={saving}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1e2d45] hover:bg-[#263a57] border border-[#263a57] text-white text-sm font-medium transition-all disabled:opacity-50"
                    >
                        {saving
                            ? <><span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" /> Saving...</>
                            : saved
                                ? <><CheckCircle className="w-4 h-4 text-[#25d366]" /> Saved!</>
                                : <><Save className="w-4 h-4" /> Save Settings</>
                        }
                    </button>

                    {/* Test Connection */}
                    <button
                        type="button"
                        id="test-connection-btn"
                        onClick={handleTest}
                        disabled={testing || !settings?.hasToken}
                        className={`
                            flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50
                            ${settings?.isConnected
                                ? 'bg-[#25d366] hover:bg-[#22c55e] text-[#0a1a0f] shadow-lg shadow-green-900/30'
                                : 'bg-gradient-to-r from-[#25d366] to-[#20ba58] hover:shadow-lg hover:shadow-green-900/30 text-white'
                            }
                        `}
                    >
                        {testing
                            ? <><Loader className="w-4 h-4 animate-spin" /> Testing...</>
                            : settings?.isConnected
                                ? <><Wifi className="w-4 h-4" /> Re-test Connection</>
                                : <><Zap className="w-4 h-4" /> Test &amp; Connect</>
                        }
                    </button>
                </div>

                {!settings?.hasToken && (
                    <p className="text-xs text-slate-600">Save your credentials first, then click "Test &amp; Connect"</p>
                )}
            </form>

            {/* ── Webhook Setup Box ── */}
            <div className="mt-8 p-5 bg-[#0d1526] border border-[#1e2d45] rounded-2xl">
                <div className="flex items-center gap-2 mb-4">
                    <Globe className="w-4 h-4 text-blue-400" />
                    <h3 className="text-sm font-semibold text-white">Webhook Setup</h3>
                    <a
                        href="https://developers.facebook.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                    >
                        Open Meta Console <ExternalLink className="w-3 h-3" />
                    </a>
                </div>

                <div className="space-y-3">
                    <div>
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Callback URL</p>
                        <div className="flex items-center gap-2">
                            <code className="flex-1 text-xs text-[#25d366] font-mono bg-[#0a0f1e] border border-[#1e2d45] rounded-lg px-3 py-2 break-all">
                                {webhookUrl}
                            </code>
                        </div>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Verify Token</p>
                        <code className="block text-xs text-amber-400 font-mono bg-[#0a0f1e] border border-[#1e2d45] rounded-lg px-3 py-2">
                            {form.webhookVerifyToken || 'whatsapp_webhook_token'}
                        </code>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                        {['messages', 'message_deliveries', 'message_reads'].map(f => (
                            <span key={f} className="flex items-center gap-1.5 px-2.5 py-1 bg-[#25d366]/10 border border-[#25d366]/20 rounded-full text-[11px] text-[#25d366] font-mono">
                                <CheckCircle className="w-3 h-3" /> {f}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

        </div>
    )
}
