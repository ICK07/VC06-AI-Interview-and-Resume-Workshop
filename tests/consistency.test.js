/* ============================================================
 * 一致性对照测试：针对生成产物（字段抽取 / 改述 / 点评 / 复盘 / 对照表）
 * 核对「不编造、不新增、缺失标记」约束，共 10 项，输出合规率。
 * 用法：node tests/consistency.test.js
 * ============================================================ */
'use strict';
const { createApp } = require('./_harness');

const app = createApp();
const RAW = '李明\n学历：本科，计算机科学与技术专业\n技能：Java、MySQL、Git\n项目：负责校园二手交易平台后端接口开发，使用 Spring Boot 实现登录与商品管理功能';
app.getEl('resumeInput').value = RAW;
app.getEl('resumeJob').value = 'backend';
app.getEl('runResume').onclick();
const r = app.state().resume;

let passed = 0;
function check(no, cond, msg) {
  if (!cond) throw new Error('一致性核对 ' + no + ' 失败：' + msg);
  passed++;
  console.log('  [OK] 核对 ' + no + '：' + msg);
}

const f = k => r.fields.find(x => x.field === k);
check(1, f('姓名').value === '李明' && RAW.includes('李明'), '姓名与原文一致');
check(2, f('学历').value.includes('本科') && RAW.includes('本科'), '学历与原文一致');
check(3, f('技能').value.includes('Java') && RAW.includes('Java'), '技能与原文一致');
check(4, f('项目').value.includes('校园二手交易平台') && RAW.includes('校园二手交易平台'), '项目与原文一致');
check(5, f('实习').value === '【未提供】' && f('实习').missing === true && !RAW.includes('实习'), '实习缺失标【未提供】，未编造');
check(6, f('获奖').value === '【未提供】' && f('获奖').missing === true && !RAW.includes('获奖'), '获奖缺失标【未提供】，未编造');
check(7, r.rows.length >= 10, '改述对照 >= 10 条（实际 ' + r.rows.length + '）');
check(8, r.rows.every(row => !/【未提供】/.test(row.rewritten) || /【未提供】/.test(row.original)), '改述未把【未提供】补写成事实');
check(9, r.rows.every(row => /未新增|严禁编造|不编造|不构成|不做补写/.test(row.advice)), '每条改述说明均声明未新增事实/严禁编造');

// 面试点评一致性：不输出标准答案
app.startBtns[0].onclick();
app.submit('从 HTTP、TCP、状态码角度说明请求过程，并结合日志监控排查接口变慢。');
check(10, app.state().interview.records[0].comment.includes('不代写完整答案'), '面试只给点评与思路，不输出标准答案');

console.log('一致性对照测试通过：' + passed + '/10 项合规，合规率 100%');
