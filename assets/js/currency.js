/**
 * Selector de moneda para los precios de los paquetes.
 * COP es la moneda base; se permite cambiar a USD o EUR.
 * Tipos de cambio fijos: 1 USD = 4.100 COP, 1 EUR = 3.600 COP.
 */
(function () {
    'use strict';

    var RATES = { COP: 1, USD: 4100, EUR: 3600 };
    var state = { currency: 'COP' };

    function formatAmount(usd) {
        try {
            return new Intl.NumberFormat('es-CO', { style: 'currency', currency: state.currency }).format(usd);
        } catch (e) {
            return usd.toLocaleString('es-CO') + ' ' + state.currency;
        }
    }

    function formatCOP(cop) {
        return formatAmount(cop / RATES[state.currency]);
    }

    function convert(cop, currency) {
        if (!RATES[currency]) return cop;
        return cop / RATES[currency];
    }

    function applyToDom() {
        var els = document.querySelectorAll('[data-price-cop]');
        for (var i = 0; i < els.length; i++) {
            var el = els[i];
            var cop = parseFloat(el.getAttribute('data-price-cop'));
            if (!isNaN(cop)) {
                el.textContent = formatCOP(cop);
            }
        }
    }

    function setCurrency(currency) {
        if (!RATES[currency]) return;
        state.currency = currency;
        var btns = document.querySelectorAll('#currency-toggle button');
        for (var i = 0; i < btns.length; i++) {
            btns[i].classList.toggle('active', btns[i].getAttribute('data-cur') === currency);
        }
        applyToDom();
    }

    function injectToggle() {
        if (document.getElementById('currency-toggle')) return;
        var box = document.createElement('div');
        box.id = 'currency-toggle';
        ['COP', 'USD', 'EUR'].forEach(function (c) {
            var b = document.createElement('button');
            b.textContent = c;
            b.type = 'button';
            b.setAttribute('data-cur', c);
            b.onclick = (function (cur) {
                return function () { setCurrency(cur); };
            })(c);
            box.appendChild(b);
        });
        var currentBtn = box.querySelector('[data-cur="' + state.currency + '"]');
        if (currentBtn) currentBtn.classList.add('active');
        document.body.appendChild(box);
    }

    function getCurrentCurrency() {
        return state.currency;
    }

    function setCurrentCurrency(c) {
        setCurrency(c);
    }

    window.QuindioCurrency = {
        formatCOP: formatCOP,
        convert: convert,
        getCurrency: getCurrentCurrency,
        setCurrency: setCurrentCurrency
    };
    Object.defineProperty(window.QuindioCurrency, 'current', {
        get: function () { return state.currency; },
        set: function (c) { setCurrency(c); }
    });

    function init() {
        injectToggle();
        applyToDom();
        window.addEventListener('load', applyToDom);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
