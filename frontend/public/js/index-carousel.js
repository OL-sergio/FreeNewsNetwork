const homepageUtils = window.FNNHomepageUtils;

document.addEventListener('DOMContentLoaded', () => {
  const topNewsStory = document.getElementById('topNewsStory');
  const popularNewsCarousel = document.querySelector('#myCarousel .carousel-inner');

  if (topNewsStory) {
    loadTopNewsStory(topNewsStory);
  }

  if (popularNewsCarousel) {
    homepageUtils.loadPopularNews(popularNewsCarousel, createCarouselSlide);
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
    if (image) {
      image.alt = article.title || 'Top news image';
      image.onerror = () => {
        image.onerror = null;
        image.src = homepageUtils.getNewsImageFallback();
      };
      if (article.urlToImage) {
        const imageLoader = new Image();
        imageLoader.onload = () => {
          image.src = article.urlToImage;
        };
        imageLoader.onerror = () => {
          image.src = homepageUtils.getNewsImageFallback();
        };
        imageLoader.src = article.urlToImage;
      }
    }

    const source = container.querySelector('h5');
    if (source) source.textContent = article.source?.name || 'Top news';
    const title = container.querySelector('h4');
    if (title) title.textContent = article.title || 'Untitled article';
    const description = container.querySelector('h1');
    if (description) description.textContent = article.description || '';
    const date = container.querySelector('#topNewsDate');
    if (date) date.textContent = homepageUtils.formatPublishedDate(article.publishedAt);
  } catch (error) {
    console.error('Unable to load top news story:', error);
  }
}

function createCarouselSlide(article, index) {
  const slide = document.createElement('div');
  slide.className = `carousel-item${index === 0 ? ' active' : ''}`;
  slide.style.minHeight = '38rem';
  slide.style.backgroundColor = '#343a40';
  slide.style.backgroundImage = `linear-gradient(rgb(0 0 0 / 40%), rgb(0 0 0 / 75%)), url("${homepageUtils.getNewsImageFallback()}")`;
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
  source.className = 'my-3 p-3 article-title';
  source.textContent = article.source?.name || 'Popular news';

  const title = document.createElement('h1');
  title.className = 'mb-3 accordion-header fw-bold';
  title.textContent = article.title || 'Untitled article';
  homepageUtils.limitTextToTwoLines(title);

  const description = document.createElement('p');
  description.className = 'mb-2';
  description.textContent = article.description || '';
  homepageUtils.limitTextToTwoLines(description);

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
