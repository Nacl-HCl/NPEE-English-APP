#!/usr/bin/env python3
"""
考研英语 App · Supabase 公共题库幂等批量导入脚本

功能特性：
1. 导入前强制调用 `scripts/validate_data.py` 对目标种子文件进行红线校验，未通过则立即中止。
2. 从本地 `.env` 读取 `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`。
3. 支持分批（默认 300 条/批）幂等 `upsert`，可安全重复执行及增量追加新批次（如 `passages_batch3.json`）：
   - `words`：按 `word` 唯一键 `upsert`
   - `grammar_questions`：按 `id` 唯一键 `upsert`（`camelCase` -> `snake_case` 自动映射）
   - `passages` / `passage_sentences` / `passage_questions`：自动扫描全部 `data_seed/passages_*.json`，
     按 `(exam_type, year, label)` `upsert` 主表获取 `passage_id`，再同步 `upsert` 句子表与题目表。
4. 防范仓库根目录下本地 `supabase/` 文件夹遮蔽 PyPI `supabase` SDK。
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import sys
import time
from pathlib import Path
from typing import Any, Callable, Iterable

from dotenv import load_dotenv

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import validate_data  # noqa: E402

PUBLIC_TABLES = (
    "words",
    "grammar_questions",
    "passages",
    "passage_sentences",
    "passage_questions",
)

PLACEHOLDER_URLS = {"", "https://your-project-ref.supabase.co"}
PLACEHOLDER_KEYS = {"", "your-supabase-service-role-key"}


def configure_console_encoding() -> None:
    """Ensure UTF-8 output on Windows consoles without failing on restricted streams."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def _import_supabase_create_client() -> Callable[[str, str], Any]:
    """Import `create_client` from PyPI `supabase`, bypassing local `supabase/` shadowing."""
    cached = sys.modules.get("supabase")
    if cached is not None and getattr(cached, "__file__", None) is None:
        sys.modules.pop("supabase", None)

    root_resolved = os.path.normcase(str(ROOT_DIR.resolve()))
    cwd_resolved = os.path.normcase(str(Path.cwd().resolve()))
    filtered_path: list[str] = []
    for entry in sys.path:
        if entry in ("", "."):
            continue
        try:
            norm_entry = os.path.normcase(str(Path(entry).resolve()))
        except Exception:
            norm_entry = os.path.normcase(entry)
        if norm_entry in (root_resolved, cwd_resolved) and (Path(norm_entry) / "supabase").is_dir():
            if not (Path(norm_entry) / "supabase" / "__init__.py").exists():
                continue
        filtered_path.append(entry)

    orig_path = list(sys.path)
    try:
        sys.path = filtered_path
        mod = importlib.import_module("supabase")
        create_client = getattr(mod, "create_client", None)
        if not callable(create_client):
            raise ImportError(
                "检测到本地 `supabase/` 目录遮蔽且未安装官方 `supabase` Python SDK"
            )
        return create_client
    except ImportError as exc:
        raise RuntimeError(
            "未检测到官方 `supabase` Python SDK，请先在项目根目录执行：\n"
            "  pip install -r requirements.txt"
        ) from exc
    finally:
        sys.path = orig_path


