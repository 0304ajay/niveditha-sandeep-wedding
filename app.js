(() => {
  'use strict';

  const scrollProgress = document.getElementById('scrollProgress');
  const siteHeader = document.getElementById('siteHeader');
  const headerAudioBtn = document.getElementById('headerAudioBtn');
  const headerAudioLabel = document.getElementById('headerAudioLabel');
  const heroPlayBtn = document.getElementById('heroPlayBtn');
  const heroPlayLabel = document.getElementById('heroPlayLabel');
  const audioDock = document.getElementById('audioDock');
  const floatingAudioBtn = document.getElementById('floatingAudioBtn');
  const dockStatus = document.getElementById('dockStatus');
  const dockActionLabel = document.getElementById('dockActionLabel');
  const bgMusic = document.getElementById('bgMusic');
  const entranceCurtain = document.getElementById('entranceCurtain');
  const openCurtainBtn = document.getElementById('openCurtainBtn');
  const toastEl = document.getElementById('toast');

  let isPlaying = false;
  let isMuted = false;
  let autoplayBlocked = false;
  let userExplicitlyMuted = false;
  let fadeTimer = null;
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2600);
  }

  /* ========================================================================
     Scroll Progress & Header State
     ======================================================================== */
  function onScroll() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - doc.clientHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    scrollProgress.style.width = `${pct.toFixed(1)}%`;
    siteHeader.classList.toggle('is-scrolled', window.scrollY > 36);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ========================================================================
     Subtle 3D Parallax on Hero Photo Stage (Desktop Pointer)
     ======================================================================== */
  const heroStage = document.getElementById('heroStage');
  const primaryFrame = heroStage ? heroStage.querySelector('.stage-primary-frame') : null;
  if (heroStage && primaryFrame && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heroStage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = heroStage.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 6;
      const y = ((e.clientY - r.top) / r.height - 0.5) * -6;
      primaryFrame.style.transform = `rotateY(${x.toFixed(2)}deg) rotateX(${y.toFixed(2)}deg)`;
    });
    heroStage.addEventListener('pointerleave', () => {
      primaryFrame.style.transform = '';
    });
  }

  /* ========================================================================
     Instant Local MP3 Audio Controller (Naguva Nayana)
     ======================================================================== */
  function fadeVolume(targetVol, durationMs, onDone) {
    clearInterval(fadeTimer);
    const steps = 14;
    const stepMs = Math.max(15, Math.floor(durationMs / steps));
    const startVol = bgMusic.volume;
    const delta = (targetVol - startVol) / steps;
    let count = 0;

    fadeTimer = setInterval(() => {
      count += 1;
      bgMusic.volume = Math.max(0, Math.min(1, startVol + delta * count));
      if (count >= steps) {
        clearInterval(fadeTimer);
        bgMusic.volume = targetVol;
        if (onDone) onDone();
      }
    }, stepMs);
  }

  function syncAudioUI() {
    const active = isPlaying && !isMuted;

    headerAudioBtn.classList.toggle('is-paused', !active);
    audioDock.classList.toggle('is-paused', !active);
    headerAudioBtn.setAttribute('aria-pressed', String(active));
    floatingAudioBtn.setAttribute('aria-pressed', String(active));

    if (active) {
      headerAudioLabel.textContent = 'Mute';
      heroPlayLabel.textContent = 'Mute “Naguva Nayana”';
      dockStatus.textContent = 'Playing · Click to Mute';
      dockActionLabel.textContent = 'Mute';
    } else if (userExplicitlyMuted) {
      headerAudioLabel.textContent = 'Unmute';
      heroPlayLabel.textContent = 'Unmute “Naguva Nayana”';
      dockStatus.textContent = 'Muted · Click to Unmute';
      dockActionLabel.textContent = 'Unmute';
    } else if (autoplayBlocked) {
      headerAudioLabel.textContent = 'Play Music';
      heroPlayLabel.textContent = 'Play “Naguva Nayana”';
      dockStatus.textContent = 'Plays on first tap · Or click Play';
      dockActionLabel.textContent = 'Play';
    } else {
      headerAudioLabel.textContent = 'Play Music';
      heroPlayLabel.textContent = 'Play “Naguva Nayana”';
      dockStatus.textContent = 'Play Song';
      dockActionLabel.textContent = 'Play';
    }
  }

  function playMusic() {
    userExplicitlyMuted = false;
    autoplayBlocked = false;
    isMuted = false;
    bgMusic.muted = false;

    if (bgMusic.paused) {
      bgMusic.volume = 0.65;
      const p = bgMusic.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          isPlaying = true;
          autoplayBlocked = false;
          syncAudioUI();
        }).catch(() => {
          isPlaying = false;
          autoplayBlocked = true;
          syncAudioUI();
        });
      } else {
        isPlaying = true;
        syncAudioUI();
      }
    } else {
      isPlaying = true;
      fadeVolume(0.65, 250);
      syncAudioUI();
    }
  }

  function muteMusic() {
    userExplicitlyMuted = true;
    autoplayBlocked = false;
    isMuted = true;
    syncAudioUI();
    fadeVolume(0, 300, () => {
      bgMusic.muted = true;
    });
    showToast('Background music muted');
  }

  function toggleMusic(e) {
    if (e) e.stopPropagation();
    if (isPlaying && !isMuted) {
      muteMusic();
    } else {
      playMusic();
      showToast('Playing “Naguva Nayana Madhura Mouna”');
    }
  }

  headerAudioBtn.addEventListener('click', toggleMusic);
  heroPlayBtn.addEventListener('click', toggleMusic);
  floatingAudioBtn.addEventListener('click', toggleMusic);

  // Unlock audio automatically on the first touch, click, or keypress anywhere
  function removeUnlockListeners() {
    ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
      document.removeEventListener(evt, unlockAudioOnFirstGesture);
    });
  }

  function unlockAudioOnFirstGesture(e) {
    if (e.target.closest('#headerAudioBtn, #heroPlayBtn, #floatingAudioBtn, #openCurtainBtn')) return;
    if (userExplicitlyMuted) return;
    if (bgMusic.paused || !isPlaying || isMuted) {
      bgMusic.muted = false;
      bgMusic.volume = 0.65;
      const p = bgMusic.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          isPlaying = true;
          isMuted = false;
          autoplayBlocked = false;
          syncAudioUI();
          removeUnlockListeners();
        }).catch(() => {});
      }
    } else {
      removeUnlockListeners();
    }
  }
  ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
    document.addEventListener(evt, unlockAudioOnFirstGesture, { passive: true });
  });

  // Entrance Curtain Handler: synchronous play() guarantees instant audio on every browser
  function openInvitationCurtain() {
    if (!entranceCurtain || entranceCurtain.classList.contains('is-opening')) return;
    playMusic();
    removeUnlockListeners();
    entranceCurtain.classList.add('is-opening');
    document.body.classList.remove('curtain-locked');
    showerPetals();
    requestAnimationFrame(() => initScratchCard());
    setTimeout(() => {
      entranceCurtain.style.display = 'none';
    }, 1080);
  }

  if (openCurtainBtn) {
    openCurtainBtn.addEventListener('click', openInvitationCurtain);
  }

  // Also attempt instant autoplay immediately if browser permits it
  syncAudioUI();
  playMusic();

  /* ========================================================================
     Scroll Reveal Observer
     ======================================================================== */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ========================================================================
     Festive Petal Shower (on Scratch Reveal)
     ======================================================================== */
  function showerPetals() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const layer = document.createElement('div');
    layer.className = 'festive-rain';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);

    const colors = ['#c69c4d', '#e3c27f', '#9b2c3d', '#1d4a3c', '#f5ebd5'];
    for (let i = 0; i < 56; i += 1) {
      const bit = document.createElement('span');
      bit.className = 'festive-bit rose-petal';
      bit.style.setProperty('--color', colors[i % colors.length]);
      bit.style.setProperty('--x', `${(Math.random() * 94 + 3).toFixed(1)}vw`);
      bit.style.setProperty('--size', `${(6 + Math.random() * 6).toFixed(1)}px`);
      bit.style.setProperty('--dur', `${(1.5 + Math.random() * 1.1).toFixed(2)}s`);
      bit.style.setProperty('--delay', `${(Math.random() * 0.45).toFixed(2)}s`);
      bit.style.setProperty('--drift', `${(-120 + Math.random() * 240).toFixed(0)}px`);
      bit.style.setProperty('--spin', `${(220 + Math.random() * 520).toFixed(0)}deg`);
      layer.appendChild(bit);
    }

    setTimeout(() => layer.remove(), 3100);
  }

  /* ========================================================================
     Interactive Gold-Foil Scratch Card
     ======================================================================== */
  function initScratchCard() {
    const card = document.getElementById('scratchCard');
    const canvas = document.getElementById('scratchCanvas');
    const instantBtn = document.getElementById('instantRevealBtn');
    if (!canvas || !card || card.dataset.revealed === 'true') return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    grad.addColorStop(0, '#ead4a2');
    grad.addColorStop(0.5, '#c69c4d');
    grad.addColorStop(1, '#ecd7a8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, rect.width, rect.height);

    ctx.strokeStyle = 'rgba(255, 250, 235, 0.25)';
    ctx.lineWidth = 1;
    for (let x = -rect.height; x < rect.width + rect.height; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + rect.height, rect.height);
      ctx.stroke();
    }

    ctx.fillStyle = '#2d220d';
    ctx.textAlign = 'center';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SCRATCH GOLD FOIL', rect.width / 2, rect.height / 2 + 4);

    ctx.globalCompositeOperation = 'destination-out';
    let drawing = false;

    function completeReveal() {
      if (card.dataset.revealed === 'true') return;
      card.dataset.revealed = 'true';
      card.classList.add('is-revealed');
      canvas.style.opacity = '0';
      instantBtn.style.display = 'none';
      showerPetals();
      setTimeout(() => canvas.remove(), 650);
    }

    function scratch(e) {
      if (!drawing || card.dataset.revealed === 'true') return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      ctx.beginPath();
      ctx.arc(e.clientX - r.left, e.clientY - r.top, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    function checkProgress() {
      if (card.dataset.revealed === 'true') return;
      try {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let cleared = 0;
        let total = 0;
        for (let i = 3; i < data.length; i += 32) {
          total += 1;
          if (data[i] < 80) cleared += 1;
        }
        if (total > 0 && cleared / total > 0.28) completeReveal();
      } catch (_) {}
    }

    canvas.addEventListener('pointerdown', (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      scratch(e);
    });
    canvas.addEventListener('pointermove', scratch);
    canvas.addEventListener('pointerup', () => {
      drawing = false;
      checkProgress();
    });
    canvas.addEventListener('pointercancel', () => {
      drawing = false;
      checkProgress();
    });

    instantBtn.addEventListener('click', completeReveal);
  }
  requestAnimationFrame(initScratchCard);

  /* ========================================================================
     Keyboard Shortcut (M to Mute/Unmute)
     ======================================================================== */
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm' && !e.target.matches('input, textarea')) {
      toggleMusic();
    }
  });

  /* ========================================================================
     Event Filter Tabs
     ======================================================================== */
  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const filter = pill.getAttribute('data-filter');
      document.querySelectorAll('.event-luxury-card').forEach((card) => {
        const day = card.getAttribute('data-day');
        card.classList.toggle('is-hidden', filter !== 'all' && filter !== day);
      });
    });
  });

  /* ========================================================================
     Live Countdown (14 Dec 2026, 06:50 AM IST)
     ======================================================================== */
  const targetTime = new Date('2026-12-14T06:50:00+05:30').getTime();
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');

  function tickCountdown() {
    const diff = Math.max(0, targetTime - Date.now());
    cdDays.textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
    cdHours.textContent = String(Math.floor(diff / 3600000) % 24).padStart(2, '0');
    cdMins.textContent = String(Math.floor(diff / 60000) % 60).padStart(2, '0');
    cdSecs.textContent = String(Math.floor(diff / 1000) % 60).padStart(2, '0');
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  /* ========================================================================
     Calendar (.ics) Export & Copy Address
     ======================================================================== */
  const VENUE_ADDRESS = 'Balepura, Sulibele Road, Devanahalli, Karnataka';

  document.getElementById('downloadIcsBtn').addEventListener('click', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Niveditha & Sandeep Wedding//EN',
      'BEGIN:VEVENT',
      'UID:ns-reception-2026@wedding',
      'DTSTART;TZID=Asia/Kolkata:20261213T180000',
      'DTEND;TZID=Asia/Kolkata:20261213T220000',
      'SUMMARY:Niveditha & Sandeep — Wedding Reception',
      `LOCATION:${VENUE_ADDRESS}`,
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:ns-muhurutham-2026@wedding',
      'DTSTART;TZID=Asia/Kolkata:20261214T065000',
      'DTEND;TZID=Asia/Kolkata:20261214T073500',
      'SUMMARY:Niveditha & Sandeep — Wedding Muhurutham',
      `LOCATION:${VENUE_ADDRESS}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Niveditha-Sandeep-Wedding.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Wedding events saved to calendar file');
  });

  document.getElementById('copyAddressBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(VENUE_ADDRESS);
      showToast('Venue address copied to clipboard');
    } catch (_) {
      showToast(VENUE_ADDRESS);
    }
  });
})();
