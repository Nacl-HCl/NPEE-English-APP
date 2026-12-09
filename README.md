# 词透 · 考研英语自托管学习 App

**「词透」** 是一款面向考研英语一 / 英语二备考的轻量级云端学习应用，基于 **Supabase + Vite + Capacitor** 构建，支持一键打包通用 Android APK。

---

## 核心功能一览

- **背单词（四选一刷词 + 费曼到期复习）**
  - 按考频与真题年份刷词，支持发音、熟词僻义、真题例句及词库检索收藏。
  - 基于费曼复述与艾宾浩斯遗忘曲线（`1 / 2 / 4 / 7 / 15 / 30` 天周期）追踪到期复习。
- **阅读理解（英语一 / 英语二真题精读）**
  - 按主题分类浏览历年真题，展示难度星级与平均分参考。
  - 支持逐句中英对照、真题高频词高亮、文内**点词即查**并一键收纳到个人词库，以及错题集与收藏夹。
- **语法专项（长难句一题三问大题制）**
  - 覆盖**句子成分**、**时态**、**固定搭配**三大模块，自动归类错题原因并支持复盘重练。
- **个人词库与每日配额云端同步**
  - 区分「阅读收纳」与「背单词收藏」，支持自定义费曼笔记及每日学习目标配额，跨设备实时同步。

---

## 自托管架构与安全说明（Bring Your Own Backend）

本项目采用**完全自托管（BYOB：自带后端）**模式：

1. **零内置密钥**：公开仓库源码与 GitHub Releases 产出的通用 `.apk` **不包含任何作者个人的 `SUPABASE_URL`、`ANON_KEY` 或服务端密钥**。
2. **数据完全私有**：每位用户连接自己创建的免费 Supabase 项目，题库与个人进度完全由你掌控。
3. **行级安全隔离（RLS）**：[supabase/schema.sql](supabase/schema.sql) 已为全部用户进度表启用 PostgreSQL Row Level Security，即便是多人共用同一个 Supabase 实例（例如小范围分享给同学/朋友使用同一套词库与真题），每个注册账号的生词本、错题集和复习进度也**完全隔离、互不可见**。
4. **本地配置存储**：App 内填写的 `Project URL` 与 `Anon Key` 仅保存在当前设备的 `localStorage`（`supabase_url` / `supabase_anon_key`）中，可随时切换或清除。

---

## 完整配置流程（5 步从零上手）

### Step 1：注册免费 Supabase 并创建项目

