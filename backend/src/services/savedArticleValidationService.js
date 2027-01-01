function isHttpUrl(value, optional = false) {
  if (optional && (value === undefined || value === null || value === '')) {
    return true;
  }

  if (typeof value !== 'string') {
    return false;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeArticle(article) {
  if (
    !article ||
    typeof article !== 'object' ||
    Array.isArray(article) ||
    typeof article.title !== 'string' ||
    article.title.length > 1000 ||
    typeof article.url !== 'string' ||
    article.url.length > 2048 ||
    !isHttpUrl(article.url) ||
    (article.urlToImage && article.urlToImage.length > 2048) ||
    !isHttpUrl(article.urlToImage, true)
  ) {
    return null;
  }

  return {
    title: article.title,
    author: typeof article.author === 'string' ? article.author.slice(0, 255) : '',
    description: typeof article.description === 'string' ? article.description.slice(0, 10000) : '',
    content: typeof article.content === 'string' ? article.content.slice(0, 12000) : '',
    contentIsExcerpt: article.contentIsExcerpt === true,
    url: article.url,
    urlToImage: article.urlToImage || '',
    publishedAt: typeof article.publishedAt === 'string' ? article.publishedAt.slice(0, 100) : '',
    source: {
      name:
        article.source && typeof article.source.name === 'string'
          ? article.source.name.slice(0, 200)
          : 'Unknown source',
    },
  };
}

module.exports = {
  isHttpUrl,
  normalizeArticle,
};
