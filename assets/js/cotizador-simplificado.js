// Cotizador Simplificado - JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Datos de planes oficiales por duración
    const waLink = (mensaje) => 'https://wa.me/573174426044?text=' + encodeURIComponent(mensaje);
    const planesPorDuracion = {
        '2d1n': [
            {
                nombre: 'Escapada Cafetera de Fin de Semana',
                precio: '$425.000',
                incluye: 'Parque del Café, PANACA, alojamiento, desayuno y cena',
                link: waLink('Hola Quindío Travel, quiero el Plan Escapada Cafetera de Fin de Semana (2D/1N)')
            }
        ],
        '3d2n': [
            {
                nombre: 'Aventura Natural en el Eje Cafetero',
                precio: '$562.000',
                incluye: 'Parque del Café, PANACA, alojamiento, desayuno y cena',
                link: waLink('Hola Quindío Travel, quiero el Plan Aventura Natural en el Eje Cafetero (3D/2N)')
            }
        ],
        '4d3n': [
            {
                nombre: 'Experiencia Completa del Eje Cafetero',
                precio: '$777.000',
                incluye: 'Valle de Cocora, Salento, Filandia, PANACA, Parque del Café, alojamiento, desayuno y cena',
                link: waLink('Hola Quindío Travel, quiero el Plan Experiencia Completa del Eje Cafetero (4D/3N)')
            },
            {
                nombre: 'Relax y Aventura en Termales del Eje',
                precio: '$798.000',
                incluye: 'Balneario Santa Rosa de Cabal, Parque del Café, PANACA, alojamiento, desayuno y cena',
                link: waLink('Hola Quindío Travel, quiero el Plan Relax y Aventura en Termales del Eje (4D/3N)')
            },
            {
                nombre: 'Experiencia Premium del Eje Cafetero',
                precio: '$788.000',
                incluye: 'Parque Los Arrieros, PANACA, Parque del Café, alojamiento, desayuno y cena',
                link: waLink('Hola Quindío Travel, quiero el Plan Experiencia Premium del Eje Cafetero (4D/3N)')
            }
        ],
        '5d4n': [
            {
                nombre: 'La Experiencia Definitiva del Eje Cafetero',
                precio: '$1.008.000',
                incluye: 'PANACA, Termales Santa Rosa, Parque del Café, RECUCA, Valle de Cocora, alojamiento, desayuno y cena',
                link: waLink('Hola Quindío Travel, quiero el Plan La Experiencia Definitiva del Eje Cafetero (5D/4N)')
            }
        ]
    };

    // Función para mostrar planes según duración seleccionada
    function mostrarPlanes(duracion) {
        // Remover clase active de todas las tarjetas de duración
        document.querySelectorAll('.duracion-card').forEach(card => {
            card.classList.remove('active');
        });

        // Agregar clase active a la tarjeta seleccionada
        const tarjetaSeleccionada = document.querySelector(`[data-duracion="${duracion}"]`);
        if (tarjetaSeleccionada) {
            tarjetaSeleccionada.classList.add('active');
        }

        // Ocultar todos los contenedores de planes
        document.querySelectorAll('.planes-container').forEach(container => {
            container.classList.remove('active');
        });

        // Mostrar contenedor de planes correspondiente
        const containerPlanes = document.getElementById(`planes-${duracion}`);
        if (containerPlanes) {
            containerPlanes.classList.add('active');
        }
    }

    // Agregar event listeners a las tarjetas de duración
    document.querySelectorAll('.duracion-card').forEach(card => {
        card.addEventListener('click', function() {
            const duracion = this.getAttribute('data-duracion');
            mostrarPlanes(duracion);
        });
    });

    // Renderizar planes dinámicamente
    function renderizarPlanes() {
        Object.keys(planesPorDuracion).forEach(duracion => {
            const container = document.getElementById(`planes-${duracion}`);
            if (container) {
                const planes = planesPorDuracion[duracion];
                container.innerHTML = `
                    <div class="plans-simplificados">
                        ${planes.map(plan => `
                            <div class="plan-simplificado">
                                <h4>${plan.nombre}</h4>
                                <div class="plan-price">${plan.precio} COP</div>
                                <div class="plan-includes">${plan.incluye}</div>
                                <a href="${plan.link}" target="_blank" class="btn-cotizar">
                                    <i class="fab fa-whatsapp"></i> ¡Cotizar Ahora!
                                </a>
                            </div>
                        `).join('')}
                    </div>
                `;
            }
        });
    }

    // Inicializar
    renderizarPlanes();
    
    // Seleccionar 3D/2N por defecto (recomendado)
    mostrarPlanes('3d2n');
});