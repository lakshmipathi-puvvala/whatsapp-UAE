import { useState, useRef } from 'react'
import { useAction, useQuery, useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useApp } from '../../context/AppContext'
import { Upload, Users, Phone, Send, Search, X, Plus, FileUp, Loader2 } from 'lucide-react'

export default function Contacts() {
    const { conversations, userId } = useApp()
    const contactsData = useQuery(api.contacts.get, userId ? { userId } : "skip")
    const sendMessage = useAction(api.messages.sendMessage)
    const addContact = useMutation(api.contacts.add)
    const importContacts = useMutation(api.contacts.importMany)

    const [search, setSearch] = useState('')
    const [sendingPhone, setSendingPhone] = useState(null)
    const [quickMsg, setQuickMsg] = useState('')
    const [selectedPhone, setSelectedPhone] = useState(null)

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false)
    const [showImportModal, setShowImportModal] = useState(false)
    const [newContact, setNewContact] = useState({ name: '', phone: '', email: '' })
    const [isSubmitting, setIsSubmitting] = useState(false)
    const fileInputRef = useRef(null)

    // CSV Parsing
    const handleFileUpload = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        const reader = new FileReader()
        reader.onload = async (event) => {
            try {
                const text = event.target.result
                const lines = text.split('\n')
                const parsed = lines.slice(1).map(line => {
                    const [name, phone, email] = line.split(',').map(s => s?.trim())
                    if (!phone) return null
                    return { name, phone, email }
                }).filter(Boolean)

                if (parsed.length === 0) {
                    alert('No valid contacts found in CSV. Format should be: name,phone,email')
                    return
                }

                setIsSubmitting(true)
                const count = await importContacts({ userId, contacts: parsed })
                alert(`Successfully imported ${count} new contacts!`)
                setShowImportModal(false)
            } catch (err) {
                alert('Error parsing CSV: ' + err.message)
            } finally {
                setIsSubmitting(false)
            }
        }
        reader.readAsText(file)
    }

    const handleAddSubmit = async (e) => {
        e.preventDefault()
        if (!newContact.phone) return
        setIsSubmitting(true)
        try {
            await addContact({ userId, ...newContact })
            setShowAddModal(false)
            setNewContact({ name: '', phone: '', email: '' })
        } catch (err) {
            alert('Error: ' + err.message)
        } finally {
            setIsSubmitting(false)
        }
    }

    const filtered = (contactsData ?? []).filter(c =>
        (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search) ||
        (c.email || '').toLowerCase().includes(search.toLowerCase())
    )

    async function quickSend(phone) {
        if (!quickMsg.trim()) return
        setSendingPhone(phone)
        try {
            await sendMessage({ userId, phone, message: quickMsg.trim() })
            setQuickMsg('')
            setSelectedPhone(null)
        } catch (err) {
            alert('Failed: ' + err.message)
        } finally {
            setSendingPhone(null)
        }
    }

    return (
        <div className="p-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Users className="w-5 h-5 text-[#25d366]" />
                        <span className="text-xs font-semibold text-[#25d366] uppercase tracking-widest">Contact Management</span>
                    </div>
                    <h2 className="text-3xl font-bold text-white">Contacts</h2>
                    <p className="text-slate-400 text-sm mt-1">{contactsData?.length ?? 0} total contacts</p>
                </div>

                <div className="flex items-center gap-3">
                    {/* New Buttons */}
                    <button
                        onClick={() => setShowImportModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-[#141f35] border border-[#1e2d45] hover:border-[#25d366] text-slate-300 hover:text-[#25d366] rounded-xl text-sm font-medium transition-all"
                    >
                        <FileUp className="w-4 h-4" />
                        Import CSV
                    </button>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-[#25d366] hover:bg-[#20ba58] text-white rounded-xl text-sm font-bold shadow-lg shadow-green-900/20 hover:-translate-y-0.5 transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        New Contact
                    </button>

                    <div className="relative ml-2">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                            id="search-contacts"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search..."
                            className="pl-8 pr-8 py-2.5 bg-[#0d1526] border border-[#1e2d45] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#25d366] transition-colors w-40 md:w-56"
                        />
                        {search && (
                            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-[#0d1526] border border-[#1e2d45] rounded-2xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-[#1e2d45] bg-white/[0.02]">
                                <th className="px-5 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Name</th>
                                <th className="px-5 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Phone</th>
                                <th className="px-5 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Email</th>
                                <th className="px-5 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Added</th>
                                <th className="px-5 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1e2d45]">
                            {!contactsData ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-20 text-center">
                                        <Loader2 className="w-8 h-8 animate-spin text-[#25d366] mx-auto mb-2" />
                                        <p className="text-slate-500 text-sm">Loading contacts...</p>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-20 text-center">
                                        <Users className="w-12 h-12 text-slate-700 mx-auto mb-4 opacity-50" />
                                        <p className="text-white font-medium text-lg">No contacts found</p>
                                        <p className="text-slate-500 text-sm max-w-sm mx-auto mt-1">Start by adding a new contact manually or import a CSV file to get started.</p>
                                    </td>
                                </tr>
                            ) : filtered.map(c => (
                                <tr key={c.phone} className="hover:bg-white/[0.01] transition-all group">
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg"
                                                style={{ background: `linear-gradient(135deg, hsl(${[...(c.name || c.phone)].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 360}, 60%, 40%), hsl(${([...(c.name || c.phone)].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 360) + 20}, 60%, 30%))` }}
                                            >
                                                {(c.name || c.phone)[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="text-sm text-white font-semibold">{c.name || 'Unknown'}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-2">
                                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                                            <span className="text-sm text-slate-300 font-mono tracking-tight">{c.phone}</span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-sm text-slate-400">{c.email || '—'}</td>
                                    <td className="px-5 py-4 text-[11px] text-slate-500 font-medium">
                                        {new Date(c.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                        {selectedPhone === c.phone ? (
                                            <div className="flex gap-2 items-center justify-end">
                                                <input
                                                    value={quickMsg}
                                                    onChange={e => setQuickMsg(e.target.value)}
                                                    onKeyDown={e => e.key === 'Enter' && quickSend(c.phone)}
                                                    placeholder="Type message..."
                                                    autoFocus
                                                    className="w-40 bg-[#141f35] border border-[#1e2d45] rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#25d366]"
                                                />
                                                <button
                                                    onClick={() => quickSend(c.phone)}
                                                    disabled={sendingPhone === c.phone || !quickMsg.trim()}
                                                    className="p-1.5 rounded-lg bg-[#25d366] hover:bg-[#20ba58] text-white disabled:opacity-40"
                                                >
                                                    <Send className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => setSelectedPhone(null)}
                                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => setSelectedPhone(c.phone)}
                                                className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-[#25d366] transition-colors py-2 px-4 rounded-xl hover:bg-[#25d366]/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <Send className="w-3.5 h-3.5" />
                                                Chat
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ── Add Contact Modal ── */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
                    <form
                        onSubmit={handleAddSubmit}
                        className="relative z-10 w-full max-w-md bg-[#0d1526] border border-[#1e2d45] rounded-[2rem] p-8 shadow-2xl overflow-hidden"
                    >
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#25d366] to-[#128c7e]" />
                        <h3 className="text-2xl font-bold text-white mb-6">New Contact</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Name</label>
                                <input
                                    className="w-full bg-[#0a0f1e] border border-[#1e2d45] rounded-xl px-4 py-3 text-white focus:border-[#25d366] outline-none transition-all"
                                    placeholder="Enter name"
                                    value={newContact.name}
                                    onChange={e => setNewContact({ ...newContact, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Phone Number</label>
                                <input
                                    className="w-full bg-[#0a0f1e] border border-[#1e2d45] rounded-xl px-4 py-3 text-white focus:border-[#25d366] outline-none transition-all"
                                    placeholder="e.g. 918888888888 (no +)"
                                    required
                                    value={newContact.phone}
                                    onChange={e => setNewContact({ ...newContact, phone: e.target.value.replace(/\D/g, '') })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Email (Optional)</label>
                                <input
                                    type="email"
                                    className="w-full bg-[#0a0f1e] border border-[#1e2d45] rounded-xl px-4 py-3 text-white focus:border-[#25d366] outline-none transition-all"
                                    placeholder="email@example.com"
                                    value={newContact.email}
                                    onChange={e => setNewContact({ ...newContact, email: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="flex gap-4 mt-8">
                            <button
                                type="button"
                                onClick={() => setShowAddModal(false)}
                                className="flex-1 px-6 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting || !newContact.phone}
                                className="flex-1 px-6 py-3 rounded-xl bg-[#25d366] text-white font-bold hover:bg-[#20ba58] disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                            >
                                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                Save Contact
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* ── Import CSV Modal ── */}
            {showImportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowImportModal(false)} />
                    <div className="relative z-10 w-full max-w-md bg-[#0d1526] border border-[#1e2d45] rounded-[2rem] p-8 shadow-2xl">
                        <h3 className="text-2xl font-bold text-white mb-4">Import Contacts</h3>
                        <p className="text-slate-400 text-sm mb-6">
                            Upload a CSV file with your contacts. Format should be: <code className="text-[#25d366] bg-white/5 px-1 rounded">name, phone, email</code>. The first row is skipped as a header.
                        </p>

                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-[#1e2d45] hover:border-[#25d366] rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all bg-white/[0.01] hover:bg-[#25d366]/5"
                        >
                            <FileUp className="w-12 h-12 text-slate-600 mb-4" />
                            <p className="text-white font-bold">Click to select CSV</p>
                            <p className="text-slate-500 text-xs mt-1">Maximum file size 5MB</p>
                            <input
                                type="file"
                                className="hidden"
                                accept=".csv"
                                ref={fileInputRef}
                                onChange={handleFileUpload}
                            />
                        </div>

                        <button
                            onClick={() => setShowImportModal(false)}
                            className="w-full mt-6 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition-all"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
