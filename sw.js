// ===== SERVICE WORKER =====
// Es un script que el navegador ejecuta "por detrás" de la página.
// Acá lo usamos para guardar una copia de la app, así abre aunque no haya internet.
// Sin service worker, Android no ofrece instalar la app.

// Nombre de la caché. Si algún día cambiás mucho la app y querés
// borrar la copia vieja de los celulares, cambiá v1 por v2.
const CACHE = 'lista-compras-v1';

// Archivos que guardamos apenas se instala
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];

// 1. INSTALACIÓN: se ejecuta una sola vez y guarda los archivos en la caché
self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ARCHIVOS);
    })
  );
  self.skipWaiting(); // activa esta versión sin esperar a cerrar las pestañas
});

// 2. ACTIVACIÓN: borra las cachés viejas (las que tengan otro nombre)
self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(
        nombres
          .filter(function (nombre) { return nombre !== CACHE; })
          .map(function (nombre) { return caches.delete(nombre); })
      );
    })
  );
  self.clients.claim(); // toma el control de las pestañas abiertas
});

// 3. PEDIDOS: estrategia "primero la red, si falla, la caché".
//    Con internet siempre ves la última versión que subiste a GitHub;
//    sin internet, se usa la copia guardada.
self.addEventListener('fetch', function (evento) {
  // Solo manejamos lecturas (GET) de nuestro propio sitio
  if (evento.request.method !== 'GET') return;
  if (new URL(evento.request.url).origin !== self.location.origin) return;

  evento.respondWith(
    fetch(evento.request)
      .then(function (respuesta) {
        // Guardamos una copia actualizada para la próxima vez sin conexión
        const copia = respuesta.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(evento.request, copia);
        });
        return respuesta;
      })
      .catch(function () {
        // Sin red: buscamos en la caché (ignoreSearch ignora lo que va después de "?")
        return caches.match(evento.request, { ignoreSearch: true });
      })
  );
});
