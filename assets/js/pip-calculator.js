/* WorldBankFx — Forex Pip Calculator.
   Pip value (USD) per lot = pip size x contract size x USD value of one quote-currency unit.
   P/L = pip value per lot x lots x pips.
   Metals and crypto use the price move in USD: P/L = contract size x lots x move.
   No live prices: non-USD-quote pairs use the rate the visitor types (default = labelled example). */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Data ---------- */
  // Rate per quote currency: name shown to the user, whether the market quotes it as USD/xxx (inv) and an example default.
  var RATES = {
    JPY: { name: 'USD/JPY', inv: true,  def: 149.5 },
    CHF: { name: 'USD/CHF', inv: true,  def: 0.885 },
    CAD: { name: 'USD/CAD', inv: true,  def: 1.355 },
    ZAR: { name: 'USD/ZAR', inv: true,  def: 18.5 },
    TRY: { name: 'USD/TRY', inv: true,  def: 32.5 },
    MXN: { name: 'USD/MXN', inv: true,  def: 17.2 },
    SEK: { name: 'USD/SEK', inv: true,  def: 10.4 },
    NOK: { name: 'USD/NOK', inv: true,  def: 10.6 },
    SGD: { name: 'USD/SGD', inv: true,  def: 1.34 },
    GBP: { name: 'GBP/USD', inv: false, def: 1.265 },
    AUD: { name: 'AUD/USD', inv: false, def: 0.655 },
    NZD: { name: 'NZD/USD', inv: false, def: 0.605 },
    EUR: { name: 'EUR/USD', inv: false, def: 1.085 }
  };
  // Metals / crypto: contract size per 1.00 lot, unit name
  var SPECIAL = {
    XAUUSD: { contract: 100,  unit: 'oz',   label: 'Gold',     hint: 'Gold: 1.00 lot = 100 oz, so a $1.00 price move = $100 per lot. Brokers that count gold in "pips" usually mean $0.10.' },
    XAGUSD: { contract: 5000, unit: 'oz',   label: 'Silver',   hint: 'Silver: 1.00 lot = 5,000 oz (common MT4/MT5 size), so a $1.00 price move = $5,000 per lot.' },
    BTCUSD: { contract: 1,    unit: 'BTC',  label: 'Bitcoin',  hint: 'Bitcoin: 1.00 lot = 1 BTC, so a $1.00 price move = $1 per lot. Check your broker, contract sizes vary.' },
    ETHUSD: { contract: 1,    unit: 'ETH',  label: 'Ethereum', hint: 'Ethereum: 1.00 lot = 1 ETH, so a $1.00 price move = $1 per lot. Check your broker, contract sizes vary.' }
  };
  var DEFAULTS = { pair: 'EURUSD', lots: '0.10', pips: '25' };
  var FX_CONTRACT = 100000;

  /* ---------- State ---------- */
  var rateTouched = false;       // the visitor typed their own rate
  var lastRateCcy = null;
  var lastText = '';             // text for Copy / Share
  var urlReady = false;

  /* ---------- Helpers ---------- */
  function parseNum(str) {
    var s = String(str == null ? '' : str).trim().replace(/[,\s]/g, '');
    if (s === '' || !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function trimZeros(s, min) {
    var i = s.indexOf('.');
    if (i < 0) return s;
    var end = s.length;
    while (end > i + 1 + min && s.charAt(end - 1) === '0') end--;
    return s.slice(0, end);
  }
  function money(n) {
    var a = Math.abs(n), s;
    if (a >= 1) s = a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    else s = trimZeros(a.toFixed(4), 2);
    return (n < 0 ? '-$' : '$') + s;
  }
  function num(n, dp) { return n.toLocaleString('en-US', { maximumFractionDigits: dp == null ? 4 : dp }); }
  function lotsTxt(n) { return Math.abs(n * 100 - Math.round(n * 100)) < 1e-9 ? n.toFixed(2) : num(n, 3); }
  function pairLabel(code) { return code.slice(0, 3) + '/' + code.slice(3); }
  function usdPerQuote(q, rate) {
    if (q === 'USD') return 1;
    return RATES[q].inv ? 1 / rate : rate;
  }
  function pipSize(code) { return code.slice(3) === 'JPY' ? 0.01 : 0.0001; }

  function setErr(input, errEl, msg) {
    errEl.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  /* ---------- Core calculation (pure) ---------- */
  function compute(code, lots, move, rate) {
    var sp = SPECIAL[code];
    if (sp) {
      var perLot = sp.contract;                 // USD per 1.00 lot per $1 move
      return { perLot: perLot, perPos: perLot * lots, total: perLot * lots * move, units: lots * sp.contract, special: true };
    }
    var q = code.slice(3);
    var pvLot = pipSize(code) * FX_CONTRACT * usdPerQuote(q, rate);
    return { perLot: pvLot, perPos: pvLot * lots, total: pvLot * lots * move, units: lots * FX_CONTRACT, special: false };
  }

  /* ---------- Render ---------- */
  var el = {};
  function cacheEls() {
    ['calcForm', 'pair', 'lots', 'pips', 'rate', 'lotsErr', 'pipsErr', 'rateErr', 'pairHint', 'pipsLabel', 'pipsHint',
     'rateField', 'rateLabel', 'rateHint', 'resLabel', 'resValue', 'resCtx', 'resMsg', 'stPip', 'stPipLbl', 'stLot', 'stUnits',
     'stRate', 'copyBtn', 'shareBtn', 'resetBtn', 'lotPresets'].forEach(function (k) { el[k] = $(k); });
  }

  function syncPairUI() {
    var code = el.pair.value, sp = SPECIAL[code], q = code.slice(3);
    if (sp) {
      el.pipsLabel.textContent = 'Price move (USD)';
      el.pipsHint.textContent = 'Dollar change in the ' + sp.label.toLowerCase() + ' price';
      el.pips.placeholder = 'e.g. 5';
      el.pairHint.textContent = sp.hint;
      el.rateField.hidden = true;
    } else {
      el.pipsLabel.textContent = 'Distance (pips)';
      el.pipsHint.textContent = 'Your stop, target or the move, in pips';
      el.pips.placeholder = 'e.g. 25';
      if (q === 'USD') {
        el.pairHint.textContent = 'USD is the quote currency, so one pip is worth a fixed $10 per standard lot. No rate needed.';
        el.rateField.hidden = true;
      } else {
        var r = RATES[q];
        el.pairHint.textContent = (code.slice(0, 3) === 'USD'
          ? 'USD is the base currency, so the pip value depends on the ' + r.name + ' price.'
          : 'Profit is paid in ' + q + ', so the pip value depends on the ' + r.name + ' price.');
        el.rateField.hidden = false;
        el.rateLabel.textContent = r.name + ' rate (price now)';
        el.rateHint.textContent = 'Example rate ' + num(r.def, 4) + ' is pre-filled. Replace it with the live ' + r.name + ' price from your platform.';
        if (lastRateCcy !== q) { el.rate.value = String(r.def); rateTouched = false; }
        lastRateCcy = q;
      }
    }
    if (sp || q === 'USD') lastRateCcy = null;
  }

  function validate() {
    var code = el.pair.value, sp = SPECIAL[code], ok = true;
    var lots = parseNum(el.lots.value), move = parseNum(el.pips.value), rate = 1;
    var msg;
    if (el.lots.value.trim() === '') msg = 'Enter a lot size, for example 0.10';
    else if (isNaN(lots)) msg = 'Numbers only, for example 0.10';
    else if (lots <= 0) msg = 'Lot size must be above 0';
    else if (lots < 0.001) msg = 'Smallest lot size is 0.001';
    else if (lots > 1000) msg = 'Largest lot size here is 1,000';
    setErr(el.lots, el.lotsErr, msg); if (msg) ok = false;

    var lo = sp ? 0.01 : 0.1, hi = sp ? 1000000 : 10000, unit = sp ? 'dollars' : 'pips';
    msg = '';
    if (el.pips.value.trim() === '') msg = 'Enter the number of ' + unit;
    else if (isNaN(move)) msg = 'Numbers only, for example 25';
    else if (move < lo) msg = 'Minimum is ' + lo + ' ' + unit;
    else if (move > hi) msg = 'Maximum is ' + num(hi, 0) + ' ' + unit;
    setErr(el.pips, el.pipsErr, msg); if (msg) ok = false;

    if (!el.rateField.hidden) {
      rate = parseNum(el.rate.value); msg = '';
      if (el.rate.value.trim() === '') msg = 'Enter the current rate';
      else if (isNaN(rate)) msg = 'Numbers only, for example ' + num(RATES[code.slice(3)].def, 4);
      else if (rate <= 0) msg = 'Rate must be above 0';
      else if (rate > 1000000) msg = 'That rate looks too large';
      setErr(el.rate, el.rateErr, msg); if (msg) ok = false;
    } else setErr(el.rate, el.rateErr, '');
    return ok ? { code: code, lots: lots, move: move, rate: rate } : null;
  }

  function render() {
    var v = validate();
    el.lotPresets.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(parseNum(el.lots.value) === Number(b.getAttribute('data-lot'))));
    });
    if (!v) {
      el.resLabel.textContent = 'Check your inputs';
      el.resValue.textContent = '--';
      el.resValue.className = 'calc-result-value';
      el.resCtx.textContent = 'Fix the highlighted field to see your result.';
      el.resMsg.textContent = '';
      el.stPip.textContent = '--'; el.stLot.textContent = '--'; el.stUnits.textContent = '--'; el.stRate.textContent = '--';
      lastText = '';
      el.copyBtn.disabled = true; el.shareBtn.disabled = true;
      return;
    }
    el.copyBtn.disabled = false; el.shareBtn.disabled = false;
    var sp = SPECIAL[v.code], r = compute(v.code, v.lots, v.move, v.rate);
    var unitWord = sp ? 'price move' : 'pip' + (v.move === 1 ? '' : 's');
    var moveTxt = sp ? '$' + num(v.move, 2) + ' move' : num(v.move, 2) + ' ' + unitWord;
    var lotTxt = lotsTxt(v.lots) + ' lot' + (v.lots === 1 ? '' : 's');
    var name = pairLabel(v.code);

    el.resLabel.textContent = 'Profit or loss on this move';
    el.resValue.textContent = money(r.total);
    el.resValue.className = 'calc-result-value';
    el.resCtx.textContent = lotTxt + ' · ' + moveTxt + ' · ' + name;
    el.resValue.setAttribute('data-value', String(r.total));

    el.stPipLbl.textContent = sp ? 'Value of $1 move (this trade)' : 'Pip value (this trade)';
    el.stPip.innerHTML = '';
    el.stPip.appendChild(document.createTextNode(money(r.perPos)));
    var sm = document.createElement('small'); sm.textContent = sp ? 'per $1.00 price move' : 'per pip'; el.stPip.appendChild(sm);
    el.stPip.setAttribute('data-value', String(r.perPos));
    el.stLot.textContent = money(r.perLot);
    el.stLot.setAttribute('data-value', String(r.perLot));
    el.stUnits.textContent = num(r.units, 2) + ' ' + (sp ? SPECIAL[v.code].unit : v.code.slice(0, 3));

    el.stRate.innerHTML = '';
    var rateTxt, rateSub;
    if (sp || v.code.slice(3) === 'USD') { rateTxt = 'Not needed'; rateSub = sp ? 'Priced in USD' : 'USD is the quote currency'; }
    else { rateTxt = num(v.rate, 5); rateSub = rateTouched ? 'Your rate (' + RATES[v.code.slice(3)].name + ')' : 'Example rate: replace with live price'; }
    el.stRate.appendChild(document.createTextNode(rateTxt));
    var s2 = document.createElement('small'); s2.textContent = rateSub; el.stRate.appendChild(s2);

    // assumption messages
    el.resMsg.innerHTML = '';
    if (!sp && v.code.slice(3) !== 'USD' && !rateTouched) {
      var c = document.createElement('div'); c.className = 'sx-callout sx-callout--warn';
      c.textContent = 'Using an example ' + RATES[v.code.slice(3)].name + ' rate of ' + num(v.rate, 5) + '. Enter the live rate for an accurate figure.';
      el.resMsg.appendChild(c);
    }

    lastText = lotTxt + ' of ' + name + ', ' + moveTxt + ' = ' + money(r.total) + ' (pip value ' + money(r.perPos) + (sp ? ' per $1 move' : ' per pip') + ', USD account' +
      ((!sp && v.code.slice(3) !== 'USD') ? ', ' + RATES[v.code.slice(3)].name + ' at ' + num(v.rate, 5) : '') + '). Educational estimate, not advice. Pip Calculator by WorldBankFx:';
    writeUrl(v);
  }

  /* ---------- URL state ---------- */
  function writeUrl(v) {
    if (!urlReady) return;
    try {
      var p = new URLSearchParams();
      p.set('pair', v.code); p.set('lots', el.lots.value.trim()); p.set('pips', el.pips.value.trim());
      if (!el.rateField.hidden && rateTouched) p.set('rate', el.rate.value.trim());
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    } catch (e) { /* ignore */ }
  }
  function readUrl() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var pair = (p.get('pair') || '').toUpperCase();
    if (pair && el.pair.querySelector('option[value="' + pair + '"]')) el.pair.value = pair;
    if (p.get('lots') != null && p.get('lots').length < 24) el.lots.value = p.get('lots');
    if (p.get('pips') != null && p.get('pips').length < 24) el.pips.value = p.get('pips');
    syncPairUI();
    var r = p.get('rate');
    if (r != null && !el.rateField.hidden && r.length < 24) { el.rate.value = r; rateTouched = true; }
  }
  function shareUrl() { return location.origin + location.pathname + location.search; }

  /* ---------- Events ---------- */
  function applyExample(b) {
    el.pair.value = b.getAttribute('data-pair');
    el.lots.value = b.getAttribute('data-lots');
    el.pips.value = b.getAttribute('data-pips');
    lastRateCcy = null; rateTouched = false;
    syncPairUI(); render();
  }
  function reset() {
    el.pair.value = DEFAULTS.pair; el.lots.value = DEFAULTS.lots; el.pips.value = DEFAULTS.pips;
    lastRateCcy = null; rateTouched = false;
    syncPairUI(); render();
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (window.sx) window.sx.toast('Calculator reset');
  }

  function init() {
    cacheEls();
    if (!el.pair) return;
    readUrl();
    syncPairUI();
    el.pair.addEventListener('change', function () { lastRateCcy = null; rateTouched = false; syncPairUI(); render(); });
    ['lots', 'pips'].forEach(function (k) { el[k].addEventListener('input', render); });
    el.rate.addEventListener('input', function () { rateTouched = true; render(); });
    el.calcForm.addEventListener('submit', function (e) { e.preventDefault(); render(); if (document.activeElement && document.activeElement.blur && window.matchMedia('(max-width: 860px)').matches) document.activeElement.blur(); });
    el.calcForm.querySelectorAll('.calc-chip').forEach(function (b) { b.addEventListener('click', function () { applyExample(b); }); });
    el.lotPresets.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { el.lots.value = b.getAttribute('data-lot'); render(); });
    });
    el.resetBtn.addEventListener('click', reset);
    el.copyBtn.addEventListener('click', function () {
      if (!lastText) return;
      if (window.sx) window.sx.copy(lastText + ' ' + shareUrl(), 'Result copied');
    });
    el.shareBtn.addEventListener('click', function () {
      if (!lastText) return;
      if (window.sx) window.sx.share({ title: 'Forex Pip Calculator | WorldBankFx', text: lastText, url: shareUrl() });
    });
    render();
    urlReady = true; // the address bar only changes once the visitor edits something
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
