let datosJson = {};
let carrito = []; 
let intervaloCarrusel;
let indiceSlideActual = 0;

// Cargamos datos
fetch('./admin.json')
    .then(res => res.json())
    .then(data => {
        datosJson = data;
        
        renderizarRestaurante();
        
        setTimeout(() => {
            ocultarCarga();
        }, 1500);
    })
    .catch(err => console.error("Error cargando JSON:", err));

const app = document.getElementById('app');

/* --- FUNCIONES DE CARGA Y RENDERIZADO --- */

function ocultarCarga() {
    const loader = document.getElementById('loader');
    const appContainer = document.getElementById('app');
    
    loader.classList.add('fade-out');
    
    appContainer.classList.remove('hidden-opacity');
    appContainer.classList.add('visible-opacity');
    
    setTimeout(() => {
        loader.style.display = 'none';
    }, 500); 
}

function renderizarRestaurante() {
    const estaAbierto = verificarEstadoAbierto(datosJson.restaurante.horarios);
    const claseEstado = estaAbierto ? 'status-open' : 'status-closed';
    const textoEstado = estaAbierto ? 'ABIERTO' : 'CERRADO';

    // 1. Carrusel
    let htmlCarrusel = `<div class="carousel-container" id="carousel">`;
    datosJson.restaurante.carrusel.forEach(img => {
        htmlCarrusel += `<div class="carousel-slide"><img src="${img}" alt="Slide"></div>`;
    });
    htmlCarrusel += `</div>`;

    // 2. Columna Izquierda
    const htmlColumnaIzquierda = `
        <div class="left-column">
            <div class="carousel-wrapper" style="position:relative; border-radius:15px; overflow:hidden;">
                ${htmlCarrusel}
                <button class="carousel-btn prev" onclick="moverCarrusel(-1)">
                    <i class="fas fa-chevron-left"></i>
                </button>
                <button class="carousel-btn next" onclick="moverCarrusel(1)">
                    <i class="fas fa-chevron-right"></i>
                </button>
                <div class="status-badge ${claseEstado}">
                    <i class="fas fa-clock"></i> ${textoEstado}
                </div>
            </div>

            <div class="profile-section">
                <div class="logo-circle">
                    <img src="${datosJson.restaurante.urlLogo}" alt="Logo">
                </div>
                <div class="info-title">
                    <h1>${datosJson.restaurante.nombre}</h1>
                    <div class="info-subtitle">${datosJson.restaurante.subtitulo}</div>
                    <small style="color:#7f8c8d">Horario: ${datosJson.restaurante.horarios.apertura} - ${datosJson.restaurante.horarios.cierre}</small>
                </div>
                
                <div class="action-bar" style="margin-top:15px; display:flex; justify-content:center; gap:20px; font-size:1.2rem; color:var(--primary-color)">
                    <i class="fab fa-whatsapp" title="WhatsApp" style="cursor:pointer" onclick="abrirWhatsappGeneral()"></i>
                    <i class="fas fa-phone-alt" title="Llamar" style="cursor:pointer" onclick="llamarRestaurante()"></i>
                    <i class="fas fa-share-alt" title="Compartir" style="cursor:pointer" onclick="compartirApp()"></i>
                </div>
            </div>
        </div>
    `;

    // 3. Columna Derecha (Menú)
    let htmlColumnaDerecha = '<div class="menu-section">';
    datosJson.menu.forEach((categoria, index) => { 
        // Generamos el ID automáticamente basado en el índice
        const idCat = `cat_${index}`;
        
        htmlColumnaDerecha += `
            <div class="category-wrapper">
                <div class="category-header" onclick="alternarCategoria('${idCat}')">
                    <span>${categoria.titulo}</span>
                    <i class="fas fa-chevron-down"></i>
                </div>
                <div class="category-content" id="${idCat}">
                    ${renderizarProductos(categoria, estaAbierto, index)}
                </div>
            </div>
        `;
    });
    htmlColumnaDerecha += '</div>';

    app.innerHTML = htmlColumnaIzquierda + htmlColumnaDerecha;
    
    iniciarCarrusel();
}

