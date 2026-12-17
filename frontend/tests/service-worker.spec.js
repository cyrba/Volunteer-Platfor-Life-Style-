
import { test, expect } from '@playwright/test';

const CACHE_NAME = 'voltu-uploads-v1';

test('Service Worker сохраняет фотографию и отдаёт её из кэша офлайн', async ({
  page,
  context,
}) => {
  // 1. Открываем сайт
  await page.goto('/');

  // Ждём, пока Service Worker начнёт управлять страницей
  await page.waitForFunction(
    () => navigator.serviceWorker.controller !== null,
    null,
    { timeout: 15000 }
  );

  // 2. Ждём появления фотографий в Cache Storage
  await page.waitForFunction(
    async (cacheName) => {
      const cache = await caches.open(cacheName);
      const requests = await cache.keys();

      return requests.some(request =>
        new URL(request.url).pathname.startsWith('/uploads/')
      );
    },
    CACHE_NAME,
    { timeout: 20000 }
  );

  // 3. Получаем путь к одной сохранённой фотографии
  const imagePath = await page.evaluate(async (cacheName) => {
    const cache = await caches.open(cacheName);
    const requests = await cache.keys();

    const imageRequest = requests.find(request =>
      new URL(request.url).pathname.startsWith('/uploads/')
    );

    return new URL(imageRequest.url).pathname;
  }, CACHE_NAME);

  console.log('Тестируем фотографию:', imagePath);

  // 4. Удаляем фотографию из кэша,
  // чтобы проверить её повторное сохранение
  await page.evaluate(async ({ cacheName, imagePath }) => {
    const cache = await caches.open(cacheName);
    const url = new URL(imagePath, location.origin);

    await cache.delete(url.href, { ignoreVary: true });
  }, { cacheName: CACHE_NAME, imagePath });

  // 5. Загружаем фотографию через Service Worker
  const firstLoad = await page.evaluate(async (imagePath) => {
    const start = performance.now();

    const response = await fetch(imagePath, {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Ошибка загрузки: ${response.status}`);
    }

    const blob = await response.blob();

    return {
      duration: performance.now() - start,
      size: blob.size,
      contentType: response.headers.get('content-type'),
    };
  }, imagePath);

  expect(firstLoad.size).toBeGreaterThan(0);

  // 6. Ждём, пока Service Worker запишет фотографию в кэш
  await page.waitForFunction(
    async ({ cacheName, imagePath }) => {
      const cache = await caches.open(cacheName);
      const url = new URL(imagePath, location.origin);

      return Boolean(await cache.match(url.href));
    },
    { cacheName: CACHE_NAME, imagePath },
    { timeout: 10000 }
  );

  // 7. Отключаем сеть
  await context.setOffline(true);

  try {
    // 8. Повторно запрашиваем фотографию без сети
    const offlineResult = await page.evaluate(async (imagePath) => {
      const start = performance.now();

      const response = await fetch(imagePath, {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`Ошибка получения из кэша: ${response.status}`);
      }

      const blob = await response.blob();

      return {
        duration: performance.now() - start,
        size: blob.size,
        contentType: response.headers.get('content-type'),
      };
    }, imagePath);

    // 9. Проверяем результат
    expect(offlineResult.size).toBe(firstLoad.size);

    console.log('Первая загрузка:', firstLoad.duration.toFixed(2), 'мс');
    console.log('Загрузка офлайн:', offlineResult.duration.toFixed(2), 'мс');
    console.log('Размер фотографии:', offlineResult.size, 'байт');

    console.log('УСПЕХ: фотография доступна без сети!');
  } finally {
    await context.setOffline(false);
  }
});
