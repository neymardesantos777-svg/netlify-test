(function() {
      var saved = null;
      try { saved = localStorage.getItem('cc-theme'); } catch (e) {}
      var theme = saved || ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', theme);
    })();
  

// ============================================================
// SUPABASE CONFIG — replace with your actual keys
// ============================================================
// HTML-escape any value that comes from the user or the database before it is placed into innerHTML.
function esc(v) {
  return String(v ?? '').replace(/[&<>"'`]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[ch]));
}

const SUPABASE_URL = 'https://ssemqcoabqinyherbhbx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzZW1xY29hYnFpbnloZXJiaGJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY3Mzk0NjAsImV4cCI6MjA4MjMxNTQ2MH0.kcXi4tMKwv2sXENKJETWNbzPKjkKjgMmcXtIqkg65lI';

async function sbFetch(endpoint, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${currentToken || SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...(options.headers || {})
    }
  });
  return res.json();
}
async function sbAuth(action, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${action}`, {
    method: 'POST',
    headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res.json();
}
function isDemo() {
  return !SUPABASE_URL || SUPABASE_URL.includes('your-project');
}

// ============================================================
// STATE
// ============================================================
let currentTrack = 'beginner';
let currentLessonIndex = 0;
let currentUser = null;
let currentToken = null;
let quizAnswers = {};
let currentQuizIndex = 0;
let afterAuthAction = null;

// Load user from localStorage
const savedUser = localStorage.getItem('wbfx_user');
if (savedUser) {
  try {
    const u = JSON.parse(savedUser);
    currentUser = u.user;
    currentToken = u.token;
    updateUserBtn();
  } catch(e) {}
}

function getProgress() {
  try { return JSON.parse(localStorage.getItem('wbfx_progress') || '{}'); } catch(e) { return {}; }
}
function saveProgress(data) {
  localStorage.setItem('wbfx_progress', JSON.stringify(data));
}
function markLessonComplete(trackId, lessonId) {
  const p = getProgress();
  if (!p[trackId]) p[trackId] = [];
  if (!p[trackId].includes(lessonId)) p[trackId].push(lessonId);
  saveProgress(p);
  updateProgressUI(trackId);
}

// ============================================================
// CURRICULUM DATA
// ============================================================
const CURRICULUM = {
  beginner: {
    name: 'Beginner Track',
    color: 'var(--positive)',
    badge: '🌱 Beginner',
    badgeColor: 'var(--green)',
    modules: [
      {
        title: 'Module 1: What is Forex?',
        lessons: [
          {
            id: 'b1-1',
            title: 'Introduction to the Forex Market',
            duration: '8 min',
            content: `
<div class="quick-take">
  <div class="quick-take-label"><i class="fas fa-bolt"></i> Quick Take</div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Forex is the biggest market on Earth: about <strong>$9.6 trillion</strong> changes hands every day.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Every trade is a <strong>swap</strong>: one currency for another. Never just one alone.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>No central building. It runs through banks, brokers and screens, <strong>24 hours, 5 days a week</strong>.</span></div>
</div>
<div class="prof-says"><span class="pf-face">🎓</span><p>Ever swapped dollars for shillings at an airport kiosk? Congratulations, you have already done a forex trade. We are just going to do it on purpose, and with a plan.</p></div>
<h3>So what is forex, really?</h3>
<p><strong>Forex</strong> (FX, or foreign exchange) is the market where currencies are swapped for each other. A company in Uganda buys machines from Japan. Japan wants Yen, not Shillings. So someone swaps Shillings for Yen. That swap is forex.</p>
<div class="diagram-box">
<svg viewBox="0 0 700 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bar chart comparing daily Forex turnover to other major markets">
<text x="350" y="22" text-anchor="middle" class="title">Average Daily Trading Volume (USD)</text>
<line x1="170" y1="40" x2="170" y2="185" class="axisline"/>
<line x1="170" y1="185" x2="660" y2="185" class="axisline"/>
<rect x="175" y="55" width="470" height="26" fill="var(--gold)" rx="3"/>
<text x="165" y="73" text-anchor="end" class="barlabel">Forex (FX)</text>
<text x="655" y="73" text-anchor="end" class="vallabel" fill="var(--on-accent)">$9.6 trillion</text>
<rect x="175" y="95" width="55" height="26" fill="var(--positive)" rx="3"/>
<text x="165" y="113" text-anchor="end" class="barlabel">Global equities*</text>
<text x="238" y="113" class="vallabel">≈ $1 trillion</text>
<rect x="175" y="135" width="33" height="26" fill="var(--accent-light)" rx="3"/>
<text x="165" y="153" text-anchor="end" class="barlabel">US Treasuries*</text>
<text x="216" y="153" class="vallabel">≈ $0.6 trillion</text>
<rect x="175" y="163" width="10" height="14" fill="var(--negative)" rx="2"/>
<text x="165" y="174" text-anchor="end" class="barlabel" font-size="10">NYSE cash volume*</text>
</svg>
<div class="diagram-caption">Forex dwarfs every other financial market in daily turnover. *Equities/Treasuries figures are rough public estimates shown for scale, not precise BIS data.</div>
</div>
<h3>Who is playing?</h3>
<p>Picture a pyramid, upside down. The few giants at the top move the most money. You are at the bottom, and there are lots of us.</p>
<div class="diagram-box">
<svg viewBox="0 0 700 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Four layers of the forex market from central banks to retail traders">
<rect x="230" y="15" width="240" height="46" rx="8" fill="var(--bg-inset)" stroke="var(--border)"/><text x="350" y="43" text-anchor="middle" font-size="14" font-weight="700">Central banks and big banks</text>
<rect x="170" y="69" width="360" height="46" rx="8" fill="var(--bg-inset)" stroke="var(--border)"/><text x="350" y="97" text-anchor="middle" font-size="14" font-weight="700">Hedge funds and companies</text>
<rect x="110" y="123" width="480" height="46" rx="8" fill="var(--bg-inset)" stroke="var(--border)"/><text x="350" y="151" text-anchor="middle" font-size="14" font-weight="700">Brokers (the doorway for us)</text>
<rect x="50" y="177" width="600" height="46" rx="8" fill="var(--gold)"/><text x="350" y="205" text-anchor="middle" font-size="15" font-weight="800" style="fill:var(--on-accent)">You: retail traders</text>
</svg>
<div class="diagram-caption">The top layer is called the interbank market. We reach it through a broker.</div>
</div>
<div class="callout cyan"><div class="callout-title">💡 Why prices differ a little</div>There is no single exchange, so two brokers can show slightly different prices. Same ocean, different beaches.</div>
<h3>Why people like it</h3>
<ul>
<li><strong>Always busy:</strong> you can enter and exit quickly.</li>
<li><strong>Small start:</strong> you do not need a fortune.</li>
<li><strong>Two directions:</strong> you can profit when a price rises or falls.</li>
</ul>
<div class="callout red"><div class="callout-title">⚠️ Honest warning</div>Leverage multiplies wins and losses. Most beginners lose money. This course exists to put you in the minority that does not.</div>`
          },
          {
            id: 'b1-2',
            title: 'Currency Pairs Explained',
            duration: '10 min',
            content: `
<div class="quick-take">
  <div class="quick-take-label"><i class="fas fa-bolt"></i> Quick Take</div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>A pair is a <strong>price tag</strong>: how much of one currency buys one unit of another.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>First currency = <strong>base</strong> (the thing). Second = <strong>quote</strong> (the money you pay).</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span><strong>Buy</strong> the pair = bet the base gets stronger. <strong>Sell</strong> = bet it gets weaker.</span></div>
</div>
<div class="prof-says"><span class="pf-face">🥭</span><p>Think of a market stall: 1 mango costs 2,000 shillings. Mango is the base, shillings are the quote. EUR/USD works the same way, with fancier mangoes.</p></div>
<h3>Reading a pair in 5 seconds</h3>
<div class="diagram-box">
<svg viewBox="0 0 700 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="EUR/USD 1.0850 means one euro costs 1.0850 dollars">
<rect x="60" y="30" width="230" height="90" rx="12" fill="var(--gold)"/><text x="175" y="72" text-anchor="middle" font-size="30" font-weight="800" style="fill:var(--on-accent)">EUR</text><text x="175" y="100" text-anchor="middle" font-size="13" style="fill:var(--on-accent)">base: the "mango"</text>
<text x="350" y="86" text-anchor="middle" font-size="34" font-weight="700">/</text>
<rect x="410" y="30" width="230" height="90" rx="12" fill="var(--bg-inset)" stroke="var(--border)"/><text x="525" y="72" text-anchor="middle" font-size="30" font-weight="800">USD</text><text x="525" y="100" text-anchor="middle" font-size="13" style="fill:var(--muted)">quote: the price in dollars</text>
<text x="350" y="165" text-anchor="middle" font-size="22" font-weight="700">EUR/USD = 1.0850</text>
<text x="350" y="195" text-anchor="middle" font-size="14" style="fill:var(--muted)">1 euro costs 1.0850 dollars</text>
</svg>
<div class="diagram-caption">Base first, quote second. Always.</div>
</div>
<p><strong>Buy EUR/USD</strong> means you buy euros and pay with dollars. <strong>Sell EUR/USD</strong> means the reverse.</p>
<h3>The three families</h3>
<table class="data-table">
  <tr><th>Category</th><th>Description</th><th>Examples</th></tr>
  <tr><td><strong>Majors</strong></td><td>Pairs that include USD. Most traded, most liquid.</td><td>EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD, NZD/USD</td></tr>
  <tr><td><strong>Minors (Crosses)</strong></td><td>Pairs without USD. Still liquid.</td><td>EUR/GBP, EUR/JPY, GBP/JPY, AUD/JPY</td></tr>
  <tr><td><strong>Exotics</strong></td><td>One major + one emerging market currency. Wider spreads.</td><td>USD/ZAR, USD/TRY, EUR/SEK, USD/UGX</td></tr>
</table>
<h3>The famous five</h3>
<ul>
<li><strong>EUR/USD:</strong> the most traded pair on the planet.</li>
<li><strong>USD/JPY:</strong> quick and lively.</li>
<li><strong>GBP/USD:</strong> nicknamed "Cable", known for big swings.</li>
<li><strong>AUD/USD:</strong> the "Aussie", moves with commodities.</li>
<li><strong>XAU/USD:</strong> gold priced in dollars.</li>
</ul>
<div class="callout green"><div class="callout-title">✅ Beginner tip</div>Pick one major pair, ideally <strong>EUR/USD</strong>, and get to know its mood before you meet any others.</div>`
          },
          {
            id: 'b1-3',
            title: 'Pips, Lots & Position Sizing',
            duration: '12 min',
            content: `
<div class="quick-take">
  <div class="quick-take-label"><i class="fas fa-bolt"></i> Quick Take</div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>A <strong>pip</strong> is the smallest standard price step — the 4th decimal on most pairs, the 2nd on JPY pairs.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span><strong>Lot size</strong> decides how much money each pip is worth — bigger lot, bigger swing per pip.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>The <strong>spread</strong> is the broker's built-in fee — you start every trade slightly behind.</span></div>
</div>
<h3>What is a Pip?</h3>
<p>A <strong>pip</strong> (percentage in point) is the smallest standard price move in forex. For most pairs, it's the 4th decimal place.</p>
<div class="definition-box">
  <div class="def-term">Pip</div>
  <div class="def-text">The smallest standard increment of price change. For EUR/USD moving from 1.0850 to 1.0851 = <strong>1 pip move</strong>.</div>
</div>
<div class="formula-box">EUR/USD: 1.08<strong>50</strong> → 1.08<strong>51</strong> = 1 pip<br>USD/JPY: 149.<strong>50</strong> → 149.<strong>51</strong> = 1 pip (2nd decimal for JPY)</div>
<h3>What is a Pipette?</h3>
<p>Most brokers now quote prices to 5 decimal places (4 for JPY pairs). That 5th digit is a <strong>pipette</strong> or <em>fractional pip</em> — 1/10th of a pip.</p>
<h3>Lot Sizes — How Much Are You Trading?</h3>
<table class="data-table">
  <tr><th>Lot Type</th><th>Units</th><th>Pip Value (EUR/USD)</th></tr>
  <tr><td>Standard Lot</td><td>100,000</td><td>~$10 per pip</td></tr>
  <tr><td>Mini Lot</td><td>10,000</td><td>~$1 per pip</td></tr>
  <tr><td>Micro Lot</td><td>1,000</td><td>~$0.10 per pip</td></tr>
  <tr><td>Nano Lot</td><td>100</td><td>~$0.01 per pip</td></tr>
</table>
<h3>Calculating Pip Value</h3>
<div class="formula-box">Pip Value = (Pip / Exchange Rate) × Lot Size<br><br>Example (EUR/USD at 1.0850, 1 standard lot):<br>= (0.0001 / 1.0850) × 100,000 = $9.22 per pip</div>
<h3>Why Lot Size Matters</h3>
<p>If you trade 1 standard lot and the market moves 50 pips against you, you lose approximately $500. If you're on a micro lot, that same move costs you only $5. <strong>Position sizing is risk management</strong>.</p>
<div class="stat-strip">
  <div class="stat-cell"><div class="stat-num">$500</div><div class="stat-lbl">Lost on 1 standard lot, 50-pip move</div></div>
  <div class="stat-cell"><div class="stat-num">$50</div><div class="stat-lbl">Lost on 1 mini lot, same move</div></div>
  <div class="stat-cell"><div class="stat-num">$5</div><div class="stat-lbl">Lost on 1 micro lot, same move</div></div>
</div>
<div class="callout">
  <div class="callout-title">📌 Rule of Thumb</div>
  Never risk more than 1–2% of your account on a single trade. With a $1,000 account, your max risk per trade should be <strong>$10–$20</strong>.
</div>
<h3>The Spread</h3>
<p>Every currency pair has two prices: the <strong>Bid</strong> (sell price) and the <strong>Ask</strong> (buy price). The difference between them is the <strong>spread</strong> — this is the broker's fee.</p>
<div class="formula-box">Spread = Ask − Bid<br>EUR/USD: Ask 1.08512 − Bid 1.08500 = 1.2 pip spread</div>
<div class="callout red">
  <div class="callout-title">⚠️ Cost to Trade</div>
  You start every trade already slightly in the red by the spread. This is why frequent small trades are harder to profit from — the spread eats into each one.
</div>`
          },
          {
            id: 'b1-4',
            title: 'Leverage & Margin',
            duration: '10 min',
            content: `
<div class="quick-take">
  <div class="quick-take-label"><i class="fas fa-bolt"></i> Quick Take</div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span><strong>Leverage</strong> lets small capital control a big position — it amplifies gains <em>and</em> losses equally.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span><strong>Margin</strong> is the slice of your balance your broker locks up as collateral while the trade is open.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Pros rarely use more than <strong>1:10</strong> effective leverage, even when brokers offer 1:500.</span></div>
</div>
<h3>What is Leverage?</h3>
<p><strong>Leverage</strong> allows you to control a large position with a small amount of capital. It's expressed as a ratio.</p>
<div class="definition-box">
  <div class="def-term">Leverage</div>
  <div class="def-text">A multiplier that allows you to control a position size larger than your actual deposit. 1:100 leverage means $100 controls $10,000 worth of currency.</div>
</div>
<table class="data-table">
  <tr><th>Leverage</th><th>$1,000 Controls</th><th>1 pip on EUR/USD</th></tr>
  <tr><td>1:10</td><td>$10,000</td><td>~$1</td></tr>
  <tr><td>1:50</td><td>$50,000</td><td>~$5</td></tr>
  <tr><td>1:100</td><td>$100,000</td><td>~$10</td></tr>
  <tr><td>1:500</td><td>$500,000</td><td>~$50</td></tr>
</table>
<h3>What is Margin?</h3>
<p><strong>Margin</strong> is the deposit your broker holds as collateral while your trade is open. It's not a fee — it's money from your account that gets "reserved."</p>
<div class="formula-box">Required Margin = Trade Size / Leverage<br><br>$100,000 position at 1:100 leverage = $1,000 required margin</div>
<h3>Margin Call & Stop Out</h3>
<div class="callout red">
  <div class="callout-title">🚨 Critical Concept</div>
  If your losses reduce your free margin to a certain percentage (e.g. 100%), your broker issues a <strong>Margin Call</strong> — a warning to add funds or close trades. At <strong>Stop Out level</strong> (e.g. 50%), the broker automatically closes your trades to prevent further loss.
</div>
<h3>The Double-Edged Sword</h3>
<div class="diagram-box">
<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram comparing a 1% favourable price move to a 1% adverse price move under 1:100 leverage, both producing a 100% change in margin">
<line x1="60" y1="120" x2="600" y2="120" class="lv-axis"/>
<text x="60" y="30" class="lv-lbl-b" fill="var(--positive)">Price moves +1% in your favour</text>
<rect x="150" y="45" width="46" height="70" rx="4" fill="var(--positive)" opacity="0.85"/>
<text x="173" y="40" text-anchor="middle" class="lv-num" fill="var(--positive)">+100%</text>
<text x="173" y="130" text-anchor="middle" class="lv-lbl">margin gained</text>
<text x="60" y="165" class="lv-lbl-b" fill="var(--negative)">Price moves −1% against you</text>
<rect x="150" y="150" width="46" height="70" rx="4" fill="var(--negative)" opacity="0.85"/>
<text x="173" y="235" text-anchor="middle" class="lv-num" fill="var(--negative)">−100%</text>
<text x="173" y="145" text-anchor="middle" class="lv-lbl">margin lost</text>
<line x1="330" y1="20" x2="330" y2="235" stroke="var(--border)" stroke-dasharray="4,4"/>
<text x="470" y="70" text-anchor="middle" class="lv-lbl-b" fill="var(--heading)">Same 1% price move.</text>
<text x="470" y="92" text-anchor="middle" class="lv-lbl">At 1:100 leverage, the effect</text>
<text x="470" y="110" text-anchor="middle" class="lv-lbl">on your margin is 100× bigger</text>
<text x="470" y="128" text-anchor="middle" class="lv-lbl">than the raw price move.</text>
<text x="470" y="155" text-anchor="middle" class="lv-lbl">That's the leverage multiplier —</text>
<text x="470" y="173" text-anchor="middle" class="lv-lbl">it does not care which direction</text>
<text x="470" y="191" text-anchor="middle" class="lv-lbl">you're wrong in.</text>
</svg>
<div class="diagram-caption">Leverage is symmetric: it magnifies profit and loss by the exact same factor. A 1% price swing becomes a 100% swing in your margin at 1:100 leverage — in either direction.</div>
</div>
<div class="key-point"><i class="fas fa-arrow-up key-point-icon"></i><span>With 1:100 leverage, a 1% move in your favour = 100% gain on margin</span></div>
<div class="key-point"><i class="fas fa-arrow-down key-point-icon" style="color:var(--red)"></i><span>A 1% move against you = 100% loss of your margin (account blown)</span></div>
<div class="callout green">
  <div class="callout-title">✅ Smart Rule</div>
  Professional traders rarely use more than 1:10 effective leverage, regardless of what their broker offers. The availability of high leverage doesn't mean you should use it.
</div>`
          },
          {
            id: 'b1-5',
            title: 'Market Sessions & Trading Hours',
            duration: '9 min',
            content: `
<h3>The 24-Hour Forex Market</h3>
<p>Forex trades around the clock from Monday morning in Sydney to Friday evening in New York. The market is divided into four major <strong>trading sessions</strong>, each with different characteristics.</p>
<table class="data-table">
  <tr><th>Session</th><th>Open (UTC)</th><th>Close (UTC)</th><th>Pairs Most Active</th></tr>
  <tr><td>🇦🇺 Sydney</td><td>22:00</td><td>07:00</td><td>AUD/USD, NZD/USD</td></tr>
  <tr><td>🇯🇵 Tokyo (Asia)</td><td>00:00</td><td>09:00</td><td>USD/JPY, AUD/JPY, crosses</td></tr>
  <tr><td>🇬🇧 London</td><td>08:00</td><td>17:00</td><td>EUR/USD, GBP/USD, EUR/GBP</td></tr>
  <tr><td>🇺🇸 New York</td><td>13:00</td><td>22:00</td><td>EUR/USD, USD/CAD, USD/JPY</td></tr>
</table>
<h3>Session Overlaps — The Power Hours</h3>
<div class="diagram-box">
<svg viewBox="0 0 720 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Timeline showing Sydney, Tokyo, London and New York forex session hours in UTC and their overlaps">
<text x="40" y="18" font-size="11" font-weight="700" fill="var(--muted)">UTC hour</text>
<g font-size="10" class="axl">
<text x="40" y="215">0</text><text x="121" y="215">3</text><text x="202" y="215">6</text><text x="283" y="215">9</text><text x="364" y="215">12</text><text x="445" y="215">15</text><text x="526" y="215">18</text><text x="607" y="215">21</text><text x="688" y="215">24</text>
</g>
<line x1="40" y1="205" x2="688" y2="205" stroke="var(--border-strong)" stroke-width="1"/>
<rect x="40" y="30" width="189" height="18" fill="var(--accent-light)" rx="3"/>
<rect x="608" y="30" width="80" height="18" fill="var(--accent-light)" rx="3"/>
<text x="10" y="43" text-anchor="start" class="lbl">🇦🇺 Sydney</text>
<rect x="40" y="58" width="243" height="18" fill="var(--negative)" rx="3"/>
<text x="10" y="71" text-anchor="start" class="lbl">🇯🇵 Tokyo</text>
<rect x="256" y="86" width="243" height="18" fill="var(--positive)" rx="3"/>
<text x="10" y="99" text-anchor="start" class="lbl">🇬🇧 London</text>
<rect x="391" y="114" width="243" height="18" fill="var(--gold)" rx="3"/>
<text x="10" y="127" text-anchor="start" class="lbl">🇺🇸 New York</text>
<rect x="391" y="142" width="108" height="26" fill="var(--gold)" opacity="0.35" rx="3" stroke="var(--gold)" stroke-width="1.5"/>
<text x="445" y="184" text-anchor="middle" class="lbl" font-weight="700" fill="var(--gold)">London–NY overlap</text>
<text x="445" y="197" text-anchor="middle" class="axl">(13:00–17:00 UTC — highest volume)</text>
</svg>
<div class="diagram-caption">Each bar shows when a session is open in UTC. The shaded gold band is the London–New York overlap — the busiest, most liquid window of the trading day.</div>
</div>
<div class="callout">
  <div class="callout-title">⚡ High Volume Zones</div>
  <strong>London–New York Overlap (13:00–17:00 UTC)</strong> is the most volatile and liquid period. Most big institutional moves happen here. This is where many traders focus their activity.
</div>
<div class="callout">
  <div class="callout-title">🕒 Don't Forget Daylight Saving Time</div>
  The times above are given in <strong>UTC</strong>, which doesn't change — but London and New York <em>do</em> shift their clocks, so the sessions move relative to UTC for most of the year:
  <ul style="margin-top:8px;">
    <li><strong>Nov–Mar</strong> (UK on GMT, US on EST): sessions run as shown above — overlap is <strong>13:00–17:00 UTC</strong>.</li>
    <li><strong>Mid-Mar–Oct</strong> (UK on BST, US on EDT — roughly 7 months of the year): both sessions shift <strong>1 hour earlier</strong> in UTC — overlap moves to <strong>12:00–16:00 UTC</strong>.</li>
  </ul>
  There's also a brief 1–2 week window each spring and autumn where the UK and US switch clocks on different dates, temporarily changing the gap between them. Always double-check the current session time on your broker's platform or a live session-clock tool rather than relying on a fixed UTC number year-round.
</div>
<h3>For East African Traders (EAT = UTC+3)</h3>
<p>Uganda and the rest of East Africa <strong>do not observe daylight saving</strong> — EAT is UTC+3 all year. But because London and New York do observe it, your local overlap window still shifts across the year:</p>
<table class="data-table">
  <tr><th>Session</th><th>EAT Open</th><th>EAT Close</th></tr>
  <tr><td>Tokyo</td><td>03:00</td><td>12:00</td></tr>
  <tr><td>London (Nov–Mar / Mar–Oct)</td><td>11:00 / 10:00</td><td>20:00 / 19:00</td></tr>
  <tr><td>New York (Nov–Mar / Mar–Oct)</td><td>16:00 / 15:00</td><td>01:00 / 00:00</td></tr>
  <tr><td><strong>Best overlap (Nov–Mar)</strong></td><td><strong>16:00</strong></td><td><strong>20:00</strong></td></tr>
  <tr><td><strong>Best overlap (Mar–Oct)</strong></td><td><strong>15:00</strong></td><td><strong>19:00</strong></td></tr>
</table>
<div class="callout green">
  <div class="callout-title">🌍 Uganda Traders</div>
  For most of the year (mid-March to late October, while the UK and US are both on daylight saving time), the London–New York overlap runs <strong>3:00 PM to 7:00 PM EAT</strong>. From roughly November to March, it runs <strong>4:00 PM to 8:00 PM EAT</strong> as shown above. Either way, this 4-hour window is your prime trading window. The Asian session (3 AM–12 PM EAT, unaffected by DST) is good for JPY pairs.
</div>
<h3>Low Activity Periods to Avoid</h3>
<ul>
  <li><strong>Friday 20:00+ UTC</strong> — Market winds down. Spreads widen.</li>
  <li><strong>Sunday open</strong> — Gaps can occur from weekend news.</li>
  <li><strong>Public holidays</strong> — Reduced liquidity, erratic moves.</li>
</ul>`
          }
        ]
      },
      {
        title: 'Module 2: Trading Psychology',
        lessons: [
          {
            id: 'b2-1',
            title: 'The Psychology of Trading',
            duration: '11 min',
            content: `
<h3>Why Psychology is Your #1 Edge</h3>
<p>Most trading courses focus on strategy. But here's the truth: <strong>you can give two traders the exact same strategy and get completely different results</strong>. The difference is psychology. You'll often hear that trading psychology accounts for "80% of success" — that exact number isn't a scientific finding, it's a popular rule of thumb, but the underlying point is well supported: two traders with an identical, statistically-proven strategy can produce very different results purely because of how consistently they execute it.</p>
<div class="callout">
  <div class="callout-title">💭 Uncomfortable Truth</div>
  The forex market does not care about your mortgage, your bills, or how long you've been trading. It is a neutral arena where your emotions will be weaponised against you — unless you understand them.
</div>
<h3>The Emotional Cycle of a New Trader</h3>
<p>Most new traders go through this predictable emotional rollercoaster:</p>
<div class="diagram-box">
<svg viewBox="0 0 700 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Line diagram of a new trader's confidence rising through optimism, excitement and euphoria, then collapsing through anxiety, denial, fear, despair and depression">
<line x1="30" y1="140" x2="670" y2="140" stroke="var(--border)"/>
<polyline points="30,110 110,80 190,35 270,95 350,115 430,150 510,185 590,205" class="ec-line"/>
<circle cx="190" cy="35" r="5" fill="var(--gold)"/>
<circle cx="590" cy="205" r="5" fill="var(--negative)"/>
<text x="30" y="220" class="ec-lbl">Optimism</text>
<text x="110" y="70" text-anchor="middle" class="ec-lbl">Excitement</text>
<text x="190" y="22" text-anchor="middle" class="ec-lbl" font-weight="700" fill="var(--gold)">Euphoria — peak confidence</text>
<text x="270" y="220" text-anchor="middle" class="ec-lbl">Anxiety</text>
<text x="350" y="105" text-anchor="middle" class="ec-lbl">Denial</text>
<text x="430" y="220" text-anchor="middle" class="ec-lbl">Fear</text>
<text x="510" y="175" text-anchor="middle" class="ec-lbl">Despair</text>
<text x="590" y="220" text-anchor="middle" class="ec-lbl" font-weight="700" fill="var(--negative)">Depression</text>
</svg>
<div class="diagram-caption">Confidence peaks fast on early beginner's-luck wins ("euphoria"), then collapses hard once the market turns. This course exists to help you flatten that curve before it flattens your account.</div>
</div>
<ol>
  <li><strong>Optimism</strong> — "This looks easy, I've read a few things"</li>
  <li><strong>Excitement</strong> — First trades, maybe some quick wins</li>
  <li><strong>Euphoria</strong> — "I'm a natural, I should go full time"</li>
  <li><strong>Anxiety</strong> — Market starts going against them</li>
  <li><strong>Denial</strong> — "It'll come back, I'll hold"</li>
  <li><strong>Fear</strong> — Large losses accumulating</li>
  <li><strong>Despair</strong> — Account blown or severely damaged</li>
  <li><strong>Depression</strong> — "I'll never understand this market"</li>
</ol>
<p>The goal of this course is to help you skip steps 3–8 entirely.</p>
<h3>The Two Enemies: Fear and Greed</h3>
<div class="definition-box">
  <div class="def-term">Fear in Trading</div>
  <div class="def-text">Fear causes traders to exit winning trades too early, hesitate to enter valid setups, or freeze when they should act. It also causes the "fear of missing out" (FOMO) — entering late chasing a move.</div>
</div>
<div class="definition-box">
  <div class="def-term">Greed in Trading</div>
  <div class="def-text">Greed causes traders to remove take profit levels hoping for more, overtrade, increase position sizes after wins, and revenge trade after losses.</div>
</div>
<h3>Revenge Trading</h3>
<p><strong>Revenge trading</strong> is one of the most destructive behaviours. It happens after a loss — you immediately open another trade (usually larger) to "get the money back." You're no longer trading the market; you're fighting it emotionally.</p>
<div class="callout red">
  <div class="callout-title">🚫 The Danger Rule</div>
  After a losing trade, always take at least a 30-minute break before your next entry. Walk away from the screen. Your worst trades will almost always be revenge trades.
</div>
<h3>Building a Trader's Mindset</h3>
<ul>
  <li>Think in <strong>probabilities</strong>, not certainties. No single trade defines you.</li>
  <li>Accept losses as the <strong>cost of doing business</strong>. Even the best traders lose 40–50% of trades.</li>
  <li>Follow your plan. <strong>A bad trade following your plan</strong> is better than a winning trade that broke your rules.</li>
  <li>Detach your self-worth from your P&L (profit and loss).</li>
</ul>`
          },
          {
            id: 'b2-2',
            title: 'Discipline, Routine & Trading Plans',
            duration: '10 min',
            content: `
<h3>What is a Trading Plan?</h3>
<p>A <strong>trading plan</strong> is a written, structured set of rules that governs every aspect of your trading. It answers: <em>When do I trade? What do I trade? How much do I risk? When do I enter? When do I exit?</em></p>
<div class="callout">
  <div class="callout-title">📋 A Trading Plan Covers:</div>
  Markets traded · Timeframes used · Entry criteria · Exit criteria · Maximum daily/weekly loss · Position sizing rules · Pre-market routine · Post-trade review process
</div>
<h3>Why You Must Write It Down</h3>
<p>If your plan is only in your head, it doesn't exist as a plan — it's just a vague intention. When emotions hit (and they will), you will rationalise breaking the rules. A written, reviewed plan creates accountability.</p>
<h3>The Professional Trader's Daily Routine</h3>
<ol>
  <li><strong>Pre-session analysis</strong> — Review higher timeframes, note key levels</li>
  <li><strong>Check the economic calendar</strong> — Note any high-impact news</li>
  <li><strong>Mark your zones</strong> — Support, resistance, liquidity pools</li>
  <li><strong>Set your criteria</strong> — What conditions must be met before you trade today?</li>
  <li><strong>Execute (or wait)</strong> — If no valid setup, do nothing</li>
  <li><strong>Post-session journal</strong> — Record what you saw, what you did, why</li>
</ol>
<h3>The Trading Journal</h3>
<p>A <strong>trading journal</strong> is the most underrated edge available to retail traders. By recording every trade — entry, exit, reason, result, and emotions felt — you build a database of your own behaviour. Patterns emerge. You see what works and what doesn't, specific to your psychology and style.</p>
<div class="callout green">
  <div class="callout-title">📖 WorldBankFx Tip</div>
  Use the Trading Journal tool on this website to log all your trades. Review it weekly. The trader who reviews is the trader who grows.
</div>
<h3>Patience as a Strategy</h3>
<p>Professional traders often describe their job as: <em>"I do nothing most of the time, and then I act decisively."</em> The market does not reward activity. It rewards <strong>accuracy</strong>. The urge to always be in a trade is one of the most expensive habits a retail trader can have.</p>`
          },
          {
            id: 'b2-3',
            title: 'Risk Management Fundamentals',
            duration: '14 min',
            content: `
<div class="quick-take">
  <div class="quick-take-label"><i class="fas fa-bolt"></i> Quick Take</div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Risk only <strong>1–2%</strong> of your account per trade — it takes 100 losers in a row at 1% to blow up.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>A good <strong>risk-to-reward ratio</strong> lets you be wrong most of the time and still profit.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Every trade gets a <strong>stop loss</strong>. No exceptions, no "I'll watch it manually."</span></div>
</div>
<h3>Risk Management: The Foundation of Every Profitable Trader</h3>
<p>Here is the single most important truth in trading: <strong>Your job is not to be right. Your job is to survive long enough to let your edge play out.</strong></p>
<p>Risk management is what keeps you in the game. Without it, even a profitable strategy will eventually destroy an account.</p>
<h3>The 1–2% Rule</h3>
<div class="definition-box">
  <div class="def-term">The 1–2% Risk Rule</div>
  <div class="def-text">Never risk more than 1–2% of your total account balance on any single trade. If your account is $1,000, your maximum loss per trade is $10–$20.</div>
</div>
<h3>Why This Rule Saves You</h3>
<p>With 1% risk per trade, you would need to lose <strong>100 consecutive trades</strong> to blow your account. With 10% risk per trade, 10 consecutive losses wipe you out — and losing streaks of 10 happen to professional traders regularly.</p>
<div class="formula-box">Account: $1,000 | Risk: 1% = $10 per trade<br>Stop Loss: 20 pips<br>Position Size = $10 / (20 pips × pip value)<br>If 1 pip = $0.10 → Position = $10 / ($0.10 × 20) = 5 micro lots</div>
<h3>Risk-to-Reward Ratio (RRR)</h3>
<div class="definition-box">
  <div class="def-term">Risk-to-Reward Ratio</div>
  <div class="def-text">The ratio between your potential loss (risk) and potential gain (reward) on a trade. A 1:2 RRR means if you risk $10, your target profit is $20.</div>
</div>
<div class="diagram-box">
<svg viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bar diagram showing a $10 risk block against a $30 reward block for a 1 to 3 risk to reward trade">
<text x="150" y="26" text-anchor="middle" class="rr-lbl-b">If you lose</text>
<rect x="90" y="40" width="120" height="26" rx="4" fill="var(--negative)"/>
<text x="150" y="58" text-anchor="middle" class="rr-lbl" fill="#fff" font-weight="700">−$10 (risk)</text>
<text x="150" y="100" text-anchor="middle" class="rr-lbl-b">If you win</text>
<rect x="90" y="114" width="360" height="26" rx="4" fill="var(--positive)"/>
<text x="270" y="132" text-anchor="middle" class="rr-lbl" fill="#fff" font-weight="700">+$30 (reward)</text>
<line x1="90" y1="170" x2="450" y2="170" stroke="var(--border)"/>
<text x="90" y="192" class="rr-lbl">1 loss</text>
<text x="450" y="192" text-anchor="end" class="rr-lbl">only needs 1 win to cover 3 losses</text>
<text x="530" y="90" class="rr-lbl-b" fill="var(--gold)" font-size="16">1 : 3 RRR</text>
</svg>
<div class="diagram-caption">At a 1:3 risk-to-reward ratio, one winning trade covers three losing trades of equal size — so you can be wrong most of the time and still come out ahead.</div>
</div>
<table class="data-table">
  <tr><th>RRR</th><th>Win Rate Needed to Break Even</th></tr>
  <tr><td>1:1</td><td>50%</td></tr>
  <tr><td>1:2</td><td>33%</td></tr>
  <tr><td>1:3</td><td>25%</td></tr>
  <tr><td>1:5</td><td>17%</td></tr>
</table>
<p>With a 1:3 RRR, you only need to be right <strong>25% of the time</strong> to be profitable. This is why high RRR setups are so powerful.</p>
<h3>Stop Loss — Non-Negotiable</h3>
<p>A <strong>stop loss</strong> is an order that automatically closes your trade at a predetermined loss level. It is not optional. <em>Every. Single. Trade. Has. A. Stop.</em></p>
<div class="callout red">
  <div class="callout-title">🚨 Never Trade Without a Stop Loss</div>
  "I'll watch it manually" is how accounts get destroyed. Markets move fast. News hits. Spreads widen. Your stop loss is your insurance policy — pay the premium every trade.
</div>
<h3>Where to Place Your Stop Loss</h3>
<ul>
  <li>Below a recent swing low (for buy trades)</li>
  <li>Above a recent swing high (for sell trades)</li>
  <li>Behind a key support/resistance level</li>
  <li>Behind a structure that, if broken, invalidates your trade idea</li>
</ul>
<div class="callout green">
  <div class="callout-title">✅ Take Profit Strategy</div>
  Set your take profit at a level where market structure gives you resistance (for buys) or support (for sells). Never just guess. Have a reason for your target.
</div>`
          }
        ]
      },
      {
        title: 'Module 3: How Brokers Work',
        lessons: [
          {
            id: 'b3-1',
            title: 'Choosing a Broker & Account Types',
            duration: '9 min',
            content: `
<h3>What Does a Forex Broker Do?</h3>
<p>A <strong>forex broker</strong> is the intermediary between you and the forex market. Without a broker, retail traders cannot access the market. Brokers provide the trading platform, execution of orders, leverage, and usually some educational tools.</p>
<h3>Types of Brokers</h3>
<table class="data-table">
  <tr><th>Type</th><th>Description</th><th>Pros / Cons</th></tr>
  <tr><td><strong>Market Maker (MM)</strong></td><td>The broker creates its own market and takes the other side of your trade</td><td>Fixed spreads, accessible. Potential conflict of interest.</td></tr>
  <tr><td><strong>ECN</strong></td><td>Direct access to interbank liquidity. Variable spreads + commission.</td><td>True market prices. Better for large volume traders.</td></tr>
  <tr><td><strong>STP</strong></td><td>Straight-through processing — passes orders to liquidity providers</td><td>No dealing desk. Transparent execution.</td></tr>
</table>
<h3>Key Things to Check Before Choosing a Broker</h3>
<ul>
  <li><strong>Regulation</strong> — Is the broker regulated by a credible authority? (FCA, FSCA, CySEC, ASIC). Regulation protects your funds.</li>
  <li><strong>Spreads</strong> — Compare the typical spread on EUR/USD. Good ECN brokers offer under 1 pip.</li>
  <li><strong>Leverage offered</strong> — Higher isn't better. Be cautious with brokers pushing very high leverage.</li>
  <li><strong>Deposits/Withdrawals</strong> — How easy is it to get your money in and out? What methods are available (M-Pesa, bank transfer, crypto)?</li>
  <li><strong>Platform</strong> — MT4, MT5, and cTrader are the industry standards. Proprietary platforms carry extra risk.</li>
  <li><strong>Customer support</strong> — Test them before you fund the account.</li>
</ul>
<h3>Account Types</h3>
<table class="data-table">
  <tr><th>Account</th><th>Description</th></tr>
  <tr><td>Demo Account</td><td>Virtual money. Practice trading in real market conditions with zero risk.</td></tr>
  <tr><td>Micro Account</td><td>Real money, micro lots. Good for learning with small capital ($10–$100)</td></tr>
  <tr><td>Standard Account</td><td>Full lot sizes. Typical minimum deposit $100–$500.</td></tr>
  <tr><td>ECN/Pro Account</td><td>Raw spreads + commission. Better for experienced traders.</td></tr>
  <tr><td>Islamic Account</td><td>Swap-free for traders who cannot pay/receive interest (riba).</td></tr>
</table>
<div class="callout">
  <div class="callout-title">📌 Start Here</div>
  Open a <strong>demo account</strong> and spend at least 2–3 months on it before trading real money. Master execution, learn your platform, test your strategy.
</div>`
          }
        ]
      },
      {
        title: 'Module 4: Reading Charts',
        lessons: [
          {
            id: 'b4-1',
            title: 'Candlestick Basics',
            duration: '11 min',
            content: `
<h3>Why Candlesticks?</h3>
<p>Candlestick charts are the most widely used chart type in forex. Developed by Japanese rice traders in the 1700s, they pack four pieces of data into one simple visual: <strong>Open, High, Low, Close (OHLC)</strong>.</p>
<h3>Anatomy of a Candlestick</h3>
<div class="diagram-box">
<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a bullish and bearish candlestick showing open, high, low and close">
<line x1="220" y1="30" x2="220" y2="270" class="wick"/>
<rect x="188" y="95" width="64" height="115" fill="var(--positive)" rx="2"/>
<line x1="80" y1="95" x2="188" y2="95" class="guide"/>
<line x1="80" y1="210" x2="188" y2="210" class="guide"/>
<line x1="80" y1="30" x2="220" y2="30" class="guide"/>
<line x1="80" y1="270" x2="220" y2="270" class="guide"/>
<text x="70" y="34" text-anchor="end" class="lbl">High</text>
<text x="70" y="99" text-anchor="end" class="lblbold">Close</text>
<text x="70" y="214" text-anchor="end" class="lblbold">Open</text>
<text x="70" y="274" text-anchor="end" class="lbl">Low</text>
<text x="290" y="150" class="lbl">← Body (range traded</text>
<text x="290" y="168" class="lbl">   between open &amp; close)</text>
<text x="290" y="62" class="lbl">← Upper wick</text>
<text x="290" y="240" class="lbl">← Lower wick</text>
<text x="220" y="292" text-anchor="middle" class="cap">Bullish (price closed higher)</text>
<line x1="460" y1="30" x2="460" y2="270" class="wick"/>
<rect x="428" y="90" width="64" height="115" fill="var(--negative)" rx="2"/>
<text x="410" y="94" text-anchor="end" class="lblbold">Open</text>
<text x="410" y="209" text-anchor="end" class="lblbold">Close</text>
<text x="460" y="292" text-anchor="middle" class="cap">Bearish (price closed lower)</text>
</svg>
<div class="diagram-caption">The body shows the open-to-close range; the wicks show the full high-to-low range the price travelled during that candle.</div>
</div>
<h3>What Each Part Tells You</h3>
<ul>
  <li><strong>Body</strong> — The range between open and close. A large body = strong conviction. A small body = indecision.</li>
  <li><strong>Wicks/Shadows</strong> — Price tested these levels but was rejected. Long wicks show failed attempts by buyers or sellers.</li>
  <li><strong>Colour</strong> — Green/White = buyers won (price closed higher). Red/Black = sellers won (price closed lower).</li>
</ul>
<h3>Key Single-Candle Signals</h3>
<table class="data-table">
  <tr><th>Pattern</th><th>Shape</th><th>Meaning</th></tr>
  <tr><td><strong>Doji</strong></td><td>Small body, equal wicks</td><td>Indecision. Battle between buyers and sellers.</td></tr>
  <tr><td><strong>Hammer</strong></td><td>Small body top, long lower wick</td><td>Buyers rejected sellers. Potential bullish reversal.</td></tr>
  <tr><td><strong>Shooting Star</strong></td><td>Small body bottom, long upper wick</td><td>Sellers rejected buyers. Potential bearish reversal.</td></tr>
  <tr><td><strong>Marubozu</strong></td><td>Large body, no wicks</td><td>Strong momentum. One side completely dominated.</td></tr>
  <tr><td><strong>Spinning Top</strong></td><td>Small body, small wicks</td><td>Indecision. Neither side in control.</td></tr>
</table>
<div class="callout cyan">
  <div class="callout-title">💡 Context is Everything</div>
  A hammer at the bottom of a downtrend is meaningful. A hammer in the middle of a range is noise. Always read candles in context of where they appear on the chart.
</div>`
          },
          {
            id: 'b4-2',
            title: 'Timeframes & Multi-Timeframe Analysis',
            duration: '10 min',
            content: `
<h3>Chart Timeframes Explained</h3>
<p>Every candlestick represents a time period. A 1-hour candle shows the OHLC for one hour. A daily candle shows the full day. The timeframe you choose determines the "zoom level" of your analysis.</p>
<table class="data-table">
  <tr><th>Timeframe</th><th>Abbreviation</th><th>Best Used For</th></tr>
  <tr><td>1 Minute</td><td>M1</td><td>Scalping (very short trades)</td></tr>
  <tr><td>5 Minutes</td><td>M5</td><td>Scalping, short-term intraday</td></tr>
  <tr><td>15 Minutes</td><td>M15</td><td>Intraday trading, entry refinement</td></tr>
  <tr><td>1 Hour</td><td>H1</td><td>Intraday trading, trend following</td></tr>
  <tr><td>4 Hours</td><td>H4</td><td>Swing trading, direction bias</td></tr>
  <tr><td>Daily</td><td>D1</td><td>Swing/position trading, major levels</td></tr>
  <tr><td>Weekly</td><td>W1</td><td>Long-term direction, macro view</td></tr>
</table>
<h3>Multi-Timeframe Analysis (MTF)</h3>
<p>Professional traders always look at multiple timeframes. The higher timeframe gives you the <strong>direction and major levels</strong>. The lower timeframe gives you the <strong>entry trigger</strong>.</p>
<div class="definition-box">
  <div class="def-term">Top-Down Analysis</div>
  <div class="def-text">Starting from the highest timeframe and working down to your entry timeframe. Example: Monthly → Weekly → Daily → H4 → H1 (entry).</div>
</div>
<h3>The "Three Timeframe" Rule</h3>
<ol>
  <li><strong>Higher Timeframe (HTF)</strong> — Establish the trend/bias. Where is price in the bigger picture?</li>
  <li><strong>Intermediate Timeframe</strong> — Find key zones (support/resistance, order blocks)</li>
  <li><strong>Lower Timeframe (LTF)</strong> — Time your entry. Wait for a trigger candle or pattern.</li>
</ol>
<div class="callout">
  <div class="callout-title">📌 Example</div>
  Daily chart shows EUR/USD in a downtrend. H4 shows price retracing to a key resistance zone. H1 shows a bearish rejection candle forming. → Your three confirmations align → You sell.
</div>`
          }
        ]
      },
      {
        title: 'Module 5: Fundamental Analysis Basics',
        lessons: [
          {
            id: 'b5-1',
            title: 'What Moves Currency Prices?',
            duration: '11 min',
            content: `
<h3>Fundamental Analysis in Forex</h3>
<p><strong>Fundamental analysis</strong> is studying the economic, political, and social forces that drive currency value. While technical analysis asks "where is price going?", fundamental analysis asks "why is it going there?"</p>
<h3>Key Economic Drivers</h3>
<table class="data-table">
  <tr><th>Indicator</th><th>Impact</th><th>Currency Effect</th></tr>
  <tr><td><strong>Interest Rates</strong></td><td>🔥 Very High</td><td>Higher rates = stronger currency (attracts investment)</td></tr>
  <tr><td><strong>Inflation (CPI)</strong></td><td>🔥 Very High</td><td>High inflation → Rate hike expectations → Currency up (short term)</td></tr>
  <tr><td><strong>GDP Growth</strong></td><td>High</td><td>Strong GDP = strong economy = stronger currency</td></tr>
  <tr><td><strong>Employment (NFP, Unemployment Rate)</strong></td><td>High</td><td>More jobs = economic strength = currency up</td></tr>
  <tr><td><strong>Trade Balance</strong></td><td>Medium</td><td>Trade surplus = demand for the currency = currency up</td></tr>
  <tr><td><strong>Political Stability</strong></td><td>High</td><td>Instability → uncertainty → currency down</td></tr>
</table>
<h3>The Economic Calendar</h3>
<p>An <strong>economic calendar</strong> lists all upcoming economic data releases, speeches by central bank officials, and major events. Every serious trader checks it daily.</p>
<div class="callout red">
  <div class="callout-title">🚨 High-Impact News Events</div>
  During major releases (US Non-Farm Payrolls, Fed interest rate decision, CPI), spreads widen dramatically and markets can move 50–200+ pips in seconds. As a beginner, <strong>avoid trading during these events</strong> until you understand the risk.
</div>
<h3>The US Non-Farm Payrolls (NFP)</h3>
<p>Released on the <strong>first Friday of every month</strong>, the NFP report shows how many jobs were added to the US economy (excluding farming). It is arguably the single most market-moving regular event in forex. EUR/USD, GBP/USD, and USD/JPY typically see their largest single-day moves around NFP.</p>
<h3>Central Banks Are Everything</h3>
<p>The most powerful force in any currency market is its <strong>central bank</strong>. The US Federal Reserve (Fed), European Central Bank (ECB), Bank of England (BoE), and Bank of Japan (BoJ) can move markets for weeks with a single statement about interest rate expectations.</p>
<div class="callout cyan">
  <div class="callout-title">💡 "Buy the Rumour, Sell the News"</div>
  Markets often price in expected events before they happen. When the news actually confirms expectations, the currency may reverse — because there's nothing left to buy into.
</div>`
          }
        ]
      }
    ]
  },

  intermediate: {
    name: 'Intermediate Track',
    color: 'var(--accent)',
    badge: '📈 Intermediate',
    badgeColor: 'var(--gold)',
    modules: [
      {
        title: 'Module 1: Technical Analysis',
        lessons: [
          {
            id: 'i1-1',
            title: 'Support & Resistance',
            duration: '13 min',
            content: `
<h3>The Foundation of Technical Analysis</h3>
<p><strong>Support and Resistance</strong> are the most fundamental concepts in technical trading. They represent price levels where the market has historically reversed or paused — forming the "floor" and "ceiling" of price action.</p>
<div class="definition-box">
  <div class="def-term">Support</div>
  <div class="def-text">A price level where demand is strong enough to stop price from falling further. Price has bounced up from this level in the past. Think of it as a floor.</div>
</div>
<div class="definition-box">
  <div class="def-term">Resistance</div>
  <div class="def-text">A price level where supply is strong enough to stop price from rising further. Price has reversed downward from this level in the past. Think of it as a ceiling.</div>
</div>
<h3>Why Support/Resistance Works</h3>
<p>S/R levels are essentially <strong>areas of remembered price</strong>. At these levels, large numbers of traders have buy orders (support) or sell orders (resistance). When price returns to these levels, those orders are triggered again, causing the same reaction.</p>
<h3>Role Reversal</h3>
<p>One of the most powerful concepts in technical trading: when price breaks through a resistance level and closes above it, <strong>that resistance becomes support</strong>. And vice versa — broken support becomes resistance. This is called <em>role reversal</em> and is the basis for many high-probability trade setups.</p>
<div class="diagram-box">
<svg viewBox="0 0 700 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram showing price testing a resistance level twice, breaking through it, then retesting it as new support">
<line x1="20" y1="95" x2="480" y2="95" class="lvl"/>
<line x1="480" y1="95" x2="680" y2="95" class="lvl2"/>
<text x="25" y="85" class="capbold" fill="var(--negative)">Resistance</text>
<text x="490" y="85" class="capbold" fill="var(--positive)">...becomes Support</text>
<polyline points="20,220 90,100 140,170 210,98 260,175 330,95 400,40 480,20 540,95 600,50 660,30" class="price"/>
<circle cx="90" cy="100" r="4" fill="var(--negative)"/>
<circle cx="210" cy="98" r="4" fill="var(--negative)"/>
<circle cx="330" cy="95" r="4" fill="var(--gold)"/>
<circle cx="540" cy="95" r="4" fill="var(--positive)"/>
<text x="90" y="125" text-anchor="middle" class="cap">Test 1</text>
<text x="210" y="123" text-anchor="middle" class="cap">Test 2 (holds)</text>
<text x="330" y="118" text-anchor="middle" class="cap" fill="var(--gold)">Breakout</text>
<text x="540" y="120" text-anchor="middle" class="cap" fill="var(--positive)">Retest → bounces up</text>
</svg>
<div class="diagram-caption">Price respects a resistance level twice, breaks through decisively, then returns to the same level and bounces upward — the level has "flipped" from resistance to support.</div>
</div>
<h3>Types of Support & Resistance</h3>
<ul>
  <li><strong>Horizontal S/R</strong> — Fixed price levels, strongest and most widely watched</li>
  <li><strong>Dynamic S/R</strong> — Moving averages act as floating support and resistance</li>
  <li><strong>Trendline S/R</strong> — Diagonal lines connecting swing highs or lows</li>
  <li><strong>Fibonacci levels</strong> — Mathematical ratios derived from price swings</li>
  <li><strong>Round numbers</strong> — 1.0800, 1.1000, 150.00 on USD/JPY — psychologically important</li>
</ul>
<h3>Zones, Not Lines</h3>
<div class="callout">
  <div class="callout-title">📌 Important Mindset Shift</div>
  Support and resistance are <strong>zones</strong>, not exact price lines. Price often overshoots a level slightly before reversing. Draw them as boxes or bands, not single lines.
</div>
<h3>Testing & Retesting</h3>
<p>The more times a level has been tested and held, the more significant it is. A level that has bounced price 5 times is far more powerful than one that has only been touched once. However, every test also <em>weakens</em> the level — if it gets tested too many times, it eventually breaks.`
          },
          {
            id: 'i1-2',
            title: 'Trend Analysis & Market Structure',
            duration: '12 min',
            content: `
<h3>The Trend is Your Friend</h3>
<p>The most repeated phrase in trading — and for good reason. Trading in the direction of the trend dramatically increases your probability of success. But what exactly <em>is</em> a trend?</p>
<h3>Defining Trends Through Market Structure</h3>
<div class="definition-box">
  <div class="def-term">Uptrend (Bullish Structure)</div>
  <div class="def-text">A series of <strong>Higher Highs (HH)</strong> and <strong>Higher Lows (HL)</strong>. Price makes a new high, then retraces but holds above the previous low, then makes an even higher high.</div>
</div>
<div class="definition-box">
  <div class="def-term">Downtrend (Bearish Structure)</div>
  <div class="def-text">A series of <strong>Lower Lows (LL)</strong> and <strong>Lower Highs (LH)</strong>. Price makes a new low, retraces but stays below the previous high, then makes an even lower low.</div>
</div>
<div class="definition-box">
  <div class="def-term">Range / Consolidation</div>
  <div class="def-text">Price moves sideways between a defined high and low. Neither bulls nor bears have clear control. Breakout traders watch these carefully.</div>
</div>
<div class="diagram-box">
<svg viewBox="0 0 700 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram comparing bullish market structure of higher highs and higher lows with bearish structure of lower highs and lower lows">
<text x="165" y="20" text-anchor="middle" class="cap">Uptrend — HH &amp; HL</text>
<polyline points="30,215 80,95 130,150 180,55 230,110 300,25" class="up"/>
<circle cx="80" cy="95" class="dot" fill="var(--positive)"/>
<circle cx="130" cy="150" class="dot" fill="var(--positive)"/>
<circle cx="180" cy="55" class="dot" fill="var(--positive)"/>
<circle cx="230" cy="110" class="dot" fill="var(--positive)"/>
<circle cx="300" cy="25" class="dot" fill="var(--positive)"/>
<text x="80" y="85" text-anchor="middle" class="pt" fill="var(--positive)">HH</text>
<text x="130" y="170" text-anchor="middle" class="pt" fill="var(--heading)">HL</text>
<text x="180" y="45" text-anchor="middle" class="pt" fill="var(--positive)">HH</text>
<text x="230" y="130" text-anchor="middle" class="pt" fill="var(--heading)">HL</text>
<text x="300" y="15" text-anchor="middle" class="pt" fill="var(--positive)">HH</text>
<line x1="0" y1="240" x2="700" y2="240" stroke="var(--border)" stroke-width="1"/>
<text x="535" y="20" text-anchor="middle" class="cap">Downtrend — LH &amp; LL</text>
<polyline points="400,25 450,145 500,90 550,185 600,130 670,220" class="down"/>
<circle cx="450" cy="145" class="dot" fill="var(--negative)"/>
<circle cx="500" cy="90" class="dot" fill="var(--negative)"/>
<circle cx="550" cy="185" class="dot" fill="var(--negative)"/>
<circle cx="600" cy="130" class="dot" fill="var(--negative)"/>
<circle cx="670" cy="220" class="dot" fill="var(--negative)"/>
<text x="450" y="165" text-anchor="middle" class="pt" fill="var(--negative)">LL</text>
<text x="500" y="80" text-anchor="middle" class="pt" fill="var(--heading)">LH</text>
<text x="550" y="205" text-anchor="middle" class="pt" fill="var(--negative)">LL</text>
<text x="600" y="120" text-anchor="middle" class="pt" fill="var(--heading)">LH</text>
<text x="670" y="240" text-anchor="middle" class="pt" fill="var(--negative)">LL</text>
</svg>
<div class="diagram-caption">Uptrends print a staircase of Higher Highs and Higher Lows; downtrends print the mirror image — Lower Highs and Lower Lows.</div>
</div>
<h3>Break of Structure (BOS)</h3>
<p>A <strong>Break of Structure</strong> occurs when price closes beyond the previous swing high (bullish BOS) or swing low (bearish BOS). This is the mechanism by which trends continue and establish themselves.</p>
<h3>Change of Character (CHoCH)</h3>
<p>A <strong>CHoCH</strong> is when the trend shifts. In a downtrend, for the first time price breaks above the most recent swing high — that's a CHoCH. It signals the potential beginning of a new uptrend.</p>
<div class="callout cyan">
  <div class="callout-title">💡 Smart Money Uses This</div>
  Institutional traders wait for CHoCH to confirm a trend reversal before entering. Retailing traders often fight the trend hoping for a reversal — this is a major cause of losses.
</div>
<h3>Higher Timeframe Bias</h3>
<p>Your trading entries should always align with the higher timeframe trend. If the daily chart shows a clear uptrend, you should only be looking to buy on lower timeframe pullbacks — not trying to short because the 15-minute chart looks bearish.`
          },
          {
            id: 'i1-3',
            title: 'Moving Averages & Indicators',
            duration: '13 min',
            content: `
<h3>What Are Indicators?</h3>
<p><strong>Technical indicators</strong> are mathematical calculations based on price and/or volume data. They're plotted on your chart to help visualise trends, momentum, and potential reversal points. The key word: <em>help</em>. No indicator is a standalone trading system.</p>
<h3>Moving Averages</h3>
<div class="definition-box">
  <div class="def-term">Simple Moving Average (SMA)</div>
  <div class="def-text">The average closing price over N periods. A 20 SMA sums the last 20 closes and divides by 20. Each bar it recalculates by dropping the oldest and adding the newest.</div>
</div>
<div class="definition-box">
  <div class="def-term">Exponential Moving Average (EMA)</div>
  <div class="def-text">Like SMA but gives more weight to recent prices. Reacts faster to price changes. Popular settings: 9, 20, 50, 200 EMA.</div>
</div>
<h3>Common MA Strategies</h3>
<ul>
  <li><strong>MA as dynamic S/R</strong> — Price often pulls back to the 50 EMA in a trend and bounces</li>
  <li><strong>MA crossover</strong> — When the fast MA (e.g. 20 EMA) crosses above the slow MA (e.g. 50 EMA) = bullish signal</li>
  <li><strong>The 200 EMA</strong> — The most watched indicator in the world. Price above 200 EMA = bullish bias. Below = bearish.</li>
</ul>
<div class="diagram-box">
<svg viewBox="0 0 700 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a fast moving average crossing above a slow moving average, marking a bullish crossover signal">
<polyline points="30,170 120,150 210,140 290,110 340,80 400,55 470,40 560,32 650,26" class="ma-fast"/>
<polyline points="30,140 120,138 210,132 290,122 340,112 400,100 470,90 560,82 650,76" class="ma-slow"/>
<circle cx="340" cy="96" r="6" fill="var(--positive)"/>
<line x1="340" y1="96" x2="340" y2="210" stroke="var(--positive)" stroke-dasharray="3,3"/>
<text x="340" y="225" text-anchor="middle" class="ma-lbl" fill="var(--positive)" font-weight="700">Bullish crossover</text>
<text x="600" y="20" class="ma-lbl" fill="var(--gold)" font-weight="700">Fast MA (20)</text>
<text x="600" y="70" class="ma-lbl" fill="var(--accent-light)" font-weight="700">Slow MA (50)</text>
</svg>
<div class="diagram-caption">When the faster moving average crosses above the slower one, momentum is shifting up — many traders treat this as a bullish signal (and the reverse crossover as bearish).</div>
</div>
<h3>RSI — Relative Strength Index</h3>
<div class="definition-box">
  <div class="def-term">RSI</div>
  <div class="def-text">A momentum oscillator that measures the speed and magnitude of price changes. Scaled 0–100. Above 70 = overbought. Below 30 = oversold.</div>
</div>
<div class="diagram-box">
<svg viewBox="0 0 700 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of RSI oscillator with overbought and oversold zones, and bearish divergence where price makes a higher high while RSI makes a lower high">
<text x="10" y="18" class="rsi-lbl" font-weight="700" fill="var(--heading)">Price</text>
<polyline points="40,80 140,55 260,68 400,25 650,45" class="rsi-price"/>
<circle cx="140" cy="55" r="4" fill="var(--accent-light)"/>
<circle cx="400" cy="25" r="4" fill="var(--accent-light)"/>
<text x="140" y="45" text-anchor="middle" class="rsi-lbl">High 1</text>
<text x="400" y="15" text-anchor="middle" class="rsi-lbl" fill="var(--gold)" font-weight="700">Higher High</text>
<line x1="0" y1="105" x2="700" y2="105" stroke="var(--border)"/>
<text x="10" y="130" class="rsi-lbl" font-weight="700" fill="var(--heading)">RSI</text>
<rect x="0" y="115" width="700" height="20" class="rsi-zone"/>
<text x="660" y="129" text-anchor="end" class="rsi-lbl" fill="var(--negative)">70 overbought</text>
<rect x="0" y="215" width="700" height="20" class="rsi-zone2"/>
<text x="660" y="229" text-anchor="end" class="rsi-lbl" fill="var(--positive)">30 oversold</text>
<polyline points="40,150 140,122 260,140 400,138 650,160" class="rsi-line"/>
<circle cx="140" cy="122" r="4" fill="var(--gold)"/>
<circle cx="400" cy="138" r="4" fill="var(--gold)"/>
<text x="400" y="158" text-anchor="middle" class="rsi-lbl" fill="var(--negative)" font-weight="700">Lower High = divergence</text>
</svg>
<div class="diagram-caption">Bearish divergence: price prints a higher high, but RSI prints a lower high on that same move. Momentum is fading even though price is still rising — a warning sign, not a guaranteed reversal.</div>
</div>
<div class="callout red">
  <div class="callout-title">⚠️ Overbought ≠ Sell Signal</div>
  In a strong trend, RSI can stay above 70 for extended periods. "Overbought" means the trend is strong, not that it's about to reverse. Use RSI divergence instead: when price makes a new high but RSI makes a lower high = bearish divergence.
</div>
<h3>MACD — Moving Average Convergence Divergence</h3>
<p>Shows the relationship between two EMAs. The <strong>MACD line</strong> crossing above the <strong>signal line</strong> gives a bullish signal. When MACD crosses the <strong>zero line</strong>, it confirms trend direction. Great for momentum and trend confirmation.</p>
<h3>Bollinger Bands</h3>
<p>A volatility indicator with three lines: a middle SMA and two outer bands set 2 standard deviations away. When bands <strong>squeeze</strong>, it signals low volatility before a potential big move. When price touches the outer band in a trend, it can be a mean-reversion signal.</p>
<div class="diagram-box">
<svg viewBox="0 0 700 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of Bollinger Bands narrowing into a squeeze during low volatility, then expanding sharply as price breaks out">
<polyline points="30,60 150,75 280,88 400,93 480,90" class="bb-band"/>
<polyline points="30,160 150,140 280,120 400,110 480,108" class="bb-band"/>
<polyline points="30,110 150,108 280,104 400,101 480,99" class="bb-mid"/>
<polyline points="480,90 560,20 650,10" class="bb-band"/>
<polyline points="480,108 560,180 650,205" class="bb-band"/>
<polyline points="480,99 560,100 650,107" class="bb-mid"/>
<polyline points="30,95 150,105 280,100 400,102 460,100 520,60 580,140 650,45" class="bb-price"/>
<line x1="430" y1="10" x2="430" y2="215" stroke="var(--border)" stroke-dasharray="3,3"/>
<text x="220" y="30" text-anchor="middle" class="bb-lbl" font-weight="700" fill="var(--heading)">The squeeze</text>
<text x="220" y="46" text-anchor="middle" class="bb-lbl">Bands pinch narrow — low volatility</text>
<text x="565" y="30" text-anchor="middle" class="bb-lbl" font-weight="700" fill="var(--gold)">The expansion</text>
<text x="565" y="46" text-anchor="middle" class="bb-lbl">Bands fly apart as price breaks out</text>
</svg>
<div class="diagram-caption">A tight squeeze in the bands means volatility has compressed. It doesn't say which way price will break — only that a bigger move is building.</div>
</div>
<h3>The Indicator Trap</h3>
<div class="callout red">
  <div class="callout-title">🚫 Indicator Overload</div>
  Many new traders pile on 5–10 indicators and end up paralysed with contradictory signals. Professional traders often use 0–3 indicators max, with raw price action doing most of the work. Indicators are <em>confirmation tools</em>, not trade generators.
</div>`
          },
          {
            id: 'i1-4',
            title: 'Candlestick Patterns — Multi-Candle',
            duration: '12 min',
            content: `
<h3>Multi-Candle Patterns</h3>
<p>Beyond single candles, certain <em>sequences</em> of candles form patterns that have predictable meanings. These are most powerful when they appear at key support/resistance zones.</p>
<h3>Reversal Patterns</h3>
<table class="data-table">
  <tr><th>Pattern</th><th>Structure</th><th>Signal</th></tr>
  <tr><td><strong>Engulfing</strong></td><td>Small candle followed by a larger candle that completely engulfs it</td><td>Bullish/Bearish reversal</td></tr>
  <tr><td><strong>Harami</strong></td><td>Large candle followed by a small candle inside its body</td><td>Trend indecision/reversal</td></tr>
  <tr><td><strong>Morning Star</strong></td><td>Large bearish → small indecision → large bullish</td><td>Bullish reversal at bottoms</td></tr>
  <tr><td><strong>Evening Star</strong></td><td>Large bullish → small indecision → large bearish</td><td>Bearish reversal at tops</td></tr>
  <tr><td><strong>Tweezer Tops/Bottoms</strong></td><td>Two candles with equal highs or lows</td><td>Rejection at key levels</td></tr>
  <tr><td><strong>Three White Soldiers</strong></td><td>Three consecutive bullish candles, each closing higher</td><td>Strong bullish momentum</td></tr>
  <tr><td><strong>Three Black Crows</strong></td><td>Three consecutive bearish candles, each closing lower</td><td>Strong bearish momentum</td></tr>
</table>
<h3>The Bullish Engulfing — Deep Dive</h3>
<p>The <strong>Bullish Engulfing</strong> is one of the most powerful single-setup reversal signals:</p>
<ol>
  <li>You're in a downtrend</li>
  <li>A bearish (red) candle forms</li>
  <li>The next candle opens at or below the previous close</li>
  <li>It closes above the previous candle's open, completely engulfing it</li>
  <li>This shows sellers were overwhelmed by buyers</li>
</ol>
<div class="callout">
  <div class="callout-title">📌 Context Rule</div>
  Engulfing patterns at key support/resistance, after a significant move, with increasing volume = high probability. The same pattern in the middle of a range = low probability.
</div>`
          }
        ]
      },
      {
        title: 'Module 2: Chart Patterns',
        lessons: [
          {
            id: 'i2-1',
            title: 'Classic Chart Patterns',
            duration: '14 min',
            content: `
<h3>Chart Patterns — Price Memory in Visual Form</h3>
<p>Chart patterns are recurring formations in price that statistically tend to resolve in predictable directions. They represent the tug-of-war between buyers and sellers playing out over time.</p>
<h3>Continuation Patterns</h3>
<p>These suggest the prior trend will continue after a brief consolidation:</p>
<table class="data-table">
  <tr><th>Pattern</th><th>Shape</th><th>Signal</th></tr>
  <tr><td><strong>Bull/Bear Flag</strong></td><td>Sharp move → parallel channel retracement</td><td>Continuation in trend direction</td></tr>
  <tr><td><strong>Pennant</strong></td><td>Sharp move → symmetrical triangle consolidation</td><td>Breakout continuation</td></tr>
  <tr><td><strong>Ascending/Descending Triangle</strong></td><td>Flat level + converging slope</td><td>Breakout in trend direction</td></tr>
  <tr><td><strong>Rectangle</strong></td><td>Price bouncing between two parallel horizontal lines</td><td>Breakout expected eventually</td></tr>
</table>
<h3>Reversal Patterns</h3>
<p>These suggest the trend is ending and reversing:</p>
<table class="data-table">
  <tr><th>Pattern</th><th>Description</th><th>Signal</th></tr>
  <tr><td><strong>Head & Shoulders</strong></td><td>Three peaks, middle highest, neckline support</td><td>Bearish reversal (very reliable)</td></tr>
  <tr><td><strong>Inverse H&S</strong></td><td>Three troughs, middle lowest</td><td>Bullish reversal</td></tr>
  <tr><td><strong>Double Top</strong></td><td>Two equal highs, support breaks at neckline</td><td>Bearish reversal</td></tr>
  <tr><td><strong>Double Bottom</strong></td><td>Two equal lows, resistance breaks at neckline</td><td>Bullish reversal</td></tr>
  <tr><td><strong>Triple Top/Bottom</strong></td><td>Three tests of same level then breaks opposite</td><td>Stronger reversal signal</td></tr>
</table>
<div class="diagram-box">
<svg viewBox="0 0 700 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a head and shoulders reversal chart pattern with neckline and price target">
<polyline points="40,200 120,110 210,186 300,50 390,190 480,115 560,205 650,262" class="price"/>
<line x1="210" y1="188" x2="480" y2="188" class="neck"/>
<line x1="480" y1="188" x2="650" y2="188" class="neck" stroke="var(--muted)"/>
<text x="120" y="95" text-anchor="middle" class="capbold">Left Shoulder</text>
<text x="300" y="35" text-anchor="middle" class="capbold" fill="var(--gold)">Head</text>
<text x="480" y="100" text-anchor="middle" class="capbold">Right Shoulder</text>
<text x="330" y="205" text-anchor="middle" class="cap" fill="var(--negative)">Neckline</text>
<line x1="300" y1="50" x2="300" y2="188" class="measure"/>
<line x1="560" y1="205" x2="560" y2="262" class="measure"/>
<text x="620" y="245" text-anchor="middle" class="cap" fill="var(--gold)" font-size="11">Target =</text>
<text x="620" y="258" text-anchor="middle" class="cap" fill="var(--gold)" font-size="11">head height</text>
<text x="560" y="20" text-anchor="middle" class="cap" fill="var(--negative)" font-size="11">Breakdown ↓</text>
</svg>
<div class="diagram-caption">Three peaks — left shoulder, a higher head, then a matching right shoulder — with a neckline joining the two troughs. A close below the neckline confirms the reversal; the target projects the head's height below the neckline.</div>
</div>
<h3>Head & Shoulders — Complete Trade Setup</h3>
<ol>
  <li>Identify the three peaks (left shoulder, head, right shoulder)</li>
  <li>Draw the <strong>neckline</strong> connecting the two troughs between the shoulders and head</li>
  <li>Wait for price to break and <strong>close below the neckline</strong></li>
  <li>Enter short on retest of the neckline from below</li>
  <li>Target: project the height of the head below the neckline</li>
  <li>Stop Loss: above the right shoulder</li>
</ol>
<h3>Measuring Targets with Patterns</h3>
<div class="formula-box">Pattern Target = Breakout Level ± Pattern Height<br><br>Example: Rectangle between 1.0800 – 1.0900 (100 pip range)<br>Bullish breakout above 1.0900 → Target: 1.0900 + 100 pips = 1.1000</div>`
          }
        ]
      },
      {
        title: 'Module 3: Fibonacci & Confluences',
        lessons: [
          {
            id: 'i3-1',
            title: 'Fibonacci Retracement & Extension',
            duration: '13 min',
            content: `
<h3>The Golden Ratio in Markets</h3>
<p>Leonardo Fibonacci discovered a mathematical sequence (1, 1, 2, 3, 5, 8, 13...) where each number is the sum of the two preceding ones. The ratios between these numbers appear repeatedly in nature — and remarkably, in financial markets too.</p>
<h3>Key Fibonacci Levels</h3>
<table class="data-table">
  <tr><th>Level</th><th>Type</th><th>Significance</th></tr>
  <tr><td>23.6%</td><td>Retracement</td><td>Shallow pullback. Often seen in very strong trends.</td></tr>
  <tr><td>38.2%</td><td>Retracement</td><td>Common pullback in strong trends</td></tr>
  <tr><td><strong>50%</strong></td><td>Retracement</td><td>Not a true Fibonacci but psychologically powerful</td></tr>
  <tr><td><strong>61.8%</strong></td><td>Retracement</td><td>The "Golden Ratio". Most powerful retracement level.</td></tr>
  <tr><td>78.6%</td><td>Retracement</td><td>Deep retracement. Often last line before trend change.</td></tr>
  <tr><td>127.2%</td><td>Extension</td><td>First common profit target beyond swing high</td></tr>
  <tr><td>161.8%</td><td>Extension</td><td>The Golden Extension. Major profit target.</td></tr>
</table>
<h3>How to Draw Fibonacci Retracements</h3>
<ol>
  <li>Identify a <strong>clean swing move</strong> (swing low to swing high for uptrend)</li>
  <li>Attach the Fibonacci tool from the <strong>swing low to the swing high</strong></li>
  <li>The tool automatically draws the retracement levels between those two points</li>
  <li>Watch for price to pull back to the 38.2%, 50%, or 61.8% levels</li>
  <li>Look for a <strong>confluence</strong> — does another indicator or S/R level align with that Fibonacci level?</li>
</ol>
<div class="diagram-box">
<svg viewBox="0 0 660 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of Fibonacci retracement levels from a swing low to swing high with the golden zone highlighted">
<line x1="120" y1="270" x2="120" y2="40" stroke="var(--muted)" stroke-width="2"/>
<rect x="120" y="188" width="440" height="42" fill="var(--gold)" opacity="0.18"/>
<g class="fibline">
<line x1="120" y1="40" x2="560" y2="40"/>
<line x1="120" y1="94" x2="560" y2="94"/>
<line x1="120" y1="128" x2="560" y2="128"/>
<line x1="120" y1="155" x2="560" y2="155"/>
<line x1="120" y1="188" x2="560" y2="188"/>
<line x1="120" y1="230" x2="560" y2="230"/>
<line x1="120" y1="270" x2="560" y2="270"/>
</g>
<g class="lbl">
<text x="110" y="44" text-anchor="end">0.0%</text>
<text x="110" y="98" text-anchor="end">23.6%</text>
<text x="110" y="132" text-anchor="end">38.2%</text>
<text x="110" y="159" text-anchor="end">50%</text>
<text x="110" y="192" text-anchor="end">61.8%</text>
<text x="110" y="234" text-anchor="end">78.6%</text>
<text x="110" y="274" text-anchor="end">100%</text>
</g>
<text x="340" y="212" text-anchor="middle" font-size="12" font-weight="700" fill="var(--gold)" class="lbl">Golden Zone (OTE)</text>
<text x="30" y="34" font-size="11" fill="var(--positive)" class="lbl">Swing High</text>
<text x="30" y="285" font-size="11" fill="var(--negative)" class="lbl">Swing Low</text>
<polyline points="120,270 250,45 340,200 560,50" class="price"/>
</svg>
<div class="diagram-caption">After a swing from low to high, price often retraces into the 61.8%–78.6% "Golden Zone" before resuming the original trend.</div>
</div>
<h3>The Golden Zone</h3>
<div class="callout">
  <div class="callout-title">⭐ The Premium Zone</div>
  The area between the <strong>61.8% and 78.6%</strong> retracement is called the "Golden Zone" or "OTE" (Optimal Trade Entry). This is where institutional traders often place their buy/sell orders in a trending market.
</div>
<h3>Confluence — The Secret Weapon</h3>
<p><strong>Confluence</strong> is when multiple independent signals align at the same price level. A Fibonacci 61.8% level alone is noteworthy. But if that same level is also:</p>
<ul>
  <li>A previous support/resistance zone</li>
  <li>Where a moving average is sitting</li>
  <li>A round number (e.g. 1.0850)</li>
  <li>Inside the London or NY session</li>
</ul>
<p>...then the probability of a reaction at that level increases significantly. <strong>Trade the confluences, not isolated signals.</strong>`
          }
        ]
      },
      {
        title: 'Module 4: Advanced Risk Management',
        lessons: [
          {
            id: 'i4-1',
            title: 'Position Sizing & Portfolio Risk',
            duration: '13 min',
            content: `
<div class="quick-take">
  <div class="quick-take-label"><i class="fas fa-bolt"></i> Quick Take</div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Position size is math, not guesswork — it comes from account risk ÷ stop distance.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Correlated pairs (EUR/USD + GBP/USD) act like <strong>one trade</strong>, not two — size accordingly.</span></div>
  <div class="quick-take-row"><i class="fas fa-check"></i><span>Set a hard daily, weekly, and max-drawdown stop before you ever need one.</span></div>
</div>
<h3>The Position Sizing Formula</h3>
<p>Position sizing is not guesswork. It is a precise calculation that determines exactly how many lots to trade based on your account size, risk percentage, and stop loss distance.</p>
<div class="formula-box">Position Size = Account Risk ÷ (Stop Loss in Pips × Pip Value)<br><br>Example:<br>Account: $5,000 | Risk: 1% = $50<br>Stop Loss: 25 pips | Pip value (mini lot): $1/pip<br>Position Size = $50 ÷ (25 × $1) = 2 mini lots</div>
<h3>The Kelly Criterion</h3>
<p>A mathematical formula used by professional bettors and traders to determine optimal bet sizing based on edge and win rate:</p>
<div class="formula-box">Kelly % = Win Rate − (Loss Rate ÷ Win/Loss Ratio)<br><br>Example: Win rate 55%, avg win = avg loss<br>Kelly = 0.55 − (0.45/1) = 10% of account<br>Many traders use "Half Kelly" = 5% for safety</div>
<h3>Correlation Risk</h3>
<p>This is a critical and often missed concept: <strong>currency pairs are correlated</strong>. If you have positions open in EUR/USD, GBP/USD, and AUD/USD simultaneously, you are not in three separate trades — you're effectively three times long the USD. They will all move in the same direction when USD moves.</p>
<table class="data-table">
  <tr><th>Pairs</th><th>Correlation</th><th>Meaning</th></tr>
  <tr><td>EUR/USD & GBP/USD</td><td>High Positive (~0.85)</td><td>Move in same direction</td></tr>
  <tr><td>EUR/USD & USD/CHF</td><td>High Negative (~-0.90)</td><td>Move in opposite directions</td></tr>
  <tr><td>AUD/USD & NZD/USD</td><td>High Positive (~0.80)</td><td>Move in same direction</td></tr>
</table>
<div class="callout red">
  <div class="callout-title">⚠️ Don't Double Your Risk Unknowingly</div>
  Trading two highly correlated pairs doubles your exposure. If you risk 1% on EUR/USD and 1% on GBP/USD, you effectively have 2% risk on USD. Adjust position sizes accordingly.
</div>
<h3>Maximum Drawdown Rules</h3>
<p>Set hard rules for yourself:</p>
<ul>
  <li><strong>Daily loss limit</strong> — If you lose X% in a day, stop trading for the day (e.g. 3%)</li>
  <li><strong>Weekly loss limit</strong> — If you lose X% in a week, step back and review (e.g. 5%)</li>
  <li><strong>Maximum drawdown</strong> — If your account drops X% from peak, reduce size or stop (e.g. 10%)</li>
</ul>
<div class="callout green">
  <div class="callout-title">🏆 Professional Standard</div>
  Institutional traders are often fired if their portfolio draws down more than 10–15% from peak. Apply the same discipline to yourself.
</div>`
          }
        ]
      },
      {
        title: 'Module 5: Trading Strategies',
        lessons: [
          {
            id: 'i5-1',
            title: 'Common Trading Strategies Overview',
            duration: '12 min',
            content: `
<h3>Finding Your Style</h3>
<p>There is no single "best" trading strategy. The best strategy is one you can execute consistently, that fits your personality, your schedule, and your risk tolerance.</p>
<h3>The Major Trading Styles</h3>
<table class="data-table">
  <tr><th>Style</th><th>Timeframe</th><th>Hold Time</th><th>Trades/Day</th><th>Best For</th></tr>
  <tr><td><strong>Scalping</strong></td><td>M1–M5</td><td>Seconds–minutes</td><td>20–100+</td><td>Full-time, fast-decision traders</td></tr>
  <tr><td><strong>Day Trading</strong></td><td>M15–H1</td><td>Minutes–hours</td><td>2–10</td><td>Part-time with dedicated sessions</td></tr>
  <tr><td><strong>Swing Trading</strong></td><td>H4–D1</td><td>Days–weeks</td><td>1–5/week</td><td>Busy professionals, patience required</td></tr>
  <tr><td><strong>Position Trading</strong></td><td>D1–W1</td><td>Weeks–months</td><td>1–5/month</td><td>Fundamentally driven, macro view</td></tr>
</table>
<div class="diagram-box">
<svg viewBox="0 0 700 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram comparing the typical hold time of scalping, day trading, swing trading and position trading on a horizontal scale from seconds to months">
<line x1="40" y1="100" x2="660" y2="100" stroke="var(--border-strong)"/>
<text x="40" y="185" class="ts-sub">Seconds</text>
<text x="660" y="185" text-anchor="end" class="ts-sub">Months</text>
<rect x="40" y="90" width="70" height="20" rx="4" fill="var(--negative)" opacity="0.8"/>
<text x="75" y="70" text-anchor="middle" class="ts-lbl" font-weight="700">Scalping</text>
<rect x="150" y="90" width="140" height="20" rx="4" fill="var(--accent-light)" opacity="0.85"/>
<text x="220" y="70" text-anchor="middle" class="ts-lbl" font-weight="700">Day Trading</text>
<rect x="330" y="90" width="180" height="20" rx="4" fill="var(--gold)" opacity="0.9"/>
<text x="420" y="70" text-anchor="middle" class="ts-lbl" font-weight="700">Swing Trading</text>
<rect x="550" y="90" width="110" height="20" rx="4" fill="var(--positive)" opacity="0.85"/>
<text x="605" y="70" text-anchor="middle" class="ts-lbl" font-weight="700">Position</text>
</svg>
<div class="diagram-caption">The further right on this scale, the longer each trade takes to play out — and the less screen time it demands. Pick the style that matches how much time you actually have.</div>
</div>
<h3>Strategy 1: Trend Following</h3>
<p>Entry on pullbacks in the trend direction. Use moving averages for direction + Fibonacci or S/R for entries. High win rate in strong trending markets, poor performance in ranges.</p>
<h3>Strategy 2: Breakout Trading</h3>
<p>Enter when price breaks out of a consolidation zone (range, triangle, flag). Place stop below the breakout level. Target is the measured move. Requires patience to wait for genuine breakouts vs fakeouts.</p>
<h3>Strategy 3: Reversal Trading</h3>
<p>Counter-trend entries at extreme levels. Uses candlestick patterns + overbought/oversold indicators + key S/R. Higher risk, very high reward when correct. Not recommended for beginners.</p>
<h3>Strategy 4: Range Trading</h3>
<p>Buy at support, sell at resistance within a defined range. Works well in low-volatility, sideways markets. Stop below support (for longs) or above resistance (for shorts). Exit near the opposite boundary.</p>
<h3>The Importance of Backtesting</h3>
<div class="callout">
  <div class="callout-title">📊 Before You Risk Real Money</div>
  <strong>Backtest</strong> your strategy on at least 100 historical trades. What is the win rate? Average RRR? Maximum drawdown? Only deploy a strategy you've verified statistically.
</div>`
          },
          {
            id: 'i5-2',
            title: 'Supply & Demand Zones',
            duration: '13 min',
            content: `
<h3>Supply & Demand: The Raw Version of S/R</h3>
<p><strong>Supply and Demand (S&D)</strong> trading is a more institutional approach to support and resistance. Instead of looking at where price bounced, you look at where <em>large orders were placed</em> that caused big moves.</p>
<h3>The Core Logic</h3>
<p>When price makes a sharp, explosive move away from a zone, it means large institutional orders were placed there. When price returns to that zone, those unfilled orders activate again, causing another reaction.</p>
<div class="definition-box">
  <div class="def-term">Demand Zone</div>
  <div class="def-text">A price area where institutional buyers placed large orders, causing a strong bullish move away. When price returns here, expect buying again.</div>
</div>
<div class="definition-box">
  <div class="def-term">Supply Zone</div>
  <div class="def-text">A price area where institutional sellers placed large orders, causing a strong bearish move away. When price returns here, expect selling again.</div>
</div>
<div class="diagram-box">
<svg viewBox="0 0 700 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a drop-base-rally demand zone, where price drops, consolidates in a base, then rallies explosively away, and later returns to that base for a reaction">
<rect x="180" y="150" width="90" height="40" fill="var(--positive)" opacity="0.15"/>
<polyline points="40,60 180,150 270,160 480,40" class="sd-price"/>
<polyline points="480,40 650,155" class="sd-price" opacity="0.55" stroke-dasharray="5,4"/>
<text x="225" y="215" text-anchor="middle" class="sd-lbl" font-weight="700">The Base</text>
<text x="225" y="232" text-anchor="middle" class="sd-lbl" fill="var(--muted)" font-size="11">consolidation before the move</text>
<text x="100" y="45" text-anchor="middle" class="sd-lbl" fill="var(--negative)">Drop</text>
<text x="380" y="35" text-anchor="middle" class="sd-lbl" fill="var(--positive)" font-weight="700">Explosive Rally</text>
<text x="610" y="145" text-anchor="middle" class="sd-lbl" fill="var(--gold)" font-weight="700">Price returns</text>
<text x="610" y="160" text-anchor="middle" class="sd-lbl" fill="var(--gold)">to react again</text>
</svg>
<div class="diagram-caption">Drop-Base-Rally: price falls, pauses in a tight base (unfilled buy orders sit here), then rallies away explosively. When price later returns to that base, it's a demand zone likely to react again.</div>
</div>
<h3>How to Identify Zones</h3>
<p>Look for the <strong>base</strong> — the consolidation area just before the explosive move. That base is your zone.</p>
<ul>
  <li><strong>Rally-Base-Drop (RBD)</strong> = Supply zone (price rose, paused, then dropped explosively)</li>
  <li><strong>Drop-Base-Rally (DBR)</strong> = Demand zone (price fell, paused, then rose explosively)</li>
  <li><strong>Rally-Base-Rally (RBR)</strong> = Continuation demand zone within an uptrend</li>
  <li><strong>Drop-Base-Drop (DBD)</strong> = Continuation supply zone within a downtrend</li>
</ul>
<h3>Zone Grading — Which Zones Are Strongest?</h3>
<ul>
  <li>The <strong>bigger the explosive move away</strong>, the stronger the zone</li>
  <li>Zones that have <strong>never been retested</strong> are "fresh" and often most powerful</li>
  <li>Zones from <strong>higher timeframes</strong> (Daily, H4) are more significant</li>
  <li>The <strong>fewer times it's been retested</strong>, the stronger (each test uses up orders)</li>
</ul>`
          }
        ]
      },
      {
        title: 'Module 6: Building a Trading System',
        lessons: [
          {
            id: 'i6-1',
            title: 'Creating Your Personal Trading Plan',
            duration: '11 min',
            content: `
<h3>Your Trading Plan Template</h3>
<p>A professional trading plan is not a "strategy" — it's an entire operating manual for how you trade. Here is a complete template to fill in:</p>
<div class="callout">
  <div class="callout-title">📋 Trading Plan Components</div>
  <strong>1. Market & Timeframes</strong><br>Which pairs? Which timeframes for analysis vs entry?<br><br>
  <strong>2. Session</strong><br>Which hours will you trade? (London? NY? Overlap?)<br><br>
  <strong>3. Pre-Market Routine</strong><br>What do you check before you trade? (Economic calendar, HTF levels, key zones)<br><br>
  <strong>4. Entry Criteria</strong><br>What MUST be present before you enter? (Trend + S/R + Confirmation candle = entry)<br><br>
  <strong>5. Entry Trigger</strong><br>Exactly what candle, pattern, or signal triggers entry?<br><br>
  <strong>6. Stop Loss Rule</strong><br>Where does your stop always go? How do you calculate it?<br><br>
  <strong>7. Take Profit Rule</strong><br>Where is your target? Fixed RRR? Structure? Multiple partials?<br><br>
  <strong>8. Position Sizing Formula</strong><br>Exactly how do you calculate lot size each time?<br><br>
  <strong>9. Risk Rules</strong><br>Max risk per trade? Daily loss limit? Weekly stop?<br><br>
  <strong>10. Review Process</strong><br>How often do you review your journal? What do you look for?
</div>
<h3>The Edge Statement</h3>
<p>Every trading plan should include an "edge statement" — a clear, one-paragraph description of exactly what advantage you have over random chance:</p>
<div class="callout cyan">
  <div class="callout-title">Example Edge Statement</div>
  "I trade pullbacks in established H4 uptrends, entering at the 50–61.8% Fibonacci retracement zone when it coincides with a horizontal support level, confirmed by a bullish engulfing candle on the H1. My average RRR is 1:2.5 with a 47% win rate, giving a positive expectancy of +0.45R per trade over 200 backtested trades."
</div>
<h3>Consistency Over Perfection</h3>
<p>The goal is not to have the perfect plan. The goal is to have a plan you follow consistently, then refine over time. A mediocre plan followed perfectly beats a perfect plan followed randomly every single time.`
          }
        ]
      }
    ]
  },

  expert: {
    name: 'Expert Track',
    color: 'var(--warn)',
    badge: '🧠 Expert',
    badgeColor: 'var(--warn)',
    modules: [
      {
        title: 'Module 1: Smart Money Concepts (SMC)',
        lessons: [
          {
            id: 'e1-1',
            title: 'Introduction to Smart Money Concepts',
            duration: '14 min',
            content: `
<h3>What is "Smart Money"?</h3>
<p><strong>Smart Money</strong> refers to large institutional players — banks, hedge funds, central banks, and large proprietary trading firms — who move the market. Retail traders are the "dumb money." Smart Money Concepts (SMC) is a framework for reading institutional footprints in price action.</p>
<div class="callout">
  <div class="callout-title">💭 The Uncomfortable Reality</div>
  The forex market is not a random walk. Institutional traders actively <em>hunt</em> retail trader stop losses and manipulate price to fill large orders. Understanding this transforms how you read charts.
</div>
<h3>The Institutional Model</h3>
<p>Institutions cannot simply "buy" or "sell" millions of dollars of currency at a single price — there isn't enough liquidity. They must:</p>
<ol>
  <li><strong>Build positions</strong> — Accumulate orders over time, often disguised as ranging/choppy price action</li>
  <li><strong>Manipulate price</strong> — Drive price to a level where enough retail traders have stops or orders to fill against</li>
  <li><strong>Move price</strong> — The actual directional move after accumulation</li>
  <li><strong>Distribute</strong> — Unload positions at the destination</li>
</ol>
<h3>ICT — Inner Circle Trader</h3>
<p>Michael Huddleston, known as ICT, is the main proponent of SMC methodology. His framework includes concepts now used by a significant portion of serious retail traders globally. Many of the concepts in this module derive from or are inspired by his work.</p>
<div class="callout cyan">
  <div class="callout-title">🧭 Stay Objective</div>
  SMC/ICT is a popular <em>interpretive framework</em> for reading price action, not a peer-reviewed or empirically proven system — no independent academic study has confirmed that institutions deliberately "hunt" retail stops in the way this methodology describes. Treat every concept in this module as a hypothesis to test on your own charts, not as established fact. Many profitable traders never touch SMC at all and rely purely on the technical analysis tools from the Intermediate Track.
</div>
<h3>The SMC Vocabulary</h3>
<ul>
  <li><strong>Liquidity</strong> — Where stop losses cluster. This is what institutions hunt.</li>
  <li><strong>Order Block (OB)</strong> — The last opposing candle before a large move. Where institutions entered.</li>
  <li><strong>Fair Value Gap (FVG)</strong> — An imbalance in price, a gap that markets are drawn to fill.</li>
  <li><strong>Break of Structure (BOS)</strong> — Confirmation that smart money has committed to a direction.</li>
  <li><strong>Change of Character (CHoCH)</strong> — The first sign of a potential trend reversal.</li>
  <li><strong>Premium/Discount Zones</strong> — The upper 50% of a price range is "premium" (expensive to buy). Lower 50% is "discount" (cheap to buy). Smart money sells at premium, buys at discount.</li>
</ul>`
          },
          {
            id: 'e1-2',
            title: 'Liquidity: The Fuel of the Market',
            duration: '15 min',
            content: `
<h3>Understanding Liquidity</h3>
<p>In SMC, <strong>liquidity</strong> refers to the concentration of stop-loss orders sitting in the market. Where retail traders place their stops, that's where institutional players need to trigger price to fill their large orders.</p>
<h3>Where Does Liquidity Pool?</h3>
<ul>
  <li><strong>Above swing highs</strong> — Retail sellers place stop losses above recent highs. When price sweeps above a swing high and reverses, it's often a "liquidity grab."</li>
  <li><strong>Below swing lows</strong> — Retail buyers place stops below recent lows. A dip below a swing low that quickly recovers = stop hunt.</li>
  <li><strong>Equal highs / equal lows</strong> — When price creates two or more equal tops or bottoms, stop orders accumulate heavily at these levels. Institutions deliberately target these.</li>
  <li><strong>Trendline-based stops</strong> — Many traders place stops just beyond trendlines</li>
  <li><strong>Round numbers</strong> — Enormous stop concentration at 1.1000, 1.0500, 150.00, etc.</li>
</ul>
<h3>Buy-Side vs Sell-Side Liquidity</h3>
<div class="definition-box">
  <div class="def-term">Buy-Side Liquidity (BSL)</div>
  <div class="def-text">Stop losses of short sellers sitting ABOVE swing highs and equal highs. When swept, it creates a sudden spike upward. Often the end of a bullish push.</div>
</div>
<div class="definition-box">
  <div class="def-term">Sell-Side Liquidity (SSL)</div>
  <div class="def-text">Stop losses of long buyers sitting BELOW swing lows and equal lows. When swept, it creates a sudden spike downward. Often the end of a bearish push.</div>
</div>
<h3>The Liquidity Hunt (Stop Hunt) Pattern</h3>
<div class="diagram-box">
<svg viewBox="0 0 700 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a liquidity sweep where price pokes above equal highs to trigger stop losses, then reverses sharply lower">
<line x1="60" y1="90" x2="600" y2="90" stroke="var(--negative)" stroke-dasharray="5,4"/>
<text x="595" y="94" text-anchor="end" class="lq-lbl" fill="var(--negative)">Equal highs (BSL pool)</text>
<polyline points="40,160 150,95 260,92 340,60 420,150 560,200" class="lq-price"/>
<circle cx="340" cy="60" r="5" fill="var(--negative)"/>
<text x="340" y="42" text-anchor="middle" class="lq-lbl" fill="var(--negative)" font-weight="700">① Sweep — stops triggered</text>
<text x="450" y="170" text-anchor="middle" class="lq-lbl" fill="var(--positive)" font-weight="700">② Sharp reversal down</text>
</svg>
<div class="diagram-caption">Price pokes just above the equal highs — triggering the stop losses (and breakout buys) resting there — then reverses hard. The sweep supplied the liquidity an institution needed to sell into.</div>
</div>
<ol>
  <li>Price approaches a key swing high (where BSL pools)</li>
  <li>Price makes a slight new high — stops are triggered (appearing bullish to retail)</li>
  <li>Price immediately reverses — the institution has filled their sell order using the buy-side liquidity</li>
  <li>Price moves lower decisively</li>
</ol>
<div class="callout">
  <div class="callout-title">⚡ The Trap</div>
  This is why many retail traders get stopped out just before a big move in their direction. Their stop was the liquidity that an institution needed to enter.
</div>
<h3>Reading Liquidity Levels on Your Chart</h3>
<p>Mark all equal highs, equal lows, prominent swing highs, and swing lows. These are your liquidity maps. Before any significant move, price will almost always sweep at least one significant liquidity level.`
          },
          {
            id: 'e1-3',
            title: 'Order Blocks (OBs)',
            duration: '14 min',
            content: `
<h3>What is an Order Block?</h3>
<p>An <strong>Order Block (OB)</strong> is the last bearish (or bullish) candle before a significant impulse move in the opposite direction. It represents the area where institutional traders placed their orders — and they are likely to add more orders when price returns there.</p>
<div class="definition-box">
  <div class="def-term">Bullish Order Block</div>
  <div class="def-text">The last <em>bearish</em> (red) candle before a strong bullish impulse move. When price retraces to this candle's body, expect buying to resume.</div>
</div>
<div class="definition-box">
  <div class="def-term">Bearish Order Block</div>
  <div class="def-text">The last <em>bullish</em> (green) candle before a strong bearish impulse move. When price retraces to this candle's body, expect selling to resume.</div>
</div>
<div class="diagram-box">
<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a bullish order block, showing the last down candle before a strong upward impulse move">
<rect x="50" y="140" width="26" height="40" fill="var(--negative)" opacity="0.6"/>
<line x1="63" y1="130" x2="63" y2="190" class="wick"/>
<rect x="140" y="130" width="26" height="55" fill="var(--negative)" rx="1"/>
<line x1="153" y1="118" x2="153" y2="195" class="wick"/>
<rect x="130" y="118" width="46" height="80" fill="none" stroke="var(--gold)" stroke-width="2" stroke-dasharray="5,3" rx="3"/>
<text x="153" y="215" text-anchor="middle" class="capbold" fill="var(--gold)">Order Block</text>
<text x="153" y="228" text-anchor="middle" class="lbl" font-size="10">(last down candle)</text>
<rect x="230" y="70" width="26" height="100" fill="var(--positive)" rx="1"/>
<line x1="243" y1="55" x2="243" y2="180" class="wick"/>
<rect x="320" y="30" width="26" height="120" fill="var(--positive)" rx="1"/>
<line x1="333" y1="18" x2="333" y2="160" class="wick"/>
<rect x="410" y="10" width="26" height="90" fill="var(--positive)" rx="1"/>
<line x1="423" y1="0" x2="423" y2="115" class="wick"/>
<path d="M200,205 Q320,240 450,60" stroke="var(--gold)" stroke-width="1.5" fill="none" marker-end="url(#arrow)"/>
<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--gold)"/></marker></defs>
<text x="330" y="255" text-anchor="middle" class="capbold" fill="var(--positive)">Impulse move away →</text>
<text x="530" y="150" class="lbl">Price later</text>
<text x="530" y="165" class="lbl">returns to</text>
<text x="530" y="180" class="lbl">retest the OB</text>
<line x1="480" y1="100" x2="530" y2="140" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3,3"/>
</svg>
<div class="diagram-caption">The bullish Order Block is the final bearish candle right before price launches into a strong, decisive move higher.</div>
</div>
<h3>Why the Opposite Candle?</h3>
<p>Institutions don't place buy orders in a bullish candle (everyone can see that). They hide their buying inside the last bearish candle — absorbing selling pressure before launching the move. That's why the last bearish candle before a big rally IS the institutional entry point.</p>
<h3>Identifying High-Quality Order Blocks</h3>
<ul>
  <li>Followed by a <strong>strong impulse</strong> — the move away should be decisive, multiple candles</li>
  <li><strong>Fresh / untested</strong> — OBs that have never been retested are stronger</li>
  <li>From a <strong>higher timeframe</strong> — D1 OBs are more powerful than M5 OBs</li>
  <li>Located in a <strong>discount zone</strong> (for bullish OBs) — you want to buy cheap, not expensive</li>
  <li>Has a <strong>Fair Value Gap</strong> associated with it (covered next)</li>
