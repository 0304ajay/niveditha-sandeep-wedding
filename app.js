(() => {
  'use strict';

  const YT_VIDEO_ID = 'Dajcwrykmf8';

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
  const fallbackAudio = document.getElementById('fallbackAudio');
  const toastEl = document.getElementById('toast');

  let ytPlayer = null;
  let ytReady = false;
  let useFallback = false;
  let pendingPlay = true;
  let isPlaying = false;
  let isMuted = false;
  let autoplayBlocked = false;
  let userExplicitlyMuted = false;
  let toastTimer = null;

  const GALLERY_ITEMS = [
    {
      src: 'assets/images/couple-temple-steps.jpg',
      alt: 'Niveditha and Sandeep seated together on carved temple steps',
      tag: 'PORTRAIT 01',
      title: 'Together Forever',
      desc: 'A quiet moment of grace and laughter on ancient carved temple stone steps.'
    },
    {
      src: 'assets/images/couple-temple-pillars.jpg',
      alt: 'Sandeep and Niveditha standing between carved stone temple pillars',
      tag: 'PORTRAIT 02',
      title: 'Sacred Heritage',
      desc: 'Standing side by side beneath timeless stone pillars with the temple gopuram rising behind.'
    },
    {
      src: 'assets/images/couple-stage-portrait.jpg',
      alt: 'Niveditha in pink silk saree and Sandeep on ornate floral backdrop',
      tag: 'PORTRAIT 03',
      title: 'Engagement Memories',
      desc: 'Radiant in pink Kanjeevaram silk, celebrating the promise of a lifetime together.'
    },
    {
      src: 'assets/images/couple-traditional-smile.jpg',
      alt: 'Niveditha smiling warmly beside Sandeep in traditional white kurta',
      tag: 'PORTRAIT 04',
      title: 'Joy & Grace',
      desc: 'Warm smiles and vibrant saffron-magenta silk marking the days leading up to the wedding.'
    },
    {
      src: 'assets/images/couple-traditional-duo.jpg',
      alt: 'Candid portrait of Niveditha in orange silk saree and Sandeep',
      tag: 'PORTRAIT 05',
      title: 'Side by Side',
      desc: 'Walking hand in hand toward a new chapter filled with love and blessings.'
    }
  ];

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
     YouTube Background Song Controller (Dajcwrykmf8: Naguva Nayana)
     ======================================================================== */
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
      headerAudioLabel.textContent = 'Unmute';
      heroPlayLabel.textContent = 'Unmute “Naguva Nayana”';
      dockStatus.textContent = 'Tap anywhere for sound';
      dockActionLabel.textContent = 'Unmute';
    } else {
      headerAudioLabel.textContent = 'Play Music';
      heroPlayLabel.textContent = 'Play “Naguva Nayana”';
      dockStatus.textContent = 'Starting Song...';
      dockActionLabel.textContent = 'Play';
    }
  }

  function startFallbackAudio() {
    useFallback = true;
    fallbackAudio.muted = false;
    fallbackAudio.volume = 0.55;
    fallbackAudio.play().then(() => {
      autoplayBlocked = false;
      isPlaying = true;
      isMuted = false;
      syncAudioUI();
    }).catch(() => {
      autoplayBlocked = true;
      isPlaying = false;
      isMuted = true;
      syncAudioUI();
    });
  }

  function playMusic() {
    userExplicitlyMuted = false;
    autoplayBlocked = false;
    isMuted = false;

    if (useFallback) {
      startFallbackAudio();
      return;
    }

    if (!ytReady || !ytPlayer) {
      pendingPlay = true;
      dockStatus.textContent = 'Starting Song...';
      syncAudioUI();
      return;
    }

    try {
      ytPlayer.unMute();
      ytPlayer.setVolume(70);
      ytPlayer.playVideo();
      isPlaying = true;
      syncAudioUI();

      // If browser blocked unmuted autoplay, keep playing muted and unmute on first tap
      setTimeout(() => {
        if (userExplicitlyMuted || !ytPlayer || typeof ytPlayer.getPlayerState !== 'function') return;
        const state = ytPlayer.getPlayerState();
        if (state !== window.YT.PlayerState.PLAYING) {
          autoplayBlocked = true;
          isMuted = true;
          try {
            ytPlayer.mute();
            ytPlayer.playVideo();
          } catch (_) {}
          syncAudioUI();
        }
      }, 900);
    } catch (_) {
      startFallbackAudio();
    }
  }

  function muteMusic() {
    userExplicitlyMuted = true;
    autoplayBlocked = false;
    isMuted = true;
    pendingPlay = false;

    if (useFallback) {
      fallbackAudio.muted = true;
    } else if (ytReady && ytPlayer) {
      try {
        ytPlayer.mute();
      } catch (_) {}
    }

    syncAudioUI();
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

  // If browser blocked unmuted autoplay on load, unmute seamlessly on first tap or keypress
  function unlockAudioOnFirstGesture(e) {
    if (e.target.closest('#headerAudioBtn, #heroPlayBtn, #floatingAudioBtn')) return;
    if (!userExplicitlyMuted && (autoplayBlocked || !isPlaying || isMuted)) {
      playMusic();
    }
    if (!autoplayBlocked && isPlaying && !isMuted) {
      document.removeEventListener('pointerdown', unlockAudioOnFirstGesture);
      document.removeEventListener('keydown', unlockAudioOnFirstGesture);
    }
  }
  document.addEventListener('pointerdown', unlockAudioOnFirstGesture, { passive: true });
  document.addEventListener('keydown', unlockAudioOnFirstGesture, { passive: true });

  // Load Official YouTube IFrame API (preloaded in <head> for faster startup)
  function createYTPlayer() {
    if (ytPlayer) return;
    try {
      ytPlayer = new window.YT.Player('ytPlayer', {
        height: '113',
        width: '200',
        videoId: YT_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: 1,
          modestbranding: 1,
          playsinline: 1,
          playlist: YT_VIDEO_ID,
          rel: 0,
          origin: window.location.origin
        },
        events: {
          onReady: () => {
            ytReady = true;
            if (pendingPlay && !userExplicitlyMuted) {
              pendingPlay = false;
              playMusic();
            }
          },
          onStateChange: (event) => {
            if (!window.YT) return;
            if (event.data === window.YT.PlayerState.PLAYING) {
              isPlaying = true;
              isMuted = Boolean(ytPlayer && ytPlayer.isMuted && ytPlayer.isMuted());
              if (!isMuted) autoplayBlocked = false;
              syncAudioUI();
            } else if (event.data === window.YT.PlayerState.ENDED) {
              try {
                ytPlayer.playVideo();
              } catch (_) {}
            }
          },
          onError: () => {
            const wasTrying = pendingPlay || (isPlaying && !isMuted);
            useFallback = true;
            if (wasTrying) startFallbackAudio();
          }
        }
      });
    } catch (_) {
      useFallback = true;
      startFallbackAudio();
    }
  }

  function initYouTubePlayer() {
    if (window.location.protocol === 'file:') {
      useFallback = true;
      startFallbackAudio();
      return;
    }

    window.__initWeddingYT = createYTPlayer;
    if (window.__ytApiReady || (window.YT && window.YT.Player)) {
      createYTPlayer();
    }
  }
  syncAudioUI();
  initYouTubePlayer();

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
     Interactive Portrait Deck & Lightbox
     ======================================================================== */
  const deckMainImg = document.getElementById('deckMainImg');
  const deckCounter = document.getElementById('deckCounter');
  const deckTag = document.getElementById('deckTag');
  const deckTitle = document.getElementById('deckTitle');
  const deckDesc = document.getElementById('deckDesc');
  const filmstrip = document.getElementById('filmstrip');
  let deckIndex = 0;

  GALLERY_ITEMS.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `thumb-btn ${idx === 0 ? 'is-active' : ''}`;
    btn.setAttribute('aria-label', `Show portrait ${idx + 1}: ${item.title}`);
    btn.innerHTML = `<img src="${item.src}" alt="${item.alt}" loading="lazy" />`;
    btn.addEventListener('click', () => setDeckIndex(idx));
    filmstrip.appendChild(btn);
  });

  function setDeckIndex(idx) {
    deckIndex = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[deckIndex];
    deckMainImg.style.opacity = '0.35';
    setTimeout(() => {
      deckMainImg.src = item.src;
      deckMainImg.alt = item.alt;
      deckMainImg.style.opacity = '1';
    }, 120);

    deckCounter.textContent = `${String(deckIndex + 1).padStart(2, '0')} / ${String(GALLERY_ITEMS.length).padStart(2, '0')}`;
    deckTag.textContent = item.tag;
    deckTitle.textContent = item.title;
    deckDesc.textContent = item.desc;

    filmstrip.querySelectorAll('.thumb-btn').forEach((thumb, i) => {
      thumb.classList.toggle('is-active', i === deckIndex);
    });
  }

  document.getElementById('deckPrev').addEventListener('click', () => setDeckIndex(deckIndex - 1));
  document.getElementById('deckNext').addEventListener('click', () => setDeckIndex(deckIndex + 1));

  const lightbox = document.getElementById('lightbox');
  const lbImage = document.getElementById('lbImage');
  const lbCaption = document.getElementById('lbCaption');
  const lbClose = document.getElementById('lbClose');
  let lbIndex = 0;

  function renderLightbox(idx) {
    lbIndex = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[lbIndex];
    lbImage.src = item.src;
    lbImage.alt = item.alt;
    lbCaption.textContent = `${lbIndex + 1} / ${GALLERY_ITEMS.length} · ${item.title} — ${item.desc}`;
  }

  function openLightbox(idx) {
    renderLightbox(idx);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  document.getElementById('deckExpandBtn').addEventListener('click', () => openLightbox(deckIndex));
  deckMainImg.addEventListener('click', () => openLightbox(deckIndex));
  lbClose.addEventListener('click', closeLightbox);
  document.getElementById('lbPrev').addEventListener('click', () => renderLightbox(lbIndex - 1));
  document.getElementById('lbNext').addEventListener('click', () => renderLightbox(lbIndex + 1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.hidden) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderLightbox(lbIndex - 1);
      if (e.key === 'ArrowRight') renderLightbox(lbIndex + 1);
    } else if (e.key.toLowerCase() === 'm' && !e.target.matches('input, textarea')) {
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
     Interactive Guest Blessings Wall
     ======================================================================== */
  const WISHES_KEY = 'ns_wedding_wishes_v2';
  const defaultWishes = [
    {
      name: 'With Love · Both Families',
      msg: 'Your presence and blessings will mean the world to us as Niveditha & Sandeep begin their forever.'
    },
    {
      name: 'Warmest Blessings',
      msg: 'Wishing you both a lifetime of love, harmony, laughter, and cherished moments together.'
    }
  ];

  const wishesWall = document.getElementById('wishesWall');
  function loadWishes() {
    try {
      const saved = JSON.parse(localStorage.getItem(WISHES_KEY) || 'null');
      return Array.isArray(saved) && saved.length ? saved : defaultWishes;
    } catch (_) {
      return defaultWishes;
    }
  }

  function renderWishes(list) {
    wishesWall.innerHTML = '';
    list.slice(0, 6).forEach((item) => {
      const card = document.createElement('article');
      card.className = 'wish-card';
      const p = document.createElement('p');
      p.textContent = `“${item.msg}”`;
      const span = document.createElement('span');
      span.textContent = item.name;
      card.append(p, span);
      wishesWall.appendChild(card);
    });
  }

  let wishesList = loadWishes();
  renderWishes(wishesList);

  document.getElementById('wishForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('wishName');
    const msgInput = document.getElementById('wishMsg');
    const name = nameInput.value.trim();
    const msg = msgInput.value.trim();
    if (!name || !msg) return;

    wishesList = [{ name, msg }, ...wishesList];
    try {
      localStorage.setItem(WISHES_KEY, JSON.stringify(wishesList));
    } catch (_) {}
    renderWishes(wishesList);
    nameInput.value = '';
    msgInput.value = '';
    showToast('Your blessing has been added!');
  });

  /* ========================================================================
     Calendar (.ics) Export & Copy Address
     ======================================================================== */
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
      'LOCATION:Shri Muddamma Kakkana Convention Hall, Balepura, Sulibele Road, Devanahalli, Karnataka',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:ns-muhurutham-2026@wedding',
      'DTSTART;TZID=Asia/Kolkata:20261214T065000',
      'DTEND;TZID=Asia/Kolkata:20261214T073500',
      'SUMMARY:Niveditha & Sandeep — Wedding Muhurutham',
      'LOCATION:Shri Muddamma Kakkana Convention Hall, Balepura, Sulibele Road, Devanahalli, Karnataka',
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
    const addr = 'Shri Muddamma Kakkana Convention Hall, Balepura, Sulibele Road, Devanahalli, Karnataka';
    try {
      await navigator.clipboard.writeText(addr);
      showToast('Venue address copied to clipboard');
    } catch (_) {
      showToast(addr);
    }
  });
})();
