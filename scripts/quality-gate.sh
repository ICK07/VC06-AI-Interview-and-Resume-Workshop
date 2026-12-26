#!/usr/bin/env bash
# ============================================================
# quality-gate.sh —— 质量门禁：串联文件范围检查、密钥扫描、
#   契约测试、冒烟测试、一致性对照测试，作为版本交付统一准入标准。
# 用法：bash scripts/quality-gate.sh
# 全部通过才允许交付；输出同时保存到 evidence/quality-gate-output.txt。
# ============================================================
set -e
set -o pipefail
cd "$(dirname "$0")/.."
FAIL=0
LOG="evidence/quality-gate-output.txt"
mkdir -p evidence
{
echo "================ VC06 质量门禁输出 ================"
echo "时间：$(date '+%Y-%m-%d %H:%M:%S')"
echo

# 1) 文件范围检查
echo "[1/5] 文件范围检查（单文件<=2MB，仓库<=10MB，.gitignore 存在）"
BIG=$(find . -path ./.git -prune -o -type f -size +2048k -print 2>/dev/null | grep -v '/\.git/' || true)
TOTAL=$(find . -path ./.git -prune -o -type f -print0 2>/dev/null | xargs -0 du -ck 2>/dev/null | tail -1 | awk '{print $1}')
TOTAL=${TOTAL:-0}
if [ -z "$BIG" ] && [ "$TOTAL" -le 10240 ] && [ -f .gitignore ]; then
  echo "  [PASS] 无超大文件，总量约 ${TOTAL}KB（<10MB），.gitignore 已配置"
else
  echo "  [FAIL] 文件范围检查未通过（总量 ${TOTAL}KB）"; FAIL=1
fi
echo

# 2) 密钥扫描
echo "[2/5] 密钥扫描（禁止硬编码密钥/口令进仓库）"
SECRET=$(grep -rEn '(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|(api[_-]?key|API_KEY|password|口令)[[:space:]]*[:=][[:space:]]*["'\''][^"'\'']{6,})' \
  --include='*.js' --include='*.html' --include='*.sh' --include='*.json' . 2>/dev/null | grep -v 'tests/' | grep -v 'docs/' || true)
if [ -z "$SECRET" ]; then echo "  [PASS] 未发现硬编码密钥，仓库内零密钥"
else echo "  [FAIL] 发现疑似密钥:"; echo "$SECRET"; FAIL=1; fi
echo

# 3) 契约测试
echo "[3/5] 契约测试（依据 docs/API_CONTRACT.md，5 项校验点）"
if node tests/contract.test.js; then echo "  [PASS] 契约测试通过"
else echo "  [FAIL] 契约测试未通过"; FAIL=1; fi
echo

# 4) 冒烟测试
echo "[4/5] 冒烟测试（2 条核心用例：主路径 + 失败路径）"
if node tests/smoke.test.js; then echo "  [PASS] 冒烟测试通过"
else echo "  [FAIL] 冒烟测试未通过"; FAIL=1; fi
echo

# 5) 一致性对照测试
echo "[5/5] 一致性对照测试（10 项，不编造/不新增/缺失标记）"
if node tests/consistency.test.js; then echo "  [PASS] 一致性对照测试通过，合规率 100%"
else echo "  [FAIL] 一致性对照测试未通过"; FAIL=1; fi
echo

echo "================ 门禁结论 ================"
if [ "$FAIL" -eq 0 ]; then
  echo "[PASS] 质量门禁全部通过，允许交付"
else
  echo "[FAIL] 质量门禁存在未通过项，禁止交付"; exit 1
fi
} 2>&1 | tee "$LOG"