</ul>
<h3>Trading the OB Retest</h3>
<ol>
  <li>Identify a strong move away from a zone</li>
  <li>Find the last opposing candle before that move (the OB)</li>
  <li>Wait for price to retrace back to the OB</li>
  <li>Look for a reaction / confirmation candle at the OB</li>
  <li>Enter with stop below/above the OB</li>
  <li>Target the next liquidity pool</li>
</ol>
<div class="callout red">
  <div class="callout-title">⚠️ OB Mitigation</div>
  An Order Block is "mitigated" (used up) when price trades through it without reversing. A mitigated OB is no longer a valid trading zone.
</div>`
          }
        ]
      },
      {
        title: 'Module 2: ICT Concepts',
        lessons: [
          {
            id: 'e2-1',
            title: 'Fair Value Gaps (FVGs) & Imbalances',
            duration: '13 min',
            content: `
<h3>What is a Fair Value Gap?</h3>
<p>A <strong>Fair Value Gap (FVG)</strong> — also known as an imbalance or inefficiency — occurs when price moves so rapidly in one direction that the market skips over an area, leaving a "gap" of untraded price. Markets are drawn to fill these gaps.</p>
<h3>The Three-Candle Structure</h3>
<p>An FVG is identified by three candles:</p>
<div class="formula-box">Candle 1 → Candle 2 (large impulse) → Candle 3<br><br>Bullish FVG: Gap between Candle 1's HIGH and Candle 3's LOW<br>Bearish FVG: Gap between Candle 1's LOW and Candle 3's HIGH</div>
<p>For a <strong>Bullish FVG</strong>: Candle 2 moves up so aggressively that the high of Candle 1 doesn't overlap with the low of Candle 3. That gap between them is the FVG.</p>
<div class="diagram-box">
<svg viewBox="0 0 500 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of a bullish fair value gap formed by three candles, with the gap between candle one's high and candle three's low highlighted">
<rect x="90" y="150" width="60" height="55" fill="var(--positive)" opacity="0.85"/>
<line x1="120" y1="140" x2="120" y2="215" class="fvg-wick"/>
<rect x="220" y="60" width="60" height="110" fill="var(--positive)"/>
<line x1="250" y1="45" x2="250" y2="180" class="fvg-wick"/>
<rect x="350" y="40" width="60" height="55" fill="var(--positive)" opacity="0.85"/>
<line x1="380" y1="30" x2="380" y2="105" class="fvg-wick"/>
<rect x="90" y="95" width="320" height="55" fill="var(--gold)" opacity="0.18"/>
<line x1="90" y1="95" x2="410" y2="95" stroke="var(--gold)" stroke-dasharray="4,3"/>
<line x1="90" y1="150" x2="410" y2="150" stroke="var(--gold)" stroke-dasharray="4,3"/>
<text x="250" y="88" text-anchor="middle" class="fvg-lbl" fill="var(--gold)" font-weight="700">Fair Value Gap</text>
<text x="120" y="225" text-anchor="middle" class="fvg-lbl">Candle 1</text>
<text x="250" y="225" text-anchor="middle" class="fvg-lbl">Candle 2 (impulse)</text>
<text x="380" y="225" text-anchor="middle" class="fvg-lbl">Candle 3</text>
</svg>
<div class="diagram-caption">Candle 2's impulsive move leaves a gap between Candle 1's high and Candle 3's low — price never traded that zone. The market often revisits it to "fill" the imbalance before continuing.</div>
</div>
<h3>Why Do Markets Fill FVGs?</h3>
<p>When price moves rapidly, it leaves behind unfilled orders from market participants who couldn't react fast enough. These orders remain pending in that price zone. When price returns, those orders fill, creating the appearance of price being "drawn" to the FVG.</p>
<h3>Trading FVGs</h3>
<ul>
  <li><strong>Bullish FVG</strong> — Forms during a strong upward move. Price often retraces to fill the gap before continuing higher. Buy when price enters the FVG, stop below it.</li>
  <li><strong>Bearish FVG</strong> — Forms during a strong downward move. Price retraces to fill it before continuing lower. Sell when price enters the FVG, stop above it.</li>
