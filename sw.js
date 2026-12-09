const CACHE = 'sadikh-poulailler-v6';

// Adresse réelle de l'application, y compris le sous-dossier GitHub
const BASE = self.registration.scope;

const CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './assets/logo.jpg'
].map(file => new URL(file, BASE).href);

// INSTALLATION : mettre les fichiers essentiels en cache
self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);

      for (const url of CORE) {
        const response = await fetch(
          new Request(url, { cache: 'reload' })
        );

        if (!response.ok) {
          throw new Error('Impossible de télécharger : ' + url);
        }

        await cache.put(url, response);
      }

      await self.skipWaiting();
    })()
  );
});

// ACTIVATION : supprimer les anciens caches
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

  // Navigation : réseau d'abord, cache ensuite
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(
              new URL('./index.html', BASE).href,
              response.clone()
            );
          }

          return response;
        } catch (error) {
          const cache = await caches.open(CACHE);

const cached =
  const cache = await caches.open(CACHE);
const saved = await cache.match(
  request,
  { ignoreSearch: true }
);
  await cache.match(new URL('./index.html', BASE).href);

          return cached || new Response(
            'Application indisponible hors connexion. Ouvrez-la une fois avec Internet.',
            {
              status: 503,
              headers: {
                'Content-Type': 'text/plain; charset=utf-8'
              }
            }
          );
        }
      })()
    );
    return;
  }

  // Fichiers : réseau d'abord, cache en cas de coupure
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
        const saved = await caches.match(
          request,
          { ignoreSearch: true }
        );

        return saved || new Response(
          'Fichier indisponible hors connexion.',
          {
            status: 503,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8'
            }
          }
        );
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
        icon: new URL('./assets/logo.jpg', BASE).href,
        badge: new URL('./assets/logo.jpg', BASE).href,
        tag: data.tag || 'sadikh-poulailler',
        data: { url: BASE }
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

      return clients.openWindow(BASE);
    })
  );
});
