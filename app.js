let words = [];
let currentFlashCat = 'all';
let flashWords = [];
let flashIndex = 0;
let isFlipped = false;
let isPlaying = false;
let autoPronounce = true;
let currentAudioSrc = 'uk'; // 'uk' or 'us'
let currentLangMode = 'ko'; // 'ko' or 'hide' (Korean translation hidden)

// Load data from the DOM script element
try {
  const dataElement = document.getElementById('data');
  if (dataElement) {
    words = JSON.parse(dataElement.textContent);
  }
} catch (e) {
  console.error("Failed to parse words data:", e);
}

// Category counts
const categories = {
  all: words.length,
  op: words.filter(w => w.c === 'op').length,
  gt: words.filter(w => w.c === 'gt').length,
  pt: words.filter(w => w.c === 'pt').length,
  qg: words.filter(w => w.c === 'qg').length,
  qo: words.filter(w => w.c === 'qo').length
};

// UI Elements
const searchInput = document.getElementById('q');
const pillsContainer = document.getElementById('pills');
const emptyEl = document.getElementById('empty');
const sections = {
  op: { el: document.getElementById('sec-op'), grid: document.getElementById('grid-op') },
  gt: { el: document.getElementById('sec-gt'), grid: document.getElementById('grid-gt') },
  pt: { el: document.getElementById('sec-pt'), grid: document.getElementById('grid-pt') },
  qg: { el: document.getElementById('sec-qg'), grid: document.getElementById('grid-qg') },
  qo: { el: document.getElementById('sec-qo'), grid: document.getElementById('grid-qo') }
};

// Update counts in UI
function updateCounts() {
  document.querySelectorAll('.pill .count').forEach(el => {
    const pill = el.closest('.pill');
    const cat = pill.getAttribute('data-cat');
    if (categories[cat] !== undefined) {
      el.textContent = categories[cat];
    }
  });
}

// Translate Categories
const catNames = {
  op: 'Operations',
  gt: 'General Things',
  pt: 'Picturable Things',
  qg: 'Qualities — General',
  qo: 'Qualities — Opposites'
};

// HTML rendering for a word card
function createCardHtml(w) {
  const synonymsHtml = w.s && w.s.length > 0 
    ? `<div class="syns-header">유의어</div>
       <div class="syns">${w.s.map(s => `<span class="syn" data-syn="${s}">${s}</span>`).join('')}</div>`
    : '';

  return `
    <div class="card" data-cat="${w.c}" data-word="${w.w}">
      <div class="card-head">
        <div class="word-row">
          <button class="word speak-text" data-text="${w.w}">${w.w}</button>
          <button class="speak speak-text" data-text="${w.w}" aria-label="발음 듣기">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
          </button>
          <button class="mic-btn" data-word="${w.w}" aria-label="발음 연습">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
          </button>
          <span class="pronounce-feedback"></span>
        </div>
        <span class="tag">${w.c.toUpperCase()}</span>
      </div>
      <div class="def-ko">${w.ko}</div>
      <div class="def-en">
        <button class="speak-inline speak-text" data-text="${w.en}" data-rate="0.9" aria-label="정의 발음 듣기">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
        <span>${w.en}</span>
      </div>
      <div class="example">
        <div class="en">${w.ex}</div>
        <div class="ko">${w.exk}</div>
        <button class="speak speak-text" data-text="${w.ex}" data-rate="0.9" aria-label="예문 발음 듣기">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      </div>
      <div class="syn-panel-container"></div>
      ${synonymsHtml}
    </div>
  `;
}

// Initial Render
function renderAll() {
  // Group by category
  const groups = { op: [], gt: [], pt: [], qg: [], qo: [] };
  words.forEach(w => {
    if (groups[w.c]) groups[w.c].push(w);
  });

  // Render to grids
  for (const cat in sections) {
    sections[cat].grid.innerHTML = groups[cat].map(createCardHtml).join('');
  }
  updateCounts();
}

