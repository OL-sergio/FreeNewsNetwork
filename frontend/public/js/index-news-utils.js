window.FNNHomepageUtils = {
  getNewsImageFallback() {
    return '/images/news-image-error.svg';
  },

  limitTextToTwoLines(element) {
    element.style.display = '-webkit-box';
    element.style.webkitBoxOrient = 'vertical';
    element.style.webkitLineClamp = '2';
    element.style.overflow = 'hidden';
  },

  formatPublishedDate(date) {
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
  },

  async loadPopularNews(container, renderArticle, endpoint = '/api/news/popular') {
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
  },
};
