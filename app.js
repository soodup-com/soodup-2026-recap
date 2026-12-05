(() => {
  const faNum = new Intl.NumberFormat('fa-IR');
  const toFaDigits = (val) => String(val).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

  const scroller = document.getElementById('story-scroller');
  const slides = Array.from(document.querySelectorAll('.story-slide'));
  const stages = slides.map(s => s.querySelector('.stage'));
  const segs = Array.from(document.querySelectorAll('.story-seg'));
  const sideDots = Array.from(document.querySelectorAll('.side-dot'));
  const counterEl = document.getElementById('slide-counter');
  const chapterLabelEl = document.getElementById('nav-chapter-label');
  const prevBtn = document.getElementById('prev-slide-btn');
  const nextBtn = document.getElementById('next-slide-btn');
  const autoplayBtn = document.getElementById('autoplay-btn');
  const autoplayIcon = document.getElementById('autoplay-icon');
  const autoplayText = document.getElementById('autoplay-text');

  const state = {
    currentSlide: 0,
    autoPlay: false,
    autoStartTs: 0,
    autoDuration: 5600,
    rafId: 0,
    profitCohort: 'all',
    persona: {
      symbol: 'gold',
      hold: 'scalp',
      session: 'ny'
    }
  };

  // Build 100-dot trader crowd matrix on Slide 03
  const crowdGrid = document.getElementById('crowd-grid');
  const crowdDots = [];
  if (crowdGrid) {
    for (let i = 0; i < 100; i++) {
      const dot = document.createElement('i');
      dot.className = 'crowd-dot';
      crowdGrid.appendChild(dot);
      crowdDots.push(dot);
    }
  }

  function renderProfitCohort() {
    const pct = state.profitCohort === 'all' ? 13 : 8;
    const circumference = 2 * Math.PI * 46;
    const offset = circumference * (1 - pct / 100);
    const ringMeter = document.getElementById('profit-ring-meter');
    const ringLabel = document.getElementById('profit-ring-label');
    const ringSub = document.getElementById('profit-ring-sub');
    const headNum = document.getElementById('profit-headline-num');
    const detailPill = document.getElementById('profit-detail-pill');

    if (ringMeter) ringMeter.style.strokeDashoffset = String(offset.toFixed(1));
    if (ringLabel) ringLabel.textContent = toFaDigits(pct) + '٪';
    if (ringSub) ringSub.textContent = state.profitCohort === 'all' ? 'کل فعالان ۲۰۲۶' : 'تازه‌واردهای ۲۰۲۶';
    if (headNum) headNum.textContent = toFaDigits(pct) + ' نفر';
    if (detailPill) {
      detailPill.textContent = state.profitCohort === 'all'
        ? '۱۳٪ از کل معامله‌گران فعال ۲۰۲۶ سود کردند'
        : '۸٪ از کاربران تازه‌وارد سال ۲۰۲۶ سود کردند';
    }

    crowdDots.forEach((dot, idx) => {
      dot.style.transitionDelay = (idx * 5) + 'ms';
      dot.classList.toggle('is-win', idx < pct);
    });

    document.querySelectorAll('.seg-tab').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.cohort === state.profitCohort);
    });
  }

  // Animate numeric counters inside active slide
  const activeCounterTimers = new WeakMap();
  function animateSlideCounters(slideEl) {
    const counters = slideEl.querySelectorAll('.js-counter');
    counters.forEach(el => {
      const prevRaf = activeCounterTimers.get(el);
      if (prevRaf) cancelAnimationFrame(prevRaf);

      const target = Number(el.dataset.target || 0);
      const suffix = el.dataset.suffix || '';
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.textContent = faNum.format(target) + suffix;
        return;
      }
      const start = performance.now();
      const duration = 900;
      const step = (now) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = Math.round(target * eased);
        el.textContent = faNum.format(val) + suffix;
        if (p < 1) {
          activeCounterTimers.set(el, requestAnimationFrame(step));
        }
      };
      activeCounterTimers.set(el, requestAnimationFrame(step));
    });
  }

  function updateStoryBars(progressOverride) {
    segs.forEach((seg, idx) => {
      seg.classList.toggle('is-past', idx < state.currentSlide);
      seg.classList.toggle('is-active', idx === state.currentSlide);
      if (idx === state.currentSlide) {
        const prog = typeof progressOverride === 'number' ? progressOverride : 1;
        seg.style.setProperty('--seg-progress', String(prog));
      } else {
        seg.style.removeProperty('--seg-progress');
      }
    });
    sideDots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === state.currentSlide);
    });
  }

  function activateSlide(index) {
    if (index < 0 || index >= slides.length) return;
    const changed = state.currentSlide !== index;
    state.currentSlide = index;

    slides.forEach((sl, idx) => {
      sl.classList.toggle('is-active', idx === index);
    });

    const activeSlide = slides[index];
    const theme = activeSlide.dataset.theme || 'dark';
    document.body.dataset.theme = theme;

    if (counterEl) {
      const cur = toFaDigits(String(index + 1).padStart(2, '0'));
      counterEl.textContent = cur + ' / ۱۰';
    }
    if (chapterLabelEl) {
      chapterLabelEl.textContent = activeSlide.dataset.label || '';
    }
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === slides.length - 1;

    updateStoryBars(state.autoPlay ? 0.02 : 1);

    if (changed) {
      animateSlideCounters(activeSlide);
      if (index === 2) renderProfitCohort();
      if (state.autoPlay) {
        state.autoStartTs = performance.now();
      }
    }
  }

  function goToSlide(index) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    slides[clamped].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Continuous Scroll-Driven Parallax & Scale Effect
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scrollTicking = false;
  scroller.addEventListener('scroll', () => {
    if (reducedMotion.matches || scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const vh = scroller.clientHeight || window.innerHeight || 1;
      const st = scroller.scrollTop;
      for (let i = 0; i < slides.length; i++) {
        const stage = stages[i];
        if (!stage) continue;
        const offset = (slides[i].offsetTop - st) / vh;
        if (Math.abs(offset) <= 1.2) {
          const py = Math.round(offset * -28);
          const sc = (1 - Math.min(0.06, Math.abs(offset) * 0.05)).toFixed(3);
          stage.style.setProperty('--parallax-y', py + 'px');
          stage.style.setProperty('--parallax-scale', sc);
        }
      }
      scrollTicking = false;
    });
  }, { passive: true });

  // IntersectionObserver to sync locked scroll sections
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.52) {
        const idx = Number(entry.target.dataset.index || 0);
        activateSlide(idx);
      }
    });
  }, {
    root: scroller,
    threshold: [0.52, 0.75]
  });

  slides.forEach(sl => observer.observe(sl));

  // Auto-Play Story Engine
  function stopAutoPlay() {
    if (!state.autoPlay) return;
    state.autoPlay = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = 0;
    if (autoplayBtn) {
      autoplayBtn.classList.remove('is-playing');
      autoplayBtn.setAttribute('aria-pressed', 'false');
    }
    if (autoplayIcon) autoplayIcon.textContent = '▶';
    if (autoplayText) autoplayText.textContent = 'پخش استوری';
    updateStoryBars(1);
  }

  function tickAutoPlay(now) {
    if (!state.autoPlay) return;
    const elapsed = now - state.autoStartTs;
    const prog = Math.min(1, elapsed / state.autoDuration);
    updateStoryBars(prog);
    if (prog >= 1) {
      if (state.currentSlide < slides.length - 1) {
        state.autoStartTs = now;
        goToSlide(state.currentSlide + 1);
      } else {
        stopAutoPlay();
        return;
      }
    }
    state.rafId = requestAnimationFrame(tickAutoPlay);
  }

  function startAutoPlay() {
    if (state.currentSlide === slides.length - 1) {
      goToSlide(0);
    }
    state.autoPlay = true;
    state.autoStartTs = performance.now();
    if (autoplayBtn) {
      autoplayBtn.classList.add('is-playing');
      autoplayBtn.setAttribute('aria-pressed', 'true');
    }
    if (autoplayIcon) autoplayIcon.textContent = '❚❚';
    if (autoplayText) autoplayText.textContent = 'توقف استوری';
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(tickAutoPlay);
  }

  if (autoplayBtn) {
    autoplayBtn.addEventListener('click', () => {
      if (state.autoPlay) stopAutoPlay();
      else startAutoPlay();
    });
  }

  // Pause auto-play on manual user scroll gestures
  ['wheel', 'touchstart'].forEach(evt => {
    scroller.addEventListener(evt, () => {
      if (state.autoPlay) stopAutoPlay();
    }, { passive: true });
  });

  // Navigation controls
  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoPlay();
      goToSlide(Number(btn.dataset.goto || 0));
    });
  });

  const startBtn = document.getElementById('start-recap-btn');
  if (startBtn) {
    startBtn.addEventListener('click', () => goToSlide(1));
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      stopAutoPlay();
      goToSlide(state.currentSlide - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      stopAutoPlay();
      goToSlide(state.currentSlide + 1);
    });
  }

  window.addEventListener('keydown', (e) => {
    const modal = document.getElementById('method-modal');
    if (modal && modal.classList.contains('is-open')) {
      if (e.key === 'Escape') modal.classList.remove('is-open');
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      stopAutoPlay();
      goToSlide(state.currentSlide + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      stopAutoPlay();
      goToSlide(state.currentSlide - 1);
    }
  });

  // Slide 01 Modal
  const methodModal = document.getElementById('method-modal');
  const openMethodBtn = document.getElementById('open-method-btn');
  const closeMethodBtn = document.getElementById('close-method-btn');

  if (openMethodBtn && methodModal) {
    openMethodBtn.addEventListener('click', () => {
      stopAutoPlay();
      methodModal.classList.add('is-open');
    });
  }
  if (closeMethodBtn && methodModal) {
    closeMethodBtn.addEventListener('click', () => {
      methodModal.classList.remove('is-open');
    });
  }
  if (methodModal) {
    methodModal.addEventListener('click', (e) => {
      if (e.target === methodModal) methodModal.classList.remove('is-open');
    });
  }

  // Slide 02 Country Comparison Interaction
  const countryCompareText = document.getElementById('country-compare-text');
  document.querySelectorAll('.country-row').forEach(row => {
    row.addEventListener('click', () => {
      document.querySelectorAll('.country-row').forEach(r => r.classList.remove('is-selected'));
      row.classList.add('is-selected');
      const code = row.dataset.country;
      const num = Number(row.dataset.num || 57);
      const name = row.dataset.name || '';
      if (!countryCompareText) return;
      if (code === 'IR') {
        countryCompareText.textContent = 'ایران با ۵۷ هزار تریدر فعال: ۱٫۶ برابر اسپانیا و نزدیک به کل بازار آلمان (۶۳ هزار).';
      } else if (num > 57) {
        const ratio = (num / 57).toFixed(1).replace('.', '٫');
        countryCompareText.textContent = name + ' (' + toFaDigits(num) + ' هزار) حدود ' + toFaDigits(ratio) + ' برابر بازار فعال ایران است؛ توجه کنید تعریف فعالیت در گزارش‌ها متفاوت است.';
      } else {
        const ratio = (57 / num).toFixed(1).replace('.', '٫');
        countryCompareText.textContent = 'بازار فعال ایران (۵۷ هزار) حدود ' + toFaDigits(ratio) + ' برابر بازار ' + name + ' (' + toFaDigits(num) + ' هزار) است.';
      }
    });
  });

  // Slide 03 Cohort Tabs
  document.querySelectorAll('.seg-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.profitCohort = tab.dataset.cohort || 'all';
      renderProfitCohort();
    });
  });

  // Slide 04 Symbol Cards
  const symNotes = {
    XAUUSD: 'طلا با ۴۷٪ سهم، بی‌رقیب‌ترین نماد سال بود و بخش بزرگی از ۳۳٪ تریدرهای تک‌نمادی فقط طلا معامله کردند.',
    EURUSD: 'جفت‌ارز کلاسیک EURUSD با ۱۳٪ از کل معاملات، با فاصله در رتبهٔ دوم محبوب‌ترین نمادها ایستاد.',
    BTC: 'بیت‌کوین در حساب‌های فارکس ۵٫۵٪ از کل معاملات تریدرهای ایرانی را به خود اختصاص داد.',
    OTHER: 'سایر نمادها (شاخص‌ها، سایر جفت‌ارزها و کامودیتی‌ها) مجموعاً ۳۴٫۵٪ از معاملات سال را ساختند.'
  };
  const symFocusNote = document.getElementById('sym-focus-note');
  document.querySelectorAll('.sym-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sym-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const key = btn.dataset.sym || 'XAUUSD';
      if (symFocusNote && symNotes[key]) {
        symFocusNote.textContent = symNotes[key];
      }
    });
  });

  // Slide 05 Gold Buy/Sell Inspector
  const goldBuyBtn = document.getElementById('gold-buy-btn');
  const goldSellBtn = document.getElementById('gold-sell-btn');
  const goldCaption = document.getElementById('gold-side-caption');
  [goldBuyBtn, goldSellBtn].forEach(btn => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      const side = btn.dataset.side;
      if (side === 'buy') {
        goldBuyBtn.classList.remove('is-dim');
        goldSellBtn.classList.add('is-dim');
        if (goldCaption) goldCaption.textContent = '۵۳ درصد از معاملات طلا در جهت خرید (Buy) باز شدند؛ تمایل غالب به صعود اونس.';
      } else {
        goldSellBtn.classList.remove('is-dim');
        goldBuyBtn.classList.add('is-dim');
        if (goldCaption) goldCaption.textContent = '۴۷ درصد از معاملات طلا در جهت فروش (Sell) باز شدند؛ شکار اصلاح‌ها و ریزش‌های شارپ.';
      }
    });
  });

  // Slide 09 Replay Gold Crash
  const replayShockBtn = document.getElementById('replay-shock-btn');
  const shockPath = document.getElementById('shock-path');
  if (replayShockBtn && shockPath) {
    replayShockBtn.addEventListener('click', () => {
      shockPath.classList.remove('animate-draw');
      void shockPath.getBoundingClientRect();
      shockPath.classList.add('animate-draw');
    });
  }

  // Slide 10 Persona Self-Comparator & Share Copy
  const personaResultEl = document.getElementById('persona-result');
  function renderPersona() {
    const symMap = {
      gold: '۴۷٪ شکارچیان طلا (XAUUSD)',
      eur: '۱۳٪ معامله‌گران یورو به دلار (EURUSD)',
      other: '۴۰٪ معامله‌گران بیت‌کوین و سایر نمادها'
    };
    const holdMap = {
      scalp: 'بیش از ۴۱٪ اسکلپرهای زیر ۵ دقیقه',
      day: '۹۸٪ تریدرهای روزانه (کمتر از یک روز)',
      swing: 'جمع خاص ۲٪ معامله‌گران صبور (بیش از یک روز)'
    };
    const sesMap = {
      ny: '۵۱٪ فعالان سشن پرنوسان نیویورک',
      other: '۴۹٪ معامله‌گران سشن‌های لندن و آسیا'
    };
    const text = 'شما هم‌مسیر با ' + symMap[state.persona.symbol] + '، جزو ' + holdMap[state.persona.hold] + ' و همراه با ' + sesMap[state.persona.session] + ' در بازار ۵۷ هزار نفری فارکس ایران هستید!';
    if (personaResultEl) personaResultEl.textContent = text;
    return text;
  }

  document.querySelectorAll('.p-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const grp = chip.dataset.pGroup;
      const val = chip.dataset.pVal;
      if (!grp || !val) return;
      state.persona[grp] = val;
      document.querySelectorAll('.p-chip[data-p-group="' + grp + '"]').forEach(c => {
        c.classList.toggle('is-active', c === chip);
      });
      renderPersona();
    });
  });

  const copyBtn = document.getElementById('copy-recap-btn');
  const toastEl = document.getElementById('toast-msg');
  let toastTimer = 0;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const summary = '📊 ریکپ فارکس ۲۰۲۶ سودآپ:\n' + renderPersona() + '\nسودآپ، خانه امن تریدرهای فارکس | soodup.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).then(() => {
          showToast('کارت ریکپ ۲۰۲۶ شما کپی شد!');
        }).catch(() => fallbackCopy(summary));
      } else {
        fallbackCopy(summary);
      }
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('کارت ریکپ ۲۰۲۶ شما کپی شد!');
    } catch (err) {
      showToast('امکان کپی خودکار نبود.');
    }
    document.body.removeChild(ta);
  }

  // Initialize first slide & visuals immediately
  renderProfitCohort();
  renderPersona();
  animateSlideCounters(slides[0]);
  updateStoryBars(1);
})();
