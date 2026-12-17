
import { test, expect } from '@playwright/test';

const SITE = 'https://voltpu.ru/';
const IMAGE_PATH =
  '/uploads/events/13c54d7b-6971-4d58-9aa5-99d4f1cc2a32.jpg';

test('сравнение первой и повторной загрузки изображения', async ({
  page,
}) => {
  await page.goto(SITE);

  await page.waitForFunction(
    () => !!navigator.serviceWorker.controller,
    null,
    { timeout: 15000 }
  );

  const results = await page.evaluate(async (path) => {
    const cache = await caches.open('voltu-uploads-v1');
    const url = new URL(path, location.origin).href;
    const measurements = [];

    async function measure() {
      const start = performance.now();

      const response = await fetch(path, { cache: 'no-store' });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const blob = await response.blob();

      return {
        time: performance.now() - start,
        size: blob.size,
      };
    }

    for (let i = 0; i < 5; i++) {
      // Удаляем только тестируемое изображение из кэша.
      await cache.delete(url);

      // Первая загрузка — с сервера.
      const first = await measure();

      // Ждём, пока Service Worker сохранит изображение.
      await new Promise((resolve, reject) => {
        const deadline = performance.now() + 5000;

        async function check() {
          if (await cache.match(url)) {
            resolve();
          } else if (performance.now() > deadline) {
            reject(new Error('Изображение не попало в кэш'));
          } else {
            setTimeout(check, 50);
          }
        }

        check();
      });

      // Повторная загрузка — из Service Worker Cache.
      const second = await measure();

      measurements.push({
        attempt: i + 1,
        first: Number(first.time.toFixed(2)),
        second: Number(second.time.toFixed(2)),
        size: first.size,
      });
    }

    const average = key =>
      measurements.reduce((sum, item) => sum + item[key], 0) /
      measurements.length;

    const firstAverage = average('first');
    const secondAverage = average('second');

    return {
      measurements,
      firstAverage: Number(firstAverage.toFixed(2)),
      secondAverage: Number(secondAverage.toFixed(2)),
      improvement: Number(
        ((1 - secondAverage / firstAverage) * 100).toFixed(1)
      ),
    };
  }, IMAGE_PATH);

  for (const item of results.measurements) {
    expect(item.size).toBeGreaterThan(0);
    expect(item.first).toBeGreaterThan(0);
    expect(item.second).toBeGreaterThan(0);
  }

  console.log('\nРЕЗУЛЬТАТЫ ЗАМЕРОВ:');
  console.table(results.measurements);
  console.log(`Средняя первая загрузка: ${results.firstAverage} мс`);
  console.log(`Средняя повторная загрузка: ${results.secondAverage} мс`);
  console.log(`Разница: ${results.improvement}%`);
});
