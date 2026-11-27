/* GRUPO 1. Menú móvil, carrusel manual y año del pie de página. */
(() => {
    'use strict';
    const button = document.querySelector('#menu-toggle');
    const nav = document.querySelector('#navigation');
    const mobile = window.matchMedia('(max-width: 760px)');
    function setMenu(open) {
        nav.classList.toggle('is-open', open);
        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        button.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    }
    button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', event => {
        if (!nav.contains(event.target) && !button.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && nav.classList.contains('is-open')) {
            setMenu(false); button.focus();
        }
    });
    mobile.addEventListener('change', () => setMenu(false));

    const slides = [
        {image:'torta-lilo-stitch.webp', title:'Tortas temáticas', alt:'Torta personalizada Lilo y Stitch'},
        {image:'torta-15-anios.webp', title:'Celebraciones elegantes', alt:'Torta azul para quince años'},
        {image:'pack-dulces-tematicos.webp', title:'Mesas dulces', alt:'Dulces para fiestas temáticas'}
    ];
    const dots = [...document.querySelectorAll('[data-slide]')];
    dots.forEach(dot => dot.addEventListener('click', () => {
        const index = Number(dot.dataset.slide);
        const slide = slides[index];
        const image = document.querySelector('#hero-image');
        image.src = '../assets/' + slide.image;
        image.alt = slide.alt;
        document.querySelector('#hero-caption').textContent = slide.title;
        document.querySelector('.hero-note span').textContent = `0${index + 1} / 03`;
        dots.forEach((item, i) => {
            item.classList.toggle('active', i === index);
            item.setAttribute('aria-pressed', String(i === index));
        });
    }));
    document.querySelector('#year').textContent = new Date().getFullYear();
})();