</ul>
<h3>FVG Quality Factors</h3>
<ul>
  <li>Larger gap = stronger imbalance = stronger magnet</li>
  <li>Higher timeframe FVGs pull price more reliably</li>
  <li>FVG that coincides with an Order Block = very high probability zone</li>
  <li>"Consequent Encroachment" — 50% of the FVG is the key reaction level</li>
</ul>
<div class="callout cyan">
  <div class="callout-title">💡 FVG + OB Confluence</div>
  When a Fair Value Gap sits inside or overlaps with an Order Block, this is one of the highest-probability trade setups in ICT methodology. The two concepts together represent a premium entry zone.
</div>`
          },
          {
            id: 'e2-2',
            title: 'Market Structure Shifts & The Killzones',
            duration: '12 min',
            content: `
<h3>Refined Market Structure</h3>
<p>In ICT/SMC, market structure analysis goes deeper than basic higher highs and higher lows. We look specifically for <strong>inducement</strong> before the real move.</p>
<h3>Inducement</h3>
<p><strong>Inducement</strong> is a false swing high or low created to collect liquidity before the real move. Smart money creates a small structure break in one direction to trap retail traders, then moves decisively in the opposite direction.</p>
<h3>The Killzones</h3>
<p>ICT defines specific high-probability time windows called <strong>Killzones</strong>, when institutional trading is most active:</p>
<table class="data-table">
  <tr><th>Killzone</th><th>Time (UTC)</th><th>EAT (UTC+3)</th><th>Focus Pairs</th></tr>
  <tr><td><strong>Asian Killzone</strong></td><td>20:00–00:00</td><td>23:00–03:00</td><td>AUD/USD, NZD/USD, USD/JPY</td></tr>
  <tr><td><strong>London Open KZ</strong></td><td>02:00–05:00</td><td>05:00–08:00</td><td>GBP/USD, EUR/USD</td></tr>
  <tr><td><strong>NY AM Killzone</strong></td><td>07:00–10:00</td><td>10:00–13:00</td><td>EUR/USD, GBP/USD</td></tr>
  <tr><td><strong>NY Lunch</strong></td><td>12:00–13:00</td><td>15:00–16:00</td><td>Lower volume, avoid</td></tr>
