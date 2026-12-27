document.addEventListener('DOMContentLoaded', function () {
  const favoriteButton = document.getElementById('favorite-article');
  const status = document.getElementById('favorite-status');

  if (!favoriteButton) {
    return;
  }

  const storageKey = 'free-news-network-favorites';
  const articleUrl = favoriteButton.dataset.articleUrl;
  const icon = favoriteButton.querySelector('i');
  const label = favoriteButton.querySelector('span');

  function readFavorites() {
    const storedFavorites = window.localStorage.getItem(storageKey);

    if (!storedFavorites) {
      return [];
    }

    const favorites = JSON.parse(storedFavorites);
    if (!Array.isArray(favorites) || favorites.some((favorite) => typeof favorite !== 'string')) {
      throw new Error('Saved favorites have an invalid format.');
    }

    return favorites;
  }

  function setFavoriteState(isFavorite) {
    favoriteButton.setAttribute('aria-pressed', String(isFavorite));
    favoriteButton.setAttribute(
      'aria-label',
      isFavorite ? 'Remove article from favorites' : 'Add article to favorites',
    );
    icon.classList.toggle('bi-star-fill', isFavorite);
    icon.classList.toggle('bi-star', !isFavorite);
    label.textContent = isFavorite ? 'Favorited' : 'Add to favorites';
    favoriteButton.classList.toggle('btn-warning', isFavorite);
    favoriteButton.classList.toggle('btn-outline-warning', !isFavorite);
  }

  try {
    setFavoriteState(readFavorites().includes(articleUrl));
  } catch (error) {
    console.error('Unable to load article favorites:', error);
    favoriteButton.disabled = true;
    status.textContent = 'Favorites could not be loaded in this browser.';
    return;
  }

  favoriteButton.addEventListener('click', function () {
    try {
      const favorites = readFavorites();
      const isFavorite = favorites.includes(articleUrl);
      const updatedFavorites = isFavorite
        ? favorites.filter((favorite) => favorite !== articleUrl)
        : [...favorites, articleUrl];

      window.localStorage.setItem(storageKey, JSON.stringify(updatedFavorites));
      setFavoriteState(!isFavorite);
      status.textContent = isFavorite ? 'Removed from favorites.' : 'Added to favorites.';
    } catch (error) {
      console.error('Unable to save article favorite:', error);
      status.textContent = 'Unable to save this favorite in your browser.';
    }
  });
});
