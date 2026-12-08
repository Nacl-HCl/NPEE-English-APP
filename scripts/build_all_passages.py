#!/usr/bin/env python3
"""
考研英语阅读理解真题批量抓取、OCR 清洗、LLM 精校与断点续传落盘脚本

数据源：GitHub `exam-data/structured-kaoyan-english` (`main` 分支，1998–2025 共 44 套真题)
输出目标：`data_seed/passages_full.json`（自动排除 `data_seed/passages_batch1.json` 已有 20 篇，并支持断点续传）
校验红线：每篇生成后即时调用 `scripts/validate_data.py` 的校验逻辑，不通过则自动修正并最多重试 3 次。
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import validate_data  # noqa: E402

RAW_GITHUB_BASE = (
    "https://raw.githubusercontent.com/exam-data/structured-kaoyan-english/main"
)

ALL_EXAM_SLUGS: list[str] = [str(y) for y in range(1998, 2010)] + [
    f"{y}-{k}" for y in range(2010, 2026) for k in (1, 2)
]

# 历年全国硕士研究生招生考试初试日期（与 passages_batch1.json 严格一致）
EXAM_DATES: dict[int, str] = {
    1998: "1998-01-17",
    1999: "1999-01-16",
    2000: "2000-01-15",
    2001: "2001-01-13",
    2002: "2002-01-26",
    2003: "2003-01-18",
    2004: "2004-01-10",
    2005: "2005-01-22",
    2006: "2006-01-14",
    2007: "2007-01-20",
    2008: "2008-01-19",
    2009: "2009-01-10",
    2010: "2010-01-09",
    2011: "2011-01-15",
    2012: "2012-01-07",
    2013: "2013-01-05",
    2014: "2014-01-04",
    2015: "2014-12-27",
    2016: "2015-12-26",
    2017: "2016-12-24",
    2018: "2017-12-23",
    2019: "2018-12-22",
    2020: "2019-12-21",
    2021: "2020-12-26",
    2022: "2021-12-25",
    2023: "2022-12-24",
    2024: "2023-12-23",
    2025: "2024-12-21",
}

CATEGORY_DESCRIPTIONS: dict[str, dict[str, str]] = {
    "english_1": {
        "文化艺术": "新闻出版 · 文学艺术评论 · 文化历史传承",
        "社会伦理": "公共健康 · 审美伦理 · 社会心理与风尚",
        "科技科普": "前沿科学 · 数字技术 · 自然生态探索",
        "经济商业": "宏观经济 · 企业治理 · 产业变革与市场",
        "政治法律": "司法判例 · 公共政策 · 知识产权与监管",
    },
    "english_2": {
        "教育与职场": "职业技能 · 家庭与高等教育 · 就业趋势",
        "商业与经济": "商业模式 · 绿色产业 · 消费市场与竞争",
        "社会与心理": "行为心理 · 社会民生 · 人际关系与福利",
        "科技与生活": "互联网平台 · 智能应用 · 数字生活转型",
    },
}

CROSS_EXAM_CATEGORY_MAP: dict[str, dict[str, str]] = {
    "english_1": {
        "商业与经济": "经济商业",
        "科技与生活": "科技科普",
        "社会与心理": "社会伦理",
        "教育与职场": "社会伦理",
    },
    "english_2": {
        "经济商业": "商业与经济",
        "科技科普": "科技与生活",
        "社会伦理": "社会与心理",
        "文化艺术": "社会与心理",
        "政治法律": "商业与经济",
    },
}

ANSWER_INDEX_MAP = {"A": 0, "B": 1, "C": 2, "D": 3}

STOP_WORDS = {
    "the", "and", "that", "have", "for", "not", "with", "you", "this", "but",
    "his", "from", "they", "say", "her", "she", "will", "one", "all", "would",
    "there", "their", "what", "out", "about", "who", "get", "which", "when",
    "make", "can", "like", "time", "just", "him", "know", "take", "into",
    "year", "your", "good", "some", "could", "them", "see", "other", "than",
    "then", "now", "look", "only", "come", "its", "over", "think", "also",
    "back", "after", "use", "two", "how", "our", "work", "first", "well",
    "way", "even", "new", "want", "because", "any", "these", "give", "day",
    "most", "very", "been", "were", "was", "are", "has", "had", "did", "does",
    "more", "much", "many", "such", "being", "where", "while", "those", "here",
    "both", "each", "should", "must", "might", "between", "through", "before",
    "under", "around", "without", "within", "during", "however", "though",
}

LIGATURE_TRANS = str.maketrans(
    {
        "ﬁ": "fi",
        "ﬂ": "fl",
        "ﬀ": "ff",
        "ﬃ": "ffi",
        "ﬄ": "ffl",
        "\u00a0": " ",
        "\u3000": " ",
        "\u200b": "",
        "\u200c": "",
        "\u200d": "",
        "\ufeff": "",
        "\u00ad": "",
    }
)

RE_PUNCT_SPACE = re.compile(r"([,;:\?\!])([A-Za-z])")
RE_PERIOD_SPACE = re.compile(r"([a-z]{2,})\.([A-Z][a-z]{2,})")
RE_MULTI_SPACE = re.compile(r"[ \t\r\n]+")
RE_QNUM_PREFIX = re.compile(r"^\s*\d+\.\s*")
RE_JSON_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


@dataclass(frozen=True)
class RawQuestion:
    q_num: int
    stem: str
    options: list[str]
    answer: int
    ref_explanation: str


@dataclass(frozen=True)
class RawPassage:
    slug: str
    exam_type: str
    year: int
    exam_date: str
    label: str
    paragraphs: list[str]
    questions: list[RawQuestion]

    @property
    def key(self) -> tuple[str, int, str]:
        return (self.exam_type, self.year, self.label)


def configure_console_encoding() -> None:
    """Ensure UTF-8 output on Windows consoles without failing on restricted streams."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def clean_ocr_text(text: str) -> str:
    """Clean common OCR ligatures, invisible chars, spacing glitches, and stray newlines."""
    if not text:
        return ""
    cleaned = text.translate(LIGATURE_TRANS)
    cleaned = RE_MULTI_SPACE.sub(" ", cleaned).strip()
    cleaned = RE_PUNCT_SPACE.sub(r"\1 \2", cleaned)
    cleaned = RE_PERIOD_SPACE.sub(r"\1. \2", cleaned)
    cleaned = re.sub(r"\s+([,.;:?!])", r"\1", cleaned)
    return cleaned.strip()


