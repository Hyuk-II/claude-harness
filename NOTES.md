# NOTES

## 2026-11-28 directory 마켓플레이스 경로에 `~`를 쓸 수 있다
- 관찰: `settings.json`의 `extraKnownMarketplaces.local-mods.source.path`를 `~/.claude/mods`로 두어도 CLI 2.1.332가 `/Users/<이름>/.claude/mods`로 풀어서 로드한다. 단, 새 컴퓨터에서는 설정만으로는 등록되지 않아 `claude plugin marketplace add ~/.claude/mods`와 `claude plugin install five-hour-band@local-mods --scope user`를 한 번 실행해야 한다. 이 명령은 `settings.json`의 경로를 절대 경로로 다시 쓰므로 실행 후 `~`로 되돌린다. 절대 경로는 `plugins/known_marketplaces.json`(git 제외)에 따로 저장된다.
- 확인 방법: `claude plugin marketplace list`, `claude plugin list`에서 `five-hour-band@local-mods`가 `✔ enabled`로 나오는지 확인

## 2026-11-21 PATH의 claude CLI와 VSCode 확장 바이너리 버전이 다르다
- 관찰: PATH의 `claude`는 2.1.218, VSCode 확장이 쓰는 바이너리는 2.1.330이다. 2.1.218의 `plugin validate`는 mod 형식(`hooks.json`의 `modules`)을 몰라서 오류를 낸다.
- 확인 방법: `claude --version`, `ps -o comm`으로 확인한 확장 바이너리 경로에서 `plugin validate` 실행

## 2026-11-21 Claude Code 자식 프로세스 환경
- 관찰: Bash 도구로 실행한 프로세스에 `CLAUDECODE`, `CLAUDE_CODE_SESSION_ID`, `CLAUDE_PID`가 상속된다. VSCode 확장에서 claude 바이너리는 `~/.vscode/extensions/anthropic.claude-code-<버전>/resources/native-binary/claude`에 있다.
- 확인 방법: `env`, `ps -o pid,ppid,comm`