def _load_json_list(path: Path, list_key: str | None = None) -> list[dict[str, Any]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(raw, list):
        return raw
    if isinstance(raw, dict) and list_key and isinstance(raw.get(list_key), list):
        return raw[list_key]
    raise ValueError(f"{path} 顶层必须为数组或包含 '{list_key}' 数组")


def discover_seed_files(seed_dir: Path, target: str) -> dict[str, list[Path]]:
    """Discover seed JSON files per module based on --only / --all selection."""
    selected: dict[str, list[Path]] = {"words": [], "grammar": [], "passages": []}

    if target in ("all", "words"):
        wp = seed_dir / "words_5500.json"
        if wp.exists():
            selected["words"].append(wp)
        elif target == "words":
            raise FileNotFoundError(f"未找到词汇种子文件: {wp}")

    if target in ("all", "grammar"):
        gp = seed_dir / "grammar_questions.json"
        if gp.exists():
            selected["grammar"].append(gp)
        elif target == "grammar":
            raise FileNotFoundError(f"未找到语法种子文件: {gp}")

    if target in ("all", "passages"):
        p_files = sorted(
            p
            for p in seed_dir.glob("passages_*.json")
            if "failed" not in p.name.lower() and not p.name.endswith(".tmp")
        )
        if not p_files and target == "passages":
            raise FileNotFoundError(f"未在 {seed_dir} 找到 passages_*.json 文件")
        selected["passages"].extend(p_files)

    return selected


def run_preimport_validation(files_by_mod: dict[str, list[Path]]) -> bool:
    """Validate all selected seed files using scripts/validate_data.py before importing."""
    reports: list[validate_data.ValidationReport] = []
    for p in files_by_mod["words"]:
        reports.append(validate_data.validate_words_file(p))
    for p in files_by_mod["grammar"]:
        reports.append(validate_data.validate_grammar_file(p))
    for p in files_by_mod["passages"]:
        reports.append(validate_data.validate_passages_file(p))

    if not reports:
        print("[ERROR] 未找到任何待导入的数据文件。")
        return False

    all_ok = True
    print("=== 第 1 步：导入前数据红线校验 ===")
    for r in reports:
        validate_data._print_report(r)
        if not r.ok:
            all_ok = False
    return all_ok


def transform_words(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Map words_5500.json records to `public.words` columns."""
    rows: list[dict[str, Any]] = []
    for item in items:
        rows.append(
            {
                "word": str(item["word"]).strip().lower(),
                "phonetic": str(item.get("phonetic") or ""),
                "pos": str(item.get("pos") or ""),
                "meaning": str(item["meaning"]).strip(),
                "uncommon_meaning": str(item.get("uncommon_meaning") or ""),
                "freq_years": str(item.get("freq_years") or ""),
                "example_en": str(item.get("example_en") or ""),
                "example_cn": str(item.get("example_cn") or ""),
                "exam_scope": str(item.get("exam_scope") or "both"),
                "freq_count": int(item.get("freq_count") or 0),
                "difficulty_level": str(item.get("difficulty_level") or "core"),
            }
        )
    return rows


def transform_grammar(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Map grammar_questions.json camelCase objects to `public.grammar_questions` snake_case rows."""
    rows: list[dict[str, Any]] = []
    for idx, q in enumerate(items, start=1):
        default_reason = q.get("defaultReason")
        if default_reason is None:
            default_reason = q.get("default_reason")

        focus_text = q.get("focusText")
        if focus_text is None:
            focus_text = q.get("focus_text", "")

        sub_questions = q.get("subQuestions")
        if sub_questions is None:
            sub_questions = q.get("sub_questions", [])

        raw_source_year = q.get("sourceYear", q.get("source_year"))
        source_year = int(raw_source_year) if raw_source_year is not None else None

        raw_sort_order = q.get("sortOrder", q.get("sort_order"))
        sort_order = int(raw_sort_order) if raw_sort_order is not None else idx

        rows.append(
            {
                "id": str(q["id"]).strip(),
                "category": str(q["category"]).strip(),
                "subtopic": str(q["subtopic"]).strip(),
                "tag": str(q["tag"]).strip(),
                "default_reason": str(default_reason or "").strip(),
                "sentence": str(q["sentence"]),
                "focus_text": str(focus_text or ""),
                "intent": str(q.get("intent") or ""),
                "point": str(q.get("point") or ""),
                "meaning": str(q.get("meaning") or ""),
                "sub_questions": sub_questions,
                "source_year": source_year,
                "sort_order": sort_order,
            }
        )
    return rows


def load_and_dedup_passages(files: list[Path]) -> list[dict[str, Any]]:
    """Load all passages_*.json files and deduplicate by (exam_type, year, label)."""
    by_key: dict[tuple[str, int, str], dict[str, Any]] = {}
    for fp in files:
        items = _load_json_list(fp, list_key="passages")
        for p in items:
            key = (str(p["exam_type"]), int(p["year"]), str(p["label"]).strip())
            if key in by_key:
                print(f"[WARN] {fp.name} 中存在重复篇目键 {key}，已按后者覆盖去重")
            by_key[key] = p
    return list(by_key.values())


def transform_passages_main(passages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Map passage objects to `public.passages` rows (omitting GENERATED difficulty_stars)."""
    rows: list[dict[str, Any]] = []
    for p in passages:
        rows.append(
            {
                "exam_type": str(p["exam_type"]).strip(),
                "year": int(p["year"]),
                "exam_date": str(p["exam_date"]).strip(),
                "label": str(p["label"]).strip(),
                "category": str(p.get("category") or "综合阅读").strip(),
                "avg_score": round(float(p.get("avg_score", 6.0)), 1),
                "title": str(p["title"]).strip(),
            }
        )
    return rows


def transform_passage_children(
    passages: list[dict[str, Any]],
    passage_id_map: dict[tuple[str, int, str], int],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Build `passage_sentences` and `passage_questions` rows using resolved `passage_id`."""
    sentence_rows: list[dict[str, Any]] = []
    question_rows: list[dict[str, Any]] = []

    for p in passages:
        key = (str(p["exam_type"]).strip(), int(p["year"]), str(p["label"]).strip())
        if key not in passage_id_map:
            raise KeyError(f"未能从 Supabase 获取文章主键 passage_id: {key}")
        pid = passage_id_map[key]

        for s in p.get("sentences", []):
            sentence_rows.append(
                {
                    "passage_id": pid,
                    "para_index": int(s["para_index"]),
                    "sent_index": int(s["sent_index"]),
                    "text_en": str(s["text_en"]),
                    "text_cn": str(s["text_cn"]),
                    "key_words": s.get("key_words", []),
                }
            )

        for q in p.get("questions", []):
            question_rows.append(
                {
                    "passage_id": pid,
                    "q_num": int(q["q_num"]),
                    "stem": str(q["stem"]),
                    "options": q["options"],
                    "answer": int(q["answer"]),
                    "locate": str(q.get("locate") or ""),
                    "explanation": str(q.get("explanation") or ""),
                }
            )

    return sentence_rows, question_rows


def chunked(rows: list[dict[str, Any]], batch_size: int) -> Iterable[list[dict[str, Any]]]:
    for i in range(0, len(rows), batch_size):
        yield rows[i : i + batch_size]


def upsert_in_batches(
    client: Any,
    table_name: str,
    rows: list[dict[str, Any]],
    on_conflict: str,
    batch_size: int,
    retries: int = 3,
) -> list[dict[str, Any]]:
    """Upsert rows in chunks with retry and per-batch progress output."""
    if not rows:
        print(f"  [{table_name}] 0 条记录，跳过")
        return []

    total_rows = len(rows)
    total_batches = (total_rows + batch_size - 1) // batch_size
    returned_rows: list[dict[str, Any]] = []
    done = 0

    for b_idx, batch in enumerate(chunked(rows, batch_size), start=1):
        last_err: Exception | None = None
        for attempt in range(retries):
            try:
                resp = (
                    client.table(table_name)
                    .upsert(batch, on_conflict=on_conflict)
                    .execute()
                )
                data = getattr(resp, "data", None) or []
                returned_rows.extend(data)
                break
            except Exception as exc:
                last_err = exc
                if attempt < retries - 1:
                    time.sleep(1.0 * (2**attempt))
        else:
            raise RuntimeError(
                f"[{table_name}] 批次 {b_idx}/{total_batches} upsert 失败: {last_err}"
            ) from last_err

        done += len(batch)
        print(f"  [{table_name}] 批次 {b_idx}/{total_batches} — 已处理 {done}/{total_rows} 条")

    return returned_rows


def resolve_passage_id_map(
    client: Any,
    upserted_rows: list[dict[str, Any]],
    expected_keys: list[tuple[str, int, str]],
) -> dict[tuple[str, int, str], int]:
    """Extract (exam_type, year, label) -> id map from upsert results, falling back to SELECT."""
    id_map: dict[tuple[str, int, str], int] = {}
    for row in upserted_rows:
        if all(k in row for k in ("id", "exam_type", "year", "label")):
            key = (str(row["exam_type"]), int(row["year"]), str(row["label"]).strip())
            id_map[key] = int(row["id"])

    missing = [k for k in expected_keys if k not in id_map]
    if missing:
        resp = client.table("passages").select("id,exam_type,year,label").execute()
        for row in getattr(resp, "data", None) or []:
            key = (str(row["exam_type"]), int(row["year"]), str(row["label"]).strip())
            id_map[key] = int(row["id"])

    return id_map


def fetch_cloud_counts(client: Any) -> dict[str, int]:
    """Query exact cloud row counts for all 5 public tables."""
    counts: dict[str, int] = {}
    for table_name in PUBLIC_TABLES:
        resp = (
            client.table(table_name)
            .select("id", count="exact")
            .limit(0)
            .execute()
        )
        counts[table_name] = int(getattr(resp, "count", 0) or 0)
    return counts


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="考研英语 App · Supabase 公共题库幂等批量导入脚本"
    )
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument(
        "--only",
        choices=("words", "grammar", "passages"),
        help="仅导入指定模块（words / grammar / passages）",
    )
    scope.add_argument(
        "--all",
        action="store_true",
        help="导入全部 3 类公共题库（默认行为）",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=300,
        help="单批 upsert 记录数（默认 300，建议 200~500）",
    )
    parser.add_argument(
        "--seed-dir",
        type=Path,
        default=ROOT_DIR / "data_seed",
        help="种子 JSON 目录（默认 data_seed）",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="仅执行红线校验与字段映射预览，不连接或写入 Supabase",
    )
    return parser.parse_args()


def run_import(args: argparse.Namespace, client_factory: Callable[[str, str], Any] | None = None) -> int:
    if args.batch_size < 1 or args.batch_size > 1000:
        print("[ERROR] --batch-size 必须在 1..1000 之间。")
        return 1

    target = args.only or "all"
    seed_dir = args.seed_dir
    if not seed_dir.exists():
        print(f"[ERROR] 种子目录不存在: {seed_dir}")
        return 1

    files_by_mod = discover_seed_files(seed_dir, target)
    if not run_preimport_validation(files_by_mod):
        print("\n[ABORT] 数据红线校验未通过，已中止导入，未对 Supabase 执行任何写入。")
        return 1

    print("\n=== 第 2 步：数据清洗映射与汇总 ===")
    word_rows: list[dict[str, Any]] = []
    grammar_rows: list[dict[str, Any]] = []
    passages_raw: list[dict[str, Any]] = []
    passage_main_rows: list[dict[str, Any]] = []

    if files_by_mod["words"]:
        raw_words = []
        for wf in files_by_mod["words"]:
            raw_words.extend(_load_json_list(wf, list_key="words"))
        word_rows = transform_words(raw_words)
        print(f"  [words] 待导入: {len(word_rows)} 条")

    if files_by_mod["grammar"]:
        raw_grammar = []
        for gf in files_by_mod["grammar"]:
            raw_grammar.extend(_load_json_list(gf, list_key="questions"))
        grammar_rows = transform_grammar(raw_grammar)
        print(f"  [grammar_questions] 待导入: {len(grammar_rows)} 条")

    if files_by_mod["passages"]:
        passages_raw = load_and_dedup_passages(files_by_mod["passages"])
        passage_main_rows = transform_passages_main(passages_raw)
        est_sents = sum(len(p.get("sentences", [])) for p in passages_raw)
        est_qs = sum(len(p.get("questions", [])) for p in passages_raw)
        file_names = ", ".join(p.name for p in files_by_mod["passages"])
        print(
            f"  [passages*] 扫描文件: [{file_names}] -> "
            f"passages={len(passage_main_rows)}, passage_sentences={est_sents}, passage_questions={est_qs}"
        )

    if args.dry_run:
        print("\n[DRY-RUN] 红线校验与字段映射全部通过，未连接 Supabase。")
        return 0

    load_dotenv(ROOT_DIR / ".env")
    supabase_url = os.getenv("SUPABASE_URL", "").strip()
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if supabase_url in PLACEHOLDER_URLS or service_key in PLACEHOLDER_KEYS:
        print(
            "\n[ERROR] 未检测到有效的 SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY。\n"
            "请先复制 .env.example 为 .env 并填入 Supabase 项目 URL 与 service_role 密钥。"
        )
        return 1

    factory = client_factory or _import_supabase_create_client()
    client = factory(supabase_url, service_key)

    print(f"\n=== 第 3 步：开始分批幂等 Upsert (batch_size={args.batch_size}) ===")
    local_counts: dict[str, int] = {}

    if word_rows:
        upsert_in_batches(
            client, "words", word_rows, on_conflict="word", batch_size=args.batch_size
        )
        local_counts["words"] = len(word_rows)

    if grammar_rows:
        upsert_in_batches(
            client,
            "grammar_questions",
            grammar_rows,
            on_conflict="id",
            batch_size=args.batch_size,
        )
        local_counts["grammar_questions"] = len(grammar_rows)

    if passage_main_rows:
        upserted_passages = upsert_in_batches(
            client,
            "passages",
            passage_main_rows,
            on_conflict="exam_type,year,label",
            batch_size=args.batch_size,
        )
        expected_keys = [
            (r["exam_type"], r["year"], r["label"]) for r in passage_main_rows
        ]
        id_map = resolve_passage_id_map(client, upserted_passages, expected_keys)
        sent_rows, q_rows = transform_passage_children(passages_raw, id_map)

        upsert_in_batches(
            client,
            "passage_sentences",
            sent_rows,
            on_conflict="passage_id,para_index,sent_index",
            batch_size=args.batch_size,
        )
        upsert_in_batches(
            client,
            "passage_questions",
            q_rows,
            on_conflict="passage_id,q_num",
            batch_size=args.batch_size,
        )
        local_counts["passages"] = len(passage_main_rows)
        local_counts["passage_sentences"] = len(sent_rows)
        local_counts["passage_questions"] = len(q_rows)

    print("\n=== 第 4 步：云端最终行数核对 ===")
    cloud_counts = fetch_cloud_counts(client)
    print(f"{'数据表名':<22} | {'本次处理行数':>12} | {'Supabase 云端总行数':>18}")
    print("-" * 60)
    for t in PUBLIC_TABLES:
        loc = str(local_counts[t]) if t in local_counts else "-"
        print(f"{t:<22} | {loc:>12} | {cloud_counts[t]:>18}")

    print("\n[DONE] Supabase 幂等批量导入完成。")
    return 0


def main() -> int:
    configure_console_encoding()
    args = parse_args()
    return run_import(args)


if __name__ == "__main__":
    sys.exit(main())
