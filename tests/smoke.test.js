/* ============================================================
 * 冒烟测试：覆盖主路径核心流程与典型失败路径（2 条核心用例）
 * 用法：node tests/smoke.test.js
 * ============================================================ */
'use strict';
const { createApp } = require('./_harness');

let passed = 0;
function assert(cond, msg) {
  if (!cond) throw new Error('FAIL: ' + msg);
  passed++;
  console.log('  [OK] ' + msg);
}

// 用例 1（主路径）：后端开发 8 轮面试 → 复盘 → 简历解析 → 对照表
console.log('用例 1：主路径（面试 8 轮 + 复盘 + 简历 + 对照表）');
{
  const app = createApp();
  app.startBtns[0].onclick();
  assert(app.state().interview.jobId === 'backend', '选岗并开启面试');
  for (let i = 0; i < 8; i++) {
    app.submit('我认为要从接口、数据库、缓存和日志监控等方面定位，结合 HTTP 请求与事务隔离级别分析，并补充缓存一致性思路。');
  }
  const s = app.state();
  assert(s.interview.finished === true && s.interview.round === 8, '8 轮完成并标记 finished');
  assert(s.interview.records.length === 8, '记录 8 轮问答');
  assert(s.interviews.length === 1 && s.interviews[0].review.requirements.length === 8, '复盘生成并入库');

  app.getEl('resumeInput').value = '张三\n学历：本科，计算机科学与技术\n技能：Java、MySQL、Git\n项目：负责校园二手交易平台后端开发';
  app.getEl('resumeJob').value = 'backend';
  app.getEl('runResume').onclick();
  const s2 = app.state();
  assert(s2.resume.fields.find(f => f.field === '实习').value === '【未提供】', '缺失字段标【未提供】');
  assert(s2.resume.rows.length >= 10, '改述对照 >= 10 条（实际 ' + s2.resume.rows.length + '）');

  app.getEl('mapJob').value = 'backend';
  app.getEl('mapJob').onchange();
  const rows = (app.getEl('mappingBody').innerHTML.match(/<tr>/g) || []).length - 1;
  assert(rows >= 10, '对照表 >= 10 条（实际 ' + rows + '）');
}

// 用例 2（失败路径）：无关输入拦截 + 空输入校验，不计轮次、不产生无效记录
console.log('用例 2：失败路径（无关输入拦截 + 空简历校验）');
{
  const app = createApp();
  app.startBtns[0].onclick();
  app.submit('今天天气怎么样');
  let s = app.state();
  assert(s.interview.round === 0 && s.interview.records.length === 0, '无关输入被拦截，轮次不增加');
  assert(app.getEl('interceptBox').innerHTML.indexOf('不属于本岗位考察重点') !== -1, '拦截提示文案正确');

  app.getEl('resumeInput').value = '   ';
  app.getEl('resumeJob').value = 'backend';
  app.getEl('runResume').onclick();
  s = app.state();
  assert(!s.resume, '空简历不产生解析结果');
  assert(app.getEl('toast').textContent.indexOf('请输入简历内容后再解析') !== -1, '空简历错误提示正确');
}

console.log('冒烟测试通过：2 条核心用例，' + passed + ' 项断言全部通过');