1. 打开 [Supabase 官网](https://supabase.com/)，使用 GitHub 账号或邮箱免费注册并登录。
2. 点击 **New project**：
   - **Organization**：选择默认组织即可。
   - **Name**：自定义项目名（如 `kaoyan-english`）。
   - **Database Password**：设置一个强密码并妥善保存。
   - **Region**：国内用户建议选择距离较近的亚太节点（如 `Singapore` 或 `Tokyo`）。
3. 点击 **Create new project**，等待约 1~2 分钟直到项目初始化完成。

---

### Step 2：初始化数据库表结构与 RLS 权限

1. 在 Supabase 左侧导航栏点击 **SQL Editor** → **New query**。
2. 打开仓库内的 [`supabase/schema.sql`](supabase/schema.sql)，全选复制全部 SQL 内容并粘贴进编辑器。
3. 点击右下角 **Run** 执行（提示 `Success. No rows returned` 即表示成功）。

执行完成后，进入左侧 **Table Editor** 应能看到以下 **11 张表**：
- **公共题库层（5 张表，登录用户只读）**：`words`、`passages`、`passage_sentences`、`passage_questions`、`grammar_questions`
- **用户进度层（6 张表，按 `user_id` 行级隔离）**：`notebook_items`、`practice_quotas`、`reading_mistakes`、`reading_favorites`、`grammar_mistakes`、`feynman_review_logs`

---

### Step 3：获取 Project URL 与 API Keys

打开 Supabase 左侧底部 **Project Settings（齿轮图标）**，分别记录以下两项：

1. **获取 Project URL**
   - 进入 **Settings → Data API**，复制页面顶部的 API URL。
   - **重要提示**：如果页面显示的是带 `/rest/v1` 后缀的地址（例如 `https://xxxxxxxxxxxx.supabase.co/rest/v1/`），**请只保留前面的根域名 `https://xxxxxxxxxxxx.supabase.co`**（新版 App 也已内置自动裁剪 `/rest/v1` 后缀的容错处理）。

2. **获取 Publishable / Anon Key**
   - 进入 **Settings → API Keys**：
     - 复制 **Publishable key** 下方的 `sb_publishable_...`（或者在 Legacy API Keys 中复制 `anon` `public` Key）。
   - **安全警告（必读）**：
     - ⚠️ **`Publishable key` / `anon` key** 才可以填入手机 App 或前端配置。
     - ⛔ **严禁将 `Secret keys`（`sb_secret_...` / `service_role`）填入手机 App！** 该密钥拥有绕过 RLS 权限的最高管理权，仅用于本地 Python 导入脚本。

---

### Step 4：导入词库与真题数据包（3 种方式任选）

> 若仅希望先体验，**语法练习**已自带前端兜底题库；若要完整使用 **5500 考研词汇** 与 **历年阅读真题**，最推荐直接用下方的 **方式 A（纯 SQL 导入包）**，全程无需安装 Python。

#### 方式 A：使用纯 SQL 导入包（强烈推荐 · 零 Python 环境 · 纯浏览器操作）

1. 前往本仓库专用题库发布页 **[`data-seed` Release](https://github.com/Nacl-HCl/NPEE-English-APP/releases/tag/data-seed)**（与 APK 版本解耦的固定数据包仓库），下载附件 **`data_seed_sql.zip`** 并解压，里面包含 6 个已拆分好的幂等 SQL 文件：
   - `01_words_part1.sql`、`02_words_part2.sql`、`03_words_part3.sql`（5500+ 高频词库）
   - `04_passages_part1.sql`、`05_passages_part2.sql`（历年阅读真题）
   - `06_grammar.sql`（语法三大专项大题库）
2. 打开 Supabase 控制台左侧 **SQL Editor → New query**，**按 `01` → `06` 的顺序**依次将每个 `.sql` 文件拖入编辑器（或全选粘贴内容）并点击右下角 **Run**（全部采用 `ON CONFLICT DO UPDATE` 幂等写法，可安全重复执行）。
3. 全部提示 `Success` 后，可再新建一条查询运行下方 SQL 核对入库行数：
   ```sql
   SELECT 'words' AS table_name, COUNT(*) AS rows FROM public.words
   UNION ALL SELECT 'passages', COUNT(*) FROM public.passages
   UNION ALL SELECT 'passage_sentences', COUNT(*) FROM public.passage_sentences
   UNION ALL SELECT 'passage_questions', COUNT(*) FROM public.passage_questions
   UNION ALL SELECT 'grammar_questions', COUNT(*) FROM public.grammar_questions
   ORDER BY table_name;
   ```

#### 方式 B：通过 Python 脚本导入 JSON 种子包 `data_seed.zip`（适合开发者）

1. **下载种子数据包**：前往本仓库专用题库发布页 **[`data-seed` Release](https://github.com/Nacl-HCl/NPEE-English-APP/releases/tag/data-seed)**，下载附件 `data_seed.zip`，将其解压到项目根目录，确保目录结构如下：
   ```text
   data_seed/
   ├── words_5500.json
   ├── passages_batch1.json
   ├── passages_batch2.json
   └── grammar_questions.json
   ```
2. **准备 Python 环境与 `.env`**：需要 Python 3.10+：
   ```powershell
   # Windows PowerShell（macOS/Linux 用 python3 / cp）
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```
   用编辑器打开项目根目录的 `.env`，填入你在 Step 3 获取的个人后端信息：
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=sb_secret_你的SecretKey
   ```
   > `SUPABASE_SERVICE_ROLE_KEY` 对应 Supabase 控制台 **Settings → API Keys → Secret keys** 中的 `sb_secret_...`（或 Legacy `service_role` key）。`.env` 已被 `.gitignore` 严格忽略，不会提交到 Git。

3. **校验并幂等批量导入**：
   ```powershell
   # 1) 红线校验种子 JSON 格式（不连接数据库）
   python scripts/validate_data.py --all

   # 2) Dry-run 试跑字段映射（不写入数据库）
   python scripts/import_to_supabase.py --all --dry-run

   # 3) 正式幂等导入到你的 Supabase（可安全重复执行，自动去重更新）
   python scripts/import_to_supabase.py --all
   ```
   也支持按模块单独或增量导入：
   ```powershell
   python scripts/import_to_supabase.py --only words
   python scripts/import_to_supabase.py --only passages
   python scripts/import_to_supabase.py --only grammar
   ```

#### 方式 C：自行抓取并借助大模型重建阅读真题包（进阶）

如果你想基于开源真题语料自己生成逐句翻译、核心词高亮和题目解析，可在 `.env` 中配置 `LLM_BASE_URL`、`LLM_API_KEY` 与 `LLM_MODEL`，然后运行：

```powershell
python scripts/build_all_passages.py
```

脚本内置断点续传与 [`scripts/validate_data.py`](scripts/validate_data.py) 自动质量校验，生成后可使用 `import_to_supabase.py` 导入，或运行 [`scripts/export_seed_sql.py`](scripts/export_seed_sql.py) 导出纯 SQL 包。

---

### Step 5：安装通用 APK 并连接使用

1. **下载安装包**：前往本仓库 **[Latest Release](https://github.com/Nacl-HCl/NPEE-English-APP/releases/latest)**，下载最新的 `kaoyan-english-v*.apk` 到 Android 手机并安装。
   > 注：Release 中附带的 `*.apk.sha256`、`web-bundle.zip` 与 `version.json` 为校验及应用内自动更新文件，手机首次手动安装无需下载；若你使用别人分享的现有 Supabase 实例（仅连接对方地址与 Key），也无需再导入 Step 4 数据包。
2. **连接你的 Supabase**：
   - 首次打开 App 会进入 **「连接你的 Supabase」** 配置界面。
   - 填入 Step 3 记下的 **Project URL** 与 **Publishable / Anon Key**。
   - 点击 **「测试连接并保存」**，系统会自动验证 URL 格式、Key 权限及 `words` 表是否存在。
3. **注册 / 登录账号（Supabase 邮件验证与自定义 SMTP 配置）**：
   免费版 Supabase 默认开启邮箱验证码确认，且自带测试 SMTP 每小时限流极严（容易发不出验证码）。你可以按以下**两种方案任选其一**：
   - **方案 1：个人自用免验证（最省事）**
     - 进入 Supabase 控制台 **Authentication → Sign In / Providers → Email**，关闭 **`Confirm email`** 开关并保存。
     - 关闭后，在 App 注册页填好邮箱与密码即可直接登录同步，无需等待邮件验证码。
   - **方案 2：开启邮箱验证码注册（配置自定义 SMTP，推荐多人共用时使用）**
     1. 进入 Supabase 控制台 **Authentication → Emails → SMTP Settings**，打开右上角 **`Enable custom SMTP`** 开关。
     2. 以国内常用的 **QQ 邮箱** 为例，按下方对照表填写（163 邮箱同理，Host 改为 `smtp.163.com`，端口同样为 `465`）：
        | 配置项 | 填写示例 / 说明 |
        | --- | --- |
        | **Sender email address** | 你的发信邮箱（如 `your-email@qq.com`） |
        | **Sender name** | 收件箱显示的发件人名称（如 `词透` 或 `考研英语`） |
        | **Host** | `smtp.qq.com` |
        | **Port number** | `465` |
        | **Username** | 你的 QQ 邮箱（与发信邮箱一致，如 `your-email@qq.com`） |
        | **Password** | **16 位邮箱 SMTP 授权码**（⚠️ **不是 QQ 登录密码**！获取方式：网页登录 QQ 邮箱 → **设置 → 账号与安全 / 账户** → 开启 **POP3/SMTP 服务** → **生成授权码**） |
     3. 填写完成后点击右下角 **Save changes** 保存。
     4. 确保 **Authentication → Emails → Templates → Confirm signup** 邮件正文模板中包含 `{{ .Token }}`（App 注册页输入的是邮件里的数字验证码，而非点击确认链接）。
4. **随时切换后端**：
   - 在登录页底部点击 **「切换/修改服务器配置」**，或进入应用后点击顶栏 **「服务器」** 按钮，均可随时更换连接的 Supabase 实例或清除本地配置。

---

## 常见问题排查（FAQ）

| 现象 / 提示 | 原因与排查方法 |
| --- | --- |
| **已连接到 Supabase，但尚未建表（缺少 `words` 表）** | 尚未在 Supabase SQL Editor 运行 [`supabase/schema.sql`](supabase/schema.sql)，回到 Step 2 执行建表脚本即可。 |
| **Anon Key 无效或权限不足** | 请核对填写的是 **Publishable key**（`sb_publishable_...`）或 Legacy `anon` key，确认前后没有多复制空格，且没有误填 `Secret key`。 |
| **无法连接到该 Supabase 地址** | 检查 `Project URL` 是否以 `https://` 开头、是否拼写错误，以及手机当前网络是否能正常访问 Supabase 服务。 |
| **登录成功但背单词 / 阅读理解显示为空** | 你的 Supabase 刚建好空表、尚未导入公共题库，请按 Step 4 的 **方式 A** 在 SQL Editor 导入 `data_seed_sql.zip`（或按方式 B 运行 `import_to_supabase.py --all`）。 |
| **注册时收不到验证码或提示发送受限** | 触发了 Supabase 免费版自带 SMTP 限流。请按 Step 5 选择 **方案 1**（关闭 `Confirm email` 免验证）或 **方案 2**（在 `Authentication → Emails → SMTP Settings` 配置自己的 QQ/163 自定义 SMTP 与 16 位授权码，并确认 `Confirm signup` 模板含 `{{ .Token }}`）。 |
| **运行 `import_to_supabase.py` 报错缺少 `.env` 配置** | 确认已在根目录复制 `.env.example` 为 `.env`，并正确填写 `SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY`。 |

---

## 本地开发与自行打包 APK

### 1. 环境要求

- **Node.js 20+**（推荐 Node 22）
- **Java 17 (JDK 17)** 与 Android SDK（仅本地执行 Gradle 编译 APK 时需要；本项目使用 Capacitor v6 以兼容 Java 17）

### 2. 本地 Web 开发调试

```powershell
npm install
npm run dev
```

> 本地开发时，可在 `.env` 中临时配置 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY` 作为默认回退（前端读取优先级：`localStorage` > `VITE_*` 环境变量）。**公开发布或自行构建通用 APK 前，严禁设置 `VITE_SUPABASE_*` 变量。**

### 3. 构建通用前端产物并同步 Android 工程

```powershell
npm run build
npx cap sync android
```

### 4. 自动构建发布、覆盖安装与 App 内热更新（一次配置，终身免卸载）

仓库已内置 [`.github/workflows/release-apk.yml`](.github/workflows/release-apk.yml)，支持：
- **固定 Release 签名**：保证后续所有 APK 均可**直接覆盖安装**，保留 `localStorage` 中的 Supabase 配置与登录态；
- **GitHub Pages 前端热更新（OTA）**：仅修改 `frontend/` 时秒级同步 UI 与功能，无需重下 APK；
- **App 内 APK 覆盖升级兜底**：若改动了原生代码/图标/权限并调高 [`version.config.json`](version.config.json) 中的 `minNativeVersionCode`，App 会自动下载新版 APK 并拉起系统覆盖安装。

#### 一次性初始化配置（首次发布前执行一次即可）

1. **本地生成永久 Release 签名证书（`.jks`）并转 Base64**（需使用 JDK 自带 `keytool`）：
   ```powershell
   # 1) 生成签名证书（请自行保管密码与 .jks 文件，切勿提交到 Git）
   keytool -genkeypair -v -keystore citou-release.jks -alias citou -keyalg RSA -keysize 2048 -validity 10000

   # 2) 将证书转为单行 Base64 并复制到剪贴板
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("citou-release.jks")) | Set-Clipboard
   ```
2. **在 GitHub 仓库添加 4 个 Secrets**（**Settings → Secrets and variables → Actions → New repository secret**）：
   - `ANDROID_KEYSTORE_BASE64`：上一步剪贴板里的 Base64 字符串
   - `ANDROID_KEYSTORE_PASSWORD`：证书库密码（store password）
   - `ANDROID_KEY_ALIAS`：证书别名（上面示例为 `citou`）
   - `ANDROID_KEY_PASSWORD`：密钥密码（key password）
3. **开启 GitHub Pages 热更新分发**（**Settings → Pages → Build and deployment → Source** 选择 **`GitHub Actions`**）。

> 注：以上仅托管公开的前端静态构建产物与通用 APK，**不会改变或迁移你的 Supabase 后端**。

#### 日常发版方式

- **纯前端改版 / 修 Bug（推荐，约 30 秒，手机 App 内自动热更新）**：
  - 打开 GitHub **Actions → Build & Release Universal Android APK → Run workflow**，勾选 **`ota_only = true`**（可选填 `release_notes`）。
- **全量发版（含新 APK，发布到 GitHub Releases 并同步热更新）**：
  - 推送 `v*` 标签（例如 `git tag v0.2.0 && git push origin v0.2.0`），或在 **Run workflow** 填写 `version` 并勾选 `publish_release = true`。
  - 若本次修改了 Android 原生插件、图标或权限，记得先递增 [`version.config.json`](version.config.json) 的 `minNativeVersionCode`，使旧客户端触发 APK 覆盖升级。

---

## 仓库目录结构

```text
.
├── .github/workflows/
│   └── release-apk.yml          # GitHub Actions 通用 APK 自动构建与发布工作流
├── android/                     # Capacitor Android 原生工程
├── frontend/                    # 前端源码（HTML / CSS / 原生 JS + Vite 入口）
│   ├── main.js                  # Vite 模块入口
│   ├── supabase_client.js       # 运行时动态配置（localStorage > VITE_*）与连通性测试
│   ├── supabase_api.js          # Supabase Auth 与业务数据读写适配层
│   ├── grammar_data.js          # 语法分类元数据与前端兜底题库
│   └── app.js                   # 主交互逻辑
├── scripts/
│   ├── build_all_passages.py    # 开源真题抓取与 LLM 精校生成脚本（可选）
│   ├── validate_data.py         # 种子数据红线格式校验脚本
│   ├── import_to_supabase.py    # Supabase 公共题库幂等批量导入脚本
│   └── export_seed_sql.py       # 生成纯 SQL 幂等导入包（data_seed_sql.zip）
├── supabase/
│   └── schema.sql               # PostgreSQL 建表与 RLS 安全策略脚本
├── .env.example                 # 环境变量模板
├── capacitor.config.json        # Capacitor 配置
├── package.json                 # Node 依赖与构建脚本
├── requirements.txt             # Python 导入脚本依赖
└── vite.config.js               # Vite 构建配置
```

---

## 致谢与版权声明

- **历年考研阅读真题语料**：感谢开源项目 [`exam-data/structured-kaoyan-english`](https://github.com/exam-data/structured-kaoyan-english) 提供的结构化考研英语历年真题数据。
- **考研词汇与词典生态**：感谢开源考研大纲词表与社区公开英文词典生态（如 ECDICT 等）提供的音标、释义与语料参考。
- **核心技术栈**：[Supabase](https://supabase.com/)、[Vite](https://vite.dev/)、[Capacitor](https://capacitorjs.com/)。
- **版权与使用声明**：本开源项目源码及配套数据包仅用于个人学习与技术交流，禁止用于商业用途；如涉及第三方版权问题，请联系仓库维护者处理或删除。
