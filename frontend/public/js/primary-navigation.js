document.addEventListener('DOMContentLoaded', function () {
  const navigation = document.querySelector('[data-primary-navigation]');

  if (!navigation) {
    return;
  }

  const links = Array.from(navigation.querySelectorAll('[data-nav-item]'));

  function selectLink(selectedLink) {
    links.forEach(function (link) {
      link.classList.toggle('active', link === selectedLink);
    });
  }

  const currentPageLink = links.find(function (link) {
    return link.getAttribute('href') === window.location.pathname;
  });

  if (currentPageLink) {
    selectLink(currentPageLink);
  }

  navigation.addEventListener('click', function (event) {
    const clickedLink = event.target.closest('[data-nav-item]');

    if (clickedLink && navigation.contains(clickedLink)) {
      selectLink(clickedLink);
    }
  });
});
