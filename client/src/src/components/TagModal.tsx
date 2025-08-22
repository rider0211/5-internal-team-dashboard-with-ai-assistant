import React, { useEffect, useState } from 'react'

type Props = {
    open: boolean
    title?: string
    initialTags?: string[]
    confirmLabel?: string
    onClose: () => void
    onConfirm: (tags: string[]) => void
}

function parseTagsStrToList(s: string): string[] {
    return s
        .split(',')
        .map(t => t.trim().toLowerCase())
        .filter(Boolean)
        .filter((v, i, arr) => arr.indexOf(v) === i) // unique
}

export default function TagModal({
    open,
    title = 'Add tags',
    initialTags = [],
    confirmLabel = 'Save',
    onClose,
    onConfirm
}: Props) {
    const [value, setValue] = useState(initialTags.join(', '))

    useEffect(() => {
        setValue(initialTags.join(', '))
    }, [open, initialTags])

    if (!open) return null

    function handleConfirm() {
        onConfirm(parseTagsStrToList(value))
    }

    function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleConfirm()
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60" onClick={onClose} />
            <div className="relative w-full max-w-lg message-card">
                <h3 className="text-lg font-semibold mb-2">{title}</h3>
                <p className="text-sm opacity-70 mb-3">Separate tags with commas (e.g., <code>kb, howto</code>).</p>
                <input
                    autoFocus
                    className="input w-full"
                    placeholder="kb, howto"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={onKeyDown}
                />
                <div className="mt-4 flex justify-end gap-2">
                    <button className="btn" onClick={onClose}>Cancel</button>
                    <button
                        className="btn border-indigo-500/30 bg-indigo-600/20 hover:bg-indigo-600/30"
                        onClick={handleConfirm}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}
