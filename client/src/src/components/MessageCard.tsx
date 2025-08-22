import type { Conversation } from '../lib/types'

type Props = {
    item: Conversation
    onSave: (id: number) => void
    onAddTags: (id: number) => void
    onPin: (id: number, current: 0 | 1) => void
}

export default function MessageCard({ item, onSave, onAddTags, onPin }: Props) {
    const created = new Date(item.created_at).toLocaleString()
    return (
        <div className="message-card">
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                    <div className="user-bubble p-3 mb-2">
                        <div className="text-xs opacity-60 mb-1">You • {created}</div>
                        <div className="whitespace-pre-wrap">{item.question}</div>
                    </div>
                    <div className="assistant-bubble p-3">
                        <div className="text-xs opacity-60 mb-1">Assistant</div>
                        <div className="whitespace-pre-wrap leading-relaxed">{item.answer}</div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                        {item.tags?.map(tag => (
                            <span key={tag} className="tag-chip">#{tag}</span>
                        ))}
                    </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                    {!item.is_saved ? (
                        <button className="btn" onClick={() => onSave(item.id)}>💾 Save to KB</button>
                    ) : (
                        <div className="flex gap-2">
                            <button className="btn" onClick={() => onAddTags(item.id)}>🏷️ Tags</button>
                            <button className="btn" onClick={() => onPin(item.id, item.pinned)}>
                                {item.pinned ? '📌 Unpin' : '📌 Pin'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}