# RISKS

## 2026-11-21 local-mods 마켓플레이스 경로가 절대 경로다
- 내용: `settings.json`의 `extraKnownMarketplaces.local-mods.source.path`가 `/Users/jaehyuk/.claude/mods`다.
- 발생 조건: 사용자 이름이 다른 컴퓨터에서 이 저장소를 `~/.claude`로 받은 경우
- 영향: `five-hour-band`가 로드되지 않는다. 경로를 그 컴퓨터에 맞게 고치면 된다.
- 상태: 보류

## 2026-11-21 서버 감지 훅이 이 세션과 무관한 서버를 잡을 수 있다
- 내용: 턴 도중 사용자가 다른 터미널에서 띄운 서버도 새 LISTEN PID로 잡힌다.
- 발생 조건: Claude가 작업하는 동안 사용자가 직접 서버를 띄운 경우
- 영향: 턴이 한 번 더 이어진다. 훅 메시지가 세션이 띄운 것이 아니면 종료하지 말라고 지시하므로 서버가 꺼지지는 않는다.
- 상태: 보류 (실제로 문제가 되면 대응)
