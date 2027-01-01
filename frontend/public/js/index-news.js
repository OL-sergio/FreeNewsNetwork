document.addEventListener('DOMContentLoaded', () => {
  const newsCards = document.getElementById('newsCards');
  const mostViewedNewsCards = document.getElementById('mostViewedNewsCards');
  const newsFilters = document.getElementById('newsFilters');
  const homepageUtils = window.FNNHomepageUtils;

  if (newsCards) {
    loadNews(newsCards, 'general');
  }

  if (mostViewedNewsCards) {
    homepageUtils.loadPopularNews(
      mostViewedNewsCards,
      createNewsCard,
      '/api/news/most-viewed',
    );
  }

  if (newsFilters && newsCards) {
    newsFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      event.preventDefault();

      newsFilters.querySelectorAll('[data-category]').forEach((filter) => {
        filter.classList.toggle('active', filter === button);
        filter.classList.toggle('btn-warning', filter === button);
        filter.classList.toggle('btn-outline-warning', filter !== button);
      });
      loadNews(newsCards, button.dataset.category);
    });
  }
});

async function loadNews(newsCards, category) {
  try {
    const endpoint =
      category === 'popular'
        ? '/api/news/popular'
        : category === 'all'
          ? '/api/news'
          : `/api/news/category?category=${encodeURIComponent(category)}`;
    const response = await fetch(endpoint);
    const news = await response.json();

    if (!response.ok) {
      throw new Error(news.message || 'Unable to load news');
    }

    const articleLimit = category === 'popular' ? 3 : 8;
    const articles = Array.isArray(news.articles) ? news.articles.slice(0, articleLimit) : [];
    newsCards.replaceChildren(...articles.map(createNewsCard));
  } catch (error) {
    console.error('Unable to load news:', error);
  }
}

function createNewsCard(article) {
  const column = document.createElement('div');
  column.className = 'col d-flex';

  const card = document.createElement(article.url ? 'a' : 'div');
  card.className = 'card card-cover overflow-hidden text-bg-light rounded-3 shadow-lg';
  if (article.url) {
    card.classList.add('text-decoration-none');
    card.href = '/view-article';
    card.dataset.article = JSON.stringify(article);
    card.dataset.articleDetail = '';
    card.setAttribute('aria-label', `View article: ${article.title || 'Untitled article'}`);
  }
  card.style.minHeight = '350px';
  card.style.position = 'relative';

  const category = document.createElement('strong');
  category.className = 'article-title position-absolute top-0 end-0 m-3 p-2';
  category.style.zIndex = '1';
  category.textContent = article.source?.name || 'News';

  const image = document.createElement('img');
  image.src = article.urlToImage || window.FNNHomepageUtils.getNewsImageFallback();
  image.alt = article.title || 'News article image';
  image.className = 'card-img-top article-img';
  image.onerror = () => {
    image.onerror = null;
    image.src = window.FNNHomepageUtils.getNewsImageFallback();
  };
  card.append(image, category);

  const content = document.createElement('div');
  content.className = 'd-flex flex-column px-5 py-2';
  content.style.minHeight = '150px';

  const date = document.createElement('h6');
  date.className = 'pt-4 my-2 mx-0 lh-1';
  date.textContent = window.FNNHomepageUtils.formatPublishedDate(article.publishedAt);

  const title = document.createElement('h4');
  title.className = 'pt-0 mt-0 mb-1 lh-base fw-bold';
  title.style.fontSize = '1.6rem';
  title.textContent = article.title || 'Untitled article';
  window.FNNHomepageUtils.limitTextToTwoLines(title);

  const description = document.createElement('p');
  description.className = 'my-2 pb-4';
  description.textContent = article.description || '';
  window.FNNHomepageUtils.limitTextToTwoLines(description);

  content.append(date, title, description);
  card.append(content);
  column.append(card);
  return column;
}
