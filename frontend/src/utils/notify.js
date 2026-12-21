
export function showNotice({
    text,
    eventTitle = '',
    timeLabel = '',
    onClose
} = {}) {
    document.querySelector('.notice-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.className = 'notice-overlay';

    const card = document.createElement('div');
    card.className = 'notice-card';

    const message = document.createElement('p');
    message.className = 'notice-text';
    message.textContent = text || '';

    if (eventTitle) {
        message.appendChild(document.createElement('br'));
        message.appendChild(
            document.createTextNode(`«${eventTitle}»`)
        );
    }

    const footer = document.createElement('div');
    footer.className = 'notice-footer';

    const okButton = document.createElement('button');
    okButton.type = 'button';
    okButton.className = 'notice-ok';
    okButton.textContent = 'OK';
    footer.appendChild(okButton);

    if (timeLabel) {
        const time = document.createElement('span');
        time.className = 'notice-time';

        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');

        time.textContent = `${timeLabel}: ${hh}:${mm}`;
        footer.appendChild(time);
    }

    card.appendChild(message);
    card.appendChild(footer);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    function close() {
        document.removeEventListener('keydown', onKeyDown);
        overlay.remove();

        if (typeof onClose === 'function') {
            onClose();
        }
    }

    function onKeyDown(event) {
        if (event.key === 'Escape' || event.key === 'Enter') {
            event.preventDefault();
            close();
        }
    }

    okButton.addEventListener('click', close);

    overlay.addEventListener('click', event => {
        if (event.target === overlay) close();
    });

    document.addEventListener('keydown', onKeyDown);
    okButton.focus();
}


export function showConfirm({
    text,
    eventTitle = ''
} = {}) {
    document.querySelector('.notice-overlay')?.remove();

    return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'notice-overlay';

        const card = document.createElement('div');
        card.className = 'notice-card';

        const message = document.createElement('p');
        message.className = 'notice-text';
        message.textContent = text || '';

        if (eventTitle) {
            message.appendChild(document.createElement('br'));
            message.appendChild(
                document.createTextNode(`«${eventTitle}»`)
            );
        }

        const footer = document.createElement('div');
        footer.className = 'notice-footer';

        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.className = 'notice-ok';
        cancelButton.textContent = 'Отмена';

        const confirmButton = document.createElement('button');
        confirmButton.type = 'button';
        confirmButton.className = 'notice-ok';
        confirmButton.textContent = 'Подтвердить';

        footer.appendChild(cancelButton);
        footer.appendChild(confirmButton);

        card.appendChild(message);
        card.appendChild(footer);
        overlay.appendChild(card);
        document.body.appendChild(overlay);

        let closed = false;

        function close(result) {
            if (closed) return;
            closed = true;

            document.removeEventListener('keydown', onKeyDown);
            overlay.remove();
            resolve(result);
        }

        function onKeyDown(event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                close(false);
            }

            if (event.key === 'Enter') {
                event.preventDefault();
                close(true);
            }
        }

        cancelButton.addEventListener('click', () => close(false));
        confirmButton.addEventListener('click', () => close(true));

        overlay.addEventListener('click', event => {
            if (event.target === overlay) close(false);
        });

        document.addEventListener('keydown', onKeyDown);
        cancelButton.focus();
    });
}
