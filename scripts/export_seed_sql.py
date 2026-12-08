#!/usr/bin/env python3
"""
考研英语 App · 纯 SQL 幂等导入包生成脚本

功能特性：
1. 生成前复用 `scripts/validate_data.py` 与 `scripts/import_to_supabase.py` 的校验及字段映射逻辑。
2. 将 `data_seed/` 下的 JSON 种子数据转换为可直接粘贴/上传至 Supabase SQL Editor 执行的纯 `.sql` 文件：
   - 全部采用幂等 `INSERT ... ON CONFLICT DO UPDATE`，可安全重复执行。
   - 按文件体积与语句长度自动分片（单文件舒适小于 ~1.2 MB），避免浏览器编辑器卡顿或超时。
   - 自动按唯一键去重，避免 PostgreSQL `ON CONFLICT DO UPDATE` 同批重复键报错。
3. 打包生成 `release-artifacts/data_seed_sql.zip`（附带 `00_导入说明_README.txt`）。
"""

from __future__ import annotations

import argparse
import json
import sys
import zipfile
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import import_to_supabase as imp  # noqa: E402

DEFAULT_ZIP_PATH = ROOT_DIR / "release-artifacts" / "data_seed_sql.zip"
WORDS_PER_FILE = 1900
WORDS_BATCH_SIZE = 475
PASSAGES_PER_FILE = 20
GRAMMAR_BATCH_SIZE = 40


def build_zip_readme(sql_files: list[tuple[str, str]]) -> str:
    file_list = "\n".join(f"   - `{fname}`" for fname, _ in sql_files)
    return f"""====================================================================
词透 · 考研英语公共题库纯 SQL 导入包（零 Python 环境方案）
====================================================================

适用场景：电脑未安装 Python 或不想配置本地 .env / Secret Key，直接在浏览器完成导入。

使用前提：
1. 已在 Supabase SQL Editor 运行过仓库内的 `supabase/schema.sql` 完成建表。

导入步骤（按文件名序号依次执行即可）：
1. 打开 Supabase 控制台左侧 **SQL Editor** -> **New query**。
2. 依次将下列 {len(sql_files)} 个 `.sql` 文件拖入编辑器（或全选复制粘贴内容）并点击右下角 **Run**：
{file_list}

3. 全部提示 `Success` 后，可新建一条查询运行下面这段 SQL 核对入库行数：

SELECT 'words' AS table_name, COUNT(*) AS rows FROM public.words
UNION ALL
SELECT 'passages', COUNT(*) FROM public.passages
UNION ALL
SELECT 'passage_sentences', COUNT(*) FROM public.passage_sentences
UNION ALL
SELECT 'passage_questions', COUNT(*) FROM public.passage_questions
UNION ALL
SELECT 'grammar_questions', COUNT(*) FROM public.grammar_questions
ORDER BY table_name;

说明：所有脚本均采用 `ON CONFLICT DO UPDATE` 幂等写法，重复执行不会产生脏数据。
"""


def configure_console_encoding() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def sql_text(val: Any) -> str:
    """Format a Python string as a standard PostgreSQL single-quoted text literal."""
    cleaned = str(val if val is not None else "").replace("\x00", "")
    escaped = cleaned.replace("'", "''")
    return f"'{escaped}'"


def sql_opt_int(val: Any) -> str:
    return "NULL" if val is None else str(int(val))


def sql_jsonb(val: Any) -> str:
    raw = json.dumps(val, ensure_ascii=False, separators=(",", ":"))
    return f"{sql_text(raw)}::jsonb"


def dedup_by_key(rows: list[dict[str, Any]], key_fn: Any) -> list[dict[str, Any]]:
    seen: dict[Any, dict[str, Any]] = {}
    for row in rows:
        seen[key_fn(row)] = row
    return list(seen.values())


