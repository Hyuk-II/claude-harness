# NOTES

## 2026-11-21 PATH의 claude CLI와 VSCode 확장 바이너리 버전이 다르다
- 관찰: PATH의 `claude`는 2.1.218, VSCode 확장이 쓰는 바이너리는 2.1.330이다. 2.1.218의 `plugin validate`는 mod 형식(`hooks.json`의 `modules`)을 몰라서 오류를 낸다.
- 확인 방법: `claude --version`, `ps -o comm`으로 확인한 확장 바이너리 경로에서 `plugin validate` 실행

## 2026-11-21 Claude Code 자식 프로세스 환경
- 관찰: Bash 도구로 실행한 프로세스에 `CLAUDECODE`, `CLAUDE_CODE_SESSION_ID`, `CLAUDE_PID`가 상속된다. VSCode 확장에서 claude 바이너리는 `~/.vscode/extensions/anthropic.claude-code-<버전>/resources/native-binary/claude`에 있다.
- 확인 방법: `env`, `ps -o pid,ppid,comm`