/* --- LÓGICA DE PRODUCTOS --- */

function renderizarProductos(categoria, estaAbierto, indexCat) {
    let htmlItems = '';
    const btnDesactivado = !estaAbierto ? 'disabled style="background:#ccc; cursor:not-allowed"' : '';
    
    categoria.productos.forEach((producto, indexProd) => {
        // ID único para los acordeones de productos complejos
        const idUnico = `opt-${indexCat}-${indexProd}`;

        if (categoria.tipo === 'simple') {
            htmlItems += `
                <div class="menu-item">
                    <div class="item-main">
                        <div class="item-info">
                            <h3>${producto.nombre}</h3>
                            <div class="item-desc">${producto.descripcion || ''}</div>
                            <div class="item-price">$${producto.precio}</div>
                        </div>
                        <button class="btn-add" ${btnDesactivado} onclick="agregarAlCarrito('${producto.nombre}', ${producto.precio})">Agregar</button>
                    </div>
                </div>`;
        } else if (categoria.tipo === 'complejo') {
            let htmlOpciones = '';
            producto.opciones.forEach(opcion => {
                htmlOpciones += `
                    <div class="option-row">
                        <span>${opcion.nombre}</span>
                        <span>
                            <b>$${opcion.precio}</b>
                            <button class="btn-add" ${btnDesactivado} style="margin-left:10px" 
                                onclick="agregarAlCarrito('${producto.nombre} (${opcion.nombre})', ${opcion.precio})">+</button>
                        </span>
                    </div>`;
            });

            htmlItems += `
                <div class="menu-item">
                    <div class="item-main" onclick="alternarOpciones('${idUnico}')">
                        <div class="item-info">
                            <h3>${producto.nombre} <small style="font-size:0.7em; color:var(--accent-color)">(Ver opciones)</small></h3>
                            <div class="item-desc">${producto.descripcion || ''}</div>
                        </div>
                        <i class="fas fa-chevron-circle-down" style="color:#ccc"></i>
                    </div>
                    <div class="item-options" id="${idUnico}">
                        <div style="font-size:0.8rem; margin-bottom:5px; color:#888">Selecciona variante:</div>
                        ${htmlOpciones}
                    </div>
                </div>`;
        }
    });
    return htmlItems;
}

/* --- LÓGICA DEL CARRUSEL --- */

function iniciarCarrusel() {
    if (intervaloCarrusel) clearInterval(intervaloCarrusel);
    intervaloCarrusel = setInterval(() => {
        moverCarrusel(1);
    }, 6000);
}

window.moverCarrusel = function(direccion) {
    const contenedor = document.getElementById('carousel');
    if (!contenedor) return;
    if (event && event.type === 'click') iniciarCarrusel();

    const totalSlides = datosJson.restaurante.carrusel.length;
    indiceSlideActual += direccion;

    if (indiceSlideActual >= totalSlides) {
        indiceSlideActual = 0;
    } else if (indiceSlideActual < 0) {
        indiceSlideActual = totalSlides - 1;
    }

    const anchoSlide = contenedor.offsetWidth;
    contenedor.scrollTo({
        left: indiceSlideActual * anchoSlide,
        behavior: 'smooth'
    });
}

/* --- UTILIDADES Y ESTADO --- */

function verificarEstadoAbierto(horarios) {
    const ahora = new Date();
    const valorActual = ahora.getHours() * 100 + ahora.getMinutes();
    const [aperturaH, aperturaM] = horarios.apertura.split(':').map(Number);
    const [cierreH, cierreM] = horarios.cierre.split(':').map(Number);
    const valorApertura = aperturaH * 100 + aperturaM;
    const valorCierre = cierreH * 100 + cierreM;
    return valorActual >= valorApertura && valorActual < valorCierre;
}

/* --- CARRITO Y BOTONES DE ACCIÓN --- */

