/* ============================================================
 * VC06-AI 面试与简历工坊 —— 核心逻辑（纯前端，零依赖）
 * 生成通道：内置离线规则引擎（立项登记：本地规则通道）
 * 说明：
 *  - 不联网、不需要 API Key，演示稳定；密钥永不写入本仓库。
 *  - 面试只给「点评与思路」，不替用户写出完美答案。
 *  - 简历解析只做字段抽取与措辞改述，缺字段标【未提供】，不编造事实。
 *  - 对话、简历、复盘均存入 localStorage，刷新/重启后仍在。
 * ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'vc06_workshop_state_v1';
  const ROUND_COUNT = 8;

  // ---------- 状态 ----------
  let state = loadState();

  function defaultState() {
    return {
      view: 'interview',
      interview: null, // { jobId, round, records:[], finished }
      resume: null,    // 最近一次解析结果
      interviews: [],  // 历史面试
      resumes: []      // 历史简历
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      // 注意：必须 JSON 序列化后写入，避免 [object Object] 导致重启丢数据
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('本地保存失败：浏览器存储不可用或已满', 'err');
    }
  }

  // ---------- 工具 ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function getJob(id) { return JOBS.find(function (j) { return j.id === id; }) || null; }
  function jobOptions(selected) {
    return JOBS.map(function (j) {
      return '<option value="' + j.id + '"' + (j.id === selected ? ' selected' : '') + '>' + esc(j.name) + '</option>';
    }).join('');
  }
  let toastTimer = null;
  function toast(msg, type) {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'toast show ' + (type === 'err' ? 'err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 2600);
  }

  // 判断是否为「与岗位无关」的输入
  function isOffTopic(text) {
    const t = String(text || '');
    const hasOff = OFF_TOPIC_PHRASES.some(function (w) { return t.indexOf(w) !== -1; });
    if (!hasOff) return false;
    const hasOn = ON_TOPIC_WORDS.some(function (w) { return t.toLowerCase().indexOf(w.toLowerCase()) !== -1; });
    return !hasOn;
  }

  // 关键词命中（不区分大小写）
  function hitKeywords(text, keywords) {
    const t = String(text || '').toLowerCase();
    return keywords.filter(function (k) { return t.indexOf(k.toLowerCase()) !== -1; });
  }

  // ---------- 面试模块 ----------
  function startInterview(jobId) {
    const job = getJob(jobId);
    if (!job) { toast('所选岗位不存在，请重新选择', 'err'); return; }
    state.interview = { jobId: jobId, round: 0, records: [], finished: false };
    saveState();
    renderInterview();
  }

  function submitAnswer() {
    const iv = state.interview;
    if (!iv || iv.finished) { toast('请先选择一个岗位开启面试', 'err'); return; }
    const job = getJob(iv.jobId);
    const q = job.questions[iv.round];
    const input = $('answerInput');
    const answer = (input.value || '').trim();

    if (!answer) { toast('请输入你的回答后再提交', 'err'); return; }
    // 失败路径：无关问题拦截，轮次不递增、不生成新题
    if (isOffTopic(answer)) {
      $('interceptBox').innerHTML =
        '<strong>拦截提示：</strong>该问题不属于本岗位考察重点，请围绕面试题目作答。本轮不计入进度。';
      $('interceptBox').classList.add('show');
      return;
    }
    $('interceptBox').classList.remove('show');
    $('interceptBox').innerHTML = '';

    const hits = hitKeywords(answer, q.keywords);
    const comment = buildComment(answer, q, hits);
    iv.records.push({
      round: iv.round + 1,
      question: q.q,
      answer: answer,
      hits: hits,
      comment: comment
    });
    iv.round += 1;
    if (iv.round >= ROUND_COUNT) {
      iv.finished = true;
      saveInterviewHistory();
      toast('8 轮面试已完成，复盘已生成');
    }
    input.value = '';
    saveState();
    renderInterview();
  }

  // 点评生成：只给评价与改进思路，绝不输出标准答案
  function buildComment(answer, q, hits) {
    const len = answer.length;
    let coverage;
    if (hits.length >= 3) coverage = '回答覆盖了多个关键要点，方向是对的';
    else if (hits.length >= 1) coverage = '回答触及了部分要点（' + hits.join('、') + '）';
    else coverage = '本轮回答暂未明显触及该题的考察要点';

    let depth = len >= 120 ? '描述比较充分' : (len >= 50 ? '表述简洁' : '内容偏短，可以再展开一些');
    const parts = [coverage + '，' + depth + '。'];
    parts.push('改进思路：' + q.hint);
    parts.push('（本工具只提供点评与思路，不代写完整答案。）');
    return parts.join('\n');
  }

  function saveInterviewHistory() {
    const iv = state.interview;
    const job = getJob(iv.jobId);
    const item = {
      id: 'iv_' + Date.now(),
      time: new Date().toLocaleString('zh-CN'),
      jobId: iv.jobId,
      jobName: job.name,
      round: iv.round,
      records: iv.records.slice(),
      review: buildReview(iv, job)
    };
    state.interviews.unshift(item);
    if (state.interviews.length > 50) state.interviews.length = 50;
  }

  // 复盘：岗位看重什么 + 本轮表现对照
  function buildReview(iv, job) {
    const recs = iv.records || [];
    const totalHits = recs.reduce(function (s, r) { return s + r.hits.length; }, 0);
    const avgLen = recs.length ? Math.round(recs.reduce(function (s, r) { return s + r.answer.length; }, 0) / recs.length) : 0;
    const good = [];
    const weak = [];
    if (totalHits >= 12) good.push('多数轮次能命中岗位考察的关键术语与要点');
    else good.push('已完成全部 ' + ROUND_COUNT + ' 轮作答，保持了完整面试流程');
    if (avgLen >= 80) good.push('回答平均长度较充分，能展开说明');
    if (totalHits < 12) weak.push('部分轮次对考察要点的覆盖不足，建议先看清题目考查方向');
    if (avgLen < 80) weak.push('平均回答偏简短，建议按「观点-理由-例子」补充');
    if (weak.length === 0) weak.push('可进一步结合真实项目细节，让回答更有说服力');
    return {
      jobName: job.name,
      requirements: job.requirements.slice(),
      strengths: good,
      weaknesses: weak,
      direction: '对照下方逐轮表现，优先补强命中要点较少的轮次；复盘仅基于你的实际回答生成，不新增未经提供的内容。',
      stat: { rounds: recs.length, totalHits: totalHits, avgLen: avgLen }
    };
  }

  function renderInterview() {
    const box = $('interviewBody');
    const iv = state.interview;
    if (!iv) {
      box.innerHTML =
        '<div class="job-grid">' + JOBS.map(function (j) {
          return '<div class="job-card"><h3>' + esc(j.name) + '</h3>' +
            '<p>' + esc(j.intro) + '</p>' +
            '<div class="muted">共 ' + j.requirements.length + ' 项考察要求 · ' + j.questions.length + ' 道常问问题</div>' +
            '<button class="btn primary" data-start="' + j.id + '">开启模拟面试</button></div>';
        }).join('') + '</div>';
      bindStartButtons();
      return;
    }
    const job = getJob(iv.jobId);
    let html = '<div class="iv-head"><span>当前岗位：<strong>' + esc(job.name) + '</strong></span>' +
      '<span class="round-tag">轮次 ' + Math.min(iv.round + (iv.finished ? 0 : 1), ROUND_COUNT) + ' / ' + ROUND_COUNT + '</span>' +
      '<button class="btn ghost sm" id="restartIv">重新选择岗位</button></div>';

    // 历史对话记录
    if (iv.records.length) {
      html += '<div class="chat-list">' + iv.records.map(function (r) {
        return '<div class="chat-item">' +
          '<div class="q-line"><span class="badge">第 ' + r.round + ' 轮 · 提问</span>' + esc(r.question) + '</div>' +
          '<div class="a-line"><span class="badge alt">你的回答</span>' + esc(r.answer) + '</div>' +
          '<div class="c-line"><span class="badge ok">点评</span><pre>' + esc(r.comment) + '</pre></div>' +
          '</div>';
      }).join('') + '</div>';
    }

    if (iv.finished) {
      const review = buildReview(iv, job);
      html += renderReview(review, iv.records);
    } else {
      const q = job.questions[iv.round];
      html += '<div class="current-q"><span class="badge">第 ' + (iv.round + 1) + ' 轮 · 提问</span>' +
        '<p>' + esc(q.q) + '</p></div>' +
        '<div id="interceptBox" class="intercept"></div>' +
        '<textarea id="answerInput" rows="4" placeholder="请输入你的回答（围绕本题作答；与岗位无关的内容会被拦截，且不计入轮次）"></textarea>' +
        '<div class="row"><button class="btn primary" id="submitAnswer">提交回答并进入下一轮</button>' +
        '<span class="muted">提交后给出点评并进入下一题，共 ' + ROUND_COUNT + ' 轮</span></div>';
    }
    box.innerHTML = html;
    $('restartIv') && ($('restartIv').onclick = function () { state.interview = null; saveState(); renderInterview(); });
    if (!iv.finished) $('submitAnswer').onclick = submitAnswer;
  }

  function renderReview(review, records) {
    let h = '<div class="review"><h3>面试复盘 —— ' + esc(review.jobName) + '</h3>' +
      '<div class="stat-line">完成轮次 ' + review.stat.rounds + ' · 命中考察要点 ' + review.stat.totalHits +
      ' 次 · 平均回答长度 ' + review.stat.avgLen + ' 字</div>' +
      '<h4>一、该岗位看重的点</h4><ol>' + review.requirements.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<h4>二、本轮表现优点</h4><ul>' + review.strengths.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<h4>三、存在不足</h4><ul>' + review.weaknesses.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<h4>四、改进方向</h4><p>' + esc(review.direction) + '</p>' +
      '<h4>五、本轮表现对照（逐轮）</h4>' +
      '<div class="table-wrap"><table><thead><tr><th>轮次</th><th>命中要点</th><th>回答摘要</th></tr></thead><tbody>' +
      records.map(function (r) {
        return '<tr><td>第 ' + r.round + ' 轮</td><td>' + esc(r.hits.length ? r.hits.join('、') : '未明显命中') +
          '</td><td>' + esc(r.answer.length > 60 ? r.answer.slice(0, 60) + '…' : r.answer) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    return h;
  }

  function bindStartButtons() {
    document.querySelectorAll('[data-start]').forEach(function (btn) {
      btn.onclick = function () { startInterview(btn.getAttribute('data-start')); };
    });
  }

  // ---------- 简历模块 ----------
  // 字段抽取：从纯文本中按规则抽取，抽不到即标「【未提供】」
  function parseResumeField(text, field) {
    const lines = text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    const whole = text;
    if (field === '姓名') {
      let m = whole.match(/姓名\s*[:：]?\s*([\u4e00-\u9fa5]{2,4})/);
      if (m) return { value: m[1], evidence: m[0] };
      m = whole.match(/([\u4e00-\u9fa5]{2,4})\s*的?\s*(个人)?简历/);
      if (m) return { value: m[1], evidence: m[0] };
      // 首行若为 2-4 个纯汉字，视为姓名
      if (lines.length && /^[\u4e00-\u9fa5]{2,4}$/.test(lines[0])) return { value: lines[0], evidence: lines[0] };
      return { value: '【未提供】', evidence: '原文未找到姓名信息' };
    }
    if (field === '学历') {
      const m = whole.match(/[^\n]*(博士|硕士|研究生|本科|学士|大专|专科|高中)[^\n]*/);
      if (m) return { value: m[0].slice(0, 60), evidence: m[0] };
      return { value: '【未提供】', evidence: '原文未提及学历' };
    }
    if (field === '技能') {
      const m = whole.match(/(?:技能|技术栈|专业技能)\s*[:：]?\s*([^\n]+)/);
      if (m) return { value: m[1].slice(0, 120), evidence: m[0] };
      const words = hitKeywords(whole, ['Java', 'Python', 'JavaScript', 'C++', 'SQL', 'MySQL', 'React', 'Vue',
        'HTML', 'CSS', 'Git', 'Linux', 'Redis', 'Spring', 'Node', '测试', '数据分析', '机器学习']);
      if (words.length) return { value: words.join('、'), evidence: '原文中出现的技能词：' + words.join('、') };
      return { value: '【未提供】', evidence: '原文未提及技能' };
    }
    const rules = {
      '项目': [/(?:项目经历|项目经验|项目)\s*[:：]?\s*([^\n]+)/, '原文未提及项目经历'],
      '实习': [/(?:实习经历|实习)\s*[:：]?\s*([^\n]+)/, '原文未提及实习经历'],
      '获奖': [/(?:获奖|奖项|荣誉|竞赛)\s*[:：]?\s*([^\n]+)/, '原文未提及获奖情况']
    };
    if (rules[field]) {
      const m = whole.match(rules[field][0]);
      if (m) return { value: (m[1] || m[0]).slice(0, 120), evidence: m[0] };
      return { value: '【未提供】', evidence: rules[field][1] };
    }
    return { value: '【未提供】', evidence: '无对应信息' };
  }

  // 措辞改述：仅规范化表达，绝不新增简历中不存在的事实
  function paraphrase(line, jobName) {
    let s = line.trim();
    if (!s || s.indexOf('【未提供】') !== -1) return s;
    s = s.replace(/^[-•*·\d.、\s]+/, '');
    s = s.replace(/负责/g, '承担')
         .replace(/参与了?/g, '参与')
         .replace(/做了/g, '完成')
         .replace(/会用/g, '掌握')
         .replace(/熟悉/g, '具备')
         .replace(/帮忙/g, '协助')
         .replace(/搞/g, '推进')
         .replace(/很多/g, '多项');
    // 去除行尾多余标点
    s = s.replace(/[，,；;]+$/, '');
    return s;
  }

  function analyzeResume(text, jobId) {
    const job = getJob(jobId);
    if (!job) throw new Error('所选岗位不存在，请重新选择');
    const fields = ['姓名', '学历', '技能', '项目', '实习', '获奖'];
    const extracted = fields.map(function (f) {
      const r = parseResumeField(text, f);
      return { field: f, value: r.value, evidence: r.evidence, missing: r.value === '【未提供】' };
    });

    // 逐行生成「原文-改述」对照，确保不少于 10 条；不新增事实
    const lines = text.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) {
      return x && x.length >= 2 && x.indexOf('【未提供】') === -1;
    });
    const rows = lines.map(function (line, i) {
      return {
        no: i + 1,
        original: line,
        rewritten: paraphrase(line, job.name),
        advice: '仅调整表达的专业度与条理性，未新增任何原文未给出的经历、技能或数据。'
      };
    });
    // 若原文行数不足 10 条，用字段级对照补足，并明确标注来源
    let k = rows.length;
    extracted.forEach(function (f) {
      if (k >= 10) return;
      k += 1;
      rows.push({
        no: k,
        original: f.field + '：' + (f.missing ? '【未提供】' : f.value),
        rewritten: f.missing
          ? f.field + '：【未提供】（原文无相关信息，不做补写）'
          : f.field + '：' + paraphrase(f.value, job.name),
        advice: f.missing ? '原文未提供该字段，按规则标记「【未提供】」，严禁编造。'
                         : '依据原文对应字段做表述优化，未新增事实。'
      });
    });
    if (rows.length < 10) {
      job.requirements.slice(0, 10 - rows.length).forEach(function (req, idx) {
        rows.push({
          no: rows.length + 1,
          original: '（原文未涉及该岗位要求）',
          rewritten: '建议核对原文是否体现：' + req + '（若无对应事实，保持不写）',
          advice: '岗位要求 ' + (idx + 1) + ' 的对照提醒，不构成对该用户经历的断言。'
        });
      });
    }
    return {
      id: 'rs_' + Date.now(),
      time: new Date().toLocaleString('zh-CN'),
      jobId: jobId,
      jobName: job.name,
      raw: text,
      fields: extracted,
      rows: rows
    };
  }

  function runResume() {
    const text = ($('resumeInput').value || '').trim();
    const jobId = $('resumeJob').value;
    if (!text) { toast('请输入简历内容后再解析', 'err'); return; }
    try {
      const result = analyzeResume(text, jobId);
      state.resume = result;
      state.resumes.unshift(result);
      if (state.resumes.length > 50) state.resumes.length = 50;
      saveState();
      renderResume();
      toast('简历解析完成，已保存');
    } catch (e) {
      toast(e.message, 'err');
    }
  }

  function renderResume() {
    $('resumeJob').innerHTML = jobOptions(state.resume ? state.resume.jobId : JOBS[0].id);
    const r = state.resume;
    const box = $('resumeResult');
    if (!r) { box.innerHTML = '<p class="muted">粘贴纯文本简历并选择目标岗位后，点击「开始解析」查看结果。</p>'; return; }
    box.innerHTML =
      '<div class="res-head"><strong>解析结果</strong><span class="muted">目标岗位：' + esc(r.jobName) + ' · ' + esc(r.time) + '</span></div>' +
      '<div class="field-grid">' + r.fields.map(function (f) {
        return '<div class="field' + (f.missing ? ' missing' : '') + '"><div class="field-k">' + esc(f.field) + '</div>' +
          '<div class="field-v">' + esc(f.value) + '</div>' +
          '<div class="field-e">' + esc(f.evidence) + '</div></div>';
      }).join('') + '</div>' +
      '<h4>按岗位改述对照（原文 → 改述，共 ' + r.rows.length + ' 条）</h4>' +
      '<div class="table-wrap"><table><thead><tr><th>#</th><th>原文</th><th>改述建议</th><th>说明</th></tr></thead><tbody>' +
      r.rows.map(function (row) {
        return '<tr><td>' + row.no + '</td><td>' + esc(row.original) + '</td><td>' + esc(row.rewritten) +
          '</td><td class="muted">' + esc(row.advice) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // ---------- 对照表模块 ----------
  function renderMapping() {
    const box = $('mappingBody');
    const selectedJob = getJob($('mapJob').value) || JOBS[0];
    // 表一：面试问题与岗位要求的对应（8 条）
    const qRows = selectedJob.questions.map(function (q, i) {
      return {
        no: i + 1,
        a: q.q,
        b: '要求 ' + (q.req + 1) + '：' + selectedJob.requirements[q.req],
        c: '考察关键词：' + q.keywords.slice(0, 5).join('、')
      };
    });
    // 表二：简历字段与原文的对应（最近一次解析；若无则用示例说明）
    const fRows = state.resume
      ? state.resume.fields.map(function (f, i) {
          return { no: qRows.length + i + 1, a: f.field + '（' + f.value + '）', b: f.evidence, c: f.missing ? '缺失标记，未编造' : '来自原文，仅措辞优化' };
        })
      : [1, 2].map(function (i) {
          return { no: qRows.length + i, a: '简历字段与原文对应', b: '完成一次简历解析后显示逐字段原文依据', c: '待解析' };
        });
    const all = qRows.concat(fRows);
    box.innerHTML =
      '<p class="muted">当前共 <strong>' + all.length + '</strong> 条对照（要求不少于 10 条）。表一为「面试问题 ↔ 岗位要求」，表二为「简历字段 ↔ 原文依据」。</p>' +
      '<div class="table-wrap"><table><thead><tr><th>#</th><th>条目</th><th>对应依据</th><th>说明</th></tr></thead><tbody>' +
      all.map(function (r) {
        return '<tr><td>' + r.no + '</td><td>' + esc(r.a) + '</td><td>' + esc(r.b) + '</td><td class="muted">' + esc(r.c) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // ---------- 历史模块 ----------
  function renderHistory() {
    const box = $('historyBody');
    const ivs = state.interviews;
    const rss = state.resumes;
    if (!ivs.length && !rss.length) {
      box.innerHTML = '<p class="muted">暂无记录。完成一场面试或一次简历解析后，记录会自动保存在本地，刷新/重启页面仍可查看。</p>';
      return;
    }
    let h = '<h4>面试记录（' + ivs.length + '）</h4>';
    h += ivs.length ? ivs.map(function (it) {
      return '<details class="hist"><summary>' + esc(it.jobName) + ' · ' + it.round + ' 轮 · ' + esc(it.time) + '</summary>' +
        '<div class="stat-line">命中考察要点 ' + it.review.stat.totalHits + ' 次</div>' +
        '<h5>复盘</h5><ul>' + it.review.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
        it.review.weaknesses.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<h5>逐轮对话</h5>' + it.records.map(function (r) {
          return '<div class="chat-item"><div class="q-line"><span class="badge">第 ' + r.round + ' 轮</span>' + esc(r.question) + '</div>' +
            '<div class="a-line"><span class="badge alt">回答</span>' + esc(r.answer) + '</div>' +
            '<div class="c-line"><span class="badge ok">点评</span><pre>' + esc(r.comment) + '</pre></div></div>';
        }).join('') + '</details>';
    }).join('') : '<p class="muted">暂无面试记录</p>';

    h += '<h4>简历解析记录（' + rss.length + '）</h4>';
    h += rss.length ? rss.map(function (r) {
      return '<details class="hist"><summary>' + esc(r.jobName) + ' · ' + esc(r.time) + '</summary>' +
        '<div class="field-grid">' + r.fields.map(function (f) {
          return '<div class="field' + (f.missing ? ' missing' : '') + '"><div class="field-k">' + esc(f.field) +
            '</div><div class="field-v">' + esc(f.value) + '</div></div>';
        }).join('') + '</div>' +
        '<div class="table-wrap"><table><thead><tr><th>#</th><th>原文</th><th>改述</th></tr></thead><tbody>' +
        r.rows.map(function (row) { return '<tr><td>' + row.no + '</td><td>' + esc(row.original) + '</td><td>' + esc(row.rewritten) + '</td></tr>'; }).join('') +
        '</tbody></table></div></details>';
    }).join('') : '<p class="muted">暂无简历记录</p>';

    box.innerHTML = h;
  }

  // ---------- 视图切换 ----------
  function switchView(view) {
    state.view = view;
    saveState();
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-view') === view);
    });
    document.querySelectorAll('.panel').forEach(function (p) {
      p.classList.toggle('active', p.id === 'panel-' + view);
    });
    if (view === 'interview') renderInterview();
    if (view === 'resume') renderResume();
    if (view === 'mapping') renderMapping();
    if (view === 'history') renderHistory();
  }

  function init() {
    document.querySelectorAll('.tab').forEach(function (t) {
      t.onclick = function () { switchView(t.getAttribute('data-view')); };
    });
    $('resumeJob').innerHTML = jobOptions(JOBS[0].id);
    $('mapJob').innerHTML = jobOptions(JOBS[0].id);
    $('runResume').onclick = runResume;
    $('mapJob').onchange = renderMapping;
    switchView(state.view || 'interview');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
