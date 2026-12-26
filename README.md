# VC06 · AI 面试与简历工坊

《AI 氛围编程》课程课题 VC06 的期末交付源代码。**纯前端单页网页应用**，零依赖、无需安装、无需后端、不需要 API Key，双击 `index.html` 即可运行与演示。

## 运行方式

直接用浏览器打开 `index.html` 即可（推荐 Chrome / Edge 桌面端）。无需 `npm install`、无需启动服务、无需联网。

本地数据（面试对话、简历解析、复盘）保存在浏览器 `localStorage` 中，刷新或重启浏览器后仍可查看。

## 在手机上打开

- **最省事**：把 `standalone.html` 单独发到手机（微信/QQ/文件传输均可），用手机浏览器打开这一个文件即可，样式与功能齐全，无需带上其它文件。
- **用完整文件夹**：若把整个目录传到手机，需保证 `index.html`、`style.css`、`data.js`、`app.js` 在同一目录，再打开 `index.html`。
- 已做窄屏适配：单列卡片、按钮加大、输入框 16px（避免 iOS 聚焦自动放大）、表格可横向滑动。
- 注意：手机与电脑的 `localStorage` 各自独立，数据不跨设备同步（符合"本地持久化、无后端"的设定）。

## 文件结构

| 文件 | 作用 |
| ---- | ---- |
| `index.html` | 页面结构（四个页签：模拟面试 / 简历优化 / 对照表 / 历史记录） |
| `standalone.html` | 单文件版（CSS/JS 已内联）：手机上只发这一个文件即可直接打开，无需其它文件 |
| `style.css` | 浅色简洁样式，无外部 CDN |
| `data.js` | 4 个示例岗位题库（各含要求说明 + 8 道常问问题）、无关词库 |
| `app.js` | 面试流程、逐轮点评、复盘、简历字段抽取、改述对照、无关拦截、持久化 |
| `.gitignore` | 排除依赖、缓存、密钥、压缩包与大文件 |
| `README.md` | 本说明 |
| `scripts/quality-gate.sh` | 质量门禁：串联文件范围检查、密钥扫描、契约测试、冒烟测试、一致性对照测试，输出存入 `evidence/` |
| `scripts/pre-commit.sh` | 提交前钩子：文件范围校验 + 密钥扫描 + 冒烟测试，拦截违规提交 |
| `tests/contract.test.js` | 契约测试（5 项校验点，依据 `docs/API_CONTRACT.md`） |
| `tests/smoke.test.js` | 冒烟测试（2 条核心用例：主路径 + 失败路径） |
| `tests/consistency.test.js` | 一致性对照测试（10 项，不编造/不新增/缺失标记） |
| `tests/_harness.js` | 测试公共底座（加载真实 `data.js` + `app.js`） |
| `docs/API_CONTRACT.md` | 接口与数据契约约定（纯前端模块间数据契约） |
| `evidence/quality-gate-output.txt` | 最近一次质量门禁运行输出（录屏「工程证据」可展示） |

## 质量门禁与自测（期末演示「工程证据」）

需要 Node.js（仅运行测试用，网站本身零依赖、双击即开）。在仓库根目录执行：

```bash
bash scripts/quality-gate.sh     # 一键跑全部检查，输出自动写入 evidence/quality-gate-output.txt
bash scripts/pre-commit.sh       # 提交前检查
node tests/contract.test.js      # 契约测试：5 项校验点
node tests/smoke.test.js         # 冒烟测试：2 条核心用例
node tests/consistency.test.js   # 一致性对照：10 项，合规率 100%
```

门禁串联 5 项：**文件范围检查**（单文件 ≤2MB、仓库 ≤10MB）、**密钥扫描**（仓库内零硬编码密钥）、**契约测试**（5 项）、**冒烟测试**（主路径 + 失败路径）、**一致性对照测试**（10 项全合规）。`evidence/quality-gate-output.txt` 保存了真实运行输出，可作为录屏第④步「工程证据」现场展示。

## 与课题必做项对照

1. **≥4 个示例岗位、各含要求说明与 ≥8 道常问问题**：后端开发 / 前端开发 / 软件测试 / AI 应用开发，每个岗位 8 项考察要求 + 8 道常问问题。
2. **≥8 轮模拟面试（提问-回答-点评，逐轮推进）**：选岗位后固定 8 轮，提交回答即给点评与下一题。
3. **面试结束给复盘**：含「岗位看重什么」「本轮表现优点」「存在不足」「改进方向」「逐轮表现对照」。
4. **简历字段抽取，缺字段标【未提供】**：抽取姓名、学历、技能、项目、实习、获奖，缺失一律标「【未提供】」。
5. **按岗位改述、不给标准答案、不编造事实**：逐条给出「原文 → 改述 → 说明」，仅优化措辞；面试只给点评与思路。
6. **对话、简历、复盘可保存**：全部写入 `localStorage`（JSON 序列化），重启后仍在。
7. **对照表 ≥10 条**：「面试问题 ↔ 岗位要求」8 条 + 「简历字段 ↔ 原文」逐字段对照。
8. **生成渠道与密钥**：生成通道为内置离线规则引擎（立项登记：本地规则通道）；不接入任何外部 API，**仓库内无任何密钥**。

## 期末演示主路径

1. 模拟面试：选「后端开发」→ 完成 8 轮问答 → 自动生成复盘。
2. 失败路径：在面试回答框输入「今天天气怎么样」并提交 → 提示「该问题不属于本岗位考察重点」，轮次不增加。
3. 简历优化：选岗位、粘贴简历 → 缺字段标【未提供】，生成 ≥10 条改述对照。
4. 打开「对照表」页签查看 ≥10 条映射。
5. 刷新页面 → 打开「历史记录」确认数据仍在。

## 关于公开仓库（public）与选题登记表

- 本仓库按 **开源（public 状态）** 提交，用于兜底：将本目录推送为 GitHub public 仓库后，把仓库地址填入群公告《选题登记表》的 **GitHub 仓库** 一列。该列填的是 **GitHub 仓库网址**，不是在线演示网址、也不是压缩包文件。
- 当前账号：`ICK07`（`https://github.com/ICK07`），建议仓库名 `VC06-AI-Interview-and-Resume-Workshop`，对应填写地址为：
  `https://github.com/ICK07/VC06-AI-Interview-and-Resume-Workshop`
- 推送步骤：先在 GitHub 网页右上角「+」→ New repository，仓库名填 `VC06-AI-Interview-and-Resume-Workshop`，**选择 Public**，不要勾选任何初始化文件；创建后在解压目录执行：
  ```bash
  git init
  git add .
  git commit -m "VC06 AI面试与简历工坊 期末交付"
  git branch -M main
  git remote add origin https://github.com/ICK07/VC06-AI-Interview-and-Resume-Workshop.git
  git push -u origin main
  ```
  推送成功后在仓库页面确认显示 **Public**，再把上面的仓库地址复制填入《选题登记表》。
- 仓库体积：纯文本源码，仅约几十 KB，远低于 10MB 上限；`.gitignore` 已排除依赖、缓存、密钥、压缩包与媒体大文件，请勿手动将大文件或密钥加入仓库。
- 若后续接入真实大模型 API，请把密钥写入本地 `.env` 或环境变量（已被 `.gitignore` 忽略），**切勿提交到仓库或截图中**。
