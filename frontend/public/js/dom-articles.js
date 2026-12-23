document.addEventListener('DOMContentLoaded', function () {
  const articleGrid = document.getElementById('article-grid');
  const viewMoreButton = document.getElementById('view-more-articles');

  if (!articleGrid || !viewMoreButton) {
    return;
  }

  const articleCards = Array.from(articleGrid.querySelectorAll('[data-article-card]'));
  let visibleCount = Number(viewMoreButton.dataset.visibleCount);

  viewMoreButton.addEventListener('click', function () {
    visibleCount = Math.min(visibleCount * 2, articleCards.length);

    articleCards.forEach(function (card, index) {
      card.hidden = index >= visibleCount;
    });

    if (visibleCount >= articleCards.length) {
      viewMoreButton.hidden = true;
    }
  });
});
