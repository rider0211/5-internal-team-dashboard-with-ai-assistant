import { config } from '../config/env.js';


export async function askOpenAI(userMessage) {
    const sys = 'You are a helpful internal assistant. Answer clearly and concisely. If code helps, include it.';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.openaiKey}`,
        },
        body: JSON.stringify({
            model: config.openaiModel,
            messages: [{ role: 'system', content: sys }, { role: 'user', content: userMessage }],
            temperature: 0.3,
            max_tokens: 600
        }),
    });
    if (!res.ok) {
        const body = await res.text();
        throw new Error(`OpenAI error ${res.status}: ${body}`);
    }
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || '';
}