def normalize_label(raw_title: str | None, idx: int) -> str:
    """Normalize upstream group title ('Passage 1' / None) to 'Text 1'..'Text 5'."""
    if raw_title and raw_title.strip():
        t = raw_title.strip()
        m = re.match(r"^(?:Text|Passage)\s*(\d+)$", t, re.IGNORECASE)
        if m:
            return f"Text {int(m.group(1))}"
        return t
    return f"Text {idx + 1}"


def parse_exam_meta(slug: str, data: dict[str, Any]) -> tuple[str, int]:
    """Resolve exam_type ('english_1'|'english_2') and integer year from slug/metadata."""
    if "-" in slug:
        year_str, paper_str = slug.split("-", 1)
        year = int(year_str)
        exam_type = "english_2" if paper_str == "2" else "english_1"
        return exam_type, year
    year = int(data.get("year") or slug)
    exam_name = str(data.get("exam") or "")
    exam_type = "english_2" if "二" in exam_name else "english_1"
    return exam_type, year


def is_reading_part_a_section(title: str) -> bool:
    """Identify Reading Comprehension Part A across 1998-2025 section naming variants."""
    low = title.lower()
    if "reading" not in low:
        return False
    if "part b" in low or "part c" in low:
        return False
    return True


def format_stem(q_num: int, raw_stem: str) -> str:
    """Ensure question stem has a single '{q_num}. ' prefix after OCR cleanup."""
    cleaned = clean_ocr_text(raw_stem)
    cleaned = RE_QNUM_PREFIX.sub("", cleaned).strip()
    return f"{q_num}. {cleaned}"


def clean_option_text(opt: str) -> str:
    """Strip any accidental A/B/C/D prefix and normalize whitespace."""
    cleaned = clean_ocr_text(opt)
    return validate_data.OPTION_PREFIX_RE.sub("", cleaned).strip()


class VocabIndex:
    """In-memory index over data_seed/words_5500.json for candidate lookup and meaning fallback."""

    def __init__(self, words_path: Path) -> None:
        self.entries: dict[str, dict[str, Any]] = {}
        if not words_path.exists():
            return
        raw = json.loads(words_path.read_text(encoding="utf-8"))
        items = raw.get("words", []) if isinstance(raw, dict) else raw
        for item in items:
            if isinstance(item, dict) and isinstance(item.get("word"), str):
                w = item["word"].strip().lower()
                if w:
                    self.entries[w] = item

    def lookup_lemma(self, token: str) -> str | None:
        """Map an English surface token to a matching lowercase lemma in words_5500."""
        low = token.lower()
        if low in self.entries:
            return low
        if "-" in low:
            for part in low.split("-"):
                if len(part) >= 4 and part in self.entries:
                    return part

        candidates: list[str] = []
        if low.endswith("ies") and len(low) > 4:
            candidates.append(low[:-3] + "y")
        if low.endswith("ied") and len(low) > 4:
            candidates.append(low[:-3] + "y")
        if low.endswith("es") and len(low) > 3:
            candidates.append(low[:-2])
            candidates.append(low[:-1])
        if low.endswith("s") and len(low) > 3 and not low.endswith("ss"):
            candidates.append(low[:-1])
        if low.endswith("ed") and len(low) > 4:
            candidates.append(low[:-2])
            candidates.append(low[:-1])
            if len(low) > 5 and low[-3] == low[-4]:
                candidates.append(low[:-3])
        if low.endswith("ing") and len(low) > 5:
            candidates.append(low[:-3])
            candidates.append(low[:-3] + "e")
            if len(low) > 6 and low[-4] == low[-5]:
                candidates.append(low[:-4])
        if low.endswith("er") and len(low) > 4:
            candidates.append(low[:-2])
            candidates.append(low[:-1])
        if low.endswith("est") and len(low) > 5:
            candidates.append(low[:-3])
            candidates.append(low[:-2])
        if low.endswith("ly") and len(low) > 4:
            candidates.append(low[:-2])
            if low.endswith("ily"):
                candidates.append(low[:-3] + "y")

        for cand in candidates:
            if cand in self.entries:
                return cand
        return None

    def find_candidates(
        self, paragraphs: list[str], max_words: int = 90
    ) -> list[tuple[str, str]]:
        """Extract prioritized 5500-word candidates appearing in the passage."""
        found: dict[str, dict[str, Any]] = {}
        for para in paragraphs:
            for m in validate_data.EN_TOKEN_RE.finditer(para):
                tok = m.group(0)
                if len(tok) < 4 or tok.lower() in STOP_WORDS:
                    continue
                lemma = self.lookup_lemma(tok)
                if lemma and lemma not in STOP_WORDS and lemma not in found:
                    found[lemma] = self.entries[lemma]

        diff_rank = {"core": 0, "advanced": 1, "high_freq": 2, "basic": 3}
        sorted_items = sorted(
            found.items(),
            key=lambda kv: (
                diff_rank.get(str(kv[1].get("difficulty_level", "core")), 4),
                -int(kv[1].get("freq_count", 0) or 0),
                kv[0],
            ),
        )
        result: list[tuple[str, str]] = []
        for lemma, info in sorted_items[:max_words]:
            meaning = str(info.get("meaning") or "").strip().replace("\n", " ")
            if len(meaning) > 36:
                meaning = meaning[:36].rstrip("；;，, ")
            result.append((lemma, meaning))
        return result


