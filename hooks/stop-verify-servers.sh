#!/bin/bash
# 확인용 서버 종료 강제 훅.
#   snapshot (UserPromptSubmit): 턴 시작 시 TCP LISTEN 중인 PID 목록을 저장
#   check    (Stop): 턴 동안 새로 LISTEN을 시작한 PID가 있으면 종료를 한 번 막고 정리를 요구
# 턴 시작 전부터 떠 있던 서버(사용자가 유지 요청한 것 포함)는 대상이 아니다.
mode=$1
input=$(cat)
sid=$(echo "$input" | jq -r '.session_id // "unknown"')
dir="${TMPDIR:-/tmp}/claude-verify-servers"
snap="$dir/$sid"

listen_pids() { lsof -nP -iTCP -sTCP:LISTEN -t 2>/dev/null | sort -u; }

case "$mode" in
  snapshot)
    mkdir -p "$dir"
    listen_pids > "$snap"
    ;;
  check)
    # 이 훅 때문에 이어진 턴이면 다시 막지 않는다 (무한 루프 방지)
    [ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
    [ -f "$snap" ] || exit 0
    new=$(comm -13 "$snap" <(listen_pids))
    [ -z "$new" ] && exit 0
    found=""
    for pid in $new; do
      ports=$(lsof -nP -a -p "$pid" -iTCP -sTCP:LISTEN 2>/dev/null | awk 'NR>1{print $9}' | sed 's/.*://' | sort -u | paste -sd, -)
      cmd=$(ps -o command= -p "$pid" 2>/dev/null | cut -c1-80)
      found="${found}- PID ${pid}, 포트 ${ports}: ${cmd}
"
    done
    reason="이번 턴에 새로 LISTEN을 시작한 프로세스가 있다:
${found}확인용으로 띄운 서버라면 종료하라 (kill <PID>). 사용자가 유지를 요청했거나 이 세션이 띄운 것이 아니면 종료하지 말고 응답에 PID와 포트를 적어라."
    jq -n --arg r "$reason" '{decision: "block", reason: $r}'
    ;;
esac
exit 0
