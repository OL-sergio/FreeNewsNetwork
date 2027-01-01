document.addEventListener('click', function (event) {
  const articleLink = event.target.closest('a[data-article-detail]');

  if (!articleLink || event.defaultPrevented || event.button !== 0) {
    return;
  }

  event.preventDefault();

  if (articleLink.dataset.articleDetail === 'false') {
    return;
  }

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = '/view-article';

  const articleInput = document.createElement('input');
  articleInput.type = 'hidden';
  articleInput.name = 'article';
  articleInput.value = articleLink.dataset.article;

  form.append(articleInput);
  document.body.append(form);
  form.submit();
});