def build_words_sql_files(words_files: list[Path]) -> list[tuple[str, str]]:
    all_raw: list[dict[str, Any]] = []
    for fp in words_files:
        all_raw.extend(imp._load_json_list(fp, list_key="words"))
    rows = dedup_by_key(imp.transform_words(all_raw), lambda r: r["word"])
    if not rows:
        return []

    outputs: list[tuple[str, str]] = []
    total_parts = (len(rows) + WORDS_PER_FILE - 1) // WORDS_PER_FILE
    for part_idx in range(total_parts):
        chunk = rows[part_idx * WORDS_PER_FILE : (part_idx + 1) * WORDS_PER_FILE]
        lines = [
            f"-- 词透 · 公共词库导入 ({part_idx + 1}/{total_parts})，本文件共 {len(chunk)} 词",
            "BEGIN;",
            "",
        ]
        for start in range(0, len(chunk), WORDS_BATCH_SIZE):
            batch = chunk[start : start + WORDS_BATCH_SIZE]
            lines.append(
                "INSERT INTO public.words "
                "(word, phonetic, pos, meaning, uncommon_meaning, freq_years, "
                "example_en, example_cn, exam_scope, freq_count, difficulty_level)\nVALUES"
            )
            value_lines = []
            for r in batch:
                value_lines.append(
                    "  ("
                    + ", ".join(
                        [
                            sql_text(r["word"]),
                            sql_text(r["phonetic"]),
                            sql_text(r["pos"]),
                            sql_text(r["meaning"]),
                            sql_text(r["uncommon_meaning"]),
                            sql_text(r["freq_years"]),
                            sql_text(r["example_en"]),
                            sql_text(r["example_cn"]),
                            sql_text(r["exam_scope"]),
                            str(int(r["freq_count"])),
                            sql_text(r["difficulty_level"]),
                        ]
                    )
                    + ")"
                )
            lines.append(",\n".join(value_lines))
            lines.append(
                "ON CONFLICT (word) DO UPDATE SET\n"
                "  phonetic = EXCLUDED.phonetic,\n"
                "  pos = EXCLUDED.pos,\n"
                "  meaning = EXCLUDED.meaning,\n"
                "  uncommon_meaning = EXCLUDED.uncommon_meaning,\n"
                "  freq_years = EXCLUDED.freq_years,\n"
                "  example_en = EXCLUDED.example_en,\n"
                "  example_cn = EXCLUDED.example_cn,\n"
                "  exam_scope = EXCLUDED.exam_scope,\n"
                "  freq_count = EXCLUDED.freq_count,\n"
                "  difficulty_level = EXCLUDED.difficulty_level;\n"
            )
        lines.append("COMMIT;")
        fname = f"0{part_idx + 1}_words_part{part_idx + 1}.sql"
        outputs.append((fname, "\n".join(lines) + "\n"))
    return outputs


