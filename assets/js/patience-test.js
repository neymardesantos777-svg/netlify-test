(function() {
      var saved = null;
      try { saved = localStorage.getItem('cc-theme'); } catch (e) {}
      var theme = saved || ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', theme);
    })();
  

    // ── Theme ──

// ── Mobile Nav ──

// ── Payment Modal ──
function openPayment(product, price) {
  document.getElementById('modalProductName').textContent = product;
  document.getElementById('modalPrice').textContent = price;
  document.getElementById('paymentModal').style.display = 'flex';
  document.getElementById('whatsappBtn').href = 'https://wa.me/256783354348?text=' + encodeURIComponent('Hi! I want to purchase: ' + product + ' (' + price + '). Please send payment details.');
  document.getElementById('emailBtn').href = 'mailto:unlimited.worldbankfx@gmail.com?subject=' + encodeURIComponent('Purchase: ' + product) + '&body=' + encodeURIComponent('Hi,\n\nI would like to purchase:\n' + product + ' — ' + price + '\n\nPlease confirm payment details.\n\nThank you!');
}
function closePayment() {
  document.getElementById('paymentModal').style.display = 'none';
}
document.getElementById('paymentModal').addEventListener('click', function(e) {
  if (e.target === document.getElementById('paymentModal')) closePayment();
});

// ── Brokers Modal ──
document.getElementById('brokersModal').addEventListener('click', function(e) {
  if (e.target === document.getElementById('brokersModal')) closeBrokers();
});


// ── CONFIG ─────────────────────────────────────────────────────────────────────
var LEVELS = {
  normal: { setups:10, time:60, trapRate:0.35, pairs:['XAUUSD','EURUSD','GBPJPY','US30'],              tfs:['H1','H4','M15'] },
  fast:   { setups:15, time:30, trapRate:0.45, pairs:['XAUUSD','EURUSD','GBPUSD','USDJPY','BTCUSD'],  tfs:['M5','M15','H1'] },
  brutal: { setups:20, time:20, trapRate:0.62, pairs:['XAUUSD','BTCUSD','GBPJPY','NAS100','EURUSD'],  tfs:['M1','M5','M15'] },
};

// ── STATE ──────────────────────────────────────────────────────────────────────
var cfg         = LEVELS.normal;
var setupIdx    = 0;
var correct     = 0;
var mistakes    = 0;
var timerSec    = 60;
var timerInt    = null;
var totalSec    = 60;
var roundIsEntry = false;
var signalShown = false;
var acted       = false;
var prices      = [];

// ── HELPERS ───────────────────────────────────────────────────────────────────
function show(id) {
  document.querySelectorAll('.screen').forEach(function(s){ s.classList.remove('active'); });
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}
function pickLevel(el, key) {
  document.querySelectorAll('.lvl-btn').forEach(function(b){ b.classList.remove('sel'); });
  el.classList.add('sel');
  cfg = LEVELS[key];
}

// ── START ─────────────────────────────────────────────────────────────────────
function startGame() {
  setupIdx = 0;
  correct  = 0;
  mistakes = 0;

  var row = document.getElementById('dotsRow');
  row.innerHTML = '';
  for (var i = 0; i < cfg.setups; i++) {
    var d = document.createElement('div');
    d.className = 'dot';
    d.id = 'dot' + i;
    row.appendChild(d);
  }
  document.getElementById('hCorrect').textContent  = '0';
  document.getElementById('hMistakes').textContent = '0';

  show('sGame');
  nextSetup();
}