async def download_exam_json(
    client: httpx.AsyncClient,
    slug: str,
    dest_path: Path,
    sem: asyncio.Semaphore,
    retries: int = 3,
) -> None:
    """Download one exam JSON with retry and atomic write."""
    url = f"{RAW_GITHUB_BASE}/data/{slug}/{slug}.json"
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        last_err: Exception | None = None
        for attempt in range(retries):
            try:
                resp = await client.get(url)
                resp.raise_for_status()
                parsed = resp.json()
                if not isinstance(parsed, dict) or "sections" not in parsed:
                    raise ValueError(f"Unexpected JSON structure in {url}")
                tmp_path = dest_path.with_suffix(".json.tmp")
                tmp_path.write_text(
                    json.dumps(parsed, ensure_ascii=False, indent=2),
                    encoding="utf-8",
                )
                os.replace(tmp_path, dest_path)
                return
            except Exception as exc:
                last_err = exc
                if attempt < retries - 1:
                    await asyncio.sleep(1.2 * (2**attempt))
        raise RuntimeError(f"下载 {slug} 失败: {last_err}") from last_err


async def ensure_upstream_cache(cache_dir: Path) -> tuple[int, int]:
    """Ensure all 44 upstream exam JSON files exist in cache_dir, reusing existing files."""
    missing: list[tuple[str, Path]] = []
    for slug in ALL_EXAM_SLUGS:
        path = cache_dir / "data" / slug / f"{slug}.json"
        if not path.exists() or path.stat().st_size == 0:
            missing.append((slug, path))

    cached_count = len(ALL_EXAM_SLUGS) - len(missing)
    if not missing:
        return cached_count, 0

    print(
        f"[CACHE] 本地已有 {cached_count}/44 套缓存，正在从 GitHub 拉取剩余 {len(missing)} 套真题..."
    )
    sem = asyncio.Semaphore(8)
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        tasks = [
            download_exam_json(client, slug, path, sem) for slug, path in missing
        ]
        await asyncio.gather(*tasks)

    return cached_count, len(missing)


def extract_raw_passages(cache_dir: Path) -> list[RawPassage]:
    """Load and normalize all Reading Comprehension Part A passages from cached JSONs."""
    passages: list[RawPassage] = []
    ordered_slugs = sorted(
        ALL_EXAM_SLUGS,
        key=lambda s: (
            1 if s.endswith("-2") else 0,
            -int(s.split("-")[0]),
        ),
    )

    for slug in ordered_slugs:
        json_path = cache_dir / "data" / slug / f"{slug}.json"
        data = json.loads(json_path.read_text(encoding="utf-8"))
        exam_type, year = parse_exam_meta(slug, data)
        exam_date = EXAM_DATES[year]

        for sec in data.get("sections", []):
            sec_title = str(sec.get("title") or "")
            if not is_reading_part_a_section(sec_title):
                continue

            for idx, grp in enumerate(sec.get("groups", [])):
                label = normalize_label(grp.get("title"), idx)
                raw_paras = grp.get("passage") or []
                paragraphs = [
                    clean_ocr_text(p)
                    for p in raw_paras
                    if isinstance(p, str) and clean_ocr_text(p)
                ]
                if not paragraphs:
                    raise ValueError(f"{slug} {label}: passage paragraphs empty")

                raw_questions: list[RawQuestion] = []
                for q in grp.get("questions", []):
                    q_num = int(q["number"])
                    stem = format_stem(q_num, str(q.get("stem") or ""))
                    opts_dict = q.get("options") or {}
                    options = [
                        clean_option_text(str(opts_dict[k]))
                        for k in ("A", "B", "C", "D")
                    ]
                    ans_letter = str(q.get("answer") or "").strip().upper()
                    if ans_letter not in ANSWER_INDEX_MAP:
                        raise ValueError(
                            f"{slug} {label} Q{q_num}: invalid answer {ans_letter!r}"
                        )
                    ref_exp = clean_ocr_text(str(q.get("explanation") or ""))
                    raw_questions.append(
                        RawQuestion(
                            q_num=q_num,
                            stem=stem,
                            options=options,
                            answer=ANSWER_INDEX_MAP[ans_letter],
                            ref_explanation=ref_exp,
                        )
                    )

                passages.append(
                    RawPassage(
                        slug=slug,
                        exam_type=exam_type,
                        year=year,
                        exam_date=exam_date,
                        label=label,
                        paragraphs=paragraphs,
                        questions=raw_questions,
                    )
                )
    return passages


