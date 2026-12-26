/* ============================================================
 * 测试公共底座：在 Node 中用轻量 DOM stub 加载真实 data.js + app.js
 * 说明：测试直接跑产品源码（非复制逻辑），保证门禁输出真实可信。
 * ============================================================ */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function mkEl(id) {
  return {
    id, textContent: '', className: '', innerHTML: '', value: '',
    onclick: null, onchange: null,
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, getAttribute() { return ''; }, addEventListener() {}
  };
}

function createApp() {
  const els = {};
  const store = {};
  const getEl = id => els[id] || (els[id] = mkEl(id));
  const tabs = ['interview', 'resume', 'mapping', 'history'].map(v => {
    const e = mkEl('tab-' + v); e.getAttribute = () => v; return e;
  });
  const startBtns = ['backend', 'frontend', 'qa', 'aiapp'].map(id => {
    const e = mkEl('start-' + id); e.getAttribute = () => id; return e;
  });
  const sandbox = {
    console,
    setTimeout: () => 0, clearTimeout: () => {},
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); }
    },
    document: {
      getElementById: getEl,
      querySelectorAll: sel => (sel === '.tab' ? tabs : (sel === '[data-start]' ? startBtns : [])),
      addEventListener: (ev, fn) => { if (ev === 'DOMContentLoaded') sandbox.__onload = fn; }
    },
    Date, Math, Object, Array, String, Number, Error, JSON
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'), sandbox, { filename: 'data.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), sandbox, { filename: 'app.js' });
  sandbox.__onload();
  return {
    sandbox, els, store, tabs, startBtns, getEl,
    JOBS: vm.runInContext('JOBS', sandbox),
    state: () => JSON.parse(store['vc06_workshop_state_v1']),
    submit: answer => { getEl('answerInput').value = answer; getEl('submitAnswer').onclick(); }
  };
}

module.exports = { createApp, ROOT };
