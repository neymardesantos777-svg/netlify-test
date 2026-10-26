/* WorldBankFx — Forex Risk Calculator (position size, risk:reward, break-even win rate, expected value).
   risk$        = equity x risk%   (or the dollar amount typed)
   lots         = risk$ / ((stop + spread) x pip value per lot)   -> rounded DOWN to 0.01
   RR           = (target - spread) / (stop + spread)
   break-even   = 1 / (1 + RR)
   EV per trade = win% x reward$ - (1 - win%) x risk$
   Pip value per lot = pip size x contract size x USD value of one quote-currency unit (no live prices:
   non-USD-quote pairs use the rate the visitor types; the default is a labelled example). */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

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
  var SPECIAL = {
    XAUUSD: { contract: 100,  unit: 'oz',  label: 'Gold',     hint: 'Gold: enter stop and target as dollar price moves. 1.00 lot = 100 oz, so a $1.00 move = $100 per lot.' },
    XAGUSD: { contract: 5000, unit: 'oz',  label: 'Silver',   hint: 'Silver: enter stop and target as dollar price moves. 1.00 lot = 5,000 oz, so a $1.00 move = $5,000 per lot.' },
    BTCUSD: { contract: 1,    unit: 'BTC', label: 'Bitcoin',  hint: 'Bitcoin: enter stop and target as dollar price moves. 1.00 lot = 1 BTC, so a $1.00 move = $1 per lot.' },
    ETHUSD: { contract: 1,    unit: 'ETH', label: 'Ethereum', hint: 'Ethereum: enter stop and target as dollar price moves. 1.00 lot = 1 ETH, so a $1.00 move = $1 per lot.' }
  };
  var FX_CONTRACT = 100000;
  var LOT_STEP = 0.01;
  var DEFAULTS = { pair: 'EURUSD', equity: '1000', mode: 'percent', risk: '1', sl: '20', tp: '40', spread: '0', win: '50' };

  var mode = 'percent';
  var rateTouched = false;
  var lastRateCcy = null;
  var lastText = '';
  var urlReady = false;
  var el = {};

  /* ---------- helpers ---------- */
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
  function signedMoney(n) { return (n > 0 ? '+' : '') + money(n); }
  function num(n, dp) { return n.toLocaleString('en-US', { maximumFractionDigits: dp == null ? 4 : dp }); }
  function pairLabel(code) { return code.slice(0, 3) + '/' + code.slice(3); }
  function usdPerQuote(q, rate) { return q === 'USD' ? 1 : (RATES[q].inv ? 1 / rate : rate); }
  function pipSize(code) { return code.slice(3) === 'JPY' ? 0.01 : 0.0001; }
  function setErr(input, errEl, msg) {
    errEl.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function fixed2(n) { return n.toFixed(2); }

  /* ---------- core maths (pure) ---------- */
  function compute(i) {
    var sp = SPECIAL[i.code];
    var pvLot = sp ? sp.contract : pipSize(i.code) * FX_CONTRACT * usdPerQuote(i.code.slice(3), i.rate); // USD per 1.00 lot per pip (or per $1 move)
    var riskUsd = i.mode === 'percent' ? i.equity * i.risk / 100 : i.risk;
    var effSl = i.sl + i.spread, effTp = i.tp - i.spread;
    var lotsExact = riskUsd / (effSl * pvLot);
    var lots = Math.floor(lotsExact / LOT_STEP + 1e-9) * LOT_STEP;
    lots = Math.round(lots * 100) / 100;
    var rr = effTp / effSl, w = i.win / 100;
    var actualRisk = lots * effSl * pvLot, actualReward = lots * effTp * pvLot;
    var minLotRisk = LOT_STEP * effSl * pvLot;
    return {
      pvLot: pvLot, riskUsd: riskUsd, riskPct: riskUsd / i.equity * 100, lotsExact: lotsExact, lots: lots,
      rr: rr, be: 100 / (1 + rr), actualRisk: actualRisk, actualReward: actualReward,
      actualRiskPct: actualRisk / i.equity * 100, actualRewardPct: actualReward / i.equity * 100,
      evUsd: w * actualReward - (1 - w) * actualRisk, evR: w * rr - (1 - w), minLotRisk: minLotRisk,
      minLotRiskPct: minLotRisk / i.equity * 100, units: lots * (sp ? sp.contract : FX_CONTRACT), pvPos: lots * pvLot
    };
  }

  /* ---------- UI ---------- */
  function cacheEls() {
    ['calcForm', 'pair', 'equity', 'riskVal', 'sl', 'tp', 'spread', 'win', 'rate', 'equityErr', 'riskErr', 'slErr', 'tpErr', 'spreadErr', 'winErr', 'rateErr',
     'pairHint', 'riskLabel', 'riskHint', 'slLabel', 'tpLabel', 'spreadLabel', 'rateField', 'rateLabel', 'rateHint', 'modePct', 'modeUsd',
     'resLabel', 'resValue', 'resCtx', 'resMsg', 'stRisk', 'stReward', 'stRR', 'stBE', 'stEV', 'stUnits', 'copyBtn', 'shareBtn', 'resetBtn', 'ctaPlan'
    ].forEach(function (k) { el[k] = $(k); });
  }
  function setStat(node, main, sub, cls) {
    node.className = cls || '';
    node.textContent = main;
    if (sub) { var s = document.createElement('small'); s.textContent = sub; node.appendChild(s); }
  }

  function syncPairUI() {
    var code = el.pair.value, sp = SPECIAL[code], q = code.slice(3);
    var word = sp ? '(USD move)' : '(pips)';
    el.slLabel.textContent = 'Stop loss ' + word;
    el.tpLabel.textContent = 'Target ' + word;
    el.spreadLabel.textContent = 'Spread ' + word;
    if (sp) { el.pairHint.textContent = sp.hint; el.rateField.hidden = true; }
    else if (q === 'USD') { el.pairHint.textContent = 'USD is the quote currency, so one pip is a fixed $10 per standard lot. No rate needed.'; el.rateField.hidden = true; }
    else {
      var r = RATES[q];
      el.pairHint.textContent = (code.slice(0, 3) === 'USD' ? 'USD is the base currency' : 'Profit is paid in ' + q) + ', so the pip value depends on the ' + r.name + ' price.';
      el.rateField.hidden = false;
      el.rateLabel.textContent = r.name + ' rate (price now)';
      el.rateHint.textContent = 'Example rate ' + num(r.def, 4) + ' is pre-filled. Replace it with the live ' + r.name + ' price from your platform.';
      if (lastRateCcy !== q) { el.rate.value = String(r.def); rateTouched = false; }
      lastRateCcy = q;
    }
    if (sp || q === 'USD') lastRateCcy = null;
  }

  function setMode(m, convert) {
    var eq = parseNum(el.equity.value), cur = parseNum(el.riskVal.value);
    if (convert && m !== mode && eq > 0 && cur > 0) {
      var v = m === 'dollar' ? eq * cur / 100 : cur / eq * 100;
      el.riskVal.value = trimZeros(String(Math.round(v * 100) / 100), 0);
    }
    mode = m;
    el.modePct.setAttribute('aria-pressed', String(m === 'percent'));
    el.modeUsd.setAttribute('aria-pressed', String(m === 'dollar'));
    el.riskLabel.textContent = m === 'percent' ? 'Risk per trade (% of equity)' : 'Risk per trade ($)';
    el.riskHint.textContent = m === 'percent' ? 'Many traders cap this at 1-2%' : 'The most you accept losing on this trade';
    el.riskVal.placeholder = m === 'percent' ? 'e.g. 1' : 'e.g. 10';
  }

  function validate() {
    var code = el.pair.value, sp = SPECIAL[code], ok = true, msg, o = { code: code, mode: mode, rate: 1 };
    var unit = sp ? 'dollars' : 'pips', lo = sp ? 0.01 : 0.1, hi = sp ? 1000000 : 10000;

    o.equity = parseNum(el.equity.value); msg = '';
    if (el.equity.value.trim() === '') msg = 'Enter your account equity, for example 1000';
    else if (isNaN(o.equity)) msg = 'Numbers only, for example 1000';
    else if (o.equity < 1) msg = 'Equity must be at least $1';
    else if (o.equity > 1e9) msg = 'That equity looks too large';
    setErr(el.equity, el.equityErr, msg); if (msg) ok = false;

    o.risk = parseNum(el.riskVal.value); msg = '';
    if (el.riskVal.value.trim() === '') msg = mode === 'percent' ? 'Enter a risk %, for example 1' : 'Enter a dollar risk, for example 10';
    else if (isNaN(o.risk)) msg = 'Numbers only, for example ' + (mode === 'percent' ? '1' : '10');
    else if (o.risk <= 0) msg = 'Risk must be above 0';
    else if (mode === 'percent' && o.risk > 100) msg = 'Risk cannot be more than 100% of your equity';
    else if (mode === 'dollar' && !isNaN(o.equity) && o.risk > o.equity) msg = 'Risk cannot be more than your equity';
    setErr(el.riskVal, el.riskErr, msg); if (msg) ok = false;

    o.sl = parseNum(el.sl.value); msg = '';
    if (el.sl.value.trim() === '') msg = 'Enter your stop loss distance';
    else if (isNaN(o.sl)) msg = 'Numbers only, for example 20';
    else if (o.sl < lo) msg = 'Minimum is ' + lo + ' ' + unit;
    else if (o.sl > hi) msg = 'Maximum is ' + num(hi, 0) + ' ' + unit;
    setErr(el.sl, el.slErr, msg); if (msg) ok = false;

    o.tp = parseNum(el.tp.value); msg = '';
    if (el.tp.value.trim() === '') msg = 'Enter your target distance';
    else if (isNaN(o.tp)) msg = 'Numbers only, for example 40';
    else if (o.tp < lo) msg = 'Minimum is ' + lo + ' ' + unit;
    else if (o.tp > hi) msg = 'Maximum is ' + num(hi, 0) + ' ' + unit;
    setErr(el.tp, el.tpErr, msg); if (msg) ok = false;

    o.spread = el.spread.value.trim() === '' ? 0 : parseNum(el.spread.value); msg = '';
    if (isNaN(o.spread)) msg = 'Numbers only, or leave it at 0';
    else if (o.spread < 0) msg = 'Spread cannot be negative';
    else if (o.spread > hi) msg = 'That spread looks too large';
    else if (!isNaN(o.tp) && o.spread >= o.tp) msg = 'Your target must be bigger than the spread';
    setErr(el.spread, el.spreadErr, msg); if (msg) ok = false;

    o.win = parseNum(el.win.value); msg = '';
    if (el.win.value.trim() === '') msg = 'Enter a win rate between 0 and 100';
    else if (isNaN(o.win)) msg = 'Numbers only, for example 50';
    else if (o.win < 0 || o.win > 100) msg = 'Win rate must be between 0 and 100';
    setErr(el.win, el.winErr, msg); if (msg) ok = false;

    if (!el.rateField.hidden) {
      o.rate = parseNum(el.rate.value); msg = '';
      if (el.rate.value.trim() === '') msg = 'Enter the current rate';
      else if (isNaN(o.rate)) msg = 'Numbers only, for example ' + num(RATES[code.slice(3)].def, 4);
      else if (o.rate <= 0) msg = 'Rate must be above 0';
      else if (o.rate > 1000000) msg = 'That rate looks too large';
      setErr(el.rate, el.rateErr, msg); if (msg) ok = false;
    } else setErr(el.rate, el.rateErr, '');
    return ok ? o : null;
  }

  function addMsg(kind, text) {
    var d = document.createElement('div');
    d.className = 'sx-callout' + (kind ? ' sx-callout--' + kind : '');
    d.textContent = text;
    el.resMsg.appendChild(d);
  }

  function render() {
    var o = validate();
    el.resMsg.innerHTML = '';
    if (!o) {
      el.resLabel.textContent = 'Check your inputs';
      el.resValue.textContent = '--';
      el.resCtx.textContent = 'Fix the highlighted field to see your position size.';
      ['stRisk', 'stReward', 'stRR', 'stBE', 'stEV', 'stUnits'].forEach(function (k) { setStat(el[k], '--'); });
      el.ctaPlan.textContent = '';
      lastText = ''; el.copyBtn.disabled = true; el.shareBtn.disabled = true;
      return;
    }
    el.copyBtn.disabled = false; el.shareBtn.disabled = false;
    var sp = SPECIAL[o.code], r = compute(o), name = pairLabel(o.code);
    var unit = sp ? '$' + num(o.sl, 2) + ' stop' : num(o.sl, 2) + '-pip stop';
    var belowMin = r.lots < LOT_STEP - 1e-12;

    el.resLabel.textContent = 'Position size';
    el.resValue.textContent = belowMin ? '0.00 lots' : fixed2(r.lots) + ' lots';
    el.resValue.setAttribute('data-value', String(r.lots));
    el.resCtx.textContent = 'Risk ' + money(r.riskUsd) + ' (' + num(r.riskPct, 2) + '% of ' + money(o.equity) + ') with a ' + unit + ' on ' + name;

    setStat(el.stRisk, money(r.actualRisk), num(r.actualRiskPct, 2) + '% of equity' + (Math.abs(r.actualRisk - r.riskUsd) > 0.005 ? ' (planned ' + money(r.riskUsd) + ')' : ''), 'is-neg');
    setStat(el.stReward, money(r.actualReward), num(r.actualRewardPct, 2) + '% of equity at your target', 'is-pos');
    setStat(el.stRR, '1 : ' + r.rr.toFixed(2), o.spread > 0 ? 'after spread is counted' : 'target / stop');
    setStat(el.stBE, r.be.toFixed(1) + '%', 'wins needed just to break even');
    setStat(el.stEV, signedMoney(r.evUsd), (r.evR >= 0 ? '+' : '') + r.evR.toFixed(2) + 'R per trade if you win ' + num(o.win, 1) + '%', r.evUsd > 0 ? 'is-pos' : (r.evUsd < 0 ? 'is-neg' : ''));
    el.stRisk.setAttribute('data-value', String(r.actualRisk)); el.stReward.setAttribute('data-value', String(r.actualReward));
    setStat(el.stUnits, num(r.units, 2) + ' ' + (sp ? SPECIAL[o.code].unit : o.code.slice(0, 3)), money(r.pvPos) + (sp ? ' per $1 move' : ' per pip'));

    /* messages */
    if (belowMin) {
      addMsg('warn', 'Too small to trade: the exact size is ' + r.lotsExact.toFixed(4) + ' lots, below the usual 0.01 minimum. A 0.01 lot would risk ' + money(r.minLotRisk) + ' (' + num(r.minLotRiskPct, 2) + '% of equity). Use a tighter stop, a smaller-value instrument, or accept the larger risk knowingly.');
    } else if (Math.abs(r.lotsExact - r.lots) > 1e-9) {
      addMsg('', 'Exact size is ' + r.lotsExact.toFixed(4) + ' lots. It is rounded down to ' + fixed2(r.lots) + ' so you never risk more than planned.');
    }
    if (r.riskPct > 5) addMsg('bad', 'Risking ' + num(r.riskPct, 2) + '% per trade is very high. A short losing streak could take a large part of your account. Many educators teach 1-2% or less.');
    else if (r.riskPct > 2) addMsg('warn', 'Risking ' + num(r.riskPct, 2) + '% per trade is above the 1-2% many traders use. Losing streaks happen to everyone.');
    if (o.spread > 0 && o.sl <= o.spread) addMsg('bad', 'Your stop is no bigger than the spread, so you could be stopped out almost immediately.');
    if (r.rr < 1) addMsg('', 'Your target is smaller than your stop, so you would need to win more than ' + r.be.toFixed(1) + '% of trades just to break even.');
    if (!sp && o.code.slice(3) !== 'USD' && !rateTouched) addMsg('warn', 'Using an example ' + RATES[o.code.slice(3)].name + ' rate of ' + num(o.rate, 5) + '. Enter the live rate for an accurate lot size.');

    el.ctaPlan.textContent = 'Your plan: risk ' + money(r.actualRisk) + ' to make ' + money(r.actualReward) + ' · ' + (belowMin ? '0.00' : fixed2(r.lots)) + ' lots on ' + name;

    lastText = 'Position size ' + (belowMin ? '0.00' : fixed2(r.lots)) + ' lots on ' + name + ': risk ' + money(r.actualRisk) + ' (' + num(r.actualRiskPct, 2) + '% of ' + money(o.equity) + ') with a ' + unit +
      ', reward ' + money(r.actualReward) + ' (1:' + r.rr.toFixed(2) + '). Break-even win rate ' + r.be.toFixed(1) + '%. Educational estimate, not advice. Risk Calculator by WorldBankFx:';
    writeUrl(o);
  }

  /* ---------- URL ---------- */
  function writeUrl(o) {
    if (!urlReady) return;
    try {
      var p = new URLSearchParams();
      p.set('pair', o.code); p.set('equity', el.equity.value.trim()); p.set('mode', mode); p.set('risk', el.riskVal.value.trim());
      p.set('sl', el.sl.value.trim()); p.set('tp', el.tp.value.trim()); p.set('spread', el.spread.value.trim()); p.set('win', el.win.value.trim());
      if (!el.rateField.hidden && rateTouched) p.set('rate', el.rate.value.trim());
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    } catch (e) { /* ignore */ }
  }
  function readUrl() {
    var p; try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var pair = (p.get('pair') || '').toUpperCase();
    if (pair && el.pair.querySelector('option[value="' + pair + '"]')) el.pair.value = pair;
    var map = { equity: 'equity', risk: 'riskVal', sl: 'sl', tp: 'tp', spread: 'spread', win: 'win' };
    Object.keys(map).forEach(function (k) { var v = p.get(k); if (v != null && v.length < 24) el[map[k]].value = v; });
    if (p.get('mode') === 'dollar') mode = 'dollar';
    syncPairUI();
    var r = p.get('rate');
    if (r != null && !el.rateField.hidden && r.length < 24) { el.rate.value = r; rateTouched = true; }
  }
  function shareUrl() { return location.origin + location.pathname + location.search; }

  /* ---------- events ---------- */
  function applyExample(b) {
    el.pair.value = b.getAttribute('data-pair'); el.equity.value = b.getAttribute('data-equity');
    el.sl.value = b.getAttribute('data-sl'); el.tp.value = b.getAttribute('data-tp'); el.spread.value = b.getAttribute('data-spread') || '0';
    el.riskVal.value = b.getAttribute('data-risk'); mode = 'percent';
    lastRateCcy = null; rateTouched = false;
    setMode('percent', false); syncPairUI(); render();
  }
  function reset() {
    el.pair.value = DEFAULTS.pair; el.equity.value = DEFAULTS.equity; el.riskVal.value = DEFAULTS.risk;
    el.sl.value = DEFAULTS.sl; el.tp.value = DEFAULTS.tp; el.spread.value = DEFAULTS.spread; el.win.value = DEFAULTS.win;
    lastRateCcy = null; rateTouched = false;
    setMode('percent', false); syncPairUI(); render();
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    if (window.sx) window.sx.toast('Calculator reset');
  }

  function init() {
    cacheEls();
    if (!el.pair) return;
    readUrl();
    setMode(mode, false);
    syncPairUI();
    el.pair.addEventListener('change', function () { lastRateCcy = null; rateTouched = false; syncPairUI(); render(); });
    ['equity', 'riskVal', 'sl', 'tp', 'spread', 'win'].forEach(function (k) { el[k].addEventListener('input', render); });
    el.rate.addEventListener('input', function () { rateTouched = true; render(); });
    el.modePct.addEventListener('click', function () { setMode('percent', true); render(); });
    el.modeUsd.addEventListener('click', function () { setMode('dollar', true); render(); });
    el.calcForm.addEventListener('submit', function (e) {
      e.preventDefault(); render();
      if (document.activeElement && document.activeElement.blur && window.matchMedia('(max-width: 860px)').matches) document.activeElement.blur();
    });
    el.calcForm.querySelectorAll('.calc-chip').forEach(function (b) { b.addEventListener('click', function () { applyExample(b); }); });
    el.resetBtn.addEventListener('click', reset);
    el.copyBtn.addEventListener('click', function () { if (lastText && window.sx) window.sx.copy(lastText + ' ' + shareUrl(), 'Result copied'); });
    el.shareBtn.addEventListener('click', function () { if (lastText && window.sx) window.sx.share({ title: 'Forex Risk Calculator | WorldBankFx', text: lastText, url: shareUrl() }); });
    render();
    urlReady = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
