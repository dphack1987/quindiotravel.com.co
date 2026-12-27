/*
 * Configuracion de analitica de Quindio Travel.
 *
 * Para activar la recoleccion directa en GA4:
 * 1. Crea la propiedad GA4 del sitio (si aun no existe).
 * 2. Copia el ID de medicion (formato G-XXXXXXXXXX).
 * 3. Pegalo en ga4MeasurementId y publica el sitio.
 *
 * Si el ID queda vacio, los eventos se siguen enviando a window.dataLayer
 * para que puedan consumirse desde Google Tag Manager, pero no se envia
 * informacion a ningun servidor de analitica.
 */
window.QT_ANALYTICS_CONFIG = {
  // Flujo GA4 "Geotracker" (Stream ID 11313627866)
  ga4MeasurementId: "G-1Z70BRW660",
  googleAdsId: "",
  whatsappNumber: "573174426044",
  debug: false
};
