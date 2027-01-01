document.addEventListener('DOMContentLoaded', function () {
  const filters = document.getElementById('favoritesTypeFilters');
  const emptyMessage = document.getElementById('favorites-filter-empty');

  if (!filters || !emptyMessage) {
    return;
  }

  filters.addEventListener('click', function (event) {
    const filterLink = event.target.closest('[data-favorite-type-filter]');
    if (!filterLink || !filters.contains(filterLink)) {
      return;
    }

    event.preventDefault();
    const selectedType = filterLink.dataset.favoriteTypeFilter;
    const cards = document.querySelectorAll('[data-favorite-card]');
    let visibleCount = 0;

    filters.querySelectorAll('[data-favorite-type-filter]').forEach(function (link) {
      const active = link === filterLink;
      link.classList.toggle('active', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    cards.forEach(function (card) {
      const matches = !selectedType || card.dataset.favoriteType === selectedType;
      card.classList.toggle('d-none', !matches);
      if (matches) {
        visibleCount += 1;
      }
    });

    emptyMessage.hidden = visibleCount > 0;
  });
});
