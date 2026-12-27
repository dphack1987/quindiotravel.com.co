/*
 * Flujo de pre-reserva de Quindío Travel para pago.html.
 *
 * - Calcula valores con tarifas oficiales (planes desde planes-data.js).
 * - Genera una referencia y un mensaje estructurado para WhatsApp.
 * - No procesa pagos ni confirma reservas: el enlace de pago se comparte
 *   despues de validar disponibilidad.
 */
(function () {
  'use strict';

  var form = document.getElementById('reserva-online-form');
  if (!form) return;

  var planSelect = document.getElementById('booking-plan');
  var dateInput = document.getElementById('booking-date');
  var hotelWrap = document.getElementById('booking-hotel-wrap');
  var hotelSelect = document.getElementById('booking-hotel');
  var occupancySelect = document.getElementById('booking-occupancy');
  var nameInput = document.getElementById('booking-name');
  var phoneInput = document.getElementById('booking-whatsapp');
  var emailInput = document.getElementById('booking-email');
  var commentsInput = document.getElementById('booking-comments');
  var consentInput = document.getElementById('booking-consent');
  var errorBox = document.getElementById('booking-error');
  var dateHelp = document.getElementById('booking-date-help');
  var hotelHelp = document.getElementById('booking-hotel-help');
  var submitBtn = document.getElementById('booking-submit');
  var summaryPerPerson = document.getElementById('sum-per-person');
  var summaryTotal = document.getElementById('sum-total');
  var summaryDetail = document.getElementById('sum-detail');
  var summaryNote = document.getElementById('sum-note');
  var successPanel = document.getElementById('booking-success');
  var successRef = document.getElementById('booking-ref');
  var successSummary = document.getElementById('booking-success-summary');
  var waLink = document.getElementById('booking-wa-link');
  var editBtn = document.getElementById('booking-edit');
  var altPayLink = document.getElementById('booking-alt-pay');

  var WHATSAPP_NUMBER = '573174426044';
  var LAST_BOOKING_KEY = 'qt_last_booking_v1';
  var PROMO_BASE_END = '2026-12-19';
  var PROMO_PLUS10_START = '2026-12-20';
  var PROMO_END = '2027-01-20';
  var NAVIDAD_START = '2026-12-15';
  var NAVIDAD_END = '2027-01-20';
  var OCCUPANCY = {
    doble: { label: 'Doble (2 personas)', pax: 2 },
    triple: { label: 'Triple (3 personas)', pax: 3 },
    cuadruple: { label: 'Cuádruple (4 personas)', pax: 4 }
  };
  var WHATSAPP_TEMPLATE = 'Hola Quindío Travel, quiero solicitar una reserva:';
  var startedProduct = null;
  var products = buildProducts();
  var productsById = {};
  products.forEach(function (p) { productsById[p.id] = p; });

  function buildProducts() {
    var list = [];
    var planData = [];
    try {
      if (typeof planesData !== 'undefined' && Array.isArray(planesData)) planData = planesData;
    } catch (e) {
      planData = [];
    }

    planData.filter(function (p) {
      return /^plan-[1-6]$/.test(p.id) && p.preciosOcupacion;
    }).forEach(function (p) {
      list.push({
        id: p.id,
        type: 'plan',
        group: 'Planes oficiales',
        name: 'Plan ' + p.id.replace('plan-', '') + ' - ' + p.titulo + ' (' + p.dias + 'D/' + p.noches + 'N)',
        shortName: p.titulo,
        rates: {
          doble: p.preciosOcupacion.doble,
          triple: p.preciosOcupacion.triple,
          cuadruple: p.preciosOcupacion.cuadruple
        },
        fixedHotel: 'Alojamiento categoría Económica (asignado según disponibilidad)',
        note: 'Tarifa base publicada para categoría Económica con transporte Radio Taxi. Sujeta a disponibilidad; en temporada alta el valor puede variar y se confirma antes del pago.',
        template: 'oficial'
      });
    });

    list.push({
      id: 'promo-diciembre-2026',
      type: 'promo',
      group: 'Promociones y planes especiales',
      name: 'Promoción del Mes Diciembre 2026 (4D/3N)',
      shortName: 'Promoción del Mes Diciembre 2026',
      hotels: {
        'Cabañas La Esmeralda': { doble: 2657000, triple: 2097000, cuadruple: 1810000 },
        'Los Girasoles': { doble: 3035000, triple: 2465000, cuadruple: 2180000 },
        'Café Café': { doble: 3240000, triple: 2630000, cuadruple: 2350000 }
      },
      note: 'Incluye 3 noches, 3 desayunos, 3 cenas, 2 almuerzos, atracciones y transporte. Tarifas por persona según ocupación. No incluye niños.',
      template: 'promo'
    });

    list.push({
      id: 'plan-especial-navidad-2026',
      type: 'especial',
      group: 'Promociones y planes especiales',
      name: 'Plan Especial Navidad 2026 (4D/3N)',
      shortName: 'Plan Especial Navidad 2026',
      hotels: {
        'Cabañas La Esmeralda': { doble: 1840000, triple: 1589000, cuadruple: 1464000 },
        'Los Girasoles': { doble: 2828000, triple: 2577000, cuadruple: 2452000 },
        'Café Café': { doble: 4034000, triple: 3784000, cuadruple: 3658000 }
      },
      note: 'Incluye 3 noches, 3 desayunos, 3 cenas, atracciones, asistencia médica y transporte. No incluye almuerzos. Máximo 30 cupos, sujeto a disponibilidad.',
      template: 'navidad'
    });

    list.push({
      id: 'plan-exclusivo-salento',
      type: 'exclusivo',
      group: 'Planes especiales',
      name: 'Plan Exclusivo Salento, Filandia y Ocaso (4D/3N)',
      shortName: 'Plan Exclusivo Salento, Filandia y Ocaso',
      rates: { doble: 1830000, triple: 1480000, cuadruple: 1310000 },
      fixedHotel: 'Hotel Vista Hermosa o similar (Salento)',
      note: 'Tarifa oficial por persona según ocupación. Incluye 3 noches, 3 desayunos, atracciones y transporte. No incluye almuerzos ni cenas. Sujeto a disponibilidad.',
      template: 'oficial'
    });

    return list;
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function dateToISO(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayISO() { return dateToISO(new Date()); }

  function addDaysISO(iso, days) {
    var parts = iso.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + days);
    return dateToISO(d);
  }

  var TODAY = todayISO();
  var REGULAR_MAX = addDaysISO(TODAY, 365);

  function formatCOP(value) {
    var n = Math.round(Number(value) || 0);
    try {
      return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
      }).format(n);
    } catch (e) {
      return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
  }

  function productSelectOptions() {
    var groups = [];
    var byGroup = {};
    products.forEach(function (p) {
      if (!byGroup[p.group]) {
        byGroup[p.group] = [];
        groups.push(p.group);
      }
      byGroup[p.group].push(p);
    });
    planSelect.innerHTML = '';
    var placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Selecciona un plan o promoción';
    planSelect.appendChild(placeholder);
    groups.forEach(function (groupName) {
      var group = document.createElement('optgroup');
      group.label = groupName;
      byGroup[groupName].forEach(function (p) {
        var opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        group.appendChild(opt);
      });
      planSelect.appendChild(group);
    });
  }

  function currentProduct() {
    return productsById[planSelect.value] || null;
  }

  function hotelOptions(product) {
    hotelSelect.innerHTML = '';
    if (!product || !product.hotels) {
      hotelWrap.hidden = true;
      hotelSelect.innerHTML = '<option value="">No aplica</option>';
      return;
    }
    hotelWrap.hidden = false;
    Object.keys(product.hotels).forEach(function (hotel) {
      var opt = document.createElement('option');
      opt.value = hotel;
      opt.textContent = hotel;
      hotelSelect.appendChild(opt);
    });
  }

  function selectedHotel(product) {
    if (!product) return '';
    if (product.hotels) return hotelSelect.value || Object.keys(product.hotels)[0] || '';
    return product.fixedHotel || '';
  }

  function pricingFor(product, occupancy, dateISO, hotel) {
    if (!product || !product.rates && !product.hotels) return null;
    var table = product.hotels ? product.hotels[hotel] : product.rates;
    if (!table) return null;
    var basePerPerson = Number(table[occupancy]);
    if (!basePerPerson) return null;
    var multiplier = 1;
    var dateStatus = 'ok';
    var dateMessage = '';

    if (product.type === 'promo') {
      if (!dateISO) {
        dateStatus = 'pending';
        dateMessage = 'Vigencia: 20 dic 2026 - 20 ene 2027. Desde el 20 de diciembre la tarifa oficial tiene un incremento del 10%.';
      } else if (dateISO < PROMO_PLUS10_START) {
        dateStatus = 'ok';
        dateMessage = 'Tarifa base vigente hasta el 19 de diciembre de 2026.';
      } else if (dateISO <= PROMO_END) {
        multiplier = 1.1;
        dateMessage = 'Fecha dentro de la vigencia (20 dic 2026 - 20 ene 2027): incluye incremento del 10% sobre la tarifa base.';
      } else {
        dateStatus = 'out';
        dateMessage = 'La Promoción del Mes Diciembre 2026 solo aplica para fechas entre el 20 de diciembre de 2026 y el 20 de enero de 2027.';
      }
    } else if (product.type === 'especial') {
      if (!dateISO) {
        dateStatus = 'pending';
        dateMessage = 'Vigencia: 15 dic 2026 - 20 ene 2027. Máximo 30 cupos, sujeto a disponibilidad.';
      } else if (dateISO < NAVIDAD_START || dateISO > NAVIDAD_END) {
        dateStatus = 'out';
        dateMessage = 'El Plan Especial Navidad 2026 solo aplica para fechas entre el 15 de diciembre de 2026 y el 20 de enero de 2027.';
      } else {
        dateMessage = 'Fecha dentro de la vigencia del Plan Especial Navidad (15 dic 2026 - 20 ene 2027). Máximo 30 cupos.';
      }
    } else {
      dateMessage = 'Tarifas base para categoría Económica con transporte Radio Taxi. Sujeto a disponibilidad y confirmación de tarifa en temporada alta.';
    }

    var perPerson = Math.round(basePerPerson * multiplier);
    var occupancyInfo = OCCUPANCY[occupancy] || OCCUPANCY.doble;
    return {
      basePerPerson: basePerPerson,
      perPerson: perPerson,
      multiplier: multiplier,
      pax: occupancyInfo.pax,
      total: perPerson * occupancyInfo.pax,
      dateStatus: dateStatus,
      dateMessage: dateMessage
    };
  }

  function validateDateForProduct(product, dateISO) {
    if (!product) return { ok: false, message: 'Selecciona un plan o promoción.' };
    if (!dateISO) return { ok: false, message: 'Selecciona la fecha de inicio de tu viaje.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return { ok: false, message: 'La fecha de inicio no es válida.' };
    if (product.type === 'promo') {
      if (TODAY > PROMO_END) return { ok: false, message: 'La Promoción del Mes Diciembre 2026 ya venció.' };
      if (dateISO > PROMO_END) return { ok: false, message: 'La Promoción del Mes Diciembre 2026 solo aplica hasta el 20 de enero de 2027.' };
      if (dateISO < TODAY) return { ok: false, message: 'La fecha de inicio no puede ser anterior a hoy.' };
      return { ok: true };
    }
    if (product.type === 'especial') {
      if (TODAY > NAVIDAD_END) return { ok: false, message: 'El Plan Especial Navidad 2026 ya venció.' };
      if (dateISO < NAVIDAD_START || dateISO > NAVIDAD_END) {
        return { ok: false, message: 'El Plan Especial Navidad 2026 solo aplica entre el 15 de diciembre de 2026 y el 20 de enero de 2027.' };
      }
      if (dateISO < TODAY) return { ok: false, message: 'La fecha de inicio no puede ser anterior a hoy.' };
      return { ok: true };
    }
    if (dateISO < TODAY) return { ok: false, message: 'La fecha de inicio no puede ser anterior a hoy.' };
    if (dateISO > REGULAR_MAX) return { ok: false, message: 'Para fechas a más de un año, solicita una cotización por WhatsApp.' };
    return { ok: true };
  }

  function applyDateBounds(product) {
    if (!product) {
      dateInput.min = TODAY;
      dateInput.max = REGULAR_MAX;
      dateInput.disabled = false;
      dateHelp.textContent = 'Elige tu fecha de viaje.';
      return;
    }
    if (product.type === 'promo') {
      var promoMin = TODAY > PROMO_END ? PROMO_END : TODAY;
      dateInput.min = promoMin;
      dateInput.max = PROMO_END;
      dateInput.disabled = TODAY > PROMO_END;
      dateHelp.textContent = TODAY > PROMO_END
        ? 'La Promoción del Mes Diciembre 2026 ya venció.'
        : 'Fecha válida entre hoy y el 20 de enero de 2027. Desde el 20 de diciembre la tarifa tiene incremento del 10%.';
    } else if (product.type === 'especial') {
      var start = TODAY > NAVIDAD_END ? NAVIDAD_END : (TODAY > NAVIDAD_START ? TODAY : NAVIDAD_START);
      dateInput.min = start;
      dateInput.max = NAVIDAD_END;
      dateInput.disabled = TODAY > NAVIDAD_END;
      dateHelp.textContent = TODAY > NAVIDAD_END
        ? 'El Plan Especial Navidad 2026 ya venció.'
        : 'Fecha válida entre el 15 de diciembre de 2026 y el 20 de enero de 2027.';
    } else {
      dateInput.min = TODAY;
      dateInput.max = REGULAR_MAX;
      dateInput.disabled = false;
      dateHelp.textContent = 'Elige tu fecha de inicio.';
    }
  }

  function occupancyLabel(occ) {
    return (OCCUPANCY[occ] || OCCUPANCY.doble).label;
  }

  function updateSummary() {
    var product = currentProduct();
    if (product) applyDateBounds(product);
    var occupancy = occupancySelect.value || 'cuadruple';
    var hotel = selectedHotel(product);
    var dateISO = dateInput.value;
    var pricing = product ? pricingFor(product, occupancy, dateISO, hotel) : null;

    if (product) {
      if (hotelHelp) {
        hotelHelp.textContent = product.hotels
          ? 'Selecciona el alojamiento incluido en la promoción.'
          : product.fixedHotel || '';
      }
      occupancySelect.disabled = false;
      if (!occupancySelect.value) occupancySelect.value = 'cuadruple';
    } else {
      occupancySelect.disabled = false;
    }

    if (!pricing) {
      summaryPerPerson.textContent = '-';
      summaryTotal.textContent = '-';
      summaryDetail.textContent = product ? 'Selecciona ocupación y fecha válidas.' : 'Selecciona un plan para ver el valor estimado.';
      summaryNote.textContent = product ? (product.note || '') : 'No se realiza ningun cobro en este paso.';
      return null;
    }

    summaryPerPerson.textContent = formatCOP(pricing.perPerson) + ' COP';
    if (pricing.dateStatus === 'out') {
      summaryTotal.textContent = '-';
      summaryDetail.textContent = product.name + ' | ' + occupancyLabel(occupancy) + ' | ' +
        (hotel ? hotel + ' | ' : '') + dateISO + ' (fecha fuera de vigencia)';
    } else {
      summaryTotal.textContent = formatCOP(pricing.total) + ' COP';
      summaryDetail.textContent = product.name + ' | ' + occupancyLabel(occupancy) + ' | ' +
        (hotel ? hotel + ' | ' : '') + (dateISO || 'Fecha por definir');
    }
    summaryNote.textContent = pricing.dateMessage + ' ' + (product.note || '');
    if (product.type === 'promo' || product.type === 'especial') {
      dateHelp.textContent = pricing.dateMessage;
    }

    return {
      product: product,
      pricing: pricing,
      hotel: hotel,
      occupancy: occupancy,
      dateISO: dateISO
    };
  }

  function analyticsItem(ctx) {
    return {
      item_id: ctx.product.id,
      item_name: ctx.product.name,
      item_category: 'planes',
      item_variant: ctx.occupancy + (ctx.hotel ? ' | ' + ctx.hotel : ''),
      price: ctx.pricing.perPerson,
      quantity: ctx.pricing.pax
    };
  }

  function track(eventName, params) {
    if (typeof window.qtTrack === 'function') {
      window.qtTrack(eventName, params);
    }
  }

  function maybeBeginCheckout(force) {
    var product = currentProduct();
    if (!product || product.id === startedProduct) return;
    var occupancy = occupancySelect.value || 'cuadruple';
    var hotel = selectedHotel(product);
    var pricing = pricingFor(product, occupancy, dateInput.value, hotel);
    if (!pricing) return;
    startedProduct = product.id;
    track('begin_checkout', {
      currency: 'COP',
      value: pricing.total,
      checkout_step: 1,
      checkout_type: product.type,
      travel_date: dateInput.value || '',
      occupancy: occupancy,
      hotel: hotel,
      items: [{
        item_id: product.id,
        item_name: product.name,
        item_category: 'planes',
        item_variant: occupancy + (hotel ? ' | ' + hotel : ''),
        price: pricing.perPerson,
        quantity: pricing.pax
      }]
    });
    if (force) return true;
    return true;
  }

  function resetSummaryForProduct() {
    var product = currentProduct();
    if (!product) {
      dateInput.value = '';
      hotelSelect.innerHTML = '<option value="">No aplica</option>';
      hotelWrap.hidden = true;
      applyDateBounds(null);
      updateSummary();
      return;
    }
    hotelOptions(product);
    occupancySelect.value = 'cuadruple';
    applyDateBounds(product);
    if (product.type !== 'promo' && product.type !== 'especial') {
      dateInput.value = '';
    } else if (dateInput.value && (dateInput.value < dateInput.min || dateInput.value > dateInput.max)) {
      dateInput.value = '';
    }
    updateSummary();
  }

  function hideError() {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  function showError(message, field) {
    errorBox.textContent = message;
    errorBox.hidden = false;
    if (field && typeof field.focus === 'function') field.focus();
  }

  function validateForm() {
    var product = currentProduct();
    if (!product) return { ok: false, message: 'Selecciona un plan o promoción.', field: planSelect };
    if (product.hotels && !hotelSelect.value) return { ok: false, message: 'Selecciona el alojamiento.', field: hotelSelect };
    if (!occupancySelect.value || !OCCUPANCY[occupancySelect.value]) {
      return { ok: false, message: 'Selecciona la ocupación.', field: occupancySelect };
    }
    var dateCheck = validateDateForProduct(product, dateInput.value);
    if (!dateCheck.ok) return { ok: false, message: dateCheck.message, field: dateInput };
    var name = nameInput.value.trim();
    if (name.length < 3) return { ok: false, message: 'Escribe tu nombre completo.', field: nameInput };
    var phoneDigits = phoneInput.value.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return { ok: false, message: 'Escribe un número de WhatsApp válido (con indicativo si estás fuera de Colombia).', field: phoneInput };
    }
    var email = emailInput.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return { ok: false, message: 'Escribe un correo electrónico valido.', field: emailInput };
    }
    if (!consentInput.checked) {
      return { ok: false, message: 'Debes autorizar el uso de tus datos para gestionar la solicitud de reserva.', field: consentInput };
    }
    return { ok: true };
  }

  function makeReference() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var code = '';
    for (var i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return 'QT-' + TODAY.replace(/-/g, '') + '-' + code;
  }

  function buildMessage(data) {
    var lines = [
      WHATSAPP_TEMPLATE,
      '',
      'Referencia: ' + data.ref,
      'Plan: ' + data.product.name,
      'Alojamiento: ' + data.hotel,
      'Ocupación: ' + occupancyLabel(data.occupancy),
      'Fecha de inicio: ' + data.dateISO,
      'Valor estimado: ' + formatCOP(data.pricing.total) + ' COP (' + formatCOP(data.pricing.perPerson) + ' COP por persona)',
      '',
      'Nombre: ' + data.name,
      'WhatsApp: ' + data.whatsapp,
      'Correo: ' + data.email
    ];
    if (data.comments) lines.push('Comentarios: ' + data.comments);
    lines.push('', 'Quiero confirmar disponibilidad y recibir el enlace de pago en línea. RNT 18152.');
    return lines.join('\n');
  }

  function saveLastBooking(data) {
    var summary = {
      ref: data.ref,
      product: data.product.name,
      hotel: data.hotel,
      occupancy: data.occupancy,
      dateISO: data.dateISO,
      total: data.pricing.total,
      createdAt: new Date().toISOString()
    };
    try {
      sessionStorage.setItem(LAST_BOOKING_KEY, JSON.stringify(summary));
    } catch (e) {}
  }

  function restorePaymentLinkHint() {
    if (!altPayLink) return;
    var raw = null;
    try { raw = sessionStorage.getItem(LAST_BOOKING_KEY); } catch (e) {}
    if (!raw) return;
    try {
      var last = JSON.parse(raw);
      if (!last || !last.ref) return;
      var message = 'Hola Quindío Travel, ya registre la solicitud ' + last.ref + '. Quiero solicitar el enlace de pago oficial para mi reserva. RNT 18152.';
      altPayLink.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
    } catch (e) {}
  }

  function handleSubmit(event) {
    event.preventDefault();
    hideError();
    var check = validateForm();
    if (!check.ok) {
      showError(check.message, check.field);
      return;
    }

    var ctx = updateSummary();
    if (!ctx || !ctx.pricing) {
      showError('No pudimos calcular el valor. Revisa plan, ocupación y fecha.', planSelect);
      return;
    }

    maybeBeginCheckout(true);

    var name = nameInput.value.trim();
    var phone = phoneInput.value.trim();
    var email = emailInput.value.trim();
    var comments = commentsInput.value.trim().slice(0, 500);
    var data = {
      ref: makeReference(),
      product: ctx.product,
      pricing: ctx.pricing,
      hotel: ctx.hotel,
      occupancy: ctx.occupancy,
      dateISO: ctx.dateISO,
      name: name,
      whatsapp: phone,
      email: email,
      comments: comments
    };
    data.message = buildMessage(data);
    saveLastBooking(data);

    successRef.textContent = data.ref;
    successSummary.textContent = data.product.name + ' | ' + occupancyLabel(data.occupancy) + ' | ' +
      (data.hotel ? data.hotel + ' | ' : '') + data.dateISO + ' | Valor estimado: ' +
      formatCOP(data.pricing.total) + ' COP';
    waLink.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(data.message);
    restorePaymentLinkHint();

    track('generate_lead', {
      currency: 'COP',
      value: data.pricing.total,
      lead_source: 'pago_page',
      booking_reference: data.ref,
      product_type: data.product.type,
      travel_date: data.dateISO,
      occupancy: data.occupancy,
      hotel: data.hotel,
      items: [analyticsItem(ctx)]
    });

    form.hidden = true;
    successPanel.hidden = false;
    if (typeof successPanel.scrollIntoView === 'function') {
      successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    var successTitle = successPanel.querySelector('h3');
    if (successTitle) {
      successTitle.setAttribute('tabindex', '-1');
      successTitle.focus();
    }
  }

  function onProductChange() {
    hideError();
    resetSummaryForProduct();
    maybeBeginCheckout(false);
  }

  function onDetailChange() {
    hideError();
    updateSummary();
    maybeBeginCheckout(false);
  }

  planSelect.innerHTML = '';
  productSelectOptions();
  occupancySelect.value = 'cuadruple';
  hotelOptions(null);
  applyDateBounds(null);
  updateSummary();

  var initial = null;
  try { initial = new URLSearchParams(window.location.search).get('plan'); } catch (e) {}
  if (initial && productsById[initial]) {
    planSelect.value = initial;
    resetSummaryForProduct();
  }

  planSelect.addEventListener('change', onProductChange);
  dateInput.addEventListener('change', onDetailChange);
  dateInput.addEventListener('input', onDetailChange);
  hotelSelect.addEventListener('change', onDetailChange);
  occupancySelect.addEventListener('change', onDetailChange);
  form.addEventListener('submit', handleSubmit);

  if (editBtn) {
    editBtn.addEventListener('click', function () {
      successPanel.hidden = true;
      form.hidden = false;
      hideError();
      planSelect.focus();
    });
  }

  restorePaymentLinkHint();

  var copyBtn = document.getElementById('copy-nequi');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var number = '3174426044';
      function done() {
        copyBtn.textContent = 'Número copiado';
        track('copy_nequi', { nequi_number: number, page_path: window.location.pathname });
        setTimeout(function () { copyBtn.textContent = 'Copiar número Nequi'; }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(number).then(done, function () {
          copyBtn.textContent = 'Copia manual: ' + number;
        });
      } else {
        var temp = document.createElement('textarea');
        temp.value = number;
        temp.setAttribute('readonly', '');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        try { document.execCommand('copy'); done(); } catch (e) {
          copyBtn.textContent = 'Copia manual: ' + number;
        }
        document.body.removeChild(temp);
      }
    });
  }
})();
