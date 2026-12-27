/*
 * Capa de analitica y eventos de Quindío Travel.
 *
 * - Empuja eventos estandar y de negocio a window.dataLayer (consumibles por GTM).
 * - Si analytics-config.js tiene un ID GA4 valido, carga gtag.js en una capa propia
 *   y envia los mismos eventos directamente a GA4 sin mezclarse con GTM.
 * - Captura atribucion de campana (UTM, gclid, fbclid, msclkid, ttclid) durante la sesion.
 */
(function () {
  'use strict';

  var config = window.QT_ANALYTICS_CONFIG || {};
  var GA4_ID = String(config.ga4MeasurementId || '').trim();
  var ADS_ID = String(config.googleAdsId || '').trim();
  var VALID_GA4 = /^G-[A-Z0-9]{6,}$/i.test(GA4_ID);
  var VALID_ADS = /^AW-[0-9]{6,}$/i.test(ADS_ID);
  var DEBUG = config.debug === true;
  var ATTR_KEY = 'qt_attribution_v1';
  var ATTRIBUTION_KEYS = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
    'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'ttclid'
  ];

  window.dataLayer = window.dataLayer || [];

  function log() {
    if (!DEBUG || !window.console) return;
    try {
      console.log.apply(console, ['[QT Analytics]'].concat(Array.prototype.slice.call(arguments)));
    } catch (e) {}
  }

  function readAttribution() {
    var stored = {};
    try {
      stored = JSON.parse(sessionStorage.getItem(ATTR_KEY) || '{}') || {};
    } catch (e) {
      stored = {};
    }
    return stored;
  }

  function captureAttribution() {
    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) {
      return readAttribution();
    }
    var incoming = {};
    var hasCampaign = false;
    ATTRIBUTION_KEYS.forEach(function (key) {
      var value = params.get(key);
      if (value) {
        incoming[key] = value.slice(0, 200);
        hasCampaign = true;
      }
    });
    if (!hasCampaign) return readAttribution();

    var stored = readAttribution();
    var merged = Object.assign({}, stored, incoming, {
      landing_page: (window.location.pathname + window.location.search).slice(0, 300),
      first_seen_at: stored.first_seen_at || new Date().toISOString()
    });
    try {
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(merged));
    } catch (e) {}
    return merged;
  }

  var attribution = captureAttribution();

  /* Carga directa de GA4/Ads en una capa de datos aislada. */
  var gaReady = false;
  if (VALID_GA4 || VALID_ADS) {
    var primaryId = VALID_GA4 ? GA4_ID : ADS_ID;
    window.qtGaDataLayer = window.qtGaDataLayer || [];
    window.qtGtag = function () {
      window.qtGaDataLayer.push(arguments);
    };
    window.qtGtag('js', new Date());
    if (VALID_GA4) {
      window.qtGtag('config', GA4_ID, { send_page_view: true });
    }
    if (VALID_ADS) {
      window.qtGtag('config', ADS_ID);
    }
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(primaryId) + '&l=qtGaDataLayer';
    document.head.appendChild(script);
    gaReady = true;
    log('GA4 directo activo', GA4_ID || '(sin GA4)', ADS_ID || '(sin Ads)');
  } else {
    log('Sin ID GA4/Ads: los eventos solo se envian a dataLayer');
  }

  function withAttribution(params) {
    var out = Object.assign({}, params || {});
    var attr = readAttribution();
    if (attr.utm_source && out.campaign_source === undefined) out.campaign_source = attr.utm_source;
    if (attr.utm_medium && out.campaign_medium === undefined) out.campaign_medium = attr.utm_medium;
    if (attr.utm_campaign && out.campaign_name === undefined) out.campaign_name = attr.utm_campaign;
    if (attr.gclid && out.gclid === undefined) out.gclid = attr.gclid;
    return out;
  }

  /**
   * Envia un evento a dataLayer y, si GA4 directo esta activo, tambien a GA4.
   */
  function track(eventName, params) {
    if (!eventName) return;
    var payload = withAttribution(params);
    try {
      window.dataLayer.push(Object.assign({ event: eventName }, payload));
    } catch (e) {}
    if (gaReady) {
      try {
        window.qtGtag('event', eventName, payload);
      } catch (e) {}
    }
    log(eventName, payload);
  }

  var PLAN_ITEMS = {
    'plan-1': { item_id: 'plan-1', item_name: 'Escapada Cafetera de Fin de Semana (2D/1N)', price: 602000 },
    'plan-2': { item_id: 'plan-2', item_name: 'Aventura Natural en el Eje Cafetero (3D/2N)', price: 735000 },
    'plan-3': { item_id: 'plan-3', item_name: 'Experiencia Completa del Eje Cafetero (4D/3N)', price: 1050000 },
    'plan-4': { item_id: 'plan-4', item_name: 'Relax y Aventura en Termales del Eje (4D/3N)', price: 1125000 },
    'plan-5': { item_id: 'plan-5', item_name: 'Experiencia Premium del Eje Cafetero (4D/3N)', price: 1020000 },
    'plan-6': { item_id: 'plan-6', item_name: 'La Experiencia Definitiva del Eje Cafetero (5D/4N)', price: 1380000 },
    'promo-diciembre-2026': { item_id: 'promo-diciembre-2026', item_name: 'Promoción del Mes Diciembre 2026 (4D/3N)', price: 1810000 },
    'plan-especial-navidad-2026': { item_id: 'plan-especial-navidad-2026', item_name: 'Plan Especial Navidad 2026 (4D/3N)', price: 1464000 },
    'plan-exclusivo-salento': { item_id: 'plan-exclusivo-salento', item_name: 'Plan Exclusivo Salento, Filandia y Ocaso (4D/3N)', price: 1310000 }
  };

  function currentPlanId() {
    var path = (window.location.pathname || '').toLowerCase();
    var match = path.match(/plan-([1-6])(?:\.html)?$/);
    if (match) return 'plan-' + match[1];
    if (path.indexOf('promo-diciembre-2026') !== -1) return 'promo-diciembre-2026';
    if (path.indexOf('planes-especiales-diciembre-2026') !== -1) return 'plan-especial-navidad-2026';
    if (path.indexOf('plan-exclusivo-salento-filandia-ocaso') !== -1) return 'plan-exclusivo-salento';
    return null;
  }

  function trackViewItem() {
    var id = currentPlanId();
    if (!id || !PLAN_ITEMS[id]) return;
    var item = PLAN_ITEMS[id];
    track('view_item', {
      currency: 'COP',
      value: item.price,
      items: [{
        item_id: item.item_id,
        item_name: item.item_name,
        item_category: 'planes',
        price: item.price,
        quantity: 1
      }]
    });
  }

  function cleanText(el) {
    return ((el && el.textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function sectionOf(el) {
    var section = el.closest ? el.closest('section') : null;
    if (section && section.id) return section.id;
    if (section && typeof section.className === 'string' && section.className.trim()) {
      return section.className.trim().split(/\s+/)[0];
    }
    var withId = el.closest ? el.closest('[id]') : null;
    if (withId && withId.id) return withId.id;
    if (el.closest && el.closest('footer, .main-footer, .site-footer')) return 'footer';
    if (el.closest && el.closest('header, nav')) return 'header_nav';
    return 'other';
  }

  function onDocumentClick(event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    var waLink = target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
    if (waLink) {
      var href = waLink.getAttribute('href') || '';
      track('whatsapp_click', {
        link_url: href.slice(0, 300),
        link_text: cleanText(waLink),
        cta_section: sectionOf(waLink),
        wa_number: (href.match(/(\d{10,15})/) || [])[1] || '',
        page_path: window.location.pathname
      });
      return;
    }

    var phoneLink = target.closest('a[href^="tel:"]');
    if (phoneLink) {
      track('phone_click', {
        link_text: cleanText(phoneLink),
        cta_section: sectionOf(phoneLink),
        page_path: window.location.pathname
      });
    }
  }

  trackViewItem();
  document.addEventListener('click', onDocumentClick, true);

  window.qtTrack = track;
  window.QTAnalytics = {
    track: track,
    getAttribution: readAttribution,
    gaActive: gaReady,
    planId: currentPlanId(),
    planItems: PLAN_ITEMS
  };
})();
