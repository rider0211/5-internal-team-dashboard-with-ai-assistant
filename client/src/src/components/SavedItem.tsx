import type { Conversation } from '../lib/types'

type Props = {
    item: Conversation
    onPin: (id: number, current: 0 | 1) => void
}

export default function SavedItem({ item, onPin }: Props) {
    return (
        <li className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition">
            <div className="flex items-start justify-between gap-2">
                <div>
                    <div className="text-sm font-medium line-clamp-2">{item.answer}</div>
                    <div className="text-xs opacity-70 mt-1">Q: {item.question}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                        {item.tags?.map(tag => <span key={tag} className="tag-chip">#{tag}</span>)}
                    </div>
                </div>
                <button
                    className="btn"
                    title={item.pinned ? 'Unpin' : 'Pin'}
                    onClick={() => onPin(item.id, item.pinned)}
                >
                    {item.pinned ? '📌' : '📍'}
                </button>
            </div>
        </li>
    )
}