// Filter and Search
let activeCat = 'all';
function filterWords() {
  const query = searchInput.value.toLowerCase().trim();
  let visibleTotal = 0;

  const activeGroups = { op: 0, gt: 0, pt: 0, qg: 0, qo: 0 };

  document.querySelectorAll('.card').forEach(card => {
    const wordCat = card.getAttribute('data-cat');
    const wordText = card.getAttribute('data-word').toLowerCase();
    const defKo = card.querySelector('.def-ko').textContent.toLowerCase();
    const defEn = card.querySelector('.def-en').textContent.toLowerCase();
    const exEn = card.querySelector('.example .en').textContent.toLowerCase();
    const exKo = card.querySelector('.example .ko').textContent.toLowerCase();

    // Check category match
    const catMatch = (activeCat === 'all' || activeCat === wordCat);

    // Check query match
    const queryMatch = !query || 
                       wordText.includes(query) || 
                       defKo.includes(query) || 
                       defEn.includes(query) || 
                       exEn.includes(query) || 
                       exKo.includes(query);

    if (catMatch && queryMatch) {
      card.style.display = 'block';
      activeGroups[wordCat]++;
      visibleTotal++;
    } else {
      card.style.display = 'none';
    }
  });

  // Toggle sections visibility
  for (const cat in sections) {
    if (activeCat === 'all' || activeCat === cat) {
      if (activeGroups[cat] > 0) {
        sections[cat].el.style.display = 'block';
        sections[cat].el.querySelector('.count').textContent = `${activeGroups[cat]} WORDS`;
      } else {
        sections[cat].el.style.display = 'none';
      }
    } else {
      sections[cat].el.style.display = 'none';
    }
  }

  // Handle empty state
  if (visibleTotal === 0) {
    emptyEl.classList.add('show');
  } else {
    emptyEl.classList.remove('show');
  }
}

// Audio Pronunciation TTS
function playTTS(text, lang = 'en-US', rate = 1.0) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel(); // Stop current speech
    
    // Determine language accent
    let voiceLang = lang;
    if (lang.startsWith('en')) {
      voiceLang = currentAudioSrc === 'uk' ? 'en-GB' : 'en-US';
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLang;
    utterance.rate = rate;

    // Get matching voice
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(voiceLang)) || voices.find(v => v.lang.startsWith('en'));
    if (voice) utterance.voice = voice;

    window.speechSynthesis.speak(utterance);
    return utterance;
  }
  return null;
}

// Event Listeners for Page
document.addEventListener('DOMContentLoaded', () => {
  renderAll();

  // Handle Search Input
  searchInput.addEventListener('input', filterWords);

  // Search shortcut '/'
  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput && !document.getElementById('flash-overlay').matches(':not([hidden])')) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });

  // Category Pill Clicks
  pillsContainer.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;

    pillsContainer.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');

    activeCat = pill.getAttribute('data-cat');
    filterWords();
  });

  // Audio UK/US Toggle
  const audioToggle = document.getElementById('audio-toggle');
  audioToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    audioToggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentAudioSrc = btn.getAttribute('data-src');
  });

  // Korean translation Hide/Show toggle
  const langToggle = document.getElementById('lang-toggle');
  langToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    langToggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentLangMode = btn.getAttribute('data-mode');
    
    if (currentLangMode === 'hide') {
      document.body.classList.add('hide-translation');
    } else {
      document.body.classList.remove('hide-translation');
    }
  });

  // Click on speak buttons
  document.body.addEventListener('click', (e) => {
    const speakBtn = e.target.closest('.speak-text');
    if (!speakBtn) return;

    e.stopPropagation();
    const text = speakBtn.getAttribute('data-text') || speakBtn.textContent.trim();
    const rate = parseFloat(speakBtn.getAttribute('data-rate') || '1.0');

    // Add playing animation class
    speakBtn.classList.add('playing');
    const u = playTTS(text, 'en-US', rate);
    if (u) {
      u.onend = () => speakBtn.classList.remove('playing');
      u.onerror = () => speakBtn.classList.remove('playing');
    } else {
      speakBtn.classList.remove('playing');
    }
  });

  // Synonyms panel expansion
  document.body.addEventListener('click', (e) => {
    const synEl = e.target.closest('.syn');
    if (!synEl) return;

    const card = synEl.closest('.card');
    const synWord = synEl.getAttribute('data-syn');
    const container = card.querySelector('.syn-panel-container');

    // Toggle active state
    if (synEl.classList.contains('active')) {
      synEl.classList.remove('active');
      container.innerHTML = '';
      return;
    }

    card.querySelectorAll('.syn').forEach(s => s.classList.remove('active'));
    synEl.classList.add('active');

    // Automatically play pronunciation of the synonym word
    playTTS(synWord);

    // Look up target word
    const target = words.find(w => w.w.toLowerCase() === synWord.toLowerCase());
    if (target) {
      container.innerHTML = `
        <div class="syn-panel">
          <div class="syn-panel-head">
            <button class="sp-word speak-text" data-text="${target.w}" style="display: inline-flex; align-items: center; gap: 4px;">
              ${target.w}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
            <span class="sp-vs">vs</span>
            <button class="sp-main speak-text" data-text="${card.getAttribute('data-word')}" style="display: inline-flex; align-items: center; gap: 4px;">
              ${card.getAttribute('data-word')}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
            </button>
            <span class="sp-badge">${target.c.toUpperCase()}</span>
          </div>
          <div class="sp-row">
            <span class="sp-label">뜻</span>
            <span class="sp-val">${target.ko}</span>
          </div>
          <div class="sp-row">
            <span class="sp-label">정의</span>
            <span class="sp-val" style="font-family: var(--font-sans); font-size: 11.5px; color: var(--ink-soft); font-style: italic;">${target.en}</span>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="syn-panel">
          <div class="syn-panel-head">
            <span class="sp-word">${synWord}</span>
          </div>
          <div class="sp-empty">사전에 없는 단어입니다.</div>
        </div>
      `;
    }
  });

  // Initialize Flashcard Modal controls
  initFlashcards();
});

