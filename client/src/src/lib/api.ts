import type { Conversation, TagCloudItem } from './types'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

type AskResponse = Conversation | { error: string }

async function json<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
    const res = await fetch(input, init);
    const ct = res.headers.get('content-type') || '';
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status} ${res.statusText}: ${text.slice(0, 200)}`);
    }
    if (!ct.includes('application/json')) {
        const text = await res.text();
        throw new Error(`Expected JSON, got ${ct}: ${text.slice(0, 200)}`);
    }
    return res.json() as Promise<T>;
}

export function ask(message: string): Promise<AskResponse> {
    return json<AskResponse>(`${BASE}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ message })
    });
}

export function getRecent(limit = 50): Promise<Conversation[]> {
    return json<Conversation[]>(`${BASE}/api/recent?limit=${limit}`);
}

export function saveAnswer(id: number, tags: string[] = []): Promise<Conversation> {
    return json<Conversation>(`${BASE}/api/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ id, tags })
    });
}

export function addTags(id: number, tags: string[] = []): Promise<{ id: number; tags: string[] }> {
    return json<{ id: number; tags: string[] }>(`${BASE}/api/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ id, tags })
    });
}

export function togglePin(id: number, pinned: boolean): Promise<Conversation> {
    return json<Conversation>(`${BASE}/api/pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ id, pinned })
    });
}

export function getSaved(query = '', tag = ''): Promise<Conversation[]> {
    const url = new URL(`${BASE}/api/saved`);
    if (query) url.searchParams.set('query', query);
    if (tag) url.searchParams.set('tag', tag);
    return json<Conversation[]>(url.toString());
}

export function getTagsCloud(): Promise<TagCloudItem[]> {
    return json<TagCloudItem[]>(`${BASE}/api/tags-cloud`);
}