def load_passage_list(path: Path) -> list[dict[str, Any]]:
    """Read passages list from a JSON file (supports [...] or {'passages': [...]})."""
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8").strip()
    if not text:
        return []
    raw = json.loads(text)
    if isinstance(raw, dict) and isinstance(raw.get("passages"), list):
        return raw["passages"]
    if isinstance(raw, list):
        return raw
    raise ValueError(f"{path} 顶层必须为数组或 {{'passages': [...]}}")


def passage_key(p: dict[str, Any]) -> tuple[str, int, str]:
    return (str(p["exam_type"]), int(p["year"]), str(p["label"]).strip())


def atomic_write_json(path: Path, data: Any) -> None:
    """Atomically write JSON to disk using temp file + os.replace."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(path.suffix + ".tmp")
    tmp_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    os.replace(tmp_path, path)


def build_chat_completions_url(base_url: str) -> str:
    clean = base_url.strip().rstrip("/")
    if clean.endswith("/chat/completions"):
        return clean
    return f"{clean}/chat/completions"


def extract_json_payload(raw_text: str) -> dict[str, Any]:
    """Parse JSON object from LLM response, stripping optional markdown fences."""
    cleaned = RE_JSON_FENCE.sub("", raw_text.strip()).strip()
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        parsed = json.loads(cleaned[start : end + 1])
        if isinstance(parsed, dict):
            return parsed
    raise ValueError("LLM 返回内容不是合法 JSON 对象")


def build_prompts(
    raw: RawPassage,
    vocab_candidates: list[tuple[str, str]],
    previous_errors: list[str] | None = None,
) -> tuple[str, str]:
    """Construct system and user prompts for one reading comprehension passage."""
    cats = CATEGORY_DESCRIPTIONS[raw.exam_type]
    cat_lines = "\n".join(f'  - "{k}"：{v}' for k, v in cats.items())
    exam_label_cn = "考研英语（一）" if raw.exam_type == "english_1" else "考研英语（二）"

    system_prompt = (
        "你是资深考研英语教研专家与双语数据精校工程师。"
        "你必须严格输出单个合法 JSON 对象（不要输出任何 Markdown 代码块或额外解释文字），"
        "并保证所有字段满足严格的程序化校验红线。"
    )

    para_block = "\n".join(
        f"[Paragraph {i}] {p}" for i, p in enumerate(raw.paragraphs, start=1)
    )
    q_lines = []
    for q in raw.questions:
        ans_char = "ABCD"[q.answer]
        opts_str = " | ".join(f"{'ABCD'[i]}. {opt}" for i, opt in enumerate(q.options))
        ref_note = f" | 参考解析线索: {q.ref_explanation[:220]}" if q.ref_explanation else ""
        q_lines.append(
            f"- q_num={q.q_num}: {q.stem}\n  选项: {opts_str}\n  标准答案: {ans_char}{ref_note}"
        )
    q_block = "\n".join(q_lines)

    vocab_block = (
        ", ".join(f"{w}({m})" for w, m in vocab_candidates)
        if vocab_candidates
        else "（无预设词表命中，请自行选取考研核心高频词）"
    )

    retry_block = ""
    if previous_errors:
        err_text = "\n".join(f"  * {e}" for e in previous_errors[:12])
        retry_block = (
            "\n\n【重要：上一次生成未通过红线校验，请务必修正以下全部错误】\n"
            f"{err_text}\n"
        )

    user_prompt = f"""请为以下{exam_label_cn}真题（{raw.year} 年 {raw.label}）生成结构化精校 JSON。

【1. 合法分类与元数据要求】
- category 必须从以下 {raw.exam_type} 合法主题中**原样精确选择 1 个**：
{cat_lines}
- avg_score：单篇满分 10 分的考场预估平均得分，合理浮点数（通常在 4.0~7.2 之间，保留 1 位小数）。
- title：简洁准确的英文文章标题（不含引号，尽量概括文章主旨）。

【2. 逐句切分、OCR 纠错与译文要求】
- 严格按原文段落顺序（para_index 从 1 到 {len(raw.paragraphs)}），将每段自然拆分为完整英文句子（每段内 sent_index 从 1 递增）。
- text_en：保留原真题文意与用词，仅修复明显的 OCR 粘连/断词/错字/缺空格（如 "ofthe"->"of the"）；不要改写或删减句子。
- text_cn：地道、精准的学术中文译文，流畅自然，不可有英文未译或机翻腔。

