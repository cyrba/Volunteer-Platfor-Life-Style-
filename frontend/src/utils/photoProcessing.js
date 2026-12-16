const WEBP_TYPE = 'image/webp';
const WEBP_EXTENSION = '.webp';

export async function compressPhoto(
    file,
    { maxSize = 1600, quality = 0.82 } = {}
) {
    const image = await createImageBitmap(file);

    const scale = Math.min(
        1,
        maxSize / Math.max(image.width, image.height)
    );

    const width = Math.round(image.width * scale);
    const height = Math.round(image.height * scale);

    // Уже сжатые WEBP подходящего размера не обрабатываем повторно
    if (scale === 1 && file.size <= 500 * 1024 && file.type === WEBP_TYPE) {
        image.close();
        return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');

    // Белый фон для фотографий с прозрачностью
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.drawImage(image, 0, 0, width, height);
    image.close();

    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
            result => {
                if (result) {
                    resolve(result);
                } else {
                    reject(new Error('Не удалось сжать фотографию'));
                }
            },
            WEBP_TYPE,
            quality
        );
    });

    return new File(
        [blob],
        file.name.replace(/\.[^.]+$/, '') + WEBP_EXTENSION,
        {
            type: WEBP_TYPE,
            lastModified: Date.now(),
        }
    );
}

export async function cropPreviewPhoto(
    file,
    { width, height, offsetX = 0, offsetY = 0 }
) {
    if (!width || !height) {
        throw new Error('Не удалось определить область фотографии');
    }

    const image = await createImageBitmap(file);

    const scale = Math.max(
        width / image.width,
        height / image.height
    );

    const displayWidth = image.width * scale;
    const displayHeight = image.height * scale;

    // Определяем выбранную область исходной фотографии
    const left = (width - displayWidth) / 2 + offsetX;
    const top = (height - displayHeight) / 2 + offsetY;

    const sourceX = Math.max(0, Math.min(
        image.width - width / scale,
        -left / scale
    ));

    const sourceY = Math.max(0, Math.min(
        image.height - height / scale,
        -top / scale
    ));

    const sourceWidth = width / scale;
    const sourceHeight = height / scale;

    // Создаём итоговое изображение
    const canvas = document.createElement('canvas');

    canvas.width = 1200;
    canvas.height = Math.round(
        1200 * height / width
    );

    const ctx = canvas.getContext('2d');

    ctx.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height
    );

    image.close();

    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(result => {
            if (result) {
                resolve(result);
            } else {
                reject(new Error('Не удалось обработать фотографию'));
            }
        }, WEBP_TYPE, 0.82);
    });

    return new File(
        [blob],
        file.name.replace(/\.[^.]+$/, '') + WEBP_EXTENSION,
        { type: WEBP_TYPE }
    );
}
