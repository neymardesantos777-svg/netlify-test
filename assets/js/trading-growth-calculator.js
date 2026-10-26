/* WorldBankFx — Trading Growth Calculator.
   Per trade:  win  -> +target% of the base balance,  loss -> -risk% of the base balance
   base = current balance when compounding, the starting balance when not.
   EV per trade (% of base)  = win% x target - (1 - win%) x risk
   Break-even win rate       = risk / (risk + target)
   The final balance depends only on HOW MANY trades win (k), not their order, so the odds are exact:
   k ~ Binomial(n, win%).  Compounding: S x (1+t)^k x (1-r)^(n-k).  Fixed size: S x (1 + k t - (n-k) r).
   The chart shows ONE random run (seeded, so a shared link reproduces it) beside the expected and typical lines.
   An account cannot go below $0: a loss is capped at what is left. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var DEFAULTS = { balance: '1000', target: '2', risk: '1', win: '50', trades: '50', comp: 'true' };
  var MAX_TRADES = 1000;
  var el = {}, chart = null, run = null, seed = 1, urlReady = false, lastText = '', logDirty = true;

  /* ---------- helpers ---------- */
  function parseNum(str) {
    var s = String(str == null ? '' : str).trim().replace(/[,\s]/g, '');
    if (s === '' || !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN;
    var n = Number(s); return isFinite(n) ? n : NaN;
  }
  function setErr(input, errEl, msg) {
    errEl.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function money(n) {
    if (!isFinite(n)) return 'Too large to show';
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e15) return s + '$' + a.toExponential(2).replace('e+', ' × 10^');
    if (a >= 1e12) return s + '$' + (a / 1e12).toFixed(2) + 'T';
    if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e7) return s + '$' + (a / 1e6).toFixed(2) + 'M';
    return s + '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function moneyShort(n) {
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e12) return s + '$' + (a / 1e12).toFixed(1) + 'T';
    if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(1) + 'B';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(1) + 'K';
    return s + '$' + a.toFixed(0);
  }
  function pct(n, d) { return (n >= 0 ? '+' : '') + n.toFixed(d == null ? 2 : d) + '%'; }
  function setStat(node, main, sub, cls) {
    node.className = cls || '';
    node.textContent = main;
    if (sub) { var s = document.createElement('small'); s.textContent = sub; node.appendChild(s); }
  }
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function token(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  /* ---------- maths (pure) ---------- */
  function finalFor(k, p) {           // balance after exactly k wins (no cap on a fixed-size account at 0 shown as 0)
    var n = p.n, t = p.t / 100, r = p.r / 100;
    if (p.comp) {
      if (k > 0 && 1 + t <= 0) return 0;
      var lg = Math.log(p.S) + k * Math.log1p(t) + (n - k) * (r >= 1 ? -Infinity : Math.log1p(-r));
      return isFinite(lg) ? Math.exp(lg) : (lg > 0 ? Infinity : 0);
    }
    return Math.max(0, p.S * (1 + k * t - (n - k) * r));
  }
  function binomPmf(n, w) {            // exact, log space
    var out = new Array(n + 1), lf = [0], i;
    for (i = 1; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i);
    if (w <= 0) { for (i = 0; i <= n; i++) out[i] = i === 0 ? 1 : 0; return out; }
    if (w >= 1) { for (i = 0; i <= n; i++) out[i] = i === n ? 1 : 0; return out; }
    var lw = Math.log(w), ll = Math.log1p(-w);
    for (i = 0; i <= n; i++) out[i] = Math.exp(lf[n] - lf[i] - lf[n - i] + i * lw + (n - i) * ll);
    return out;
  }
  function quantileK(pmf, q) {          // smallest k with CDF >= q
    var c = 0;
    for (var k = 0; k < pmf.length; k++) { c += pmf[k]; if (c >= q - 1e-12) return k; }
    return pmf.length - 1;
  }
  function expectedLongestRun(n, q) {   // E[longest run of an event of probability q in n trials], exact
    if (q <= 0) return 0;
    if (q >= 1) return n;
    var total = 0;
    for (var m = 1; m <= n; m++) {
      var qm = Math.pow(q, m), a = new Array(n + 1), i;
      for (i = 0; i < m && i <= n; i++) a[i] = 1;
      if (m <= n) a[m] = 1 - qm;
      for (i = m + 1; i <= n; i++) a[i] = a[i - 1] - (1 - q) * qm * a[i - m - 1];
      var pLong = 1 - a[n];             // P(longest run >= m)
      total += pLong;
      if (pLong < 1e-9) break;
    }
    return total;
  }
  function analyse(p) {
    var w = p.w / 100, t = p.t / 100, r = p.r / 100;
    var ev = w * t - (1 - w) * r;
    var pmf = binomPmf(p.n, w), k10 = quantileK(pmf, 0.10), k50 = quantileK(pmf, 0.50), k90 = quantileK(pmf, 0.90);
    var pProfit = 0;
    for (var k = 0; k <= p.n; k++) if (finalFor(k, p) > p.S * (1 + 1e-12)) pProfit += pmf[k];
    var expFinal = p.comp ? p.S * Math.pow(1 + ev, p.n) : p.S * (1 + p.n * ev);
    if (!isFinite(expFinal) || expFinal < 0) expFinal = Math.max(0, expFinal || 0);
    return {
      ev: ev * 100, evR: ev / r, rr: t / r, be: 100 * r / (r + t), pProfit: pProfit * 100,
      expFinal: expFinal, low: finalFor(k10, p), mid: finalFor(k50, p), high: finalFor(k90, p),
      longestLoss: expectedLongestRun(p.n, 1 - w), longestWin: expectedLongestRun(p.n, w)
    };
  }
  function simulate(p, sd) {
    var rnd = mulberry32(sd), bal = p.S, rows = [], wins = 0, peak = p.S, mdd = 0, mddAmt = 0, cw = 0, cl = 0, mw = 0, ml = 0, i;
    var sumW = 0, sumL = 0;
    for (i = 1; i <= p.n; i++) {
      var isWin = rnd() < p.w / 100, before = bal, base = p.comp ? bal : p.S;
      var pl = isWin ? base * p.t / 100 : -Math.min(bal, base * p.r / 100);
      bal += pl; if (bal < 0) bal = 0;
      if (isWin) { wins++; cw++; cl = 0; if (cw > mw) mw = cw; sumW += pl; } else { cl++; cw = 0; if (cl > ml) ml = cl; sumL += -pl; }
      if (bal > peak) peak = bal;
      var dd = peak > 0 ? (peak - bal) / peak * 100 : 0;
      if (dd > mdd) { mdd = dd; mddAmt = peak - bal; }
      rows.push({ n: i, win: isWin, before: before, pl: pl, after: bal, growth: (bal - p.S) / p.S * 100 });
    }
    return { rows: rows, final: bal, wins: wins, mdd: mdd, mddAmt: mddAmt, maxWin: mw, maxLoss: ml, avgWin: wins ? sumW / wins : 0, avgLoss: p.n - wins ? sumL / (p.n - wins) : 0 };
  }

  /* ---------- inputs ---------- */
  function validate() {
    var ok = true, msg, p = {};
    function num(id, errId, label, lo, hi, intOnly) {
      var v = parseNum(el[id].value); msg = '';
      if (el[id].value.trim() === '') msg = 'Enter ' + label;
      else if (isNaN(v)) msg = 'Numbers only, for example ' + DEFAULTS[id];
      else if (v < lo) msg = 'Minimum is ' + lo;
      else if (v > hi) msg = 'Maximum is ' + hi.toLocaleString('en-US');
      else if (intOnly && Math.floor(v) !== v) msg = 'Use a whole number';
      setErr(el[id], el[errId], msg); if (msg) ok = false;
      return v;
    }
    p.S = num('balance', 'balanceErr', 'your starting balance', 1, 1e9);
    p.t = num('target', 'targetErr', 'the profit % on a win', 0.01, 1000);
    p.r = num('risk', 'riskErr', 'the loss % on a loss', 0.01, 100);
    p.w = num('win', 'winErr', 'your win rate', 0, 100);
    p.n = num('trades', 'tradesErr', 'the number of trades', 1, MAX_TRADES, true);
    p.comp = el.comp.value === 'true';
    return ok ? p : null;
  }

  /* ---------- chart ---------- */
  function drawChart(p, a) {
    if (typeof Chart === 'undefined') return;
    var accent = token('--accent', '#c9a227'), heading = token('--heading', '#0a1220'), muted = token('--muted', '#6b7280'),
        grid = token('--border', 'rgba(0,0,0,.08)'), pos = token('--positive', '#2e7d5b'), neg = token('--negative', '#b23a48'),
        surf = token('--surface', '#fff'), bstrong = token('--border-strong', '#c9a227');
    var n = p.n, labels = ['Start'], bal = [p.S], expd = [p.S], typ = [p.S], i;
    var w = p.w / 100, t = p.t / 100, r = p.r / 100;
    var ev = w * t - (1 - w) * r, lg = r >= 1 ? -Infinity : (w * Math.log1p(t) + (1 - w) * Math.log1p(-r));
    for (i = 1; i <= n; i++) {
      labels.push('#' + i); bal.push(run.rows[i - 1].after);
      expd.push(Math.max(0, p.comp ? p.S * Math.pow(1 + ev, i) : p.S * (1 + i * ev)));
      typ.push(p.comp ? (isFinite(lg) ? p.S * Math.exp(i * lg) : 0) : Math.max(0, p.S * (1 + i * ev)));
    }
    var dots = n <= 60;
    var pc = [accent].concat(run.rows.map(function (x) { return x.win ? pos : neg; }));
    var data = {
      labels: labels,
      datasets: [
        { label: 'One simulated run', data: bal, borderColor: accent, borderWidth: 2.5, tension: 0.2, fill: false,
          pointRadius: dots ? 3.5 : 0, pointHoverRadius: 5, pointBackgroundColor: pc, pointBorderColor: pc },
        { label: 'Expected (average)', data: expd, borderColor: heading, borderWidth: 1.5, borderDash: [6, 4], pointRadius: 0, fill: false },
        { label: 'Typical (median) path', data: typ, borderColor: muted, borderWidth: 1.5, borderDash: [2, 4], pointRadius: 0, fill: false }
      ]
    };
    if (chart) { chart.destroy(); chart = null; }
    chart = new Chart($('growthChart'), {
      type: 'line', data: data,
      options: {
        responsive: true, maintainAspectRatio: false, animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 350 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: true, position: 'bottom', labels: { color: muted, boxWidth: 22, font: { size: 11 } } },
          tooltip: {
            backgroundColor: surf, borderColor: bstrong, borderWidth: 1, titleColor: heading, bodyColor: heading,
            callbacks: {
              label: function (c) {
                var s = ' ' + c.dataset.label + ': ' + money(c.parsed.y);
                if (c.datasetIndex === 0 && c.dataIndex > 0) { var x = run.rows[c.dataIndex - 1]; s += '  (' + (x.win ? 'Win ' : 'Loss ') + (x.pl >= 0 ? '+' : '') + money(x.pl) + ')'; }
                return s;
              }
            }
          }
        },
        scales: {
          x: { grid: { color: grid }, ticks: { color: muted, maxTicksLimit: 8, maxRotation: 0, font: { size: 11 } } },
          y: { grid: { color: grid }, ticks: { color: muted, font: { size: 11 }, callback: function (v) { return moneyShort(v); } } }
        }
      }
    });
    $('growthChart').setAttribute('aria-label', 'Line chart of account balance over ' + n + ' trades. One simulated run ends at ' + money(run.final) +
      '; the expected average is ' + money(a.expFinal) + ' and the typical median is ' + money(a.mid) + '. The trade log below lists every trade.');
  }

  /* ---------- render ---------- */
  function addMsg(kind, text) {
    var d = document.createElement('div');
    d.className = 'sx-callout' + (kind ? ' sx-callout--' + kind : '');
    d.textContent = text; el.resMsg.appendChild(d);
  }
  function blank() {
    el.resValue.textContent = '--';
    el.resCtx.textContent = 'Fix the highlighted field to see your projection.';
    ['stRR', 'stBE', 'stEV', 'stProfit', 'stExp', 'stLow', 'rFinal', 'rProfit', 'rWins', 'rDD', 'rStreak', 'rAvg', 'oStreak'].forEach(function (k) { setStat(el[k], '--'); });
    el.copyBtn.disabled = true; el.shareBtn.disabled = true; el.csvBtn.disabled = true;
    el.resMsg.innerHTML = ''; lastText = '';
  }
  function render() {
    var p = validate();
    if (!p) { blank(); return; }
    el.copyBtn.disabled = false; el.shareBtn.disabled = false; el.csvBtn.disabled = false;
    var a = analyse(p); run = simulate(p, seed); logDirty = true;
    var tl = p.n + (p.n === 1 ? ' trade' : ' trades');

    el.resLabel.textContent = 'Typical balance after ' + tl;
    el.resValue.textContent = money(a.mid);
    el.resValue.className = 'calc-result-value ' + (a.mid > p.S * 1.0000001 ? 'is-pos' : (a.mid < p.S * 0.9999999 ? 'is-neg' : ''));
    el.resCtx.textContent = 'Starting from ' + money(p.S) + ' · ' + (p.comp ? 'compounding' : 'fixed size') + ' · win rate ' + p.w + '%. Half of the possible outcomes end above this, half below.';

    setStat(el.stRR, '1 : ' + a.rr.toFixed(2), 'target / risk');
    setStat(el.stBE, a.be.toFixed(1) + '%', 'wins needed to break even');
    setStat(el.stEV, pct(a.ev, 2), (a.evR >= 0 ? '+' : '') + a.evR.toFixed(2) + 'R per trade (of the amount risked)', a.ev > 0 ? 'is-pos' : (a.ev < 0 ? 'is-neg' : ''));
    setStat(el.stProfit, a.pProfit.toFixed(1) + '%', 'chance of finishing above ' + money(p.S), a.pProfit >= 50 ? 'is-pos' : 'is-neg');
    setStat(el.stExp, money(a.expFinal), 'average of all outcomes', a.expFinal >= p.S ? 'is-pos' : 'is-neg');
    setStat(el.stLow, money(a.low), '1 run in 10 ends at or below this', a.low >= p.S ? 'is-pos' : 'is-neg');

    var x = run;
    setStat(el.rFinal, money(x.final), pct((x.final - p.S) / p.S * 100, 1) + ' vs start', x.final >= p.S ? 'is-pos' : 'is-neg');
    setStat(el.rProfit, (x.final - p.S >= 0 ? '+' : '') + money(x.final - p.S), 'profit or loss', x.final >= p.S ? 'is-pos' : 'is-neg');
    setStat(el.rWins, (x.wins / p.n * 100).toFixed(1) + '%', x.wins + ' wins / ' + (p.n - x.wins) + ' losses');
    setStat(el.rDD, '-' + x.mdd.toFixed(1) + '%', '-' + money(x.mddAmt) + ' from the peak', 'is-neg');
    setStat(el.rStreak, x.maxLoss + ' losses', 'longest win streak: ' + x.maxWin);
    setStat(el.rAvg, (x.wins ? '+' + money(x.avgWin) : '--'), 'average loss: ' + (p.n - x.wins ? '-' + money(x.avgLoss) : '--'));
    setStat(el.oStreak, '~' + a.longestLoss.toFixed(1) + ' losses', 'typical longest losing streak in ' + tl + ' (expected)');

    el.resMsg.innerHTML = '';
    if (a.ev < 0) addMsg('bad', 'Negative expectancy: with these numbers the plan loses ' + Math.abs(a.ev).toFixed(2) + '% of the balance per trade on average. More trades make it worse, not better. You need a win rate above ' + a.be.toFixed(1) + '%.');
    else if (a.ev === 0) addMsg('warn', 'Zero expectancy: on average this plan neither makes nor loses money before costs.');
    if (p.r > 5) addMsg('bad', 'Risking ' + p.r + '% per trade is very high. A losing streak of ' + Math.max(3, Math.round(a.longestLoss)) + ' trades is normal over ' + tl + ' and would cost about ' + (100 * (1 - Math.pow(1 - p.r / 100, Math.max(3, Math.round(a.longestLoss))))).toFixed(0) + '% of a compounding account.');
    else if (p.r > 2) addMsg('warn', 'Risking ' + p.r + '% per trade is above the 1-2% many traders use.');
    if (a.ev > 0 && p.w >= 70 && p.t > p.r) addMsg('warn', 'A ' + p.w + '% win rate with a bigger target than stop is hard to keep up in real markets. Your win rate is your own estimate: test it on a demo account before relying on it.');
    if (p.comp && isFinite(a.mid) && a.mid > p.S * 100) addMsg('', 'Compounding grows exponentially, so these numbers get huge fast. Real accounts meet spreads, slippage, broker limits and market liquidity that this model leaves out.');
    if (!p.comp && p.r > 0) addMsg('', 'Fixed size: every trade risks ' + money(p.S * p.r / 100) + ' and targets ' + money(p.S * p.t / 100) + ' no matter the balance.');

    drawChart(p, a);
    lastText = 'Trading Growth Calculator: ' + money(p.S) + ' start, +' + p.t + '% on a win, -' + p.r + '% on a loss, ' + p.w + '% win rate, ' + tl + (p.comp ? ' compounding' : ' fixed size') +
      ' -> typical balance ' + money(a.mid) + ', ' + a.pProfit.toFixed(0) + '% chance of profit, 1 run in 10 ends at or below ' + money(a.low) + '. An illustration, not a forecast. By WorldBankFx:';
    el.ctaPlan.textContent = 'Your plan: ' + p.t + '% target, ' + p.r + '% risk, ' + p.w + '% win rate over ' + tl;
    writeUrl();
    if (el.logBox.open) buildLog();
  }

  function buildLog() {
    if (!run || !logDirty) return;
    var f = document.createDocumentFragment();
    run.rows.forEach(function (x) {
      var tr = document.createElement('tr');
      if (x.n % 10 === 0) tr.className = 'is-milestone';
      var cells = [x.n, x.win ? 'Win' : 'Loss', money(x.before), (x.pl >= 0 ? '+' : '') + money(x.pl), money(x.after), pct(x.growth, 2)];
      cells.forEach(function (c, i) {
        var td = document.createElement('td'); td.textContent = c;
        if (i === 1) td.className = x.win ? 'is-pos' : 'is-neg';
        if (i === 3) td.className = x.pl >= 0 ? 'is-pos' : 'is-neg';
        tr.appendChild(td);
      });
      f.appendChild(tr);
    });
    el.logBody.innerHTML = ''; el.logBody.appendChild(f); logDirty = false;
  }

  function exportCsv() {
    if (!run) return;
    var p = validate(); if (!p) return;
    var lines = ['WorldBankFx Trading Growth Calculator', 'Starting balance,' + p.S, 'Target % per win,' + p.t, 'Risk % per loss,' + p.r, 'Win rate %,' + p.w,
      'Trades,' + p.n, 'Compounding,' + (p.comp ? 'yes' : 'no'), 'Random seed,' + seed, 'Final balance,' + run.final.toFixed(2), '', 'Trade,Result,Balance before,Profit/Loss,Balance after,Total growth %'];
    run.rows.forEach(function (x) { lines.push([x.n, x.win ? 'Win' : 'Loss', x.before.toFixed(2), x.pl.toFixed(2), x.after.toFixed(2), x.growth.toFixed(2)].join(',')); });
    var blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'worldbankfx-growth-calculator.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  /* ---------- URL ---------- */
  function writeUrl() {
    if (!urlReady) return;
    try {
      var q = new URLSearchParams();
      q.set('balance', el.balance.value.trim()); q.set('target', el.target.value.trim()); q.set('risk', el.risk.value.trim());
      q.set('win', el.win.value.trim()); q.set('trades', el.trades.value.trim()); q.set('comp', el.comp.value); q.set('seed', String(seed));
      history.replaceState(null, '', location.pathname + '?' + q.toString());
    } catch (e) { /* ignore */ }
  }
  function readUrl() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    ['balance', 'target', 'risk', 'win', 'trades'].forEach(function (k) { var v = q.get(k); if (v != null && v.length < 24) el[k].value = v; });
    if (q.get('comp') === 'false') el.comp.value = 'false';
    var s = parseInt(q.get('seed'), 10); if (isFinite(s) && s >= 0 && s < 4294967296) seed = s;
  }
  function shareUrl() { return location.origin + location.pathname + location.search; }
  function newSeed() { var b = new Uint32Array(1); if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(b); return b[0]; } return Math.floor(Math.random() * 4294967296); }

  /* ---------- init ---------- */
  function init() {
    ['calcForm', 'balance', 'target', 'risk', 'win', 'trades', 'comp', 'balanceErr', 'targetErr', 'riskErr', 'winErr', 'tradesErr',
     'resLabel', 'resValue', 'resCtx', 'resMsg', 'stRR', 'stBE', 'stEV', 'stProfit', 'stExp', 'stLow', 'rFinal', 'rProfit', 'rWins', 'rDD', 'rStreak', 'rAvg', 'oStreak',
     'copyBtn', 'shareBtn', 'csvBtn', 'printBtn', 'resetBtn', 'rerunBtn', 'ctaPlan', 'logBox', 'logBody'
    ].forEach(function (k) { el[k] = $(k); });
    if (!el.calcForm) return;
    seed = newSeed();
    readUrl();
    ['balance', 'target', 'risk', 'win', 'trades'].forEach(function (k) { el[k].addEventListener('input', render); });
    el.comp.addEventListener('change', render);
    el.calcForm.addEventListener('submit', function (e) { e.preventDefault(); render(); });
    el.calcForm.querySelectorAll('.calc-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        el.balance.value = b.getAttribute('data-balance'); el.target.value = b.getAttribute('data-target'); el.risk.value = b.getAttribute('data-risk');
        el.win.value = b.getAttribute('data-win'); el.trades.value = b.getAttribute('data-trades'); el.comp.value = b.getAttribute('data-comp') || 'true'; render();
      });
    });
    el.rerunBtn.addEventListener('click', function () { seed = newSeed(); render(); });
    el.resetBtn.addEventListener('click', function () {
      el.balance.value = DEFAULTS.balance; el.target.value = DEFAULTS.target; el.risk.value = DEFAULTS.risk; el.win.value = DEFAULTS.win;
      el.trades.value = DEFAULTS.trades; el.comp.value = DEFAULTS.comp; seed = newSeed(); render();
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      if (window.sx) window.sx.toast('Calculator reset');
    });
    el.copyBtn.addEventListener('click', function () { if (lastText && window.sx) window.sx.copy(lastText + ' ' + shareUrl(), 'Result copied'); });
    el.shareBtn.addEventListener('click', function () { if (lastText && window.sx) window.sx.share({ title: 'Trading Growth Calculator | WorldBankFx', text: lastText, url: shareUrl() }); });
    el.csvBtn.addEventListener('click', exportCsv);
    el.printBtn.addEventListener('click', function () { el.logBox.open = true; buildLog(); window.print(); });
    el.logBox.addEventListener('toggle', function () { if (el.logBox.open) buildLog(); });
    window.addEventListener('themechange', function () { var p = validate(); if (p && run) drawChart(p, analyse(p)); });
    render();
    urlReady = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