// ── LIVE CHART ENGINE ─────────────────────────────────────────────────────────
var liveChart = (function() {
  var raf = null;
  var canvas, ctx;
  var W, H;
  var candles = [];          // {o,h,l,c,vol}
  var livePrice = 0;
  var liveTick  = 0;
  var basePrice = 0;
  var tickCount = 0;
  var entryLine = null;  // { price, dir } drawn after player acts

  // pair decimal places
  var DECIMALS = { XAUUSD:2, BTCUSD:1, US30:1, NAS100:1, EURUSD:5, GBPUSD:5, USDJPY:3, GBPJPY:3, AUDUSD:5 };

  function dec(pair) { return DECIMALS[pair] || 5; }

  function rand(min,max){ return min + Math.random()*(max-min); }

  // pulls live theme colors straight from CSS custom properties so the
  // chart always matches whatever theme (light/dark) is active
  function palette() {
    var cs = getComputedStyle(document.documentElement);
    function v(name){ return cs.getPropertyValue(name).trim(); }
    return {
      bg: v('--surface'),
      grid: v('--border'),
      up: v('--positive'),
      down: v('--negative'),
      accent: v('--accent'),
      onAccent: v('--on-accent')
    };
  }

  function seedCandles(pair) {
    candles = [];
    var p = ({ XAUUSD:2310, BTCUSD:62000, US30:38500, NAS100:17800,
               EURUSD:1.0850, GBPUSD:1.2600, USDJPY:154.50, GBPJPY:195.00, AUDUSD:0.6500 })[pair] || 1.0850;
    basePrice = p;
    livePrice = p;
    for (var i = 0; i < 40; i++) {
      var o = livePrice;
      var move = rand(-0.0008, 0.0008) * p;
      var c = o + move;
      var h = Math.max(o,c) + rand(0, 0.0004)*p;
      var l = Math.min(o,c) - rand(0, 0.0004)*p;
      candles.push({ o:o, h:h, l:l, c:c });
      livePrice = c;
    }
  }

  function draw() {
    if (!canvas) return;
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height;

    var P = palette();

    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = P.bg;
    ctx.fillRect(0,0,W,H);

    // grid
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 0.5;
    for (var r = 1; r < 4; r++) {
      ctx.beginPath(); ctx.moveTo(0, H*r/4); ctx.lineTo(W, H*r/4); ctx.stroke();
    }
    for (var c2 = 1; c2 < 8; c2++) {
      ctx.beginPath(); ctx.moveTo(W*c2/8, 0); ctx.lineTo(W*c2/8, H); ctx.stroke();
    }
    ctx.restore();

    if (candles.length < 2) return;

    var all = candles.map(function(c){ return [c.h, c.l]; }).flat();
    var hi = Math.max.apply(null, all);
    var lo = Math.min.apply(null, all);
    var range = hi - lo || 0.001;
    var pad = 12;
    var cw = Math.max(4, Math.floor((W - pad*2) / candles.length) - 1);
    cw = Math.min(cw, 14);
    var gap = Math.floor((W - pad*2) / candles.length);

    function toY(v){ return pad + (1 - (v-lo)/range) * (H - pad*2); }

    candles.forEach(function(cd, i) {
      var x = pad + i * gap + gap/2;
      var bull = cd.c >= cd.o;
      var col = bull ? P.up : P.down;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, toY(cd.h));
      ctx.lineTo(x, toY(cd.l));
      ctx.stroke();
      ctx.fillStyle = col;
      var oy = toY(Math.max(cd.o,cd.c));
      var ch = Math.max(1, Math.abs(toY(cd.o)-toY(cd.c)));
      ctx.fillRect(x - cw/2, oy, cw, ch);
    });

    // live price line
    var lastC = candles[candles.length-1].c;
    var ly = toY(lastC);
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 1;
    ctx.setLineDash([4,6]);
    ctx.beginPath(); ctx.moveTo(0,ly); ctx.lineTo(W,ly); ctx.stroke();
    ctx.restore();

    // entry line (shown after player clicks Buy/Sell)
    if (entryLine) {
      var ely = toY(entryLine.price);
      var eCol = entryLine.dir === 'buy' ? P.up : P.down;
      ctx.strokeStyle = eCol;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6,4]);
      ctx.beginPath(); ctx.moveTo(0, ely); ctx.lineTo(W, ely); ctx.stroke();
      ctx.setLineDash([]);
      // label
      ctx.fillStyle = eCol;
      ctx.fillRect(W - 62, ely - 10, 58, 18);
      ctx.fillStyle = P.onAccent;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'right';
      ctx.fillText((entryLine.dir === 'buy' ? '▲ ENTRY' : '▼ ENTRY'), W - 6, ely + 4);
      ctx.textAlign = 'left';
    }
  }

  function tick() {
    if (!canvas) return;
    tickCount++;
    var move = rand(-0.0006, 0.0006) * basePrice;
    livePrice += move;
    var last = candles[candles.length-1];
    last.c = livePrice;
    last.h = Math.max(last.h, livePrice);
    last.l = Math.min(last.l, livePrice);

    if (tickCount % 8 === 0) {
      candles.push({ o:livePrice, h:livePrice, l:livePrice, c:livePrice });
      if (candles.length > 50) candles.shift();
    }

    // update ticker
    var change = livePrice - basePrice;
    var dStr = livePrice.toFixed(dec(window._currentPair || 'EURUSD'));
    var cStr = (change >= 0 ? '+' : '') + change.toFixed(dec(window._currentPair || 'EURUSD'));
    var el = document.getElementById('tickerPrice');
    if (el) el.textContent = dStr;
    var cel = document.getElementById('tickerChange');
    if (cel) {
      cel.textContent = cStr;
      cel.classList.toggle('val-pos', change >= 0);
      cel.classList.toggle('val-neg', change < 0);
    }

    draw();
    raf = requestAnimationFrame(tick);
  }

  return {
    lastClose: function() {
      return candles.length ? candles[candles.length-1].c : livePrice;
    },
    drawEntryLine: function(price, dir) {
      entryLine = { price: price, dir: dir };
      draw();
    },
    redraw: function() { draw(); },
    resolveCandles: function(isEntry, playerDir, callback) {
      // Stop normal tick animation
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      var entryPrice = candles[candles.length-1].c;
      var resolved = 0;
      var totalResCandles = 2;
      var delay = 800; // ms per candle

      function addResolutionCandle(idx) {
        var p = candles[candles.length-1].c;
        var move, o, h, l, c;

        if (isEntry) {
          // Real signal: price moves in the correct direction
          var correctDir = (playerDir === 'buy') ? 1 : -1;
          // First candle moves correctly, second confirms
          move = rand(0.0012, 0.0025) * basePrice * correctDir;
          o = p;
          c = o + move;
          h = Math.max(o,c) + rand(0,0.0005)*basePrice;
          l = Math.min(o,c) - rand(0,0.0003)*basePrice;
        } else {
          // Trap: price moves AGAINST player regardless of their direction
          var wrongDir = (playerDir === 'buy') ? -1 : 1;
          // Traps move against you
          move = rand(0.001, 0.0022) * basePrice * wrongDir;
          o = p;
          c = o + move;
          h = Math.max(o,c) + rand(0,0.0004)*basePrice;
          l = Math.min(o,c) - rand(0,0.0005)*basePrice;
        }

        candles.push({ o:o, h:h, l:l, c:c, resolution: true });
        if (candles.length > 52) candles.shift();
        livePrice = c;
        draw();

        resolved++;
        if (resolved < totalResCandles) {
          setTimeout(function(){ addResolutionCandle(idx+1); }, delay);
        } else {
          // done — call back with final close
          setTimeout(function(){
            entryLine = null;
            callback(candles[candles.length-1].c);
          }, 300);
        }
      }

      setTimeout(function(){ addResolutionCandle(0); }, 200);
    },
    start: function(pair) {
      canvas = document.getElementById('chartCanvas');
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      seedCandles(pair);
      entryLine = null;
      tickCount = 0;
      if (raf) cancelAnimationFrame(raf);
      tick();
    },
    stop: function() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      entryLine = null;
    },
    inject: function(type) {
      // type: 'entry' | 'trap' | 'noise'
      if (type === 'entry') {
        // push a strong bullish candle
        var p = livePrice;
        var move = rand(0.0015, 0.003) * basePrice;
        candles.push({ o:p, h:p+move*1.1, l:p-move*0.1, c:p+move });
        livePrice = p + move;
      } else if (type === 'trap') {
        // spike up then reversal
        var p2 = livePrice;
        var spike = rand(0.001, 0.002) * basePrice;
        candles.push({ o:p2, h:p2+spike, l:p2-spike*0.1, c:p2-spike*0.3 });
        livePrice = p2 - spike * 0.3;
      }
      if (candles.length > 50) candles.shift();
      draw();
    }
  };
})();