def _render_single_passage_cte(passage: dict[str, Any], meta_row: dict[str, Any]) -> str:
    sentences = dedup_by_key(
        list(passage.get("sentences", [])),
        lambda s: (int(s["para_index"]), int(s["sent_index"])),
    )
    questions = dedup_by_key(
        list(passage.get("questions", [])),
        lambda q: int(q["q_num"]),
    )

    cte_parts = [
        "WITH p AS (\n"
        "  INSERT INTO public.passages (exam_type, year, exam_date, label, category, avg_score, title)\n"
        "  VALUES ("
        + ", ".join(
            [
                sql_text(meta_row["exam_type"]),
                str(int(meta_row["year"])),
                f"{sql_text(meta_row['exam_date'])}::date",
                sql_text(meta_row["label"]),
                sql_text(meta_row["category"]),
                str(meta_row["avg_score"]),
                sql_text(meta_row["title"]),
            ]
        )
        + ")\n"
        "  ON CONFLICT (exam_type, year, label) DO UPDATE SET\n"
        "    exam_date = EXCLUDED.exam_date,\n"
        "    category = EXCLUDED.category,\n"
        "    avg_score = EXCLUDED.avg_score,\n"
        "    title = EXCLUDED.title\n"
        "  RETURNING id\n"
        ")"
    ]

    if sentences and questions:
        sent_vals = ",\n".join(
            "      ("
            + ", ".join(
                [
                    str(int(s["para_index"])),
                    str(int(s["sent_index"])),
                    sql_text(s["text_en"]),
                    sql_text(s["text_cn"]),
                    sql_jsonb(s.get("key_words", [])),
                ]
            )
            + ")"
            for s in sentences
        )
        cte_parts.append(
            "s AS (\n"
            "  INSERT INTO public.passage_sentences "
            "(passage_id, para_index, sent_index, text_en, text_cn, key_words)\n"
            "  SELECT p.id, v.para_index::smallint, v.sent_index::smallint, "
            "v.text_en::text, v.text_cn::text, v.key_words::jsonb\n"
            "  FROM p\n"
            "  CROSS JOIN (VALUES\n"
            f"{sent_vals}\n"
            "  ) AS v(para_index, sent_index, text_en, text_cn, key_words)\n"
            "  ON CONFLICT (passage_id, para_index, sent_index) DO UPDATE SET\n"
            "    text_en = EXCLUDED.text_en,\n"
            "    text_cn = EXCLUDED.text_cn,\n"
            "    key_words = EXCLUDED.key_words\n"
            ")"
        )
        q_vals = ",\n".join(
            "    ("
            + ", ".join(
                [
                    str(int(q["q_num"])),
                    sql_text(q["stem"]),
                    sql_jsonb(q["options"]),
                    str(int(q["answer"])),
                    sql_text(q.get("locate") or ""),
                    sql_text(q.get("explanation") or ""),
                ]
            )
            + ")"
            for q in questions
        )
        main_stmt = (
            "INSERT INTO public.passage_questions "
            "(passage_id, q_num, stem, options, answer, locate, explanation)\n"
            "SELECT p.id, v.q_num::smallint, v.stem::text, v.options::jsonb, "
            "v.answer::smallint, v.locate::text, v.explanation::text\n"
            "FROM p\n"
            "CROSS JOIN (VALUES\n"
            f"{q_vals}\n"
            ") AS v(q_num, stem, options, answer, locate, explanation)\n"
            "ON CONFLICT (passage_id, q_num) DO UPDATE SET\n"
            "  stem = EXCLUDED.stem,\n"
            "  options = EXCLUDED.options,\n"
            "  answer = EXCLUDED.answer,\n"
            "  locate = EXCLUDED.locate,\n"
            "  explanation = EXCLUDED.explanation;"
        )
        return ", ".join(cte_parts) + "\n" + main_stmt

    return cte_parts[0] + "\nSELECT id FROM p;"


def build_passages_sql_files(passage_files: list[Path], start_index: int) -> list[tuple[str, str]]:
    if not passage_files:
        return []
    passages = imp.load_and_dedup_passages(passage_files)
    meta_rows = imp.transform_passages_main(passages)
    if not passages:
        return []

    outputs: list[tuple[str, str]] = []
    total_parts = (len(passages) + PASSAGES_PER_FILE - 1) // PASSAGES_PER_FILE
    for part_idx in range(total_parts):
        p_chunk = passages[part_idx * PASSAGES_PER_FILE : (part_idx + 1) * PASSAGES_PER_FILE]
        m_chunk = meta_rows[part_idx * PASSAGES_PER_FILE : (part_idx + 1) * PASSAGES_PER_FILE]
        lines = [
            f"-- 词透 · 阅读理解真题导入 ({part_idx + 1}/{total_parts})，本文件共 {len(p_chunk)} 篇",
            "BEGIN;",
            "",
        ]
        for p, m in zip(p_chunk, m_chunk):
            lines.append(_render_single_passage_cte(p, m))
            lines.append("")
        lines.append("COMMIT;")
        file_num = start_index + part_idx
        fname = f"{file_num:02d}_passages_part{part_idx + 1}.sql"
        outputs.append((fname, "\n".join(lines) + "\n"))
    return outputs