【3. 双语高亮词 key_words 红线（极其重要）】
- 每句提取 1~3 个考研核心词汇（极短过渡句可为 0~1 个），优先从下方 5500 词候选列表中选取：
  5500词候选: {vocab_block}
- 每个 key_word 对象必须包含 4 个非空字符串字段：
  - "word": 全小写词原型（如 "commission", "rely"）。
  - "surface": **必须是单个英文单词或连字符词**，能够被正则 `[A-Za-z]+(?:-[A-Za-z]+)*` 完整匹配，且**逐字原样出现在该句 text_en 中**（严禁包含空格、短语、撇号 `'s` 或末尾标点）。
  - "cn_highlight": **必须逐字原样作为连续子串出现在该句 text_cn 中**（如 text_cn 写了“委托”，cn_highlight 就必须也是“委托”）。
  - "meaning": 该词在当前语境下的精炼中文释义（如属熟词僻义可标注“（熟词僻义）”）。

【4. 题目定位与解析要求】
- 为每道题输出一条记录到 question_analyses 数组，包含 `q_num`（整数）、`locate`、`explanation`：
  - "locate": 格式如 `"定位：第 X 段第 Y 句（原文关键句或短语摘录）"`。
  - "explanation": 结合定位句清晰说明正确选项为何对，并逐一排除其余三个干扰项（不照抄外部长篇套话）。

【输出 JSON Schema（严格按此键名）】
{{
  "title": "English Title Here",
  "category": "合法分类名",
  "avg_score": 5.8,
  "sentences": [
    {{
      "para_index": 1,
      "sent_index": 1,
      "text_en": "...",
      "text_cn": "...",
      "key_words": [
        {{"word": "...", "surface": "...", "cn_highlight": "...", "meaning": "..."}}
      ]
    }}
  ],
  "question_analyses": [
    {{"q_num": {raw.questions[0].q_num}, "locate": "定位：...", "explanation": "..."}}
  ]
}}

【原文段落】
{para_block}

