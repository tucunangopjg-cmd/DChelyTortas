(() => {
    'use strict';
    const form = document.querySelector('#contact-form');
    const date = document.querySelector('#event-date');
    const destination = document.querySelector('#email-destination');
    const permission = document.querySelector('#email-permission');
    const emailButton = document.querySelector('#send-email-order');
    const download = document.querySelector('#download-summary');
    const preview = document.querySelector('#receipt-preview');
    const status = document.querySelector('#send-status');
    const today = new Date();
    date.min = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
    let pedido = null, canvas = null, sending = false, revision = 0;
    function notice(text, error = false) {
        status.textContent = text;
        status.classList.toggle('send-error', error);
    }
    [form.elements.nombre, form.elements.mensaje].forEach(field => field.addEventListener('input', () => field.setCustomValidity('')));
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if(sending) return;
        const data = new FormData(form);
        const value = key => String(data.get(key) || '').trim();
        form.elements.nombre.setCustomValidity(value('nombre') ? '' : 'Escribe tu nombre.');
        form.elements.mensaje.setCustomValidity(value('mensaje') ? '' : 'Escribe los detalles del pedido.');
        if(!form.reportValidity()) return;
        const select = document.querySelector('#product-select');
        if (select.value) {
            select.setCustomValidity('Pulsa Agregar para incluir este producto en tu pedido, o deja la selección vacía.');
            select.reportValidity(); select.setCustomValidity(''); return;
        }
        let items = Catalogo.seleccion();
        if (!items.length) items = [{name:'Pedido personalizado',qty:1,price:null,unit:'Por coordinar'}];
        const chosen = items.map(item => `${item.qty} × ${item.name}`).join('; ');
        const total = items.every(item=>item.price!=null) ? items.reduce((sum,item)=>sum+item.price*item.qty,0) : null;
        const now = new Date();
        const current = {
            numero: 'PED-'+now.getTime().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,6).toUpperCase(),
            emision: now.toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short',timeZone:'America/Lima'}),
            nombre:value('nombre'),correo:value('correo'),celular:value('celular')||'No indicado',
            fecha:value('fecha')?value('fecha').split('-').reverse().join('/'):'Por definir',
            modalidad:'Delivery',direccion:value('direccion')||'Por coordinar',producto:chosen,
            detalles:value('mensaje'),items,totalTexto:total==null?'Por cotizar':Catalogo.money(total)
        };
        const token = ++revision;
        pedido = current;canvas = null;preview.hidden = true;download.disabled = true;emailButton.disabled = true;
        destination.value = current.correo;permission.checked = false;
        notice('Preparando la boleta...');Ventanas.abrir('summary-dialog');
        try {
            const result = await Boleta.generar(current);
            if(token!==revision)return;
            canvas = result;preview.src = canvas.toDataURL('image/png');preview.hidden = false;
            download.disabled = false;emailButton.disabled = false;
            notice('Revisa la boleta y confirma el envío a tu correo.');
        } catch(error) {
            if(token!==revision)return;
            console.error(error);emailButton.disabled = false;
            notice('No se pudo generar la imagen. Todavía puedes enviar el detalle por correo.',true);
        }
    });
    emailButton.addEventListener('click', async () => {
        if(!pedido || sending) return;
        if(!permission.checked){notice('Confirma que deseas recibir la boleta.',true);permission.focus();return;}
        const {serviceId,templateId,publicKey,adjuntarImagen} = ConfiguracionPedidos.emailjs;
        if(!serviceId || !templateId || !publicKey){notice('Completa los tres datos de EmailJS en js/configuracion.js.',true);return;}
        const p = pedido;
        const params = {
            to_email:p.correo, correo_cliente:p.correo, nombre:p.nombre, numero:p.numero, emision:p.emision,
            celular:p.celular, fecha:p.fecha, modalidad:p.modalidad, direccion:p.direccion, producto:p.producto,
            detalles:p.detalles, total:p.totalTexto,
            productos:p.items.map(item=>({nombre:item.name,cantidad:item.qty,unidad:item.unit||'Por coordinar',precio:item.price==null?'Por cotizar':Catalogo.money(item.price),importe:item.price==null?'Por cotizar':Catalogo.money(item.price*item.qty)}))
        };
        params.resumen_pedido = `${p.numero}\n${p.emision}\nCliente: ${p.nombre}\nCorreo: ${p.correo}\nCelular: ${p.celular}\nEvento: ${p.fecha}\nEntrega: ${p.modalidad} - ${p.direccion}\n${params.productos.map(i=>`${i.cantidad} × ${i.nombre} — ${i.importe}`).join('\n')}\nTotal referencial: ${p.totalTexto}\nDetalles: ${p.detalles}`;
        if(adjuntarImagen){
            if(!canvas){notice('No hay una imagen disponible. Vuelve a generar la boleta.',true);return;}
            const jpg = canvas.toDataURL('image/jpeg',0.78);
            if(Math.ceil((jpg.length-jpg.indexOf(',')-1)*3/4)>480000){notice('La imagen supera el límite configurado. Desactiva el adjunto para enviar la versión HTML.',true);return;}
            params.boleta_imagen = jpg;
        }
        sending = true;emailButton.disabled = true;emailButton.textContent = 'Enviando boleta...';notice('Enviando al servicio de correo...');
        try {
            const response = await fetch('https://api.emailjs.com/api/v1.0/email/send',{
                method:'POST',headers:{'Content-Type':'application/json'},
                body:JSON.stringify({service_id:serviceId,template_id:templateId,user_id:publicKey,template_params:params})
            });
            if(!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
            notice(`Correo aceptado para ${p.correo}. Revisa también la carpeta de spam.`);
            permission.checked = false;
        } catch(error){console.error('EmailJS:',error);notice('No se pudo enviar. Revisa la plantilla, los identificadores y la consola (F12).',true);}
        finally{sending=false;emailButton.disabled=false;emailButton.textContent='Enviar boleta por correo';}
    });
    download.addEventListener('click',()=>{
        if(!canvas||!pedido)return;
        const link=document.createElement('a');link.href=canvas.toDataURL('image/png');link.download=`boleta-${pedido.numero}.png`;link.click();
    });
})();
