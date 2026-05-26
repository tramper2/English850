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

    // Look up target word
    const target = words.find(w => w.w.toLowerCase() === synWord.toLowerCase());
    if (target) {
      container.innerHTML = `
        <div class="syn-panel">
          <div class="syn-panel-head">
            <button class="sp-word speak-text" data-text="${target.w}">${target.w}</button>
            <span class="sp-vs">vs</span>
            <button class="sp-main speak-text" data-text="${card.getAttribute('data-word')}">${card.getAttribute('data-word')}</button>
            <span class="sp-badge">${target.c.toUpperCase()}</span>
          </div>
          <div class="sp-row">
            <span class="sp-label">뜻</span>
            <span class="sp-val">${target.ko}</span>
          </div>
          <div class="sp-row">
            <span class="sp-label">정의</span>
            <span class="sp-val" style="font-family: var(--sans); font-size: 11.5px; color: var(--ink-soft); font-style: italic;">${target.en}</span>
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
}
