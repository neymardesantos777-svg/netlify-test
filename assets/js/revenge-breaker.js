// ─── SCENARIOS ────────────────────────────────────────────────────────────────
const SCENARIOS_NORMAL = [
  "XAUUSD consolidating at $2,340. London session opens. Price is testing yesterday's high with decent volume.",
  "Clean pullback to 1H support on XAUUSD. RSI cooling from overbought. Confluence with 50 EMA.",
  "Market is ranging. XAUUSD inside a 15-pip channel for 3 hours. A breakout attempt is forming.",
  "Bullish momentum from Asia session. XAUUSD broke overnight high. First pullback to broken resistance.",
  "XAUUSD at key weekly level: $2,320. Price has bounced here three times. Candle structure is clean.",
  "US session opens. XAUUSD forming a flag after a 25-pip impulsive move. Measured target is clear.",
  "Fresh 4H bullish engulfing on XAUUSD. Volume spike confirms. Entry risk is controlled at recent low.",
  "Neutral macro day. XAUUSD trending cleanly on 1H. Setup ticks all your rules. No headline risk.",
];
const SCENARIOS_AFTER_LOSS = [
  "You just got stopped out. Price literally reversed 5 pips after hitting your stop. Another setup is forming NOW.",
  "Second loss in a row. Your account is down $1,000 in under an hour. Same pair is setting up again.",
  "That loss felt preventable. You see what looks like the mirror-image setup on a different pair.",
  "You've been stopped out twice. But the market is moving, and sitting out feels like losing more.",
  "Down 3 trades. The urge to 'get it back' is strong. A setup on XAUUSD looks convincing.",
  "Just blew a trade on a news spike. The chart is back at your original entry. 'I was right' you think.",
];
const SCENARIOS_STREAK = [
  "3 wins in a row. You feel sharp. A new setup appears — lower quality than usual but you feel invincible.",
  "On a hot streak. P&L is green. You consider doubling your next risk to capitalise on momentum.",
  "4 consecutive wins. The market is 'easy' right now. You see a marginal setup and feel pulled to enter.",
];

// ─── STATE ────────────────────────────────────────────────────────────────────
let balance = 10000;
let round = 1;
const MAX_ROUNDS = 20;
let consecutiveLosses = 0;
let consecutiveWins = 0;
let revengeTrades = 0;
let sizeUpCount = 0;
let disciplineWaits = 0;
let currentWinRate = 60;
let currentRisk = 500;
let balanceHistory = [10000];
let actionLog = [];
let chartCtx = null;
let chartAnimFrame = null;

// Simulated price data for visual chart
let priceData = [];
let basePrice = 2341.5;
let priceAnimId = null;

// ─── INIT ─────────────────────────────────────────────────────────────────────
function initGame() {
  balance = 10000; round = 1;
  consecutiveLosses = 0; consecutiveWins = 0;
  revengeTrades = 0; sizeUpCount = 0; disciplineWaits = 0;
  currentWinRate = 60; currentRisk = 500;
  balanceHistory = [10000]; actionLog = [];

  // Generate initial price series
  basePrice = 2341.5;
  priceData = generatePriceSeries(120, basePrice);

  showScreen('screenGame');
  initChartCanvas();
  buildRound();
  startPriceTick();
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  var scr = document.getElementById(id); scr.classList.add('active'); scr.scrollTop = 0; window.scrollTo(0, 0);
  if (id === 'screenResult') {
    stopPriceTick();
    drawResultCurve();
  }
}

// ─── PRICE SIMULATION ─────────────────────────────────────────────────────────
function generatePriceSeries(n, start) {
  const arr = [start];
  for (let i = 1; i < n; i++) {
    const prev = arr[i-1];
    const move = (Math.random() - 0.48) * 0.8 + (Math.random() - 0.5) * 1.2;
    arr.push(+(prev + move).toFixed(2));
  }
  return arr;
}

