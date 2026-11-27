const Boleta = (() => {
    const colors = {cream:'#fffaf6', pink:'#a84964', dark:'#83334b', ink:'#392a2b', light:'#f9eaf0', line:'#eadbd7', muted:'#705e5c'};
    const money = n => n == null ? 'Por cotizar' : Catalogo.money(n);
    function image(src) {
        return new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }
    async function generar(pedido) {
        const canvas = document.createElement('canvas');
        canvas.width = 900;
        const ctx = canvas.getContext('2d');
        const logo = await image('../assets/logo.jpg');
        const photos = await Promise.all(pedido.items.map(item => item.image ? image(item.image) : null));
        const font = (size, bold = false, serif = false) => {ctx.font = `${bold ? 'bold ' : ''}${size}px ${serif ? 'Georgia' : 'Arial'}`;};
        function wrap(value, width, size = 22, bold = false) {
            font(size, bold);
            const lines = [];
            for (const paragraph of String(value).split('\n')) {
                let line = '';
                for (const word of paragraph.split(/\s+/)) {
                    if (!word) continue;
                    if (ctx.measureText(word).width > width) {
                        if (line) {lines.push(line); line = '';}
                        for (const ch of word) {
                            if (line && ctx.measureText(line + ch).width > width) {lines.push(line); line = '';}
                            line += ch;
                        }
                    } else if (line && ctx.measureText(line + ' ' + word).width > width) {
                        lines.push(line); line = word;
                    } else line += (line ? ' ' : '') + word;
                }
                lines.push(line);
            }
            return lines;
        }
        const fields = [ ['Cliente',pedido.nombre],['Correo',pedido.correo],['Celular',pedido.celular],['Fecha del evento',pedido.fecha],['Entrega','A domicilio'],['Dirección',pedido.direccion] ];
        const fieldRows = fields.map(([label,value]) => ({label, lines:wrap(value, 525, 23)}));
        const fieldHeight = fieldRows.reduce((h,r) => h + Math.max(44,r.lines.length*30+14), 0);
        const rows = pedido.items.map(item => ({item, name:wrap(item.name, 265, 23, true), desc:wrap(item.unit || 'Personalización por coordinar', 265, 19)}));
        const rowHeight = row => Math.max(112, row.name.length*28 + row.desc.length*24 + 28);
        const notes = wrap(pedido.detalles, 740, 23);
        const h = 248 + 64 + fieldHeight + 35 + 70 + 48 + rows.reduce((n,r)=>n+rowHeight(r),0) + 36 + 112 + 35 + 68 + notes.length*31 + 26 + 158;
        canvas.height = h;
        function box(x,y,w,h,fill,r=0,stroke=null) {
            ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
            if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}
        }
        function text(value,x,y,size=23,color=colors.ink,bold=false,align='left',serif=false) {
            font(size,bold,serif);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(String(value),x,y);
        }
        function crop(img,x,y,w,h,r) {
            if(!img)return;
            ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip();
            const scale=Math.max(w/img.width,h/img.height), dw=img.width*scale, dh=img.height*scale;
            ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
        }
        box(0,0,900,h,colors.cream);box(20,20,860,h-40,'#ffffff',25,colors.line);
        for(let x=20;x<880;x+=43)box(x,20,43,18,(x-20)%86===0?'#eeb3c3':'#f9eaf0',8);
        crop(logo,52,55,150,150,75);
        text('D’CHELY TORTAS',232,58,19,colors.pink,true);
        text('Boleta de pedido',230,88,49,colors.dark,true,'left',true);
        text('Pastelería artesanal · Chiclayo, Perú',232,151,23,colors.muted);
        box(52,211,796,55,colors.light,12);
        text(pedido.numero,72,225,23,colors.dark,true);
        text(pedido.emision,828,226,21,colors.dark,false,'right');
        let y=286;
        function section(title) {text(title,65,y,30,colors.dark,true,'left',true);y+=48;}
        section('Datos del cliente');
        box(52,y,796,fieldHeight+14,colors.cream,14,colors.line);
        y+=7;
        for(const row of fieldRows){
            text(row.label,70,y+10,21,colors.muted,true);
            row.lines.forEach((line,i)=>text(line,300,y+9+i*30,23));
            y+=Math.max(44,row.lines.length*30+14);
        }
        y+=34;section('Detalle del pedido');
        box(52,y,796,46,colors.dark,10);
        text('Producto',68,y+11,20,'white',true);text('Cant.',510,y+11,20,'white',true,'center');text('P. unit.',675,y+11,20,'white',true,'right');text('Importe',830,y+11,20,'white',true,'right');y+=46;
        rows.forEach((r,i)=>{
            const rh=rowHeight(r);box(52,y,796,rh,i%2?colors.cream:'#fff',0,colors.line);
            if(photos[i])crop(photos[i],65,y+12,76,76,10);else {box(65,y+12,76,76,colors.light,10);text('♡',103,y+29,31,colors.pink,true,'center');}
            r.name.forEach((line,j)=>text(line,154,y+12+j*28,23,colors.ink,true));
            r.desc.forEach((line,j)=>text(line,154,y+12+r.name.length*28+j*24,19,colors.muted));
            text(r.item.qty,510,y+22,22,colors.ink,false,'center');
            text(money(r.item.price),675,y+22,20,colors.ink,false,'right');
            text(money(r.item.price==null?null:r.item.qty*r.item.price),830,y+22,20,colors.dark,true,'right');y+=rh;
        });
        y+=22;box(52,y,796,110,colors.light,14);
        text('TOTAL REFERENCIAL',72,y+20,22,colors.dark,true);
        text(pedido.totalTexto,828,y+14,35,colors.dark,true,'right');
        text('Pago y costo de entrega por confirmar',72,y+67,21,colors.muted);y+=143;
        section('Personalización y observaciones');
        box(52,y,796,notes.length*31+26,colors.cream,12,colors.line);
        notes.forEach((line,i)=>text(line,73,y+13+i*31,23));y+=notes.length*31+48;
        box(52,y,796,69,colors.pink,14);text('¡Gracias por tu preferencia!  ♡',450,y+18,28,'white',true,'center',true);
        text('Hecho con amor para endulzar tus momentos.',450,y+82,21,colors.dark,false,'center');
        text('Detalle de solicitud · No es un comprobante tributario.',450,y+112,18,colors.muted,false,'center');
        return canvas;
    }
    return {generar};
})();