// ── NEXT SETUP ────────────────────────────────────────────────────────────────
function nextSetup() {
  if (setupIdx >= cfg.setups) { endGame(); return; }

  clearInterval(timerInt);
  if (window._liveInt) { clearInterval(window._liveInt); window._liveInt = null; }

  acted = false;
  signalShown = false;
  playerDir = null;
  document.getElementById('resolvingBadge').classList.remove('show');

  // pick pair + TF
  var pair = cfg.pairs[Math.floor(Math.random() * cfg.pairs.length)];
  var tf   = cfg.tfs[Math.floor(Math.random() * cfg.tfs.length)];
  window._currentPair = pair;
  document.getElementById('cPair').textContent = pair;
  document.getElementById('cTF').textContent   = tf;

  // decide round type
  roundIsEntry = Math.random() > cfg.trapRate;
  var isTrap   = !roundIsEntry && Math.random() < 0.6;

  document.getElementById('hSetup').textContent = (setupIdx + 1) + ' / ' + cfg.setups;

  // reset timer display
  timerSec = cfg.time;
  totalSec = cfg.time;
  document.getElementById('hTimer').textContent   = timerSec;
  document.getElementById('hTimerCell').className = 'hud-cell';

  setLamp('waiting');
  setMsg('noise', 'Reading market structure...');
  setBtns(false);
  hideFb();

  // start live chart
  liveChart.start(pair);

  // signal reveal timing
  var signalDelay = Math.floor(Math.random() * (cfg.time * 0.4)) + Math.floor(cfg.time * 0.15);
  signalDelay = Math.min(signalDelay, cfg.time - 6);

  var setupTimer = 0;
  window._liveInt = setInterval(function() {
    setupTimer++;

    // reveal signal
    if (!signalShown && setupTimer >= signalDelay) {
      signalShown = true;
      if (roundIsEntry) {
        setLamp('entry');
        setMsg('entry', '✅ Structure confirmed — Entry zone forming');
        liveChart.inject('entry');
      } else if (isTrap) {
        setLamp('trap');
        setMsg('fake', '⚠️ Momentum spike — looks like a breakout...');
        liveChart.inject('trap');
      } else {
        setLamp('forming');
        setMsg('forming', '🔍 Pattern developing — stay alert...');
      }
      setBtns(true);
    }

    // countdown
    timerSec--;
    document.getElementById('hTimer').textContent = timerSec;
    if (timerSec <= Math.floor(cfg.time * 0.25)) {
      document.getElementById('hTimerCell').className = 'hud-cell danger';
    } else if (timerSec <= Math.floor(cfg.time * 0.5)) {
      document.getElementById('hTimerCell').className = 'hud-cell warn';
    }

    if (timerSec <= 0) {
      clearInterval(window._liveInt);
      window._liveInt = null;
      if (!acted) {
        // time out — counts as a miss if entry, or correct if noise
        if (roundIsEntry && signalShown) {
          score(false, 'timeout');
        } else if (!roundIsEntry && !signalShown) {
          // waited correctly through noise
          score(true, 'noise-skip');
        } else {
          score(false, 'timeout');
        }
      }
    }
  }, 1000);
}

