import 'dotenv/config';

export const config = {
    port: process.env.PORT || 4000,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    dbFile: process.env.DATABASE_FILE || 'assistant.db',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    openaiKey: process.env.OPENAI_API_KEY,
};