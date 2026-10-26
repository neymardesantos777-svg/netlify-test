// ── Mobile Nav ──
    document.addEventListener('click', function(e) {
      const nav = document.getElementById('mobileNav');
      const btn = document.querySelector('.mobile-menu-btn');
      if (nav.classList.contains('active') && !nav.contains(e.target) && !btn.contains(e.target)) {
        nav.classList.remove('active');
      }
    });

    // ── Playbook Payment Modal ──
    function openPayment(product, price) {
      document.getElementById('modalProductName').textContent = product;
      document.getElementById('modalPrice').textContent = price;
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

    // ── Plan pricing (static — no billing toggle, annual price shown directly in its own card)
    let activePlan = 'quarterly';

    const plans = {
      monthly:   { price: '$14.99', note: 'per month, billed monthly' },
      quarterly: { price: '$29.99', note: 'one payment · 3 months access' },
      yearly:    { price: '$89.99', note: '~$7.50/month, billed yearly' },
    };

    const waMsg = (plan, price) =>
      encodeURIComponent(`Hi! I want to upgrade my TradeMate Journal to PRO.\n\nPlan: ${plan}\nAmount: ${price}\n\nPlease confirm payment instructions. Thank you!`);

    const emHref = (plan, price) =>
      `mailto:unlimited.worldbankfx@gmail.com?subject=${encodeURIComponent('TradeMate Pro Upgrade — ' + plan)}&body=${encodeURIComponent(`Hi WorldBankFx,\n\nI want to upgrade my TradeMate Journal to Pro.\n\nPlan: ${plan}\nAmount: ${price}\n\nPlease send payment instructions.\n\nThank you!`)}`;

    function openModal(plan) {
      activePlan = plan;
      const p = plans[plan];
      const labels = { monthly: 'Monthly Plan', quarterly: '3-Month Bundle', yearly: 'Annual Plan' };

      document.getElementById('modalPlanLabel').innerHTML = 'TradeMate Pro — ' + labels[plan];
      document.getElementById('modalPriceDisplay').textContent = p.price;
      document.getElementById('modalPriceNote').textContent = p.note;

      document.getElementById('waBtn').href = `https://wa.me/256783354348?text=${waMsg(labels[plan], p.price)}`;
      document.getElementById('emBtn').href = emHref(labels[plan], p.price);

      document.getElementById('payModal').classList.add('show');
    }

    function closeModal() {
      document.getElementById('payModal').classList.remove('show');
    }

    function trackPayment(method) {
      // Close modal after tiny delay so link fires
      setTimeout(closeModal, 300);
    }

    document.getElementById('payModal').addEventListener('click', e => {
      if (e.target === document.getElementById('payModal')) closeModal();
    });

    function toggleFaq(btn) {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    }

    // Handle ?plan= query param from / button
    const urlPlan = new URLSearchParams(window.location.search).get('plan');
    if (urlPlan && ['monthly','quarterly','yearly'].includes(urlPlan)) {
      window.addEventListener('DOMContentLoaded', () => openModal(urlPlan));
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
