import { config } from '../config/env.js';


export async function moderate(text) {
    const res = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.openaiKey}`,
        },
        body: JSON.stringify({ model: 'omni-moderation-latest', input: text }),
    });
    if (!res.ok) throw new Error(`Moderation failed: ${res.status}`);
    const data = await res.json();
    const flagged = data.results?.[0]?.flagged || false;
    const categories = data.results?.[0]?.categories || {};
    return { flagged, categories };
}