// Flashcard Overlay functionality
function initFlashcards() {
  const overlay = document.getElementById('flash-overlay');
  const openBtn = document.getElementById('flash-btn');
  const closeBtn = document.getElementById('flash-close-btn');
  const cardWrap = document.getElementById('flash-card-wrap');
  const fcBack = document.getElementById('fc-back');
  const fcWord = document.getElementById('fc-word');
  const fcCat = document.getElementById('fc-cat');
  const fcSpeakBtn = document.getElementById('fc-speak-btn');
  const prevBtn = document.getElementById('flash-prev');
  const nextBtn = document.getElementById('flash-next');
  const counter = document.getElementById('flash-counter');
  const progress = document.getElementById('flash-progress');
  const shuffleBtn = document.getElementById('flash-shuffle-btn');
  const autoBtn = document.getElementById('flash-auto-btn');
  const catPills = document.querySelectorAll('#flash-cat-nav .pill');

  function openFlash() {
    overlay.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    selectFlashCategory(currentFlashCat);
  }

  function closeFlash() {
    overlay.setAttribute('hidden', '');
    document.body.style.overflow = '';
    window.speechSynthesis.cancel();
  }

  function selectFlashCategory(cat) {
    currentFlashCat = cat;
    catPills.forEach(p => {
      if (p.getAttribute('data-cat') === cat) {
        p.classList.add('active');
        p.setAttribute('aria-pressed', 'true');
      } else {
        p.classList.remove('active');
        p.setAttribute('aria-pressed', 'false');
      }
    });

    flashWords = cat === 'all' ? [...words] : words.filter(w => w.c === cat);
    flashIndex = 0;
    renderFlashCard();
  }

  function renderFlashCard() {
    if (flashWords.length === 0) {
      fcWord.textContent = '단어 없음';
      fcBack.innerHTML = '<div class="sp-empty">해당 카테고리에 단어가 없습니다.</div>';
      return;
    }

    const w = flashWords[flashIndex];
    isFlipped = false;
    cardWrap.classList.remove('flipped');

    // Front Side
    fcWord.textContent = w.w;
    fcWord.setAttribute('data-text', w.w);
    fcCat.textContent = catNames[w.c] || w.c.toUpperCase();

    // Set target word on flashcard mic button and reset feedback
    const fcMicBtn = document.getElementById('fc-mic-btn');
    if (fcMicBtn) {
      fcMicBtn.setAttribute('data-word', w.w);
    }
    const fcFeedback = document.getElementById('fc-feedback');
    if (fcFeedback) {
      fcFeedback.classList.remove('show');
    }

    // Back Side
    const synonymsHtml = w.s && w.s.length > 0
      ? `<div class="flash-back-syns">
          ${w.s.map(s => `<button class="flash-back-syn speak-text" data-text="${s}">${s}</button>`).join('')}
         </div>`
      : '';

    fcBack.innerHTML = `
      <div class="flash-back-word">
        <span>${w.w}</span>
        <button class="speak speak-text" data-text="${w.w}" aria-label="발음 듣기">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      </div>
      <div class="flash-back-ko">${w.ko}</div>
      <div class="flash-back-en">
        <button class="speak-inline speak-text" data-text="${w.en}" data-rate="0.9" aria-label="정의 발음">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
        <span>${w.en}</span>
      </div>
      <div class="flash-back-ex">
        <div style="font-family: var(--serif); font-style: italic; color: var(--ink);">${w.ex}</div>
        <div style="color: var(--ink-soft); margin-top: 3px;">${w.exk}</div>
      </div>
      ${synonymsHtml}
      <button class="flash-back-flip">카드 뒤집기</button>
    `;

    // Progress and Counter
    const progText = `${flashIndex + 1} / ${flashWords.length}`;
    counter.textContent = progText;
    progress.textContent = progText;

    prevBtn.disabled = flashIndex === 0;
    nextBtn.disabled = flashIndex === flashWords.length - 1;

    // Auto Pronounce front word
    if (autoPronounce) {
      setTimeout(() => {
        playTTS(w.w);
      }, 200);
    }
  }

  function flipCard() {
    isFlipped = !isFlipped;
    cardWrap.classList.toggle('flipped', isFlipped);
  }

  function nextCard() {
    if (flashIndex < flashWords.length - 1) {
      flashIndex++;
      renderFlashCard();
    }
  }

  function prevCard() {
    if (flashIndex > 0) {
      flashIndex--;
      renderFlashCard();
    }
  }

  function shuffleFlash() {
    // Fisher-Yates shuffle
    for (let i = flashWords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [flashWords[i], flashWords[j]] = [flashWords[j], flashWords[i]];
    }
    flashIndex = 0;
    renderFlashCard();
  }

  // Attach Listeners
  openBtn.addEventListener('click', openFlash);
  closeBtn.addEventListener('click', closeFlash);
  
  // Card click flips it
  cardWrap.addEventListener('click', (e) => {
    if (e.target.closest('.speak-text') || e.target.closest('.flash-speak-front') || e.target.closest('.flash-flip-btn')) return;
    flipCard();
  });

  document.body.addEventListener('click', (e) => {
    if (e.target.closest('.flash-back-flip') || e.target.closest('.flash-flip-btn')) {
      flipCard();
    }
  });

  fcSpeakBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (flashWords[flashIndex]) {
      playTTS(flashWords[flashIndex].w);
    }
  });

  prevBtn.addEventListener('click', prevCard);
  nextBtn.addEventListener('click', nextCard);

  shuffleBtn.addEventListener('click', shuffleFlash);

  autoBtn.addEventListener('click', () => {
    autoPronounce = !autoPronounce;
    autoBtn.classList.toggle('active', autoPronounce);
    autoBtn.setAttribute('aria-pressed', autoPronounce ? 'true' : 'false');
  });

  // Category selection within Flashcard mode
  document.getElementById('flash-cat-nav').addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    selectFlashCategory(pill.getAttribute('data-cat'));
  });

  // Keyboard Shortcuts in Flash mode
  window.addEventListener('keydown', (e) => {
    if (overlay.matches('[hidden]')) return;

    if (e.key === 'ArrowRight') {
      nextCard();
    } else if (e.key === 'ArrowLeft') {
      prevCard();
    } else if (e.key === ' ') {
      e.preventDefault();
      flipCard();
    } else if (e.key === 'Escape') {
      closeFlash();
    }
  });

  // ====== PRONUNCIATION MODAL & SPEECH RECOGNITION LOGIC ======
  const pModal = document.getElementById('pronounce-modal');
  const pmTargetWord = document.getElementById('pm-target-word');
  const pmListenBtn = document.getElementById('pm-listen-btn');
  const pmRecordBtn = document.getElementById('pm-record-btn');
  const pmCloseBtn = document.getElementById('pm-close-btn');
  const pmBackdrop = pModal ? pModal.querySelector('.pm-backdrop') : null;
  const pmStatusBox = document.getElementById('pm-status-box');
  const pmStatusIcon = document.getElementById('pm-status-icon');
  const pmStatusText = document.getElementById('pm-status-text');
  const pmResultText = document.getElementById('pm-result-text');
  let pRecognition = null;
  let isRecognitionActive = false;
  let recognitionTimeout = null;
  let pmTargetText = '';
  let audioCtx = null;

  function getAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playSuccessSound() {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      // Note 1: "Ding" (C5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now);
      gain1.gain.setValueAtTime(0.12, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Note 2: "Dong" (E5)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + 0.12);
      gain2.gain.setValueAtTime(0.12, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.5);
    } catch (e) {
      console.error("Success sound error:", e);
    }
  }

  function playPartialSuccessSound() {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      // Note: "Ding" (G5)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(783.99, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      console.error("Partial success sound error:", e);
    }
  }

  function playErrorSound() {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      // "Beep" (Low Sawtooth - 160Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {
      console.error("Error sound error:", e);
    }
  }

  function openPronounceModal(word) {
    if (!pModal) return;
    pmTargetText = word;
    pmTargetWord.textContent = word;
    
    // Reset Modal UI
    pmStatusBox.className = 'pm-status-box';
    pmStatusIcon.className = 'pm-status-icon';
    pmStatusIcon.textContent = '🎙️';
    pmStatusText.textContent = '버튼을 누르고 발음해보세요';
    pmResultText.textContent = '';
    pmRecordBtn.className = 'pm-btn pm-record-btn';
    pmListenBtn.className = 'pm-btn pm-listen-btn';

    pModal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';

    // Auto play the word once so they hear how it sounds
    setTimeout(() => {
      playModalTTS();
    }, 300);
  }

  function closePronounceModal() {
    if (!pModal) return;
    pModal.setAttribute('hidden', '');
    document.body.style.overflow = '';
    
    if (recognitionTimeout) {
      clearTimeout(recognitionTimeout);
      recognitionTimeout = null;
    }
    if (pRecognition && isRecognitionActive) {
      try {
        pRecognition.abort();
      } catch (e) {}
    }
    window.speechSynthesis.cancel();
  }

  function playModalTTS() {
    if (!pmTargetText) return;
    pmListenBtn.classList.add('playing');
    const u = playTTS(pmTargetText);
    if (u) {
      u.onend = () => pmListenBtn.classList.remove('playing');
      u.onerror = () => pmListenBtn.classList.remove('playing');
    } else {
      pmListenBtn.classList.remove('playing');
    }
  }

  function getPronounceRecognition() {
    if (pRecognition) return pRecognition;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    pRecognition = new SpeechRecognition();
    pRecognition.lang = 'en-US';
    pRecognition.interimResults = false;
    pRecognition.maxAlternatives = 1;

    pRecognition.onstart = () => {
      isRecognitionActive = true;
      pmRecordBtn.classList.add('listening');
      pmStatusIcon.className = 'pm-status-icon listening';
      pmStatusIcon.textContent = '⚡';
      pmStatusBox.className = 'pm-status-box info';
      pmStatusText.textContent = '발음하시는 중... (Listening)';
      pmResultText.textContent = '';

      if (recognitionTimeout) clearTimeout(recognitionTimeout);
      recognitionTimeout = setTimeout(() => {
        console.warn("Speech recognition timed out (stuck in listening).");
        try {
          pRecognition.abort();
        } catch (e) {}
        
        pmStatusIcon.className = 'pm-status-icon';
        pmStatusIcon.textContent = '⚠️';
        pmStatusBox.className = 'pm-status-box bad';
        pmStatusText.textContent = '인식 시간 초과 (Timeout)';
        pmResultText.innerHTML = `인식이 너무 오래 지연되었습니다.<br>
          <span style="font-size: 11.5px; color: var(--ink-soft); display: block; margin-top: 7px; line-height: 1.4; text-align: left;">
            1. 마이크가 제대로 연결되고 활성화되어 있는지 확인해 주세요.<br>
            2. <strong>start.bat</strong>를 실행하여 로컬 서버(<code>http://localhost:8000</code>)로 접속했는지 확인해 주세요.<br>
            (로컬 파일 더블클릭 <code>file://</code> 접속 시 브라우저에서 인식이 제한될 수 있습니다.)
          </span>`;
      }, 8000);
    };

    pRecognition.onresult = (event) => {
      if (recognitionTimeout) {
        clearTimeout(recognitionTimeout);
        recognitionTimeout = null;
      }
      const speechResult = event.results[0][0].transcript.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
      const targetClean = pmTargetText.toLowerCase().trim();

      console.log(`Modal speech result: "${speechResult}", Target: "${targetClean}"`);

      pmStatusIcon.className = 'pm-status-icon';
      if (speechResult === targetClean) {
        pmStatusIcon.textContent = '🎉';
        pmStatusBox.className = 'pm-status-box perfect';
        pmStatusText.textContent = 'Excellent! 100%';
        pmResultText.innerHTML = `인식된 발음: <span class="pm-highlight">${event.results[0][0].transcript}</span>`;
        playSuccessSound();
      } else {
        if (speechResult.includes(targetClean) || targetClean.includes(speechResult)) {
          pmStatusIcon.textContent = '👍';
          pmStatusBox.className = 'pm-status-box good';
          pmStatusText.textContent = 'Good! (비슷합니다)';
          pmResultText.innerHTML = `인식된 발음: <span class="pm-highlight">${event.results[0][0].transcript}</span>`;
          playPartialSuccessSound();
        } else {
          pmStatusIcon.textContent = '❌';
          pmStatusBox.className = 'pm-status-box bad';
          pmStatusText.textContent = 'Try Again!';
          pmResultText.innerHTML = `인식된 발음: <span class="pm-highlight">${event.results[0][0].transcript}</span>`;
          playErrorSound();
        }
      }
    };

    pRecognition.onerror = (event) => {
      if (recognitionTimeout) {
        clearTimeout(recognitionTimeout);
        recognitionTimeout = null;
      }
      console.error('Modal recognition error:', event.error);
      
      if (event.error === 'aborted') {
        cleanupModalRecognition();
        return;
      }

      pmStatusIcon.className = 'pm-status-icon';
      pmStatusIcon.textContent = '⚠️';
      pmStatusBox.className = 'pm-status-box bad';
      
      if (event.error === 'not-allowed') {
        pmStatusText.textContent = '마이크 권한이 차단됨';
        pmResultText.textContent = '브라우저 주소창 왼쪽 설정에서 마이크를 허용해주세요.';
      } else if (event.error === 'no-speech') {
        pmStatusText.textContent = '음성이 들리지 않음';
        pmResultText.textContent = '마이크가 켜져 있는지 확인하고 다시 말씀해 주세요.';
      } else {
        pmStatusText.textContent = '인식 오류 발생';
        pmResultText.textContent = '다시 마이크를 눌러 시도해 주세요.';
      }
      cleanupModalRecognition();
    };

    pRecognition.onend = () => {
      if (recognitionTimeout) {
        clearTimeout(recognitionTimeout);
        recognitionTimeout = null;
      }
      cleanupModalRecognition();
    };

    return pRecognition;
  }

  function cleanupModalRecognition() {
    pmRecordBtn.classList.remove('listening');
    if (pmStatusIcon.classList.contains('listening')) {
      pmStatusIcon.classList.remove('listening');
    }
    isRecognitionActive = false;
  }

  function toggleRecord() {
    // Force pre-initialization of AudioContext during user click gesture
    try {
      getAudioContext();
    } catch (e) {
      console.warn("Failed to pre-initialize audio context:", e);
    }

    const rec = getPronounceRecognition();
    if (!rec) {
      alert('이 브라우저는 발음 연습 기능을 지원하지 않습니다. Chrome 또는 Edge 브라우저를 이용해 주세요.');
      return;
    }

    if (isRecognitionActive) {
      try {
        rec.abort();
      } catch (e) {
        console.error("Failed to abort recognition:", e);
      }
    } else {
      window.speechSynthesis.cancel(); // Stop TTS if playing
      try {
        rec.start();
      } catch (err) {
        console.error("Failed to start recognition:", err);
        try {
          rec.abort();
        } catch (e) {}
      }
    }
  }

  // Bind events for Pronounce Modal
  if (pmCloseBtn) pmCloseBtn.addEventListener('click', closePronounceModal);
  if (pmBackdrop) pmBackdrop.addEventListener('click', closePronounceModal);
  if (pmListenBtn) pmListenBtn.addEventListener('click', playModalTTS);
  if (pmRecordBtn) pmRecordBtn.addEventListener('click', toggleRecord);

  // Global mic button click opens modal
  document.body.addEventListener('click', (e) => {
    const micBtn = e.target.closest('.mic-btn');
    if (!micBtn) return;

    e.stopPropagation();
    
    // Get target word
    const word = micBtn.getAttribute('data-word') || micBtn.closest('.card')?.getAttribute('data-word');
    if (word) {
      openPronounceModal(word);
    }
  });
}