// ── DECISIONS ─────────────────────────────────────────────────────────────────
// playerDir: 'buy' | 'sell' | null (skip)
var playerDir = null;

function doTrade(dir) {
  if (acted) return;
  acted = true;
  playerDir = dir;
  setBtns(false);
  clearInterval(window._liveInt);
  window._liveInt = null;
  clearInterval(timerInt);

  // Show resolving badge
  document.getElementById('resolvingBadge').classList.add('show');
  document.getElementById('resolvingTxt').textContent =
    (dir === 'buy' ? '▲ BUY' : '▼ SELL') + ' — RESOLVING...';

  // Draw entry line on chart at current last price
  var entryPrice = liveChart.lastClose();
  liveChart.drawEntryLine(entryPrice, dir);

  // Animate 2 resolution candles, then judge
  liveChart.resolveCandles(roundIsEntry, dir, function(exitPrice) {
    document.getElementById('resolvingBadge').classList.remove('show');

    var priceWon = (dir === 'buy')
      ? (exitPrice > entryPrice)
      : (exitPrice < entryPrice);

    // Core logic: win only if BOTH direction correct AND it was a real entry
    if (!signalShown) {
      // jumped in with no signal — always wrong regardless of price
      score(false, 'enter-no-signal');
    } else if (roundIsEntry && priceWon) {
      score(true, 'enter-entry');
    } else if (roundIsEntry && !priceWon) {
      // right to enter but wrong direction
      score(false, 'wrong-direction');
    } else {
      // it was a trap — price may have gone their way briefly but setup was fake
      score(false, 'enter-trap');
    }
  });
}

function doSkip() {
  if (acted) return;
  acted = true;
  playerDir = null;
  setBtns(false);
  clearInterval(window._liveInt);
  window._liveInt = null;

  if (roundIsEntry && signalShown) {
    score(false, 'skip-entry');
  } else {
    score(true, 'skip-noise');
  }
}

