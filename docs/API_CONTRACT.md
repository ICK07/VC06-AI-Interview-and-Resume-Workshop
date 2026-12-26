# 接口与数据契约约定

> 本课题为纯前端静态应用，无 HTTP 后端接口。所谓「核心面试提交接口」指 `app.js` 中
> `submitAnswer()`（回答提交入口）及其产出的**状态/复盘数据结构**。本文件作为契约测试
> （`tests/contract.test.js`）的校验依据，字段变更须同步更新本文件并通过契约测试。

## 1. 回答提交（submitAnswer）

输入：当前题目 `job.questions[round]` + 用户回答字符串 `answer`。

正常返回（写入 `state.interview.records` 的一条记录）：

| 字段 | 类型 | 约束 |
| ---- | ---- | ---- |
| `round` | number | 从 1 递增到 8，与轮次一一对应 |
| `question` | string | 等于当前岗位对应轮次的题目原文 |
| `answer` | string | 用户提交的去首尾空格文本，非空 |
| `hits` | string[] | 命中关键词数组，元素均来自该题 `keywords` |
| `comment` | string | 逐轮点评，含「覆盖情况+详略」「改进思路」「不代写答案」三段 |

轮次状态契约：`interview.round` 每次正常提交 +1；达到 8 时 `interview.finished = true` 并写入 `state.interviews[0]`。

失败返回（无关输入 / 空输入）：

| 场景 | 错误提示文案 | 副作用约束 |
| ---- | ------------ | ---------- |
| 与岗位无关的输入 | `该问题不属于本岗位考察重点，请围绕面试题目作答。本轮不计入进度。` | `round` 与 `records` 均不变，不生成新题 |
| 空回答 | `请输入你的回答后再提交` | 不写入记录，轮次不变 |

## 2. 复盘结构（buildReview → state.interviews[i].review）

| 字段 | 类型 | 约束 |
| ---- | ---- | ---- |
| `jobName` | string | 岗位名称 |
| `requirements` | string[] | 长度 8，来自岗位考察要求 |
| `strengths` | string[] | 非空，基于实际作答统计 |
| `weaknesses` | string[] | 非空，基于实际作答统计 |
| `direction` | string | 改进方向说明，不新增未提供内容 |
| `stat` | object | `{ rounds, totalHits, avgLen }`，均为 number |

## 3. 简历解析结构（analyzeResume）

字段抽取固定 6 项：姓名、学历、技能、项目、实习、获奖；缺失项 `value` 必须为 `【未提供】` 且 `missing = true`。
改述对照 `rows` 长度 ≥ 10，每条含 `no / original / rewritten / advice`，仅措辞优化、不新增事实。