</table>
<div class="callout">
  <div class="callout-title">🕒 Killzones Shift With DST</div>
  Like all session times on this site, these UTC windows assume London and New York are on standard time (roughly Nov–Mar). From mid-March to late October, when both are on daylight saving time, each killzone above runs <strong>1 hour earlier in UTC</strong> (so EAT times shift 1 hour earlier too). Many ICT traders instead track killzones in fixed New York local time (e.g. "2–5 AM NY time" for the London Open KZ) specifically to avoid this issue — worth doing once you're trading live.
</div>
<h3>The London Manipulation</h3>
<p>A classic ICT concept: during the Asian session, price establishes a range (the "Asian range"). At the London open, price often <strong>sweeps below the Asian low first</strong> (collecting sell-side liquidity) before reversing and heading higher for the day — or vice versa.</p>
<div class="callout">
  <div class="callout-title">📌 The London Setup</div>
  1. Mark the Asian session high and low<br>
  2. Wait for London to open<br>
  3. Watch for a sweep of the Asian range<br>
  4. Look for rejection + CHoCH on LTF<br>
  5. Enter in the direction of the manipulation reverse
</div>
<h3>ICT Silver Bullet</h3>
<p>A specific strategy using FVGs during killzones: identify a bearish or bullish FVG formed during the London or NY killzone and trade back into it in the premium/discount model. Specifically: 10:00–11:00 UTC (AM session) and 14:00–15:00 UTC (PM session) are considered the "silver bullet" windows.`
          },
          {
            id: 'e2-3',
            title: 'IPDA & Monthly/Weekly Profiles',
            duration: '13 min',
            content: `
