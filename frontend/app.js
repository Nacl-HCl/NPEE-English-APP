(function () {
  const OPTION_LETTERS = ["A", "B", "C", "D"];
  const REVIEW_INTERVALS = [1, 2, 4, 7, 15, 30];
  const IMPORT_PAGE_SIZE = 40;

  const QUOTA_META = {
    vocab: { name: "背单词", unit: "词", defaultVal: 80 },
    grammar_component: { name: "句子成分", unit: "大题", defaultVal: 2 },
    grammar_tense: { name: "时态练习", unit: "大题", defaultVal: 2 },
    grammar_collocation: { name: "固定搭配", unit: "大题", defaultVal: 5 }
  };

  const DEFAULT_QUOTAS_STATE = {
    vocab: { module: "vocab", default_long_term: 80, long_term_target: null, today_target: null, active_mode: "default", effective_target: 80 },
    grammar_component: { module: "grammar_component", default_long_term: 2, long_term_target: null, today_target: null, active_mode: "default", effective_target: 2 },
    grammar_tense: { module: "grammar_tense", default_long_term: 2, long_term_target: null, today_target: null, active_mode: "default", effective_target: 2 },
    grammar_collocation: { module: "grammar_collocation", default_long_term: 5, long_term_target: null, today_target: null, active_mode: "default", effective_target: 5 }
  };

  const TAB_META = {
    vocab: { title: "背单词", subtitle: "刷词 · 到期费曼复习" },
    reading: { title: "阅读理解", subtitle: "英语一 / 英语二真题 · 主题分类" },
    grammar: { title: "语法练习", subtitle: "句子成分 · 时态 · 固定搭配" },
    wordbook: { title: "个人词库", subtitle: "Supabase 云端同步 · 复习进度追踪" }
  };

  const UI_ICONS = {
    quiz: '<svg class="ui-icon ui-icon--quiz" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.3L18.5 9l-4.6 1.7L12 15l-1.9-4.3L5.5 9l4.6-1.7L12 3z"/><path d="M19 16l.8 1.8 1.8.8-1.8.8L19 21l-.8-1.8-1.8-.8 1.8-.8L19 16z"/></svg>',
    review: '<svg class="ui-icon ui-icon--review" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
    library: '<svg class="ui-icon ui-icon--library" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 12l10 5 10-5"/><path d="M2 17l10 5 10-5"/></svg>',
    book: '<svg class="ui-icon ui-icon--book" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H12v16H6.5A2.5 2.5 0 0 0 4 22V6.5z"/><path d="M20 6.5A2.5 2.5 0 0 0 17.5 4H12v16h5.5a2.5 2.5 0 0 1 2.5 2V6.5z"/></svg>',
    mistake: '<svg class="ui-icon ui-icon--mistake" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><circle cx="12" cy="16.5" r=".6" fill="currentColor" stroke="none"/></svg>',
    star: '<svg class="ui-icon ui-icon--star" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.9 8.8 21.3 9.7 16.6 14.2 17.7 20.6 12 17.6 6.3 20.6 7.4 14.2 2.7 9.7 9.1 8.8 12 3"/></svg>',
    starFilled: '<svg class="ui-icon ui-icon--star" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.9 8.8 21.3 9.7 16.6 14.2 17.7 20.6 12 17.6 6.3 20.6 7.4 14.2 2.7 9.7 9.1 8.8 12 3"/></svg>',
    exam: '<svg class="ui-icon ui-icon--book" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
    translate: '<svg class="ui-icon ui-icon--translate" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>',
    grammar: '<svg class="ui-icon ui-icon--grammar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    component: '<svg class="ui-icon ui-icon--component" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7.5l3 8.5"/><path d="M16 7.5l-3 8.5"/></svg>',
    tense: '<svg class="ui-icon ui-icon--tense" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    collocation: '<svg class="ui-icon ui-icon--collocation" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    sliders: '<svg class="ui-icon ui-icon--sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/><circle cx="9" cy="8" r="2.2" fill="var(--surface)"/><circle cx="15" cy="16" r="2.2" fill="var(--surface)"/></svg>',
    volume: '<svg class="ui-icon ui-icon--volume" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>'
  };

  function favBtnHtml(isFav) {
    return `${isFav ? UI_ICONS.starFilled : UI_ICONS.star}<span>${isFav ? "已藏" : "收藏"}</span>`;
  }

  const state = {
    activeTab: "vocab",
    notebookAllItems: [],
    vocab: {
      subTab: "quiz", // "quiz" | "review" | "import"
      allWords: [],
      loadingWords: false,
      notebookMap: {}, // word -> notebook_item_id
      quizQueue: [],
      quizTotal: 0,
      masteredIds: new Set(),
      wrongIds: new Set(),
      currentOptions: [],
      selectedIndex: null,
      lastCorrect: false,
      dueItems: [],
      dueCount: 0,
      totalNotebook: 0,
      revealed: false,
      draftNote: "",
      lastReviewFeedback: "",
      searchQuery: "",
      filteredWords: [],
      wordsTotal: 0,
      loadingImport: false,
      loadingMoreImport: false,
      importMsg: "",
      importIsError: false
    },
    reading: {
      mode: "practice", // "practice" | "mistakes" | "favorites"
      activeExamType: "english_1", // "english_1" | "english_2"
      categories: [],
      loadingCategories: false,
      activePracticeCategory: null,
      categoryPassages: [],
      loadingPassages: false,
      activePassageId: null,
      detail: null,
      loadingDetail: false,
      translateOn: false,
      records: {},
      lookup: null,
      mistakeGroups: [],
      mistakeTotal: 0,
      activeMistakeCategory: null,
      favoriteItems: [],
      favoriteTotal: 0,
      viewingPassageId: null
    },
    grammar: {
      mode: "practice", // "practice" | "mistakes"
      activeCategory: "component",
      activeSubtopic: null,
      sessionQuestions: [],
      currentIndex: 0,
      submitted: false,
      draftSubAnswers: { 0: null, 1: null, 2: null },
      lastSubResults: [],
      correctCount: 0,
      currentSavedReason: "",
      mistakeCategory: "component",
      mistakeTotal: 0,
      mistakeCategoryCounts: { component: 0, tense: 0, collocation: 0 },
      mistakesByCategory: { component: [], tense: [], collocation: [] },
      activeErrorReason: null,
      viewingMistakeId: null,
      folderAnswers: {}
    },
    wordbook: {
      activeSource: "reading",
      readingCount: 0,
      vocabCount: 0,
      items: [],
      loading: false,
      editingId: null
    },
    quotas: JSON.parse(JSON.stringify(DEFAULT_QUOTAS_STATE)),
    quotaModal: {
      module: null,
      selectedMode: "today",
      errorMsg: ""
    }
  };

  // 请求序号防竞态 + 单词并发写队列 + 查词客户端缓存
  const seq = {
    wordsQuiz: 0,
    wordsImport: 0,
    notebook: 0,
    readingCats: 0,
    readingPassages: 0,
    readingDetail: 0,
    readingCollections: 0,
    grammarMistakes: 0,
    lookup: 0
  };
  const _wordOpChains = new Map();
  const _lookupClientCache = new Map();
  let _tempIdSeed = -1;

  // DOM 引用
  const appFrameEl = document.querySelector(".app-frame");
  const topTitleEl = document.getElementById("top-title");
  const topSubtitleEl = document.getElementById("top-subtitle");
  const topActionBtn = document.getElementById("top-action-btn");
  const appContentEl = document.getElementById("app-content");
  const bottomNavEl = document.getElementById("bottom-nav");
  const navButtons = document.querySelectorAll(".nav-item");
  const TAB_INDEX_MAP = { vocab: 0, reading: 1, grammar: 2, wordbook: 3 };

  const tabPanels = {
    vocab: document.getElementById("tab-vocab"),
    reading: document.getElementById("tab-reading"),
    grammar: document.getElementById("tab-grammar"),
    wordbook: document.getElementById("tab-wordbook")
  };

  const vocabSubTabsEl = document.getElementById("vocab-sub-tabs");
  const vocabStage = document.getElementById("vocab-stage");
  const readingModeTabsEl = document.getElementById("reading-mode-tabs");
  const passageTabsEl = document.getElementById("passage-tabs");
  const readingStage = document.getElementById("reading-stage");
  const grammarModeTabsEl = document.getElementById("grammar-mode-tabs");
  const grammarProgressWrapEl = document.getElementById("grammar-progress-wrap");
  const grammarProgressLabel = document.getElementById("grammar-progress-label");
  const grammarScoreLabel = document.getElementById("grammar-score-label");
  const grammarProgressFill = document.getElementById("grammar-progress-fill");
  const grammarStage = document.getElementById("grammar-stage");
  const wordbookTabsEl = document.getElementById("wordbook-tabs");
  const wordbookStage = document.getElementById("wordbook-stage");
  const quotaModalEl = document.getElementById("quota-modal");
  const quotaModalBodyEl = document.getElementById("quota-modal-body");

  let _toastEl = null;
  let _toastTimer = null;

  function showToast(msg, type = "info") {
    if (!msg) return;
    if (!_toastEl) {
      _toastEl = document.createElement("div");
      _toastEl.className = "app-toast";
      _toastEl.setAttribute("role", "status");
      _toastEl.setAttribute("aria-live", "polite");
      (appFrameEl || document.body).appendChild(_toastEl);
    }
    const clsType = type === "error" || type === "err" ? "err" : type === "ok" || type === "success" ? "ok" : "info";
    _toastEl.textContent = msg;
    _toastEl.className = `app-toast toast-${clsType} visible`;
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => {
      _toastEl?.classList.remove("visible");
    }, 2600);
  }

  function renderSkeletonCards(count = 3) {
    let html = "";
    for (let i = 0; i < count; i++) {
      html += `
        <div class="card skeleton-card" aria-hidden="true">
          <div class="skeleton-line w-40"></div>
          <div class="skeleton-line w-80 h-lg"></div>
          <div class="skeleton-line w-60"></div>
        </div>
      `;
    }
    return html;
  }

  function renderPassageDetailSkeleton() {
    return `
      <div class="card skeleton-card" aria-hidden="true">
        <div class="skeleton-line w-80 h-lg"></div>
        <div class="skeleton-line w-60"></div>
        <div class="skeleton-line w-100" style="margin-top:16px;"></div>
        <div class="skeleton-line w-100"></div>
        <div class="skeleton-line w-80"></div>
        <div class="skeleton-line w-100" style="margin-top:14px;"></div>
        <div class="skeleton-line w-60"></div>
      </div>
      ${renderSkeletonCards(2)}
    `;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function speakWord(word) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = "en-US";
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  }

  function formatDueLabel(item) {
    if (item.is_due) return "已到期";
    const diffMs = new Date(item.next_review_at).getTime() - Date.now();
    const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    return `${days} 天后复习`;
  }

  function formatNowLocalDatetime() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day} ${hh}:${mm}`;
  }

  function todayDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function enqueueWordOp(word, taskFn) {
    const key = String(word || "").trim().toLowerCase();
    const prev = _wordOpChains.get(key) || Promise.resolve();
    const next = prev.catch(() => {}).then(taskFn);
    _wordOpChains.set(key, next);
    const cleanup = () => {
      if (_wordOpChains.get(key) === next) {
        _wordOpChains.delete(key);
      }
    };
    next.then(cleanup, cleanup);
    return next;
  }

  async function apiFetch(url, options = {}) {
    if (typeof window.supabaseApiFetch === "function") {
      return await window.supabaseApiFetch(url, options);
    }
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `请求失败 (${res.status})`);
    }
    return data;
  }

  function cacheGet(key) {
    return window.appCache ? window.appCache.get(key) : null;
  }

  function cacheSet(key, val, opts) {
    if (window.appCache) window.appCache.set(key, val, opts);
  }

  function userCacheKey(suffix) {
    return window.appCache ? window.appCache.getUserKey(suffix) : null;
  }

  function updateDueBadge(count) {
    state.vocab.dueCount = count;
    const reviewTabBtn = vocabSubTabsEl.querySelector('[data-vocab-sub="review"]');
    if (reviewTabBtn) {
      const cntEl = reviewTabBtn.querySelector(".sub-tab-count");
      if (cntEl) cntEl.textContent = String(count);
    }
  }

  function syncCollectedWordsInReadingDom() {
    if (state.activeTab !== "reading" || !state.reading.detail) return;
    const nbSet = new Set(Object.keys(state.vocab.notebookMap));
    readingStage.querySelectorAll("[data-word]").forEach((el) => {
      const w = (el.dataset.word || "").toLowerCase();
      const raw = (el.textContent || "").toLowerCase();
      el.classList.toggle("collected", nbSet.has(w) || nbSet.has(raw));
    });
  }

  /* ==================== 统一生词本内存状态派生与缓存 ==================== */
  function applyNotebookAllItems(allItems, options = {}) {
    const { preserveReviewDraft = true, persist = true } = options;
    const nowMs = Date.now();
    const prevHeadId = state.vocab.dueItems[0]?.id;

    const normalized = (allItems || []).map((r) => {
      const stage = Number(r.review_stage || 0);
      const nextMs = new Date(r.next_review_at).getTime();
      return {
        ...r,
        interval_days: REVIEW_INTERVALS[Math.min(stage, REVIEW_INTERVALS.length - 1)],
        is_due: Number.isNaN(nextMs) ? true : nextMs <= nowMs
      };
    });

    state.notebookAllItems = normalized;

    const map = {};
    let readingCount = 0;
    let vocabCount = 0;
    const dueItems = [];
    const wordbookItems = [];

    for (const it of normalized) {
      map[it.word] = it.id;
      if (it.source === "reading") readingCount += 1;
      else if (it.source === "vocab") vocabCount += 1;
      if (it.is_due) dueItems.push(it);
      if (it.source === state.wordbook.activeSource) wordbookItems.push(it);
    }

    state.vocab.notebookMap = map;
    state.vocab.dueItems = dueItems;
    state.vocab.totalNotebook = normalized.length;
    updateDueBadge(dueItems.length);

    const newHead = dueItems[0];
    if (!preserveReviewDraft || !prevHeadId || newHead?.id !== prevHeadId) {
      state.vocab.revealed = false;
      state.vocab.draftNote = newHead ? newHead.feynman_note || "" : "";
    }

    state.wordbook.readingCount = readingCount;
    state.wordbook.vocabCount = vocabCount;
    state.wordbook.items = wordbookItems;

    if (state.reading.detail) {
      state.reading.detail.notebook_words = Object.keys(map);
    }
    if (state.reading.lookup && state.reading.lookup.word) {
      state.reading.lookup.in_notebook = Boolean(map[state.reading.lookup.word]);
    }

    if (persist) {
      const k = userCacheKey("notebook");
      if (k) {
        cacheSet(k, {
          all_items: normalized,
          reading_count: readingCount,
          vocab_count: vocabCount,
          due_count: dueItems.length
        });
      }
    }
  }

  async function loadNotebookBundle(options = {}) {
    const { background = false } = options;
    const mySeq = ++seq.notebook;
    const data = await apiFetch("/api/notebook");
    if (mySeq !== seq.notebook) return;
    const allItems = data.all_items || data.items || [];
    const prevHeadId = state.vocab.dueItems[0]?.id;
    applyNotebookAllItems(allItems, { preserveReviewDraft: true, persist: true });

    if (state.activeTab === "vocab") {
      if (state.vocab.subTab === "quiz") {
        patchQuizFavButtonInPlace();
      } else if (state.vocab.subTab === "review") {
        const curHeadId = state.vocab.dueItems[0]?.id;
        if (!background || curHeadId !== prevHeadId) {
          renderVocab();
        }
      } else if (state.vocab.subTab === "import") {
        patchImportAddButtonsInPlace();
      }
    } else if (state.activeTab === "wordbook") {
      if (!state.wordbook.editingId) {
        state.wordbook.loading = false;
        renderWordbook();
      }
    } else if (state.activeTab === "reading") {
      syncCollectedWordsInReadingDom();
      if (state.reading.lookup) renderReadingLookupSlot();
    }
  }

  function hydrateFromCache() {
    const cachedQuotas = cacheGet(userCacheKey("quotas"));
    if (cachedQuotas && cachedQuotas.quotas) {
      state.quotas = { ...state.quotas, ...cachedQuotas.quotas };
    }

    const cachedNb = cacheGet(userCacheKey("notebook"));
    if (cachedNb && Array.isArray(cachedNb.all_items)) {
      applyNotebookAllItems(cachedNb.all_items, { preserveReviewDraft: false, persist: false });
    }

    const cachedRm = cacheGet(userCacheKey("reading_mistakes"));
    if (cachedRm) {
      state.reading.mistakeGroups = cachedRm.groups || [];
      state.reading.mistakeTotal = cachedRm.total || 0;
    }

    const cachedRf = cacheGet(userCacheKey("reading_favorites"));
    if (cachedRf) {
      state.reading.favoriteItems = cachedRf.items || [];
      state.reading.favoriteTotal = cachedRf.total || 0;
    }

    const cachedGm = cacheGet(userCacheKey("grammar_mistakes"));
    if (cachedGm) {
      state.grammar.mistakeTotal = cachedGm.total || 0;
      state.grammar.mistakeCategoryCounts =
        cachedGm.category_counts || { component: 0, tense: 0, collocation: 0 };
      state.grammar.mistakesByCategory =
        cachedGm.by_category || { component: [], tense: [], collocation: [] };
    }

    if (typeof window.getCachedGrammarQuestions === "function") {
      window.GRAMMAR_QUESTIONS = window.getCachedGrammarQuestions();
    }

    const cachedQuizWords = cacheGet("pub:words:quiz");
    if (cachedQuizWords && Array.isArray(cachedQuizWords.items) && cachedQuizWords.items.length) {
      state.vocab.allWords = cachedQuizWords.items;
      state.vocab.wordsTotal = cachedQuizWords.total || cachedQuizWords.items.length;
      if (state.vocab.filteredWords.length === 0) {
        state.vocab.filteredWords = cachedQuizWords.items.slice(0, IMPORT_PAGE_SIZE);
      }
      if (state.vocab.quizQueue.length === 0) {
        resetQuizRound(false);
      }
    }

    const cachedCats = cacheGet(`pub:reading_cats:${state.reading.activeExamType}`);
    if (cachedCats && Array.isArray(cachedCats.items)) {
      state.reading.categories = cachedCats.items;
    }
  }

  /* ==================== 数量练习配额管理 ==================== */
  async function loadQuotas() {
    const data = await apiFetch("/api/quotas");
    if (data && data.quotas) {
      state.quotas = { ...state.quotas, ...data.quotas };
      const k = userCacheKey("quotas");
      if (k) cacheSet(k, { quotas: state.quotas });
      if (state.activeTab === "grammar" && state.grammar.mode === "practice") {
        renderGrammar();
      }
    }
  }

  function getQuota(mod) {
    return state.quotas[mod];
  }

  function getEffectiveTarget(mod) {
    const q = getQuota(mod);
    return q ? Number(q.effective_target) : QUOTA_META[mod].defaultVal;
  }

  function renderQuotaBarHtml(mod, availableCount) {
    const q = getQuota(mod);
    const meta = QUOTA_META[mod];
    const modeLabel =
      q.active_mode === "today"
        ? "今日任务"
        : q.active_mode === "long_term"
          ? "长期任务"
          : "默认长期";
    const tagCls = q.active_mode === "today" ? "tag tag-warn" : "tag";
    const actualPush = Math.min(q.effective_target, availableCount);
    const capHint =
      q.effective_target > availableCount
        ? `（库内 ${availableCount} ${meta.unit}，实推 ${actualPush} ${meta.unit}）`
        : `（本轮推送 ${actualPush} ${meta.unit}）`;

    return `
      <div class="quota-bar">
        <div class="quota-info">
          <span class="${tagCls}">${modeLabel}</span>
          <span><strong>${q.effective_target} ${meta.unit}</strong>${capHint}</span>
        </div>
        <button class="quota-trigger-btn" data-open-quota="${mod}" type="button">${UI_ICONS.sliders}<span>题量</span></button>
      </div>
    `;
  }

  function openQuotaModal(mod) {
    const q = getQuota(mod);
    state.quotaModal.module = mod;
    state.quotaModal.selectedMode = "today";
    state.quotaModal.errorMsg = "";
    quotaModalEl.classList.remove("hidden");
    renderQuotaModal();
  }

  function closeQuotaModal() {
    state.quotaModal.module = null;
    state.quotaModal.errorMsg = "";
    quotaModalEl.classList.add("hidden");
  }

  quotaModalEl.addEventListener("click", (e) => {
    if (e.target === quotaModalEl) closeQuotaModal();
  });

  function buildOptimisticQuota(prev, mode, targetVal) {
    const next = { ...prev };
    const curDate = todayDateStr();
    if (mode === "today") {
      next.today_target = Number(targetVal);
      next.today_date = curDate;
    } else if (mode === "long_term") {
      next.long_term_target = Number(targetVal);
    } else if (mode === "clear_today") {
      next.today_target = null;
      next.today_date = "";
    }
    if (next.today_target !== null && next.today_date === curDate) {
      next.active_mode = "today";
      next.effective_target = Number(next.today_target);
    } else if (next.long_term_target !== null) {
      next.active_mode = "long_term";
      next.effective_target = Number(next.long_term_target);
    } else {
      next.active_mode = "default";
      next.effective_target = Number(next.default_long_term);
    }
    return next;
  }

  function applyAfterQuotaChange(changedMod) {
    if (changedMod === "vocab") {
      resetQuizRound(true);
      const target = getEffectiveTarget("vocab");
      if (target > state.vocab.allWords.length && state.vocab.allWords.length < (state.vocab.wordsTotal || Infinity)) {
        loadWordsForQuiz({ background: false });
      }
    } else if (changedMod === "grammar_component") {
      if (state.grammar.activeCategory === "component" && state.grammar.activeSubtopic) {
        startGrammarSession("component", state.grammar.activeSubtopic);
      } else {
        renderGrammar();
      }
    } else if (changedMod === "grammar_tense") {
      if (state.grammar.activeCategory === "tense" && state.grammar.activeSubtopic) {
        startGrammarSession("tense", state.grammar.activeSubtopic);
      } else {
        renderGrammar();
      }
    } else if (changedMod === "grammar_collocation") {
      if (state.grammar.activeCategory === "collocation") {
        startGrammarSession("collocation", "all");
      } else {
        renderGrammar();
      }
    }
  }

  function renderQuotaModal() {
    const mod = state.quotaModal.module;
    if (!mod) return;
    const q = getQuota(mod);
    const meta = QUOTA_META[mod];
    const sel = state.quotaModal.selectedMode;
    const initialInput =
      sel === "today"
        ? q.today_target ?? q.effective_target
        : q.long_term_target ?? q.default_long_term;

    const currentDesc =
      q.active_mode === "today"
        ? `今日任务 ${q.today_target} ${meta.unit}（优先于长期任务 ${q.long_term_target ?? q.default_long_term} ${meta.unit}）`
        : q.active_mode === "long_term"
          ? `长期任务 ${q.long_term_target} ${meta.unit}（永久有效）`
          : `默认长期任务 ${q.default_long_term} ${meta.unit}`;

    quotaModalBodyEl.innerHTML = `
      <div class="modal-header">
        <h3 class="modal-title">${meta.name} · 数量练习设置</h3>
        <button class="mini-btn" id="quota-close-btn" type="button">关闭</button>
      </div>

      <div class="mode-switch-grid">
        <button class="mode-option-btn ${sel === "today" ? "active" : ""}" data-qmode="today" type="button">
          <strong>今日任务</strong>
          <span>仅限今天，每日自动重置</span>
        </button>
        <button class="mode-option-btn ${sel === "long_term" ? "active" : ""}" data-qmode="long_term" type="button">
          <strong>长期任务</strong>
          <span>期限永久（默认 ${q.default_long_term} ${meta.unit}）</span>
        </button>
      </div>

      <label class="feynman-label" for="quota-target-input">
        设定${sel === "today" ? "今日" : "长期"}${meta.name}数量（${meta.unit}）
      </label>
      <input
        class="text-input"
        id="quota-target-input"
        type="number"
        min="1"
        max="500"
        value="${initialInput}"
      />

      ${
        state.quotaModal.errorMsg
          ? `<div class="notice-bar notice-err" style="margin-top:8px;">${escapeHtml(state.quotaModal.errorMsg)}</div>`
          : ""
      }

      <div class="quota-rule-tip">
        <div><strong>当前生效：</strong>${currentDesc}</div>
        <div>推送优先级：今日任务 &gt; 长期任务 &gt; 默认长期值（单词 80 / 句子成分 2 / 时态 2 / 固定搭配 5），各模块独立生效互不干扰。</div>
      </div>

      <button class="btn btn-primary" id="quota-save-btn" type="button">保存并按此数量推送</button>
      ${
        q.today_target !== null
          ? `<button class="btn btn-ghost" id="quota-clear-today-btn" type="button" style="margin-top:8px;">清除今日任务（恢复长期任务）</button>`
          : ""
      }
    `;
  }

  // Quota modal 单次事件委托
  quotaModalBodyEl.addEventListener("click", async (e) => {
    const mod = state.quotaModal.module;
    if (!mod) return;

    if (e.target.closest("#quota-close-btn")) {
      closeQuotaModal();
      return;
    }

    const qModeBtn = e.target.closest("[data-qmode]");
    if (qModeBtn) {
      state.quotaModal.selectedMode = qModeBtn.dataset.qmode;
      state.quotaModal.errorMsg = "";
      renderQuotaModal();
      return;
    }

    if (e.target.closest("#quota-save-btn")) {
      const inputEl = document.getElementById("quota-target-input");
      const val = Number(inputEl ? inputEl.value : NaN);
      if (!Number.isInteger(val) || val < 1 || val > 500) {
        state.quotaModal.errorMsg = "请输入 1 到 500 之间的整数";
        renderQuotaModal();
        return;
      }
      const mode = state.quotaModal.selectedMode;
      const prevQuota = { ...state.quotas[mod] };
      state.quotas[mod] = buildOptimisticQuota(prevQuota, mode, val);
      closeQuotaModal();
      applyAfterQuotaChange(mod);

      try {
        const res = await apiFetch(`/api/quotas/${mod}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, target: val })
        });
        if (res?.quota) state.quotas[mod] = res.quota;
        const k = userCacheKey("quotas");
        if (k) cacheSet(k, { quotas: state.quotas });
      } catch (err) {
        state.quotas[mod] = prevQuota;
        applyAfterQuotaChange(mod);
        showToast(err.message || "配额保存失败，已恢复原设置", "error");
      }
      return;
    }

    if (e.target.closest("#quota-clear-today-btn")) {
      const prevQuota = { ...state.quotas[mod] };
      state.quotas[mod] = buildOptimisticQuota(prevQuota, "clear_today", null);
      closeQuotaModal();
      applyAfterQuotaChange(mod);

      try {
        const res = await apiFetch(`/api/quotas/${mod}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "clear_today" })
        });
        if (res?.quota) state.quotas[mod] = res.quota;
        const k = userCacheKey("quotas");
        if (k) cacheSet(k, { quotas: state.quotas });
      } catch (err) {
        state.quotas[mod] = prevQuota;
        applyAfterQuotaChange(mod);
        showToast(err.message || "清除今日任务失败，已恢复原设置", "error");
      }
    }
  });

  /* ==================== Tab 切换（零阻塞瞬切 + 后台 SWR 同步） ==================== */
  function syncTopBarMeta(tabName) {
    const meta = TAB_META[tabName];
    topTitleEl.textContent = meta.title;
    topSubtitleEl.textContent = meta.subtitle;
    topActionBtn.textContent =
      tabName === "grammar" || (tabName === "vocab" && state.vocab.subTab === "quiz")
        ? "重来"
        : "刷新";
  }

  function switchTab(tabName, options = {}) {
    const { skipFetch = false } = options;
    state.activeTab = tabName;
    syncTopBarMeta(tabName);

    navButtons.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isMatch);
      btn.classList.remove("icon-anim");
      if (isMatch && !skipFetch) {
        void btn.offsetWidth;
        btn.classList.add("icon-anim");
      }
    });
    if (bottomNavEl && Object.prototype.hasOwnProperty.call(TAB_INDEX_MAP, tabName)) {
      bottomNavEl.style.setProperty("--active-index", String(TAB_INDEX_MAP[tabName]));
    }
    Object.keys(tabPanels).forEach((key) => {
      tabPanels[key].classList.toggle("active", key === tabName);
    });

    appContentEl.scrollTop = 0;

    // 1. 立即同步渲染缓存或骨架屏，绝不阻塞点击
    if (tabName === "vocab") {
      renderVocab();
      if (!skipFetch) {
        Promise.all([
          loadNotebookBundle({ background: true }).catch(() => {}),
          ensureQuizWordsLoaded({ background: true }).catch(() => {}),
          state.vocab.subTab === "import"
            ? loadFilteredWords({ reset: true, background: true }).catch(() => {})
            : Promise.resolve()
        ]);
      }
    } else if (tabName === "reading") {
      renderReading();
      if (!skipFetch) {
        Promise.all([
          loadReadingCollections({ silent: true }).catch(() => {}),
          loadCurrentReadingPracticeView({ background: true }).catch(() => {})
        ]);
      }
    } else if (tabName === "grammar") {
      renderGrammar();
      if (!skipFetch) {
        Promise.all([
          loadGrammarMistakes({ silent: true }).catch(() => {}),
          refreshCloudGrammarQuestions({ silent: true }).catch(() => {})
        ]);
      }
    } else if (tabName === "wordbook") {
      renderWordbook();
      if (!skipFetch) {
        loadNotebookBundle({ background: true }).catch(() => {});
      }
    }
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // 轻量捕获委托：为功能按钮/分段控件的 .ui-icon 触发细腻即时微动画
  if (appFrameEl) {
    const LOCATOR_ATTRS = [
      "data-vocab-sub",
      "data-rmode",
      "data-exam-type",
      "data-gmode",
      "data-gcat",
      "data-gm-cat",
      "data-open-quota",
      "data-wb-src",
      "data-imp-speak",
      "data-wb-speak"
    ];
    function playUiIconAnim(target) {
      if (!target || !target.isConnected) return;
      if (target._uiIconTimer) {
        clearTimeout(target._uiIconTimer);
        target._uiIconTimer = null;
      }
      target.classList.remove("ui-icon-play");
      void target.offsetWidth;
      target.classList.add("ui-icon-play");
      const cleanup = () => {
        if (target._uiIconTimer) {
          clearTimeout(target._uiIconTimer);
          target._uiIconTimer = null;
        }
        target.classList.remove("ui-icon-play");
      };
      target.addEventListener("animationend", cleanup, { once: true });
      target._uiIconTimer = setTimeout(cleanup, 420);
    }
    appFrameEl.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("button");
        if (!btn || !btn.querySelector(".ui-icon")) return;
        let sel = "";
        if (btn.id) {
          sel = `#${btn.id}`;
        } else {
          for (const attr of LOCATOR_ATTRS) {
            if (btn.hasAttribute(attr)) {
              const val = btn.getAttribute(attr) || "";
              sel = `[${attr}="${val.replace(/"/g, '\\"')}"]`;
              break;
            }
          }
        }
        requestAnimationFrame(() => {
          const target = btn.isConnected ? btn : sel ? appFrameEl.querySelector(sel) : null;
          playUiIconAnim(target);
        });
      },
      true
    );
  }

  topActionBtn.addEventListener("click", async () => {
    if (state.activeTab === "grammar") {
      if (state.grammar.mode === "mistakes") {
        state.grammar.folderAnswers = {};
        state.grammar.viewingMistakeId = null;
        renderGrammar();
        await loadGrammarMistakes({ silent: false }).catch((err) => showToast(err.message, "error"));
      } else {
        resetGrammar();
      }
    } else if (state.activeTab === "vocab") {
      if (state.vocab.subTab === "quiz") {
        resetQuizRound(true);
      } else if (state.vocab.subTab === "review") {
        await loadNotebookBundle({ background: false }).catch((err) => showToast(err.message, "error"));
      } else {
        await loadFilteredWords({ reset: true, background: false }).catch((err) => showToast(err.message, "error"));
      }
    } else if (state.activeTab === "reading") {
      if (state.reading.mode !== "practice" && state.reading.viewingPassageId) {
        await Promise.all([
          loadReadingCollections({ silent: false }).catch(() => {}),
          openPassageDetailInCollection(state.reading.viewingPassageId, { forceRefresh: true }).catch((err) =>
            showToast(err.message, "error")
          )
        ]);
      } else {
        await Promise.all([
          loadReadingCollections({ silent: false }).catch((err) => showToast(err.message, "error")),
          state.reading.mode === "practice"
            ? loadCurrentReadingPracticeView({ background: false, forceRefresh: true }).catch((err) =>
                showToast(err.message, "error")
              )
            : Promise.resolve()
        ]);
      }
    } else if (state.activeTab === "wordbook") {
      await loadNotebookBundle({ background: false }).catch((err) => showToast(err.message, "error"));
    }
  });

  /* ==================== 1. 背单词（四选一 + 费曼 Review + 导入） ==================== */
  async function loadWordsForQuiz(options = {}) {
    const { background = false } = options;
    const mySeq = ++seq.wordsQuiz;
    const targetLimit = Math.max(getEffectiveTarget("vocab"), 40);

    if (state.vocab.allWords.length === 0 && !background) {
      state.vocab.loadingWords = true;
      if (state.activeTab === "vocab" && state.vocab.subTab === "quiz") renderVocab();
    }

    try {
      let collected = [];
      let total = 0;
      let offset = 0;
      while (collected.length < targetLimit) {
        const batchSize = Math.min(200, targetLimit - collected.length);
        const data = await apiFetch(
          `/api/words?limit=${batchSize}&offset=${offset}&skip_nb=1`
        );
        if (mySeq !== seq.wordsQuiz) return;
        const batch = data.items || [];
        total = data.total ?? total;
        collected = collected.concat(batch);
        if (batch.length < batchSize || collected.length >= total) break;
        offset += batch.length;
      }

      state.vocab.allWords = collected;
      state.vocab.wordsTotal = total || collected.length;
      if (state.vocab.filteredWords.length === 0) {
        state.vocab.filteredWords = collected.slice(0, IMPORT_PAGE_SIZE);
      }

      cacheSet("pub:words:quiz", {
        total: state.vocab.wordsTotal,
        items: collected.slice(0, 200)
      });

      const quizUntouched =
        state.vocab.quizQueue.length === 0 &&
        state.vocab.masteredIds.size === 0 &&
        state.vocab.wrongIds.size === 0;
      if (quizUntouched) {
        resetQuizRound(false);
      }
    } finally {
      if (mySeq === seq.wordsQuiz) {
        state.vocab.loadingWords = false;
        if (state.activeTab === "vocab" && state.vocab.subTab === "quiz") {
          renderVocab();
        }
      }
    }
  }

  async function ensureQuizWordsLoaded(options = {}) {
    const targetLimit = Math.max(getEffectiveTarget("vocab"), 40);
    if (
      state.vocab.allWords.length >= targetLimit ||
      (state.vocab.wordsTotal > 0 && state.vocab.allWords.length >= state.vocab.wordsTotal)
    ) {
      return;
    }
    return loadWordsForQuiz(options);
  }

  async function loadFilteredWords(options = {}) {
    const { reset = true, background = false } = options;
    const mySeq = ++seq.wordsImport;
    const offset = reset ? 0 : state.vocab.filteredWords.length;

    if (reset && state.vocab.filteredWords.length === 0 && !background) {
      state.vocab.loadingImport = true;
      if (state.activeTab === "vocab" && state.vocab.subTab === "import") renderVocab();
    } else if (!reset) {
      state.vocab.loadingMoreImport = true;
      const moreBtn = document.getElementById("lib-load-more-btn");
      if (moreBtn) {
        moreBtn.disabled = true;
        moreBtn.textContent = "加载中...";
      }
    }

    try {
      const q = encodeURIComponent(state.vocab.searchQuery);
      const data = await apiFetch(
        `/api/words?q=${q}&limit=${IMPORT_PAGE_SIZE}&offset=${offset}&skip_nb=1`
      );
      if (mySeq !== seq.wordsImport) return;
      const incoming = data.items || [];
      state.vocab.filteredWords = reset
        ? incoming
        : state.vocab.filteredWords.concat(incoming);
      state.vocab.wordsTotal = data.total ?? state.vocab.filteredWords.length;
    } finally {
      if (mySeq === seq.wordsImport) {
        state.vocab.loadingImport = false;
        state.vocab.loadingMoreImport = false;
        if (state.activeTab === "vocab" && state.vocab.subTab === "import") {
          renderVocab();
        }
      }
    }
  }

  function buildQuizOptions(targetWord) {
    const pool = state.vocab.allWords.filter((w) => w.word !== targetWord.word);
    const distractors = shuffle(pool)
      .slice(0, 3)
      .map((w) => ({ text: w.meaning, isCorrect: false }));
    return shuffle([{ text: targetWord.meaning, isCorrect: true }, ...distractors]);
  }

  function resetQuizRound(shouldRender = true) {
    const limit = getEffectiveTarget("vocab");
    state.vocab.quizQueue = state.vocab.allWords.slice(0, limit);
    state.vocab.quizTotal = state.vocab.quizQueue.length;
    state.vocab.masteredIds = new Set();
    state.vocab.wrongIds = new Set();
    state.vocab.selectedIndex = null;
    state.vocab.lastCorrect = false;
    state.vocab.currentOptions =
      state.vocab.quizQueue.length > 0 ? buildQuizOptions(state.vocab.quizQueue[0]) : [];
    if (shouldRender) renderVocab();
  }

  function patchQuizFavButtonInPlace() {
    const favBtn = document.getElementById("quiz-fav-btn");
    const current = state.vocab.quizQueue[0];
    if (!favBtn || !current) return;
    const isFav = Boolean(state.vocab.notebookMap[current.word]);
    favBtn.classList.toggle("active", isFav);
    favBtn.innerHTML = favBtnHtml(isFav);
  }

  function patchImportAddButtonsInPlace() {
    vocabStage.querySelectorAll("[data-imp-add]").forEach((btn) => {
      const inNb = Boolean(state.vocab.notebookMap[btn.dataset.impAdd]);
      btn.className = `btn btn-sm ${inNb ? "btn-ghost" : "btn-primary"}`;
      btn.disabled = inNb;
      btn.textContent = inNb ? "已收藏" : "+ 生词本";
    });
  }

  function renderVocab() {
    if (state.activeTab === "vocab") {
      topActionBtn.textContent = state.vocab.subTab === "quiz" ? "重来" : "刷新";
    }
    vocabSubTabsEl.innerHTML = `
      <button class="sub-tab ${state.vocab.subTab === "quiz" ? "active" : ""}" data-vocab-sub="quiz" type="button">
        ${UI_ICONS.quiz}<span>刷词</span>
      </button>
      <button class="sub-tab ${state.vocab.subTab === "review" ? "active" : ""}" data-vocab-sub="review" type="button">
        ${UI_ICONS.review}<span>复习</span><span class="sub-tab-count">${state.vocab.dueCount}</span>
      </button>
      <button class="sub-tab ${state.vocab.subTab === "import" ? "active" : ""}" data-vocab-sub="import" type="button">
        ${UI_ICONS.library}<span>词库</span>
      </button>
    `;

    if (state.vocab.subTab === "quiz") {
      renderVocabQuizStage();
    } else if (state.vocab.subTab === "review") {
      renderDueReviewStage();
    } else {
      renderImportStage();
    }
  }

  // 单次绑定背单词子 Tab 事件
  vocabSubTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-vocab-sub]");
    if (!btn) return;
    const nextSub = btn.dataset.vocabSub;
    if (state.vocab.subTab === nextSub) return;

    state.vocab.subTab = nextSub;
    state.vocab.lastReviewFeedback = "";
    renderVocab();

    if (nextSub === "review") {
      loadNotebookBundle({ background: true }).catch(() => {});
    } else if (nextSub === "import") {
      loadFilteredWords({ reset: true, background: state.vocab.filteredWords.length > 0 }).catch(
        () => {}
      );
    } else {
      Promise.all([
        loadNotebookBundle({ background: true }).catch(() => {}),
        ensureQuizWordsLoaded({ background: true }).catch(() => {})
      ]);
    }
  });

  function renderVocabQuizStage() {
    const libraryTotal = state.vocab.allWords.length;
    const total = state.vocab.quizTotal;
    const mastered = state.vocab.masteredIds.size;
    const remaining = state.vocab.quizQueue.length;
    const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;
    const quotaBarHtml = renderQuotaBarHtml("vocab", libraryTotal);

    if (libraryTotal === 0) {
      if (state.vocab.loadingWords) {
        vocabStage.innerHTML = `${quotaBarHtml}${renderSkeletonCards(2)}`;
        return;
      }
      vocabStage.innerHTML = `${quotaBarHtml}<div class="card empty-card"><strong>词库为空</strong>请先前往「导入词库」导入真题高频词 JSON。</div>`;
      return;
    }

    const progressHtml = `
      ${quotaBarHtml}
      <div class="progress-bar-wrap">
        <div class="progress-meta">
          <span>本轮已掌握 ${mastered} / ${total}</span>
          <span>剩余 ${remaining} 词</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${percent}%"></div>
        </div>
      </div>
    `;

    if (remaining === 0) {
      const firstPassCount = total - state.vocab.wrongIds.size;
      const rate = total > 0 ? Math.round((firstPassCount / total) * 100) : 0;
      vocabStage.innerHTML = `
        ${progressHtml}
        <div class="card empty-card">
          <strong>本轮词汇已完成</strong>
          <p style="margin:6px 0 14px;">本轮推送的 ${total} 个考研核心词均已掌握 · 首次答对率 ${rate}%</p>
          <button class="btn btn-primary" id="quiz-restart-btn" type="button">再来一轮</button>
        </div>
      `;
      return;
    }

    const current = state.vocab.quizQueue[0];
    const isAnswered = state.vocab.selectedIndex !== null;
    const isReview = state.vocab.wrongIds.has(current.word);
    const isFav = Boolean(state.vocab.notebookMap[current.word]);

    const optionsHtml = state.vocab.currentOptions
      .map((opt, idx) => {
        let cls = "option-btn";
        if (isAnswered) {
          if (opt.isCorrect) cls += " correct";
          else if (idx === state.vocab.selectedIndex) cls += " wrong";
        }
        return `
          <button class="${cls}" data-quiz-opt="${idx}" type="button" ${isAnswered ? "disabled" : ""}>
            <strong>${OPTION_LETTERS[idx]}.</strong>
            <span>${escapeHtml(opt.text)}</span>
          </button>
        `;
      })
      .join("");

    let feedbackHtml = "";
    if (isAnswered) {
      const nextLabel = remaining === 1 && state.vocab.lastCorrect ? "查看本轮结果" : "下一个单词";
      feedbackHtml = `
        <div class="feedback-card">
          <p class="feedback-status ${state.vocab.lastCorrect ? "ok" : "err"}">
            ${state.vocab.lastCorrect ? "回答正确，已标记为掌握" : "答错了，已放回本轮队尾重考"}
          </p>
          <div><strong>${escapeHtml(current.pos)}</strong> ${escapeHtml(current.meaning)}</div>
          ${
            current.uncommon_meaning
              ? `<div class="uncommon-box"><strong>熟词僻义：</strong>${escapeHtml(current.uncommon_meaning)}</div>`
              : ""
          }
          ${current.example_en ? `<div class="context-quote">${escapeHtml(current.example_en)}<br/>${escapeHtml(current.example_cn || "")}</div>` : ""}
        </div>
        <div style="margin-top:12px;">
          <button class="btn btn-primary" id="quiz-next-btn" type="button">${nextLabel}</button>
        </div>
      `;
    }

    vocabStage.innerHTML = `
      ${progressHtml}
      <div class="card">
        <div class="review-head">
          <div class="review-badges">
            ${current.pos ? `<span class="tag">${escapeHtml(current.pos)}</span>` : ""}
            ${current.freq_years ? `<span class="tag">考频：${escapeHtml(current.freq_years)}</span>` : ""}
            ${isReview ? `<span class="tag tag-warn">错词重考</span>` : ""}
          </div>
          <h2 class="review-word">${escapeHtml(current.word)}</h2>
          <div class="review-phonetic">
            <span>${escapeHtml(current.phonetic || "")}</span>
            <button class="speak-btn" id="quiz-speak-btn" type="button">${UI_ICONS.volume}<span>发音</span></button>
            <button class="fav-btn ${isFav ? "active" : ""}" id="quiz-fav-btn" type="button">
              ${favBtnHtml(isFav)}
            </button>
          </div>
        </div>

        <div class="option-list">${optionsHtml}</div>
        ${feedbackHtml}
      </div>
    `;
  }

  function renderDueReviewStage() {
    const feedbackBanner = state.vocab.lastReviewFeedback
      ? `<div class="notice-bar notice-ok">${escapeHtml(state.vocab.lastReviewFeedback)}</div>`
      : "";

    if (state.vocab.dueItems.length === 0) {
      const tipText =
        state.vocab.totalNotebook === 0
          ? "生词本还是空的。在「背单词」点「☆ 收藏」或在「阅读理解」点词加入生词本后，系统会按 1/2/4/7/15/30 天费曼记忆曲线自动推送复习。"
          : `生词本共 ${state.vocab.totalNotebook} 词，当前全部未到期。到期后会自动推送到这里。`;
      vocabStage.innerHTML = `
        ${feedbackBanner}
        <div class="card empty-card">
          <strong>当前没有到期复习单词</strong>
          <p style="margin:6px 0 14px;">${escapeHtml(tipText)}</p>
          <button class="btn btn-primary" id="review-go-reading-btn" type="button">去阅读理解做真题</button>
        </div>
      `;
      return;
    }

    const item = state.vocab.dueItems[0];
    const stage = Number(item.review_stage || 0);
    const nextPassDays = REVIEW_INTERVALS[Math.min(stage, REVIEW_INTERVALS.length - 1)];

    const curveHtml = REVIEW_INTERVALS.map((d, idx) => {
      let cls = "curve-step";
      if (idx < stage) cls += " passed";
      else if (idx === stage) cls += " current";
      return `<span class="${cls}">${d}天</span>`;
    }).join("");

    const revealHtml = state.vocab.revealed
      ? `
        <div class="answer-reveal">
          <div><strong>核心释义：</strong>${escapeHtml(item.pos)} ${escapeHtml(item.meaning)}</div>
          ${
            item.uncommon_meaning
              ? `<div class="uncommon-box"><strong>熟词僻义：</strong>${escapeHtml(item.uncommon_meaning)}</div>`
              : ""
          }
          ${item.context_sentence ? `<div class="context-quote">${escapeHtml(item.context_sentence)}</div>` : ""}
        </div>
        <div class="btn-row">
          <button class="btn btn-danger" id="review-forget-btn" type="button">忘了（1天后重来）</button>
          <button class="btn btn-success" id="review-pass-btn" type="button">记住了（${nextPassDays}天后）</button>
        </div>
      `
      : `
        <div style="margin-top:12px;">
          <button class="btn btn-primary" id="review-reveal-btn" type="button">核对释义与熟词僻义</button>
        </div>
      `;

    vocabStage.innerHTML = `
      ${feedbackBanner}
      <div class="card">
        <div class="review-head">
          <div class="review-badges">
            <span class="tag">${item.source === "reading" ? "阅读生词" : "收藏词汇"}</span>
            ${item.source_passage ? `<span class="tag tag-warn">${escapeHtml(item.source_passage)}</span>` : ""}
          </div>
          <h2 class="review-word">${escapeHtml(item.word)}</h2>
          <div class="review-phonetic">
            <span>${escapeHtml(item.phonetic || "")}</span>
            <button class="speak-btn" id="review-speak-btn" type="button">${UI_ICONS.volume}<span>发音</span></button>
          </div>
          <div class="curve-strip" title="费曼记忆曲线周期">${curveHtml}</div>
        </div>

        ${item.context_sentence && !state.vocab.revealed ? `<div class="context-quote">${escapeHtml(item.context_sentence)}</div>` : ""}

        <label class="feynman-label" for="feynman-note-input">费曼自测复述（用自己的话写下释义 / 熟词僻义）</label>
        <textarea
          class="textarea-input"
          id="feynman-note-input"
          placeholder="先不看答案，用自己的话复述这个词的意思..."
        >${escapeHtml(state.vocab.draftNote)}</textarea>

        ${revealHtml}
      </div>
    `;
  }

  function renderImportStage() {
    const sampleJson = JSON.stringify(
      [
        {
          word: "compel",
          phonetic: "/kəmˈpel/",
          pos: "v.",
          meaning: "强迫；迫使",
          uncommon_meaning: "令人信服的（compelling）",
          freq_years: "1998,2012,2021",
          example_en: "New regulations compel firms to disclose emissions.",
          example_cn: "新规迫使企业披露排放数据。"
        }
      ],
      null,
      2
    );

    const importFeedback = state.vocab.importMsg
      ? `<div class="notice-bar ${state.vocab.importIsError ? "notice-err" : "notice-ok"}">${escapeHtml(state.vocab.importMsg)}</div>`
      : "";

    let wordsHtml = "";
    if (state.vocab.loadingImport && state.vocab.filteredWords.length === 0) {
      wordsHtml = renderSkeletonCards(3);
    } else {
      wordsHtml = state.vocab.filteredWords
        .map((w) => {
          const inNb = Boolean(state.vocab.notebookMap[w.word]);
          return `
            <div class="card wb-card">
              <div class="wb-item-top">
                <div>
                  <div class="wb-word-line">
                    <h3 class="wb-word">${escapeHtml(w.word)}</h3>
                    <span class="wb-phonetic">${escapeHtml(w.phonetic)}</span>
                    ${w.pos ? `<span class="tag">${escapeHtml(w.pos)}</span>` : ""}
                  </div>
                  <p class="wb-meaning">${escapeHtml(w.meaning)}</p>
                </div>
                <div class="wb-actions">
                  <button class="speak-btn" data-imp-speak="${escapeHtml(w.word)}" type="button">${UI_ICONS.volume}<span>发音</span></button>
                  <button class="btn btn-sm ${inNb ? "btn-ghost" : "btn-primary"}" data-imp-add="${escapeHtml(w.word)}" type="button" ${inNb ? "disabled" : ""}>
                    ${inNb ? "已收藏" : "+ 生词本"}
                  </button>
                </div>
              </div>
              ${w.uncommon_meaning ? `<div class="uncommon-box"><strong>熟词僻义：</strong>${escapeHtml(w.uncommon_meaning)}</div>` : ""}
            </div>
          `;
        })
        .join("");

      if (state.vocab.filteredWords.length < state.vocab.wordsTotal) {
        wordsHtml += `
          <div style="margin-top:12px;">
            <button class="btn btn-ghost" id="lib-load-more-btn" type="button" ${state.vocab.loadingMoreImport ? "disabled" : ""}>
              ${state.vocab.loadingMoreImport ? "加载中..." : `加载更多词汇（已显示 ${state.vocab.filteredWords.length} / ${state.vocab.wordsTotal}）`}
            </button>
          </div>
        `;
      }
    }

    vocabStage.innerHTML = `
      <div class="card import-box">
        <div style="font-size:13.5px; font-weight:700; margin-bottom:8px;">
          导入 1996+ 真题高频词 JSON（当前词库共 ${state.vocab.wordsTotal} 词）
        </div>
        ${importFeedback}
        <div class="file-row">
          <input class="file-input" id="json-file-input" type="file" accept=".json,application/json" />
          <button class="btn btn-sm btn-primary" id="upload-json-btn" type="button">上传文件导入</button>
        </div>
        <textarea class="textarea-input" id="json-paste-input" placeholder="或直接粘贴 JSON 词条数组 [...]"></textarea>
        <div style="margin-top:8px;">
          <button class="btn btn-sm btn-primary" id="paste-import-btn" type="button">粘贴 JSON 导入</button>
        </div>
        <pre class="code-sample">${escapeHtml(sampleJson)}</pre>
      </div>

      <div class="search-row">
        <input class="text-input" id="lib-search-input" type="text" placeholder="搜索单词、释义或熟词僻义..." value="${escapeHtml(state.vocab.searchQuery)}" />
        <button class="btn btn-sm btn-primary" id="lib-search-btn" type="button">搜索</button>
      </div>

      ${wordsHtml}
    `;
  }

  function optimisticToggleWordNotebook(wordObj, source = "vocab") {
    const wordKey = String(wordObj.word || "").trim().toLowerCase();
    const existingId = state.vocab.notebookMap[wordKey];
    const snapshotAll = state.notebookAllItems.slice();

    if (existingId) {
      const nextAll = snapshotAll.filter((it) => it.word !== wordKey);
      applyNotebookAllItems(nextAll, { preserveReviewDraft: true, persist: true });
      patchQuizFavButtonInPlace();
      patchImportAddButtonsInPlace();

      enqueueWordOp(wordKey, async () => {
        const curId = snapshotAll.find((it) => it.word === wordKey)?.id ?? existingId;
        if (curId > 0) {
          await apiFetch(`/api/notebook/${curId}`, { method: "DELETE" });
        }
      }).catch((err) => {
        applyNotebookAllItems(snapshotAll, { preserveReviewDraft: true, persist: true });
        patchQuizFavButtonInPlace();
        patchImportAddButtonsInPlace();
        showToast(err.message || "取消收藏失败，已恢复状态", "error");
      });
    } else {
      const tempId = _tempIdSeed--;
      const nowStr = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
      const optimisticItem = {
        id: tempId,
        word: wordKey,
        word_id: wordObj.id ?? wordObj.word_id ?? null,
        source,
        phonetic: wordObj.phonetic || "",
        pos: wordObj.pos || "",
        meaning: wordObj.meaning || "待补充释义",
        uncommon_meaning: wordObj.uncommon_meaning || "",
        context_sentence: wordObj.example_en || wordObj.context_sentence || "",
        source_passage: wordObj.source_passage || "",
        feynman_note: "",
        review_stage: 0,
        next_review_at: nowStr,
        last_reviewed_at: null,
        created_at: nowStr,
        interval_days: REVIEW_INTERVALS[0],
        is_due: true
      };
      applyNotebookAllItems([optimisticItem, ...snapshotAll], {
        preserveReviewDraft: true,
        persist: true
      });
      patchQuizFavButtonInPlace();
      patchImportAddButtonsInPlace();

      enqueueWordOp(wordKey, async () => {
        const res = await apiFetch("/api/notebook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word: wordKey,
            word_id: wordObj.id ?? wordObj.word_id ?? null,
            source,
            phonetic: wordObj.phonetic || "",
            pos: wordObj.pos || "",
            meaning: wordObj.meaning || "",
            uncommon_meaning: wordObj.uncommon_meaning || "",
            context_sentence: wordObj.example_en || wordObj.context_sentence || "",
            source_passage: wordObj.source_passage || "",
            skip_word_lookup: Boolean(wordObj.meaning)
          })
        });
        if (res?.item) {
          const updated = state.notebookAllItems.map((it) =>
            it.id === tempId || it.word === res.item.word ? res.item : it
          );
          applyNotebookAllItems(updated, { preserveReviewDraft: true, persist: true });
        }
      }).catch((err) => {
        applyNotebookAllItems(snapshotAll, { preserveReviewDraft: true, persist: true });
        patchQuizFavButtonInPlace();
        patchImportAddButtonsInPlace();
        showToast(err.message || "加入生词本失败，已撤销", "error");
      });
    }
  }

  function optimisticSubmitDueReview(result) {
    const item = state.vocab.dueItems[0];
    if (!item) return;

    const snapshotAll = state.notebookAllItems.slice();
    const prevRevealed = state.vocab.revealed;
    const prevDraftNote = state.vocab.draftNote;
    const prevFeedback = state.vocab.lastReviewFeedback;

    const stage = Number(item.review_stage || 0);
    const isPass = result === "pass";
    const days = isPass
      ? REVIEW_INTERVALS[Math.min(stage, REVIEW_INTERVALS.length - 1)]
      : REVIEW_INTERVALS[0];
    const nextStage = isPass ? Math.min(stage + 1, REVIEW_INTERVALS.length - 1) : 0;
    const nowDt = new Date();
    const nowStr = nowDt.toISOString().replace(/\.\d{3}Z$/, "Z");
    const nextReviewAt = new Date(nowDt.getTime() + days * 86400 * 1000)
      .toISOString()
      .replace(/\.\d{3}Z$/, "Z");

    const updatedAll = snapshotAll.map((it) => {
      if (it.id !== item.id) return it;
      return {
        ...it,
        feynman_note: prevDraftNote.trim(),
        review_stage: nextStage,
        next_review_at: nextReviewAt,
        last_reviewed_at: nowStr,
        interval_days: REVIEW_INTERVALS[Math.min(nextStage, REVIEW_INTERVALS.length - 1)],
        is_due: false
      };
    });

    state.vocab.lastReviewFeedback = isPass
      ? `「${item.word}」已掌握，下次复习：${days} 天后`
      : `「${item.word}」已重置周期，将在 ${days} 天后重新推送`;
    applyNotebookAllItems(updatedAll, { preserveReviewDraft: false, persist: true });
    renderVocab();

    enqueueWordOp(item.word, async () => {
      const res = await apiFetch(`/api/reviews/${item.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          result,
          feynman_note: prevDraftNote,
          current_stage: stage
        })
      });
      if (res?.item) {
        const synced = state.notebookAllItems.map((it) =>
          it.id === res.item.id ? res.item : it
        );
        applyNotebookAllItems(synced, { preserveReviewDraft: true, persist: true });
      }
    }).catch((err) => {
      state.vocab.lastReviewFeedback = prevFeedback;
      applyNotebookAllItems(snapshotAll, { preserveReviewDraft: false, persist: true });
      state.vocab.revealed = prevRevealed;
      state.vocab.draftNote = prevDraftNote;
      renderVocab();
      showToast(err.message || "复习进度保存失败，已恢复当前词条", "error");
    });
  }

  // 背单词主舞台单次事件委托
  vocabStage.addEventListener("click", async (e) => {
    const quotaBtn = e.target.closest("[data-open-quota]");
    if (quotaBtn) {
      openQuotaModal(quotaBtn.dataset.openQuota);
      return;
    }

    if (e.target.closest("#quiz-restart-btn")) {
      resetQuizRound(true);
      return;
    }

    if (e.target.closest("#quiz-speak-btn")) {
      const current = state.vocab.quizQueue[0];
      if (current) speakWord(current.word);
      return;
    }

    if (e.target.closest("#quiz-fav-btn")) {
      const current = state.vocab.quizQueue[0];
      if (current) optimisticToggleWordNotebook(current, "vocab");
      return;
    }

    const optBtn = e.target.closest("[data-quiz-opt]");
    if (optBtn) {
      if (state.vocab.selectedIndex !== null) return;
      const current = state.vocab.quizQueue[0];
      if (!current) return;
      const idx = Number(optBtn.dataset.quizOpt);
      const chosen = state.vocab.currentOptions[idx];
      state.vocab.selectedIndex = idx;
      state.vocab.lastCorrect = chosen.isCorrect;
      if (chosen.isCorrect) state.vocab.masteredIds.add(current.word);
      else state.vocab.wrongIds.add(current.word);
      renderVocab();
      return;
    }

    if (e.target.closest("#quiz-next-btn")) {
      const finished = state.vocab.quizQueue.shift();
      if (!state.vocab.lastCorrect && finished) {
        state.vocab.quizQueue.push(finished);
      }
      state.vocab.selectedIndex = null;
      state.vocab.lastCorrect = false;
      state.vocab.currentOptions =
        state.vocab.quizQueue.length > 0 ? buildQuizOptions(state.vocab.quizQueue[0]) : [];
      renderVocab();
      return;
    }

    if (e.target.closest("#review-go-reading-btn")) {
      switchTab("reading");
      return;
    }

    if (e.target.closest("#review-speak-btn")) {
      const item = state.vocab.dueItems[0];
      if (item) speakWord(item.word);
      return;
    }

    if (e.target.closest("#review-reveal-btn")) {
      state.vocab.revealed = true;
      renderVocab();
      return;
    }

    if (e.target.closest("#review-pass-btn")) {
      optimisticSubmitDueReview("pass");
      return;
    }

    if (e.target.closest("#review-forget-btn")) {
      optimisticSubmitDueReview("forget");
      return;
    }

    if (e.target.closest("#upload-json-btn")) {
      const fileEl = document.getElementById("json-file-input");
      if (!fileEl?.files?.[0]) {
        state.vocab.importMsg = "请先选择一个 .json 文件";
        state.vocab.importIsError = true;
        renderVocab();
        return;
      }
      try {
        const fd = new FormData();
        fd.append("file", fileEl.files[0]);
        const res = await apiFetch("/api/words/import-file", { method: "POST", body: fd });
        state.vocab.importMsg = `导入成功：新增 ${res.inserted} 词，更新 ${res.updated} 词`;
        state.vocab.importIsError = false;
        await Promise.all([
          loadWordsForQuiz({ background: true }),
          loadFilteredWords({ reset: true, background: true })
        ]);
        renderVocab();
      } catch (err) {
        state.vocab.importMsg = err.message;
        state.vocab.importIsError = true;
        renderVocab();
      }
      return;
    }

    if (e.target.closest("#paste-import-btn")) {
      const text = (document.getElementById("json-paste-input")?.value || "").trim();
      if (!text) {
        state.vocab.importMsg = "请先粘贴 JSON 内容";
        state.vocab.importIsError = true;
        renderVocab();
        return;
      }
      try {
        const parsed = JSON.parse(text);
        const res = await apiFetch("/api/words/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed)
        });
        state.vocab.importMsg = `导入成功：新增 ${res.inserted} 词，更新 ${res.updated} 词`;
        state.vocab.importIsError = false;
        await Promise.all([
          loadWordsForQuiz({ background: true }),
          loadFilteredWords({ reset: true, background: true })
        ]);
        renderVocab();
      } catch (err) {
        state.vocab.importMsg = `导入失败：${err.message}`;
        state.vocab.importIsError = true;
        renderVocab();
      }
      return;
    }

    if (e.target.closest("#lib-search-btn")) {
      state.vocab.searchQuery = (document.getElementById("lib-search-input")?.value || "").trim();
      loadFilteredWords({ reset: true, background: false }).catch((err) =>
        showToast(err.message, "error")
      );
      return;
    }

    if (e.target.closest("#lib-load-more-btn")) {
      loadFilteredWords({ reset: false, background: false }).catch((err) =>
        showToast(err.message, "error")
      );
      return;
    }

    const impSpeakBtn = e.target.closest("[data-imp-speak]");
    if (impSpeakBtn) {
      speakWord(impSpeakBtn.dataset.impSpeak);
      return;
    }

    const impAddBtn = e.target.closest("[data-imp-add]");
    if (impAddBtn) {
      const target = state.vocab.filteredWords.find((x) => x.word === impAddBtn.dataset.impAdd);
      if (target && !state.vocab.notebookMap[target.word]) {
        optimisticToggleWordNotebook(target, "vocab");
      }
    }
  });

  vocabStage.addEventListener("input", (e) => {
    if (e.target && e.target.id === "feynman-note-input") {
      state.vocab.draftNote = e.target.value;
    }
  });

  vocabStage.addEventListener("keydown", (e) => {
    if (e.target && e.target.id === "lib-search-input" && e.key === "Enter") {
      state.vocab.searchQuery = e.target.value.trim();
      loadFilteredWords({ reset: true, background: false }).catch((err) =>
        showToast(err.message, "error")
      );
    }
  });

  /* ==================== 2. 阅读理解（真题练习 + 错题集根目录 + 收藏夹） ==================== */
  function getPassageRecord(passageId) {
    if (!state.reading.records[passageId]) {
      state.reading.records[passageId] = { answers: {}, submitted: false, mistakeSaved: false };
    }
    return state.reading.records[passageId];
  }

  function isPassageFavoritedInState(passageId) {
    return (state.reading.favoriteItems || []).some(
      (it) => Number(it.passage_id) === Number(passageId)
    );
  }

  function isPassageMistakeInState(passageId) {
    return (state.reading.mistakeGroups || []).some((g) =>
      (g.items || []).some((it) => Number(it.passage_id) === Number(passageId))
    );
  }

  function syncReadingModeTabCountsInPlace() {
    const misBtn = readingModeTabsEl.querySelector('[data-rmode="mistakes"]');
    if (misBtn) {
      const cnt = misBtn.querySelector(".sub-tab-count");
      if (cnt) cnt.textContent = String(state.reading.mistakeTotal);
    }
    const favBtn = readingModeTabsEl.querySelector('[data-rmode="favorites"]');
    if (favBtn) {
      const cnt = favBtn.querySelector(".sub-tab-count");
      if (cnt) cnt.textContent = String(state.reading.favoriteTotal);
    }
  }

  async function loadReadingCollections(options = {}) {
    const { silent = false } = options;
    const mySeq = ++seq.readingCollections;
    const [mData, fData] = await Promise.all([
      apiFetch("/api/reading/mistakes"),
      apiFetch("/api/reading/favorites")
    ]);
    if (mySeq !== seq.readingCollections) return;

    state.reading.mistakeGroups = mData.groups || [];
    state.reading.mistakeTotal = mData.total || 0;
    state.reading.favoriteItems = fData.items || [];
    state.reading.favoriteTotal = fData.total || 0;

    const rmKey = userCacheKey("reading_mistakes");
    if (rmKey) cacheSet(rmKey, { groups: state.reading.mistakeGroups, total: state.reading.mistakeTotal });
    const rfKey = userCacheKey("reading_favorites");
    if (rfKey) cacheSet(rfKey, { items: state.reading.favoriteItems, total: state.reading.favoriteTotal });

    if (state.activeTab === "reading") {
      syncReadingModeTabCountsInPlace();
      if (!silent || (state.reading.mode !== "practice" && !state.reading.viewingPassageId)) {
        renderReading();
      }
    }
  }

  async function loadReadingCategories(examType = state.reading.activeExamType, options = {}) {
    const { silent = false, forceRefresh = false } = options;
    const mySeq = ++seq.readingCats;
    const cacheKey = `pub:reading_cats:${examType}`;
    const cached = !forceRefresh ? cacheGet(cacheKey) : null;

    if (cached && Array.isArray(cached.items) && examType === state.reading.activeExamType) {
      state.reading.categories = cached.items;
      state.reading.loadingCategories = false;
      if (state.activeTab === "reading" && !silent) renderReading();
    } else if (examType === state.reading.activeExamType && state.reading.categories.length === 0) {
      state.reading.loadingCategories = true;
      if (state.activeTab === "reading" && !silent) renderReading();
    }

    const data = await apiFetch(`/api/reading/categories?exam_type=${examType}`);
    if (mySeq !== seq.readingCats) return;
    const items = data.items || [];
    cacheSet(cacheKey, { items });

    if (examType === state.reading.activeExamType) {
      state.reading.categories = items;
      state.reading.loadingCategories = false;
      if (
        state.activeTab === "reading" &&
        state.reading.mode === "practice" &&
        !state.reading.activePracticeCategory &&
        !state.reading.activePassageId &&
        (!silent || state.reading.categories.length > 0)
      ) {
        renderReading();
      }
    }
  }

  async function loadCategoryPassages(category, options = {}) {
    const { forceRefresh = false, background = false } = options;
    const mySeq = ++seq.readingPassages;
    const examType = state.reading.activeExamType;
    state.reading.activePracticeCategory = category;
    const cacheKey = `pub:passages:${examType}:${category}`;
    const cached = !forceRefresh ? cacheGet(cacheKey) : null;

    if (cached && Array.isArray(cached.items)) {
      state.reading.categoryPassages = cached.items;
      state.reading.loadingPassages = false;
      if (!background && state.activeTab === "reading") renderReading();
    } else if (!background) {
      state.reading.categoryPassages = [];
      state.reading.loadingPassages = true;
      if (state.activeTab === "reading") renderReading();
    }

    const data = await apiFetch(
      `/api/passages?exam_type=${examType}&category=${encodeURIComponent(category)}`
    );
    if (mySeq !== seq.readingPassages) return;
    const items = data.items || [];
    cacheSet(cacheKey, { items });

    if (state.reading.activeExamType === examType && state.reading.activePracticeCategory === category) {
      state.reading.categoryPassages = items;
      state.reading.loadingPassages = false;
      if (state.activeTab === "reading" && state.reading.mode === "practice" && !state.reading.activePassageId) {
        renderReading();
      }
    }
  }

  async function loadPassageDetail(passageId, { isCollectionView = false, forceRefresh = false } = {}) {
    const mySeq = ++seq.readingDetail;
    if (isCollectionView) state.reading.viewingPassageId = passageId;
    else state.reading.activePassageId = passageId;
    state.reading.lookup = null;
    state.reading.translateOn = false;

    const cachedCore = !forceRefresh ? cacheGet(`pub:passage_core:${passageId}`) : null;
    const hadInstantCache = Boolean(cachedCore && cachedCore.passage);

    if (hadInstantCache) {
      state.reading.loadingDetail = false;
      state.reading.detail = {
        ...cachedCore,
        notebook_words: Object.keys(state.vocab.notebookMap),
        is_favorited: isPassageFavoritedInState(passageId),
        is_mistake: isPassageMistakeInState(passageId)
      };
      if (state.activeTab === "reading") {
        renderReading();
        appContentEl.scrollTop = 0;
      }
    } else {
      state.reading.detail = null;
      state.reading.loadingDetail = true;
      if (state.activeTab === "reading") {
        renderReading();
        appContentEl.scrollTop = 0;
      }
    }

    const prevFav = state.reading.detail?.is_favorited;
    const fresh = await apiFetch(`/api/passages/${passageId}?skip_nb=1`);
    if (mySeq !== seq.readingDetail) return;

    const activeId = isCollectionView ? state.reading.viewingPassageId : state.reading.activePassageId;
    if (activeId !== passageId) return;

    fresh.notebook_words = Object.keys(state.vocab.notebookMap);
    state.reading.detail = fresh;
    state.reading.loadingDetail = false;

    if (state.activeTab === "reading") {
      if (!hadInstantCache || forceRefresh) {
        renderReading();
      } else if (prevFav !== fresh.is_favorited) {
        const favBtn = document.getElementById("toggle-passage-fav-btn");
        if (favBtn) {
          favBtn.classList.toggle("active", Boolean(fresh.is_favorited));
          favBtn.innerHTML = favBtnHtml(Boolean(fresh.is_favorited));
        }
      }
    }
  }

  async function openPassageDetailInCollection(passageId, options = {}) {
    return loadPassageDetail(passageId, { isCollectionView: true, ...options });
  }

  async function openPracticePassageDetail(passageId, options = {}) {
    return loadPassageDetail(passageId, { isCollectionView: false, ...options });
  }

  async function loadCurrentReadingPracticeView(options = {}) {
    if (state.reading.mode !== "practice") return;
    if (state.reading.activePassageId) {
      return openPracticePassageDetail(state.reading.activePassageId, options);
    }
    if (state.reading.activePracticeCategory) {
      return loadCategoryPassages(state.reading.activePracticeCategory, options);
    }
    return loadReadingCategories(state.reading.activeExamType, {
      silent: options.background,
      forceRefresh: options.forceRefresh
    });
  }

  function renderStarsHtml(stars) {
    const count = Math.max(1, Math.min(5, Number(stars) || 3));
    const filled = "★".repeat(count);
    const empty = "☆".repeat(5 - count);
    return `<span class="star-rating" aria-label="${count}星难度">${filled}<span class="star-empty">${empty}</span></span>`;
  }

  function renderEnWithWords(sentence, notebookSet, highlightKeywords) {
    const kwMap = {};
    (sentence.key_words || []).forEach((kw) => {
      kwMap[(kw.surface || kw.word).toLowerCase()] = kw;
      kwMap[kw.word.toLowerCase()] = kw;
    });

    return sentence.text_en.replace(/[A-Za-z]+(?:-[A-Za-z]+)*/g, (raw) => {
      const lower = raw.toLowerCase();
      const kw = kwMap[lower];
      const lookupWord = kw ? kw.word : lower;
      const isCollected = notebookSet.has(lookupWord) || notebookSet.has(lower);
      let cls = "reading-word";
      if (highlightKeywords && kw) cls += " hl-en";
      if (isCollected) cls += " collected";
      return `<span class="${cls}" data-word="${escapeHtml(lookupWord)}" data-sent-id="${sentence.id}">${escapeHtml(raw)}</span>`;
    });
  }

  function renderCnWithHighlights(sentence) {
    let html = escapeHtml(sentence.text_cn);
    (sentence.key_words || []).forEach((kw) => {
      const target = kw.cn_highlight || "";
      if (!target) return;
      const escapedTarget = escapeHtml(target);
      if (html.includes(escapedTarget)) {
        html = html.replace(
          escapedTarget,
          `<span class="hl-cn">${escapedTarget}</span>`
        );
      }
    });
    return html;
  }

  function renderReadingModeTabs() {
    const mode = state.reading.mode;
    readingModeTabsEl.innerHTML = `
      <button class="sub-tab ${mode === "practice" ? "active" : ""}" data-rmode="practice" type="button">
        ${UI_ICONS.book}<span>真题</span>
      </button>
      <button class="sub-tab ${mode === "mistakes" ? "active" : ""}" data-rmode="mistakes" type="button">
        ${UI_ICONS.mistake}<span>错题</span><span class="sub-tab-count">${state.reading.mistakeTotal}</span>
      </button>
      <button class="sub-tab ${mode === "favorites" ? "active" : ""}" data-rmode="favorites" type="button">
        ${UI_ICONS.star}<span>收藏</span><span class="sub-tab-count">${state.reading.favoriteTotal}</span>
      </button>
    `;
  }

  // 阅读模式子 Tab 单次委托
  readingModeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rmode]");
    if (!btn) return;
    state.reading.mode = btn.dataset.rmode;
    state.reading.activeMistakeCategory = null;
    state.reading.viewingPassageId = null;
    state.reading.lookup = null;
    renderReading();
    appContentEl.scrollTop = 0;

    Promise.all([
      loadReadingCollections({ silent: true }).catch(() => {}),
      state.reading.mode === "practice"
        ? loadCurrentReadingPracticeView({ background: true }).catch(() => {})
        : Promise.resolve()
    ]);
  });

  // 英语一/英语二子 Tab 单次委托
  passageTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-exam-type]");
    if (!btn) return;
    const nextExam = btn.dataset.examType;
    if (state.reading.activeExamType === nextExam && !state.reading.activePracticeCategory && !state.reading.activePassageId) {
      return;
    }
    state.reading.activeExamType = nextExam;
    state.reading.activePracticeCategory = null;
    state.reading.categoryPassages = [];
    state.reading.activePassageId = null;
    state.reading.detail = null;
    state.reading.lookup = null;
    state.reading.translateOn = false;

    const cached = cacheGet(`pub:reading_cats:${nextExam}`);
    if (cached && Array.isArray(cached.items)) {
      state.reading.categories = cached.items;
      state.reading.loadingCategories = false;
    } else {
      state.reading.categories = [];
      state.reading.loadingCategories = true;
    }

    renderReading();
    appContentEl.scrollTop = 0;
    loadReadingCategories(nextExam, { silent: false }).catch((err) => showToast(err.message, "error"));
  });

  function renderMistakesListView() {
    passageTabsEl.classList.add("hidden");
    if (state.reading.mistakeGroups.length === 0) {
      state.reading.activeMistakeCategory = null;
      readingStage.innerHTML = `
        <div class="card empty-card">
          <strong>错题集为空</strong>
          在「真题练习」中提交阅读答案后，只要有做错的题目，该篇阅读就会按阅读类型自动归类到这里。
        </div>
      `;
      return;
    }

    if (!state.reading.activeMistakeCategory) {
      readingStage.innerHTML = state.reading.mistakeGroups
        .map(
          (group) => `
          <div class="card folder-entry-card" data-open-rcat="${escapeHtml(group.category)}">
            <div>
              <div class="folder-entry-title">📁 ${escapeHtml(group.category)}</div>
              <div class="folder-entry-sub">共 ${group.count} 篇错题阅读 · 点击进入查看卡片</div>
            </div>
            <span class="tag">${group.count} 篇 →</span>
          </div>
        `
        )
        .join("");
      return;
    }

    const group = state.reading.mistakeGroups.find(
      (g) => g.category === state.reading.activeMistakeCategory
    );
    if (!group || group.items.length === 0) {
      state.reading.activeMistakeCategory = null;
      renderMistakesListView();
      return;
    }

    const cardsHtml = group.items
      .map((item) => {
        const examText = item.exam_type === "english_1" ? "英语一" : "英语二";
        return `
          <div class="card reading-item-card" data-open-passage="${item.passage_id}">
            <div class="reading-card-top">
              <h3 class="reading-card-title">${escapeHtml(item.title)}</h3>
              <button class="mini-btn mini-btn-danger" data-remove-mistake="${item.passage_id}" type="button">移除</button>
            </div>
            <div class="reading-card-meta">
              <span class="tag">${item.year} 年</span>
              <span class="tag tag-warn">${examText}</span>
              <span class="tag">${escapeHtml(item.label)}</span>
            </div>
            <p class="reading-card-time">错误时间：${escapeHtml(item.wrong_at)}</p>
          </div>
        `;
      })
      .join("");

    readingStage.innerHTML = `
      <div class="back-bar">
        <button class="btn btn-sm btn-ghost" id="rm-back-folder-btn" type="button">← 返回阅读类型目录</button>
        <span class="tag tag-warn">📁 ${escapeHtml(group.category)}（${group.count} 篇）</span>
      </div>
      ${cardsHtml}
    `;
  }

  function renderFavoritesListView() {
    passageTabsEl.classList.add("hidden");
    if (state.reading.favoriteItems.length === 0) {
      readingStage.innerHTML = `
        <div class="card empty-card">
          <strong>暂无收藏的阅读理解</strong>
          在阅读文章右上角点击「☆ 收藏」，即可将整篇真题收藏到这里。
        </div>
      `;
      return;
    }

    readingStage.innerHTML = state.reading.favoriteItems
      .map((item) => {
        const examText = item.exam_type === "english_1" ? "英语一" : "英语二";
        return `
          <div class="card reading-item-card" data-open-passage="${item.passage_id}">
            <div class="reading-card-top">
              <h3 class="reading-card-title">${escapeHtml(item.title)}</h3>
              <button class="mini-btn mini-btn-danger" data-remove-fav="${item.passage_id}" type="button">取消收藏</button>
            </div>
            <div class="reading-card-meta">
              <span class="tag">${item.year} 年</span>
              <span class="tag tag-warn">${examText}</span>
              <span class="tag">${escapeHtml(item.label)}</span>
            </div>
            <p class="reading-card-time">收藏时间：${escapeHtml(item.favorited_at)}</p>
          </div>
        `;
      })
      .join("");
  }

  function renderReadingPracticeRootCategories() {
    const examLabel = state.reading.activeExamType === "english_1" ? "英语一" : "英语二";
    if (state.reading.loadingCategories && state.reading.categories.length === 0) {
      readingStage.innerHTML = renderSkeletonCards(4);
      return;
    }
    if (state.reading.categories.length === 0) {
      readingStage.innerHTML = `<div class="card empty-card"><strong>暂无主题分类</strong></div>`;
      return;
    }

    const listHtml = state.reading.categories
      .map(
        (cat) => `
        <div class="card folder-entry-card" data-open-practice-cat="${escapeHtml(cat.category)}">
          <div>
            <div class="folder-entry-title">📁 ${escapeHtml(cat.category)}</div>
            <div class="folder-entry-sub">${escapeHtml(cat.desc || "专项真题阅读")}</div>
          </div>
          <span class="tag">${cat.count} 篇 →</span>
        </div>
      `
      )
      .join("");

    readingStage.innerHTML = `
      <div class="reading-rule-banner">
        <strong>${examLabel}真题主题根目录</strong> · 点击主题进入真题卡片（按考试日期从新到旧排序，星级按单篇 10 分制考场均分划分）
      </div>
      ${listHtml}
    `;
  }

  function renderReadingPracticeCategoryCards() {
    const examLabel = state.reading.activeExamType === "english_1" ? "英语一" : "英语二";
    const category = state.reading.activePracticeCategory;
    const list = state.reading.categoryPassages || [];

    const backBarHtml = `
      <div class="back-bar">
        <button class="btn btn-sm btn-ghost" id="rp-back-cats-btn" type="button">← 返回${examLabel}主题目录</button>
        <span class="tag tag-warn">📁 ${escapeHtml(category)}（${list.length} 篇）</span>
      </div>
    `;

    if (state.reading.loadingPassages && list.length === 0) {
      readingStage.innerHTML = `${backBarHtml}${renderSkeletonCards(3)}`;
      return;
    }

    if (list.length === 0) {
      readingStage.innerHTML = `
        ${backBarHtml}
        <div class="card empty-card">
          <strong>该主题暂未录入真题</strong>
          后续扩充数据库后，该主题下的真题将按考试日期从最新依次向下排列。
        </div>
      `;
      return;
    }

    const cardsHtml = list
      .map((item) => {
        const stars = Number(item.difficulty_stars || 3);
        const avgScore = Number(item.avg_score || 6.0).toFixed(1);
        return `
          <div class="card reading-item-card" data-open-practice-passage="${item.id}">
            <div class="reading-card-top">
              <h3 class="reading-card-title">${escapeHtml(item.title)}</h3>
              <span class="tag">${escapeHtml(item.label)}</span>
            </div>
            <div class="reading-card-meta">
              <span class="tag">考试日期：${escapeHtml(item.exam_date)}</span>
              <span class="tag tag-warn">${item.year} 年${examLabel}</span>
            </div>
            <div class="difficulty-row">
              ${renderStarsHtml(stars)}
              <span class="difficulty-desc">${stars} 星难度（考场均分 ${avgScore} / 10）</span>
            </div>
          </div>
        `;
      })
      .join("");

    readingStage.innerHTML = `${backBarHtml}${cardsHtml}`;
  }

  function buildLookupPanelHtml() {
    const lk = state.reading.lookup;
    if (!lk) return "";
    if (lk.loading) {
      return `
        <div class="lookup-panel" id="reading-lookup-panel">
          <div class="lookup-top">
            <span class="lookup-word">${escapeHtml(lk.word)}</span>
            <button class="mini-btn" id="lookup-close-btn" type="button">关闭</button>
          </div>
          <div style="margin-top:8px;">
            <div class="skeleton-line w-60"></div>
            <div class="skeleton-line w-80"></div>
          </div>
        </div>
      `;
    }
    return `
      <div class="lookup-panel" id="reading-lookup-panel">
        <div class="lookup-top">
          <div>
            <span class="lookup-word">${escapeHtml(lk.word)}</span>
            ${lk.phonetic ? `<span class="wb-phonetic">${escapeHtml(lk.phonetic)}</span>` : ""}
            ${lk.pos ? `<span class="tag">${escapeHtml(lk.pos)}</span>` : ""}
          </div>
          <button class="mini-btn" id="lookup-close-btn" type="button">关闭</button>
        </div>
        <p class="lookup-meaning">${escapeHtml(lk.meaning)}</p>
        ${lk.uncommon_meaning ? `<div class="uncommon-box"><strong>熟词僻义：</strong>${escapeHtml(lk.uncommon_meaning)}</div>` : ""}
        <div class="lookup-actions">
          <button class="speak-btn" id="lookup-speak-btn" type="button">${UI_ICONS.volume}<span>发音</span></button>
          <button
            class="btn btn-sm ${lk.in_notebook ? "btn-ghost" : "btn-primary"}"
            id="lookup-add-btn"
            type="button"
            ${lk.in_notebook ? "disabled" : ""}
          >${lk.in_notebook ? "已在生词本中" : "+ 加入生词本"}</button>
        </div>
      </div>
    `;
  }

  function renderReadingLookupSlot() {
    const slot = document.getElementById("reading-lookup-slot");
    if (!slot) return;
    slot.innerHTML = buildLookupPanelHtml();
  }

  function renderReading() {
    renderReadingModeTabs();

    if (state.reading.mode === "mistakes" && !state.reading.viewingPassageId) {
      renderMistakesListView();
      return;
    }
    if (state.reading.mode === "favorites" && !state.reading.viewingPassageId) {
      renderFavoritesListView();
      return;
    }

    const isCollectionDetail = state.reading.mode !== "practice" && Boolean(state.reading.viewingPassageId);

    if (isCollectionDetail) {
      passageTabsEl.classList.add("hidden");
    } else {
      passageTabsEl.classList.remove("hidden");
      passageTabsEl.innerHTML = `
        <button class="sub-tab ${state.reading.activeExamType === "english_1" ? "active" : ""}" data-exam-type="english_1" type="button">
          ${UI_ICONS.exam}<span>英语一</span>
        </button>
        <button class="sub-tab ${state.reading.activeExamType === "english_2" ? "active" : ""}" data-exam-type="english_2" type="button">
          ${UI_ICONS.exam}<span>英语二</span>
        </button>
      `;

      if (!state.reading.activePracticeCategory && !state.reading.activePassageId) {
        renderReadingPracticeRootCategories();
        return;
      }

      if (state.reading.activePracticeCategory && !state.reading.activePassageId) {
        renderReadingPracticeCategoryCards();
        return;
      }
    }

    if (!state.reading.detail) {
      if (state.reading.loadingDetail) {
        readingStage.innerHTML = renderPassageDetailSkeleton();
        return;
      }
      readingStage.innerHTML = `<div class="card empty-card"><strong>暂无真题文章</strong></div>`;
      return;
    }

    const { passage, sentences, questions, is_favorited } = state.reading.detail;
    const examLabel = passage.exam_type === "english_1" ? "英语一" : "英语二";
    const starsText =
      "★".repeat(Number(passage.difficulty_stars || 3)) +
      "☆".repeat(5 - Number(passage.difficulty_stars || 3));

    const detailTopBarHtml = isCollectionDetail
      ? `
        <div class="back-bar">
          <button class="btn btn-sm btn-ghost" id="back-to-collection-btn" type="button">
            ← 返回${state.reading.mode === "mistakes" ? (state.reading.activeMistakeCategory || "错题集") : "收藏列表"}
          </button>
          <span class="tag">${escapeHtml(passage.category || "综合阅读")}</span>
        </div>
      `
      : `
        <div class="back-bar">
          <button class="btn btn-sm btn-ghost" id="back-to-practice-cards-btn" type="button">
            ← 返回「${escapeHtml(state.reading.activePracticeCategory || passage.category)}」
          </button>
          <span class="tag tag-warn">难度 ${starsText}</span>
        </div>
      `;

    const notebookSet = new Set(Object.keys(state.vocab.notebookMap));
    const passageLabel = `${passage.year} ${examLabel} ${passage.label}`;
    const record = getPassageRecord(passage.id);

    const paraMap = new Map();
    sentences.forEach((s) => {
      if (!paraMap.has(s.para_index)) paraMap.set(s.para_index, []);
      paraMap.get(s.para_index).push(s);
    });

    let articleBodyHtml = "";
    if (!state.reading.translateOn) {
      articleBodyHtml = Array.from(paraMap.entries())
        .map(([paraIdx, sList]) => {
          const joined = sList
            .map((s) => renderEnWithWords(s, notebookSet, false))
            .join(" ");
          return `
            <div class="passage-para-block">
              <p class="passage-para-text"><span class="para-idx">${paraIdx}</span>${joined}</p>
            </div>
          `;
        })
        .join("");
    } else {
      articleBodyHtml = Array.from(paraMap.entries())
        .map(([paraIdx, sList]) => {
          const sentBlocks = sList
            .map(
              (s, idx) => `
              <div class="bilingual-sent">
                <p class="bilingual-en">
                  ${idx === 0 ? `<span class="para-idx">${paraIdx}</span>` : ""}
                  ${renderEnWithWords(s, notebookSet, true)}
                </p>
                <p class="bilingual-cn">${renderCnWithHighlights(s)}</p>
              </div>
            `
            )
            .join("");
          return `<div class="passage-para-block">${sentBlocks}</div>`;
        })
        .join("");
    }

    const totalQ = questions.length;
    const answeredCount = Object.keys(record.answers).length;
    const allAnswered = totalQ > 0 && answeredCount === totalQ;
    let correctCount = 0;
    if (record.submitted) {
      questions.forEach((q) => {
        if (record.answers[q.id] === q.answer) correctCount += 1;
      });
    }

    const questionsHtml = questions
      .map((q) => {
        const chosen = record.answers[q.id];
        const optsHtml = q.options
          .map((opt, idx) => {
            let cls = "option-btn";
            if (!record.submitted) {
              if (chosen === idx) cls += " selected";
            } else {
              if (idx === q.answer) cls += " correct";
              else if (chosen === idx) cls += " wrong";
            }
            return `
              <button
                class="${cls}"
                data-reading-q="${q.id}"
                data-reading-opt="${idx}"
                type="button"
                ${record.submitted ? "disabled" : ""}
              >
                <strong>${OPTION_LETTERS[idx]}.</strong>
                <span>${escapeHtml(opt)}</span>
              </button>
            `;
          })
          .join("");

        const explainHtml = record.submitted
          ? `
            <div class="explain-block">
              <p><strong>正确答案：${OPTION_LETTERS[q.answer]}</strong></p>
              <p>${escapeHtml(q.locate)}</p>
              <p>${escapeHtml(q.explanation)}</p>
            </div>
          `
          : "";

        return `
          <div class="card">
            <p class="question-stem">${escapeHtml(q.stem)}</p>
            <div class="option-list">${optsHtml}</div>
            ${explainHtml}
          </div>
        `;
      })
      .join("");

    const wrongNotice =
      record.submitted && correctCount < totalQ
        ? `<div class="notice-bar notice-err" style="margin:0;">存在做错题目，已自动归入「错题集 · ${escapeHtml(passage.category || "综合阅读")}」目录</div>`
        : "";

    const footerHtml = record.submitted
      ? `
        <div class="reading-submit-bar">
          <div class="reading-score-banner">
            <span>真题作答结果</span>
            <span>答对 ${correctCount} / ${totalQ} 题</span>
          </div>
          ${wrongNotice}
          <button class="btn btn-ghost" id="reading-retry-btn" type="button">重新作答本篇</button>
        </div>
      `
      : `
        <div class="reading-submit-bar">
          <button class="btn btn-primary" id="reading-submit-btn" type="button" ${allAnswered ? "" : "disabled"}>
            ${allAnswered ? "提交答案并查看解析" : `请先完成全部题目（还差 ${totalQ - answeredCount} 题）`}
          </button>
        </div>
      `;

    readingStage.innerHTML = `
      ${detailTopBarHtml}
      <article class="card">
        <div class="passage-head-row">
          <div>
            <h2 class="passage-title">${escapeHtml(passage.title)}</h2>
            <p class="passage-meta">${escapeHtml(passageLabel)} · ${escapeHtml(passage.exam_date || "")} · 考场均分 ${Number(passage.avg_score || 6.0).toFixed(1)}/10</p>
          </div>
          <div class="passage-head-actions">
            <button class="fav-btn ${is_favorited ? "active" : ""}" id="toggle-passage-fav-btn" type="button">
              ${favBtnHtml(is_favorited)}
            </button>
            <button class="translate-toggle-btn ${state.reading.translateOn ? "active" : ""}" id="toggle-translate-btn" type="button">
              ${UI_ICONS.translate}<span>${state.reading.translateOn ? "隐藏译文" : "双语"}</span>
            </button>
          </div>
        </div>
        ${articleBodyHtml}
        <div id="reading-lookup-slot">${buildLookupPanelHtml()}</div>
      </article>

      <div class="section-divider">
        <span>考研真题（${totalQ} 题）</span>
        <span id="reading-answered-count">${answeredCount} / ${totalQ} 已选</span>
      </div>

      ${questionsHtml}
      ${footerHtml}
    `;
  }

  function optimisticRemoveReadingMistake(passageId) {
    const pid = Number(passageId);
    const prevGroups = state.reading.mistakeGroups;
    const prevTotal = state.reading.mistakeTotal;

    const nextGroups = [];
    for (const g of prevGroups) {
      const remaining = (g.items || []).filter((it) => Number(it.passage_id) !== pid);
      if (remaining.length) {
        nextGroups.push({ ...g, count: remaining.length, items: remaining });
      }
    }
    state.reading.mistakeGroups = nextGroups;
    state.reading.mistakeTotal = nextGroups.reduce((sum, g) => sum + g.count, 0);
    if (state.reading.detail && Number(state.reading.detail.passage.id) === pid) {
      state.reading.detail.is_mistake = false;
    }
    renderReading();

    apiFetch(`/api/reading/mistakes/${pid}`, { method: "DELETE" })
      .then(() => {
        const rmKey = userCacheKey("reading_mistakes");
        if (rmKey) cacheSet(rmKey, { groups: state.reading.mistakeGroups, total: state.reading.mistakeTotal });
      })
      .catch((err) => {
        state.reading.mistakeGroups = prevGroups;
        state.reading.mistakeTotal = prevTotal;
        renderReading();
        showToast(err.message || "移除错题失败，已恢复", "error");
      });
  }

  function optimisticRemoveReadingFavorite(passageId) {
    const pid = Number(passageId);
    const prevItems = state.reading.favoriteItems;
    const prevTotal = state.reading.favoriteTotal;

    state.reading.favoriteItems = prevItems.filter((it) => Number(it.passage_id) !== pid);
    state.reading.favoriteTotal = state.reading.favoriteItems.length;
    if (state.reading.detail && Number(state.reading.detail.passage.id) === pid) {
      state.reading.detail.is_favorited = false;
    }
    renderReading();

    apiFetch(`/api/reading/favorites/${pid}`, { method: "DELETE" })
      .then(() => {
        const rfKey = userCacheKey("reading_favorites");
        if (rfKey) cacheSet(rfKey, { items: state.reading.favoriteItems, total: state.reading.favoriteTotal });
      })
      .catch((err) => {
        state.reading.favoriteItems = prevItems;
        state.reading.favoriteTotal = prevTotal;
        renderReading();
        showToast(err.message || "取消收藏失败，已恢复", "error");
      });
  }

  function optimisticTogglePassageFavorite() {
    const detail = state.reading.detail;
    if (!detail?.passage) return;
    const passage = detail.passage;
    const prevFav = Boolean(detail.is_favorited);
    const prevItems = state.reading.favoriteItems;
    const prevTotal = state.reading.favoriteTotal;
    const nextFav = !prevFav;

    detail.is_favorited = nextFav;
    if (nextFav) {
      const filtered = prevItems.filter((it) => Number(it.passage_id) !== Number(passage.id));
      state.reading.favoriteItems = [
        {
          passage_id: passage.id,
          favorited_at: formatNowLocalDatetime(),
          title: passage.title,
          year: passage.year,
          exam_date: passage.exam_date,
          exam_type: passage.exam_type,
          label: passage.label,
          category: passage.category,
          avg_score: passage.avg_score,
          difficulty_stars: passage.difficulty_stars
        },
        ...filtered
      ];
    } else {
      state.reading.favoriteItems = prevItems.filter(
        (it) => Number(it.passage_id) !== Number(passage.id)
      );
    }
    state.reading.favoriteTotal = state.reading.favoriteItems.length;

    const favBtn = document.getElementById("toggle-passage-fav-btn");
    if (favBtn) {
      favBtn.classList.toggle("active", nextFav);
      favBtn.innerHTML = favBtnHtml(nextFav);
    }
    syncReadingModeTabCountsInPlace();

    apiFetch(`/api/reading/favorites/${passage.id}`, {
      method: nextFav ? "POST" : "DELETE"
    })
      .then(() => {
        const rfKey = userCacheKey("reading_favorites");
        if (rfKey) cacheSet(rfKey, { items: state.reading.favoriteItems, total: state.reading.favoriteTotal });
      })
      .catch((err) => {
        detail.is_favorited = prevFav;
        state.reading.favoriteItems = prevItems;
        state.reading.favoriteTotal = prevTotal;
        const btn = document.getElementById("toggle-passage-fav-btn");
        if (btn) {
          btn.classList.toggle("active", prevFav);
          btn.innerHTML = favBtnHtml(prevFav);
        }
        syncReadingModeTabCountsInPlace();
        showToast(err.message || "收藏操作失败，已撤销", "error");
      });
  }

  function handleReadingWordClick(wordEl) {
    const detail = state.reading.detail;
    if (!detail?.passage) return;
    const { passage, sentences } = detail;
    const examLabel = passage.exam_type === "english_1" ? "英语一" : "英语二";
    const passageLabel = `${passage.year} ${examLabel} ${passage.label}`;

    const word = String(wordEl.dataset.word || "").trim().toLowerCase();
    const sentId = Number(wordEl.dataset.sentId);
    const sentObj = sentences.find((x) => x.id === sentId);
    const contextSentence = sentObj ? sentObj.text_en : "";

    let localInfo = _lookupClientCache.get(word);
    if (!localInfo) {
      const fromAll = state.vocab.allWords.find((w) => w.word === word);
      if (fromAll) {
        localInfo = {
          found: true,
          word: fromAll.word,
          word_id: fromAll.id,
          phonetic: fromAll.phonetic,
          pos: fromAll.pos,
          meaning: fromAll.meaning,
          uncommon_meaning: fromAll.uncommon_meaning,
          freq_years: fromAll.freq_years,
          example_en: fromAll.example_en,
          example_cn: fromAll.example_cn
        };
        _lookupClientCache.set(word, localInfo);
      }
    }

    if (localInfo) {
      state.reading.lookup = {
        ...localInfo,
        in_notebook: Boolean(state.vocab.notebookMap[localInfo.word] || state.vocab.notebookMap[word]),
        context_sentence: contextSentence,
        source_passage: passageLabel
      };
      renderReadingLookupSlot();
      return;
    }

    const mySeq = ++seq.lookup;
    state.reading.lookup = {
      loading: true,
      word,
      context_sentence: contextSentence,
      source_passage: passageLabel
    };
    renderReadingLookupSlot();

    apiFetch(`/api/lookup?word=${encodeURIComponent(word)}&skip_nb=1`)
      .then((info) => {
        _lookupClientCache.set(word, info);
        if (info.word) _lookupClientCache.set(info.word, info);
        if (mySeq !== seq.lookup) return;
        state.reading.lookup = {
          ...info,
          in_notebook: Boolean(state.vocab.notebookMap[info.word] || state.vocab.notebookMap[word]),
          context_sentence: contextSentence,
          source_passage: passageLabel
        };
        renderReadingLookupSlot();
      })
      .catch((err) => {
        if (mySeq !== seq.lookup) return;
        state.reading.lookup = null;
        renderReadingLookupSlot();
        showToast(err.message || "查词失败，请重试", "error");
      });
  }

  function optimisticAddLookupWordToNotebook() {
    const lk = state.reading.lookup;
    if (!lk || lk.loading || lk.in_notebook) return;
    const wordKey = String(lk.word || "").trim().toLowerCase();
    const snapshotAll = state.notebookAllItems.slice();
    const tempId = _tempIdSeed--;
    const nowStr = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

    lk.in_notebook = true;
    const addBtn = document.getElementById("lookup-add-btn");
    if (addBtn) {
      addBtn.disabled = true;
      addBtn.className = "btn btn-sm btn-ghost";
      addBtn.textContent = "已在生词本中";
    }

    const optimisticItem = {
      id: tempId,
      word: wordKey,
      word_id: lk.word_id ?? null,
      source: "reading",
      phonetic: lk.phonetic || "",
      pos: lk.pos || "",
      meaning: lk.meaning || "待补充释义",
      uncommon_meaning: lk.uncommon_meaning || "",
      context_sentence: lk.context_sentence || "",
      source_passage: lk.source_passage || "",
      feynman_note: "",
      review_stage: 0,
      next_review_at: nowStr,
      last_reviewed_at: null,
      created_at: nowStr,
      interval_days: REVIEW_INTERVALS[0],
      is_due: true
    };
    applyNotebookAllItems([optimisticItem, ...snapshotAll], {
      preserveReviewDraft: true,
      persist: true
    });
    syncCollectedWordsInReadingDom();

    enqueueWordOp(wordKey, async () => {
      const res = await apiFetch("/api/notebook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: lk.word,
          word_id: lk.word_id ?? null,
          source: "reading",
          phonetic: lk.phonetic || "",
          pos: lk.pos || "",
          meaning: lk.meaning || "",
          uncommon_meaning: lk.uncommon_meaning || "",
          context_sentence: lk.context_sentence || "",
          source_passage: lk.source_passage || "",
          skip_word_lookup: Boolean(lk.found && lk.meaning)
        })
      });
      if (res?.item) {
        const updated = state.notebookAllItems.map((it) =>
          it.id === tempId || it.word === res.item.word ? res.item : it
        );
        applyNotebookAllItems(updated, { preserveReviewDraft: true, persist: true });
      }
    }).catch((err) => {
      lk.in_notebook = false;
      applyNotebookAllItems(snapshotAll, { preserveReviewDraft: true, persist: true });
      syncCollectedWordsInReadingDom();
      renderReadingLookupSlot();
      showToast(err.message || "加入生词本失败，已撤销", "error");
    });
  }

  // 阅读理解主舞台单次事件委托
  readingStage.addEventListener("click", (e) => {
    const rmCatCard = e.target.closest("[data-open-rcat]");
    if (rmCatCard) {
      state.reading.activeMistakeCategory = rmCatCard.dataset.openRcat;
      renderReading();
      appContentEl.scrollTop = 0;
      return;
    }

    if (e.target.closest("#rm-back-folder-btn")) {
      state.reading.activeMistakeCategory = null;
      renderReading();
      appContentEl.scrollTop = 0;
      return;
    }

    const rmDelBtn = e.target.closest("[data-remove-mistake]");
    if (rmDelBtn) {
      e.stopPropagation();
      optimisticRemoveReadingMistake(rmDelBtn.dataset.removeMistake);
      return;
    }

    const rfDelBtn = e.target.closest("[data-remove-fav]");
    if (rfDelBtn) {
      e.stopPropagation();
      optimisticRemoveReadingFavorite(rfDelBtn.dataset.removeFav);
      return;
    }

    const openCollectionPassage = e.target.closest("[data-open-passage]");
    if (openCollectionPassage) {
      openPassageDetailInCollection(Number(openCollectionPassage.dataset.openPassage)).catch((err) =>
        showToast(err.message, "error")
      );
      return;
    }

    const openPracticeCat = e.target.closest("[data-open-practice-cat]");
    if (openPracticeCat) {
      loadCategoryPassages(openPracticeCat.dataset.openPracticeCat).catch((err) =>
        showToast(err.message, "error")
      );
      appContentEl.scrollTop = 0;
      return;
    }

    if (e.target.closest("#rp-back-cats-btn")) {
      state.reading.activePracticeCategory = null;
      state.reading.categoryPassages = [];
      const cached = cacheGet(`pub:reading_cats:${state.reading.activeExamType}`);
      if (cached && Array.isArray(cached.items)) {
        state.reading.categories = cached.items;
      }
      renderReading();
      appContentEl.scrollTop = 0;
      loadReadingCategories(state.reading.activeExamType, { silent: true }).catch(() => {});
      return;
    }

    const openPracticePassage = e.target.closest("[data-open-practice-passage]");
    if (openPracticePassage) {
      openPracticePassageDetail(Number(openPracticePassage.dataset.openPracticePassage)).catch(
        (err) => showToast(err.message, "error")
      );
      return;
    }

    if (e.target.closest("#back-to-collection-btn")) {
      state.reading.viewingPassageId = null;
      state.reading.lookup = null;
      renderReading();
      appContentEl.scrollTop = 0;
      loadReadingCollections({ silent: true }).catch(() => {});
      return;
    }

    if (e.target.closest("#back-to-practice-cards-btn")) {
      state.reading.activePassageId = null;
      state.reading.detail = null;
      state.reading.lookup = null;
      if (state.reading.activePracticeCategory) {
        loadCategoryPassages(state.reading.activePracticeCategory).catch(() => {});
      } else {
        loadReadingCategories().catch(() => {});
      }
      appContentEl.scrollTop = 0;
      return;
    }

    if (e.target.closest("#toggle-passage-fav-btn")) {
      optimisticTogglePassageFavorite();
      return;
    }

    if (e.target.closest("#toggle-translate-btn")) {
      state.reading.translateOn = !state.reading.translateOn;
      renderReading();
      return;
    }

    const wordSpan = e.target.closest("[data-word]");
    if (wordSpan) {
      e.stopPropagation();
      handleReadingWordClick(wordSpan);
      return;
    }

    if (e.target.closest("#lookup-close-btn")) {
      state.reading.lookup = null;
      renderReadingLookupSlot();
      return;
    }

    if (e.target.closest("#lookup-speak-btn")) {
      if (state.reading.lookup?.word) speakWord(state.reading.lookup.word);
      return;
    }

    if (e.target.closest("#lookup-add-btn")) {
      optimisticAddLookupWordToNotebook();
      return;
    }

    // 局部更新题目选项，避免整篇真题 DOM 重绘
    const qOptBtn = e.target.closest("[data-reading-q]");
    if (qOptBtn) {
      const detail = state.reading.detail;
      if (!detail?.passage) return;
      const record = getPassageRecord(detail.passage.id);
      if (record.submitted) return;
      const qId = Number(qOptBtn.dataset.readingQ);
      const optIdx = Number(qOptBtn.dataset.readingOpt);
      record.answers[qId] = optIdx;

      readingStage.querySelectorAll(`[data-reading-q="${qId}"]`).forEach((btn) => {
        btn.classList.toggle("selected", Number(btn.dataset.readingOpt) === optIdx);
      });

      const totalQ = detail.questions.length;
      const answeredCount = Object.keys(record.answers).length;
      const allAnswered = totalQ > 0 && answeredCount === totalQ;
      const countEl = document.getElementById("reading-answered-count");
      if (countEl) countEl.textContent = `${answeredCount} / ${totalQ} 已选`;
      const submitBtn = document.getElementById("reading-submit-btn");
      if (submitBtn) {
        submitBtn.disabled = !allAnswered;
        submitBtn.textContent = allAnswered
          ? "提交答案并查看解析"
          : `请先完成全部题目（还差 ${totalQ - answeredCount} 题）`;
      }
      return;
    }

    if (e.target.closest("#reading-submit-btn")) {
      const detail = state.reading.detail;
      if (!detail?.passage) return;
      const { passage, questions } = detail;
      const record = getPassageRecord(passage.id);
      record.submitted = true;
      const wrongQNums = questions
        .filter((q) => record.answers[q.id] !== q.answer)
        .map((q) => q.q_num);

      let prevGroups = null;
      let prevTotal = null;

      if (wrongQNums.length > 0) {
        prevGroups = state.reading.mistakeGroups;
        prevTotal = state.reading.mistakeTotal;
        const cat = passage.category || "综合阅读";
        const newItem = {
          passage_id: passage.id,
          wrong_q_nums: wrongQNums.join(","),
          wrong_count: wrongQNums.length,
          wrong_at: formatNowLocalDatetime(),
          title: passage.title,
          year: passage.year,
          exam_date: passage.exam_date,
          exam_type: passage.exam_type,
          label: passage.label,
          category: cat,
          avg_score: passage.avg_score,
          difficulty_stars: passage.difficulty_stars
        };
        const nextGroups = prevGroups.map((g) => ({
          ...g,
          items: (g.items || []).filter((it) => Number(it.passage_id) !== Number(passage.id))
        })).filter((g) => g.items.length > 0);
        const existingGroup = nextGroups.find((g) => g.category === cat);
        if (existingGroup) {
          existingGroup.items.unshift(newItem);
          existingGroup.count = existingGroup.items.length;
        } else {
          nextGroups.unshift({ category: cat, count: 1, items: [newItem] });
        }
        state.reading.mistakeGroups = nextGroups;
        state.reading.mistakeTotal = nextGroups.reduce((sum, g) => sum + g.count, 0);
        detail.is_mistake = true;
      }

      renderReading();

      if (wrongQNums.length > 0) {
        apiFetch("/api/reading/mistakes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            passage_id: passage.id,
            wrong_q_nums: wrongQNums
          })
        })
          .then(() => {
            const rmKey = userCacheKey("reading_mistakes");
            if (rmKey) cacheSet(rmKey, { groups: state.reading.mistakeGroups, total: state.reading.mistakeTotal });
          })
          .catch((err) => {
            state.reading.mistakeGroups = prevGroups;
            state.reading.mistakeTotal = prevTotal;
            syncReadingModeTabCountsInPlace();
            showToast(err.message || "保存阅读错题失败", "error");
          });
      }
      return;
    }

    if (e.target.closest("#reading-retry-btn")) {
      const detail = state.reading.detail;
      if (!detail?.passage) return;
      state.reading.records[detail.passage.id] = { answers: {}, submitted: false };
      renderReading();
      appContentEl.scrollTop = 0;
    }
  });

  /* ==================== 3. 语法练习（一题三问·大题制 + 独立题量 + 大题错题集） ==================== */
  function getGrammarQuotaModule(catKey) {
    if (catKey === "tense") return "grammar_tense";
    if (catKey === "collocation") return "grammar_collocation";
    return "grammar_component";
  }

  function getGrammarCategoryLabel(catKey) {
    const found = (window.GRAMMAR_CATEGORIES || []).find((c) => c.key === catKey);
    return found ? found.label : "句子成分";
  }

  function normalizeBlankInput(val) {
    return String(val || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  function isBlankCorrect(subQ, userVal) {
    const norm = normalizeBlankInput(userVal);
    if (!norm) return false;
    return (subQ.acceptedAnswers || []).some((ans) => normalizeBlankInput(ans) === norm);
  }

  function createEmptySubAnswers() {
    return { 0: null, 1: null, 2: null };
  }

  function countFilledSubAnswers(subQuestions, subAnswers) {
    let count = 0;
    subQuestions.forEach((sub, idx) => {
      const val = subAnswers[idx];
      if (sub.type === "blank") {
        if (String(val || "").trim().length > 0) count += 1;
      } else if (val !== null && val !== undefined) {
        count += 1;
      }
    });
    return count;
  }

  function evaluateMajorSubQuestions(q, subAnswers) {
    const results = (q.subQuestions || []).map((sub, idx) => {
      const val = subAnswers[idx];
      if (sub.type === "blank") {
        return { isCorrect: isBlankCorrect(sub, val), value: String(val || "").trim() };
      }
      return { isCorrect: Number(val) === sub.answer, value: Number(val) };
    });
    const correctSubCount = results.filter((r) => r.isCorrect).length;
    return {
      subResults: results,
      correctSubCount,
      allCorrect: correctSubCount === (q.subQuestions || []).length
    };
  }

  function renderSubQuestionsHtml(q, subAnswers, submitted, subResults, attrPrefix) {
    return (q.subQuestions || [])
      .map((sub, sIdx) => {
        const val = subAnswers[sIdx];
        const res = submitted && subResults[sIdx] ? subResults[sIdx] : null;
        let bodyHtml = "";

        if (sub.type === "blank") {
          if (submitted && res) {
            bodyHtml = `
              <div class="blank-result-pill ${res.isCorrect ? "ok" : "err"}">
                你的填空：${escapeHtml(res.value)}${res.isCorrect ? "（正确）" : ` · 标准答案：${escapeHtml(sub.answerText)}`}
              </div>
            `;
          } else {
            bodyHtml = `
              <input
                class="text-input"
                type="text"
                placeholder="请输入括号内动词的正确时态形式..."
                data-${attrPrefix}-blank="${sIdx}"
                value="${escapeHtml(val || "")}"
              />
            `;
          }
        } else {
          const optsHtml = (sub.options || [])
            .map((opt, optIdx) => {
              let cls = "option-btn";
              if (submitted) {
                if (optIdx === sub.answer) cls += " correct";
                else if (optIdx === Number(val)) cls += " wrong";
              } else if (val !== null && val !== undefined && Number(val) === optIdx) {
                cls += " selected";
              }
              return `
                <button
                  class="${cls}"
                  data-${attrPrefix}-opt="${sIdx}:${optIdx}"
                  type="button"
                  ${submitted ? "disabled" : ""}
                >
                  <strong>${OPTION_LETTERS[optIdx]}.</strong>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `;
            })
            .join("");
          bodyHtml = `<div class="option-list">${optsHtml}</div>`;
        }

        const explainHtml =
          submitted && res
            ? `
              <div class="subq-explain">
                <strong style="color:${res.isCorrect ? "var(--success)" : "var(--danger)"};">
                  ${res.isCorrect ? "✓ 本小题正确" : sub.type === "blank" ? `✗ 标准答案：${escapeHtml(sub.answerText)}` : `✗ 正确答案：${OPTION_LETTERS[sub.answer]}`}
                </strong>
                · ${escapeHtml(sub.explain)}
              </div>
            `
            : "";

        return `
          <div class="subq-box">
            <p class="grammar-prompt" style="margin-bottom:8px;">${escapeHtml(sub.prompt)}</p>
            ${bodyHtml}
            ${explainHtml}
          </div>
        `;
      })
      .join("");
  }

  function syncGrammarModeTabCountsInPlace() {
    const mBtn = grammarModeTabsEl.querySelector('[data-gmode="mistakes"]');
    if (mBtn) {
      const cnt = mBtn.querySelector(".sub-tab-count");
      if (cnt) cnt.textContent = String(state.grammar.mistakeTotal);
    }
  }

  function cloneGrammarMistakesState() {
    return {
      total: state.grammar.mistakeTotal,
      counts: { ...state.grammar.mistakeCategoryCounts },
      byCat: JSON.parse(JSON.stringify(state.grammar.mistakesByCategory || {}))
    };
  }

  function restoreGrammarMistakesState(snap) {
    state.grammar.mistakeTotal = snap.total;
    state.grammar.mistakeCategoryCounts = snap.counts;
    state.grammar.mistakesByCategory = snap.byCat;
  }

  function upsertGrammarMistakeLocally(q, reason) {
    const cat = q.category || "component";
    const byCat = state.grammar.mistakesByCategory;
    if (!byCat[cat]) byCat[cat] = [];
    let wrongAt = formatNowLocalDatetime();

    // 先从原错误原因分组移除
    for (const grp of byCat[cat]) {
      const idx = (grp.items || []).findIndex((it) => it.question_id === q.id);
      if (idx !== -1) {
        wrongAt = grp.items[idx].wrong_at || wrongAt;
        grp.items.splice(idx, 1);
        grp.count = grp.items.length;
      }
    }
    byCat[cat] = byCat[cat].filter((g) => g.items && g.items.length > 0);

    let targetGrp = byCat[cat].find((g) => g.error_reason === reason);
    if (!targetGrp) {
      targetGrp = { error_reason: reason, count: 0, items: [] };
      byCat[cat].unshift(targetGrp);
    }
    targetGrp.items.unshift({
      question_id: q.id,
      category: cat,
      error_reason: reason,
      wrong_at: wrongAt
    });
    targetGrp.count = targetGrp.items.length;

    const counts = { component: 0, tense: 0, collocation: 0 };
    let total = 0;
    for (const [c, list] of Object.entries(byCat)) {
      const cSum = (list || []).reduce((acc, g) => acc + (g.items ? g.items.length : 0), 0);
      counts[c] = cSum;
      total += cSum;
    }
    state.grammar.mistakeCategoryCounts = counts;
    state.grammar.mistakeTotal = total;
  }

  function removeGrammarMistakeLocally(qid) {
    const byCat = state.grammar.mistakesByCategory;
    const counts = { component: 0, tense: 0, collocation: 0 };
    let total = 0;
    for (const [c, list] of Object.entries(byCat)) {
      const nextList = (list || [])
        .map((grp) => {
          const items = (grp.items || []).filter((it) => it.question_id !== qid);
          return { ...grp, items, count: items.length };
        })
        .filter((grp) => grp.items.length > 0);
      byCat[c] = nextList;
      const cSum = nextList.reduce((acc, g) => acc + g.count, 0);
      counts[c] = cSum;
      total += cSum;
    }
    state.grammar.mistakeCategoryCounts = counts;
    state.grammar.mistakeTotal = total;
  }

  async function loadGrammarMistakes(options = {}) {
    const { silent = false } = options;
    const mySeq = ++seq.grammarMistakes;
    const data = await apiFetch("/api/grammar/mistakes");
    if (mySeq !== seq.grammarMistakes) return;

    state.grammar.mistakeTotal = data.total || 0;
    state.grammar.mistakeCategoryCounts = data.category_counts || { component: 0, tense: 0, collocation: 0 };
    state.grammar.mistakesByCategory = data.by_category || { component: [], tense: [], collocation: [] };

    const gmKey = userCacheKey("grammar_mistakes");
    if (gmKey) cacheSet(gmKey, data);

    if (state.activeTab === "grammar") {
      syncGrammarModeTabCountsInPlace();
      if (!silent || state.grammar.mode === "mistakes") {
        renderGrammar();
      } else {
        const toggleBtn = document.getElementById("grammar-toggle-mistake-btn");
        const curQ = state.grammar.sessionQuestions[state.grammar.currentIndex];
        if (toggleBtn && curQ) {
          const inM = isQuestionInMistakes(curQ);
          toggleBtn.className = `mini-btn ${inM ? "mini-btn-danger" : ""}`;
          toggleBtn.textContent = inM ? "移除错题集" : "+ 加入错题集";
        }
      }
    }
  }

  async function refreshCloudGrammarQuestions(options = {}) {
    const { silent = false } = options;
    if (typeof window.loadCloudGrammarQuestions !== "function") return;
    const prevLen = (window.GRAMMAR_QUESTIONS || []).length;
    const fresh = await window.loadCloudGrammarQuestions();
    window.GRAMMAR_QUESTIONS = fresh;
    if (
      state.activeTab === "grammar" &&
      (!silent || (fresh.length !== prevLen && state.grammar.sessionQuestions.length === 0))
    ) {
      renderGrammar();
    }
  }

  function findGrammarQuestionById(qid) {
    return (window.GRAMMAR_QUESTIONS || []).find((q) => q.id === qid) || null;
  }

  function isQuestionInMistakes(q) {
    const groups = state.grammar.mistakesByCategory[q.category] || [];
    return groups.some((g) => (g.items || []).some((it) => it.question_id === q.id));
  }

  function startGrammarSession(catKey, subtopicKey) {
    const quotaMod = getGrammarQuotaModule(catKey);
    const limit = getEffectiveTarget(quotaMod);
    const allMatching = (window.GRAMMAR_QUESTIONS || []).filter(
      (q) => q.category === catKey && q.subtopic === subtopicKey
    );
    state.grammar.activeCategory = catKey;
    state.grammar.activeSubtopic = subtopicKey;
    state.grammar.sessionQuestions = allMatching.slice(0, limit);
    state.grammar.currentIndex = 0;
    state.grammar.submitted = false;
    state.grammar.draftSubAnswers = createEmptySubAnswers();
    state.grammar.lastSubResults = [];
    state.grammar.correctCount = 0;
    state.grammar.currentSavedReason = "";
    renderGrammar();
  }

  function resetGrammar() {
    if (state.grammar.activeCategory === "collocation") {
      startGrammarSession("collocation", "all");
    } else if (state.grammar.activeSubtopic) {
      startGrammarSession(state.grammar.activeCategory, state.grammar.activeSubtopic);
    } else {
      renderGrammar();
    }
  }

  function formatSentenceWithFocus(sentence, focusText) {
    if (!focusText) return escapeHtml(sentence);
    const idx = sentence.indexOf(focusText);
    if (idx === -1) return escapeHtml(sentence);
    return (
      escapeHtml(sentence.slice(0, idx)) +
      `<span class="sentence-focus">${escapeHtml(focusText)}</span>` +
      escapeHtml(sentence.slice(idx + focusText.length))
    );
  }

  function renderGrammarAnalysisHtml(q) {
    return `
      <p class="analysis-row"><span class="analysis-label">命题用意：</span>${escapeHtml(q.intent)}</p>
      <p class="analysis-row"><span class="analysis-label">核心考点：</span>${escapeHtml(q.point)}</p>
      <p class="analysis-row"><span class="analysis-label">句意解析：</span>${escapeHtml(q.meaning)}</p>
    `;
  }

  function renderGrammarModeTabs() {
    const mode = state.grammar.mode;
    grammarModeTabsEl.innerHTML = `
      <button class="sub-tab ${mode === "practice" ? "active" : ""}" data-gmode="practice" type="button">
        ${UI_ICONS.grammar}<span>练习</span>
      </button>
      <button class="sub-tab ${mode === "mistakes" ? "active" : ""}" data-gmode="mistakes" type="button">
        ${UI_ICONS.mistake}<span>错题</span><span class="sub-tab-count">${state.grammar.mistakeTotal}</span>
      </button>
    `;
  }

  // 语法模式子 Tab 单次委托
  grammarModeTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-gmode]");
    if (!btn) return;
    state.grammar.mode = btn.dataset.gmode;
    state.grammar.activeErrorReason = null;
    state.grammar.viewingMistakeId = null;
    state.grammar.folderAnswers = {};
    renderGrammar();
    appContentEl.scrollTop = 0;
    loadGrammarMistakes({ silent: true }).catch(() => {});
  });

  function renderGrammarCategoryBar() {
    const cats = window.GRAMMAR_CATEGORIES || [];
    const activeCat = state.grammar.activeCategory;
    const catIcons = {
      component: UI_ICONS.component,
      tense: UI_ICONS.tense,
      collocation: UI_ICONS.collocation
    };
    const barHtml = cats
      .map((cat) => {
        const qInfo = getQuota(cat.quotaModule);
        const modeTag = qInfo.active_mode === "today" ? "今日" : "每次";
        const isActive = activeCat === cat.key;
        return `
          <div class="grammar-cat-unit ${isActive ? "active" : ""}">
            <button class="grammar-cat-btn" data-gcat="${cat.key}" type="button">
              ${catIcons[cat.key] || ""}${escapeHtml(cat.label)}
            </button>
            <button class="grammar-quota-pill" data-open-quota="${cat.quotaModule}" type="button" title="设置${escapeHtml(cat.label)}独立出题数量">
              ${UI_ICONS.sliders}<span>${modeTag} ${qInfo.effective_target} 题</span>
            </button>
          </div>
        `;
      })
      .join("");
    return `<div class="grammar-cat-grid">${barHtml}</div>`;
  }

  function renderGrammarMistakesView() {
    grammarProgressWrapEl.classList.add("hidden");
    const counts = state.grammar.mistakeCategoryCounts || { component: 0, tense: 0, collocation: 0 };
    const mCat = state.grammar.mistakeCategory;

    const catSwitchHtml = `
      <div class="sub-tabs">
        <button class="sub-tab ${mCat === "component" ? "active" : ""}" data-gm-cat="component" type="button">
          ${UI_ICONS.component}<span>成分</span><span class="sub-tab-count">${counts.component || 0}</span>
        </button>
        <button class="sub-tab ${mCat === "tense" ? "active" : ""}" data-gm-cat="tense" type="button">
          ${UI_ICONS.tense}<span>时态</span><span class="sub-tab-count">${counts.tense || 0}</span>
        </button>
        <button class="sub-tab ${mCat === "collocation" ? "active" : ""}" data-gm-cat="collocation" type="button">
          ${UI_ICONS.collocation}<span>搭配</span><span class="sub-tab-count">${counts.collocation || 0}</span>
        </button>
      </div>
    `;

    const groups = state.grammar.mistakesByCategory[mCat] || [];

    if (!state.grammar.activeErrorReason) {
      if (groups.length === 0) {
        grammarStage.innerHTML = `
          ${catSwitchHtml}
          <div class="card empty-card">
            <strong>「${escapeHtml(getGrammarCategoryLabel(mCat))}」暂无错题</strong>
            在练习中做错大题或手动加入错题集后，会按对应错误类型自动归类到这里。
          </div>
        `;
        return;
      }

      const foldersHtml = groups
        .map(
          (g) => `
          <div class="card folder-entry-card" data-open-reason="${escapeHtml(g.error_reason)}">
            <div>
              <div class="folder-entry-title">📁 ${escapeHtml(g.error_reason)}</div>
              <div class="folder-entry-sub">共 ${g.count} 道错题大题 · 点击进入查看大题卡片</div>
            </div>
            <span class="tag">${g.count} 大题 →</span>
          </div>
        `
        )
        .join("");

      grammarStage.innerHTML = `${catSwitchHtml}${foldersHtml}`;
      return;
    }

    const group = groups.find((g) => g.error_reason === state.grammar.activeErrorReason);
    const items = group ? group.items : [];
    const resolvedQuestions = items
      .map((m) => ({ meta: m, q: findGrammarQuestionById(m.question_id) }))
      .filter((x) => x.q !== null);

    if (resolvedQuestions.length === 0) {
      state.grammar.activeErrorReason = null;
      state.grammar.viewingMistakeId = null;
      renderGrammarMistakesView();
      return;
    }

    const totalInFolder = resolvedQuestions.length;
    let sessionSubmitted = 0;
    let sessionWrong = 0;
    resolvedQuestions.forEach(({ q }) => {
      const rec = state.grammar.folderAnswers[q.id];
      if (rec && rec.submitted) {
        sessionSubmitted += 1;
        if (!rec.isCorrect) sessionWrong += 1;
      }
    });
    const remaining = totalInFolder - sessionSubmitted;

    const statsBarHtml = `
      <div class="mistake-stats-bar" id="grammar-mistake-stats">
        <div class="mistake-stat-cell">
          <strong>${totalInFolder}</strong>
          <span>全部题目</span>
        </div>
        <div class="mistake-stat-cell">
          <strong>${remaining}</strong>
          <span>未做题目</span>
        </div>
        <div class="mistake-stat-cell stat-err">
          <strong>${sessionWrong}</strong>
          <span>本次做错</span>
        </div>
      </div>
    `;

    if (state.grammar.viewingMistakeId) {
      const foundItem = resolvedQuestions.find((x) => x.q.id === state.grammar.viewingMistakeId);
      if (!foundItem) {
        state.grammar.viewingMistakeId = null;
        renderGrammarMistakesView();
        return;
      }
      const q = foundItem.q;
      if (!state.grammar.folderAnswers[q.id]) {
        state.grammar.folderAnswers[q.id] = {
          subAnswers: createEmptySubAnswers(),
          submitted: false,
          subResults: [],
          isCorrect: false
        };
      }
      const rec = state.grammar.folderAnswers[q.id];
      const subListHtml = renderSubQuestionsHtml(q, rec.subAnswers, rec.submitted, rec.subResults, "gm-sub");
      const filledCount = countFilledSubAnswers(q.subQuestions, rec.subAnswers);
      const allFilled = filledCount === q.subQuestions.length;

      let footerActionHtml = "";
      if (!rec.submitted) {
        footerActionHtml = `
          <div style="margin-top:12px;">
            <button class="btn btn-primary" id="gm-submit-major-btn" type="button" ${allFilled ? "" : "disabled"}>
              ${allFilled ? "提交本大题（共 3 小题）" : `请先完成全部 3 道小题（已完成 ${filledCount} / 3）`}
            </button>
          </div>
        `;
      } else {
        const correctCnt = rec.subResults.filter((r) => r.isCorrect).length;
        footerActionHtml = `
          <div class="feedback-card">
            <p class="feedback-status ${rec.isCorrect ? "ok" : "err"}">
              ${rec.isCorrect ? "本大题全部答对（3 / 3 小题）" : `本大题答对 ${correctCnt} / 3 小题`}
            </p>
            ${renderGrammarAnalysisHtml(q)}
          </div>
          <div style="margin-top:10px;">
            <button class="btn btn-ghost" id="gm-retry-major-btn" type="button">重新作答本大题</button>
          </div>
        `;
      }

      grammarStage.innerHTML = `
        ${catSwitchHtml}
        <div class="back-bar">
          <button class="btn btn-sm btn-ghost" id="gm-back-list-btn" type="button">← 返回「${escapeHtml(state.grammar.activeErrorReason)}」</button>
          <button class="mini-btn mini-btn-danger" id="gm-detail-remove-btn" type="button">移除错题集</button>
        </div>

        <div class="card">
          <div class="grammar-q-head">
            <span class="tag">${escapeHtml(q.tag)}</span>
            <span class="tag tag-warn">共 3 小题</span>
          </div>
          <div class="sentence-box">${formatSentenceWithFocus(q.sentence, q.focusText)}</div>
          <div class="subq-list">${subListHtml}</div>
          ${footerActionHtml}
        </div>

        ${statsBarHtml}
      `;
      return;
    }

    const cardsHtml = resolvedQuestions
      .map(({ meta, q }, idx) => {
        const rec = state.grammar.folderAnswers[q.id];
        let statusBadge = `<span class="tag">未重做</span>`;
        if (rec && rec.submitted) {
          statusBadge = rec.isCorrect
            ? `<span class="tag tag-ok">本次全对</span>`
            : `<span class="tag tag-due">本次做错</span>`;
        }
        return `
          <div class="card reading-item-card" data-open-major-mistake="${escapeHtml(q.id)}">
            <div class="grammar-q-head">
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span class="tag">第 ${idx + 1} 大题 · ${escapeHtml(q.tag)}</span>
                ${statusBadge}
              </div>
              <button class="mini-btn mini-btn-danger" data-gm-remove="${escapeHtml(q.id)}" type="button">移除错题集</button>
            </div>
            <p class="major-preview-sentence">${escapeHtml(q.sentence)}</p>
            <div class="folder-entry-sub">含 3 道关联小题 · 错误时间：${escapeHtml(meta.wrong_at)} · 点击进入同屏作答 →</div>
          </div>
        `;
      })
      .join("");

    grammarStage.innerHTML = `
      ${catSwitchHtml}
      <div class="back-bar">
        <button class="btn btn-sm btn-ghost" id="gm-back-btn" type="button">← 返回错误类型目录</button>
        <span class="tag tag-warn">📁 ${escapeHtml(getGrammarCategoryLabel(mCat))} · ${escapeHtml(state.grammar.activeErrorReason)}</span>
      </div>

      ${cardsHtml}
      ${statsBarHtml}
    `;
  }

  function renderGrammar() {
    renderGrammarModeTabs();

    if (state.grammar.mode === "mistakes") {
      renderGrammarMistakesView();
      return;
    }

    const cat = state.grammar.activeCategory;
    const catBarHtml = renderGrammarCategoryBar();

    if (cat !== "collocation" && !state.grammar.activeSubtopic) {
      grammarProgressWrapEl.classList.add("hidden");
      const subtopics = (window.GRAMMAR_SUBTOPICS || {})[cat] || [];
      const catLabel = getGrammarCategoryLabel(cat);
      const quotaMod = getGrammarQuotaModule(cat);
      const targetNum = getEffectiveTarget(quotaMod);

      const subListHtml = subtopics
        .map((sub) => {
          const avail = (window.GRAMMAR_QUESTIONS || []).filter(
            (q) => q.category === cat && q.subtopic === sub.key
          ).length;
          const pushNum = Math.min(targetNum, avail);
          return `
            <div class="card folder-entry-card" data-open-subtopic="${escapeHtml(sub.key)}">
              <div>
                <div class="folder-entry-title">${escapeHtml(sub.title)}</div>
                <div class="folder-entry-sub">${escapeHtml(sub.desc)}</div>
              </div>
              <span class="tag">${pushNum} 大题 →</span>
            </div>
          `;
        })
        .join("");

      const tipDesc =
        cat === "component"
          ? "每道大题围绕同一长难句设置 3 道不同问法的选择题（同屏作答）"
          : "每道大题围绕同一双空语境句设置 1 道选择题 + 2 道动词时态填空题（同屏作答）";

      grammarStage.innerHTML = `
        ${catBarHtml}
        <div class="reading-rule-banner">
          <strong>${escapeHtml(catLabel)}专项</strong> · ${tipDesc}
        </div>
        ${subListHtml}
      `;
      return;
    }

    grammarProgressWrapEl.classList.remove("hidden");
    const list = state.grammar.sessionQuestions || [];
    const total = list.length;
    const idx = state.grammar.currentIndex;
    const done = idx >= total ? total : idx + (state.grammar.submitted ? 1 : 0);

    grammarProgressLabel.textContent =
      idx >= total ? `已完成 ${total} / ${total} 大题` : `第 ${idx + 1} / ${total} 大题（本页 3 小题）`;
    grammarScoreLabel.textContent = `全对 ${state.grammar.correctCount} 大题`;
    grammarProgressFill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;

    const subtopicInfo = ((window.GRAMMAR_SUBTOPICS || {})[cat] || []).find(
      (s) => s.key === state.grammar.activeSubtopic
    );
    const subBackBarHtml =
      cat !== "collocation" && subtopicInfo
        ? `
          <div class="back-bar">
            <button class="btn btn-sm btn-ghost" id="g-back-subtopics-btn" type="button">
              ← 返回${escapeHtml(getGrammarCategoryLabel(cat))}选项
            </button>
            <span class="tag tag-warn">${escapeHtml(subtopicInfo.title)}</span>
          </div>
        `
        : "";

    if (total === 0) {
      grammarStage.innerHTML = `
        ${catBarHtml}
        ${subBackBarHtml}
        <div class="card empty-card"><strong>暂无该分类大题</strong></div>
      `;
      return;
    }

    if (idx >= total) {
      const rate = total ? Math.round((state.grammar.correctCount / total) * 100) : 0;
      grammarStage.innerHTML = `
        ${catBarHtml}
        ${subBackBarHtml}
        <div class="card empty-card">
          <strong>本轮${escapeHtml(getGrammarCategoryLabel(cat))}大题练习完成</strong>
          <p style="margin:6px 0 14px;">全对 ${state.grammar.correctCount} / ${total} 大题（大题全对率 ${rate}%）</p>
          <button class="btn btn-primary" id="grammar-restart-btn" type="button">重新练习本组</button>
        </div>
      `;
      return;
    }

    const q = list[idx];
    const submitted = state.grammar.submitted;
    const subAnswers = state.grammar.draftSubAnswers;
    const subResults = state.grammar.lastSubResults;
    const inMistakes = isQuestionInMistakes(q);

    const subListHtml = renderSubQuestionsHtml(q, subAnswers, submitted, subResults, "gp-sub");
    const filledCount = countFilledSubAnswers(q.subQuestions, subAnswers);
    const allFilled = filledCount === q.subQuestions.length;

    const correctSubCount = submitted ? subResults.filter((r) => r.isCorrect).length : 0;
    const hasWrong = submitted && correctSubCount < q.subQuestions.length;

    const reasonList = (window.GRAMMAR_ERROR_REASONS || {})[q.category] || [];
    const showReasonPicker = inMistakes || hasWrong;
    const activeReason = state.grammar.currentSavedReason || q.defaultReason;

    const reasonPickerHtml = showReasonPicker
      ? `
        <div class="reason-picker">
          <div class="reason-picker-label" id="grammar-reason-label">已将该大题归入「错题集 · ${escapeHtml(getGrammarCategoryLabel(q.category))} · ${escapeHtml(activeReason)}」（可调整错误类型）：</div>
          <div class="reason-chip-row">
            ${reasonList
              .map(
                (r) => `
                  <button
                    class="reason-chip ${r === activeReason ? "active" : ""}"
                    data-pick-reason="${escapeHtml(r)}"
                    type="button"
                  >${escapeHtml(r)}</button>
                `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

    const footerHtml = submitted
      ? `
        <div class="feedback-card">
          <p class="feedback-status ${!hasWrong ? "ok" : "err"}">
            ${!hasWrong ? "本大题全部答对（3 / 3 小题）" : `本大题答对 ${correctSubCount} / 3 小题，已自动收录到错题集`}
          </p>
          ${renderGrammarAnalysisHtml(q)}
          ${reasonPickerHtml}
        </div>
        <div style="margin-top:10px;">
          <button class="btn btn-primary" id="grammar-next-btn" type="button">
            ${idx === total - 1 ? "查看本组结果" : "下一大题"}
          </button>
        </div>
      `
      : `
        <div style="margin-top:12px;">
          <button class="btn btn-primary" id="grammar-submit-major-btn" type="button" ${allFilled ? "" : "disabled"}>
            ${allFilled ? "提交本大题（共 3 小题）" : `请先完成全部 3 道小题（已完成 ${filledCount} / 3）`}
          </button>
        </div>
      `;

    grammarStage.innerHTML = `
      ${catBarHtml}
      ${subBackBarHtml}
      <div class="card">
        <div class="grammar-q-head">
          <span class="tag">${escapeHtml(q.tag)}</span>
          <button
            class="mini-btn ${inMistakes ? "mini-btn-danger" : ""}"
            id="grammar-toggle-mistake-btn"
            type="button"
          >${inMistakes ? "移除错题集" : "+ 加入错题集"}</button>
        </div>
        <div class="sentence-box">${formatSentenceWithFocus(q.sentence, q.focusText)}</div>
        <div class="subq-list">${subListHtml}</div>
        ${footerHtml}
      </div>
    `;
  }

  function updateGrammarSubmitButtonInPlace(btnId, q, subAnswers) {
    const submitBtn = document.getElementById(btnId);
    if (!submitBtn || !q) return;
    const cnt = countFilledSubAnswers(q.subQuestions, subAnswers);
    const ready = cnt === q.subQuestions.length;
    submitBtn.disabled = !ready;
    submitBtn.textContent = ready
      ? "提交本大题（共 3 小题）"
      : `请先完成全部 3 道小题（已完成 ${cnt} / 3）`;
  }

  function optimisticRemoveGrammarMistake(qid, { clearViewing = false } = {}) {
    const snap = cloneGrammarMistakesState();
    const prevViewing = state.grammar.viewingMistakeId;
    const prevFolderAns = state.grammar.folderAnswers[qid];

    removeGrammarMistakeLocally(qid);
    delete state.grammar.folderAnswers[qid];
    if (clearViewing) state.grammar.viewingMistakeId = null;
    renderGrammar();

    apiFetch(`/api/grammar/mistakes/${encodeURIComponent(qid)}`, { method: "DELETE" })
      .then(() => {
        const gmKey = userCacheKey("grammar_mistakes");
        if (gmKey) {
          cacheSet(gmKey, {
            total: state.grammar.mistakeTotal,
            category_counts: state.grammar.mistakeCategoryCounts,
            by_category: state.grammar.mistakesByCategory
          });
        }
      })
      .catch((err) => {
        restoreGrammarMistakesState(snap);
        if (prevFolderAns) state.grammar.folderAnswers[qid] = prevFolderAns;
        if (clearViewing) state.grammar.viewingMistakeId = prevViewing;
        renderGrammar();
        showToast(err.message || "移除语法错题失败，已恢复", "error");
      });
  }

  // 语法主舞台单次事件委托
  grammarStage.addEventListener("click", (e) => {
    const quotaBtn = e.target.closest("[data-open-quota]");
    if (quotaBtn) {
      openQuotaModal(quotaBtn.dataset.openQuota);
      return;
    }

    const gCatBtn = e.target.closest("[data-gcat]");
    if (gCatBtn) {
      const cat = gCatBtn.dataset.gcat;
      state.grammar.activeCategory = cat;
      if (cat === "collocation") {
        startGrammarSession("collocation", "all");
      } else {
        state.grammar.activeSubtopic = null;
        state.grammar.sessionQuestions = [];
        state.grammar.submitted = false;
        state.grammar.draftSubAnswers = createEmptySubAnswers();
        renderGrammar();
      }
      appContentEl.scrollTop = 0;
      return;
    }

    const openSubBtn = e.target.closest("[data-open-subtopic]");
    if (openSubBtn) {
      startGrammarSession(state.grammar.activeCategory, openSubBtn.dataset.openSubtopic);
      appContentEl.scrollTop = 0;
      return;
    }

    if (e.target.closest("#g-back-subtopics-btn")) {
      state.grammar.activeSubtopic = null;
      renderGrammar();
      return;
    }

    if (e.target.closest("#grammar-restart-btn")) {
      resetGrammar();
      return;
    }

    // 错题集内部导航
    const gmCatBtn = e.target.closest("[data-gm-cat]");
    if (gmCatBtn) {
      state.grammar.mistakeCategory = gmCatBtn.dataset.gmCat;
      state.grammar.activeErrorReason = null;
      state.grammar.viewingMistakeId = null;
      state.grammar.folderAnswers = {};
      renderGrammar();
      appContentEl.scrollTop = 0;
      return;
    }

    const openReasonCard = e.target.closest("[data-open-reason]");
    if (openReasonCard) {
      state.grammar.activeErrorReason = openReasonCard.dataset.openReason;
      state.grammar.viewingMistakeId = null;
      state.grammar.folderAnswers = {};
      renderGrammar();
      appContentEl.scrollTop = 0;
      return;
    }

    if (e.target.closest("#gm-back-btn")) {
      state.grammar.activeErrorReason = null;
      state.grammar.viewingMistakeId = null;
      state.grammar.folderAnswers = {};
      renderGrammar();
      appContentEl.scrollTop = 0;
      return;
    }

    const openMajorCard = e.target.closest("[data-open-major-mistake]");
    if (openMajorCard) {
      state.grammar.viewingMistakeId = openMajorCard.dataset.openMajorMistake;
      renderGrammar();
      appContentEl.scrollTop = 0;
      return;
    }

    const gmRemoveBtn = e.target.closest("[data-gm-remove]");
    if (gmRemoveBtn) {
      e.stopPropagation();
      optimisticRemoveGrammarMistake(gmRemoveBtn.dataset.gmRemove, { clearViewing: false });
      return;
    }

    if (e.target.closest("#gm-back-list-btn")) {
      state.grammar.viewingMistakeId = null;
      renderGrammar();
      appContentEl.scrollTop = 0;
      return;
    }

    if (e.target.closest("#gm-detail-remove-btn")) {
      if (state.grammar.viewingMistakeId) {
        optimisticRemoveGrammarMistake(state.grammar.viewingMistakeId, { clearViewing: true });
      }
      return;
    }

    // 错题详情选项局部更新
    const gmSubOpt = e.target.closest("[data-gm-sub-opt]");
    if (gmSubOpt) {
      const q = findGrammarQuestionById(state.grammar.viewingMistakeId);
      const rec = q ? state.grammar.folderAnswers[q.id] : null;
      if (!q || !rec || rec.submitted) return;
      const [sIdx, oIdx] = gmSubOpt.dataset.gmSubOpt.split(":").map(Number);
      rec.subAnswers[sIdx] = oIdx;
      grammarStage.querySelectorAll(`[data-gm-sub-opt^="${sIdx}:"]`).forEach((btn) => {
        const idx = Number(btn.dataset.gmSubOpt.split(":")[1]);
        btn.classList.toggle("selected", idx === oIdx);
      });
      updateGrammarSubmitButtonInPlace("gm-submit-major-btn", q, rec.subAnswers);
      return;
    }

    if (e.target.closest("#gm-submit-major-btn")) {
      const q = findGrammarQuestionById(state.grammar.viewingMistakeId);
      const rec = q ? state.grammar.folderAnswers[q.id] : null;
      if (!q || !rec) return;
      const evalRes = evaluateMajorSubQuestions(q, rec.subAnswers);
      rec.submitted = true;
      rec.subResults = evalRes.subResults;
      rec.isCorrect = evalRes.allCorrect;
      renderGrammar();
      return;
    }

    if (e.target.closest("#gm-retry-major-btn")) {
      const qid = state.grammar.viewingMistakeId;
      if (!qid) return;
      state.grammar.folderAnswers[qid] = {
        subAnswers: createEmptySubAnswers(),
        submitted: false,
        subResults: [],
        isCorrect: false
      };
      renderGrammar();
      return;
    }

    // 语法练习详情逻辑
    const q = state.grammar.sessionQuestions[state.grammar.currentIndex];
    if (!q) return;

    if (e.target.closest("#grammar-toggle-mistake-btn")) {
      const snap = cloneGrammarMistakesState();
      const prevReason = state.grammar.currentSavedReason;
      const wasIn = isQuestionInMistakes(q);

      if (wasIn) {
        removeGrammarMistakeLocally(q.id);
        state.grammar.currentSavedReason = "";
        renderGrammar();
        apiFetch(`/api/grammar/mistakes/${encodeURIComponent(q.id)}`, { method: "DELETE" })
          .then(() => {
            const gmKey = userCacheKey("grammar_mistakes");
            if (gmKey) {
              cacheSet(gmKey, {
                total: state.grammar.mistakeTotal,
                category_counts: state.grammar.mistakeCategoryCounts,
                by_category: state.grammar.mistakesByCategory
              });
            }
          })
          .catch((err) => {
            restoreGrammarMistakesState(snap);
            state.grammar.currentSavedReason = prevReason;
            renderGrammar();
            showToast(err.message || "移除错题失败，已恢复", "error");
          });
      } else {
        const reason = state.grammar.currentSavedReason || q.defaultReason;
        state.grammar.currentSavedReason = reason;
        upsertGrammarMistakeLocally(q, reason);
        renderGrammar();
        apiFetch("/api/grammar/mistakes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question_id: q.id,
            category: q.category,
            error_reason: reason
          })
        })
          .then(() => {
            const gmKey = userCacheKey("grammar_mistakes");
            if (gmKey) {
              cacheSet(gmKey, {
                total: state.grammar.mistakeTotal,
                category_counts: state.grammar.mistakeCategoryCounts,
                by_category: state.grammar.mistakesByCategory
              });
            }
          })
          .catch((err) => {
            restoreGrammarMistakesState(snap);
            state.grammar.currentSavedReason = prevReason;
            renderGrammar();
            showToast(err.message || "加入错题集失败，已撤销", "error");
          });
      }
      return;
    }

    const gpSubOpt = e.target.closest("[data-gp-sub-opt]");
    if (gpSubOpt) {
      if (state.grammar.submitted) return;
      const [sIdx, oIdx] = gpSubOpt.dataset.gpSubOpt.split(":").map(Number);
      state.grammar.draftSubAnswers[sIdx] = oIdx;
      grammarStage.querySelectorAll(`[data-gp-sub-opt^="${sIdx}:"]`).forEach((btn) => {
        const idx = Number(btn.dataset.gpSubOpt.split(":")[1]);
        btn.classList.toggle("selected", idx === oIdx);
      });
      updateGrammarSubmitButtonInPlace("grammar-submit-major-btn", q, state.grammar.draftSubAnswers);
      return;
    }

    if (e.target.closest("#grammar-submit-major-btn")) {
      const evalRes = evaluateMajorSubQuestions(q, state.grammar.draftSubAnswers);
      state.grammar.submitted = true;
      state.grammar.lastSubResults = evalRes.subResults;
      if (evalRes.allCorrect) {
        state.grammar.correctCount += 1;
        renderGrammar();
      } else {
        const reasonList = (window.GRAMMAR_ERROR_REASONS || {})[q.category] || [];
        const reason = q.defaultReason || reasonList[0] || "理解偏差";
        const snap = cloneGrammarMistakesState();
        state.grammar.currentSavedReason = reason;
        upsertGrammarMistakeLocally(q, reason);
        renderGrammar();

        apiFetch("/api/grammar/mistakes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question_id: q.id,
            category: q.category,
            error_reason: reason
          })
        })
          .then(() => {
            const gmKey = userCacheKey("grammar_mistakes");
            if (gmKey) {
              cacheSet(gmKey, {
                total: state.grammar.mistakeTotal,
                category_counts: state.grammar.mistakeCategoryCounts,
                by_category: state.grammar.mistakesByCategory
              });
            }
          })
          .catch((err) => {
            restoreGrammarMistakesState(snap);
            syncGrammarModeTabCountsInPlace();
            showToast(err.message || "错题同步失败", "error");
          });
      }
      return;
    }

    const pickReasonBtn = e.target.closest("[data-pick-reason]");
    if (pickReasonBtn) {
      const newReason = pickReasonBtn.dataset.pickReason;
      const snap = cloneGrammarMistakesState();
      const prevReason = state.grammar.currentSavedReason;

      state.grammar.currentSavedReason = newReason;
      upsertGrammarMistakeLocally(q, newReason);

      grammarStage.querySelectorAll("[data-pick-reason]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.pickReason === newReason);
      });
      const labelEl = document.getElementById("grammar-reason-label");
      if (labelEl) {
        labelEl.textContent = `已将该大题归入「错题集 · ${getGrammarCategoryLabel(q.category)} · ${newReason}」（可调整错误类型）：`;
      }
      syncGrammarModeTabCountsInPlace();

      apiFetch("/api/grammar/mistakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: q.id,
          category: q.category,
          error_reason: newReason
        })
      })
        .then(() => {
          const gmKey = userCacheKey("grammar_mistakes");
          if (gmKey) {
            cacheSet(gmKey, {
              total: state.grammar.mistakeTotal,
              category_counts: state.grammar.mistakeCategoryCounts,
              by_category: state.grammar.mistakesByCategory
            });
          }
        })
        .catch((err) => {
          restoreGrammarMistakesState(snap);
          state.grammar.currentSavedReason = prevReason;
          renderGrammar();
          showToast(err.message || "更新错误类型失败，已恢复", "error");
        });
      return;
    }

    if (e.target.closest("#grammar-next-btn")) {
      state.grammar.currentIndex += 1;
      state.grammar.submitted = false;
      state.grammar.draftSubAnswers = createEmptySubAnswers();
      state.grammar.lastSubResults = [];
      state.grammar.currentSavedReason = "";
      renderGrammar();
      appContentEl.scrollTop = 0;
    }
  });

  grammarStage.addEventListener("input", (e) => {
    if (e.target.matches("[data-gp-sub-blank]")) {
      const q = state.grammar.sessionQuestions[state.grammar.currentIndex];
      if (!q) return;
      const sIdx = Number(e.target.dataset.gpSubBlank);
      state.grammar.draftSubAnswers[sIdx] = e.target.value;
      updateGrammarSubmitButtonInPlace("grammar-submit-major-btn", q, state.grammar.draftSubAnswers);
    } else if (e.target.matches("[data-gm-sub-blank]")) {
      const q = findGrammarQuestionById(state.grammar.viewingMistakeId);
      const rec = q ? state.grammar.folderAnswers[q.id] : null;
      if (!q || !rec) return;
      const sIdx = Number(e.target.dataset.gmSubBlank);
      rec.subAnswers[sIdx] = e.target.value;
      updateGrammarSubmitButtonInPlace("gm-submit-major-btn", q, rec.subAnswers);
    }
  });

  /* ==================== 4. 个人词库（全量共享派生 + 乐观更新） ==================== */
  function renderWordbook() {
    const src = state.wordbook.activeSource;
    wordbookTabsEl.innerHTML = `
      <button class="sub-tab ${src === "reading" ? "active" : ""}" data-wb-src="reading" type="button">
        ${UI_ICONS.book}<span>阅读词</span><span class="sub-tab-count">${state.wordbook.readingCount}</span>
      </button>
      <button class="sub-tab ${src === "vocab" ? "active" : ""}" data-wb-src="vocab" type="button">
        ${UI_ICONS.star}<span>收藏词</span><span class="sub-tab-count">${state.wordbook.vocabCount}</span>
      </button>
    `;

    if (state.wordbook.loading && state.notebookAllItems.length === 0) {
      wordbookStage.innerHTML = renderSkeletonCards(3);
      return;
    }

    if (state.wordbook.items.length === 0) {
      const hint =
        src === "reading"
          ? "去「阅读理解」点击文章中的英文单词即可加入这里。"
          : "去「背单词」点击单词下方的「☆ 收藏」即可加入这里。";
      wordbookStage.innerHTML = `
        <div class="card empty-card">
          <strong>当前分类暂无词汇</strong>
          ${escapeHtml(hint)}
        </div>
      `;
      return;
    }

    wordbookStage.innerHTML = state.wordbook.items
      .map((item) => {
        const isEditing = state.wordbook.editingId === item.id;
        return `
          <div class="card wb-card">
            <div class="wb-item-top">
              <div>
                <div class="wb-word-line">
                  <h3 class="wb-word">${escapeHtml(item.word)}</h3>
                  ${item.phonetic ? `<span class="wb-phonetic">${escapeHtml(item.phonetic)}</span>` : ""}
                  ${item.pos ? `<span class="tag">${escapeHtml(item.pos)}</span>` : ""}
                </div>
                <p class="wb-meaning">${escapeHtml(item.meaning)}</p>
              </div>
              <div class="wb-actions">
                <button class="speak-btn" data-wb-speak="${escapeHtml(item.word)}" type="button">${UI_ICONS.volume}<span>发音</span></button>
                <button class="mini-btn mini-btn-danger" data-wb-del="${item.id}" type="button">移出</button>
              </div>
            </div>

            ${item.uncommon_meaning ? `<div class="uncommon-box"><strong>熟词僻义：</strong>${escapeHtml(item.uncommon_meaning)}</div>` : ""}

            <div class="wb-meta-row">
              <span class="tag ${item.is_due ? "tag-due" : "tag-ok"}">${formatDueLabel(item)}</span>
              <span class="tag">当前周期：${item.interval_days} 天</span>
              ${item.source_passage ? `<span class="tag tag-warn">${escapeHtml(item.source_passage)}</span>` : ""}
            </div>

            ${item.context_sentence ? `<div class="context-quote">${escapeHtml(item.context_sentence)}</div>` : ""}

            ${
              isEditing
                ? `
                <div style="margin-top:8px;">
                  <textarea class="textarea-input" id="wb-edit-note-${item.id}" placeholder="写下你的费曼复述...">${escapeHtml(item.feynman_note)}</textarea>
                  <div style="margin-top:6px; display:flex; gap:8px;">
                    <button class="btn btn-sm btn-primary" data-wb-save="${item.id}" type="button">保存复述</button>
                    <button class="btn btn-sm btn-ghost" data-wb-cancel="1" type="button">取消</button>
                  </div>
                </div>
              `
                : `
                <div class="wb-note-box">
                  <strong>费曼复述：</strong>${escapeHtml(item.feynman_note || "暂未填写")}
                  <button class="toggle-cn-btn" data-wb-edit="${item.id}" type="button" style="margin-left:6px;">编辑</button>
                </div>
              `
            }
          </div>
        `;
      })
      .join("");
  }

  // 个人词库子 Tab 单次委托（本地过滤瞬切，无需等请求）
  wordbookTabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wb-src]");
    if (!btn) return;
    const nextSrc = btn.dataset.wbSrc;
    if (state.wordbook.activeSource === nextSrc) return;
    state.wordbook.activeSource = nextSrc;
    state.wordbook.editingId = null;
    state.wordbook.items = state.notebookAllItems.filter((it) => it.source === nextSrc);
    renderWordbook();
  });

  // 个人词库舞台单次事件委托
  wordbookStage.addEventListener("click", (e) => {
    const speakBtn = e.target.closest("[data-wb-speak]");
    if (speakBtn) {
      speakWord(speakBtn.dataset.wbSpeak);
      return;
    }

    const delBtn = e.target.closest("[data-wb-del]");
    if (delBtn) {
      const id = Number(delBtn.dataset.wbDel);
      const target = state.notebookAllItems.find((it) => it.id === id);
      if (!target) return;
      const snapshotAll = state.notebookAllItems.slice();
      applyNotebookAllItems(snapshotAll.filter((it) => it.id !== id), {
        preserveReviewDraft: true,
        persist: true
      });
      renderWordbook();

      enqueueWordOp(target.word, async () => {
        if (id > 0) {
          await apiFetch(`/api/notebook/${id}`, { method: "DELETE" });
        }
      }).catch((err) => {
        applyNotebookAllItems(snapshotAll, { preserveReviewDraft: true, persist: true });
        renderWordbook();
        showToast(err.message || "移出生词失败，已恢复", "error");
      });
      return;
    }

    const editBtn = e.target.closest("[data-wb-edit]");
    if (editBtn) {
      state.wordbook.editingId = Number(editBtn.dataset.wbEdit);
      renderWordbook();
      return;
    }

    if (e.target.closest("[data-wb-cancel]")) {
      state.wordbook.editingId = null;
      renderWordbook();
      return;
    }

    const saveBtn = e.target.closest("[data-wb-save]");
    if (saveBtn) {
      const id = Number(saveBtn.dataset.wbSave);
      const target = state.notebookAllItems.find((it) => it.id === id);
      if (!target) return;
      const note = (document.getElementById(`wb-edit-note-${id}`)?.value || "").trim();
      const snapshotAll = state.notebookAllItems.slice();

      state.wordbook.editingId = null;
      applyNotebookAllItems(
        snapshotAll.map((it) => (it.id === id ? { ...it, feynman_note: note } : it)),
        { preserveReviewDraft: true, persist: true }
      );
      renderWordbook();

      enqueueWordOp(target.word, async () => {
        const res = await apiFetch(`/api/notebook/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ feynman_note: note })
        });
        if (res?.item) {
          applyNotebookAllItems(
            state.notebookAllItems.map((it) => (it.id === id ? res.item : it)),
            { preserveReviewDraft: true, persist: true }
          );
        }
      }).catch((err) => {
        applyNotebookAllItems(snapshotAll, { preserveReviewDraft: true, persist: true });
        renderWordbook();
        showToast(err.message || "保存复述失败，已恢复原内容", "error");
      });
    }
  });

  /* ==================== 云端 Auth 登录门禁与初始化 ==================== */
  const HAS_ACCOUNT_KEY = "citou_has_account";

  function hasSeenAccountOnDevice() {
    try {
      return window.localStorage?.getItem(HAS_ACCOUNT_KEY) === "1";
    } catch {
      return false;
    }
  }

  function markAccountSeenOnDevice() {
    try {
      window.localStorage?.setItem(HAS_ACCOUNT_KEY, "1");
    } catch {
      // ignore storage errors
    }
  }

  let appInitialized = false;
  let activeUserId = null;
  let bootInFlight = false;
  let authStateSubscription = null;

  function resetUserScopedState() {
    state.notebookAllItems = [];
    state.vocab.notebookMap = {};
    state.vocab.dueItems = [];
    state.vocab.dueCount = 0;
    state.vocab.totalNotebook = 0;
    state.vocab.revealed = false;
    state.vocab.draftNote = "";
    state.vocab.lastReviewFeedback = "";
    state.reading.mistakeGroups = [];
    state.reading.mistakeTotal = 0;
    state.reading.favoriteItems = [];
    state.reading.favoriteTotal = 0;
    state.reading.records = {};
    if (state.reading.detail) {
      state.reading.detail.is_favorited = false;
      state.reading.detail.is_mistake = false;
      state.reading.detail.notebook_words = [];
    }
    state.grammar.mistakeTotal = 0;
    state.grammar.mistakeCategoryCounts = { component: 0, tense: 0, collocation: 0 };
    state.grammar.mistakesByCategory = { component: [], tense: [], collocation: [] };
    state.grammar.folderAnswers = {};
    state.wordbook.readingCount = 0;
    state.wordbook.vocabCount = 0;
    state.wordbook.items = [];
    state.wordbook.editingId = null;
    state.quotas = JSON.parse(JSON.stringify(DEFAULT_QUOTAS_STATE));
  }

  function resetAllStateForServerSwitch() {
    resetUserScopedState();
    state.vocab.allWords = [];
    state.vocab.quizQueue = [];
    state.vocab.quizTotal = 0;
    state.vocab.masteredIds = new Set();
    state.vocab.wrongIds = new Set();
    state.vocab.currentOptions = [];
    state.vocab.selectedIndex = null;
    state.vocab.lastCorrect = false;
    state.vocab.searchQuery = "";
    state.vocab.filteredWords = [];
    state.vocab.wordsTotal = 0;
    state.reading.categories = [];
    state.reading.activePracticeCategory = null;
    state.reading.categoryPassages = [];
    state.reading.activePassageId = null;
    state.reading.detail = null;
    state.reading.lookup = null;
    state.reading.viewingPassageId = null;
    _lookupClientCache.clear();
    appInitialized = false;
    activeUserId = null;
    bootInFlight = false;
  }

  function setupAuthUI() {
    const authModal = document.getElementById("auth-modal");
    const authForm = document.getElementById("auth-form");
    const emailInput = document.getElementById("auth-email");
    const passwordInput = document.getElementById("auth-password");
    const togglePwdBtn = document.getElementById("auth-toggle-pwd");
    const confirmField = document.getElementById("auth-confirm-field");
    const confirmPasswordInput = document.getElementById("auth-password-confirm");
    const toggleConfirmPwdBtn = document.getElementById("auth-toggle-pwd-confirm");
    const matchHintEl = document.getElementById("auth-password-match-hint");
    const otpField = document.getElementById("auth-otp-field");
    const otpInput = document.getElementById("auth-otp");
    const sendCodeBtn = document.getElementById("auth-send-code-btn");
    const tabSignIn = document.getElementById("auth-tab-signin");
    const tabSignUp = document.getElementById("auth-tab-signup");
    const submitBtn = document.getElementById("auth-submit-btn");
    const titleEl = document.getElementById("auth-modal-title");
    const feedbackEl = document.getElementById("auth-feedback");
    const userPill = document.getElementById("auth-user-pill");
    const logoutBtn = document.getElementById("auth-logout-btn");
    const serverHostEl = document.getElementById("auth-server-host");

    let authMode = "signin";
    let otpSentEmail = "";
    let otpCooldownTimer = null;
    let otpCooldownSeconds = 0;

    function clearOtpCooldown() {
      if (otpCooldownTimer) {
        clearInterval(otpCooldownTimer);
        otpCooldownTimer = null;
      }
      otpCooldownSeconds = 0;
      if (sendCodeBtn) {
        sendCodeBtn.disabled = false;
        sendCodeBtn.textContent = otpSentEmail ? "重新发送" : "发送验证码";
      }
    }

    function startOtpCooldown(seconds = 60) {
      clearOtpCooldown();
      otpCooldownSeconds = seconds;
      if (!sendCodeBtn) return;
      sendCodeBtn.disabled = true;
      sendCodeBtn.textContent = `${otpCooldownSeconds}s 后重发`;
      otpCooldownTimer = setInterval(() => {
        otpCooldownSeconds -= 1;
        if (otpCooldownSeconds <= 0) {
          clearOtpCooldown();
          return;
        }
        sendCodeBtn.textContent = `${otpCooldownSeconds}s 后重发`;
      }, 1000);
    }

    function bindPasswordToggle(btn, input, showLabel, hideLabel) {
      if (!btn || !input) return;
      const eyeOpen = btn.querySelector(".icon-eye-open");
      const eyeClosed = btn.querySelector(".icon-eye-closed");
      btn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-pressed", String(show));
        btn.setAttribute("aria-label", show ? hideLabel : showLabel);
        eyeOpen?.classList.toggle("hidden", show);
        eyeClosed?.classList.toggle("hidden", !show);
      });
    }

    bindPasswordToggle(togglePwdBtn, passwordInput, "显示密码", "隐藏密码");
    bindPasswordToggle(toggleConfirmPwdBtn, confirmPasswordInput, "显示确认密码", "隐藏确认密码");

    function updatePasswordMatchHint() {
      if (!matchHintEl || !confirmPasswordInput) return;
      if (authMode !== "signup" || !confirmPasswordInput.value) {
        matchHintEl.textContent = "";
        matchHintEl.classList.add("hidden");
        matchHintEl.classList.remove("match", "mismatch");
        return;
      }
      const isMatch = passwordInput.value === confirmPasswordInput.value;
      matchHintEl.textContent = isMatch ? "输入密码相同" : "输入密码不同";
      matchHintEl.classList.remove("hidden", "match", "mismatch");
      matchHintEl.classList.add(isMatch ? "match" : "mismatch");
    }

    passwordInput.addEventListener("input", updatePasswordMatchHint);
    confirmPasswordInput?.addEventListener("input", updatePasswordMatchHint);

    function setFeedback(msg, isError = false) {
      if (!msg) {
        feedbackEl.textContent = "";
        feedbackEl.classList.add("hidden");
        feedbackEl.classList.remove("error", "success");
        return;
      }
      feedbackEl.textContent = msg;
      feedbackEl.classList.remove("hidden", "error", "success");
      feedbackEl.classList.add(isError ? "error" : "success");
    }

    function setAuthMode(mode) {
      authMode = mode;
      const isSignUp = mode === "signup";
      tabSignIn.classList.toggle("active", !isSignUp);
      tabSignUp.classList.toggle("active", isSignUp);
      tabSignIn.setAttribute("aria-selected", String(!isSignUp));
      tabSignUp.setAttribute("aria-selected", String(isSignUp));
      titleEl.textContent = isSignUp ? "创建词透账号" : "登录词透";
      submitBtn.textContent = isSignUp ? "注册" : "登录";
      passwordInput.setAttribute(
        "autocomplete",
        isSignUp ? "new-password" : "current-password"
      );
      if (confirmField && confirmPasswordInput) {
        confirmField.classList.toggle("hidden", !isSignUp);
        confirmPasswordInput.required = isSignUp;
        if (!isSignUp) {
          confirmPasswordInput.value = "";
        }
      }
      if (otpField && otpInput) {
        otpField.classList.toggle("hidden", !isSignUp);
        otpInput.required = false;
        if (!isSignUp) {
          otpInput.value = "";
          otpSentEmail = "";
          clearOtpCooldown();
        }
      }
      updatePasswordMatchHint();
      setFeedback("");
    }

    if (sendCodeBtn) {
      sendCodeBtn.addEventListener("click", async () => {
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput?.value || "";

        if (!email || !emailInput.checkValidity()) {
          setFeedback("请先输入有效的邮箱地址", true);
          emailInput.focus();
          return;
        }
        if (!password || password.length < 6) {
          setFeedback("请先输入至少 6 位密码", true);
          passwordInput.focus();
          return;
        }
        if (password !== confirmPassword) {
          updatePasswordMatchHint();
          setFeedback("两次输入的密码不同，请确认后再发送验证码", true);
          confirmPasswordInput?.focus();
          return;
        }

        sendCodeBtn.disabled = true;
        sendCodeBtn.textContent = "发送中...";
        setFeedback("");
        try {
          if (otpSentEmail === email) {
            await window.supabaseAuth.resendSignUpCode(email);
          } else {
            const data = await window.supabaseAuth.signUp(email, password);
            if (data?.session?.user) {
              await handleSignedIn(data.session.user);
              return;
            }
            otpSentEmail = email;
          }
          startOtpCooldown(60);
          setFeedback(`验证码已发送至 ${email}，请查收邮箱后输入`, false);
          otpInput?.focus();
        } catch (err) {
          sendCodeBtn.disabled = false;
          sendCodeBtn.textContent = otpSentEmail ? "重新发送" : "发送验证码";
          setFeedback(err.message || "验证码发送失败，请稍后重试", true);
        }
      });
    }

    tabSignIn.addEventListener("click", () => setAuthMode("signin"));
    tabSignUp.addEventListener("click", () => setAuthMode("signup"));

    async function handleSignedIn(user) {
      markAccountSeenOnDevice();
      authModal.classList.add("hidden");
      if (user && user.email) {
        userPill.textContent = user.email.split("@")[0];
        userPill.title = user.email;
        userPill.classList.remove("hidden");
        logoutBtn.classList.remove("hidden");
      }

      const uid = user?.id || null;
      if (uid && activeUserId === uid && (appInitialized || bootInFlight)) {
        window.citouSplash?.markAppReady();
        return;
      }

      if (activeUserId && uid && activeUserId !== uid) {
        resetUserScopedState();
      }
      activeUserId = uid;
      appInitialized = true;
      bootInFlight = true;

      // 1. 立即同步回填本地缓存并首帧渲染（0ms 响应）
      hydrateFromCache();
      switchTab(state.activeTab || "vocab", { skipFetch: true });
      window.citouSplash?.markAppReady();

      // 2. 并发拉取首屏必需数据，消除串行瀑布流
      try {
        await Promise.all([
          loadQuotas().catch((err) => console.warn("配额加载失败:", err)),
          loadNotebookBundle({ background: true }).catch((err) => console.warn("生词本同步失败:", err)),
          loadWordsForQuiz({ background: false }).catch((err) => console.warn("词库加载失败:", err))
        ]);
      } finally {
        bootInFlight = false;
      }

      // 3. 后台静默预热其余模块公共/个人数据
      setTimeout(() => {
        if (!appInitialized || activeUserId !== uid) return;
        Promise.allSettled([
          refreshCloudGrammarQuestions({ silent: true }),
          loadReadingCollections({ silent: true }),
          loadReadingCategories("english_1", { silent: true }),
          loadGrammarMistakes({ silent: true })
        ]);
      }, 250);
    }

    function updateServerHostDisplay() {
      if (!serverHostEl || !window.supabaseClient) return;
      const cfg = window.supabaseClient.getConfig();
      const host = window.supabaseClient.getHostLabel();
      if (!host) {
        serverHostEl.textContent = "未配置服务器";
        serverHostEl.title = "";
        return;
      }
      const sourceTag = cfg.source === "env" ? "环境变量" : "本地配置";
      serverHostEl.textContent = `当前服务器 (${sourceTag})：${host}`;
      serverHostEl.title = cfg.url;
    }

    function handleSignedOut(options = {}) {
      const { showAuth = true, mode = null } = options;
      appInitialized = false;
      activeUserId = null;
      bootInFlight = false;
      resetUserScopedState();
      userPill.classList.add("hidden");
      logoutBtn.classList.add("hidden");
      updateServerHostDisplay();
      if (showAuth) {
        if (mode === "signup" || mode === "signin") {
          setAuthMode(mode);
        }
        authModal.classList.remove("hidden");
      } else {
        authModal.classList.add("hidden");
      }
      setFeedback("");
    }

    authForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      if (!email || !password) return;

      if (authMode === "signup" && confirmPasswordInput && password !== confirmPasswordInput.value) {
        updatePasswordMatchHint();
        setFeedback("两次输入的密码不同，请检查后再提交", true);
        confirmPasswordInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = authMode === "signin" ? "登录中..." : "注册中...";
      setFeedback("");
      try {
        if (authMode === "signin") {
          const data = await window.supabaseAuth.signIn(email, password);
          if (data?.user) {
            await handleSignedIn(data.user);
          }
        } else {
          const otp = (otpInput?.value || "").trim();
          if (!otp) {
            if (otpSentEmail === email) {
              setFeedback("验证码已发送至该邮箱，请输入邮箱收到的验证码后再点击「注册」", true);
              otpInput?.focus();
              return;
            }
            const signUpRes = await window.supabaseAuth.signUp(email, password);
            if (signUpRes?.session?.user) {
              await handleSignedIn(signUpRes.session.user);
              return;
            }
            otpSentEmail = email;
            startOtpCooldown(60);
            setFeedback(`验证码已发送至 ${email}，请输入验证码后再次点击「注册」`, false);
            otpInput?.focus();
            return;
          }
          const data = await window.supabaseAuth.verifySignUpOtp(email, otp);
          if (data?.session?.user || data?.user) {
            await handleSignedIn(data.session?.user || data.user);
          } else {
            setFeedback("验证成功，请使用邮箱和密码登录", false);
            setAuthMode("signin");
          }
        }
      } catch (err) {
        setFeedback(err.message || "认证失败，请检查邮箱与密码", true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = authMode === "signin" ? "登录" : "注册";
      }
    });

    logoutBtn.addEventListener("click", async () => {
      try {
        await window.supabaseAuth.signOut();
        handleSignedOut();
      } catch (err) {
        showToast(err.message || "退出登录失败", "error");
      }
    });

    function unbindAuthListener() {
      if (authStateSubscription && typeof authStateSubscription.unsubscribe === "function") {
        try {
          authStateSubscription.unsubscribe();
        } catch {
          // ignore
        }
      }
      authStateSubscription = null;
    }

    function bindAuthListener() {
      unbindAuthListener();
      if (!window.supabaseClient?.hasConfig?.()) return;
      authStateSubscription = window.supabaseAuth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") {
          handleSignedOut({ showAuth: window.supabaseClient?.hasConfig?.() });
        } else if (event === "SIGNED_IN" && session?.user) {
          handleSignedIn(session.user);
        }
      });
    }

    return {
      handleSignedIn,
      handleSignedOut,
      bindAuthListener,
      unbindAuthListener,
      updateServerHostDisplay,
      setAuthMode,
    };
  }

  function setupConfigUI({ onConfigSaved, onConfigCleared }) {
    const configModal = document.getElementById("config-modal");
    const configForm = document.getElementById("config-form");
    const urlInput = document.getElementById("config-supabase-url");
    const keyInput = document.getElementById("config-supabase-key");
    const toggleKeyBtn = document.getElementById("config-toggle-key");
    const feedbackEl = document.getElementById("config-feedback");
    const saveBtn = document.getElementById("config-save-btn");
    const secondaryWrap = document.getElementById("config-secondary-actions");
    const cancelBtn = document.getElementById("config-cancel-btn");
    const clearBtn = document.getElementById("config-clear-btn");

    if (toggleKeyBtn && keyInput) {
      const eyeOpen = toggleKeyBtn.querySelector(".icon-eye-open");
      const eyeClosed = toggleKeyBtn.querySelector(".icon-eye-closed");
      toggleKeyBtn.addEventListener("click", () => {
        const show = keyInput.type === "password";
        keyInput.type = show ? "text" : "password";
        toggleKeyBtn.setAttribute("aria-pressed", String(show));
        toggleKeyBtn.setAttribute("aria-label", show ? "隐藏 Anon Key" : "显示 Anon Key");
        eyeOpen?.classList.toggle("hidden", show);
        eyeClosed?.classList.toggle("hidden", !show);
      });
    }

    function setConfigFeedback(msg, isError = false) {
      if (!feedbackEl) return;
      if (!msg) {
        feedbackEl.textContent = "";
        feedbackEl.classList.add("hidden");
        feedbackEl.classList.remove("error", "success");
        return;
      }
      feedbackEl.textContent = msg;
      feedbackEl.classList.remove("hidden", "error", "success");
      feedbackEl.classList.add(isError ? "error" : "success");
    }

    function refreshActionButtons(allowCancel) {
      const stored = window.supabaseClient?.getStoredConfig?.() || { url: "", anonKey: "" };
      const hasStored = Boolean(stored.url && stored.anonKey);
      const showCancel = Boolean(allowCancel && window.supabaseClient?.hasConfig?.());
      cancelBtn?.classList.toggle("hidden", !showCancel);
      clearBtn?.classList.toggle("hidden", !hasStored);
      secondaryWrap?.classList.toggle("hidden", !showCancel && !hasStored);
    }

    function openConfigModal(options = {}) {
      const { allowCancel = false } = options;
      const stored = window.supabaseClient?.getStoredConfig?.() || { url: "", anonKey: "" };
      const activeCfg = window.supabaseClient?.getConfig?.() || { url: "", anonKey: "", source: "none" };
      if (urlInput) urlInput.value = stored.url || "";
      if (keyInput) {
        keyInput.value = stored.anonKey || "";
        keyInput.type = "password";
      }
      if (toggleKeyBtn) {
        toggleKeyBtn.setAttribute("aria-pressed", "false");
        toggleKeyBtn.querySelector(".icon-eye-open")?.classList.remove("hidden");
        toggleKeyBtn.querySelector(".icon-eye-closed")?.classList.add("hidden");
      }
      refreshActionButtons(allowCancel);
      if (activeCfg.source === "env") {
        setConfigFeedback(`当前正使用构建环境变量（${window.supabaseClient.getHostLabel()}），填写并保存可覆盖为自定义后端。`, false);
      } else {
        setConfigFeedback("");
      }
      configModal?.classList.remove("hidden");
    }

    function closeConfigModal() {
      configModal?.classList.add("hidden");
      setConfigFeedback("");
    }

    cancelBtn?.addEventListener("click", () => {
      if (window.supabaseClient?.hasConfig?.()) {
        closeConfigModal();
      }
    });

    clearBtn?.addEventListener("click", async () => {
      if (clearBtn.disabled) return;
      clearBtn.disabled = true;
      try {
        if (window.supabaseClient?.hasConfig?.() && window.supabaseAuth?.getCachedUser?.()) {
          await window.supabaseAuth.signOut().catch(() => {});
        }
        window.supabaseAuth?.resetConnection?.();
        resetAllStateForServerSwitch();
        window.supabaseClient?.clearStoredConfig?.();
        if (urlInput) urlInput.value = "";
        if (keyInput) keyInput.value = "";
        refreshActionButtons(false);
        if (typeof onConfigCleared === "function") {
          await onConfigCleared();
        }
      } finally {
        clearBtn.disabled = false;
      }
    });

    configForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = urlInput?.value.trim() || "";
      const anonKey = keyInput?.value.trim() || "";
      if (!window.supabaseClient) return;

      saveBtn.disabled = true;
      saveBtn.textContent = "测试连接中...";
      setConfigFeedback("");
      try {
        const testRes = await window.supabaseClient.testConnection(url, anonKey);
        if (!testRes.ok) {
          setConfigFeedback(testRes.message || "连接测试失败，请核对配置信息", true);
          return;
        }
        if (window.supabaseClient.hasConfig() && window.supabaseAuth?.getCachedUser?.()) {
          await window.supabaseAuth.signOut().catch(() => {});
        }
        window.supabaseAuth?.resetConnection?.();
        resetAllStateForServerSwitch();
        window.supabaseClient.saveConfig(url, anonKey);
        closeConfigModal();
        if (typeof onConfigSaved === "function") {
          await onConfigSaved(testRes);
        }
      } catch (err) {
        setConfigFeedback(err.message || "保存配置失败，请重试", true);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "测试连接并保存";
      }
    });

    return { openConfigModal, closeConfigModal };
  }

  async function bootstrap() {
    if (!window.supabaseAuth || !window.supabaseClient) {
      hydrateFromCache();
      switchTab("vocab", { skipFetch: true });
      window.citouSplash?.markAppReady();
      await Promise.all([
        loadQuotas().catch(() => {}),
        loadWordsForQuiz({ background: false }).catch(() => {})
      ]);
      return;
    }

    const authUI = setupAuthUI();
    let configUI = null;

    async function startAuthFlow() {
      if (!window.supabaseClient.hasConfig()) {
        authUI.unbindAuthListener();
        authUI.handleSignedOut({ showAuth: false });
        configUI?.openConfigModal({ allowCancel: false });
        window.citouSplash?.markAppReady();
        return;
      }
      configUI?.closeConfigModal();
      authUI.updateServerHostDisplay();
      authUI.bindAuthListener();
      try {
        const session = await window.supabaseAuth.getSession();
        if (session?.user) {
          await authUI.handleSignedIn(session.user);
          window.citouSplash?.markAppReady();
        } else {
          const defaultMode = hasSeenAccountOnDevice() ? "signin" : "signup";
          authUI.handleSignedOut({ showAuth: true, mode: defaultMode });
          window.citouSplash?.markAppReady();
        }
      } catch (err) {
        console.error("初始化 Supabase 会话失败:", err);
        const defaultMode = hasSeenAccountOnDevice() ? "signin" : "signup";
        authUI.handleSignedOut({ showAuth: true, mode: defaultMode });
        window.citouSplash?.markAppReady();
      }
    }

    configUI = setupConfigUI({
      async onConfigSaved(testRes) {
        await startAuthFlow();
        showToast(testRes?.message || "Supabase 连接已保存", "ok");
      },
      async onConfigCleared() {
        authUI.unbindAuthListener();
        if (window.supabaseClient.hasConfig()) {
          await startAuthFlow();
          showToast("已清除本地配置，当前回退环境变量配置", "info");
        } else {
          authUI.handleSignedOut({ showAuth: false });
          configUI.openConfigModal({ allowCancel: false });
          showToast("已清除本地 Supabase 配置", "info");
        }
      },
    });

    document.getElementById("auth-switch-server-btn")?.addEventListener("click", () => {
      configUI.openConfigModal({ allowCancel: window.supabaseClient.hasConfig() });
    });
    document.getElementById("top-server-btn")?.addEventListener("click", () => {
      configUI.openConfigModal({ allowCancel: window.supabaseClient.hasConfig() });
    });

    await startAuthFlow();
  }

  bootstrap();
})();
