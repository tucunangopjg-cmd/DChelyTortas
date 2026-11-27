/* GRUPO 3. Catálogo, filtros, detalles y selección temporal de productos. */
'use strict';
const Catalogo = (() => {
    const cards = [...document.querySelectorAll('.product-card')];
    // El arreglo se construye desde las tarjetas HTML; no existe base de datos.
    const products = cards.map(card => ({
        id: card.dataset.id, category: card.dataset.category,
        price: Number(card.dataset.price), unit: card.dataset.unit,
        name: card.querySelector('h3').textContent,
        description: card.querySelector('.description').textContent,
        tag: card.querySelector('.product-tag').textContent,
        image: card.querySelector('img').getAttribute('src'),
        alt: card.querySelector('img').alt
    }));
    const cart = []; // Solo memoria RAM del navegador; se pierde al recargar.
    const money = value => 'S/ ' + value.toFixed(2);
    const search = document.querySelector('#search');
    const filters = [...document.querySelectorAll('[data-filter]')];
    const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let category = 'todos';
    let selected = null;
    function filtrar() {
        const term = normalize(search.value.trim());
        let count = 0;
        cards.forEach((card, i) => {
            const product = products[i];
            const match = (category === 'todos' || product.category === category) &&
                normalize(product.name + ' ' + product.description + ' ' + product.tag).includes(term);
            card.hidden = !match;
            if (match) count++;
        });
        document.querySelector('#results').textContent = `${count} ${count === 1 ? 'producto' : 'productos'}`;
        document.querySelector('#empty-products').hidden = count !== 0;
    }
    function setCategory(value) {
        category = value;
        filters.forEach(button => {
            const active = button.dataset.filter === category;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });
        filtrar();
    }
    filters.forEach(button => button.addEventListener('click', () => setCategory(button.dataset.filter)));
    search.addEventListener('input', filtrar);
    document.querySelectorAll('[data-category-link]').forEach(link => link.addEventListener('click', () => {
        search.value = ''; setCategory(link.dataset.categoryLink);
    }));

    // Detalle del producto: modificación dinámica del DOM y evento change/input.
    const quantity = document.querySelector('#quantity');
    const detailTotal = document.querySelector('#detail-total');
    const add = document.querySelector('#add-product');
    function updateDetail() {
        const valid = quantity.checkValidity() && quantity.value !== '';
        add.disabled = !valid;
        detailTotal.textContent = valid && selected ? `Subtotal estimado: ${money(selected.price * Number(quantity.value))}` : 'Indica una cantidad entera de 1 a 100.';
    }
    function showProduct(product) {
        selected = product;
        const image = document.querySelector('#detail-image');
        image.src = product.image; image.alt = product.alt;
        document.querySelector('#product-title').textContent = product.name;
        document.querySelector('#detail-tag').textContent = product.tag;
        document.querySelector('#detail-description').textContent = product.description;
        document.querySelector('#detail-price').textContent = `${money(product.price)} / ${product.unit}`;
        document.querySelector('#detail-unit').textContent = product.unit;
        quantity.value = 1; updateDetail();
        Ventanas.abrir('product-dialog');
    }
    cards.forEach((card, i) => card.querySelectorAll('[data-detail]').forEach(button =>
        button.addEventListener('click', () => showProduct(products[i]))));
    quantity.addEventListener('input', updateDetail);
    quantity.addEventListener('change', updateDetail);
    add.addEventListener('click', () => {
        if (!selected || !quantity.checkValidity() || quantity.value === '') return;
        if (!addItem(selected, Number(quantity.value))) { alert('El máximo por producto es 100.'); return; }
        Ventanas.cerrar('product-dialog');
        Ventanas.aviso('Producto agregado a tu selección.');
    });

    // Selección: arreglos, operadores, ciclos, creación de nodos y eventos.
    const items = document.querySelector('#cart-items');
    const total = () => cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const productSelect = document.querySelector('#product-select');
    const orderQuantity = document.querySelector('#order-quantity');
    const orderMessage = document.querySelector('#order-message');
    function addItem(product, qty) {
        if (!product || !Number.isInteger(qty) || qty < 1 || qty > 100) return false;
        const existing = cart.find(item => item.id === product.id);
        if (existing && existing.qty + qty > 100) return false;
        if (existing) existing.qty += qty;
        else cart.push({ ...product, qty });
        renderCart();
        return true;
    }
    document.querySelector('#order-add').addEventListener('click', () => {
        const product = products.find(item => item.id === productSelect.value);
        if (!product) { orderMessage.textContent = 'Selecciona un producto del catálogo.'; productSelect.focus(); return; }
        if (!orderQuantity.reportValidity() || !orderQuantity.value) { orderMessage.textContent = 'Indica una cantidad de 1 a 100.'; return; }
        if (!addItem(product, Number(orderQuantity.value))) { orderMessage.textContent = 'El máximo por producto es 100.'; return; }
        productSelect.value = ''; productSelect.setCustomValidity(''); orderQuantity.value = 1;
        orderMessage.textContent = 'Producto agregado a tu pedido.';
    });
    productSelect.addEventListener('change', () => { productSelect.setCustomValidity(''); orderMessage.textContent = ''; });
    const flotante = document.querySelector('#whatsapp-flotante');

    flotante.addEventListener('click', (event) => {
        const numero = ContactoTienda.whatsapp.trim();

        if (!/^[1-9]\d{6,14}$/.test(numero)) {
            event.preventDefault();
            Ventanas.aviso('El WhatsApp de la pastelería está pendiente de configuración.');
            return;
        }

        // Si el cliente solo quiere preguntar, abre el chat con este saludo.
        let mensaje = 'Hola, D’ChelyTortas. Deseo hacer una consulta.';

        // Si ya seleccionó productos, incluye las cantidades y el total actual.
        if (cart.length > 0) {
            const productos = cart.map(item =>
                `• ${item.qty} × ${item.name} — ${money(item.qty * item.price)}`
            );

            mensaje = [
                'Hola, D’ChelyTortas. Deseo consultar sobre estos productos.:',
                ...productos,
                `Total referencial: ${money(total())}`,
                'Espero pronto su respuesta,¡Gracias!.'
            ].join('\n');
        }

        flotante.href = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
        flotante.target = '_blank';
        flotante.rel = 'noopener noreferrer';
    });
    function renderCart() {
        items.replaceChildren();
        if (!cart.length) {
            const empty = document.createElement('p'); empty.textContent = 'Tu selección está vacía.'; items.append(empty);
        }
        cart.forEach(item => {
            const row = document.createElement('div'); row.className = 'cart-row';
            const image = document.createElement('img'); image.src = item.image; image.alt = '';
            const info = document.createElement('div');
            const title = document.createElement('strong'); title.textContent = item.name;
            const price = document.createElement('span'); price.textContent = `${money(item.price * item.qty)} · ${item.unit}(s)`;
            const controls = document.createElement('div'); controls.className = 'cart-qty';
            const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'Disminuir ' + item.name); minus.disabled = item.qty <= 1;
            const count = document.createElement('span'); count.textContent = item.qty;
            const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Aumentar ' + item.name); plus.disabled = item.qty >= 100;
            minus.addEventListener('click', () => { if (item.qty > 1) item.qty--; renderCart(); });
            plus.addEventListener('click', () => { if (item.qty < 100) item.qty++; renderCart(); });
            controls.append(minus, count, plus); info.append(title, price, controls);
            const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'text-button cart-remove'; remove.textContent = 'Quitar'; remove.setAttribute('aria-label', 'Quitar ' + item.name);
            remove.addEventListener('click', () => { cart.splice(cart.indexOf(item), 1); renderCart(); });
            row.append(image, info, remove); items.append(row);
        });
        document.querySelector('#cart-count').textContent = cart.reduce((sum, item) => sum + item.qty, 0);
        document.querySelector('#cart-total').textContent = money(total());
        document.querySelector('#cart-clear').disabled = !cart.length;
        document.querySelector('#cart-continue').disabled = !cart.length;
        const whatsapp = document.querySelector('#cart-whatsapp');
        const numero = ContactoTienda.whatsapp.trim();
        const configurado = /^[1-9]\d{6,14}$/.test(numero);

        whatsapp.hidden = !cart.length || !configurado;
        document.querySelector('#whatsapp-info').hidden = !cart.length || configurado;

        if (configurado) {
            const mensaje = cart.length ? [
                'Hola, D’ChelyTortas. Quisiera consultar la disponibilidad de estos productos:',
                ...cart.map(item => `• ${item.qty} × ${item.name} — ${money(item.qty * item.price)}`),
                `Total referencial: ${money(total())}`,
                '¿Podrían ayudarme a coordinar el pedido?'
            ].join('\n') : 'Hola, D’ChelyTortas. Quisiera hacer una consulta.';

            flotante.target = '_blank';
            flotante.rel = 'noopener noreferrer';
            flotante.href = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
            whatsapp.href = flotante.href;
        } else {
            flotante.href = '#contacto';
            whatsapp.removeAttribute('href');
        }
        const summary = document.querySelector('#selected-summary');
        summary.replaceChildren();
        if (!cart.length) {
            const empty = document.createElement('p'); empty.className = 'small'; empty.textContent = 'Aún no tienes productos seleccionados.'; summary.append(empty); return;
        }
        const table = document.createElement('table'); table.className = 'order-table';
        const head = table.createTHead().insertRow();
        ['Producto', 'Cant.', 'Importe', ''].forEach(label => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; head.append(th); });
        const body = table.createTBody();
        cart.forEach(item => {
            const row = body.insertRow();
            const name = row.insertCell(); name.textContent = item.name;
            const unit = document.createElement('small'); unit.textContent = money(item.price) + ' / ' + item.unit; name.append(unit);
            const qtyCell = row.insertCell();
            const input = document.createElement('input'); input.type = 'number'; input.min = '1'; input.max = '100'; input.step = '1'; input.value = item.qty; input.setAttribute('aria-label', 'Cantidad de ' + item.name);
            input.addEventListener('change', () => {
                const n = Number(input.value);
                if (!Number.isInteger(n) || n < 1 || n > 100) { input.value = item.qty; return; }
                item.qty = n; renderCart();
            });
            qtyCell.append(input);
            row.insertCell().textContent = money(item.price * item.qty);
            const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'text-button'; remove.textContent = 'Quitar'; remove.setAttribute('aria-label', 'Quitar ' + item.name);
            remove.addEventListener('click', () => { cart.splice(cart.indexOf(item), 1); renderCart(); });
            row.insertCell().append(remove);
        });
        const footer = document.createElement('div'); footer.className = 'order-total';
        const label = document.createElement('span'); label.textContent = 'Total referencial';
        const amount = document.createElement('strong'); amount.textContent = money(total()); footer.append(label, amount);
        summary.append(table, footer);
    }
    document.querySelector('#open-cart').addEventListener('click', () => { renderCart(); Ventanas.abrir('cart-dialog'); });
    document.querySelector('#cart-clear').addEventListener('click', () => {
        if (cart.length && confirm('¿Deseas vaciar tu selección?')) { cart.length = 0; renderCart(); }
    });
    document.querySelector('#cart-continue').addEventListener('click', () => {
        if (!cart.length) return;
        productSelect.value = ''; productSelect.setCustomValidity(''); orderQuantity.value = 1; orderMessage.textContent = '';
        Ventanas.cerrar('cart-dialog');
        document.querySelector('#contacto').scrollIntoView();
        document.querySelector('[name="nombre"]').focus({ preventScroll: true });
    });
    renderCart();
    return { seleccion: () => cart.map(item => ({ ...item })), buscar: id => products.find(item => item.id === id), total, money };
})();