<h3>Interbank Price Delivery Algorithm (IPDA)</h3>
<p>ICT's concept of the <strong>IPDA</strong> is that price delivery in forex is algorithmically driven — the market moves to specific targets in a predictable sequence to engineer liquidity and rebalance imbalances.</p>
<h3>The IPDA Lookback Periods</h3>
<p>Price constantly references three lookback periods:</p>
<ul>
  <li><strong>20 trading days</strong> — ~1 month</li>
  <li><strong>40 trading days</strong> — ~2 months</li>
  <li><strong>60 trading days</strong> — ~3 months</li>
</ul>
<p>The highs and lows of these periods act as significant reference points. Price will regularly be drawn to take out these highs/lows before establishing new direction.</p>
<h3>Weekly Profiles</h3>
<p>ICT teaches that every trading week follows one of several archetypal price delivery patterns:</p>
<table class="data-table">
  <tr><th>Weekly Profile</th><th>Description</th></tr>
  <tr><td><strong>Classic Weekly</strong></td><td>Forms high or low Mon/Tue, opposite extreme Wed, reversal Thu/Fri</td></tr>
  <tr><td><strong>Bearish Week</strong></td><td>Monday high formed, continuous sell through week</td></tr>
  <tr><td><strong>Bullish Week</strong></td><td>Monday low formed, continuous buy through week</td></tr>
  <tr><td><strong>Consolidation</strong></td><td>Choppy range with no clear directional commitment</td></tr>
</table>
<h3>Power of Three (AMD)</h3>
<p>Accumulation → Manipulation → Distribution. Every significant price move follows this three-phase structure:</p>
<ol>
  <li><strong>Accumulation</strong> — Institutions build positions during low-volatility sideways movement (often overnight/Asian session)</li>
  <li><strong>Manipulation</strong> — False breakout in the wrong direction to hunt liquidity and fill remaining orders</li>
  <li><strong>Distribution</strong> — The true directional move begins, carrying price to the actual target</li>