// ── SCORING ───────────────────────────────────────────────────────────────────
function score(isCorrect, type) {
  var dot = document.getElementById('dot' + setupIdx);

  if (isCorrect) {
    correct++;
    document.getElementById('hCorrect').textContent = correct;
    dot.classList.add('ok');
    dot.textContent = '✓';
    if (type === 'enter-entry') {
      var dirLabel = playerDir === 'buy' ? '▲ BUY' : '▼ SELL';
      showFb('✅  ' + dirLabel + ' — Price moved your way. Perfect read.', 'win');
    } else {
      showFb('✅  CORRECTLY SKIPPED — Patience rewarded.', 'win');
    }
  } else {
    mistakes++;
    document.getElementById('hMistakes').textContent = mistakes;
    if (type === 'skip-entry') {
      dot.classList.add('skip');
      dot.textContent = '?';
      showFb('⏸  MISSED ENTRY — Signal was real. You hesitated.', 'wait');
    } else {
      dot.classList.add('bad');
      dot.textContent = '✗';
      if (type === 'enter-trap') {
        showFb('❌  TRAPPED — Fakeout. Price reversed. That\'s a loss.', 'miss');
      } else if (type === 'wrong-direction') {
        var wrongDir = playerDir === 'buy' ? '▲ BUY' : '▼ SELL';
        showFb('↔  WRONG DIRECTION — ' + wrongDir + ' but price went the other way.', 'miss');
      } else {
        showFb('⏱  MISSED ENTRY — That was real. You hesitated too long.', 'miss');
      }
    }
  }

  setupIdx++;
  updateProg();

  setTimeout(function(){
    hideFb();
    nextSetup();
  }, 2000);
}

// ── PROGRESS / FEEDBACK / LAMP ────────────────────────────────────────────────
function updateProg() {
  var pct = (setupIdx / cfg.setups) * 100;
  document.getElementById('progFill').style.width = pct + '%';
  document.getElementById('progTxt').textContent  = setupIdx + ' / ' + cfg.setups;
}

function showFb(msg, cls) {
  var fb = document.getElementById('fbBox');
  fb.className = 'fb-box ' + cls;
  fb.textContent = msg;
}
function hideFb() {
  var fb = document.getElementById('fbBox');
  fb.className = 'fb-box';
  fb.textContent = '';
}
function setLamp(state) { document.getElementById('lamp').className = 'lamp ' + state; }
function setMsg(cls, txt) {
  var el = document.getElementById('mMsg');
  el.className = 'ms-msg ' + cls;
  el.textContent = txt;
}
function setBtns(on) {
  document.getElementById('btnBuy').disabled  = !on;
  document.getElementById('btnSell').disabled = !on;
  document.getElementById('btnSkip').disabled = !on;
}