【题目与标准答案】
{q_block}{retry_block}"""

    return system_prompt, user_prompt


async def call_llm_json(
    client: httpx.AsyncClient,
    url: str,
    api_key: str,
    model: str,
    temperature: float,
    system_prompt: str,
    user_prompt: str,
) -> dict[str, Any]:
    """Call OpenAI-compatible chat/completions endpoint and parse JSON object."""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    base_payload: dict[str, Any] = {
        "model": model,
        "temperature": temperature,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "response_format": {"type": "json_object"},
    }

    use_response_format = True
    last_err: Exception | None = None
    for attempt in range(4):
        payload = dict(base_payload)
        if not use_response_format:
            payload.pop("response_format", None)

        try:
            resp = await client.post(url, headers=headers, json=payload)
            if (
                resp.status_code == 400
                and use_response_format
                and "response_format" in resp.text.lower()
            ):
                use_response_format = False
                continue
            if resp.status_code in (429, 500, 502, 503, 504):
                raise httpx.HTTPStatusError(
                    f"HTTP {resp.status_code}: {resp.text[:200]}",
                    request=resp.request,
                    response=resp,
                )
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            return extract_json_payload(content)
        except (httpx.TimeoutException, httpx.TransportError, httpx.HTTPStatusError, ValueError) as exc:
            last_err = exc
            if attempt < 3:
                await asyncio.sleep(1.5 * (2**attempt))

    raise RuntimeError(f"LLM 请求失败: {last_err}") from last_err


def _repair_surface(surface: str, word_lemma: str, text_en: str) -> str | None:
    """Repair surface token so it is an exact substring and matches EN_TOKEN_RE."""
    tokens = [m.group(0) for m in validate_data.EN_TOKEN_RE.finditer(text_en)]
    if not tokens:
        return None
    token_by_lower = {t.lower(): t for t in tokens}

    s = surface.strip().strip("\"'“”‘’.,;:!?()[]")
    if s in text_en and s.lower() in token_by_lower:
        return s

    if s.lower() in token_by_lower:
        return token_by_lower[s.lower()]

    # Handle multi-word surface by selecting the longest matching token
    sub_tokens = [m.group(0) for m in validate_data.EN_TOKEN_RE.finditer(s)]
    for st in sorted(sub_tokens, key=len, reverse=True):
        if st.lower() in token_by_lower:
            return token_by_lower[st.lower()]

    if word_lemma and word_lemma.lower() in token_by_lower:
        return token_by_lower[word_lemma.lower()]

    # Prefix match fallback (e.g. lemma 'commission' -> 'commissioned')
    wl = word_lemma.lower().strip()
    if len(wl) >= 4:
        stem = wl[:-1] if wl.endswith(("e", "y")) else wl
        for t in tokens:
            if t.lower().startswith(stem):
                return t
    return None


def _repair_cn_highlight(cn_hl: str, text_cn: str) -> str | None:
    """Repair cn_highlight so it is an exact substring of text_cn."""
    hl = cn_hl.strip().strip("\"'“”‘’。，、；：（）() ")
    if not hl:
        return None
    if hl in text_cn:
        return hl
    # Remove spaces that LLM sometimes inserts in Chinese phrases
    no_space = hl.replace(" ", "")
    if no_space and no_space in text_cn:
        return no_space
    # Try trimming common trailing particles
    for suffix in ("的", "地", "得", "了", "着"):
        if hl.endswith(suffix) and len(hl) > 2:
            trimmed = hl[:-1]
            if trimmed in text_cn:
                return trimmed
    return None


def auto_repair_passage(
    raw: RawPassage, llm_data: dict[str, Any], vocab_index: VocabIndex
) -> dict[str, Any]:
    """Merge authoritative exam fields with LLM output and auto-repair minor format flaws."""
    valid_cats = validate_data.VALID_READING_CATEGORIES[raw.exam_type]
    cat = str(llm_data.get("category") or "").strip()
    if cat not in valid_cats:
        cat = CROSS_EXAM_CATEGORY_MAP.get(raw.exam_type, {}).get(cat, cat)
    if cat not in valid_cats:
        cat = sorted(valid_cats)[0]

    raw_score = llm_data.get("avg_score", 5.8)
    try:
        avg_score = round(min(10.0, max(0.0, float(raw_score))), 1)
    except (TypeError, ValueError):
        avg_score = 5.8

    title = clean_ocr_text(str(llm_data.get("title") or "")).strip("\"'“”")
    if not title:
        title = f"{raw.year} {raw.label}"

    # Repair sentences & key_words
    repaired_sentences: list[dict[str, Any]] = []
    para_sent_counters: dict[int, int] = {}
    seen_pos: set[tuple[int, int]] = set()

    for idx, s in enumerate(llm_data.get("sentences") or []):
        if not isinstance(s, dict):
            continue
        text_en = clean_ocr_text(str(s.get("text_en") or ""))
        text_cn = str(s.get("text_cn") or "").strip()
        if not text_en or not text_cn:
            continue

        try:
            para_i = max(1, int(s.get("para_index") or 1))
        except (TypeError, ValueError):
            para_i = 1

        try:
            sent_i = max(1, int(s.get("sent_index") or (idx + 1)))
        except (TypeError, ValueError):
            sent_i = para_sent_counters.get(para_i, 0) + 1

        if (para_i, sent_i) in seen_pos:
            sent_i = para_sent_counters.get(para_i, 0) + 1
        seen_pos.add((para_i, sent_i))
        para_sent_counters[para_i] = max(para_sent_counters.get(para_i, 0), sent_i)

        repaired_kws: list[dict[str, str]] = []
        seen_surfaces: set[str] = set()
        for kw in s.get("key_words") or []:
            if not isinstance(kw, dict):
                continue
            word_raw = str(kw.get("word") or "").strip().lower()
            surface_raw = str(kw.get("surface") or "").strip()
            surface = _repair_surface(surface_raw, word_raw, text_en)
            if not surface or surface.lower() in seen_surfaces:
                continue

            if not word_raw:
                mapped = vocab_index.lookup_lemma(surface)
                word_raw = mapped or surface.lower()
            else:
                # Keep lowercase single token
                m_word = validate_data.EN_TOKEN_RE.search(word_raw)
                word_raw = m_word.group(0).lower() if m_word else surface.lower()

            cn_hl = _repair_cn_highlight(str(kw.get("cn_highlight") or ""), text_cn)
            if not cn_hl:
                continue

            meaning = str(kw.get("meaning") or "").strip()
            if not meaning:
                entry = vocab_index.entries.get(word_raw)
                meaning = str(entry.get("meaning") or "") if entry else ""
            if not meaning:
                meaning = cn_hl

            seen_surfaces.add(surface.lower())
            repaired_kws.append(
                {
                    "word": word_raw,
                    "surface": surface,
                    "cn_highlight": cn_hl,
                    "meaning": meaning,
                }
            )
            if len(repaired_kws) >= 3:
                break

        repaired_sentences.append(
            {
                "para_index": para_i,
                "sent_index": sent_i,
                "text_en": text_en,
                "text_cn": text_cn,
                "key_words": repaired_kws,
            }
        )

    # Merge LLM locate & explanation onto authoritative upstream questions
    analysis_by_qnum: dict[int, dict[str, Any]] = {}
    for qa in llm_data.get("question_analyses") or []:
        if isinstance(qa, dict) and qa.get("q_num") is not None:
            try:
                analysis_by_qnum[int(qa["q_num"])] = qa
            except (TypeError, ValueError):
                pass

    # Backward fallback if LLM put questions array directly
    for q_fallback in llm_data.get("questions") or []:
        if isinstance(q_fallback, dict) and q_fallback.get("q_num") is not None:
            try:
                qn = int(q_fallback["q_num"])
                if qn not in analysis_by_qnum:
                    analysis_by_qnum[qn] = q_fallback
            except (TypeError, ValueError):
                pass

    repaired_questions: list[dict[str, Any]] = []
    for rq in raw.questions:
        qa = analysis_by_qnum.get(rq.q_num, {})
        locate = str(qa.get("locate") or "").strip()
        explanation = str(qa.get("explanation") or "").strip()
        repaired_questions.append(
            {
                "q_num": rq.q_num,
                "stem": rq.stem,
                "options": rq.options,
                "answer": rq.answer,
                "locate": locate,
                "explanation": explanation,
            }
        )

    return {
        "exam_type": raw.exam_type,
        "year": raw.year,
        "exam_date": raw.exam_date,
        "label": raw.label,
        "category": cat,
        "avg_score": avg_score,
        "title": title,
        "sentences": repaired_sentences,
        "questions": repaired_questions,
    }


def validate_single_passage(passage: dict[str, Any]) -> tuple[bool, list[str]]:
    """Validate one passage using scripts/validate_data.py directly."""
    fd, tmp_name = tempfile.mkstemp(prefix="validate_passage_", suffix=".json")
    tmp_path = Path(tmp_name)
    try:
        os.close(fd)
        tmp_path.write_text(
            json.dumps([passage], ensure_ascii=False), encoding="utf-8"
        )
        report = validate_data.validate_passages_file(tmp_path)
        errors = list(report.errors)
        total_kws = sum(
            len(s.get("key_words", [])) for s in passage.get("sentences", [])
        )
        if total_kws == 0:
            errors.append("整篇文章 key_words 总数为 0，每句应至少提取 1-3 个高亮词汇")
        return len(errors) == 0, errors
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def calc_vocab_hit_stats(
    passage: dict[str, Any], vocab_index: VocabIndex
) -> tuple[int, int]:
    total = 0
    hits = 0
    for s in passage.get("sentences", []):
        for kw in s.get("key_words", []):
            total += 1
            if str(kw.get("word", "")).lower() in vocab_index.entries:
                hits += 1
    return hits, total


async def process_one_passage(
    raw: RawPassage,
    client: httpx.AsyncClient,
    url: str,
    api_key: str,
    model: str,
    temperature: float,
    vocab_index: VocabIndex,
    max_retries: int,
    llm_sem: asyncio.Semaphore,
    save_lock: asyncio.Lock,
    completed_list: list[dict[str, Any]],
    output_path: Path,
    progress_state: dict[str, int],
) -> tuple[bool, dict[str, Any]]:
    """Generate, repair, validate (with retries), and persist one passage."""
    vocab_candidates = vocab_index.find_candidates(raw.paragraphs)
    last_errors: list[str] | None = None

    for attempt in range(max_retries + 1):
        sys_prompt, user_prompt = build_prompts(
            raw, vocab_candidates, previous_errors=last_errors
        )
        try:
            async with llm_sem:
                llm_data = await call_llm_json(
                    client=client,
                    url=url,
                    api_key=api_key,
                    model=model,
                    temperature=temperature,
                    system_prompt=sys_prompt,
                    user_prompt=user_prompt,
                )
        except Exception as exc:
            last_errors = [str(exc)]
            if attempt < max_retries:
                continue
            return False, {
                "key": list(raw.key),
                "errors": last_errors,
            }

        repaired = auto_repair_passage(raw, llm_data, vocab_index)
        ok, errors = validate_single_passage(repaired)
        if ok:
            hits, total = calc_vocab_hit_stats(repaired, vocab_index)
            async with save_lock:
                completed_list.append(repaired)
                completed_list.sort(
                    key=lambda p: (
                        0 if p["exam_type"] == "english_1" else 1,
                        -int(p["year"]),
                        str(p["label"]),
                    )
                )
                atomic_write_json(output_path, completed_list)
                progress_state["done"] += 1
                progress_state["vocab_hits"] += hits
                progress_state["vocab_total"] += total
                done = progress_state["done"]
                target = progress_state["target"]
            print(
                f"[{done}/{target}] PASS {raw.exam_type} {raw.year} {raw.label} | "
                f"{repaired['category']} | avg={repaired['avg_score']} | "
                f"sents={len(repaired['sentences'])} | vocab_hit={hits}/{total}"
            )
            return True, repaired

        last_errors = errors
        if attempt < max_retries:
            print(
                f"[RETRY {attempt + 1}/{max_retries}] {raw.exam_type} {raw.year} {raw.label}: "
                f"{errors[0]}"
            )

    async with save_lock:
        progress_state["done"] += 1
        done = progress_state["done"]
        target = progress_state["target"]
    print(
        f"[{done}/{target}] FAIL {raw.exam_type} {raw.year} {raw.label}: "
        f"{(last_errors or ['未知校验错误'])[:2]}"
    )
    return False, {"key": list(raw.key), "errors": last_errors or ["未知校验错误"]}


async def async_main(args: argparse.Namespace) -> int:
    load_dotenv(ROOT_DIR / ".env")

    cached_cnt, downloaded_cnt = await ensure_upstream_cache(args.cache_dir)
    print(
        f"[SOURCE] 44 套真题准备就绪（复用本地缓存 {cached_cnt} 套，新拉取 {downloaded_cnt} 套）"
    )

    all_raw = extract_raw_passages(args.cache_dir)
    batch1_items = load_passage_list(args.batch1)
    batch1_keys = {passage_key(p) for p in batch1_items}

    completed_items = load_passage_list(args.output)
    completed_keys = {passage_key(p) for p in completed_items}

    pending = [
        r
        for r in all_raw
        if r.key not in batch1_keys and r.key not in completed_keys
    ]
    if args.limit is not None and args.limit > 0:
        pending = pending[: args.limit]

    vocab_index = VocabIndex(args.words)
    print(
        f"[PLAN] 上游总篇数={len(all_raw)} | batch1已排除={len(batch1_keys)} | "
        f"断点已落盘={len(completed_keys)} | 本次待处理={len(pending)} | "
        f"5500词库={len(vocab_index.entries)} 词"
    )

    if args.dry_run:
        for idx, r in enumerate(pending, start=1):
            cands = vocab_index.find_candidates(r.paragraphs)
            print(
                f"  ({idx}) {r.exam_type} {r.year} {r.label} | paras={len(r.paragraphs)} | "
                f"qs={len(r.questions)} | 5500词候选={len(cands)}"
            )
        print("[DRY-RUN] 试检查完成，未调用 LLM。")
        return 0

    if not pending:
        print("[DONE] 没有待处理的文章，全部已完成。")
        if args.output.exists():
            report = validate_data.validate_passages_file(args.output)
            validate_data._print_report(report)
            return 0 if report.ok else 1
        return 0

    base_url = os.getenv("LLM_BASE_URL", "https://api.deepseek.com/v1").strip()
    api_key = os.getenv("LLM_API_KEY", "").strip()
    model = os.getenv("LLM_MODEL", "deepseek-chat").strip()
    concurrency = args.concurrency or int(os.getenv("LLM_CONCURRENCY", "5"))
    timeout_sec = float(os.getenv("LLM_TIMEOUT", "180"))
    temperature = float(os.getenv("LLM_TEMPERATURE", "0.2"))

    if not api_key or api_key == "sk-your-api-key-here":
        print(
            "[ERROR] 未检测到有效的 LLM_API_KEY。请先复制 .env.example 为 .env 并填写真实 API Key。"
        )
        return 1

    url = build_chat_completions_url(base_url)
    print(
        f"[LLM] endpoint={url} | model={model} | concurrency={concurrency} | max_retries={args.max_retries}"
    )

    llm_sem = asyncio.Semaphore(max(1, concurrency))
    save_lock = asyncio.Lock()
    progress_state = {
        "done": 0,
        "target": len(pending),
        "vocab_hits": 0,
        "vocab_total": 0,
    }

    failed: list[dict[str, Any]] = []
    async with httpx.AsyncClient(timeout=timeout_sec) as client:
        tasks = [
            process_one_passage(
                raw=r,
                client=client,
                url=url,
                api_key=api_key,
                model=model,
                temperature=temperature,
                vocab_index=vocab_index,
                max_retries=args.max_retries,
                llm_sem=llm_sem,
                save_lock=save_lock,
                completed_list=completed_items,
                output_path=args.output,
                progress_state=progress_state,
            )
            for r in pending
        ]
        results = await asyncio.gather(*tasks)

    succeeded = 0
    for ok, payload in results:
        if ok:
            succeeded += 1
        else:
            failed.append(payload)

    failed_path = args.output.parent / "passages_failed.json"
    if failed:
        atomic_write_json(failed_path, failed)
        print(f"[WARN] 有 {len(failed)} 篇在重试后仍未通过校验，明细已保存至 {failed_path}")
    elif failed_path.exists():
        failed_path.unlink(missing_ok=True)

    hits = progress_state["vocab_hits"]
    vtotal = progress_state["vocab_total"]
    hit_pct = (hits / vtotal * 100.0) if vtotal else 0.0
    print(
        f"\n[SUMMARY] 本次成功={succeeded}/{len(pending)} | 累计已落盘={len(completed_items)} | "
        f"5500词高亮命中={hits}/{vtotal} ({hit_pct:.1f}%)"
    )

    if args.output.exists() and len(completed_items) > 0:
        report = validate_data.validate_passages_file(args.output)
        validate_data._print_report(report)
        return 0 if report.ok and not failed else 1

    return 1 if failed else 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="从 exam-data/structured-kaoyan-english 批量清洗并精校全部考研阅读真题"
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="仅处理前 N 篇待处理文章（例如 --limit 3 用于试跑）",
    )
    parser.add_argument(
        "--concurrency",
        type=int,
        default=None,
        help="并发 LLM 请求数（默认读取 .env 中的 LLM_CONCURRENCY，缺省 5）",
    )
    parser.add_argument(
        "--max-retries",
        type=int,
        default=3,
        help="单篇校验失败后的最大重试次数（默认 3）",
    )
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=ROOT_DIR / ".cache" / "structured-kaoyan-english",
        help="上游 44 套真题 JSON 本地缓存目录",
    )
    parser.add_argument(
        "--batch1",
        type=Path,
        default=ROOT_DIR / "data_seed" / "passages_batch1.json",
        help="已精校真题路径（按 exam_type+year+label 排除）",
    )
    parser.add_argument(
        "--words",
        type=Path,
        default=ROOT_DIR / "data_seed" / "words_5500.json",
        help="5500 考研核心词表 JSON 路径",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT_DIR / "data_seed" / "passages_full.json",
        help="断点续传实时落盘输出路径",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="仅拉取/复用缓存、OCR 清洗、去重与 5500 词候选提取，不调用 LLM",
    )
    return parser.parse_args()


def main() -> int:
    configure_console_encoding()
    args = parse_args()
    return asyncio.run(async_main(args))


if __name__ == "__main__":
    sys.exit(main())