</ol>
<div class="diagram-box">
<svg viewBox="0 0 700 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagram of the accumulation, manipulation, distribution price cycle across a trading session">
<rect x="30" y="20" width="180" height="170" class="amd-zone" fill="var(--muted)"/>
<rect x="210" y="20" width="140" height="170" class="amd-zone" fill="var(--negative)"/>
<rect x="350" y="20" width="320" height="170" class="amd-zone" fill="var(--positive)"/>
<polyline points="40,110 90,105 140,112 190,107 230,80 280,130 330,95 380,115 460,60 560,35 660,20" class="amd-price"/>
<text x="120" y="205" text-anchor="middle" class="amd-lbl" font-weight="700">Accumulation</text>
<text x="120" y="40" text-anchor="middle" class="amd-lbl" fill="var(--muted)" font-size="11">quiet range</text>
<text x="280" y="205" text-anchor="middle" class="amd-lbl" fill="var(--negative)" font-weight="700">Manipulation</text>
<text x="280" y="40" text-anchor="middle" class="amd-lbl" fill="var(--negative)" font-size="11">false break, liquidity grab</text>
<text x="510" y="205" text-anchor="middle" class="amd-lbl" fill="var(--positive)" font-weight="700">Distribution</text>
<text x="510" y="40" text-anchor="middle" class="amd-lbl" fill="var(--positive)" font-size="11">the real directional move</text>
</svg>
<div class="diagram-caption">A quiet accumulation range, a fake move to trap traders and grab liquidity, then the real distribution move in the opposite direction. This three-phase cycle repeats on sessions, days and weeks alike.</div>
</div>`
          }
        ]
      },
      {
        title: 'Module 3: Volume Profile & Order Flow',
        lessons: [
          {
            id: 'e3-1',
            title: 'Volume Profile Analysis',
            duration: '13 min',
            content: `
<h3>What is Volume Profile?</h3>
<p><strong>Volume Profile</strong> is a charting tool that shows the amount of trading activity at each price level over a specified time period, displayed as a horizontal histogram on the chart.</p>
<div class="definition-box">
  <div class="def-term">Point of Control (POC)</div>
  <div class="def-text">The price level with the highest traded volume. This is the "fairest" price — where the most business was done. Price has a magnetic attraction to the POC.</div>
</div>
<div class="definition-box">
  <div class="def-term">Value Area (VA)</div>
  <div class="def-text">The range of prices where 70% of all volume was traded. The upper boundary is VAH (Value Area High) and lower is VAL (Value Area Low).</div>
</div>
<div class="definition-box">
  <div class="def-term">High Volume Node (HVN)</div>
  <div class="def-text">Areas of high volume = price acceptance. Markets tend to slow and consolidate at HVNs.</div>
</div>
<div class="definition-box">
  <div class="def-term">Low Volume Node (LVN)</div>
  <div class="def-text">Areas of low volume = price rejection. Markets tend to move through LVNs quickly — they represent areas of disagreement.</div>
</div>
<h3>Trading with Volume Profile</h3>
<ul>
  <li>Buy at VAL with target at POC or VAH</li>
  <li>Sell at VAH with target at POC or VAL</li>
  <li>LVNs act as acceleration zones — price moves fast through them</li>
  <li>If price breaks above a VA and holds, the old VAH becomes new support</li>
</ul>
<h3>VWAP — Volume Weighted Average Price</h3>
<div class="definition-box">
  <div class="def-term">VWAP</div>
  <div class="def-text">The average price weighted by volume. Institutional traders' benchmark — they buy below VWAP and sell above it. Price above VWAP = bullish day. Price below VWAP = bearish day.</div>
</div>`
          }
        ]
      },
      {
        title: 'Module 4: Advanced Execution & Professional Mindset',
        lessons: [
          {
            id: 'e4-1',
            title: 'Trade Execution Models',
            duration: '12 min',
            content: `
<h3>From Analysis to Execution</h3>
<p>Having the right analysis means nothing if your execution is poor. Professional traders follow a strict <strong>execution model</strong> — a framework that governs exactly how they get in and out of trades.</p>
<h3>The Confirmation Model</h3>
<p>Wait for multiple confirmations before executing:</p>
<ol>
  <li><strong>Higher Timeframe Context</strong> — Is the HTF trend aligned?</li>
  <li><strong>POI Reached</strong> — Has price arrived at your point of interest (OB, FVG, S/R)?</li>
  <li><strong>Liquidity Swept</strong> — Has price taken out a nearby liquidity level first?</li>
  <li><strong>CHoCH on LTF</strong> — Does the entry timeframe show a change of character in your favour?</li>
  <li><strong>Entry Candle</strong> — Is there a confirming candlestick signal at the POI?</li>
</ol>
<h3>Entries: Limit vs Market Orders</h3>
<table class="data-table">
  <tr><th>Order Type</th><th>Description</th><th>Best Used When</th></tr>
  <tr><td><strong>Market Order</strong></td><td>Buy/sell at current price immediately</td><td>Strong momentum entry, avoid missing a move</td></tr>
  <tr><td><strong>Limit Order</strong></td><td>Buy/sell at a specific better price (pending)</td><td>Waiting for retest of OB/FVG/S&R</td></tr>
  <tr><td><strong>Stop Order</strong></td><td>Buy above or sell below current price on breakout</td><td>Breakout strategies, trend continuation</td></tr>
</table>
<h3>Scaling In & Out</h3>
<p><strong>Scaling in</strong>: Adding to a winning position at predetermined levels. Increases exposure as the trade moves in your favour. Must be planned, never emotional.</p>
<p><strong>Scaling out (partial take profit)</strong>: Taking 50% of your position off at 1:1 reward, moving stop to breakeven, then targeting the full objective with the remaining 50%. This secures profit while letting winners run.</p>
<h3>The Breakeven Principle</h3>
<p>Once a trade has moved in your favour by a meaningful amount (e.g. 1:1 reward), move your stop loss to entry price. You are now in a "risk-free" trade. The worst that can happen is you break even.</p>
<div class="callout green">
  <div class="callout-title">🏆 Professional Execution Mindset</div>
  "I only control entry, stop, and target. Once in the trade, the market decides. My job is done — I don't touch the trade unless my plan says to."
</div>`
          },
          {
            id: 'e4-2',
            title: 'The Funded Trader Model & Prop Firms',
            duration: '10 min',
            content: `
<h3>What is a Prop Firm?</h3>
<p>A <strong>proprietary trading firm (prop firm)</strong> provides traders with large amounts of capital in exchange for a share of profits. You trade their money, following their rules. If you're consistently profitable, you can manage hundreds of thousands of dollars without risking your own.</p>
<h3>How It Works</h3>
<ol>
  <li><strong>Pay the challenge fee</strong> — Typically $100–$500 for a challenge account</li>
  <li><strong>Pass Phase 1</strong> — Hit profit target (usually 8–10%) without exceeding drawdown limits</li>
  <li><strong>Pass Phase 2</strong> — Verify consistency (usually 5% target)</li>
  <li><strong>Get funded</strong> — Trade a real account ($10k–$200k) with your strategy</li>
  <li><strong>Split profits</strong> — Typically 70–90% to you, 10–30% to the firm</li>
</ol>
<h3>Choosing a Prop Firm</h3>
<p>The prop firm space moves fast, and firms open, close, or change their rules often — a firm that was popular a couple of years ago (MyForexFunds, for example, was one of the largest before it was shut down by regulators in 2023 amid fraud allegations, and remains non-operational) can disappear overnight. Never treat any "top firms" list, including the one below, as permanent. Always check independent, recent reviews (Trustpilot, forums) and verified payout proof before paying for a challenge.</p>
<ul>
  <li><strong>FTMO</strong> — One of the longest-running and most reviewed firms in the space; often considered the reliability benchmark.</li>
  <li><strong>FundedNext</strong> — Large, fast-growing firm with flexible one-step and two-step evaluations.</li>
  <li><strong>The5%ers</strong> — Known for milestone-based scaling plans with no time limits.</li>
  <li><strong>Funding Pips</strong> — Newer, lower-cost entry challenges with aggressive profit splits.</li>
</ul>
<div class="callout red">
  <div class="callout-title">⚠️ Do Your Own Due Diligence</div>
  Prop trading is not regulated like a broker account — you're entering a business contract with a private company, not opening a protected brokerage account. Read the payout terms, drawdown rules, and refund policy carefully before paying any challenge fee.
</div>
<h3>Prop Firm Rules You Must Follow</h3>
<table class="data-table">
  <tr><th>Rule</th><th>Typical Limit</th></tr>
  <tr><td>Daily drawdown</td><td>5% of account balance</td></tr>
  <tr><td>Max overall drawdown</td><td>10% from initial balance</td></tr>
  <tr><td>News trading</td><td>Often restricted 2–5 min before/after high-impact news</td></tr>
  <tr><td>Minimum trading days</td><td>10 days minimum</td></tr>
  <tr><td>Consistency rule</td><td>No single day exceeding 40–50% of total profit</td></tr>
</table>
<div class="callout">
  <div class="callout-title">🎯 The Path</div>
  Demo → Live (small) → Prove consistency → Prop firm challenge → Scale. This is the modern retail trader's pathway to trading significant capital.
</div>`
          }
        ]
      }
    ]
  }
};

// ============================================================
// QUIZ BANKS
// ============================================================
const QUIZZES = {
  beginner: [
    { q: "The forex market is open how many hours per day on weekdays?", opts: ["12 hours","16 hours","24 hours","8 hours"], a: 2, exp: "The forex market operates 24 hours a day from Sunday evening to Friday close, covering Sydney, Tokyo, London, and New York sessions." },
    { q: "In the currency pair EUR/USD, which is the base currency?", opts: ["USD","EUR","Both equally","Neither"], a: 1, exp: "EUR is the base currency. The pair tells you how many USD (quote) it costs to buy 1 EUR (base)." },
    { q: "What does a pip represent in EUR/USD?", opts: ["The 2nd decimal place","The 3rd decimal place","The 4th decimal place","The 5th decimal place"], a: 2, exp: "For most pairs, a pip is the 4th decimal place (0.0001). For JPY pairs, it's the 2nd decimal place." },
    { q: "Which of these is NOT a major currency pair?", opts: ["EUR/USD","GBP/USD","USD/CHF","EUR/ZAR"], a: 3, exp: "EUR/ZAR is an exotic pair (one major + one emerging market currency). The majors all include USD and are the most liquid pairs." },
    { q: "A standard lot in forex equals how many units of base currency?", opts: ["1,000","10,000","100,000","1,000,000"], a: 2, exp: "A standard lot = 100,000 units. A mini lot = 10,000. A micro lot = 1,000." },
    { q: "If you have a $2,000 account and follow the 1% risk rule, your maximum loss per trade is:", opts: ["$20","$200","$50","$100"], a: 0, exp: "1% of $2,000 = $20. This is your maximum risk per trade to protect your account from drawdown." },
    { q: "What does 'leverage' do in forex trading?", opts: ["Reduces trading costs","Allows you to control a larger position with less capital","Automatically sets your stop loss","Increases your spread"], a: 1, exp: "Leverage allows you to control positions larger than your deposit. 1:100 means $100 can control $10,000." },
    { q: "The London-New York session overlap is considered the best time to trade because:", opts: ["Spreads are at their lowest only","It has the highest volume and volatility","Brokers offer better leverage","Technical analysis works less"], a: 1, exp: "The London-NY overlap (13:00-17:00 UTC) has the highest liquidity and volume, creating the best conditions for price movement and tighter spreads." },
    { q: "What is 'revenge trading'?", opts: ["Trading against the trend","Immediately trading after a loss to recover money emotionally","Using high leverage","Trading during news events"], a: 1, exp: "Revenge trading is emotionally placing trades after a loss to recover it. It's one of the most destructive trading behaviours." },
    { q: "Which of the following best describes a 'spread' in forex?", opts: ["The distance between your stop loss and entry","The broker's commission on each trade","The difference between the bid and ask price","The amount of leverage applied"], a: 2, exp: "The spread is the difference between the buy price (ask) and sell price (bid). It's effectively the broker's fee on each transaction." },
    { q: "A bullish candlestick closes:", opts: ["Lower than it opened","Higher than it opened","At the same level it opened","At the day's high"], a: 1, exp: "A bullish (green/white) candle closes higher than it opened, showing buyers won that period." },
    { q: "What does the 'wick' of a candlestick represent?", opts: ["The opening price","The range between open and close","The price range tested but not sustained","The average price"], a: 2, exp: "Wicks (shadows) show the highest and lowest prices reached during the period, but where price was rejected and returned." },
    { q: "Which interest rate authority most impacts the US Dollar?", opts: ["Bank of England","European Central Bank","US Federal Reserve","Bank of Japan"], a: 2, exp: "The Federal Reserve (Fed) sets US monetary policy and interest rates, which is the primary driver of USD strength." },
    { q: "A Doji candlestick pattern suggests:", opts: ["Strong bullish momentum","Strong bearish momentum","Indecision between buyers and sellers","A definitive reversal"], a: 2, exp: "A Doji has a very small body (close near open), showing that neither buyers nor sellers dominated that period — indecision." },
    { q: "The NFP report is released:", opts: ["Every Monday","First Friday of each month","Last trading day of each month","Every Wednesday"], a: 1, exp: "US Non-Farm Payrolls (NFP) is released on the first Friday of every month and is one of the most market-moving regular events." },
    { q: "What is a 'margin call'?", opts: ["A broker asking you to close all positions","A notification that your free margin is critically low","The minimum trade size required","A fee charged on overnight positions"], a: 1, exp: "A margin call is a warning from your broker that your equity has fallen to the margin call level and you need to add funds or close trades." },
    { q: "In a trade setup, a 1:3 Risk-to-Reward ratio means:", opts: ["You risk $3 to make $1","You risk $1 to make $3","Win rate must be 75%","You need 3 confirmations to enter"], a: 1, exp: "1:3 RRR means for every $1 you risk, your profit target is $3. With this ratio, you only need a 25% win rate to be profitable." },
    { q: "Which pairs are considered 'cross pairs' or 'minors'?", opts: ["Pairs that include USD","Pairs without USD, but with major currencies","Only pairs involving GBP","Pairs from emerging markets"], a: 1, exp: "Cross pairs (minors) are pairs that don't include USD but involve major currencies like EUR, GBP, JPY. Example: EUR/GBP, GBP/JPY." },
    { q: "What does 'going long' mean in forex?", opts: ["Holding a position for a long time","Buying the base currency, expecting price to rise","Selling with a large lot size","Trading on a long timeframe"], a: 1, exp: "Going long means buying — you buy the base currency expecting it to appreciate against the quote currency." },
    { q: "An ECN broker differs from a Market Maker in that:", opts: ["ECN has higher spreads always","ECN routes orders to real market liquidity without taking the other side","ECN only accepts large deposits","ECN doesn't offer leverage"], a: 1, exp: "ECN (Electronic Communication Network) brokers connect you directly to interbank liquidity. Market Makers create their own market and take the other side of your trade." }
  ],
  intermediate: [
    { q: "In market structure, a 'Higher High' followed by a 'Lower Low' suggests:", opts: ["Continuation of uptrend","Trend reversal signal (bearish)","Continuation of downtrend","Consolidation range"], a: 1, exp: "When price can no longer make a Higher High and instead makes a Lower Low, it signals the uptrend structure may be breaking down — a bearish warning." },
    { q: "The 61.8% Fibonacci retracement level is also called:", opts: ["The Golden Ratio","The Silver Ratio","The Premium Zone","The Equilibrium Level"], a: 0, exp: "61.8% is the Golden Ratio (derived from dividing a Fibonacci number by the next one), and is considered the most powerful retracement level." },
    { q: "What is 'confluence' in technical analysis?", opts: ["When two indicators always disagree","When multiple independent signals align at the same price level","Using more than 5 indicators","Trading during multiple sessions simultaneously"], a: 1, exp: "Confluence is when multiple independent factors (Fibonacci + S/R + moving average + time) all point to the same price level, increasing probability." },
    { q: "A 'Break and Retest' trade setup involves:", opts: ["Breaking a level and immediately entering","Price breaking a key level, then returning to test it from the other side before continuing","Price failing to break a level twice","Using a breakout indicator"], a: 1, exp: "After price breaks through a key level, it often returns to 'retest' that level (now reversed — resistance becomes support or vice versa). This retest is the entry." },
    { q: "In a strong uptrend, the 50 EMA most commonly acts as:", opts: ["A resistance level","Dynamic support where price bounces","A signal to sell","An overbought indicator"], a: 1, exp: "In strong uptrends, the 50 EMA acts as dynamic support. Institutional traders add to positions when price pulls back to test it." },
    { q: "RSI Bearish Divergence occurs when:", opts: ["RSI is below 30","Price makes a higher high but RSI makes a lower high","Price makes a lower low but RSI makes a higher low","RSI crosses below 50"], a: 1, exp: "Bearish divergence: price achieves a new high but the RSI indicator makes a lower high — showing weakening momentum even as price rises." },
    { q: "A Head and Shoulders pattern's 'neckline' is:", opts: ["The top of the head","The line connecting the two troughs between shoulders","The moving average on the pattern","The resistance level above the head"], a: 1, exp: "The neckline connects the two troughs (lows) between the left shoulder-head and head-right shoulder. A break below this line is the trade entry signal." },
    { q: "What is the primary risk of trading correlated pairs simultaneously?", opts: ["Higher spreads","Unknowingly doubling your directional risk","Missing out on better setups","Technical indicators become less reliable"], a: 1, exp: "Highly correlated pairs (like EUR/USD and GBP/USD) move together. Trading both with the same directional bias doubles your effective risk on USD movement." },
    { q: "In a 'Supply and Demand' trading context, a Drop-Base-Rally (DBR) zone is:", opts: ["A supply zone where selling is expected","A demand zone where buying is expected","A neutral consolidation area","A breakout continuation signal"], a: 1, exp: "DBR = price dropped, created a base (consolidated), then rallied strongly. The base represents where institutional buy orders were placed — a demand zone." },
    { q: "The Bollinger Band 'squeeze' signals:", opts: ["Immediate trend reversal","High volatility about to decrease","A period of low volatility before a potential large move","The price is overbought"], a: 2, exp: "When Bollinger Bands squeeze together, volatility is very low. This compression often precedes a significant directional expansion (big move). Direction is unconfirmed by the squeeze alone." },
    { q: "In top-down analysis, which timeframe do you use FIRST?", opts: ["The entry timeframe","The lowest timeframe available","The highest timeframe for overall bias","The timeframe with the clearest pattern"], a: 2, exp: "Top-down analysis begins with the highest timeframe (monthly or weekly) to establish directional bias and key levels, then works down to execution timeframes." },
    { q: "An 'ascending triangle' is generally considered a:", opts: ["Bearish reversal pattern","Bullish continuation pattern","Neutral pattern only","Bearish continuation pattern"], a: 1, exp: "An ascending triangle has a flat upper resistance and rising lows — showing buyers progressively stepping in higher. It typically resolves with a bullish breakout." },
    { q: "What does 'backtesting' a strategy mean?", opts: ["Testing a strategy on a demo account in real time","Reviewing a strategy's performance on historical price data","Getting feedback from other traders","Testing with small real-money trades"], a: 1, exp: "Backtesting involves applying your strategy rules to historical chart data to measure its statistical performance (win rate, RRR, drawdown) before risking real capital." },
    { q: "MACD crossover above the zero line indicates:", opts: ["Overbought conditions","Bullish momentum and trend direction confirmed","Bearish divergence","Volatility spike"], a: 1, exp: "When the MACD line crosses above the zero line, the fast EMA is above the slow EMA — confirming bullish trend direction and momentum." },
    { q: "In a range-bound market, the optimal strategy is typically:", opts: ["Trend following with the 200 EMA","Buying at support and selling at resistance","Trading breakouts only","Avoiding trading entirely"], a: 1, exp: "Range trading involves buying near the range's support level and selling near resistance, targeting the opposite boundary with a stop outside the range." },
    { q: "What is the purpose of a 'trailing stop loss'?", opts: ["To lock in profits as price moves in your favour","To automatically increase position size","To reduce spread costs","To set a fixed take profit level"], a: 0, exp: "A trailing stop adjusts your stop loss upward (for buys) as price moves in your favour, locking in an increasing amount of profit while still allowing further upside." },
    { q: "The 'role reversal' concept in technical analysis states:", opts: ["All support becomes resistance after any price touch","Broken support becomes resistance and broken resistance becomes support","Price always returns to broken levels","Moving averages change their function over time"], a: 1, exp: "Role reversal: when price breaks through a resistance level and closes above it, that former resistance now acts as support on any return visit, and vice versa." },
    { q: "A position trader's typical holding period is:", opts: ["Seconds to minutes","Minutes to a few hours","Days to a few weeks","Weeks to months"], a: 3, exp: "Position traders hold for weeks to months, using weekly and monthly charts. They're primarily driven by fundamental analysis and major technical trends." },
    { q: "When is the highest risk/lowest quality time to trade EUR/USD?", opts: ["London open","New York open","London-New York overlap","Friday evening (after 20:00 UTC)"], a: 3, exp: "Friday evenings see reduced liquidity as the week closes. Spreads widen and erratic moves are more common. Most professional traders avoid this window." },
    { q: "What does 'drawdown' mean in trading performance?", opts: ["The spread cost paid on all trades","The peak-to-trough decline in account value from its highest point","The total number of losing trades","The daily volatility of your account"], a: 1, exp: "Drawdown measures the percentage decline from a performance peak to the subsequent trough. Maximum drawdown is a key metric for evaluating strategy risk." }
  ],
  expert: [
    { q: "In Smart Money Concepts, 'Buy-Side Liquidity' refers to:", opts: ["Orders to buy currency","Stop losses of short sellers sitting above swing highs","Institutional buy orders in the market","High volume buying zones"], a: 1, exp: "Buy-side liquidity consists of stop-loss orders from short sellers that are placed above swing highs and equal highs. When price sweeps these, it triggers those stops, providing liquidity for institutional sellers." },
    { q: "An 'Order Block' in ICT methodology is defined as:", opts: ["A large volume bar","The last opposing candle before a significant impulsive move","Any consolidation area","A zone of equal highs or lows"], a: 1, exp: "An Order Block is specifically the last bearish candle before a bullish impulse (bullish OB) or the last bullish candle before a bearish impulse (bearish OB) — where institutions hid their entry orders." },
    { q: "A Fair Value Gap (FVG) is identified by:", opts: ["A single large candle with no wicks","A gap between the high of candle 1 and low of candle 3 in a three-candle sequence","Two candles with equal closes","A volume divergence on the chart"], a: 1, exp: "An FVG forms when three candles create an imbalance: the gap between candle 1's high and candle 3's low (bullish FVG) represents an area of inefficiency that price is drawn to fill." },
    { q: "The 'Power of Three' (AMD model) stands for:", opts: ["Accumulation, Manipulation, Distribution","Analysis, Market, Delivery","Asian, Morning, Daily","Anticipation, Movement, Done"], a: 0, exp: "Accumulation (institutions build positions in sideways price) → Manipulation (false move to hunt stops) → Distribution (true directional move and profit taking)." },
    { q: "The 'consequent encroachment' of an FVG refers to:", opts: ["Price completely filling the FVG","The 50% midpoint of the Fair Value Gap","The opening of the FVG range","Price breaking above/below the FVG"], a: 1, exp: "Consequent encroachment is the 50% midpoint of an FVG. Price often reacts strongly at this level, making it the key entry zone within the FVG." },
    { q: "In the IPDA framework, what are the three lookback periods ICT references?", opts: ["10, 20, 30 days","15, 30, 60 days","20, 40, 60 trading days","7, 14, 21 days"], a: 2, exp: "ICT's IPDA uses 20, 40, and 60 trading day lookback periods. The highs and lows of these periods act as institutional reference points for price delivery." },
    { q: "In Volume Profile, the 'Point of Control' (POC) represents:", opts: ["The opening price of the session","The price level with the highest traded volume","The average of high and low","The closing price weighted by volume"], a: 1, exp: "The POC is the price level where the most volume was traded. It represents the 'fairest price' and acts as a strong magnetic level — price frequently returns to test it." },
    { q: "VWAP is primarily used by institutional traders as:", opts: ["A leading indicator of reversals","A benchmark — buy below VWAP, sell above it","A momentum oscillator","A volume divergence signal"], a: 1, exp: "VWAP is the institutional benchmark. Large funds measure execution quality against it. Price above VWAP = buyers have advantage; below = sellers. Traders aim to buy below and sell above." },
    { q: "The 'London Manipulation' pattern involves:", opts: ["London always trending in one direction","Price sweeping the Asian session range before reversing during London","Institutions manipulating news releases","The spread always being highest at London open"], a: 1, exp: "Classic London Manipulation: during the Asian session a range forms. At London open, price sweeps one side (hunting stops), then reverses and moves in the true intended direction for the day." },
    { q: "A 'Change of Character (CHoCH)' differs from a 'Break of Structure (BOS)' in that:", opts: ["CHoCH breaks with the trend, BOS continues it","They are identical concepts","BOS always means reversal, CHoCH means continuation","CHoCH happens only on higher timeframes"], a: 0, exp: "BOS is a structure break that confirms trend continuation (price breaks in the trend direction). CHoCH is the first break AGAINST the trend, signalling a potential reversal." },
    { q: "In prop firm trading, what is typically the maximum allowed daily drawdown?", opts: ["1% of account","3% of account","5% of account","10% of account"], a: 2, exp: "Most prop firms set a 5% daily drawdown limit. If you lose 5% of the account balance in one day, you breach the rules and the challenge/funded account is terminated." },
    { q: "A 'Low Volume Node' (LVN) in Volume Profile analysis suggests:", opts: ["Price will slow and consolidate here","Price will likely move quickly through this area","High institutional activity at this level","Strong support or resistance"], a: 1, exp: "LVNs represent price areas where little trading occurred — areas of disagreement. Price tends to move through them rapidly, unlike HVNs where it consolidates." },
    { q: "The 'Optimal Trade Entry (OTE)' in ICT refers to:", opts: ["Entering at the open of the London session","The 61.8%–78.6% Fibonacci retracement zone in a trend","Any entry with confirmation from three timeframes","Entering exactly at the POC"], a: 1, exp: "OTE is the zone between the 61.8% and 78.6% Fibonacci retracement of a swing — where institutions re-enter after creating a pullback, offering the 'best' risk-to-reward entry." },
    { q: "Equal highs on a chart in SMC are considered:", opts: ["Strong resistance to avoid","A sign of trend strength","A pool of Buy-Side Liquidity that institutions will target","A pattern that never resolves"], a: 2, exp: "Equal highs create a concentration of stop-loss orders from short sellers just above them. This makes them a liquidity target — institutions will drive price above equal highs to trigger these stops before reversing." },
    { q: "The ICT 'Silver Bullet' strategy is primarily executed during:", opts: ["The Asian session","Specific one-hour windows during London AM and NY AM sessions","Any time an FVG appears","The London-NY overlap only"], a: 1, exp: "The Silver Bullet uses FVGs during specific killzone windows: 10:00-11:00 UTC and 14:00-15:00 UTC (NY sessions). These time-specific FVGs tend to be highly reliable." }
  ]
};

// ============================================================
// SCREEN MANAGEMENT
// ============================================================
function showScreen(name) {
  document.getElementById('screen-landing').style.display = 'none';
  document.getElementById('screen-lesson').style.display = 'none';
  document.getElementById('screen-quiz').style.display = 'none';
  document.getElementById('screen-results').style.display = 'none';

  const isLessonMode = (name === 'lesson' || name === 'quiz' || name === 'results');
  document.getElementById('lesson-progress-bar').style.display = isLessonMode ? 'block' : 'none';

  if(name === 'landing') document.getElementById('screen-landing').style.display = 'flex';
  if(name === 'lesson') document.getElementById('screen-lesson').style.display = 'block';
  if(name === 'quiz') document.getElementById('screen-quiz').style.display = 'block';
  if(name === 'results') document.getElementById('screen-results').style.display = 'block';
  window.scrollTo(0,0);
}

function toggleSiteMenu(e) {
  if(e) e.stopPropagation();
  const btn = document.getElementById('site-menu-btn');
  if(btn) btn.classList.toggle('open');
}
// Close site menu when clicking outside
document.addEventListener('click', function(e) {
  const btn = document.getElementById('site-menu-btn');
  const dropdown = document.getElementById('site-menu-dropdown');
  if (btn && !btn.contains(e.target) && dropdown && !dropdown.contains(e.target)) {
    btn.classList.remove('open');
  }
});

// ============================================================
// COURSE NAVIGATION
// ============================================================
function startTrack(trackId) {
  currentTrack = trackId;
  currentLessonIndex = 0;
  buildSidebar(trackId);
  showScreen('lesson');
  showLesson(0);
}

function getAllLessons(trackId) {
  const t = CURRICULUM[trackId];
  const all = [];
  t.modules.forEach(m => m.lessons.forEach(l => all.push(l)));
  return all;
}

function buildSidebar(trackId) {
  const t = CURRICULUM[trackId];
  document.getElementById('sidebar-track-name').textContent = t.name;
  const container = document.getElementById('sidebar-modules');
  const progress = getProgress();
  const completedIds = progress[trackId] || [];
  let html = '';
  let lessonCount = 0;
  t.modules.forEach((m, mi) => {
    html += `<div class="module-group">
      <div class="module-header open" onclick="toggleModule(this)">
        <span>${m.title}</span><i class="fas fa-chevron-right chevron"></i>
      </div>
      <div class="module-lessons open">`;
    m.lessons.forEach((l, li) => {
      const isComplete = completedIds.includes(l.id);
      const globalIdx = lessonCount;
      html += `<div class="lesson-item${isComplete?' completed':''}" id="li-${l.id}" onclick="showLesson(${globalIdx})">
        <i class="fas ${isComplete?'fa-check-circle':'fa-circle'} li-icon"></i>
        <span>${l.title}</span>
      </div>`;
      lessonCount++;
    });
    html += `</div></div>`;
  });
  container.innerHTML = html;
  updateProgressUI(trackId);
}

function toggleModule(el) {
  el.classList.toggle('open');
  el.nextElementSibling.classList.toggle('open');
}


// ── Broker / channel CTAs shown inside lessons ──
const CTA_LINKS = { ex: 'https://one.exnesstrack.org/a/y7scclopum', hfm: 'https://register.hfm.com/sv/en/new-live-account/?refid=374930', fp: 'https://app.fundingpips.com/register?referral_code=V53TRJL7', ch: 'https://t.me/+ixOl-P_YUW1iZTI0' };
function ctaButtons(primary) {
  const b = (href, label, cls) => `<a class="cta-b ${cls||''}" href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  return `<div class="cta-btns">
    ${b(CTA_LINKS.ex,'Exness', primary==='ex'?'primary':'')}
    ${b(CTA_LINKS.hfm,'HFM','')}
    ${b(CTA_LINKS.fp,'FundingPips (prop firm)', primary==='fp'?'primary':'')}
    ${b(CTA_LINKS.ch,'<i class="fab fa-telegram"></i> Join my Telegram channel', primary==='ch'?'primary':'')}
  </div>`;
}
function ctaNote() {
  return `<p class="cta-note">Affiliate links: I may earn a commission if you sign up, at no extra cost to you. Trading carries a high risk of loss. Educational content only, not financial advice.</p>`;
}
function ctaFull(kind) {
  const v = {
    broker: ['Pick your broker', 'Ready to open your account?', 'These are the partner brokers I recommend. Open an account through my links, then join my Telegram channel and follow the pinned message to send me your verified account. You get my Trading Playbook free.', 'ex'],
    prop:   ['Trade funded capital', 'Want to trade a funded account?', 'FundingPips is the prop firm I use. Register through my link, then join my Telegram channel for the free Trading Playbook and daily setups.', 'fp'],
    general:['Put it into practice', 'Practise this on a real platform', 'Open an account with one of my partners, then join my Telegram channel and follow the pinned message to get the Trading Playbook free.', 'ex'],
    done:   ['Your next step', 'You finished the level. Now trade it.', 'Open an account through my partner links, then join my Telegram channel for the free Playbook, live setups and daily sessions.', 'ch']
  }[kind] || [];
  return `<div class="cta-card">
    <div class="cta-eyebrow">${v[0]}</div>
    <div class="cta-title">${v[1]}</div>
    <p class="cta-text">${v[2]}</p>
    ${ctaButtons(v[3])}
    ${ctaNote()}
  </div>`;
}
function ctaSlim() {
  return `<div class="cta-slim">
    <span><strong>Practising this live?</strong> Open an account with my partners, then join the Telegram channel for the free Playbook.</span>
    <div class="cta-btns">
      <button class="cta-b primary" onclick="openBrokers()">Our brokers</button>
      <a class="cta-b" href="${CTA_LINKS.ch}" target="_blank" rel="noopener noreferrer"><i class="fab fa-telegram"></i> Join channel</a>
    </div>
  </div>`;
}
function lessonCta(lesson, idx, total) {
  if (lesson.id === 'b3-1') return ctaFull('broker');
  if (lesson.id === 'e4-2') return ctaFull('prop');
  if (idx === total - 1) return ctaFull('done');
  if (idx % 4 === 3) return ctaFull('general');
  return ctaSlim();
}

