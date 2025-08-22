import { db } from '../db/index.js';
import { tagQueries } from '../db/queries.js';

export function upsertTagsAndLink(conversationId, tagNames = []) {
    // Use the DB handle to create a transaction
    const trx = db.transaction((names) => {
        for (const name of names) {
            if (!name) continue;
            tagQueries.insertTag.run(name);
            const found = tagQueries.getTag.get(name);
            if (found?.id) {
                tagQueries.link.run(conversationId, found.id);
            }
        }
    });
    trx(tagNames);
}
