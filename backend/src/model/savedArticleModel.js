const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

function createSavedArticleModel({ query, transaction }) {
  async function save(userId, article) {
    return transaction(async (runQuery) => {
      await runQuery('SELECT pg_advisory_xact_lock($1::int, hashtext($2))', [
        userId,
        article.url,
      ]);
      const existing = await runQuery(
        `SELECT f.favorites_id
         FROM favorites f
         JOIN favorites_url fu ON fu.favorites_id = f.favorites_id
         WHERE f.user_id = $1 AND fu.url = $2
         LIMIT 1`,
        [userId, article.url],
      );

      if (existing.rows.length) {
        const favoriteId = existing.rows[0].favorites_id;
        await runQuery(
          `UPDATE favorites
           SET name_type = $1, author = $2, publhished = $3
           WHERE favorites_id = $4 AND user_id = $5`,
          [article.source.name, article.author, article.publishedAt, favoriteId, userId],
        );
        await runQuery(
          `UPDATE favorites_content
           SET title = $1, description = $2, content_post = $3, content_is_excerpt = $4
           WHERE favorites_id = $5`,
          [
            article.title,
            article.description,
            article.content,
            article.contentIsExcerpt,
            favoriteId,
          ],
        );
        await runQuery(
          `UPDATE favorites_url
           SET url = $1, url_to_image = $2
           WHERE favorites_id = $3`,
          [article.url, article.urlToImage, favoriteId],
        );
        return;
      }

      const favorite = await runQuery(
        `INSERT INTO favorites (name_type, author, publhished, user_id)
         VALUES ($1, $2, $3, $4)
         RETURNING favorites_id`,
        [article.source.name, article.author, article.publishedAt, userId],
      );
      const favoriteId = favorite.rows[0].favorites_id;
      await runQuery(
        `INSERT INTO favorites_content (title, description, content_post, content_is_excerpt, favorites_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          article.title,
          article.description,
          article.content,
          article.contentIsExcerpt,
          favoriteId,
        ],
      );
      await runQuery(
        `INSERT INTO favorites_url (url, url_to_image, favorites_id)
         VALUES ($1, $2, $3)`,
        [article.url, article.urlToImage, favoriteId],
      );
    });
  }

  async function isSaved(userId, articleUrl) {
    const result = await query(
      `SELECT 1
       FROM favorites f
       JOIN favorites_url fu ON fu.favorites_id = f.favorites_id
       WHERE f.user_id = $1 AND fu.url = $2
       LIMIT 1`,
      [userId, articleUrl],
    );
    return result.rows.length > 0;
  }

  async function listForUser(userId, { cursor = null, limit = DEFAULT_PAGE_SIZE } = {}) {
    const result = await query(
      `SELECT
         f.favorites_id,
         f.name_type AS source_name,
         f.author,
         f.publhished AS published_at,
         fc.title,
         fc.description,
         fc.content_post AS content,
         fc.content_is_excerpt,
         fu.url,
         fu.url_to_image
       FROM favorites f
       JOIN favorites_content fc ON fc.favorites_id = f.favorites_id
       JOIN favorites_url fu ON fu.favorites_id = f.favorites_id
       WHERE f.user_id = $1
         AND ($2::integer IS NULL OR f.favorites_id < $2)
       ORDER BY f.favorites_id DESC
       LIMIT $3`,
      [userId, cursor, limit + 1],
    );

    const hasMore = result.rows.length > limit;
    const rows = hasMore ? result.rows.slice(0, limit) : result.rows;
    return {
      articles: rows.map((row) => ({
        title: row.title || '',
        author: row.author || '',
        description: row.description || '',
        content: row.content || '',
        contentIsExcerpt: row.content_is_excerpt === true,
        url: row.url,
        urlToImage: row.url_to_image || '',
        publishedAt: row.published_at || '',
        source: { name: row.source_name || 'Unknown source' },
      })),
      pagination: {
        limit,
        hasMore,
        nextCursor: hasMore ? rows[rows.length - 1].favorites_id : null,
      },
    };
  }

  async function remove(userId, articleUrl) {
    return query(
      `DELETE FROM favorites
       WHERE user_id = $1
         AND favorites_id IN (
           SELECT favorites_id FROM favorites_url WHERE url = $2
         )`,
      [userId, articleUrl],
    );
  }

  return { save, isSaved, listForUser, remove };
}

module.exports = { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, createSavedArticleModel };