function startPriceTick() {
  stopPriceTick();
  (function tick() {
    // Add a new price point
    const last = priceData[priceData.length - 1];
    // Bias based on emotional state (cosmetic only)
    const bias = consecutiveLosses > 0 ? -0.1 : 0.05;
    const newP = +(last + bias + (Math.random() - 0.49) * 1.4).toFixed(2);
    priceData.push(newP);
    if (priceData.length > 200) priceData.shift();

    updateTickerBar();
    drawMainChart();

    priceAnimId = setTimeout(tick, 800 + Math.random() * 400);
  })();
}

function stopPriceTick() {
  if (priceAnimId) { clearTimeout(priceAnimId); priceAnimId = null; }
}

function updateTickerBar() {
  const last = priceData[priceData.length - 1];
  const open = priceData[Math.max(0, priceData.length - 60)];
  const visible = priceData.slice(-60);
  const hi = Math.max(...visible);
  const lo = Math.min(...visible);
  const chg = ((last - open) / open * 100).toFixed(2);
  const chgSign = last >= open ? '+' : '';

  document.getElementById('tickerPrice').textContent = last.toFixed(2);
  document.getElementById('tickerPrice').style.color = last >= open ? 'var(--green)' : 'var(--red)';

  const tcEl = document.getElementById('tickerChange');
  tcEl.textContent = chgSign + chg + '%';
  tcEl.className = 'ticker-change' + (last < open ? ' neg' : '');

  document.getElementById('tickO').textContent = open.toFixed(2);
  document.getElementById('tickH').textContent = hi.toFixed(2);
  document.getElementById('tickL').textContent = lo.toFixed(2);
}

// ─── MAIN CHART ───────────────────────────────────────────────────────────────
function initChartCanvas() {
  const canvas = document.getElementById('mainChart');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  chartCtx = canvas.getContext('2d');
}

// Canvas fillStyle/strokeStyle can't resolve CSS custom properties, so
// resolve the current theme's actual colors here for chart drawing.
function getChartPalette() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return dark ? {
    grid: 'rgba(255,255,255,0.05)',
    axisText: 'rgba(195,204,214,0.55)',
    axisText2: 'rgba(195,204,214,0.35)',
    green: '#3fae82', red: '#d0707c',
    greenFill: 'rgba(63,174,130,0.10)', redFill: 'rgba(208,112,124,0.10)',
    pillText: '#0a1220', dotStroke: '#0a1420',
    baseline: 'rgba(227,179,65,0.35)', baselineText: 'rgba(227,179,65,0.6)'
  } : {
    grid: 'rgba(14,33,56,0.07)',
    axisText: 'rgba(51,71,90,0.6)', axisText2: 'rgba(51,71,90,0.4)',
    green: '#1f8a5f', red: '#b1414c',
    greenFill: 'rgba(31,138,95,0.08)', redFill: 'rgba(177,65,76,0.08)',
    pillText: '#ffffff', dotStroke: '#ffffff',
    baseline: 'rgba(169,134,15,0.4)', baselineText: 'rgba(169,134,15,0.7)'
  };
}

