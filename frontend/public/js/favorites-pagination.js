document.addEventListener('DOMContentLoaded', function () {
  const button = document.getElementById('favorites-load-more');
  const grid = document.getElementById('favorites-article-grid');
  const filters = document.getElementById('favoritesTypeFilters');
  const emptyMessage = document.getElementById('favorites-filter-empty');
  const errorMessage = document.getElementById('favorites-load-error');

  if (!button || !grid) return;

  function appendTypeFilter(type) {
    if (
      !filters ||
      Array.from(filters.querySelectorAll('[data-favorite-type-filter]')).some(
        (link) => link.dataset.favoriteTypeFilter === type,
      )
    )
      return;

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#';
    link.className = 'nav-link px-2 link-body-emphasis news-filter-link';
    link.dataset.favoriteTypeFilter = type;
    link.textContent = type;
    item.append(link);
    filters.append(item);
  }

  function appendArticle(article, selectedType) {
    const type = article.source && article.source.name ? article.source.name : 'News';
    const column = document.createElement('div');
    column.className = 'col d-flex';
    column.dataset.favoriteCard = '';
    column.dataset.favoriteType = type;
    column.classList.toggle('d-none', Boolean(selectedType && selectedType !== type));

    const card = document.createElement('a');
    card.href = '/view-article';
    card.className =
      'card card-cover overflow-hidden text-bg-light rounded-3 shadow-lg w-100 text-decoration-none';
    card.dataset.articleDetail = '';
    card.dataset.article = JSON.stringify(article);
    card.setAttribute('aria-label', `View article: ${article.title || 'Untitled article'}`);
    card.style.cssText = 'min-height: 350px; position: relative';

    const image = document.createElement('img');
    image.src = article.urlToImage || '/images/news-image-error.svg';
    image.className = 'card-img-top article-img';
    image.alt = article.title || 'News article';
    image.addEventListener(
      'error',
      function () {
        image.src = '/images/news-image-error.svg';
      },
      { once: true },
    );

    const source = document.createElement('strong');
    source.className = 'article-title position-absolute top-0 end-0 m-3 p-2';
    source.style.zIndex = '1';
    source.textContent = type;

    const body = document.createElement('div');
    body.className = 'd-flex flex-column px-5 py-2';
    body.style.minHeight = '150px';
    const date = document.createElement('h6');
    date.className = 'pt-4 my-2 mx-0 lh-1';
    date.textContent = article.publishedAt
      ? new Date(article.publishedAt).toLocaleDateString()
      : 'Date unavailable';
    const title = document.createElement('h4');
    title.className = 'pt-0 mt-0 mb-1 lh-base fw-bold';
    title.style.cssText =
      'font-size: 1.6rem; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden';
    title.textContent = article.title || 'Untitled article';
    const description = document.createElement('p');
    description.className = 'my-2 pb-4';
    description.style.cssText =
      'display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden';
    description.textContent = article.description || 'No description available.';
    body.append(date, title, description);
    card.append(image, source, body);
    column.append(card);
    grid.append(column);
    appendTypeFilter(type);
  }

  button.addEventListener('click', async function () {
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Loading...';
    errorMessage.hidden = true;

    try {
      const params = new URLSearchParams({
        cursor: button.dataset.nextCursor,
        limit: button.dataset.pageSize,
      });
      const response = await fetch(`/api/articles/saved/list?${params}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to load more saved articles');

      const activeFilter =
        filters && filters.querySelector('[data-favorite-type-filter][aria-current="true"]');
      const selectedType = activeFilter && activeFilter.dataset.favoriteTypeFilter;
      (result.articles || []).forEach((article) => appendArticle(article, selectedType));

      if (emptyMessage && selectedType) {
        emptyMessage.hidden = grid.querySelectorAll('[data-favorite-card]:not(.d-none)').length > 0;
      }

      if (!result.pagination || !result.pagination.hasMore) {
        button.remove();
        return;
      }
      button.dataset.nextCursor = String(result.pagination.nextCursor);
      button.textContent = 'Load more';
    } catch (error) {
      errorMessage.textContent = error.message || 'Unable to load more saved articles';
      errorMessage.hidden = false;
      button.textContent = 'Try again';
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  });
});
