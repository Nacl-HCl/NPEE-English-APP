(function () {
  const REVIEW_INTERVALS = [1, 2, 4, 7, 15, 30];

  const DEFAULT_QUOTAS = {
    vocab: 80,
    grammar_component: 2,
    grammar_tense: 2,
    grammar_collocation: 5,
  };

  const EXAM_THEME_CATEGORIES = {
    english_1: [
      { category: "文化艺术", desc: "新闻出版 · 文学艺术评论 · 文化历史传承" },
      { category: "社会伦理", desc: "公共健康 · 审美伦理 · 社会心理与风尚" },
      { category: "科技科普", desc: "前沿科学 · 数字技术 · 自然生态探索" },
      { category: "经济商业", desc: "宏观经济 · 企业治理 · 产业变革与市场" },
      { category: "政治法律", desc: "司法判例 · 公共政策 · 知识产权与监管" },
    ],
    english_2: [
      { category: "教育与职场", desc: "职业技能 · 家庭与高等教育 · 就业趋势" },
      { category: "商业与经济", desc: "商业模式 · 绿色产业 · 消费市场与竞争" },
      { category: "社会与心理", desc: "行为心理 · 社会民生 · 人际关系与福利" },
      { category: "科技与生活", desc: "互联网平台 · 智能应用 · 数字生活转型" },
    ],
  };

  const WORD_COLS =
    "id,word,phonetic,pos,meaning,uncommon_meaning,freq_years,example_en,example_cn,freq_count";
  const PASSAGE_LIST_COLS =
    "id,exam_type,year,exam_date,label,category,avg_score,difficulty_stars,title";
  const SENTENCE_COLS =
    "id,passage_id,para_index,sent_index,text_en,text_cn,key_words";
  const QUESTION_COLS =
    "id,passage_id,q_num,stem,options,answer,locate,explanation";
  const NOTEBOOK_COLS =
    "id,word,word_id,source,phonetic,pos,meaning,uncommon_meaning,context_sentence,source_passage,feynman_note,review_stage,next_review_at,last_reviewed_at,created_at";
  const QUOTA_COLS =
    "module,default_long_term,long_term_target,today_target,today_date,updated_at";
  const GRAMMAR_COLS =
    "id,category,subtopic,tag,default_reason,sentence,focus_text,intent,point,meaning,sub_questions,source_year,sort_order";

  const CACHE_PREFIX = "citou_swr_v1:";
  const PASSAGE_LRU_KEY = `${CACHE_PREFIX}__passage_lru__`;
  const MAX_PERSISTED_PASSAGES = 12;

  const _memCache = new Map();
  const _lookupMemCache = new Map();
  const _inflightGets = new Map();

  let _client = null;
  let _authSubscription = null;
  let _cachedSession = null;
  let _cachedUser = null;
  let _sessionReady = false;
  let _sessionInitPromise = null;

  function safeStorageGet(fullKey) {
    try {
      if (typeof window === "undefined" || !window.localStorage) return null;
      const raw = window.localStorage.getItem(fullKey);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function safeStorageRemove(fullKey) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(fullKey);
      }
    } catch {
      // ignore storage errors
    }
  }

  function evictOldestPassages(keepCount = Math.max(0, MAX_PERSISTED_PASSAGES - 3)) {
    try {
      const lru = safeStorageGet(PASSAGE_LRU_KEY);
      if (!Array.isArray(lru) || !lru.length) return;
      while (lru.length > keepCount) {
        const oldestKey = lru.shift();
        if (oldestKey) safeStorageRemove(`${CACHE_PREFIX}${oldestKey}`);
      }
      window.localStorage.setItem(PASSAGE_LRU_KEY, JSON.stringify(lru));
    } catch {
      // ignore
    }
  }

  function touchPassageLru(key, maxItems = MAX_PERSISTED_PASSAGES) {
    try {
      if (typeof window === "undefined" || !window.localStorage) return;
      const raw = safeStorageGet(PASSAGE_LRU_KEY);
      const list = Array.isArray(raw) ? raw.filter((k) => k !== key) : [];
      list.push(key);
      while (list.length > maxItems) {
        const oldest = list.shift();
        if (oldest) safeStorageRemove(`${CACHE_PREFIX}${oldest}`);
      }
      window.localStorage.setItem(PASSAGE_LRU_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  function safeStorageSet(key, payload) {
    const fullKey = `${CACHE_PREFIX}${key}`;
    const serialized = JSON.stringify(payload);
    try {
      if (typeof window === "undefined" || !window.localStorage) return;
      window.localStorage.setItem(fullKey, serialized);
    } catch {
      // QuotaExceededError or restricted storage: evict oldest cached passages and retry once
      evictOldestPassages(4);
      try {
        window.localStorage.setItem(fullKey, serialized);
      } catch {
        // Stay memory-only if still full
      }
    }
  }

  const appCache = {
    get(key) {
      if (!key) return null;
      if (_memCache.has(key)) {
        return _memCache.get(key).data;
      }
      const parsed = safeStorageGet(`${CACHE_PREFIX}${key}`);
      if (parsed && typeof parsed === "object" && "data" in parsed) {
        _memCache.set(key, parsed);
        return parsed.data;
      }
      return null;
    },
    set(key, data, options = {}) {
      if (!key) return;
      const { persist = true, maxItems = MAX_PERSISTED_PASSAGES } = options;
      const record = { ts: Date.now(), data };
      _memCache.set(key, record);
      if (persist) {
        if (key.startsWith("pub:passage_core:")) {
          touchPassageLru(key, maxItems);
        }
        safeStorageSet(key, record);
      }
    },
    remove(key) {
      if (!key) return;
      _memCache.delete(key);
      safeStorageRemove(`${CACHE_PREFIX}${key}`);
    },
    clearUser(userId) {
      if (!userId) return;
      const prefix = `user:${userId}:`;
      for (const k of Array.from(_memCache.keys())) {
        if (k.startsWith(prefix)) _memCache.delete(k);
      }
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          const fullPrefix = `${CACHE_PREFIX}${prefix}`;
          const toDelete = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith(fullPrefix)) toDelete.push(k);
          }
          toDelete.forEach((k) => window.localStorage.removeItem(k));
        }
      } catch {
        // ignore
      }
    },
    clearAll() {
      _memCache.clear();
      _lookupMemCache.clear();
      try {
        if (typeof window !== "undefined" && window.localStorage) {
          const toDelete = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith(CACHE_PREFIX)) toDelete.push(k);
          }
          toDelete.forEach((k) => window.localStorage.removeItem(k));
        }
      } catch {
        // ignore
      }
    },
    getUserKey(suffix) {
      return _cachedUser && _cachedUser.id ? `user:${_cachedUser.id}:${suffix}` : null;
    },
  };

  function setCachedSession(session) {
    const prevUid = _cachedUser ? _cachedUser.id : null;
    const nextUser = session && session.user ? session.user : null;
    const nextUid = nextUser ? nextUser.id : null;
    if (prevUid && prevUid !== nextUid) {
      appCache.clearUser(prevUid);
      _inflightGets.clear();
    }
    _cachedSession = session || null;
    _cachedUser = nextUser;
    _sessionReady = true;
  }

  function getClient() {
    if (!window.supabaseClient || typeof window.supabaseClient.getClient !== "function") {
      throw new Error("Supabase 客户端模块未加载，请刷新页面重试");
    }
    const nextClient = window.supabaseClient.getClient();
    if (_client !== nextClient) {
      if (_authSubscription && typeof _authSubscription.unsubscribe === "function") {
        try {
          _authSubscription.unsubscribe();
        } catch {
          // ignore
        }
      }
      _authSubscription = null;
      _client = nextClient;
      if (_client.auth && typeof _client.auth.onAuthStateChange === "function") {
        const subRes = _client.auth.onAuthStateChange((_event, session) => {
          setCachedSession(session);
        });
        _authSubscription = subRes?.data?.subscription || null;
      }
    }
    return _client;
  }

  function nowIso() {
    return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatLocalDatetime(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day} ${hh}:${mm}`;
  }

  function calcDifficultyStars(avgScore) {
    const s = Number(avgScore || 6.0);
    if (s < 4.5) return 5;
    if (s < 5.5) return 4;
    if (s < 6.5) return 3;
    if (s < 7.5) return 2;
    return 1;
  }

  function normalizeCandidates(rawWord) {
    const w = String(rawWord || "").trim().toLowerCase();
    const candidates = [w];
    if (w.length > 4 && w.endsWith("ing")) {
      candidates.push(w.slice(0, -3), `${w.slice(0, -3)}e`);
    }
    if (w.length > 3 && w.endsWith("ed")) {
      candidates.push(w.slice(0, -2), w.slice(0, -1));
    }
    if (w.length > 3 && w.endsWith("ies")) {
      candidates.push(`${w.slice(0, -3)}y`);
    }
    if (w.length > 3 && w.endsWith("es")) {
      candidates.push(w.slice(0, -2), w.slice(0, -1));
    }
    if (w.length > 2 && w.endsWith("s")) {
      candidates.push(w.slice(0, -1));
    }
    const seen = new Set();
    return candidates.filter((c) => {
      if (!c || seen.has(c)) return false;
      seen.add(c);
      return true;
    });
  }

  function enrichPassage(row) {
    const avgScore = Math.round(Number(row.avg_score || 6.0) * 10) / 10;
    const copy = { ...row };
    delete copy.passage_sentences;
    return {
      ...copy,
      avg_score: avgScore,
      difficulty_stars: row.difficulty_stars || calcDifficultyStars(avgScore),
      exam_date: row.exam_date || `${row.year || ""}-01-01`,
    };
  }

  function rowToNotebookDict(row, nowMs) {
    const stage = Number(row.review_stage || 0);
    const nextMs = new Date(row.next_review_at).getTime();
    return {
      ...row,
      interval_days: REVIEW_INTERVALS[Math.min(stage, REVIEW_INTERVALS.length - 1)],
      is_due: Number.isNaN(nextMs) ? true : nextMs <= nowMs,
    };
  }

  function assertOk(res, fallbackMsg) {
    if (res.error) {
      throw new Error(res.error.message || fallbackMsg || "Supabase 请求失败");
    }
    return res;
  }

  async function initSessionOnce() {
    if (_sessionReady) return _cachedSession;
    if (_sessionInitPromise) return _sessionInitPromise;
    const client = getClient();
    _sessionInitPromise = client.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw new Error(error.message);
        setCachedSession(data?.session || null);
        return _cachedSession;
      })
      .finally(() => {
        _sessionInitPromise = null;
      });
    return _sessionInitPromise;
  }

  async function getCurrentUser(required = true) {
    if (!_sessionReady) {
      try {
        await initSessionOnce();
      } catch (err) {
        if (required) throw err;
        return null;
      }
    }
    const user = _cachedUser || null;
    if (required && !user) {
      throw new Error("请先登录账号后再同步个人学习数据");
    }
    return user;
  }

  async function lookupMatchedWord(candidates) {
    if (!candidates.length) return null;
    const client = getClient();
    const { data, error } = await client
      .from("words")
      .select(WORD_COLS)
      .in("word", candidates);
    if (error || !data || !data.length) return null;
    const byWord = new Map(data.map((r) => [r.word, r]));
    for (const c of candidates) {
      if (byWord.has(c)) return byWord.get(c);
    }
    return data[0];
  }

  function formatQuotaRow(d, curDate) {
    const expired = d.today_target !== null && d.today_date !== curDate;
    const todayTarget = expired ? null : d.today_target;
    const todayDate = expired ? null : d.today_date;
    let activeMode = "default";
    let effectiveTarget = Number(d.default_long_term);
    if (todayTarget !== null && todayDate === curDate) {
      activeMode = "today";
      effectiveTarget = Number(todayTarget);
    } else if (d.long_term_target !== null) {
      activeMode = "long_term";
      effectiveTarget = Number(d.long_term_target);
    }

    return {
      module: d.module,
      default_long_term: Number(d.default_long_term),
      long_term_target: d.long_term_target !== null ? Number(d.long_term_target) : null,
      today_target: todayTarget !== null ? Number(todayTarget) : null,
      today_date: todayDate || "",
      active_mode: activeMode,
      effective_target: effectiveTarget,
    };
  }

  async function ensureDefaultQuotas(userId) {
    const client = getClient();
    const { data, error } = await client
      .from("practice_quotas")
      .select(QUOTA_COLS)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);

    const existingMods = new Set((data || []).map((r) => r.module));
    const missingRows = Object.entries(DEFAULT_QUOTAS)
      .filter(([mod]) => !existingMods.has(mod))
      .map(([mod, val]) => ({
        user_id: userId,
        module: mod,
        default_long_term: val,
      }));

    if (missingRows.length) {
      const upsertRes = assertOk(
        await client
          .from("practice_quotas")
          .upsert(missingRows, { onConflict: "user_id,module" })
          .select(QUOTA_COLS),
        "初始化学习配额失败"
      );
      const mergedMap = new Map();
      (data || []).forEach((r) => mergedMap.set(r.module, r));
      (upsertRes.data || []).forEach((r) => mergedMap.set(r.module, r));
      return Array.from(mergedMap.values());
    }
    return data || [];
  }

  function parseJsonBody(options) {
    if (!options || !options.body) return {};
    if (typeof options.body === "string") {
      try {
        return JSON.parse(options.body);
      } catch {
        return {};
      }
    }
    return options.body;
  }

  async function supabaseApiFetch(url, options = {}) {
    const method = String(options.method || "GET").toUpperCase();
    const parsed = new URL(url, window.location.origin);
    const path = parsed.pathname;
    const params = parsed.searchParams;

    if (method === "GET" && !options.bypassDedupe) {
      const dedupeKey = `${_cachedUser?.id || "anon"}:${path}?${params.toString()}`;
      if (_inflightGets.has(dedupeKey)) {
        return _inflightGets.get(dedupeKey);
      }
      const reqPromise = executeApiRequest(url, options, method, path, params).finally(() => {
        _inflightGets.delete(dedupeKey);
      });
      _inflightGets.set(dedupeKey, reqPromise);
      return reqPromise;
    }
    return executeApiRequest(url, options, method, path, params);
  }

  async function executeApiRequest(url, options, method, path, params) {
    const client = getClient();

    // 1. 公共词库检索
    if (path === "/api/words" && method === "GET") {
      const q = (params.get("q") || "").trim();
      const skipNb = params.get("skip_nb") === "1";
      const limit = Math.min(200, Math.max(1, Number(params.get("limit") || 50)));
      const offset = Math.max(0, Number(params.get("offset") || 0));

      let query = client
        .from("words")
        .select(WORD_COLS, { count: "exact" })
        .order("freq_count", { ascending: false })
        .order("id", { ascending: true })
        .range(offset, offset + limit - 1);

      if (q) {
        const safe = q.replace(/[,()]/g, " ").trim();
        query = query.or(
          `word.ilike.%${safe}%,meaning.ilike.%${safe}%,uncommon_meaning.ilike.%${safe}%`
        );
      }

      const res = assertOk(await query, "查询词库失败");
      const rows = res.data || [];
      let nbSet = new Set();

      if (!skipNb && rows.length) {
        const user = await getCurrentUser(false);
        if (user) {
          const cachedNb = appCache.get(`user:${user.id}:notebook`);
          if (cachedNb && Array.isArray(cachedNb.all_items)) {
            nbSet = new Set(cachedNb.all_items.map((n) => n.word));
          } else {
            const wordsList = rows.map((r) => r.word);
            const nbRes = await client
              .from("notebook_items")
              .select("word")
              .eq("user_id", user.id)
              .in("word", wordsList);
            if (!nbRes.error && nbRes.data) {
              nbSet = new Set(nbRes.data.map((n) => n.word));
            }
          }
        }
      }

      return {
        total: res.count ?? rows.length,
        items: skipNb ? rows : rows.map((r) => ({ ...r, in_notebook: nbSet.has(r.word) })),
      };
    }

    if ((path === "/api/words/import" || path === "/api/words/import-file") && method === "POST") {
      throw new Error(
        "当前为纯前端直连 Supabase 模式，公共词库已受 RLS 保护只读。请使用本地 scripts/import_to_supabase.py 批量导入。"
      );
    }

    // 2. 阅读主题分类与真题列表/详情
    if (path === "/api/reading/categories" && method === "GET") {
      const examType = params.get("exam_type") || "english_1";
      const res = assertOk(
        await client.from("passages").select("category").eq("exam_type", examType),
        "读取阅读主题分类失败"
      );
      const counts = {};
      for (const row of res.data || []) {
        counts[row.category] = (counts[row.category] || 0) + 1;
      }
      const presets = EXAM_THEME_CATEGORIES[examType] || [];
      const seen = new Set();
      const items = [];
      for (const entry of presets) {
        seen.add(entry.category);
        items.push({
          category: entry.category,
          desc: entry.desc,
          count: counts[entry.category] || 0,
        });
      }
      for (const [cat, cnt] of Object.entries(counts)) {
        if (!seen.has(cat)) {
          items.push({ category: cat, desc: "专项真题阅读", count: cnt });
        }
      }
      return { exam_type: examType, items };
    }

    if (path === "/api/passages" && method === "GET") {
      const examType = params.get("exam_type") || "";
      const category = (params.get("category") || "").trim();
      let query = client
        .from("passages")
        .select(PASSAGE_LIST_COLS)
        .order("exam_date", { ascending: false })
        .order("year", { ascending: false })
        .order("id", { ascending: false });

      if (examType === "english_1" || examType === "english_2") {
        query = query.eq("exam_type", examType);
      }
      if (category) {
        query = query.eq("category", category);
      }

      const res = assertOk(await query, "读取阅读真题列表失败");
      return { items: (res.data || []).map(enrichPassage) };
    }

    const passageMatch = path.match(/^\/api\/passages\/(\d+)$/);
    if (passageMatch && method === "GET") {
      const passageId = Number(passageMatch[1]);
      const skipNb = params.get("skip_nb") === "1";
      const skipUser = params.get("skip_user") === "1" || params.get("core_only") === "1";
      const coreCacheKey = `pub:passage_core:${passageId}`;
      const cachedCore = appCache.get(coreCacheKey);
      const user = skipUser ? null : await getCurrentUser(false);

      const userTasks = [];
      if (user) {
        userTasks.push(
          client
            .from("reading_favorites")
            .select("id")
            .eq("user_id", user.id)
            .eq("passage_id", passageId)
            .maybeSingle(),
          client
            .from("reading_mistakes")
            .select("id")
            .eq("user_id", user.id)
            .eq("passage_id", passageId)
            .maybeSingle()
        );
        if (!skipNb) {
          userTasks.push(client.from("notebook_items").select("word").eq("user_id", user.id));
        }
      }

      if (cachedCore && cachedCore.passage) {
        let isFavorited = false;
        let isMistake = false;
        let notebookWords = [];
        if (userTasks.length) {
          const userResults = await Promise.all(userTasks);
          isFavorited = Boolean(userResults[0]?.data);
          isMistake = Boolean(userResults[1]?.data);
          if (!skipNb && userResults[2]) {
            notebookWords = (userResults[2].data || []).map((r) => r.word);
          }
        }
        return {
          passage: cachedCore.passage,
          sentences: cachedCore.sentences || [],
          questions: cachedCore.questions || [],
          notebook_words: notebookWords,
          is_favorited: isFavorited,
          is_mistake: isMistake,
        };
      }

      const publicTasks = [
        client.from("passages").select(PASSAGE_LIST_COLS).eq("id", passageId).maybeSingle(),
        client
          .from("passage_sentences")
          .select(SENTENCE_COLS)
          .eq("passage_id", passageId)
          .order("para_index", { ascending: true })
          .order("sent_index", { ascending: true }),
        client
          .from("passage_questions")
          .select(QUESTION_COLS)
          .eq("passage_id", passageId)
          .order("q_num", { ascending: true })
          .order("id", { ascending: true }),
      ];

      const allResults = await Promise.all([...publicTasks, ...userTasks]);
      const pRes = assertOk(allResults[0], "读取文章失败");
      if (!pRes.data) throw new Error("文章不存在");
      const sentRes = assertOk(allResults[1], "读取文章句子失败");
      const qRes = assertOk(allResults[2], "读取文章题目失败");

      const corePayload = {
        passage: enrichPassage(pRes.data),
        sentences: sentRes.data || [],
        questions: qRes.data || [],
      };
      appCache.set(coreCacheKey, corePayload, { persist: true });

      let isFavorited = false;
      let isMistake = false;
      let notebookWords = [];
      if (user) {
        isFavorited = Boolean(allResults[3]?.data);
        isMistake = Boolean(allResults[4]?.data);
        if (!skipNb && allResults[5]) {
          notebookWords = (allResults[5].data || []).map((r) => r.word);
        }
      }

      return {
        ...corePayload,
        notebook_words: notebookWords,
        is_favorited: isFavorited,
        is_mistake: isMistake,
      };
    }

    // 3. 查词与词形还原
    if (path === "/api/lookup" && method === "GET") {
      const word = params.get("word") || "";
      const skipNb = params.get("skip_nb") === "1";
      const candidates = normalizeCandidates(word);
      const rawKey = candidates[0] || "";
      const user = skipNb ? null : await getCurrentUser(false);

      let found = undefined;
      if (rawKey && _lookupMemCache.has(rawKey)) {
        found = _lookupMemCache.get(rawKey);
      }

      let nb = null;
      if (found === undefined) {
        const [wordRes, nbRes] = await Promise.all([
          lookupMatchedWord(candidates),
          user && candidates.length
            ? client
                .from("notebook_items")
                .select("id, word, review_stage, next_review_at")
                .eq("user_id", user.id)
                .in("word", candidates)
            : Promise.resolve(null),
        ]);
        found = wordRes || null;
        if (rawKey) _lookupMemCache.set(rawKey, found);
        if (found && found.word) _lookupMemCache.set(found.word, found);

        if (nbRes && !nbRes.error && nbRes.data && nbRes.data.length) {
          const targetKey = found ? found.word : rawKey;
          nb = nbRes.data.find((x) => x.word === targetKey) || nbRes.data[0];
        }
      } else if (user && (found ? found.word : rawKey)) {
        const lookupKey = found ? found.word : rawKey;
        const nbRes = await client
          .from("notebook_items")
          .select("id, review_stage, next_review_at")
          .eq("user_id", user.id)
          .eq("word", lookupKey)
          .maybeSingle();
        if (!nbRes.error) nb = nbRes.data;
      }

      const lookupKey = found ? found.word : rawKey;
      if (found) {
        return {
          found: true,
          word: found.word,
          word_id: found.id,
          phonetic: found.phonetic,
          pos: found.pos,
          meaning: found.meaning,
          uncommon_meaning: found.uncommon_meaning,
          freq_years: found.freq_years,
          example_en: found.example_en,
          example_cn: found.example_cn,
          in_notebook: Boolean(nb),
          notebook_id: nb ? nb.id : null,
        };
      }
      return {
        found: false,
        word: lookupKey,
        word_id: null,
        phonetic: "",
        pos: "",
        meaning: "词库暂未收录（可直接加入生词本并补充释义）",
        uncommon_meaning: "",
        freq_years: "",
        example_en: "",
        example_cn: "",
        in_notebook: Boolean(nb),
        notebook_id: nb ? nb.id : null,
      };
    }

    // 4. 生词本（需登录）
    if (path === "/api/notebook" && method === "GET") {
      const user = await getCurrentUser(true);
      const source = params.get("source") || "";
      const allRes = assertOk(
        await client
          .from("notebook_items")
          .select(NOTEBOOK_COLS)
          .eq("user_id", user.id)
          .order("next_review_at", { ascending: true })
          .order("id", { ascending: false }),
        "读取生词本失败"
      );
      const allRows = allRes.data || [];
      const nowMs = Date.now();
      let readingCount = 0;
      let vocabCount = 0;
      let dueCount = 0;
      const mappedAll = allRows.map((r) => {
        if (r.source === "reading") readingCount += 1;
        else if (r.source === "vocab") vocabCount += 1;
        const item = rowToNotebookDict(r, nowMs);
        if (item.is_due) dueCount += 1;
        return item;
      });
      const filtered =
        source === "reading" || source === "vocab"
          ? mappedAll.filter((r) => r.source === source)
          : mappedAll;

      return {
        reading_count: readingCount,
        vocab_count: vocabCount,
        due_count: dueCount,
        total_notebook: mappedAll.length,
        items: filtered,
        all_items: mappedAll,
      };
    }

    if (path === "/api/notebook" && method === "POST") {
      const user = await getCurrentUser(true);
      const body = parseJsonBody(options);
      const hasInlineMeta =
        Boolean(String(body.meaning || "").trim()) &&
        (Boolean(body.skip_word_lookup) || body.source === "vocab" || Boolean(body.word_id));

      let matched = null;
      if (!hasInlineMeta) {
        const candidates = normalizeCandidates(body.word);
        matched = await lookupMatchedWord(candidates);
      }

      const key = matched ? matched.word : String(body.word || "").trim().toLowerCase();
      const nowMs = Date.now();
      const ts = nowIso();

      const payload = {
        user_id: user.id,
        word: key,
        word_id: body.word_id ?? (matched ? matched.id : null),
        source: body.source || "vocab",
        phonetic: String(body.phonetic || "").trim() || (matched ? matched.phonetic : ""),
        pos: String(body.pos || "").trim() || (matched ? matched.pos : ""),
        meaning:
          String(body.meaning || "").trim() ||
          (matched ? matched.meaning : "") ||
          "待补充释义",
        uncommon_meaning:
          String(body.uncommon_meaning || "").trim() ||
          (matched ? matched.uncommon_meaning : ""),
        context_sentence:
          String(body.context_sentence || "").trim() ||
          (matched ? matched.example_en : ""),
        source_passage: String(body.source_passage || "").trim(),
        feynman_note: String(body.feynman_note || "").trim(),
        review_stage: 0,
        next_review_at: ts,
        last_reviewed_at: null,
        created_at: ts,
      };

      const insertRes = await client
        .from("notebook_items")
        .insert(payload)
        .select(NOTEBOOK_COLS)
        .single();

      if (insertRes.error) {
        if (insertRes.error.code === "23505" || /duplicate|unique/i.test(insertRes.error.message || "")) {
          const existingRes = assertOk(
            await client
              .from("notebook_items")
              .select(NOTEBOOK_COLS)
              .eq("user_id", user.id)
              .eq("word", key)
              .maybeSingle(),
            "检查生词本失败"
          );
          if (existingRes.data) {
            return {
              created: false,
              item: rowToNotebookDict(existingRes.data, nowMs),
            };
          }
        }
        throw new Error(insertRes.error.message || "加入生词本失败");
      }

      return {
        created: true,
        item: rowToNotebookDict(insertRes.data, nowMs),
      };
    }

    const nbIdMatch = path.match(/^\/api\/notebook\/(\d+)$/);
    if (nbIdMatch && method === "PATCH") {
      const user = await getCurrentUser(true);
      const itemId = Number(nbIdMatch[1]);
      const body = parseJsonBody(options);
      const updates = {};
      if (body.feynman_note !== undefined && body.feynman_note !== null) {
        updates.feynman_note = String(body.feynman_note).trim();
      }
      if (body.uncommon_meaning !== undefined && body.uncommon_meaning !== null) {
        updates.uncommon_meaning = String(body.uncommon_meaning).trim();
      }
      if (body.meaning !== undefined && body.meaning !== null) {
        updates.meaning = String(body.meaning).trim();
      }
      const res = assertOk(
        await client
          .from("notebook_items")
          .update(updates)
          .eq("id", itemId)
          .eq("user_id", user.id)
          .select(NOTEBOOK_COLS)
          .single(),
        "更新生词记录失败"
      );
      return { item: rowToNotebookDict(res.data, Date.now()) };
    }

    if (nbIdMatch && method === "DELETE") {
      const user = await getCurrentUser(true);
      const itemId = Number(nbIdMatch[1]);
      assertOk(
        await client
          .from("notebook_items")
          .delete()
          .eq("id", itemId)
          .eq("user_id", user.id),
        "删除生词记录失败"
      );
      return { deleted: true, id: itemId };
    }

    // 5. 费曼到期复习
    if (path === "/api/reviews/due" && method === "GET") {
      const user = await getCurrentUser(true);
      const ts = nowIso();
      const nowMs = Date.now();
      const [dueRes, countRes] = await Promise.all([
        client
          .from("notebook_items")
          .select(NOTEBOOK_COLS)
          .eq("user_id", user.id)
          .lte("next_review_at", ts)
          .order("next_review_at", { ascending: true })
          .order("id", { ascending: true }),
        client
          .from("notebook_items")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
      ]);
      assertOk(dueRes, "读取到期复习失败");
      assertOk(countRes, "统计生词总数失败");
      return {
        due_count: (dueRes.data || []).length,
        total_notebook: countRes.count || 0,
        intervals: REVIEW_INTERVALS,
        items: (dueRes.data || []).map((r) => rowToNotebookDict(r, nowMs)),
      };
    }

    const reviewMatch = path.match(/^\/api\/reviews\/(\d+)$/);
    if (reviewMatch && method === "POST") {
      const user = await getCurrentUser(true);
      const itemId = Number(reviewMatch[1]);
      const body = parseJsonBody(options);

      let currentStage;
      let fallbackNote = "";
      if (body.current_stage !== undefined && body.current_stage !== null) {
        currentStage = Number(body.current_stage || 0);
      } else {
        const rowRes = assertOk(
          await client
            .from("notebook_items")
            .select("review_stage, feynman_note")
            .eq("id", itemId)
            .eq("user_id", user.id)
            .maybeSingle(),
          "读取生词记录失败"
        );
        if (!rowRes.data) throw new Error("生词记录不存在");
        currentStage = Number(rowRes.data.review_stage || 0);
        fallbackNote = rowRes.data.feynman_note || "";
      }

      const isPass = body.result === "pass";
      const days = isPass
        ? REVIEW_INTERVALS[Math.min(currentStage, REVIEW_INTERVALS.length - 1)]
        : REVIEW_INTERVALS[0];
      const nextStage = isPass
        ? Math.min(currentStage + 1, REVIEW_INTERVALS.length - 1)
        : 0;
      const nowDt = new Date();
      const nowStr = nowDt.toISOString().replace(/\.\d{3}Z$/, "Z");
      const nextReviewAt = new Date(nowDt.getTime() + days * 86400 * 1000)
        .toISOString()
        .replace(/\.\d{3}Z$/, "Z");
      const hasNote = body.feynman_note !== undefined && body.feynman_note !== null;
      const note = hasNote ? String(body.feynman_note).trim() : fallbackNote;

      const updateFields = {
        review_stage: nextStage,
        next_review_at: nextReviewAt,
        last_reviewed_at: nowStr,
      };
      if (hasNote) updateFields.feynman_note = note;

      const [updatedRes, logRes] = await Promise.all([
        client
          .from("notebook_items")
          .update(updateFields)
          .eq("id", itemId)
          .eq("user_id", user.id)
          .select(NOTEBOOK_COLS)
          .single(),
        client.from("feynman_review_logs").insert({
          user_id: user.id,
          notebook_item_id: itemId,
          result: isPass ? "pass" : "forget",
          stage_before: currentStage,
          stage_after: nextStage,
          scheduled_days: days,
          feynman_note: note || "",
          reviewed_at: nowStr,
        }),
      ]);

      assertOk(updatedRes, "提交复习结果失败");
      if (logRes && logRes.error) {
        console.warn("写入费曼复习流水失败:", logRes.error.message);
      }

      return {
        scheduled_days: days,
        item: rowToNotebookDict(updatedRes.data, nowDt.getTime()),
      };
    }

    // 6. 练习配额
    if (path === "/api/quotas" && method === "GET") {
      const user = await getCurrentUser(true);
      const curDate = todayStr();
      const rows = await ensureDefaultQuotas(user.id);
      const expiredMods = rows
        .filter((r) => r.today_target !== null && r.today_date !== curDate)
        .map((r) => r.module);

      if (expiredMods.length) {
        await client
          .from("practice_quotas")
          .update({ today_target: null, today_date: null, updated_at: nowIso() })
          .eq("user_id", user.id)
          .in("module", expiredMods);
      }

      const result = {};
      for (const r of rows) {
        const resolved = formatQuotaRow(r, curDate);
        result[resolved.module] = resolved;
      }
      return { today_date: curDate, quotas: result };
    }

    const quotaMatch = path.match(/^\/api\/quotas\/([a-z_]+)$/);
    if (quotaMatch && method === "PUT") {
      const user = await getCurrentUser(true);
      const mod = quotaMatch[1];
      if (!DEFAULT_QUOTAS[mod]) {
        throw new Error("无效的配额模块");
      }
      const body = parseJsonBody(options);
      const curDate = todayStr();
      const ts = nowIso();

      const upsertPayload = {
        user_id: user.id,
        module: mod,
        default_long_term: DEFAULT_QUOTAS[mod],
        updated_at: ts,
      };
      if (body.mode === "today") {
        upsertPayload.today_target = Number(body.target);
        upsertPayload.today_date = curDate;
      } else if (body.mode === "long_term") {
        upsertPayload.long_term_target = Number(body.target);
      } else if (body.mode === "clear_today") {
        upsertPayload.today_target = null;
        upsertPayload.today_date = null;
      }

      const updatedRes = assertOk(
        await client
          .from("practice_quotas")
          .upsert(upsertPayload, { onConflict: "user_id,module" })
          .select(QUOTA_COLS)
          .single(),
        "更新配额失败"
      );
      return {
        today_date: curDate,
        quota: formatQuotaRow(updatedRes.data, curDate),
      };
    }

    // 7. 阅读错题集与收藏夹
    if (path === "/api/reading/mistakes" && method === "GET") {
      const user = await getCurrentUser(true);
      const res = assertOk(
        await client
          .from("reading_mistakes")
          .select(
            "passage_id, wrong_q_nums, wrong_count, wrong_at, passages(title, year, exam_date, exam_type, label, category, avg_score, difficulty_stars)"
          )
          .eq("user_id", user.id)
          .order("wrong_at", { ascending: false })
          .order("id", { ascending: false }),
        "读取阅读错题集失败"
      );

      const groupsMap = new Map();
      const rows = res.data || [];
      for (const r of rows) {
        const p = r.passages || {};
        const item = enrichPassage({
          passage_id: r.passage_id,
          wrong_q_nums: Array.isArray(r.wrong_q_nums)
            ? r.wrong_q_nums.join(",")
            : String(r.wrong_q_nums || ""),
          wrong_count: r.wrong_count,
          wrong_at: formatLocalDatetime(r.wrong_at),
          title: p.title,
          year: p.year,
          exam_date: p.exam_date,
          exam_type: p.exam_type,
          label: p.label,
          category: p.category,
          avg_score: p.avg_score,
          difficulty_stars: p.difficulty_stars,
        });
        const cat = item.category || "综合阅读";
        if (!groupsMap.has(cat)) groupsMap.set(cat, []);
        groupsMap.get(cat).push(item);
      }
      const groups = Array.from(groupsMap.entries()).map(([category, items]) => ({
        category,
        count: items.length,
        items,
      }));
      return { total: rows.length, groups };
    }

    if (path === "/api/reading/mistakes" && method === "POST") {
      const user = await getCurrentUser(true);
      const body = parseJsonBody(options);
      const passageId = Number(body.passage_id);
      const wrongQNums = Array.isArray(body.wrong_q_nums)
        ? body.wrong_q_nums.map((n) => Number(n))
        : [];
      const ts = nowIso();
      assertOk(
        await client.from("reading_mistakes").upsert(
          {
            user_id: user.id,
            passage_id: passageId,
            wrong_q_nums: wrongQNums,
            wrong_count: Math.max(1, wrongQNums.length),
            wrong_at: ts,
          },
          { onConflict: "user_id,passage_id" }
        ),
        "保存阅读错题失败"
      );
      return { saved: true, passage_id: passageId, wrong_at: formatLocalDatetime(ts) };
    }

    const rmMatch = path.match(/^\/api\/reading\/mistakes\/(\d+)$/);
    if (rmMatch && method === "DELETE") {
      const user = await getCurrentUser(true);
      const passageId = Number(rmMatch[1]);
      assertOk(
        await client
          .from("reading_mistakes")
          .delete()
          .eq("user_id", user.id)
          .eq("passage_id", passageId),
        "移除阅读错题失败"
      );
      return { deleted: true, passage_id: passageId };
    }

    if (path === "/api/reading/favorites" && method === "GET") {
      const user = await getCurrentUser(true);
      const res = assertOk(
        await client
          .from("reading_favorites")
          .select(
            "passage_id, favorited_at, passages(title, year, exam_date, exam_type, label, category, avg_score, difficulty_stars)"
          )
          .eq("user_id", user.id)
          .order("favorited_at", { ascending: false })
          .order("id", { ascending: false }),
        "读取阅读收藏夹失败"
      );
      const items = (res.data || []).map((r) => {
        const p = r.passages || {};
        return enrichPassage({
          passage_id: r.passage_id,
          favorited_at: formatLocalDatetime(r.favorited_at),
          title: p.title,
          year: p.year,
          exam_date: p.exam_date,
          exam_type: p.exam_type,
          label: p.label,
          category: p.category,
          avg_score: p.avg_score,
          difficulty_stars: p.difficulty_stars,
        });
      });
      return { total: items.length, items };
    }

    const rfMatch = path.match(/^\/api\/reading\/favorites\/(\d+)$/);
    if (rfMatch && method === "POST") {
      const user = await getCurrentUser(true);
      const passageId = Number(rfMatch[1]);
      const ts = nowIso();
      assertOk(
        await client.from("reading_favorites").upsert(
          {
            user_id: user.id,
            passage_id: passageId,
            favorited_at: ts,
          },
          { onConflict: "user_id,passage_id" }
        ),
        "收藏阅读失败"
      );
      return { favorited: true, passage_id: passageId, favorited_at: formatLocalDatetime(ts) };
    }

    if (rfMatch && method === "DELETE") {
      const user = await getCurrentUser(true);
      const passageId = Number(rfMatch[1]);
      assertOk(
        await client
          .from("reading_favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("passage_id", passageId),
        "取消收藏失败"
      );
      return { favorited: false, passage_id: passageId };
    }

    // 8. 语法错题集
    if (path === "/api/grammar/mistakes" && method === "GET") {
      const user = await getCurrentUser(true);
      const res = assertOk(
        await client
          .from("grammar_mistakes")
          .select("question_id, category, error_reason, wrong_at")
          .eq("user_id", user.id)
          .order("wrong_at", { ascending: false })
          .order("id", { ascending: false }),
        "读取语法错题集失败"
      );
      const rows = res.data || [];
      const catCounts = { component: 0, tense: 0, collocation: 0 };
      const grouped = { component: {}, tense: {}, collocation: {} };

      for (const r of rows) {
        const cat = r.category || "component";
        if (!grouped[cat]) {
          grouped[cat] = {};
          catCounts[cat] = 0;
        }
        catCounts[cat] += 1;
        const reason = r.error_reason;
        if (!grouped[cat][reason]) grouped[cat][reason] = [];
        grouped[cat][reason].push({
          ...r,
          wrong_at: formatLocalDatetime(r.wrong_at),
        });
      }

      const byCategory = {};
      for (const [cat, reasonMap] of Object.entries(grouped)) {
        byCategory[cat] = Object.entries(reasonMap).map(([error_reason, items]) => ({
          error_reason,
          count: items.length,
          items,
        }));
      }

      return {
        total: rows.length,
        category_counts: catCounts,
        by_category: byCategory,
      };
    }

    if (path === "/api/grammar/mistakes" && method === "POST") {
      const user = await getCurrentUser(true);
      const body = parseJsonBody(options);
      const qid = String(body.question_id || "").trim();
      const reason = String(body.error_reason || "").trim();
      const ts = nowIso();
      assertOk(
        await client.from("grammar_mistakes").upsert(
          {
            user_id: user.id,
            question_id: qid,
            category: body.category,
            error_reason: reason,
            wrong_at: ts,
          },
          { onConflict: "user_id,question_id" }
        ),
        "保存语法错题失败"
      );
      return {
        saved: true,
        question_id: qid,
        category: body.category,
        error_reason: reason,
        wrong_at: formatLocalDatetime(ts),
      };
    }

    const gmMatch = path.match(/^\/api\/grammar\/mistakes\/(.+)$/);
    if (gmMatch && method === "DELETE") {
      const user = await getCurrentUser(true);
      const qid = decodeURIComponent(gmMatch[1]);
      assertOk(
        await client
          .from("grammar_mistakes")
          .delete()
          .eq("user_id", user.id)
          .eq("question_id", qid),
        "移除语法错题失败"
      );
      return { deleted: true, question_id: qid };
    }

    throw new Error(`未实现的接口路由: ${method} ${path}`);
  }

  function getCachedGrammarQuestions() {
    const cached = appCache.get("pub:grammar_questions");
    if (Array.isArray(cached) && cached.length) return cached;
    return window.GRAMMAR_QUESTIONS || [];
  }

  let _grammarLoadPromise = null;
  async function loadCloudGrammarQuestions(options = {}) {
    if (_grammarLoadPromise && !options.force) return _grammarLoadPromise;
    _grammarLoadPromise = (async () => {
      try {
        const client = getClient();
        const cached = appCache.get("pub:grammar_questions");
        if (!options.force && Array.isArray(cached) && cached.length) {
          const headRes = await client
            .from("grammar_questions")
            .select("id", { count: "exact", head: true });
          if (!headRes.error && headRes.count === cached.length) {
            return cached;
          }
        }

        const allRows = [];
        const pageSize = 500;
        let offset = 0;
        while (true) {
          const res = await client
            .from("grammar_questions")
            .select(GRAMMAR_COLS)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (res.error) throw res.error;
          const batch = res.data || [];
          allRows.push(...batch);
          if (batch.length < pageSize) break;
          offset += pageSize;
        }
        if (!allRows.length) return getCachedGrammarQuestions();
        const mapped = allRows.map((row) => ({
          id: row.id,
          category: row.category,
          subtopic: row.subtopic,
          tag: row.tag,
          defaultReason: row.default_reason,
          sentence: row.sentence,
          focusText: row.focus_text,
          intent: row.intent,
          point: row.point,
          meaning: row.meaning,
          subQuestions: row.sub_questions || [],
          sourceYear: row.source_year,
        }));
        appCache.set("pub:grammar_questions", mapped, { persist: true });
        return mapped;
      } catch (err) {
        console.warn("云端语法题库拉取失败，回退本地数据:", err);
        return getCachedGrammarQuestions();
      } finally {
        _grammarLoadPromise = null;
      }
    })();
    return _grammarLoadPromise;
  }

  window.appCache = appCache;
  window.supabaseAuth = {
    getClient,
    getCachedUser() {
      return _cachedUser;
    },
    getCachedSession() {
      return _cachedSession;
    },
    async getSession() {
      const session = await initSessionOnce();
      return session;
    },
    async signIn(email, password) {
      const { data, error } = await getClient().auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      if (data?.session) setCachedSession(data.session);
      return data;
    },
    async signUp(email, password) {
      const { data, error } = await getClient().auth.signUp({
        email,
        password,
      });
      if (error) throw error;
      if (data?.session) setCachedSession(data.session);
      return data;
    },
    async resendSignUpCode(email) {
      const { data, error } = await getClient().auth.resend({
        type: "signup",
        email,
      });
      if (error) throw error;
      return data;
    },
    async verifySignUpOtp(email, token) {
      const { data, error } = await getClient().auth.verifyOtp({
        email,
        token,
        type: "signup",
      });
      if (error) throw error;
      if (data?.session) setCachedSession(data.session);
      return data;
    },
    async signOut() {
      const prevUid = _cachedUser?.id || null;
      if (window.supabaseClient?.hasConfig?.()) {
        const { error } = await getClient().auth.signOut();
        if (error) throw error;
      }
      setCachedSession(null);
      if (prevUid) appCache.clearUser(prevUid);
    },
    resetConnection() {
      if (_authSubscription && typeof _authSubscription.unsubscribe === "function") {
        try {
          _authSubscription.unsubscribe();
        } catch {
          // ignore
        }
      }
      _authSubscription = null;
      _client = null;
      _cachedSession = null;
      _cachedUser = null;
      _sessionReady = false;
      _sessionInitPromise = null;
      _grammarLoadPromise = null;
      _inflightGets.clear();
      appCache.clearAll();
      window.supabaseClient?.resetClient?.();
    },
    onAuthStateChange(callback) {
      const res = getClient().auth.onAuthStateChange((event, session) => {
        setCachedSession(session);
        if (typeof callback === "function") callback(event, session);
      });
      return res?.data?.subscription || null;
    },
  };

  window.supabaseApiFetch = supabaseApiFetch;
  window.loadCloudGrammarQuestions = loadCloudGrammarQuestions;
  window.getCachedGrammarQuestions = getCachedGrammarQuestions;
})();
