#!/usr/bin/env python3
"""
考研英语 App 数据质量与格式红线校验脚本

用法示例：
  python scripts/validate_data.py --words data_seed/words_5500.json
  python scripts/validate_data.py --passages data_seed/passages.json
  python scripts/validate_data.py --grammar data_seed/grammar_questions.json
  python scripts/validate_data.py --all   # 自动扫描 data_seed/ 下所有已存在的数据文件
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

# 允许的主题分类（与 backend/db.py 中 EXAM_THEME_CATEGORIES 严格对齐）
VALID_READING_CATEGORIES: dict[str, set[str]] = {
    "english_1": {"文化艺术", "社会伦理", "科技科普", "经济商业", "政治法律"},
    "english_2": {"教育与职场", "商业与经济", "社会与心理", "科技与生活"},
}

# 允许的语法二级专题与错误原因（与 frontend/grammar_data.js 严格对齐）
VALID_GRAMMAR_SUBTOPICS: dict[str, set[str]] = {
    "component": {"subj", "pred", "obj_pred", "attr", "adv", "appo"},
    "tense": {
        "pres_simple",
        "past_simple",
        "fut_simple",
        "pres_prog",
        "pres_perf",
        "past_perf",
        "pres_perf_prog",
        "fut_perf",
    },
    "collocation": {"all"},
}

VALID_GRAMMAR_ERROR_REASONS: dict[str, set[str]] = {
    "component": {
        "主干提取偏差",
        "从句成分混淆",
        "非谓语成分误判",
        "分隔结构误读",
        "形式结构识别错误",
    },
    "tense": {
        "时间标志词误判",
        "时态先后逻辑混淆",
        "完成时态概念不清",
        "动词变形拼写错误",
        "主将从现规则遗忘",
    },
    "collocation": {
        "动词介词搭配混淆",
        "形容词介词搭配不熟",
        "近义短语辨析偏差",
        "名词固定短语误用",
    },
}

VALID_EXAM_SCOPES = {"both", "english_1", "english_2"}
VALID_DIFFICULTY_LEVELS = {"core", "high_freq", "basic", "advanced"}

WORD_REQUIRED_STR_FIELDS = ("word", "meaning")
WORD_NON_NULL_STR_FIELDS = (
    "word",
    "phonetic",
    "pos",
    "meaning",
    "uncommon_meaning",
    "freq_years",
    "example_en",
    "example_cn",
)

# 与前端 frontend/app.js renderEnWithWords 使用的英文词切分正则完全一致
EN_TOKEN_RE = re.compile(r"[A-Za-z]+(?:-[A-Za-z]+)*")
OPTION_PREFIX_RE = re.compile(r"^\s*[A-Da-d][\.\、\)\:]\s*")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
FREQ_YEARS_RE = re.compile(r"^\d{4}(,\d{4})*$")


class ValidationReport:
    def __init__(self, label: str, path: Path) -> None:
        self.label = label
        self.path = path
        self.total_records = 0
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def add_error(self, msg: str) -> None:
        self.errors.append(msg)

    def add_warning(self, msg: str) -> None:
        self.warnings.append(msg)

    @property
    def ok(self) -> bool:
        return len(self.errors) == 0


def _load_json(path: Path) -> Any:
    text = path.read_text(encoding="utf-8")
    return json.loads(text)


def _check_no_null_fields(
    obj: dict[str, Any], fields: tuple[str, ...], prefix: str, report: ValidationReport
) -> None:
    for f in fields:
        if f not in obj:
            report.add_error(f"{prefix}: 缺少必需字段 '{f}'")
        elif obj[f] is None:
            report.add_error(f"{prefix}: 字段 '{f}' 不能为 null（无值请用空字符串 ''）")
        elif not isinstance(obj[f], str):
            report.add_error(f"{prefix}: 字段 '{f}' 必须为字符串，实际为 {type(obj[f]).__name__}")


def validate_words_file(path: Path) -> ValidationReport:
    report = ValidationReport("词汇 (words)", path)
    raw = _load_json(path)
    if isinstance(raw, dict) and "words" in raw:
        items = raw["words"]
    elif isinstance(raw, list):
        items = raw
    else:
        report.add_error("顶层 JSON 必须为数组 [...] 或 {\"words\": [...]}")
        return report

    if not isinstance(items, list) or len(items) == 0:
        report.add_error("词条数组不能为空")
        return report

    report.total_records = len(items)
    seen_words: dict[str, int] = {}

    for idx, item in enumerate(items):
        prefix = f"words[{idx}]"
        if not isinstance(item, dict):
            report.add_error(f"{prefix}: 词条必须为 JSON 对象")
            continue

        # 禁止任意顶层字段为 null
        for k, v in item.items():
            if v is None:
                report.add_error(f"{prefix}: 字段 '{k}' 为 null，禁止 null 值")

        _check_no_null_fields(item, WORD_NON_NULL_STR_FIELDS, prefix, report)

        w = item.get("word")
        if isinstance(w, str):
            if not w or w != w.strip():
                report.add_error(f"{prefix}: word='{w}' 不能为空或包含首尾空格")
            if w != w.lower():
                report.add_error(f"{prefix}: word='{w}' 必须全小写")
            key = w.strip().lower()
            if key in seen_words:
                report.add_error(f"{prefix}: 重复单词 '{key}'（首次出现于 words[{seen_words[key]}]）")
            else:
                seen_words[key] = idx

        meaning = item.get("meaning")
        if isinstance(meaning, str) and not meaning.strip():
            report.add_error(f"{prefix} ({w}): meaning 不能为空")

        freq_years = item.get("freq_years", "")
        if isinstance(freq_years, str) and freq_years:
            if not FREQ_YEARS_RE.match(freq_years):
                report.add_error(f"{prefix} ({w}): freq_years='{freq_years}' 须为英文逗号分隔的 4 位年份")

        # 可选扩展字段校验
        if "exam_scope" in item and item["exam_scope"] not in VALID_EXAM_SCOPES:
            report.add_error(f"{prefix} ({w}): exam_scope='{item['exam_scope']}' 非法")
        if "freq_count" in item:
            fc = item["freq_count"]
            if not isinstance(fc, int) or isinstance(fc, bool) or fc < 0:
                report.add_error(f"{prefix} ({w}): freq_count 必须为非负整数")
        if "difficulty_level" in item and item["difficulty_level"] not in VALID_DIFFICULTY_LEVELS:
            report.add_error(f"{prefix} ({w}): difficulty_level='{item['difficulty_level']}' 非法")

    return report


def validate_passages_file(path: Path) -> ValidationReport:
    report = ValidationReport("阅读真题 (passages)", path)
    raw = _load_json(path)
    if isinstance(raw, dict) and "passages" in raw:
        items = raw["passages"]
    elif isinstance(raw, list):
        items = raw
    else:
        report.add_error("顶层 JSON 必须为数组 [...] 或 {\"passages\": [...]}")
        return report

    if not isinstance(items, list) or len(items) == 0:
        report.add_error("阅读文章数组不能为空")
        return report

    report.total_records = len(items)
    seen_passages: set[tuple[str, int, str]] = set()

    for idx, p in enumerate(items):
        prefix = f"passages[{idx}]"
        if not isinstance(p, dict):
            report.add_error(f"{prefix}: 文章必须为 JSON 对象")
            continue

        exam_type = p.get("exam_type")
        if exam_type not in VALID_READING_CATEGORIES:
            report.add_error(f"{prefix}: exam_type='{exam_type}' 必须为 english_1 或 english_2")

        year = p.get("year")
        if not isinstance(year, int) or isinstance(year, bool) or not (1996 <= year <= 2100):
            report.add_error(f"{prefix}: year='{year}' 必须为 1996..2100 整数")
        elif exam_type == "english_2" and year < 2010:
            report.add_error(f"{prefix}: 英语二始于 2010 年，year={year} 不合法")

        exam_date = p.get("exam_date")
        if not isinstance(exam_date, str) or not DATE_RE.match(exam_date):
            report.add_error(f"{prefix}: exam_date='{exam_date}' 必须为 YYYY-MM-DD 格式")

        label = p.get("label")
        if not isinstance(label, str) or not label.strip():
            report.add_error(f"{prefix}: label 不能为空")

        if isinstance(exam_type, str) and isinstance(year, int) and isinstance(label, str):
            pk = (exam_type, year, label.strip())
            if pk in seen_passages:
                report.add_error(f"{prefix}: 重复文章键 {pk}")
            seen_passages.add(pk)

        cat = p.get("category")
        if exam_type in VALID_READING_CATEGORIES and cat not in VALID_READING_CATEGORIES[exam_type]:
            report.add_error(
                f"{prefix}: category='{cat}' 不在 {exam_type} 合法主题集合 {sorted(VALID_READING_CATEGORIES[exam_type])} 内"
            )

        avg_score = p.get("avg_score")
        if not isinstance(avg_score, (int, float)) or isinstance(avg_score, bool) or not (0 <= avg_score <= 10):
            report.add_error(f"{prefix}: avg_score='{avg_score}' 必须在 0..10 之间")

        title = p.get("title")
        if not isinstance(title, str) or not title.strip():
            report.add_error(f"{prefix}: title 不能为空")

        # 校验 sentences
        sentences = p.get("sentences")
        if not isinstance(sentences, list) or len(sentences) == 0:
            report.add_error(f"{prefix}: sentences 必须为非空数组")
        else:
            seen_pos: set[tuple[int, int]] = set()
            for s_idx, s in enumerate(sentences):
                sp = f"{prefix}.sentences[{s_idx}]"
                if not isinstance(s, dict):
                    report.add_error(f"{sp}: 句子必须为对象")
                    continue
                para_i = s.get("para_index")
                sent_i = s.get("sent_index")
                if not isinstance(para_i, int) or isinstance(para_i, bool) or para_i < 1:
                    report.add_error(f"{sp}: para_index 必须为 >= 1 的整数")
                if not isinstance(sent_i, int) or isinstance(sent_i, bool) or sent_i < 1:
                    report.add_error(f"{sp}: sent_index 必须为 >= 1 的整数")
                if isinstance(para_i, int) and isinstance(sent_i, int):
                    if (para_i, sent_i) in seen_pos:
                        report.add_error(f"{sp}: 重复段落句号 ({para_i}, {sent_i})")
                    seen_pos.add((para_i, sent_i))

                text_en = s.get("text_en")
                text_cn = s.get("text_cn")
                if not isinstance(text_en, str) or not text_en.strip():
                    report.add_error(f"{sp}: text_en 不能为空")
                if not isinstance(text_cn, str) or not text_cn.strip():
                    report.add_error(f"{sp}: text_cn 不能为空")

                kws = s.get("key_words")
                if not isinstance(kws, list):
                    report.add_error(f"{sp}: key_words 必须为数组")
                elif isinstance(text_en, str) and isinstance(text_cn, str):
                    en_tokens_lower = {m.group(0).lower() for m in EN_TOKEN_RE.finditer(text_en)}
                    for k_idx, kw in enumerate(kws):
                        kp = f"{sp}.key_words[{k_idx}]"
                        if not isinstance(kw, dict):
                            report.add_error(f"{kp}: 高亮词必须为对象")
                            continue
                        w_lemma = kw.get("word")
                        surface = kw.get("surface")
                        cn_hl = kw.get("cn_highlight")
                        meaning = kw.get("meaning")
                        if not isinstance(w_lemma, str) or not w_lemma.strip() or w_lemma != w_lemma.lower():
                            report.add_error(f"{kp}: word='{w_lemma}' 必须为非空小写词原型")
                        if not isinstance(surface, str) or not surface.strip():
                            report.add_error(f"{kp}: surface 不能为空")
                        else:
                            if surface not in text_en:
                                report.add_error(f"{kp}: surface='{surface}' 不是 text_en 的精确子串")
                            elif surface.lower() not in en_tokens_lower:
                                report.add_error(
                                    f"{kp}: surface='{surface}' 无法被前端分词正则 [A-Za-z]+(?:-[A-Za-z]+)* 完整匹配"
                                )
                        if not isinstance(cn_hl, str) or not cn_hl.strip():
                            report.add_error(f"{kp}: cn_highlight 不能为空")
                        elif cn_hl not in text_cn:
                            report.add_error(f"{kp}: cn_highlight='{cn_hl}' 不是 text_cn 的精确子串")
                        if meaning is None or not isinstance(meaning, str):
                            report.add_error(f"{kp}: meaning 必须为非 null 字符串")

        # 校验 questions
        questions = p.get("questions")
        if not isinstance(questions, list) or len(questions) == 0:
            report.add_error(f"{prefix}: questions 必须为非空数组")
        else:
            seen_qnums: set[int] = set()
            for q_idx, q in enumerate(questions):
                qp = f"{prefix}.questions[{q_idx}]"
                if not isinstance(q, dict):
                    report.add_error(f"{qp}: 题目必须为对象")
                    continue
                q_num = q.get("q_num")
                if not isinstance(q_num, int) or isinstance(q_num, bool) or q_num < 1:
                    report.add_error(f"{qp}: q_num 必须为正整数")
                elif q_num in seen_qnums:
                    report.add_error(f"{qp}: 重复题号 q_num={q_num}")
                else:
                    seen_qnums.add(q_num)

                stem = q.get("stem")
                if not isinstance(stem, str) or not stem.strip():
                    report.add_error(f"{qp}: stem 不能为空")
                elif isinstance(q_num, int) and not stem.lstrip().startswith(f"{q_num}."):
                    report.add_warning(f"{qp}: stem 建议以 '{q_num}. ' 开头以匹配前端展示")

                opts = q.get("options")
                if not isinstance(opts, list) or len(opts) != 4:
                    report.add_error(f"{qp}: options 必须为长度恰好 4 的数组")
                else:
                    for o_idx, opt in enumerate(opts):
                        if not isinstance(opt, str) or not opt.strip():
                            report.add_error(f"{qp}.options[{o_idx}]: 选项不能为空字符串")
                        elif OPTION_PREFIX_RE.match(opt):
                            report.add_error(f"{qp}.options[{o_idx}]: 选项 '{opt[:20]}' 不能带 A/B/C/D 前缀")

                ans = q.get("answer")
                if not isinstance(ans, int) or isinstance(ans, bool) or ans not in (0, 1, 2, 3):
                    report.add_error(f"{qp}: answer='{ans}' 必须为 0..3 整数")

                for txt_field in ("locate", "explanation"):
                    val = q.get(txt_field)
                    if not isinstance(val, str) or not val.strip():
                        report.add_error(f"{qp}: {txt_field} 不能为空")

    return report


def validate_grammar_file(path: Path) -> ValidationReport:
    report = ValidationReport("语法专项 (grammar_questions)", path)
    raw = _load_json(path)
    if isinstance(raw, dict) and "questions" in raw:
        items = raw["questions"]
    elif isinstance(raw, list):
        items = raw
    else:
        report.add_error("顶层 JSON 必须为数组 [...] 或 {\"questions\": [...]}")
        return report

    if not isinstance(items, list) or len(items) == 0:
        report.add_error("语法大题数组不能为空")
        return report

    report.total_records = len(items)
    seen_ids: set[str] = set()

    for idx, q in enumerate(items):
        prefix = f"grammar[{idx}]"
        if not isinstance(q, dict):
            report.add_error(f"{prefix}: 大题必须为对象")
            continue

        qid = q.get("id")
        if not isinstance(qid, str) or not qid.startswith("grp_"):
            report.add_error(f"{prefix}: id='{qid}' 必须为以 'grp_' 开头的字符串")
        elif qid in seen_ids:
            report.add_error(f"{prefix}: 重复大题 id='{qid}'")
        else:
            seen_ids.add(qid)

        cat = q.get("category")
        if cat not in VALID_GRAMMAR_SUBTOPICS:
            report.add_error(f"{prefix} ({qid}): category='{cat}' 必须为 component / tense / collocation")
        else:
            sub = q.get("subtopic")
            if sub not in VALID_GRAMMAR_SUBTOPICS[cat]:
                report.add_error(
                    f"{prefix} ({qid}): subtopic='{sub}' 不在 {cat} 合法集合 {sorted(VALID_GRAMMAR_SUBTOPICS[cat])} 内"
                )
            reason = q.get("defaultReason")
            if reason not in VALID_GRAMMAR_ERROR_REASONS[cat]:
                report.add_error(
                    f"{prefix} ({qid}): defaultReason='{reason}' 不在 {cat} 合法错误原因集合内"
                )

        for str_field in ("tag", "sentence", "focusText", "intent", "point", "meaning"):
            val = q.get(str_field)
            if not isinstance(val, str) or not val.strip():
                report.add_error(f"{prefix} ({qid}): 字段 '{str_field}' 必须为非空字符串")

        sentence = q.get("sentence")
        focus_text = q.get("focusText")
        if isinstance(sentence, str) and isinstance(focus_text, str) and focus_text:
            if focus_text not in sentence:
                report.add_error(f"{prefix} ({qid}): focusText='{focus_text}' 不是 sentence 的精确子串")

        sub_qs = q.get("subQuestions")
        if not isinstance(sub_qs, list) or len(sub_qs) != 3:
            report.add_error(f"{prefix} ({qid}): subQuestions 必须为长度恰好 3 的数组")
            continue

        sub_types: list[str] = []
        seen_sub_ids: set[str] = set()
        for s_idx, sq in enumerate(sub_qs):
            sp = f"{prefix} ({qid}).subQuestions[{s_idx}]"
            if not isinstance(sq, dict):
                report.add_error(f"{sp}: 小题必须为对象")
                continue

            sub_id = sq.get("subId")
            if not isinstance(sub_id, str) or not sub_id.strip():
                report.add_error(f"{sp}: subId 不能为空")
            elif sub_id in seen_sub_ids:
                report.add_error(f"{sp}: 重复 subId='{sub_id}'")
            else:
                seen_sub_ids.add(sub_id)

            for sf in ("prompt", "explain"):
                if not isinstance(sq.get(sf), str) or not sq[sf].strip():
                    report.add_error(f"{sp}: 字段 '{sf}' 必须为非空字符串")

            stype = sq.get("type")
            if stype not in ("choice", "blank"):
                report.add_error(f"{sp}: type='{stype}' 必须为 choice 或 blank")
                continue
            sub_types.append(stype)

            if stype == "choice":
                opts = sq.get("options")
                if not isinstance(opts, list) or len(opts) != 4:
                    report.add_error(f"{sp}: choice 题 options 必须为长度 4 的数组")
                else:
                    for o_idx, opt in enumerate(opts):
                        if not isinstance(opt, str) or not opt.strip():
                            report.add_error(f"{sp}.options[{o_idx}]: 选项不能为空")
                        elif OPTION_PREFIX_RE.match(opt):
                            report.add_error(f"{sp}.options[{o_idx}]: 选项 '{opt[:20]}' 不能带 A/B/C/D 前缀")
                ans = sq.get("answer")
                if not isinstance(ans, int) or isinstance(ans, bool) or ans not in (0, 1, 2, 3):
                    report.add_error(f"{sp}: choice 题 answer='{ans}' 必须为 0..3 整数")
            else:
                ans_text = sq.get("answerText")
                if not isinstance(ans_text, str) or not ans_text.strip():
                    report.add_error(f"{sp}: blank 题 answerText 不能为空")
                accepted = sq.get("acceptedAnswers")
                if not isinstance(accepted, list) or len(accepted) == 0:
                    report.add_error(f"{sp}: blank 题 acceptedAnswers 必须为非空字符串数组")
                else:
                    if not all(isinstance(a, str) and a.strip() for a in accepted):
                        report.add_error(f"{sp}: blank 题 acceptedAnswers 中存在空值或非字符串")
                    elif isinstance(ans_text, str) and ans_text.strip():
                        norm_ans = re.sub(r"\s+", " ", ans_text.strip()).lower()
                        norm_acc = {re.sub(r"\s+", " ", a.strip()).lower() for a in accepted}
                        if norm_ans not in norm_acc:
                            report.add_error(f"{sp}: answerText='{ans_text}' 未包含在 acceptedAnswers 中")

        # 题型结构校验：句子成分/固定搭配=3选择；时态=1选择+2填空
        if len(sub_types) == 3 and cat in ("component", "collocation"):
            if sub_types != ["choice", "choice", "choice"]:
                report.add_error(f"{prefix} ({qid}): {cat} 大题须为 3 道 choice，实际为 {sub_types}")
        elif len(sub_types) == 3 and cat == "tense":
            if sub_types.count("choice") != 1 or sub_types.count("blank") != 2:
                report.add_error(f"{prefix} ({qid}): tense 大题须为 1 道 choice + 2 道 blank，实际为 {sub_types}")

    return report


def _print_report(report: ValidationReport, max_errors: int = 30) -> None:
    status = "PASS" if report.ok else "FAIL"
    print(f"\n[{status}] {report.label} — {report.path}")
    print(f"  总记录数: {report.total_records} | 错误: {len(report.errors)} | 警告: {len(report.warnings)}")
    if report.errors:
        print("  错误明细:")
        for err in report.errors[:max_errors]:
            print(f"    - {err}")
        if len(report.errors) > max_errors:
            print(f"    ... 其余 {len(report.errors) - max_errors} 条错误已省略")
    if report.warnings:
        print("  警告明细:")
        for w in report.warnings[:10]:
            print(f"    ! {w}")
        if len(report.warnings) > 10:
            print(f"    ... 其余 {len(report.warnings) - 10} 条警告已省略")


def main() -> int:
    parser = argparse.ArgumentParser(description="校验考研英语数据文件是否 100% 符合字段与清洗红线")
    parser.add_argument("--words", type=Path, help="词汇 JSON 文件路径")
    parser.add_argument("--passages", type=Path, help="阅读真题 JSON 文件路径")
    parser.add_argument("--grammar", type=Path, help="语法专项 JSON 文件路径")
    parser.add_argument("--all", action="store_true", help="自动扫描 data_seed/ 下所有已存在的数据文件")
    parser.add_argument("--max-errors", type=int, default=30, help="每个文件最多打印的错误条数")
    args = parser.parse_args()

    reports: list[ValidationReport] = []

    if args.words:
        reports.append(validate_words_file(args.words))
    if args.passages:
        reports.append(validate_passages_file(args.passages))
    if args.grammar:
        reports.append(validate_grammar_file(args.grammar))

    if args.all or not reports:
        seed_dir = Path("data_seed")
        if seed_dir.exists():
            for p in sorted(seed_dir.glob("*.json")):
                name = p.name.lower()
                if "word" in name:
                    reports.append(validate_words_file(p))
                elif "passage" in name or "reading" in name:
                    reports.append(validate_passages_file(p))
                elif "grammar" in name:
                    reports.append(validate_grammar_file(p))

    if not reports:
        print("未指定或未找到待校验的 JSON 文件。请传入 --words / --passages / --grammar 或先生成 data_seed/*.json。")
        return 1

    all_ok = True
    for r in reports:
        _print_report(r, max_errors=args.max_errors)
        if not r.ok:
            all_ok = False

    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
