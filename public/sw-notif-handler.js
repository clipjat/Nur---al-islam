self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const targetTab = typeof data.targetTab === 'string' ? data.targetTab : 'dashboard';
  const surahId = typeof data.surahId === 'number' ? data.surahId : undefined;
  const kidsQuery = typeof data.kidsQuery === 'string' ? data.kidsQuery : undefined;

  const params = new URLSearchParams();
  params.set('tab', targetTab);
  if (surahId) params.set('surahId', String(surahId));
  if (kidsQuery) params.set('kidsQuery', kidsQuery);
  const targetUrl = `/?${params.toString()}`;

  event.waitUntil(
    self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.postMessage({
            type: 'NOOR_NOTIF_CLICK',
            targetTab,
            surahId,
            kidsQuery,
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
