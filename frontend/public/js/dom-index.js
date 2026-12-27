document.addEventListener('DOMContentLoaded', () => {
  const searchForm = document.getElementById('searchForm');
  const searchBtn = document.getElementById('searchBtn');
  const searchInput = document.getElementById('searchInput');
  const newsCards = document.getElementById('newsCards');
  const mostViewedNewsCards = document.getElementById('mostViewedNewsCards');
  const newsFilters = document.getElementById('newsFilters');
  const popularNewsCarousel = document.querySelector('#myCarousel .carousel-inner');

  if (searchForm && searchBtn && searchInput) {
    searchBtn.addEventListener('click', (e) => {
      const isExpanded = searchForm.classList.contains('expanded');
      const hasValue = searchInput.value.trim().length > 0;

      if (!isExpanded) {
        e.preventDefault();
        searchForm.classList.add('expanded');
        searchInput.focus();
      } else if (hasValue) {
        searchForm.submit();
      } else {
        searchForm.classList.remove('expanded');
      }
    });

    document.addEventListener('click', (e) => {
      if (!searchForm.contains(e.target)) {
        searchForm.classList.remove('expanded');
      }
    });
  }

  const topNewsStory = document.getElementById('topNewsStory');

  if (newsCards) {
    loadNews(newsCards, 'general');
  }

  if (topNewsStory) {
    loadTopNewsStory(topNewsStory);
  }

  if (mostViewedNewsCards) {
    loadPopularNews(mostViewedNewsCards, createNewsCard, '/api/news/most-viewed');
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

  if (popularNewsCarousel) {
    loadPopularNews(popularNewsCarousel, createCarouselSlide);
  }
});

async function loadTopNewsStory(container) {
  try {
    const response = await fetch('/api/news/top-story');
    const news = await response.json();

    if (!response.ok) {
      throw new Error(news.message || 'Unable to load top news story');
    }

    const article = news.articles?.[0];
    if (!article) return;

    const storyLink = container.querySelector('#topNewsStoryLink');
    if (article.url && storyLink) {
      storyLink.href = '/view-article';
      storyLink.dataset.article = JSON.stringify(article);
      storyLink.dataset.articleDetail = '';
      storyLink.setAttribute(
        'aria-label',
        `View top story: ${article.title || 'Untitled article'}`,
      );
      storyLink.classList.add('text-decoration-none');
    }

    const image = container.querySelector('.top-news-image');
    image.alt = article.title || 'Top news image';
    image.onerror = () => {
      image.onerror = null;
      image.src = getNewsImageFallback();
    };
    if (article.urlToImage) {
      const imageLoader = new Image();
      imageLoader.onload = () => {
        image.src = article.urlToImage;
      };
      imageLoader.onerror = () => {
        image.src = getNewsImageFallback();
      };
      imageLoader.src = article.urlToImage;
    }

    container.querySelector('h5').textContent = article.source?.name || 'Top news';
    container.querySelector('h4').textContent = article.title || 'Untitled article';
    container.querySelector('h1').textContent = article.description || '';
    container.querySelector('#topNewsDate').textContent = formatPublishedDate(article.publishedAt);
  } catch (error) {
    console.error('Unable to load top news story:', error);
  }
}

async function loadPopularNews(container, renderArticle, endpoint = '/api/news/popular') {
  try {
    const response = await fetch(endpoint);
    const news = await response.json();

    if (!response.ok) {
      throw new Error(news.message || 'Unable to load popular news');
    }

    const articles = Array.isArray(news.articles) ? news.articles.slice(0, 3) : [];
    container.replaceChildren(...articles.map(renderArticle));
  } catch (error) {
    console.error('Unable to load popular news:', error);
  }
}

function createCarouselSlide(article, index) {
  const slide = document.createElement('div');
  slide.className = `carousel-item${index === 0 ? ' active' : ''}`;
  slide.style.minHeight = '38rem';
  slide.style.backgroundColor = '#343a40';
  slide.style.backgroundImage = `linear-gradient(rgb(0 0 0 / 40%), rgb(0 0 0 / 75%)), url("${getNewsImageFallback()}")`;
  slide.style.backgroundSize = 'cover';
  slide.style.backgroundPosition = 'center';

  if (article.urlToImage) {
    const image = new Image();
    image.onload = () => {
      slide.style.backgroundImage = `linear-gradient(rgb(0 0 0 / 40%), rgb(0 0 0 / 75%)), url("${article.urlToImage}")`;
    };
    image.src = article.urlToImage;
  }

  const container = document.createElement('div');
  container.className = 'container';
  const caption = document.createElement('div');
  caption.className = 'carousel-caption text-start';
  caption.style.marginBottom = '8rem';

  const source = document.createElement('h5');
  source.className = 'my-3 p-3 news-type-bg';
  source.textContent = article.source?.name || 'Popular news';

  const title = document.createElement('h1');
  title.className = 'mb-3 accordion-header fw-bold';
  title.textContent = article.title || 'Untitled article';
  limitTextToTwoLines(title);

  const description = document.createElement('p');
  description.className = 'mb-2';
  description.textContent = article.description || '';
  limitTextToTwoLines(description);

  const link = document.createElement('a');
  link.className =
    'd-block mt-4 text-start link-light link-offset-2 link-underline-opacity-0 link-underline-opacity-100-hover';
  if (article.url) {
    link.href = '/view-article';
    link.dataset.article = JSON.stringify(article);
    link.dataset.articleDetail = '';
    link.textContent = 'Read more';
  }

  caption.append(source, title, description);
  if (article.url) {
    caption.append(link);
  }
  container.append(caption);
  slide.append(container);
  return slide;
}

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
  card.className =
    'card card-cover overflow-hidden text-bg-light rounded-3 shadow-lg';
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
  category.className = 'news-type-bg position-absolute top-0 end-0 m-3 p-2';
  category.style.zIndex = '1';
  category.textContent = article.source?.name || 'News';

  const image = document.createElement('img');
  image.src = article.urlToImage || getNewsImageFallback();
  image.alt = article.title || 'News article image';
  image.className = 'card-img-top article-img';
  image.onerror = () => {
    image.onerror = null;
    image.src = getNewsImageFallback();
  };
  card.append(image, category);

  const content = document.createElement('div');
  content.className = 'd-flex flex-column px-5 py-2';
  content.style.minHeight = '150px';

  const date = document.createElement('h6');
  date.className = 'pt-4 my-2 mx-0 lh-1';
  date.textContent = formatPublishedDate(article.publishedAt);

  const title = document.createElement('h4');
  title.className = 'pt-0 mt-0 mb-1 lh-base fw-bold';
  title.style.fontSize = '1.6rem';
  title.textContent = article.title || 'Untitled article';
  limitTextToTwoLines(title);

  const description = document.createElement('p');
  description.className = 'my-2 pb-4';
  description.textContent = article.description || '';
  limitTextToTwoLines(description);

  content.append(date, title, description);
  card.append(content);
  column.append(card);
  return column;
}

function getNewsImageFallback() {
  return '/images/news-image-error.svg';
}

function limitTextToTwoLines(element) {
  element.style.display = '-webkit-box';
  element.style.webkitBoxOrient = 'vertical';
  element.style.webkitLineClamp = '2';
  element.style.overflow = 'hidden';
}

function formatPublishedDate(date) {
  if (!date) {
    return 'Date unavailable';
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'Date unavailable';
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parsedDate);
}

