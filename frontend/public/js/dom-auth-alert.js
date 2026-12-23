(function () {
  const timeoutMs = 15000;
  const container = document.getElementById('login-alert-container');
  const alertNode = document.getElementById('login-alert');

  if (!alertNode || !container) return;

  // Set dismissal cookie (expires in 30 days) to prevent alert re-render on refresh
  function setDismissalCookie() {
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `dismissed_welcome_alert=1; path=/; expires=${expires}`;
  }

  // Auto-remove after timeout
  const timer = setTimeout(() => {
    removeAlert();
  }, timeoutMs);

  // Function to remove alert with fade effect if bootstrap is present
  function removeAlert() {
    if (!alertNode) return;

    if (window.bootstrap && bootstrap.Alert) {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alertNode);
      bsAlert.close();
    } else {
      setDismissalCookie();
      container.remove();
    }
  }

  // Stop timer if user closes manually via Bootstrap close button
  alertNode.addEventListener('close.bs.alert', () => {
    clearTimeout(timer);
    setDismissalCookie();
  });

  // Completely remove the outer container from DOM after the alert is gone
  alertNode.addEventListener('closed.bs.alert', () => {
    container.remove();
  });
})();
