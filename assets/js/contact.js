// ── Mobile Nav ──
    document.addEventListener('click', function(e) {
      const nav = document.getElementById('mobileNav');
      const btn = document.querySelector('.mobile-menu-btn');
      if (nav.classList.contains('active') && !nav.contains(e.target) && !btn.contains(e.target)) {
        nav.classList.remove('active');
      }
    });

    // ── Brokers Modal ──
    document.getElementById('brokersModal').addEventListener('click', e => {
      if (e.target === document.getElementById('brokersModal')) closeBrokers();
    });

    // ── Back to Top ──
    window.addEventListener('scroll', () => {
      document.getElementById('backToTop').classList.toggle('show', window.pageYOffset > 300);
    });
