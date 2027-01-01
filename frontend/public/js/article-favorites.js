document.addEventListener('DOMContentLoaded', function () {
  const favoriteButton = document.getElementById('favorite-article');
  const status = document.getElementById('favorite-status');

  if (!favoriteButton) {
    return;
  }

  const articleUrl = favoriteButton.dataset.articleUrl;
  const article = JSON.parse(favoriteButton.dataset.article);
  const icon = favoriteButton.querySelector('i');
  const label = favoriteButton.querySelector('span');
  const isAuthenticated = favoriteButton.dataset.authenticated === 'true';
  let isSaved = false;

  function setStatus(message, includeSignIn) {
    status.replaceChildren(document.createTextNode(message));

    if (includeSignIn) {
      status.append(' ');
      const signInLink = document.createElement('a');
      signInLink.href = '/login';
      signInLink.textContent = 'Sign in';
      status.append(signInLink);
    }
  }

  function setSavedState(saved) {
    isSaved = saved;
    favoriteButton.setAttribute('aria-pressed', String(saved));
    favoriteButton.setAttribute('aria-label', saved ? 'Remove saved article' : 'Save article');
    icon.classList.toggle('bi-star-fill', saved);
    icon.classList.toggle('bi-star', !saved);
    label.textContent = saved ? 'Saved' : 'Save article';
    favoriteButton.classList.toggle('btn-warning', saved);
    favoriteButton.classList.toggle('btn-outline-warning', !saved);
  }

  async function getResponse(response) {
    const body = await response.json();
    if (!response.ok) {
      const error = new Error(body.message || 'Unable to save this article right now.');
      error.status = response.status;
      throw error;
    }
    return body;
  }

  async function loadSavedState() {
    favoriteButton.disabled = true;
    try {
      const response = await fetch(`/api/articles/saved?url=${encodeURIComponent(articleUrl)}`);
      const result = await getResponse(response);
      setSavedState(result.saved === true);
    } catch (error) {
      if (error.status !== 401) {
        console.error('Unable to load saved article status:', error);
      }
      if (error.status === 401) {
        setStatus('You must be logged in to save articles.', true);
      } else {
        setStatus(error.message);
      }
    } finally {
      favoriteButton.disabled = false;
    }
  }

  if (isAuthenticated) {
    loadSavedState();
  }

  favoriteButton.addEventListener('click', async function () {
    favoriteButton.disabled = true;
    setStatus('');

    try {
      const response = isSaved
        ? await fetch(`/api/articles/saved?url=${encodeURIComponent(articleUrl)}`, {
            method: 'DELETE',
          })
        : await fetch('/api/articles/saved', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ article }),
          });
      const result = await getResponse(response);
      setSavedState(result.saved === true);
      setStatus(
        isSaved ? 'Article saved to your account.' : 'Article removed from your saved articles.',
      );
    } catch (error) {
      if (error.status !== 401) {
        console.error('Unable to update saved article:', error);
      }
      if (error.status === 401) {
        setStatus('You must be logged in to save articles.', true);
      } else {
        setStatus(error.message || 'Unable to save this article right now.');
      }
    } finally {
      favoriteButton.disabled = false;
    }
  });
});