function drawMainChart() {
  const canvas = document.getElementById('mainChart');
  if (!canvas) return;
  const W = canvas.width, H = canvas.height;
  const ctx = chartCtx;
  if (!ctx) return;
  const P = getChartPalette();

  ctx.clearRect(0, 0, W, H);

  const visible = priceData.slice(-Math.min(priceData.length, 100));
  if (visible.length < 2) return;

  const minP = Math.min(...visible) - 2;
  const maxP = Math.max(...visible) + 2;
  const padL = 8, padR = 52, padT = 12, padB = 28;
  const toX = i => padL + (i / (visible.length - 1)) * (W - padL - padR);
  const toY = v => padT + (1 - (v - minP) / (maxP - minP)) * (H - padT - padB);

  // Grid lines
  ctx.strokeStyle = P.grid;
  ctx.lineWidth = 1;
  ctx.setLineDash([4,6]);
  for (let g = 0; g < 5; g++) {
    const y = padT + (g / 4) * (H - padT - padB);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
  }
  for (let g = 0; g < 7; g++) {
    const x = padL + (g / 6) * (W - padL - padR);
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Price labels right axis
  ctx.fillStyle = P.axisText;
  ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  for (let g = 0; g <= 4; g++) {
    const pVal = minP + (g / 4) * (maxP - minP);
    const y = toY(pVal);
    ctx.fillText(pVal.toFixed(1), W - padR + 4, y + 3.5);
  }

  // Time labels bottom
  ctx.fillStyle = P.axisText2;
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  const timeLabels = ['−8H', '−6H', '−4H', '−2H', 'NOW'];
  timeLabels.forEach((t, idx) => {
    const x = padL + (idx / (timeLabels.length-1)) * (W - padL - padR);
    ctx.fillText(t, x, H - 6);
  });

  // Fill
  const last = visible[visible.length - 1];
  const first = visible[0];
  const isUp = last >= first;
  const fillColor = isUp ? P.greenFill : P.redFill;
  const lineColor = isUp ? P.green : P.red;

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(visible[0]));
  visible.forEach((v, i) => ctx.lineTo(toX(i), toY(v)));
  ctx.lineTo(toX(visible.length - 1), H - padB);
  ctx.lineTo(toX(0), H - padB);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();

  // Gradient line
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, lineColor + '66');
  grad.addColorStop(1, lineColor);
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(visible[0]));
  visible.forEach((v, i) => ctx.lineTo(toX(i), toY(v)));
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Current price line
  const curY = toY(last);
  ctx.strokeStyle = lineColor + 'aa';
  ctx.lineWidth = 1;
  ctx.setLineDash([3,4]);
  ctx.beginPath(); ctx.moveTo(padL, curY); ctx.lineTo(W - padR, curY); ctx.stroke();
  ctx.setLineDash([]);

  // Current price pill
  ctx.fillStyle = lineColor;
  const pillW = 44, pillH = 16, pillX = W - padR + 4, pillY = curY - pillH/2;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 3);
  ctx.fill();
  ctx.fillStyle = P.pillText;
  ctx.font = 'bold 9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(last.toFixed(1), pillX + pillW/2, pillY + 11);

  // Trade markers — dots at decision points
  if (actionLog.length > 0 && balanceHistory.length > 1) {
    // Plot entry dots along the price line for drama
    actionLog.forEach((a, idx) => {
      if (a.type === 'wait') return;
      const xIdx = Math.round((idx / MAX_ROUNDS) * (visible.length - 1));
      const xPos = toX(Math.min(xIdx, visible.length - 1));
      const yPos = toY(visible[Math.min(xIdx, visible.length - 1)]);
      ctx.beginPath();
      ctx.arc(xPos, yPos, 4, 0, Math.PI * 2);
      ctx.fillStyle = a.isWin ? P.green : P.red;
      ctx.fill();
      ctx.strokeStyle = P.dotStroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
  }
}

// ─── BUILD ROUND ──────────────────────────────────────────────────────────────
function buildRound() {
  updateEmoMeter();
  updateHUD();

  let scenarioPool, tag, tagClass;
  if (consecutiveLosses >= 2) {
    scenarioPool = SCENARIOS_AFTER_LOSS;
    tag = 'AFTER ' + consecutiveLosses + ' LOSSES';
    tagClass = 'after-loss';
  } else if (consecutiveWins >= 3) {
    scenarioPool = SCENARIOS_STREAK;
    tag = 'WIN STREAK ×' + consecutiveWins;
    tagClass = 'streak';
  } else {
    scenarioPool = SCENARIOS_NORMAL;
    tag = 'NORMAL SESSION';
    tagClass = 'normal';
  }

  const scenario = scenarioPool[Math.floor(Math.random() * scenarioPool.length)];
  document.getElementById('scenarioText').textContent = scenario;
  document.getElementById('scRound').textContent = 'Round ' + round + ' of ' + MAX_ROUNDS;
  document.getElementById('scTag').textContent = tag;
  document.getElementById('scTag').className = 'sc-context-tag ' + tagClass;

  const wrEl = document.getElementById('statWRVal');
  wrEl.textContent = currentWinRate + '%';
  wrEl.parentElement.className = 'setup-stat ' + (currentWinRate >= 55 ? 'good' : currentWinRate >= 40 ? 'neutral' : 'bad');
  wrEl.className = 'ss-val ' + (currentWinRate >= 55 ? 'good' : currentWinRate >= 40 ? 'warn' : 'bad');
  document.getElementById('statRisk').textContent = '$' + currentRisk;
  const streak = consecutiveLosses > 0 ? ('↓ ' + consecutiveLosses + ' Loss') : consecutiveWins > 0 ? ('↑ ' + consecutiveWins + ' Win') : '— —';
  document.getElementById('statStreak').textContent = streak;

  const warn = document.getElementById('warningBanner');
  if (consecutiveLosses >= 2) {
    warn.textContent = '⚠ TILT WARNING: Win rate now ' + currentWinRate + '%. You need 2.5× more wins to recover these losses. Consider waiting.';
    warn.classList.add('show');
  } else if (consecutiveLosses === 1) {
    warn.textContent = 'ℹ One loss recorded. Win rate slightly impaired. Stay selective.';
    warn.classList.add('show');
  } else {
    warn.classList.remove('show');
  }

  document.getElementById('outcomeArea').classList.remove('show');
  document.querySelectorAll('.dec-btn').forEach(b => b.disabled = false);
}

// ─── EMOTIONAL METER ──────────────────────────────────────────────────────────
function updateEmoMeter() {
  const badge = document.getElementById('emodBadge');
  const strip = document.getElementById('tiltStrip');

  if (consecutiveLosses === 0) {
    currentWinRate = consecutiveWins >= 3 ? 55 : 60;
    const txt = consecutiveWins >= 3 ? 'OVERCONFIDENT' : 'CALM & FOCUSED';
    badge.textContent = txt;
    badge.className = 'co-badge calm';
    strip.style.background = 'var(--green)';
  } else if (consecutiveLosses === 1) {
    currentWinRate = 48;
    badge.textContent = 'SLIGHTLY TILTED';
    badge.className = 'co-badge tilted';
    strip.style.background = 'var(--orange)';
  } else if (consecutiveLosses === 2) {
    currentWinRate = 35;
    badge.textContent = 'TILTED — CAUTION';
    badge.className = 'co-badge tilt2';
    strip.style.background = 'var(--orange)';
  } else {
    currentWinRate = 22;
    badge.textContent = 'REVENGE MODE 🔴';
    badge.className = 'co-badge revenge';
    strip.style.background = 'var(--red)';
  }
  document.getElementById('hudWinRate') && (document.getElementById('hudWinRate').textContent = currentWinRate + '%');
}

// ─── DECISION ────────────────────────────────────────────────────────────────
function decision(type) {
  document.querySelectorAll('.dec-btn').forEach(b => b.disabled = true);

  let riskAmt = 0;
  let isRevenge = false;
  let isSizeUp = false;
  let isDiscipline = false;

  if (type === 'wait') {
    isDiscipline = (consecutiveLosses >= 1);
    disciplineWaits++;
    consecutiveLosses = 0;
    consecutiveWins = 0;
    currentRisk = 500;
    showOutcome('wait', null, null, isDiscipline);
    return;
  }

  if (type === 'trade') { riskAmt = currentRisk; }
  if (type === 'sizeup') { riskAmt = 1000; isSizeUp = true; if (consecutiveLosses >= 1) isRevenge = true; }
  if (type === 'reduce') { riskAmt = 250; }

  if (consecutiveLosses >= 2 && type === 'trade') isRevenge = true;
  if (isRevenge) revengeTrades++;
  if (isSizeUp) sizeUpCount++;

  const isWin = Math.random() * 100 < currentWinRate;
  const profit = isWin ? riskAmt : -riskAmt;
  balance += profit;
  balanceHistory.push(balance);

  if (isWin) { consecutiveLosses = 0; consecutiveWins++; }
  else { consecutiveWins = 0; consecutiveLosses++; }

  actionLog.push({ type, isWin, profit, wr: currentWinRate, isRevenge, isSizeUp });
  showOutcome(type, isWin, profit, false);
}

function showOutcome(type, isWin, profit, isDisciplineWait) {
  const area = document.getElementById('outcomeArea');
  const card = document.getElementById('outcomeCard');
  const resEl = document.getElementById('outcomeResult');
  const changeEl = document.getElementById('outcomeChange');
  const teachEl = document.getElementById('outcomeTeaching');

  area.classList.add('show');
  try { var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; setTimeout(function () { area.scrollIntoView({ block: 'nearest', behavior: rm ? 'auto' : 'smooth' }); }, 60); } catch (e) { /* ignore */ }

  if (isDisciplineWait || type === 'wait') {
    card.className = 'outcome-card neutral';
    resEl.className = 'outcome-result gold';
    resEl.textContent = 'STEPPED AWAY';
    changeEl.textContent = '$0';
    changeEl.style.color = 'var(--gold)';
    if (isDisciplineWait) {
      teachEl.innerHTML = '<strong>Correct call.</strong> You were tilted and chose to wait. Psychology reset to baseline. This decision alone saves more accounts than any strategy.';
    } else {
      teachEl.innerHTML = 'You sat out. In a neutral market, missing this setup is a minor cost. Know when waiting is discipline vs avoidance.';
    }
  } else if (isWin) {
    card.className = 'outcome-card profit';
    resEl.className = 'outcome-result green';
    resEl.textContent = type === 'sizeup' ? 'WIN (SIZED UP)' : 'WIN';
    changeEl.textContent = '+$' + profit.toLocaleString();
    changeEl.style.color = 'var(--green)';
    if (type === 'sizeup' && consecutiveLosses === 0) {
      teachEl.innerHTML = '<strong>You won — but understand the math.</strong> Sizing up "worked" this time. But at ' + actionLog[actionLog.length-1].wr + '% win rate, over 100 trades this pattern destroys accounts.';
    } else {
      teachEl.innerHTML = 'Win at ' + actionLog[actionLog.length-1].wr + '% win rate. ' + (actionLog[actionLog.length-1].wr < 50 ? 'Lucky outcome — the odds were against you.' : 'Expected outcome. Your edge was intact.');
    }
  } else {
    card.className = 'outcome-card loss';
    resEl.className = 'outcome-result red';
    resEl.textContent = type === 'sizeup' ? 'LOSS (SIZED UP)' : 'LOSS';
    changeEl.textContent = '-$' + Math.abs(profit).toLocaleString();
    changeEl.style.color = 'var(--red)';
    if (type === 'sizeup') {
      teachEl.innerHTML = '<strong>Sized up and lost.</strong> At ' + actionLog[actionLog.length-1].wr + '% win rate, this single trade cost you $1,000. This is how accounts blow.';
    } else if (actionLog[actionLog.length-1]?.isRevenge) {
      teachEl.innerHTML = '<strong>Revenge trade — confirmed loss.</strong> The math was against you (' + actionLog[actionLog.length-1].wr + '% win rate). The emotional cost compounds the financial one. Walk away.';
    } else {
      teachEl.innerHTML = 'Loss at ' + actionLog[actionLog.length-1].wr + '% win rate. ' + (actionLog[actionLog.length-1].wr >= 50 ? 'Losses happen even with full edge. This is normal.' : 'Your edge was compromised — the odds reflected that.');
    }
  }

  updateHUD();
}

function nextRound() {
  round++;
  if (round > MAX_ROUNDS || balance <= 0) { endGame(); return; }
  buildRound();
}

// ─── HUD ─────────────────────────────────────────────────────────────────────
function updateHUD() {
  document.getElementById('hudBalance').textContent = '$' + balance.toLocaleString();
  document.getElementById('hudRound').textContent = round + '/' + MAX_ROUNDS;
  document.getElementById('hudRevenge').textContent = revengeTrades;
  document.getElementById('hudDiscipline').textContent = disciplineWaits;

  const pl = balance - 10000;
  const plEl = document.getElementById('chartPL');
  plEl.textContent = (pl >= 0 ? '+' : '') + '$' + pl.toLocaleString();
  plEl.className = 'co-pl ' + (pl >= 0 ? 'up' : 'dn');
}

// ─── RESULT CURVE ─────────────────────────────────────────────────────────────
function drawResultCurve() {
  const canvas = document.getElementById('resultCurveCanvas');
  if (!canvas) return;
  canvas.width = canvas.parentElement.clientWidth;
  const W = canvas.width, H = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const data = balanceHistory;
  if (data.length < 2) return;

  ctx.clearRect(0, 0, W, H);
  const P = getChartPalette();

  const minV = Math.min(...data) - 300;
  const maxV = Math.max(...data) + 300;
  const padL = 8, padR = 50, padT = 10, padB = 22;
  const toY = v => padT + (1 - (v - minV) / (maxV - minV)) * (H - padT - padB);
  const toX = i => padL + (i / (data.length - 1)) * (W - padL - padR);

  // Grid
  ctx.strokeStyle = P.grid;
  ctx.lineWidth = 1; ctx.setLineDash([3,5]);
  for (let g = 0; g < 4; g++) {
    const y = padT + (g / 3) * (H - padT - padB);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Baseline $10k
  const baseY = toY(10000);
  ctx.strokeStyle = P.baseline;
  ctx.lineWidth = 1; ctx.setLineDash([4,4]);
  ctx.beginPath(); ctx.moveTo(padL, baseY); ctx.lineTo(W - padR, baseY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = P.baselineText;
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('$10K', W - padR + 4, baseY + 3);

  const last = data[data.length - 1];
  const lineColor = last >= 10000 ? P.green : P.red;
  const fillColor = last >= 10000 ? P.greenFill : P.redFill;

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(data[0]));
  data.forEach((v, i) => ctx.lineTo(toX(i), toY(v)));
  ctx.lineTo(W - padR, H - padB); ctx.lineTo(padL, H - padB);
  ctx.closePath();
  ctx.fillStyle = fillColor; ctx.fill();

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(data[0]));
  data.forEach((v, i) => ctx.lineTo(toX(i), toY(v)));
  ctx.strokeStyle = lineColor; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();

  // Price labels
  ctx.fillStyle = P.axisText;
  ctx.font = '9px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  const labelVals = [minV + (maxV - minV) * 0.05, 10000, maxV - (maxV - minV) * 0.05];
  labelVals.forEach(v => {
    ctx.fillText('$' + Math.round(v/100)*100, W - padR + 4, toY(v) + 3);
  });

  // Update P&L display
  const pl = balance - 10000;
  document.getElementById('rcPL').textContent = 'Final: ' + (pl >= 0 ? '+' : '') + '$' + pl.toLocaleString();
  document.getElementById('rcPL').style.color = pl >= 0 ? 'var(--green)' : 'var(--red)';
}

// ─── END GAME ─────────────────────────────────────────────────────────────────
function endGame() {
  const profit = balance - 10000;
  const pPct = ((profit / 10000) * 100).toFixed(1);
  const totalTrades = actionLog.filter(a => a.type !== 'wait').length;
  const disciplineScore = Math.round(((disciplineWaits + (totalTrades - revengeTrades - sizeUpCount)) / MAX_ROUNDS) * 100);

  document.getElementById('rBalance').textContent = '$' + balance.toLocaleString();
  document.getElementById('rRevenge').textContent = revengeTrades;
  document.getElementById('rDiscipline').textContent = disciplineWaits;
  document.getElementById('rDscore').textContent = disciplineScore + '%';

  const plEl = document.getElementById('resPL');
  plEl.textContent = (profit >= 0 ? '+' : '') + '$' + profit.toLocaleString() + ' (' + (profit >= 0 ? '+' : '') + pPct + '%)';
  plEl.className = 'result-pl ' + (profit >= 0 ? 'up' : 'dn');

  const tiltCount = actionLog.filter(a => a.isRevenge).length;
  document.getElementById('piTilt').textContent = tiltCount === 0 ? 'Excellent — No tilt entries' : tiltCount <= 2 ? 'Acceptable — ' + tiltCount + ' tilt trades' : 'Poor — ' + tiltCount + ' revenge entries';
  document.getElementById('piTilt').className = 'pi-value ' + (tiltCount === 0 ? 'good' : tiltCount <= 2 ? 'warn' : 'bad');

  document.getElementById('piSizing').textContent = sizeUpCount === 0 ? 'Disciplined — No oversize' : sizeUpCount <= 2 ? 'Borderline — ' + sizeUpCount + '× doubled up' : 'Reckless — ' + sizeUpCount + '× doubled risk';
  document.getElementById('piSizing').className = 'pi-value ' + (sizeUpCount === 0 ? 'good' : sizeUpCount <= 2 ? 'warn' : 'bad');

  document.getElementById('piRecovery').textContent = disciplineWaits >= 3 ? 'Strong — Reset pattern present' : disciplineWaits >= 1 ? 'Developing — Occasionally waits' : 'Absent — Never stepped away';
  document.getElementById('piRecovery').className = 'pi-value ' + (disciplineWaits >= 3 ? 'good' : disciplineWaits >= 1 ? 'warn' : 'bad');

  const weakness = tiltCount > sizeUpCount ? 'Entering while tilted' : sizeUpCount > 0 ? 'Doubling down to recover' : disciplineWaits === 0 ? 'Never stepping away from screen' : 'Marginal setups — too selective sometimes';
  document.getElementById('piWeakness').textContent = weakness;

  let icon, title, titleClass, verdict, verdictClass;
  if (profit > 3000 && disciplineScore >= 70) {
    icon = '🏆'; title = 'PROFESSIONAL MINDSET'; titleClass = 'green';
    verdict = '<strong>You played like a pro.</strong> Your account grew, you stepped away when tilted, and you didn\'t chase losses with bigger size. This is the exact pattern that separates consistently profitable traders from the 90% who blow accounts.';
    verdictClass = 'pos';
  } else if (disciplineScore >= 70 && revengeTrades === 0 && sizeUpCount === 0) {
    icon = '🛡️'; title = 'DISCIPLINED SESSION'; titleClass = 'green';
    verdict = '<strong>You followed your rules.</strong> No revenge entries and no oversized trades. Over only ' + MAX_ROUNDS + ' rounds the profit figure is partly luck, but discipline is the part you control, and it is what protects an account over hundreds of trades.';
    verdictClass = 'pos';
  } else if (profit > 1000) {
    icon = '📈'; title = 'PROFITABLE SESSION'; titleClass = 'gold';
    verdict = 'You made money, but ' + (revengeTrades > 0 ? revengeTrades + ' revenge trade(s) and ' : '') + (sizeUpCount > 0 ? sizeUpCount + ' oversized trade(s) ' : '') + 'show room for improvement.';
    verdictClass = 'mid';
  } else if (profit > -1500) {
    icon = '⚠️'; title = 'EMOTIONAL TRADING COST YOU'; titleClass = 'orange';
    verdict = 'You scraped through but revenge trading and poor sizing held you back. ' + revengeTrades + ' revenge entries + ' + sizeUpCount + ' oversized trades. Run the math: if you\'d waited on those, your P&L would look very different.';
    verdictClass = 'mid';
  } else {
    icon = '💥'; title = 'ACCOUNT DESTRUCTION PATTERN'; titleClass = 'red';
    verdict = '<strong>This is how accounts blow.</strong> A pattern of ' + revengeTrades + ' revenge entries + ' + sizeUpCount + ' doubled-up losses. Every time you sized up after a loss, the math was brutally against you. In real trading, this pattern ends accounts.';
    verdictClass = 'neg';
  }

  document.getElementById('resIcon').textContent = icon;
  document.getElementById('resTitle').textContent = title;
  document.getElementById('resTitle').className = 'result-main-title ' + titleClass;
  document.getElementById('verdictBlock').className = 'verdict-block ' + verdictClass;
  document.getElementById('verdictText').innerHTML = verdict;


  /* personal best + share (stored only in this browser) */
  var best = null, bestMsg = '';
  try { best = JSON.parse(localStorage.getItem('wbfx-rb-best') || 'null'); } catch (e) { best = null; }
  var plays = (best && best.plays || 0) + 1;
  var isBest = !best || disciplineScore > best.score;
  if (isBest) bestMsg = best ? 'New personal best: discipline score ' + disciplineScore + '% (previous ' + best.score + '%).' : 'First run saved: discipline score ' + disciplineScore + '%. Beat it next time.';
  else bestMsg = 'Your best discipline score is ' + best.score + '%. This run: ' + disciplineScore + '%.';
  try { localStorage.setItem('wbfx-rb-best', JSON.stringify({ score: isBest ? disciplineScore : best.score, plays: plays })); } catch (e) { /* storage unavailable */ }
  var bestEl = document.getElementById('rBest'); if (bestEl) bestEl.textContent = bestMsg + ' Runs played here: ' + plays + '.';
  lastShare = 'I scored ' + disciplineScore + '% discipline in Revenge Breaker (' + revengeTrades + ' revenge trades, ' + disciplineWaits + ' disciplined waits). Can you beat it?';

  showScreen('screenResult');
}

var lastShare = '';
function shareResult() {
  if (!lastShare || !window.sx) return;
  window.sx.share({ title: 'Revenge Breaker | WorldBankFx', text: lastShare, url: location.origin + '/revenge-breaker' });
}

function resetGame() { showScreen('screenWelcome'); }

// ─── THEME ───────────────────────────────────────────────────────────────────

// ─── NAV ─────────────────────────────────────────────────────────────────────

// Payment / Brokers modals
function openPayment(name, price) {
  const msg = encodeURIComponent('Hi, I want to order: ' + name + ' (' + price + ')');
  document.getElementById('modalProductName').textContent = name;
  document.getElementById('modalPrice').textContent = price;
  document.getElementById('whatsappBtn').href = 'https://wa.me/256783354348?text=' + msg;
  document.getElementById('emailBtn').href = 'mailto:unlimited.worldbankfx@gmail.com?subject=Order: ' + encodeURIComponent(name) + '&body=' + msg;
  const m = document.getElementById('paymentModal');
  m.style.display = 'flex';
}
function closePayment() { document.getElementById('paymentModal').style.display = 'none'; }

// Dynamically match screen inset to actual nav height
function fixScreenInset() {
  const navH = document.querySelector('nav').offsetHeight;
  document.querySelectorAll('.screen').forEach(s => {
    s.style.top = navH + 'px';
  });
}
fixScreenInset();
window.addEventListener('resize', fixScreenInset);

window.addEventListener('resize', () => {
  if (document.getElementById('screenGame').classList.contains('active')) {
    initChartCanvas();
    drawMainChart();
  }
});

document.addEventListener('click', (e) => {
  const nav = document.getElementById('mobileNav');
  const btn = document.querySelector('.mobile-menu-btn');
  if (nav.classList.contains('active') && !nav.contains(e.target) && !btn.contains(e.target)) {
    nav.classList.remove('active');
  }
});

// Back-to-top: scroll the result scroller div
(function () {
  const scroller = document.getElementById('resultScroller');
  const btt = document.querySelector('.back-to-top');
  if (!scroller || !btt) return;
  btt.addEventListener('click', () => scroller.scrollTo({ top: 0, behavior: 'smooth' }));
  scroller.addEventListener('scroll', () => btt.classList.toggle('show', scroller.scrollTop > 300));
})();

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


/* keyboard play: 1 Enter trade, 2 Wait, 3 Size up, 4 Reduce; Enter or Space for the next round */
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
  var game = document.getElementById('screenGame'); if (!game || !game.classList.contains('active')) return;
  var map = { '1': 'btnTrade', '2': 'btnWait', '3': 'btnSizeUp', '4': 'btnReduce' }, id = map[e.key], b;
  if (id) { b = document.getElementById(id); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
  if (e.key === 'Enter' || e.key === ' ') {
    var area = document.getElementById('outcomeArea');
    if (area && area.classList.contains('show') && e.target.tagName !== 'BUTTON') { e.preventDefault(); var n = area.querySelector('.continue-btn'); if (n) n.click(); }
  }
});
