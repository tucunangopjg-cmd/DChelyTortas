/* GRUPO 2. Ventanas flotantes: abrir, cerrar, fondo y ayuda. */
'use strict';
const Ventanas = (() => {
    const dialogs = [...document.querySelectorAll('dialog')];
    let toastTimer;
    function abrir(id) {
        const dialog = document.getElementById(id);
        dialogs.forEach(item => { if (item.open && item !== dialog) item.close(); });
        if (!dialog.open) dialog.showModal();
        document.body.classList.add('dialog-open');
    }
    function cerrar(id) {
        const dialog = document.getElementById(id);
        if (dialog.open) dialog.close();
    }
    function aviso(message) {
        const toast = document.querySelector('#toast');
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
    }
    dialogs.forEach(dialog => {
        dialog.querySelectorAll('[data-close], [data-close-link]').forEach(button =>
            button.addEventListener('click', () => cerrar(dialog.id)));
        // Clic fuera del rectángulo de la ventana, no al pulsar su contenido.
        dialog.addEventListener('click', event => {
            const rect = dialog.getBoundingClientRect();
            if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom)) cerrar(dialog.id);
        });
        // El evento close también se ejecuta cuando el usuario pulsa Escape.
        dialog.addEventListener('close', () => {
            if (!dialogs.some(item => item.open)) document.body.classList.remove('dialog-open');
        });
    });
    document.querySelectorAll('[data-help]').forEach(button =>
        button.addEventListener('click', () => abrir('help-dialog')));
    return {abrir, cerrar, aviso};
})();
