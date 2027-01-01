document.addEventListener('DOMContentLoaded', function () {
  const articleGrid = document.getElementById('article-grid');
  const newsFilters = document.getElementById('newsFilters');
  const viewMoreButton = document.getElementById('view-more-articles');
  const viewMoreContainer = document.getElementById('view-more-articles-container');

  if (!articleGrid) {
    return;
  }

  const initialCount = Number(viewMoreButton?.dataset.initialCount || viewMoreButton?.dataset.visibleCount) || 12;
  let articleCards = Array.from(articleGrid.querySelectorAll('[data-article-card]'));
  let visibleCount = Number(viewMoreButton?.dataset.visibleCount) || initialCount;
  let activeRequestId = 0;

  function updateVisibility() {
    articleCards.forEach(function (card, index) {
      card.classList.remove('d-none');
      card.hidden = index >= visibleCount;
    });

    if (viewMoreContainer) {
      viewMoreContainer.classList.remove('d-none');
      viewMoreContainer.hidden = articleCards.length <= visibleCount;
    }

    if (viewMoreButton) {
      viewMoreButton.hidden = articleCards.length <= visibleCount;
      viewMoreButton.dataset.visibleCount = String(visibleCount);
    }
  }

  function setActiveFilter(category) {
    if (!newsFilters) {
      return;
    }

    newsFilters.querySelectorAll('[data-category]').forEach(function (link) {
      link.classList.toggle('active', link.dataset.category === category);
    });
  }

  function createAlertMessage(message, type) {
    const column = document.createElement('div');
    column.className = 'col-12';

    const alert = document.createElement('div');
    alert.className = `alert alert-${type} text-center`;
    alert.setAttribute('role', 'alert');
    alert.textContent = message;

    column.append(alert);
    return column;
  }

  function applyLineClamp(element) {
    element.style.display = '-webkit-box';
    element.style.webkitBoxOrient = 'vertical';
    element.style.webkitLineClamp = '2';
    element.style.overflow = 'hidden';
  }

  function createArticleCard(article, index) {
    const column = document.createElement('div');
    column.className = 'col d-flex';
    column.dataset.articleCard = '';
    column.hidden = index >= visibleCount;

    const card = document.createElement(article.url ? 'a' : 'article');
    card.className = 'card card-cover overflow-hidden text-bg-light rounded-3 shadow-lg w-100';
    card.style.minHeight = '350px';
    card.style.position = 'relative';

    if (article.url) {
      card.classList.add('text-decoration-none');
      card.href = '/view-article';
      card.dataset.articleDetail = '';
      card.dataset.article = JSON.stringify(article);
      card.setAttribute('aria-label', `Read article: ${article.title || 'Untitled article'}`);
    }

    const image = document.createElement('img');
    image.src = article.urlToImage || '/images/news-image-error.svg';
    image.className = 'card-img-top article-img';
    image.alt = article.title || 'News article';
    image.onerror = function () {
      image.onerror = null;
      image.src = '/images/news-image-error.svg';
    };

    const source = document.createElement('strong');
    source.className = 'article-title position-absolute top-0 end-0 m-3 p-2';
    source.style.zIndex = '1';
    source.textContent = article.source && article.source.name ? article.source.name : 'News';

    const body = document.createElement('div');
    body.className = 'd-flex flex-column px-5 py-2';
    body.style.minHeight = '150px';

    const date = document.createElement('h6');
    date.className = 'pt-4 my-2 mx-0 lh-1';
    if (article.publishedAt) {
      const parsedDate = new Date(article.publishedAt);
      date.textContent = Number.isNaN(parsedDate.getTime())
        ? 'Date unavailable'
        : parsedDate.toLocaleDateString();
    } else {
      date.textContent = 'Date unavailable';
    }

    const title = document.createElement('h4');
    title.className = 'pt-0 mt-0 mb-1 lh-base fw-bold';
    title.style.fontSize = '1.6rem';
    title.textContent = article.title || 'Untitled article';
    applyLineClamp(title);

    const description = document.createElement('p');
    description.className = 'my-2 pb-4';
    description.textContent = article.description || 'No description available.';
    applyLineClamp(description);

    body.append(date, title, description);
    card.append(image, source, body);
    column.append(card);
    return column;
  }

  async function loadCategoryArticles(category, pushHistory) {
    const requestId = ++activeRequestId;
    setActiveFilter(category);
    articleGrid.setAttribute('aria-busy', 'true');

    if (pushHistory) {
      window.history.pushState(
        { category },
        '',
        `/articles?category=${encodeURIComponent(category)}`,
      );
    }

    try {
      const response = await fetch(`/api/news/category?category=${encodeURIComponent(category)}`);
      const news = await response.json();

      if (requestId !== activeRequestId) {
        return;
      }

      if (!response.ok) {
        throw new Error(news.message || 'Unable to load articles');
      }

      const articles = Array.isArray(news.articles) ? news.articles : [];
      visibleCount = initialCount;

      if (articles.length) {
        articleCards = articles.map(createArticleCard);
        articleGrid.replaceChildren(...articleCards);
      } else {
        articleCards = [];
        articleGrid.replaceChildren(
          createAlertMessage(`No ${category} articles are available right now.`, 'secondary'),
        );
      }

      updateVisibility();
    } catch (error) {
      if (requestId !== activeRequestId) {
        return;
      }

      console.error('Unable to load filtered articles:', error);
      articleCards = [];
      articleGrid.replaceChildren(
        createAlertMessage(error.message || 'Unable to load articles', 'danger'),
      );
      updateVisibility();
    } finally {
      if (requestId === activeRequestId) {
        articleGrid.removeAttribute('aria-busy');
      }
    }
  }

  if (viewMoreButton) {
    viewMoreButton.addEventListener('click', function () {
      visibleCount = Math.min(visibleCount * 2, articleCards.length);
      updateVisibility();
    });
  }

  if (newsFilters) {
    newsFilters.addEventListener('click', function (event) {
      const filterLink = event.target.closest('[data-category]');

      if (!filterLink || !newsFilters.contains(filterLink)) {
        return;
      }

      event.preventDefault();
      loadCategoryArticles(filterLink.dataset.category, true);
    });
  }

  window.addEventListener('popstate', function () {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category') || 'general';
    loadCategoryArticles(category, false);
  });
});