// ── END GAME ──────────────────────────────────────────────────────────────────
function endGame() {
  clearInterval(timerInt);
  if (window._liveInt) { clearInterval(window._liveInt); window._liveInt = null; }
  liveChart.stop();
  var total = cfg.setups;
  var acc   = Math.round((correct / total) * 100);

  document.getElementById('rAcc').textContent     = acc + '%';
  document.getElementById('rCorrect').textContent  = correct;
  document.getElementById('rMistakes').textContent = mistakes;

  var grade, title, verdict, insight;
  if (acc >= 90) {
    grade = 'S'; title = 'IRON PATIENCE';
    verdict = 'Excellent. You wait for the setup instead of chasing the market.';
    insight = '<strong>Insight:</strong> At 90%+ accuracy you only entered when the setup was clear. That selectiveness is a habit worth keeping, though a short test cannot predict live results.';
  } else if (acc >= 75) {
    grade = 'A'; title = 'SHARP TRADER';
    verdict = 'Strong discipline with occasional lapses.';
    insight = '<strong>Insight:</strong> ' + mistakes + ' mistakes across ' + total + ' setups. Were you entering too early, or hesitating on clear setups? Fixing one of them is the quickest way to improve.';
  } else if (acc >= 60) {
    grade = 'B'; title = 'DEVELOPING EDGE';
    verdict = 'You have the instinct but need more filtering.';
    insight = '<strong>Insight:</strong> At this level choppy markets tend to cause the most damage. The traps that caught you are your blind spot.';
  } else if (acc >= 45) {
    grade = 'C'; title = 'OVERTRADING RISK';
    verdict = 'You are seeing setups that are not there. A classic overtrading pattern.';
    insight = '<strong>Insight:</strong> With ' + acc + '% accuracy in a controlled test, you were entering setups that were not there. Live trading adds spreads, slippage and emotion on top, so work on selectivity.';
  } else {
    grade = 'F'; title = 'CHASING THE MARKET';
    verdict = 'High impulsiveness. This pattern destroys accounts fast.';
    insight = '<strong>Insight:</strong> ' + mistakes + ' mistakes from ' + total + ' setups. In a live account this pattern would mean repeated stop-outs. Slow down and wait for the clear setup.';
  }

  var el = document.getElementById('rGrade');
  el.textContent = grade;
  el.className   = 'grade ' + grade;
  document.getElementById('rTitle').textContent   = title;
  document.getElementById('rVerdict').textContent = verdict;
  document.getElementById('rInsight').innerHTML   = '<p>' + insight + '</p>';

  var best = null; try { best = JSON.parse(localStorage.getItem('wbfx-pt-best') || 'null'); } catch (e) { best = null; }
  var plays = (best && best.plays || 0) + 1, isBest = !best || acc > best.acc, msg;
  msg = isBest ? (best ? 'New personal best: ' + acc + '% accuracy (previous ' + best.acc + '%).' : 'First run saved: ' + acc + '% accuracy. Beat it next time.') : 'Your best accuracy is ' + best.acc + '%. This run: ' + acc + '%.';
  try { localStorage.setItem('wbfx-pt-best', JSON.stringify({ acc: isBest ? acc : best.acc, plays: plays })); } catch (e) { /* storage unavailable */ }
  var bestEl = document.getElementById('rBest'); if (bestEl) bestEl.textContent = msg + ' Runs played here: ' + plays + '.';
  ptShare = 'I scored ' + acc + '% accuracy (grade ' + grade + ') on the Patience Test: ' + correct + ' correct, ' + mistakes + ' mistakes. Can you wait better?';

  show('sResult');
}
var ptShare = '';
function shareResult() { if (ptShare && window.sx) window.sx.share({ title: 'Patience Test | WorldBankFx', text: ptShare, url: location.origin + '/patience-test' }); }

function goWelcome() {
  clearInterval(timerInt);
  if (window._liveInt) { clearInterval(window._liveInt); window._liveInt = null; }
  liveChart.stop();
  setupIdx = 0; correct = 0; mistakes = 0;
  acted = false; signalShown = false; playerDir = null;
  document.getElementById('resolvingBadge').classList.remove('show');
  document.getElementById('hCorrect').textContent  = '0';
  document.getElementById('hMistakes').textContent = '0';
  document.getElementById('hSetup').textContent    = '1 / ' + cfg.setups;
  document.getElementById('hTimer').textContent    = cfg.time;
  document.getElementById('hTimerCell').className  = 'hud-cell';
  document.getElementById('progFill').style.width  = '0%';
  document.getElementById('progTxt').textContent   = '0 / ' + cfg.setups;
  document.getElementById('dotsRow').innerHTML     = '';
  hideFb();
  show('sWelcome');
}

// ── PayPal hosted button (open amount) ──
(function(){
  var HID='UBH5Q4VUHKNWN';
  function render(boxId,noteId,price){
    var note=document.getElementById(noteId); if(note) note.textContent='On the PayPal window, type exactly '+price+' as the amount, then send me your receipt on WhatsApp or by email to get your product.';
    var box=document.getElementById(boxId); if(!box) return false;
    if(!(window.paypal&&paypal.HostedButtons)) return false;
    box.innerHTML='';
    try{ paypal.HostedButtons({hostedButtonId:HID}).render('#'+boxId); return true; }catch(e){ return false; }
  }
  function withRetry(boxId,noteId,price){
    if(render(boxId,noteId,price)) return;
    var n=0, iv=setInterval(function(){ n++; if(render(boxId,noteId,price)||n>50) clearInterval(iv); },300);
  }
  var op=window.openPayment;
  if(typeof op==='function') window.openPayment=function(name,price){ op.apply(this,arguments); withRetry('paypalHostedPb','ppAmountNotePb',price); };
  var om=window.openModal;
  if(typeof om==='function') window.openModal=function(plan){ om.apply(this,arguments); withRetry('paypalHostedPlan','ppAmountNotePlan',document.getElementById('modalPriceDisplay').textContent); };
})();
