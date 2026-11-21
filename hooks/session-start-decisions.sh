#!/bin/bash
# SessionStart 훅: 프로젝트 루트의 DECISIONS.md에서
#   - 상태가 "검토 중"인 항목 전체
#   - 최근 항목 5개의 제목
# 을 세션 맥락에 넣어서, 다른 환경에서 시작한 세션도 의사결정을 이어가게 한다.
input=$(cat)
cwd=$(echo "$input" | jq -r '.cwd // empty')
[ -z "$cwd" ] && cwd=$PWD
root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null || echo "$cwd")
file="$root/DECISIONS.md"
[ -f "$file" ] || exit 0

awk -v path="$file" '
  function flush() {
    if (block != "" && block ~ /- 상태: 검토 중/) open = open block "\n"
    block = ""
  }
  /^## / { flush(); n++; if (n <= 5) recent = recent "- " substr($0, 4) "\n" }
  /^## /, 0 { if (n > 0) block = block $0 "\n" }
  END {
    flush()
    printf "[DECISIONS] %s\n", path
    if (open != "") printf "\n검토 중인 결정 (이어서 진행):\n\n%s", open
    else printf "\n검토 중인 결정: 없음\n"
    if (recent != "") printf "\n최근 결정 5개:\n%s", recent
  }
' "$file"
