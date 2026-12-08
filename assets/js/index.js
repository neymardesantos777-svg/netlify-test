// ── Mobile Nav ──

    // ── Clocks ──
    function updateClocks() {
      const now = new Date();
      const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
      function setCity(id, tz, openH, closeH) {
        const d = new Date(now.toLocaleString('en-US',{timeZone:tz}));
        document.getElementById(id+'Time').textContent = d.toLocaleTimeString('en-US',{hour12:false});
        document.getElementById(id+'Day').textContent = days[d.getDay()];
        const h = d.getHours(), day = d.getDay();
        const weekend = day===0||day===6;
        const open = !weekend && h>=openH && h<closeH;
        document.getElementById(id+'Status').textContent = weekend ? 'Weekend' : (open ? '● Open' : '● Closed');
        document.getElementById(id+'Status').className = 'clock-status ' + (open ? 'open' : 'closed');
      }
      setCity('tokyo','Asia/Tokyo',9,18);
      setCity('london','Europe/London',8,17);
      setCity('newYork','America/New_York',8,17);
    }
    setInterval(updateClocks,1000);
    updateClocks();

    // ── Payment Modal ──
    // Paste your real PayPal payment-button / payment-link URLs between the quotes.
    // While a link is empty, the PayPal button stays hidden and buyers use the PayPal email shown below.
    const PAYPAL_LINKS = { playbook: '', room: '' };
    // PayPal hosted button IDs. One button per product (each button carries its own price).
    // playbook = the $9.99 Playbook button. room = add the $39.99/month Subscribe button ID when you create it.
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
      document.getElementById('paymentModal').style.display = 'flex';
      const ppBtn = document.getElementById('paypalBtn');
      const ppKey = product.indexOf('Playbook') !== -1 ? 'playbook' : 'room';
      const hosted = renderPayPal(ppKey);
      document.getElementById('ppAmountNote').textContent = PAYPAL_HOSTED[ppKey] ? ('On the PayPal window, type exactly ' + price + ' as the amount, then send me your receipt to get your product.') : '';
      const ppLink = PAYPAL_LINKS[ppKey];
      if (!hosted && PAYPAL_HOSTED[ppKey]) {
        let tries = 0;
        const iv = setInterval(() => { tries++; if (renderPayPal(ppKey) || tries > 50) clearInterval(iv); }, 300);
      }
      if (!hosted && ppLink) { ppBtn.href = ppLink; ppBtn.style.display = 'flex'; } else { ppBtn.style.display = 'none'; }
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

    // ── Direct payment links (for Telegram, YouTube, etc.) ──
    // worldbankfx.ugfx.workers.dev/#buy-playbook  and  worldbankfx.ugfx.workers.dev/#join-room open the payment window.
    function checkPayHash() {
      const h = window.location.hash;
      if (h === '#buy-playbook') openPayment('Trading Playbook PDF — 5 Pages', '$9.99');
      else if (h === '#join-room') openPayment('Daily Live Room — 1 Month', '$39.99');
    }
    checkPayHash();
    window.addEventListener('hashchange', checkPayHash);

    // ── Back to Top ──
    window.addEventListener('scroll', () => {
      document.getElementById('backToTop').classList.toggle('show', window.pageYOffset > 300);
    });

    // ── Canvas Animation ──
    (function() {
      const canvas = document.getElementById('forexCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let W, H;
      function resize() { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight; }
      resize();
      window.addEventListener('resize', resize);

      const LIGHT = {
        bg: '#ffffff', wash: 'rgba(201,162,39,0.045)',
        grid: 'rgba(14,33,56,0.055)', vgrid: 'rgba(14,33,56,0.035)',
        fillTop: 'rgba(201,162,39,0.10)', fillMid: 'rgba(201,162,39,0.025)',
        line: 'rgba(201,162,39,0.85)', glow: 'rgba(201,162,39,0.22)',
        dot: '#c9a227', pulse: '201,162,39',
        pairLabel: 'rgba(201,162,39,0.34)', subLabel: 'rgba(14,33,56,0.20)',
        up: 'rgba(31,138,95,0.9)', down: 'rgba(177,65,76,0.9)'
      };
      const POINTS = 120;
      const history = [];
      let seed = 1.08420;
      for (let i = 0; i < POINTS; i++) {
        seed += (Math.random() - 0.472) * 0.0018;
        history.push(seed);
      }
      let liveY = history[POINTS - 1];
      let liveVel = 0;
      const levels = [0.28, 0.42, 0.56, 0.70];
      let t = 0;
      let frameCount = 0;

      function drawBase(P) {
        ctx.fillStyle = P.bg;
        ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(0, H * 0.5, 0, 0, H * 0.5, W * 0.55);
        g.addColorStop(0, P.wash);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      function drawGrid(P) {
        ctx.lineWidth = 0.5;
        ctx.setLineDash([6, 14]);
        levels.forEach(l => {
          const y = H * 0.12 + l * (H * 0.76);
          ctx.strokeStyle = P.grid;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        });
        ctx.setLineDash([]);
        const cols = 6;
        for (let i = 1; i < cols; i++) {
          const x = (i / cols) * W;
          ctx.strokeStyle = P.vgrid;
          ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        }
      }

      function drawPriceLine(P) {
        frameCount++;
        liveVel += (Math.random() - 0.472) * 0.000028;
        liveVel *= 0.94;
        liveY += liveVel;
        if (frameCount % 3 === 0) {
          history.shift();
          history.push(liveY);
        }

        const minP = Math.min(...history);
        const maxP = Math.max(...history);
        const range = maxP - minP || 0.001;
        const pad = { t: H * 0.18, b: H * 0.18 };
        const chartH = H - pad.t - pad.b;
        const xStep = W / (POINTS - 1);
        const toY = v => pad.t + chartH - ((v - minP) / range) * chartH;
        const pts = history.map((v, i) => ({ x: i * xStep, y: toY(v) }));

        const fillGrad = ctx.createLinearGradient(0, pad.t, 0, H - pad.b);
        fillGrad.addColorStop(0,   P.fillTop);
        fillGrad.addColorStop(0.6, P.fillMid);
        fillGrad.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.fillStyle = fillGrad;
        ctx.beginPath();
        pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.shadowBlur = 6;
        ctx.shadowColor = P.glow;
        ctx.strokeStyle = P.line;
        ctx.lineWidth = 1.3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke();
        ctx.restore();

        const head = pts[pts.length - 1];
        const pulse = (Math.sin(t * 0.06) + 1) / 2;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 6 + pulse * 4, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${P.pulse},${0.14 + pulse * 0.12})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(head.x, head.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = P.dot;
        ctx.fill();

        const priceStr = liveY.toFixed(5);
        const isUp = history[POINTS - 1] >= history[POINTS - 2];
        const labelX = head.x - 58;
        const labelY = head.y - 14;
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = isUp ? P.up : P.down;
        ctx.fillText((isUp ? '▲ ' : '▼ ') + priceStr, labelX, labelY);

        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.fillStyle = P.pairLabel;
        ctx.fillText('EUR/USD', 28, 38);
        ctx.font = '400 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = P.subLabel;
        ctx.fillText('1H  ·  LIVE', 28, 54);
      }

      function animate() {
        t++;
        const P = LIGHT;
        drawBase(P);
        drawGrid(P);
        drawPriceLine(P);
        if (reduce) return;
        if (document.hidden) { running = false; return; }
        requestAnimationFrame(animate);
      }
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, running = true;
      document.addEventListener('visibilitychange', function () { if (!document.hidden && !running && !reduce) { running = true; animate(); } });
      animate();
    })();
