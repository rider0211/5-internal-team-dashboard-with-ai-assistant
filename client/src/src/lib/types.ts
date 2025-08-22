export type Conversation = {
    id: number
    question: string
    answer: string
    is_saved: 0 | 1
    pinned: 0 | 1
    created_at: string
    tags?: string[]
}

export type TagCloudItem = { name: string; count: number }