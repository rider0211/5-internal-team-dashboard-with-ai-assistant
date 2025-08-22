import React, { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { ask, getRecent, saveAnswer, getSaved, addTags, togglePin, getTagsCloud } from '../lib/api'
import type { Conversation, TagCloudItem } from '../lib/types'
import MessageCard from '../components/MessageCard'
import SavedItem from '../components/SavedItem'
import Input from '../components/ui/Input'
import TagChip from '../components/ui/TagChip'
import Button from '../components/ui/Button'
import TagModal from '../components/TagModal'
import { toast } from 'react-toastify'

type TagModalState =
    | { open: false }
    | { open: true; mode: 'save' | 'add'; id: number; initialTags: string[] }

export default function Dashboard() {
    const [input, setInput] = useState('')
    const [asking, setAsking] = useState(false)
    const [recent, setRecent] = useState<Conversation[]>([])
    const [saved, setSaved] = useState<Conversation[]>([])
    const [tagsCloud, setTagsCloud] = useState<TagCloudItem[]>([])
    const [search, setSearch] = useState('')
    const [activeTag, setActiveTag] = useState('')
    const [tagModal, setTagModal] = useState<TagModalState>({ open: false })
    const listRef = useRef<HTMLDivElement | null>(null)

    async function refresh() {
        const [r, s, t] = await Promise.all([getRecent(), getSaved('', ''), getTagsCloud()])
        setRecent(r); setSaved(s); setTagsCloud(t)
    }
    useEffect(() => { void refresh() }, [])

    async function onAsk(e: FormEvent) {
        e.preventDefault()
        const trimmed = input.trim()
        if (!trimmed) return
        setAsking(true)

        const tempId = Math.floor(Math.random() * 1e9)
        const optimistic: Conversation = {
            id: tempId, question: trimmed, answer: 'Thinking…',
            created_at: new Date().toISOString(), is_saved: 0, pinned: 0, tags: []
        }
        setRecent((r) => [optimistic, ...r])

        try {
            const res = await toast.promise(ask(trimmed), {
                pending: 'Asking…',
                success: 'Answer ready',
                error: 'Ask failed'
            })
            setRecent((r) => r.map(x => x.id === tempId ? (('error' in res) ? { ...x, answer: `⚠️ ${res.error}` } as Conversation : res) : x))
        } catch (err: any) {
            setRecent((r) => r.map(x => x.id === tempId ? { ...x, answer: `⚠️ ${err?.message || 'Failed'}` } : x))
        } finally {
            setAsking(false)
            setInput('')
        }
    }

    function openSaveTags(id: number, currentTags: string[] = []) {
        setTagModal({ open: true, mode: 'save', id, initialTags: currentTags.length ? currentTags : ['kb', 'howto'] })
    }
    function openAddTags(id: number, currentTags: string[] = []) {
        setTagModal({ open: true, mode: 'add', id, initialTags: currentTags })
    }

    async function handleConfirmTags(tags: string[]) {
        if (tagModal.open !== true) return
        const { id, mode } = tagModal
        try {
            if (mode === 'save') {
                await toast.promise(saveAnswer(id, tags), {
                    pending: 'Saving to KB…',
                    success: 'Saved to KB',
                    error: 'Save failed'
                })
            } else {
                await toast.promise(addTags(id, tags), {
                    pending: 'Adding tags…',
                    success: 'Tags updated',
                    error: 'Tag update failed'
                })
            }
            await refresh()
        } catch (err: any) {
            toast.error(err?.message || 'Request failed')
        } finally {
            setTagModal({ open: false })
        }
    }

    async function onTogglePin(id: number, current: 0 | 1) {
        try {
            await toast.promise(togglePin(id, !current), {
                pending: current ? 'Unpinning…' : 'Pinning…',
                success: current ? 'Unpinned' : 'Pinned',
                error: 'Pin action failed'
            })
            await refresh()
        } catch (err: any) {
            toast.error(err?.message || 'Pin failed')
        }
    }

    async function onSearch(q: string) {
        setSearch(q)
        try {
            const results = await getSaved(q, activeTag)
            setSaved(results)
        } catch (err: any) {
            toast.error(err?.message || 'Search failed')
        }
    }

    async function onTagClick(tag: string) {
        const t = activeTag === tag ? '' : tag
        setActiveTag(t)
        try {
            const results = await getSaved(search, t)
            setSaved(results)
        } catch (err: any) {
            toast.error(err?.message || 'Filter failed')
        }
    }

    const pinnedSaved = useMemo(() => saved.filter(s => !!s.pinned), [saved])
    const regularSaved = useMemo(() => saved.filter(s => !s.pinned), [saved])

    return (
        <>
            <div className="grid grid-cols-12 gap-4 p-6 max-w-7xl mx-auto min-h-screen">
                {/* Sidebar: Saved KB */}
                <aside className="col-span-12 md:col-span-4 lg:col-span-3 space-y-3">
                    <h2 className="text-xl font-semibold">Knowledge Base</h2>
                    <div className="message-card">
                        <Input
                            placeholder="Search saved (FTS)…"
                            value={search}
                            onChange={(e) => void onSearch(e.target.value)}
                        />
                        <div className="mt-3 flex flex-wrap gap-2">
                            {tagsCloud.map(t => (
                                <TagChip
                                    key={t.name}
                                    active={activeTag === t.name}
                                    onClick={() => void onTagClick(t.name)}
                                    title={`${t.count} items`}
                                >
                                    #{t.name}
                                </TagChip>
                            ))}
                        </div>
                    </div>
                    {pinnedSaved.length > 0 && (
                        <div className="message-card">
                            <h3 className="text-sm uppercase tracking-wide mb-2 opacity-70">Pinned</h3>
                            <ul className="space-y-2">
                                {pinnedSaved.map(item => (
                                    <SavedItem key={item.id} item={item} onPin={onTogglePin} />
                                ))}
                            </ul>
                        </div>
                    )}
                    <div className="message-card">
                        <h3 className="text-sm uppercase tracking-wide mb-2 opacity-70">Saved</h3>
                        <ul className="space-y-2 max-h-[55vh] overflow-auto pr-1">
                            {regularSaved.map(item => (
                                <SavedItem key={item.id} item={item} onPin={onTogglePin} />
                            ))}
                            {regularSaved.length === 0 && <p className="opacity-70">No saved answers yet.</p>}
                        </ul>
                    </div>
                </aside>

                {/* Main: Ask + Recent */}
                <main className="col-span-12 md:col-span-8 lg:col-span-9 space-y-4">
                    <div className="message-card">
                        <form onSubmit={onAsk} className="space-y-3">
                            <textarea
                                className="input h-28 resize-y"
                                placeholder="Ask the assistant anything for your internal team…"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                            />
                            <div className="flex items-center gap-3">
                                <Button className="border-indigo-500/30 bg-indigo-600/20 hover:bg-indigo-600/30" disabled={asking}>
                                    {asking ? 'Asking…' : 'Ask Assistant'}
                                </Button>
                                <span className="text-xs opacity-70">Model: server-controlled</span>
                            </div>
                        </form>
                    </div>

                    <section className="space-y-3" ref={listRef}>
                        {recent.map(item => (
                            <MessageCard
                                key={item.id}
                                item={item}
                                onSave={(id) => openSaveTags(id, item.tags || [])}
                                onAddTags={(id) => openAddTags(id, item.tags || [])}
                                onPin={onTogglePin}
                            />
                        ))}
                        {recent.length === 0 && (
                            <div className="message-card"><p className="opacity-70">No messages yet. Ask something to get started.</p></div>
                        )}
                    </section>
                </main>
            </div>

            <TagModal
                open={tagModal.open}
                title={tagModal.open ? (tagModal.mode === 'save' ? 'Save to Knowledge Base with tags' : 'Add tags') : undefined}
                initialTags={tagModal.open ? tagModal.initialTags : []}
                confirmLabel={tagModal.open ? (tagModal.mode === 'save' ? 'Save' : 'Update tags') : undefined}
                onClose={() => setTagModal({ open: false })}
                onConfirm={(tags) => void handleConfirmTags(tags)}
            />
        </>
    )
}
