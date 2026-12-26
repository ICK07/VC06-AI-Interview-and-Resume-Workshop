#!/usr/bin/env bash
# ============================================================
# pre-commit.sh —— 提交前钩子：文件范围校验 + 密钥扫描 + 冒烟测试
# 用法：bash scripts/pre-commit.sh
# 任何一项失败即非零退出，拦截违规提交。
# ============================================================
set -e
cd "$(dirname "$0")/.."
FAIL=0
echo "================ pre-commit 检查 ================"

# 1) 文件范围校验：单文件 <= 2MB，源码总量 <= 10MB
echo "[1/3] 文件范围校验（单文件<=2MB，总量<=10MB）"
BIG=$(find . -path ./.git -prune -o -type f -size +2048k -print 2>/dev/null | grep -v '/\.git/' || true)
if [ -n "$BIG" ]; then echo "  [FAIL] 发现超大文件:"; echo "$BIG"; FAIL=1; else echo "  [OK] 无单文件超过 2MB"; fi
TOTAL=$(find . -path ./.git -prune -o -type f -print0 2>/dev/null | xargs -0 du -ck 2>/dev/null | tail -1 | awk '{print $1}')
TOTAL=${TOTAL:-0}
if [ "$TOTAL" -gt 10240 ]; then echo "  [FAIL] 源码总量 ${TOTAL}KB 超过 10MB"; FAIL=1; else echo "  [OK] 源码总量约 ${TOTAL}KB（<10MB）"; fi

# 2) 密钥扫描：禁止硬编码 API Key / 口令
echo "[2/3] 密钥扫描（禁止硬编码密钥）"
SECRET=$(grep -rEn '(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|(api[_-]?key|API_KEY|password|口令)[[:space:]]*[:=][[:space:]]*["'\''][^"'\'']{6,})' \
  --include='*.js' --include='*.html' --include='*.sh' --include='*.json' . 2>/dev/null | grep -v 'tests/' | grep -v 'docs/' || true)
if [ -n "$SECRET" ]; then echo "  [FAIL] 发现疑似硬编码密钥:"; echo "$SECRET"; FAIL=1; else echo "  [OK] 未发现硬编码密钥"; fi

# 3) 冒烟测试
echo "[3/3] 冒烟测试"
if node tests/smoke.test.js; then echo "  [OK] 冒烟测试通过"; else echo "  [FAIL] 冒烟测试未通过"; FAIL=1; fi

if [ "$FAIL" -ne 0 ]; then echo "pre-commit 检查未通过，已拦截提交"; exit 1; fi
echo "pre-commit 检查全部通过，允许提交"