function showLesson(idx) {
  const all = getAllLessons(currentTrack);
  if(idx < 0 || idx >= all.length) return;
  currentLessonIndex = idx;
  const lesson = all[idx];
  const t = CURRICULUM[currentTrack];

  // Find module name
  let modName = '';
  let globalCount = 0;
  for(const m of t.modules) {
    for(const l of m.lessons) {
      if(globalCount === idx) { modName = m.title; break; }
      globalCount++;
    }
    if(modName) break;
  }

  const isLast = idx === all.length - 1;
  const progress = getProgress();
  const completedIds = progress[currentTrack] || [];
  const completedCount = completedIds.length;
  const pct = Math.round(completedCount / all.length * 100);

  document.getElementById('lesson-main').innerHTML = `
    <div class="lesson-breadcrumb">${t.name} <span>›</span> ${modName}</div>
    <div class="lesson-header">
      <div class="lesson-number">Lesson ${idx+1} of ${all.length}</div>
      <div class="lesson-title">${lesson.title}</div>
      <div class="lesson-meta">
        <span class="lesson-meta-item"><i class="fas fa-clock"></i> ${lesson.duration} read</span>
        <span class="lesson-meta-item"><i class="fas fa-check-circle"></i> ${completedCount}/${all.length} completed</span>
      </div>
    </div>
    <div class="lesson-divider"></div>
    <div class="lesson-body">${lesson.content}</div>
    ${lessonCta(lesson, idx, all.length)}
    <div class="lesson-nav">
      <button class="lesson-nav-btn prev" onclick="prevLesson()" ${idx===0?'disabled':''}>← Previous</button>
      ${isLast
        ? `<button class="lesson-nav-btn next" onclick="markAndShowQuizOption()">Complete & Test →</button>`
        : `<button class="lesson-nav-btn next" onclick="nextLesson()">Next Lesson →</button>`
      }
    </div>
    ${isLast ? `<div class="level-complete-banner" style="margin-top:30px;">
      <div class="lcb-icon">🎉</div>
      <div class="lcb-title">You've reached the end of the ${t.name}!</div>
      <div class="lcb-text">You can revisit any lesson, or take the aptitude test to earn your <strong>${t.name} Certificate</strong>. Results and certificates require a free account.</div>
      <button class="lcb-btn" onclick="showQuizScreen()">Take the Aptitude Test →</button>
    </div>` : ''}
  `;

  // Mark lesson active in sidebar
  document.querySelectorAll('.lesson-item').forEach(el => el.classList.remove('active'));
  const liEl = document.getElementById(`li-${lesson.id}`);
  if(liEl) { liEl.classList.add('active'); liEl.scrollIntoView({block:'nearest',behavior:'smooth'}); }

  // Auto-mark this lesson as seen after 3 seconds (free reading)
  setTimeout(() => markLessonComplete(currentTrack, lesson.id), 3000);
}

function nextLesson() {
  const all = getAllLessons(currentTrack);
  if(currentLessonIndex < all.length - 1) showLesson(currentLessonIndex + 1);
}

function prevLesson() {
  if(currentLessonIndex > 0) showLesson(currentLessonIndex - 1);
}

function markAndShowQuizOption() {
  showLesson(currentLessonIndex); // re-render with end state
}

function updateProgressUI(trackId) {
  const all = getAllLessons(trackId);
  const p = getProgress();
  const done = (p[trackId]||[]).length;
  const pct = Math.round(done/all.length*100);
  const fill = document.getElementById('sidebar-progress-fill');
  const pctEl = document.getElementById('sidebar-pct');
  const lessonFill = document.getElementById('lesson-progress-fill');
  if(fill) fill.style.width = pct+'%';
  if(pctEl) pctEl.textContent = pct+'%';
  if(lessonFill) lessonFill.style.width = pct+'%';

  // Update sidebar checkmarks
  const allLessons = getAllLessons(trackId);
  allLessons.forEach(l => {
    const el = document.getElementById(`li-${l.id}`);
    if(el && (p[trackId]||[]).includes(l.id)) {
      el.classList.add('completed');
      el.querySelector('.li-icon').classList.remove('fa-circle');
      el.querySelector('.li-icon').classList.add('fa-check-circle');
    }
  });
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('open');
}

// ============================================================
// QUIZ SYSTEM
// ============================================================
let quizState = { questions:[], currentQ:0, answers:{}, track:'' };

function showQuizScreen() {
  const t = CURRICULUM[currentTrack];
  quizState = { questions: QUIZZES[currentTrack], currentQ:0, answers:{}, track:currentTrack };

  document.getElementById('quiz-level-badge').textContent = t.badge;
  document.getElementById('quiz-level-badge').style.background = `color-mix(in srgb, ${t.color} 13%, transparent)`;
  document.getElementById('quiz-level-badge').style.color = t.color;
  document.getElementById('quiz-level-badge').style.border = `1px solid color-mix(in srgb, ${t.color} 27%, transparent)`;
  document.getElementById('quiz-title').textContent = t.name + ' — Aptitude Test';
  document.getElementById('quiz-subtitle').textContent = `${quizState.questions.length} questions. Pass with 70%+ to earn your certificate.`;

  if(!currentUser) {
    document.getElementById('quiz-auth-prompt').style.display = '';
  } else {
    document.getElementById('quiz-auth-prompt').style.display = 'none';
  }

  renderQuestion();
  showScreen('quiz');
}

function renderQuestion() {
  const qs = quizState.questions;
  const i = quizState.currentQ;
  const q = qs[i];
  const pct = Math.round((i/qs.length)*100);

  document.getElementById('quiz-q-num').textContent = `${i+1} / ${qs.length}`;
  document.getElementById('quiz-bar-fill').style.width = `${Math.max(pct,3)}%`;

  const area = document.getElementById('quiz-questions-area');
  const answered = quizState.answers[i];
  area.innerHTML = `
    <div class="question-card">
      <div class="question-num">Question ${i+1}</div>
      <div class="question-text">${q.q}</div>
      <div class="options-grid">
        ${q.opts.map((opt,oi)=>`
          <button class="option-btn${answered!==undefined?(oi===q.a?' correct':(oi===answered&&answered!==q.a?' wrong':'')):''}${answered===oi?' selected':''}"
            onclick="selectAnswer(${oi})" ${answered!==undefined?'disabled':''}>
            <strong>${String.fromCharCode(65+oi)}.</strong> ${opt}
          </button>
        `).join('')}
      </div>
      ${answered!==undefined?`<div class="answer-feedback ${answered===q.a?'correct':'wrong'}">
        ${answered===q.a?'✅ Correct!':'❌ Incorrect.'} ${q.exp}
      </div>`:''}
    </div>
  `;

  const isLast = i === qs.length - 1;
  document.getElementById('quiz-next-btn').style.display = (answered!==undefined && !isLast) ? 'inline-block' : 'none';
  document.getElementById('quiz-submit-btn').style.display = (answered!==undefined && isLast) ? 'inline-block' : 'none';
}

function selectAnswer(optIdx) {
  if(quizState.answers[quizState.currentQ] !== undefined) return;
  quizState.answers[quizState.currentQ] = optIdx;
  renderQuestion();
}

function nextQuestion() {
  if(quizState.currentQ < quizState.questions.length - 1) {
    quizState.currentQ++;
    renderQuestion();
  }
}

async function submitQuiz() {
  const qs = quizState.questions;
  let correct = 0;
  qs.forEach((q,i) => { if(quizState.answers[i] === q.a) correct++; });
  const pct = Math.round(correct/qs.length*100);
  const passed = pct >= 70;

  showScreen('results');
  document.getElementById('results-icon').textContent = passed ? '🏆' : '📚';
  document.getElementById('results-title').textContent = passed ? 'Well Done!' : 'Keep Studying!';
  document.getElementById('results-sub').textContent = passed
    ? `You passed the ${CURRICULUM[quizState.track].name} aptitude test!`
    : `You scored ${pct}%. You need 70% to pass. Review the material and try again!`;
  document.getElementById('results-pct').textContent = pct+'%';
  document.getElementById('rb-correct').textContent = correct;
  document.getElementById('rb-wrong').textContent = qs.length - correct;
  document.getElementById('rb-pct').textContent = pct+'%';

  const hasNext = quizState.track !== 'expert';
  document.getElementById('results-next-track').style.display = (passed && hasNext) ? 'inline-block' : 'none';

  if(passed) {
    document.getElementById('cert-section').style.display = 'block';
    document.getElementById('fail-section').style.display = 'none';
    const t = CURRICULUM[quizState.track];
    document.getElementById('cert-student-name').textContent = currentUser?.user_metadata?.full_name || currentUser?.email?.split('@')[0] || 'Trader';
    document.getElementById('cert-level-text').textContent = t.badge + ' LEVEL';
    document.getElementById('cert-score-display').textContent = `Score: ${pct}% · Pass`;
    document.getElementById('cert-date').textContent = `Issued: ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}`;
    // Save to Supabase
    if(currentUser) saveResultToDb(quizState.track, pct, correct, qs.length);
  } else {
    document.getElementById('cert-section').style.display = 'none';
    document.getElementById('fail-section').style.display = 'block';
  }
}

async function saveResultToDb(track, score, correct, total) {
  if(!currentUser || isDemo()) return;
  try {
    // 1. Save quiz result
    await sbFetch('forex_course_results', {
      method: 'POST',
      body: JSON.stringify({
        user_id: currentUser.id,
        user_email: currentUser.email,
        user_name: currentUser.user_metadata?.full_name || '',
        track_id: track,
        score_pct: score,
        correct_answers: correct,
        total_questions: total,
        passed: score >= 70,
        taken_at: new Date().toISOString()
      })
    });

    // 2. Save certificate if passed
    if (score >= 70) {
      await sbFetch('certificates', {
        method: 'POST',
        body: JSON.stringify({
          user_id: currentUser.id,
          user_email: currentUser.email,
          user_name: currentUser.user_metadata?.full_name || '',
          track_id: track,
          score_pct: score
        })
      });
    }

    showToast('Results saved! ✅', 'success');
  } catch(e) {
    console.log('DB save failed:', e);
  }
}

// ============================================================
// PORTFOLIO FUNCTIONS
// ============================================================
async function loadUserPortfolios() {
  if (!currentUser || isDemo()) return [];
  try {
    const data = await sbFetch(`portfolios?user_id=eq.${encodeURIComponent(currentUser.id)}&order=created_at.desc`, {
      method: 'GET'
    });
    return Array.isArray(data) ? data : [];
  } catch(e) {
    console.log('Portfolio load failed:', e);
    return [];
  }
}

async function createPortfolio(name, balance, currency, notes, isDemo_p) {
  if (!currentUser || isDemo()) { showToast('Sign in to manage portfolios', 'error'); return null; }
  try {
    const data = await sbFetch('portfolios', {
      method: 'POST',
      body: JSON.stringify({
        user_id: currentUser.id,
        name: name || 'My Portfolio',
        balance: parseFloat(balance) || 0,
        currency: currency || 'USD',
        notes: notes || '',
        is_demo: isDemo_p || false
      })
    });
    showToast('Portfolio created! 📊', 'success');
    return Array.isArray(data) ? data[0] : data;
  } catch(e) {
    console.log('Portfolio create failed:', e);
    showToast('Failed to create portfolio', 'error');
    return null;
  }
}