def build_grammar_sql_file(grammar_files: list[Path], file_index: int) -> list[tuple[str, str]]:
    if not grammar_files:
        return []
    all_raw: list[dict[str, Any]] = []
    for fp in grammar_files:
        all_raw.extend(imp._load_json_list(fp, list_key="questions"))
    rows = dedup_by_key(imp.transform_grammar(all_raw), lambda r: r["id"])
    if not rows:
        return []

    lines = [
        f"-- 词透 · 语法专项题库导入，本文件共 {len(rows)} 题",
        "BEGIN;",
        "",
    ]
    for start in range(0, len(rows), GRAMMAR_BATCH_SIZE):
        batch = rows[start : start + GRAMMAR_BATCH_SIZE]
        lines.append(
            "INSERT INTO public.grammar_questions "
            "(id, category, subtopic, tag, default_reason, sentence, focus_text, "
            "intent, point, meaning, sub_questions, source_year, sort_order)\nVALUES"
        )
        value_lines = []
        for r in batch:
            value_lines.append(
                "  ("
                + ", ".join(
                    [
                        sql_text(r["id"]),
                        sql_text(r["category"]),
                        sql_text(r["subtopic"]),
                        sql_text(r["tag"]),
                        sql_text(r["default_reason"]),
                        sql_text(r["sentence"]),
                        sql_text(r["focus_text"]),
                        sql_text(r["intent"]),
                        sql_text(r["point"]),
                        sql_text(r["meaning"]),
                        sql_jsonb(r["sub_questions"]),
                        sql_opt_int(r["source_year"]),
                        str(int(r["sort_order"])),
                    ]
                )
                + ")"
            )
        lines.append(",\n".join(value_lines))
        lines.append(
            "ON CONFLICT (id) DO UPDATE SET\n"
            "  category = EXCLUDED.category,\n"
            "  subtopic = EXCLUDED.subtopic,\n"
            "  tag = EXCLUDED.tag,\n"
            "  default_reason = EXCLUDED.default_reason,\n"
            "  sentence = EXCLUDED.sentence,\n"
            "  focus_text = EXCLUDED.focus_text,\n"
            "  intent = EXCLUDED.intent,\n"
            "  point = EXCLUDED.point,\n"
            "  meaning = EXCLUDED.meaning,\n"
            "  sub_questions = EXCLUDED.sub_questions,\n"
            "  source_year = EXCLUDED.source_year,\n"
            "  sort_order = EXCLUDED.sort_order;\n"
        )
    lines.append("COMMIT;")
    fname = f"{file_index:02d}_grammar.sql"
    return [(fname, "\n".join(lines) + "\n")]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="将 data_seed/ JSON 种子文件导出为 Supabase SQL Editor 可直接运行的幂等 SQL 包"
    )
    parser.add_argument(
        "--seed-dir",
        type=Path,
        default=ROOT_DIR / "data_seed",
        help="种子数据目录（默认：data_seed）",
    )
    parser.add_argument(
        "--zip-path",
        type=Path,
        default=DEFAULT_ZIP_PATH,
        help="输出 ZIP 路径（默认：release-artifacts/data_seed_sql.zip）",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="可选：同时把裸 .sql 文件输出到指定目录以便本地检查",
    )
    return parser.parse_args()


def main() -> int:
    configure_console_encoding()
    args = parse_args()

    files_by_mod = imp.discover_seed_files(args.seed_dir, "all")
    if not imp.run_preimport_validation(files_by_mod):
        print("\n[ABORT] 数据红线校验未通过，已中止生成 SQL 包。")
        return 1

    sql_files: list[tuple[str, str]] = []
    word_parts = build_words_sql_files(files_by_mod["words"])
    sql_files.extend(word_parts)

    passage_parts = build_passages_sql_files(
        files_by_mod["passages"], start_index=len(sql_files) + 1
    )
    sql_files.extend(passage_parts)

    grammar_parts = build_grammar_sql_file(
        files_by_mod["grammar"], file_index=len(sql_files) + 1
    )
    sql_files.extend(grammar_parts)

    zip_readme = build_zip_readme(sql_files)
    args.zip_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(args.zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr("00_导入说明_README.txt", zip_readme.encode("utf-8"))
        for fname, content in sql_files:
            zf.writestr(fname, content.encode("utf-8"))

    if args.out_dir is not None:
        args.out_dir.mkdir(parents=True, exist_ok=True)
        (args.out_dir / "00_导入说明_README.txt").write_text(zip_readme, encoding="utf-8")
        for fname, content in sql_files:
            (args.out_dir / fname).write_text(content, encoding="utf-8")

    print("\n=== 纯 SQL 导入包生成完成 ===")
    print(f"ZIP 路径: {args.zip_path} ({args.zip_path.stat().st_size / 1024:.1f} KB)")
    for fname, content in sql_files:
        print(f"  - {fname:<26} ({len(content.encode('utf-8')) / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