window.llamarRestaurante = function() {
    const numeroTelefono = datosJson.restaurante.telefono;
    if (numeroTelefono) {
        window.location.href = `tel:${numeroTelefono}`;
    } else {
        alert("Número de teléfono no disponible");
    }
}

window.abrirWhatsappGeneral = function() {
    const numeroWhatsapp = datosJson.restaurante.whatsapp;
    window.open(`https://wa.me/${numeroWhatsapp}`, '_blank');
}

window.compartirApp = function() {
    if (navigator.share) {
        navigator.share({
            title: datosJson.restaurante.nombre,
            text: `Mira este menú de ${datosJson.restaurante.nombre}!`,
            url: window.location.href
        })
        .catch((error) => console.log('Error al compartir', error));
    } else {
        alert("Copia esta URL para compartir: " + window.location.href);
    }
}

window.agregarAlCarrito = function(nombre, precio) {
    const itemExistente = carrito.find(item => item.nombre === nombre);
    if (itemExistente) {
        itemExistente.cantidad++;
    } else {
        carrito.push({ nombre, precio, cantidad: 1 });
    }
    actualizarInterfazCarrito();
    const fab = document.querySelector('.fab-cart');
    fab.style.transform = "scale(1.2)";
    setTimeout(() => fab.style.transform = "scale(1)", 200);
}

window.cambiarCantidad = function(indice, cambio) {
    carrito[indice].cantidad += cambio;
    if (carrito[indice].cantidad <= 0) {
        carrito.splice(indice, 1);
    }
    actualizarInterfazCarrito();
}

function actualizarInterfazCarrito() {
    const badgeContador = document.getElementById('cartCount');
    const contenedorItems = document.getElementById('cartItems');
    const elTotal = document.getElementById('cartTotal');

    const totalItems = carrito.reduce((suma, item) => suma + item.cantidad, 0);
    badgeContador.innerText = totalItems;

    if (carrito.length === 0) {
        contenedorItems.innerHTML = '<p style="text-align:center; color:#999; margin-top:20px">Tu carrito está vacío</p>';
    } else {
        contenedorItems.innerHTML = carrito.map((item, index) => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <span class="cart-item-name">${item.nombre}</span>
                    <span class="cart-item-price">$${item.precio * item.cantidad}</span>
                </div>
                <div class="qty-controls">
                    <button class="qty-btn" onclick="cambiarCantidad(${index}, -1)">-</button>
                    <span class="qty-val">${item.cantidad}</span>
                    <button class="qty-btn" onclick="cambiarCantidad(${index}, 1)">+</button>
                </div>
            </div>
        `).join('');
    }

    const precioTotal = carrito.reduce((suma, item) => suma + (item.precio * item.cantidad), 0);
    elTotal.innerText = `$${precioTotal}`;
}

window.finalizarPedido = function() {
    if (carrito.length === 0) {
        alert("El carrito está vacío.");
        return;
    }

    const numeroWhatsapp = datosJson.restaurante.whatsapp;

    let texto = `*Hola ${datosJson.restaurante.nombre}, mi pedido es:*\n\n`;
    carrito.forEach(item => {
        texto += `▪ ${item.cantidad}x ${item.nombre} ($${item.precio * item.cantidad})\n`;
    });
    const total = carrito.reduce((suma, item) => suma + (item.precio * item.cantidad), 0);
    texto += `\n*TOTAL: $${total}*`;
    
    window.open(`https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(texto)}`, '_blank');
}

/* --- FUNCIONES DE INTERFAZ (TOGGLES) --- */

window.alternarCarrito = function() {
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.querySelector('.cart-overlay');
    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
}

window.alternarCategoria = function(id) {
    const contenidos = document.querySelectorAll('.category-content');
    contenidos.forEach(el => {
        if (el.id !== id) el.classList.remove('active');
    });
    const elemento = document.getElementById(id);
    elemento.classList.toggle('active');
}

window.alternarOpciones = function(id) {
    const elemento = document.getElementById(id);
    elemento.classList.toggle('show');
}