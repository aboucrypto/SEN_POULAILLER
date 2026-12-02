const CACHE = 'sadikh-poulailler-v4';

const CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './assets/logo.jpg'
];

// INSTALLATION
self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);

      for (const file of CORE) {
        try {
          const response = await fetch(
            new Request(file, { cache: 'reload' })
          );

          if (response.ok) {
            await cache.put(file, response);
          }
        } catch (error) {
          console.log('Fichier non téléchargé :', file);
        }
      }

      await self.skipWaiting();
    })()
  );
});

// ACTIVATION
self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith('sadikh-poulailler-') &&
            key !== CACHE
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// RESEAU ET MODE HORS LIGNE
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin
  ) return;

  // Pages HTML : priorité au réseau
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put('./index.html', response.clone());
          }

          return response;
        } catch (error) {
          return await caches.match(request) ||
                 await caches.match('./index.html') ||
                 new Response('Application hors ligne.', {
                   status: 503,
                   headers: {
                     'Content-Type': 'text/plain; charset=utf-8'
                   }
                 });
        }
      })()
    );
    return;
  }

  // JavaScript, CSS, images et autres fichiers :
  // ne jamais remplacer un fichier par index.html.
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const saved = await caches.match(request, {
          ignoreSearch: true
        });

        if (saved) return saved;

        return new Response('Fichier indisponible hors ligne.', {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8'
          }
        });
      }
    })()
  );
});

// NOTIFICATIONS PUSH
self.addEventListener('push', event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = {
      title: 'SADIKH SERVICES',
      body: 'Nouvelle alerte du poulailler.'
    };
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title || 'SADIKH SERVICES',
      {
        body: data.body || 'Consultez votre bulletin du poulailler.',
        icon: './assets/logo.jpg',
        badge: './assets/logo.jpg',
        tag: data.tag || 'sadikh-poulailler',
        data: { url: './' }
      }
    )
  );
});

// CLIC SUR UNE NOTIFICATION
self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(async windowClients => {
      for (const client of windowClients) {
        if ('focus' in client) {
          await client.focus();
          return;
        }
      }

      return clients.openWindow('./');
    })
  );
});