async function updatePortfolio(id, updates) {
  if (!currentUser || isDemo()) return;
  try {
    await sbFetch(`portfolios?id=eq.${id}&user_id=eq.${currentUser.id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    showToast('Portfolio updated! ✅', 'success');
  } catch(e) {
    console.log('Portfolio update failed:', e);
    showToast('Failed to update portfolio', 'error');
  }
}

async function deletePortfolio(id) {
  if (!currentUser || isDemo()) return;
  try {
    await sbFetch(`portfolios?id=eq.${id}&user_id=eq.${currentUser.id}`, {
      method: 'DELETE'
    });
    showToast('Portfolio deleted', 'success');
  } catch(e) {
    console.log('Portfolio delete failed:', e);
    showToast('Failed to delete portfolio', 'error');
  }
}

async function loadUserCertificates() {
  if (!currentUser || isDemo()) return [];
  try {
    const data = await sbFetch(`certificates?user_id=eq.${encodeURIComponent(currentUser.id)}&order=issued_at.desc`, {
      method: 'GET'
    });
    return Array.isArray(data) ? data : [];
  } catch(e) {
    console.log('Certificates load failed:', e);
    return [];
  }
}

async function loadUserGrades() {
  if (!currentUser || isDemo()) return [];
  try {
    const data = await sbFetch(`forex_course_results?user_id=eq.${encodeURIComponent(currentUser.id)}&order=taken_at.desc`, {
      method: 'GET'
    });
    return Array.isArray(data) ? data : [];
  } catch(e) {
    console.log('Grades load failed:', e);
    return [];
  }
}

// ============================================================
// DASHBOARD MODAL — Grades, Certificates & Portfolios
// ============================================================
async function showDashboard() {
  if (!currentUser) { showAuth('dashboard'); return; }

  // Create modal if it doesn't exist
  let modal = document.getElementById('dashboard-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'dashboard-modal';
    modal.style.cssText = `position:fixed;inset:0;background:var(--overlay);z-index:2000;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);`;
    modal.innerHTML = `
      <div style="background:var(--bg-alt);border:1px solid rgba(212,175,55,.2);border-radius:20px;width:100%;max-width:820px;max-height:88vh;overflow-y:auto;padding:30px;position:relative;">
        <button onclick="document.getElementById('dashboard-modal').remove()" style="position:absolute;top:16px;right:16px;background:var(--hover-fill);border:none;color:var(--muted);width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:1.1rem;">✕</button>
        <h2 style="font-size:1.4rem;font-weight:800;margin-bottom:6px;">My Dashboard</h2>
        <p style="color:var(--muted);font-size:.85rem;margin-bottom:24px;">Grades, certificates and portfolios for <strong style="color:var(--accent)">${esc(currentUser.email)}</strong></p>

        <!-- TABS -->
        <div style="display:flex;gap:8px;margin-bottom:24px;flex-wrap:wrap;">
          <button onclick="switchDashTab('grades')" id="dtab-grades" style="padding:8px 18px;border-radius:30px;border:1px solid rgba(212,175,55,.3);background:rgba(212,175,55,.1);color:var(--accent);font-family:var(--font-body);font-weight:700;cursor:pointer;font-size:.85rem;">📊 Grades</button>
          <button onclick="switchDashTab('certs')" id="dtab-certs" style="padding:8px 18px;border-radius:30px;border:1px solid var(--input-border);background:transparent;color:var(--muted);font-family:var(--font-body);font-weight:700;cursor:pointer;font-size:.85rem;">🏆 Certificates</button>
          <button onclick="switchDashTab('portfolios')" id="dtab-portfolios" style="padding:8px 18px;border-radius:30px;border:1px solid var(--input-border);background:transparent;color:var(--muted);font-family:var(--font-body);font-weight:700;cursor:pointer;font-size:.85rem;">💼 Portfolios</button>
        </div>

        <div id="dash-tab-grades"></div>
        <div id="dash-tab-certs" style="display:none;"></div>
        <div id="dash-tab-portfolios" style="display:none;"></div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  document.getElementById('dashboard-modal').style.display = 'flex';
  await renderDashGrades();
  await renderDashCerts();
  await renderDashPortfolios();
}

function switchDashTab(tab) {
  ['grades','certs','portfolios'].forEach(t => {
    document.getElementById(`dash-tab-${t}`).style.display = t === tab ? 'block' : 'none';
    const btn = document.getElementById(`dtab-${t}`);
    if (t === tab) {
      btn.style.background = 'rgba(212,175,55,.1)';
      btn.style.color = 'var(--accent)';
      btn.style.borderColor = 'rgba(212,175,55,.3)';
    } else {
      btn.style.background = 'transparent';
      btn.style.color = 'var(--muted)';
      btn.style.borderColor = 'var(--input-border)';
    }
  });
}

async function renderDashGrades() {
  const el = document.getElementById('dash-tab-grades');
  el.innerHTML = '<p style="color:var(--muted);font-size:.85rem;">Loading...</p>';
  const grades = await loadUserGrades();
  if (!grades.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:.9rem;text-align:center;padding:30px 0;">No quiz attempts yet. Complete a track and take the aptitude test!</p>';
    return;
  }
  const trackColors = { beginner:'var(--positive)', intermediate:'var(--accent)', expert:'var(--warn)' };
  el.innerHTML = `
    <div style="display:grid;gap:12px;">
      ${grades.map(g => `
        <div style="background:var(--bg-inset);border:1px solid var(--line-soft2);border-radius:12px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <div style="font-size:.7rem;font-family:var(--font-mono);color:${trackColors[g.track_id]||'var(--accent)'};text-transform:uppercase;letter-spacing:2px;margin-bottom:4px;">${esc(g.track_id)} track</div>
            <div style="font-weight:700;font-size:1rem;">${esc(g.score_pct)}% — ${esc(g.correct_answers)}/${esc(g.total_questions)} correct</div>
            <div style="font-size:.78rem;color:var(--muted);margin-top:3px;">${new Date(g.taken_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</div>
          </div>
          <div style="background:${g.passed?'rgba(63,174,130,.15)':'rgba(208,112,124,.12)'};border:1px solid ${g.passed?'rgba(63,174,130,.4)':'rgba(208,112,124,.3)'};color:${g.passed?'var(--positive)':'var(--negative)'};padding:6px 14px;border-radius:20px;font-size:.8rem;font-weight:700;">${g.passed?'✅ PASSED':'❌ FAILED'}</div>
        </div>
      `).join('')}
    </div>
  `;
}

async function renderDashCerts() {
  const el = document.getElementById('dash-tab-certs');
  el.innerHTML = '<p style="color:var(--muted);font-size:.85rem;">Loading...</p>';
  const certs = await loadUserCertificates();
  if (!certs.length) {
    el.innerHTML = '<p style="color:var(--muted);font-size:.9rem;text-align:center;padding:30px 0;">No certificates yet. Pass a track with 70%+ to earn yours!</p>';
    return;
  }
  const trackColors = { beginner:'var(--positive)', intermediate:'var(--accent)', expert:'var(--warn)' };
  const trackNames  = { beginner:'Beginner', intermediate:'Intermediate', expert:'Expert' };
  el.innerHTML = `
    <div style="display:grid;gap:14px;">
      ${certs.map(c => `
        <div style="background:linear-gradient(135deg,var(--bg-inset),var(--surface));border:1px solid ${trackColors[c.track_id]||'var(--accent)'}44;border-radius:14px;padding:20px 24px;position:relative;overflow:hidden;">
          <div style="position:absolute;top:0;left:0;right:0;height:3px;background:${trackColors[c.track_id]||'var(--accent)'};"></div>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-size:.7rem;font-family:var(--font-mono);color:${trackColors[c.track_id]||'var(--accent)'};letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;">🏆 ${esc(trackNames[c.track_id]||c.track_id)} Certificate</div>
              <div style="font-weight:800;font-size:1.1rem;margin-bottom:4px;">${esc(c.user_name || currentUser?.email?.split('@')[0] || 'Trader')}</div>
              <div style="font-size:.8rem;color:var(--muted);">Score: ${esc(c.score_pct)}% &nbsp;·&nbsp; Issued: ${new Date(c.issued_at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</div>
            </div>
            <div style="font-family:var(--font-mono);font-size:.72rem;color:var(--muted);background:var(--bg);padding:6px 12px;border-radius:8px;border:1px solid var(--hover-fill);">${esc(c.cert_code)}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

async function renderDashPortfolios() {
  const el = document.getElementById('dash-tab-portfolios');
  el.innerHTML = '<p style="color:var(--muted);font-size:.85rem;">Loading...</p>';
  const portfolios = await loadUserPortfolios();

  el.innerHTML = `
    <!-- Add Portfolio Form -->
    <div style="background:var(--bg-inset);border:1px solid rgba(212,175,55,.15);border-radius:14px;padding:20px;margin-bottom:20px;">
      <div style="font-size:.9rem;font-weight:700;margin-bottom:14px;color:var(--accent);">+ New Portfolio</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <input id="pf-name" placeholder="Portfolio name" style="background:var(--bg);border:1px solid var(--input-border);color:var(--heading);padding:10px 14px;border-radius:8px;font-family:var(--font-body);font-size:.85rem;outline:none;">
        <input id="pf-balance" type="number" placeholder="Starting balance" style="background:var(--bg);border:1px solid var(--input-border);color:var(--heading);padding:10px 14px;border-radius:8px;font-family:var(--font-body);font-size:.85rem;outline:none;">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <select id="pf-currency" style="background:var(--bg);border:1px solid var(--input-border);color:var(--heading);padding:10px 14px;border-radius:8px;font-family:var(--font-body);font-size:.85rem;outline:none;">
          <option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="UGX">UGX</option><option value="KES">KES</option><option value="NGN">NGN</option>
        </select>
        <select id="pf-demo" style="background:var(--bg);border:1px solid var(--input-border);color:var(--heading);padding:10px 14px;border-radius:8px;font-family:var(--font-body);font-size:.85rem;outline:none;">
          <option value="false">Live Account</option><option value="true">Demo Account</option>
        </select>
      </div>
      <textarea id="pf-notes" placeholder="Notes (optional)" rows="2" style="width:100%;background:var(--bg);border:1px solid var(--input-border);color:var(--heading);padding:10px 14px;border-radius:8px;font-family:var(--font-body);font-size:.85rem;outline:none;resize:none;margin-bottom:10px;"></textarea>
      <button onclick="handleCreatePortfolio()" style="background:linear-gradient(135deg,var(--accent),var(--accent-light));color:var(--on-accent);border:none;padding:10px 24px;border-radius:8px;font-family:var(--font-body);font-weight:700;cursor:pointer;font-size:.85rem;">Create Portfolio</button>
    </div>

    <!-- Existing Portfolios -->
    <div id="pf-list" style="display:grid;gap:12px;">
      ${!portfolios.length ? '<p style="color:var(--muted);font-size:.9rem;text-align:center;padding:20px 0;">No portfolios yet. Create your first one above!</p>' :
        portfolios.map(p => `
          <div style="background:var(--bg-inset);border:1px solid var(--line-soft2);border-radius:12px;padding:16px 20px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
              <div>
                <div style="font-weight:700;font-size:1rem;">${esc(p.name)} <span style="font-size:.7rem;font-family:var(--font-mono);color:${p.is_demo?'var(--accent-light)':'var(--positive)'};background:${p.is_demo?'rgba(212,175,55,.1)':'rgba(63,174,130,.1)'};padding:2px 8px;border-radius:10px;margin-left:6px;">${p.is_demo?'DEMO':'LIVE'}</span></div>
                <div style="font-size:.82rem;color:var(--muted);margin-top:3px;">${esc(p.notes||'')}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:1.2rem;font-weight:800;color:var(--accent);">${esc(p.currency)} ${Number(p.balance).toLocaleString()}</div>
                <div style="font-size:.72rem;color:var(--muted);font-family:var(--font-mono);">Created ${new Date(p.created_at).toLocaleDateString('en-GB')}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <button onclick="handleDeletePortfolio(${Number(p.id)})" style="padding:6px 14px;background:rgba(208,112,124,.1);border:1px solid rgba(208,112,124,.3);color:var(--negative);border-radius:6px;font-family:var(--font-body);font-size:.78rem;cursor:pointer;">Delete</button>
            </div>
          </div>
        `).join('')}
    </div>
  `;
}

async function handleCreatePortfolio() {
  const name     = document.getElementById('pf-name').value.trim();
  const balance  = document.getElementById('pf-balance').value;
  const currency = document.getElementById('pf-currency').value;
  const notes    = document.getElementById('pf-notes').value.trim();
  const isDemo_p = document.getElementById('pf-demo').value === 'true';
  if (!name) { showToast('Please enter a portfolio name', 'error'); return; }
  const result = await createPortfolio(name, balance, currency, notes, isDemo_p);
  if (result) {
    document.getElementById('pf-name').value = '';
    document.getElementById('pf-balance').value = '';
    document.getElementById('pf-notes').value = '';
    await renderDashPortfolios();
  }
}

async function handleDeletePortfolio(id) {
  if (!confirm('Delete this portfolio?')) return;
  await deletePortfolio(id);
  await renderDashPortfolios();
}

function retakeTest() {
  quizState.answers = {};
  quizState.currentQ = 0;
  showQuizScreen();
}

function goNextTrack() {
  const order = ['beginner','intermediate','expert'];
  const next = order[order.indexOf(quizState.track)+1];
  if(next) startTrack(next);
}

function downloadCert() {
  const el = document.getElementById('cert-display');
  const certContent = el.innerText;
  const blob = new Blob([
    `WORLDBANKFX\n${'='.repeat(50)}\n${certContent}\n${'='.repeat(50)}\nVisit: worldbankfx.ugfx.workers.dev`
  ], {type:'text/plain'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `WBFx_Certificate_${quizState.track}_${Date.now()}.txt`;
  a.click();
  showToast('Certificate downloaded! 🎓','success');
}

function shareCert() {
  const t = CURRICULUM[quizState.track];
  const text = `I just passed the ${t.name} Aptitude Test at WorldBankFx's Free Forex Course! 🏆 Check out the course at worldbankfx.ugfx.workers.dev`;
  if(navigator.share) navigator.share({title:'My Forex Certificate',text});
  else { navigator.clipboard.writeText(text); showToast('Share text copied!','success'); }
}

// ============================================================
// AUTH SYSTEM
// ============================================================
function showAuth(context) {
  afterAuthAction = context;
  document.getElementById('auth-modal').classList.add('open');
  showLogin();
}

function closeAuth() {
  document.getElementById('auth-modal').classList.remove('open');
  document.getElementById('login-error').textContent = '';
  document.getElementById('reg-error').textContent = '';
}

function showLogin() {
  document.getElementById('auth-login-view').style.display = 'block';
  document.getElementById('auth-register-view').style.display = 'none';
}

function showRegister() {
  document.getElementById('auth-login-view').style.display = 'none';
  document.getElementById('auth-register-view').style.display = 'block';
}

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if(!email || !password) { document.getElementById('login-error').textContent = 'Please fill all fields.'; return; }
  document.getElementById('login-btn-text').innerHTML = '<span class="loading-spinner"></span>';

  if(isDemo()) {
    // Demo mode
    currentUser = { id:'demo-1', email, user_metadata:{full_name: email.split('@')[0]} };
    currentToken = 'demo';
    localStorage.setItem('wbfx_user', JSON.stringify({user:currentUser, token:currentToken}));
    document.getElementById('login-btn-text').textContent = 'Sign In';
    closeAuth();
    updateUserBtn();
    showToast('Signed in (demo mode) ✅','success');
    if(afterAuthAction==='quiz') { document.getElementById('quiz-auth-prompt').style.display='none'; }
    return;
  }

  try {
    const res = await sbAuth('token?grant_type=password', {email, password});
    document.getElementById('login-btn-text').textContent = 'Sign In';
    if(res.error) { document.getElementById('login-error').textContent = res.error.message || 'Login failed.'; return; }
    if(!res.access_token) { document.getElementById('login-error').textContent = 'Please confirm your email before signing in.'; return; }
    currentUser = res.user;
    currentToken = res.access_token;
    localStorage.setItem('wbfx_user', JSON.stringify({user:currentUser, token:currentToken}));
    closeAuth();
    updateUserBtn();
    showToast('Welcome back! ✅','success');
    if(afterAuthAction==='quiz') { document.getElementById('quiz-auth-prompt').style.display='none'; }
  } catch(e) {
    document.getElementById('login-btn-text').textContent = 'Sign In';
    document.getElementById('login-error').textContent = 'Connection error. Please try again.';
  }
}

async function doRegister() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  if(!name || !email || !password) { document.getElementById('reg-error').textContent = 'Please fill all fields.'; return; }
  if(password.length < 6) { document.getElementById('reg-error').textContent = 'Password must be at least 6 characters.'; return; }
  document.getElementById('reg-btn-text').innerHTML = '<span class="loading-spinner"></span>';

  if(isDemo()) {
    currentUser = { id:'demo-1', email, user_metadata:{full_name:name} };
    currentToken = 'demo';
    localStorage.setItem('wbfx_user', JSON.stringify({user:currentUser, token:currentToken}));
    document.getElementById('reg-btn-text').textContent = 'Create Account';
    closeAuth();
    updateUserBtn();
    showToast('Account created (demo mode) 🎓','success');
    if(afterAuthAction==='quiz') { document.getElementById('quiz-auth-prompt').style.display='none'; }
    return;
  }

  try {
    const res = await sbAuth('signup', {email, password, data:{full_name:name}});
    document.getElementById('reg-btn-text').textContent = 'Create Account';
    if(res.error) { document.getElementById('reg-error').textContent = res.error.message || 'Registration failed.'; return; }
    if(!res.access_token) {
      closeAuth();
      showToast('Account created! Check your email to confirm 📧','success');
      return;
    }
    currentUser = res.user;
    currentToken = res.access_token;
    localStorage.setItem('wbfx_user', JSON.stringify({user:currentUser, token:currentToken}));
    closeAuth();
    updateUserBtn();
    showToast('Welcome to the class! 🎓','success');
    if(afterAuthAction==='quiz') { document.getElementById('quiz-auth-prompt').style.display='none'; }
  } catch(e) {
    document.getElementById('reg-btn-text').textContent = 'Create Account';
    document.getElementById('reg-error').textContent = 'Connection error. Please try again.';
  }
}

function updateUserBtn() {
  const btnDef = document.getElementById('user-btn-default');
  const txtDef = document.getElementById('user-btn-text-default');
  const dashItem = document.getElementById('dashboard-nav-item');
  const mobileDashItem = document.getElementById('mobile-dashboard-nav-item');
  const mobileUserBtn = document.getElementById('mobile-user-btn');
  const mobileUserTxt = document.getElementById('mobile-user-btn-text');

  if(currentUser) {
    const name = currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'User';
    if(txtDef) txtDef.textContent = name;
    if(btnDef) btnDef.onclick = logout;
    if(dashItem) dashItem.style.display = 'list-item';
    if(mobileUserTxt) mobileUserTxt.textContent = name;
    if(mobileUserBtn) mobileUserBtn.onclick = function(e){ e.preventDefault(); toggleMobileMenu(); logout(); };
    if(mobileDashItem) mobileDashItem.style.display = 'list-item';
  } else {
    if(txtDef) txtDef.textContent = 'Sign In';
    if(btnDef) btnDef.onclick = showAuth;
    if(dashItem) dashItem.style.display = 'none';
    if(mobileUserTxt) mobileUserTxt.textContent = 'Sign In';
    if(mobileUserBtn) mobileUserBtn.onclick = function(e){ e.preventDefault(); toggleMobileMenu(); showAuth(); };
    if(mobileDashItem) mobileDashItem.style.display = 'none';
  }
}

function logout() {
  if(!confirm('Sign out?')) return;
  currentUser = null;
  currentToken = null;
  localStorage.removeItem('wbfx_user');
  updateUserBtn();
  showToast('Signed out.','success');
}

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type='success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  setTimeout(()=>el.classList.remove('show'), 3500);
}

// ── Theme ──

// ── Mobile Nav ──

// ── Payment Modal ──
// PayPal hosted button (same open-amount button as the homepage). One button, buyers type the amount.
const PAYPAL_HOSTED = { playbook: 'UBH5Q4VUHKNWN', room: 'UBH5Q4VUHKNWN' };
function renderPayPal(key) {
  const box = document.getElementById('paypalHosted');
  box.innerHTML = '';
  const id = PAYPAL_HOSTED[key];
  if (!id) return false;
  if (!(window.paypal && window.paypal.HostedButtons)) return false;
  box.innerHTML = '<div id="pp-' + id + '"></div>';
  try { window.paypal.HostedButtons({ hostedButtonId: id }).render('#pp-' + id); return true; } catch (e) { return false; }
}
function openPayment(product, price) {
  document.getElementById('modalProductName').textContent = product;
  document.getElementById('modalPrice').textContent = price;
  const ppKey = product.indexOf('Playbook') !== -1 ? 'playbook' : 'room';
  const ppHosted = renderPayPal(ppKey);
  document.getElementById('ppAmountNote').textContent = PAYPAL_HOSTED[ppKey] ? ('On the PayPal window, type exactly ' + price + ' as the amount, then send me your receipt to get your product.') : '';
  if (!ppHosted && PAYPAL_HOSTED[ppKey]) {
    let tries = 0;
    const iv = setInterval(() => { tries++; if (renderPayPal(ppKey) || tries > 50) clearInterval(iv); }, 300);
  }
  document.getElementById('paymentModal').style.display = 'flex';
  document.getElementById('whatsappBtn').href = `https://wa.me/256783354348?text=${encodeURIComponent('Hi! I want to purchase: '+product+' ('+price+'). Please send payment details.')}`;
  document.getElementById('emailBtn').href = `mailto:unlimited.worldbankfx@gmail.com?subject=${encodeURIComponent('Purchase: '+product)}&body=${encodeURIComponent('Hi,\n\nI would like to purchase:\n'+product+' — '+price+'\n\nPlease confirm payment details.\n\nThank you!')}`;
}
function closePayment() {
  document.getElementById('paymentModal').style.display = 'none';
}
document.getElementById('paymentModal').addEventListener('click', e => {
  if (e.target === document.getElementById('paymentModal')) closePayment();
});

// ── Brokers Modal ──
document.getElementById('brokersModal').addEventListener('click', e => {
  if (e.target === document.getElementById('brokersModal')) closeBrokers();
});

// ── Back to Top ──
window.addEventListener('scroll', () => {
  document.getElementById('backToTop').classList.toggle('show', window.pageYOffset > 300);
});

// ── Keyboard Nav ──
document.addEventListener('keydown', e => {
  if(document.getElementById('screen-lesson').style.display !== 'none') {
    if(e.key==='ArrowRight') nextLesson();
    if(e.key==='ArrowLeft') prevLesson();
  }
});

// Init
showScreen('landing');
