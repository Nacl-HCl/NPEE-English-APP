# 词透 · 考研英语自托管学习 App

「词透」是一款面向考研英语一 / 英语二备考的轻量级全栈学习应用，提供**背单词（四选一 + 费曼到期复习）**、**阅读理解（真题精读 + 逐句查词 + 错题/收藏）**、**语法长难句专项（一题三问大题制）**与**个人词库云端同步**功能，基于 **Supabase + Vite + Capacitor** 构建，支持一键打包通用 Android APK。

---

## 核心安全设计：Bring Your Own Backend（BYOB）

本项目采用**完全自托管（自带后端）**开源模式：

- 公开仓库源码与 GitHub Releases 发布的通用 `.apk` **不包含任何作者个人的 `SUPABASE_URL`、`ANON_KEY` 或后端密钥**。
- 每位用户下载通用 APK 后，连接**自己创建的免费 Supabase 项目**，数据完全由个人掌控，并通过 Supabase Auth + PostgreSQL RLS（行级安全策略）实现多用户隔离。
- 配置仅保存在当前设备的 `localStorage`（`supabase_url` 与 `supabase_anon_key`）中，可随时切换或清除。

---

## 自托管使用流程（4 步快速上手）

### 第 1 步：注册免费 Supabase 并创建项目

1. 前往 [Supabase](https://supabase.com/) 注册免费账号并新建一个 Project。
2. 进入控制台 **Project Settings → API**，记录以下两项信息：
   - **Project URL**（形如 `https://your-project-ref.supabase.co`）
   - **Project API Keys** 中的 `anon` / `publishable` 公钥

### 第 2 步：运行数据库建表脚本 `supabase/schema.sql`

1. 在 Supabase 控制台打开 **SQL Editor**。
2. 复制仓库中的 [`supabase/schema.sql`](supabase/schema.sql) 全部内容并点击 **Run** 执行。
   - 脚本会自动启用 `pg_trgm` 扩展，创建公共题库层（5 张表）与用户进度层（6 张表），并配置好完整的 RLS 读写权限。

### 第 3 步（可选）：导入自己的词库与真题语料

> 如需内置词库与历年阅读真题，请先将自备的种子数据放入本地 `data_seed/` 目录（该目录默认被 `.gitignore` 忽略，不会随代码提交）。

1. 安装 Python 依赖并配置本地环境变量：
   ```powershell
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```
2. 编辑 `.env`，填入你的 `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`（仅用于本地脚本批量导入，切勿写入前端或提交到 Git）。
3. 校验并幂等导入数据到你的 Supabase：
   ```powershell
   # 先做红线格式校验（不写入数据库）
   python scripts/validate_data.py --all

   # 试跑字段映射（Dry-run）
   python scripts/import_to_supabase.py --all --dry-run

   # 正式幂等批量导入
   python scripts/import_to_supabase.py --all
   ```
   - 如需基于开源真题语料配合大模型 API 批量清洗生成阅读理解种子数据，可参考 [`scripts/build_all_passages.py`](scripts/build_all_passages.py)。

### 第 4 步：下载安装通用 APK 并连接后端

1. 前往本仓库 **GitHub Releases** 页面，下载最新通用安装包 `kaoyan-english-v*.apk` 并安装到 Android 手机。
2. 首次打开 App 时，会自动弹出 **「连接你的 Supabase」** 配置卡片：
   - 填入第 1 步记录的 **Project URL** 和 **Anon Key**。
   - 点击 **「测试连接并保存」**，系统会校验格式、连通性与 `words` 表就绪状态。
3. 保存后进入邮箱密码登录 / 注册页面（新用户注册后即可开始同步生词本与做题进度）。
4. 日后如需更换后端，可在登录页底部点击 **「切换/修改服务器配置」**，或进入应用后点击顶栏 **「服务器」** 按钮随时修改或清除本地配置。

---

## 本地开发与自行编译 APK

### 1. 环境要求

- Node.js 20+（本地开发与 Vite 构建）
- Java 17（Android Gradle 构建）与 Android SDK（仅本地编译 APK 时需要）

### 2. 本地 Web 调试

```powershell
npm install
npm run dev
```

> 本地开发调试时，可选在 `.env` 中配置 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY` 作为回退默认值（前端优先级：`localStorage` > `VITE_*` 环境变量）。**公开发布或自行打包通用 APK 前，请确保未设置任何 `VITE_SUPABASE_*` 变量。**

### 3. 构建通用前端产物并同步 Capacitor Android

```powershell
npm run build
npx cap sync android
```

### 4. 通过 GitHub Actions 自动编译发布通用 APK

仓库已内置 [`.github/workflows/release-apk.yml`](.github/workflows/release-apk.yml)：

- 推送 `v*` 标签（如 `git tag v0.1.0 && git push origin v0.1.0`）或在 GitHub Actions 页面手动触发 `workflow_dispatch`。
- 工作流将在不注入任何个人 Supabase Secrets 的前提下构建通用 `dist/` 产物，执行密钥泄漏检查后通过 `./gradlew assembleDebug` 生成 `kaoyan-english-<version>.apk` 并自动发布到 GitHub Releases。

---

## 致谢与语料来源说明

- **历年考研阅读真题语料**：感谢开源项目 [`exam-data/structured-kaoyan-english`](https://github.com/exam-data/structured-kaoyan-english) 提供的结构化考研英语历年真题数据。
- **考研词汇与词典生态**：感谢开源考研核心词表与社区公开英文词典项目（如 ECDICT 等开源词典数据生态）提供的释义、音标与例句参考。
- **版权与合规声明**：本仓库遵循开源与版权合规原则，**不直接分发**第三方完整词库与真题数据包（`data_seed/` 已在 `.gitignore` 中严格排除），仅提供前端应用源码、空数据库结构 [`supabase/schema.sql`](supabase/schema.sql) 及数据校验/导入工具脚本。
- **技术栈**：[Supabase](https://supabase.com/)、[Vite](https://vite.dev/)、[Capacitor](https://capacitorjs.com/)。
