/* ============================================================
 * 契约测试：依据 docs/API_CONTRACT.md 校验返回字段、错误码、数据类型
 * 共 5 项契约校验点，全部通过方可交付。
 * 用法：node tests/contract.test.js
 * ============================================================ */
'use strict';
const { createApp } = require('./_harness');

let passed = 0;
function check(no, cond, msg) {
  if (!cond) throw new Error('契约校验点 ' + no + ' 失败：' + msg);
  passed++;
  console.log('  [OK] 校验点 ' + no + '：' + msg);
}

const app = createApp();
app.startBtns[0].onclick();

// 校验点 1：正常提交返回的记录字段与类型
app.submit('围绕 HTTP、TCP、DNS、状态码与响应流程说明一次请求的完整过程。');
let rec = app.state().interview.records[0];
check(1,
  typeof rec.round === 'number' && rec.round === 1 &&
  typeof rec.question === 'string' && rec.question.length > 0 &&
  typeof rec.answer === 'string' && rec.answer.length > 0 &&
  Array.isArray(rec.hits) &&
  typeof rec.comment === 'string',
  '提交记录字段齐全且类型正确（round/question/answer/hits/comment）');

// 校验点 2：hits 元素均来自题目 keywords，comment 不含标准答案、含三段结构
const q0 = app.JOBS[0].questions[0];
check(2,
  rec.hits.every(h => q0.keywords.includes(h)) &&
  rec.comment.includes('改进思路') &&
  rec.comment.includes('不代写完整答案') &&
  !rec.comment.includes('标准答案是'),
  'hits 符合题目词表，点评含三段结构且不输出标准答案');

// 校验点 3：轮次单调递增，第 8 轮置 finished 并入库
for (let i = 1; i < 8; i++) {
  app.submit('结合数据库事务 ACID、索引与缓存一致性的思路作答，并补充日志与监控定位方法。');
}
let s = app.state();
check(3,
  s.interview.round === 8 && s.interview.finished === true &&
  s.interview.records.every((r, i) => r.round === i + 1) &&
  s.interviews.length === 1,
  '轮次 1..8 单调递增，第 8 轮置 finished 并写入历史');

// 校验点 4：失败路径（无关输入）错误码文案与无副作用
const app2 = createApp();
app2.startBtns[0].onclick();
app2.submit('今天天气怎么样');
const s2 = app2.state();
check(4,
  app2.getEl('interceptBox').innerHTML.includes('该问题不属于本岗位考察重点，请围绕面试题目作答') &&
  s2.interview.round === 0 && s2.interview.records.length === 0,
  '无关输入返回约定拦截文案，round/records 无副作用');

// 校验点 5：复盘结构字段与 stat 数据类型
const review = s.interviews[0].review;
check(5,
  typeof review.jobName === 'string' &&
  Array.isArray(review.requirements) && review.requirements.length === 8 &&
  Array.isArray(review.strengths) && review.strengths.length > 0 &&
  Array.isArray(review.weaknesses) && review.weaknesses.length > 0 &&
  typeof review.direction === 'string' &&
  typeof review.stat.rounds === 'number' && typeof review.stat.totalHits === 'number' &&
  typeof review.stat.avgLen === 'number',
  '复盘结构字段齐全且 stat 三项均为 number');

console.log('契约测试通过：5 项契约校验点全部通过');
