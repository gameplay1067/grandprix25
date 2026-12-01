# ULTIMATE RACING 2.2.2 — ChatGPT QA 보고서

## 기준 커밋

- Repository: `gameplay1067/grandprix25`
- Branch target: `feature/2.2.2-chatgpt`
- Base branch: `main`
- Base SHA: `df95623d25c4f43e59fd4ab824e080e2442e8566`
- Base version: `2.2.1`

## 확인 및 구현 범위

1. 메인 메뉴의 노출 버튼을 Time Attack, AI Grand Prix, Garage, Settings 네 개로 제한했어. 기록실, 트랙 선택, 조작 안내는 내부 메뉴로 이동하고 기존 엔진이 사용하는 DOM ID는 유지해.
2. Time Attack 설정 화면을 추가했어. 선택 차량 3D 프리뷰, 선택 트랙 정보와 기존 개인 최고 기록, 시작 버튼을 연결해.
3. AI Grand Prix 화면에 차량 3D 프리뷰, 기존 difficulty 상태와 연결된 난이도 선택, 실제 AI 수 24 표시, 기존 Ghost Mode와 2~20개 트랙 경로 선택을 배치해.
4. Garage 상단 숫자는 고정 예시가 아니라 `economy` 및 `CAR_DATA`에서 계산해.
5. 3개의 프리뷰 렌더러는 캔버스가 실제로 보이고 크기가 측정된 뒤 생성하도록 했어. `ResizeObserver`, WebGL 컨텍스트 분실/복구 이벤트, 실패 메시지, 드래그 카메라 회전을 넣었고 화면을 닫을 때 옵저버·이벤트 리스너·렌더러 리소스를 정리하고 초기화 실패 중 생성된 렌더러도 해제하도록 했어.
6. `ur_language` 키로 영어/한국어 언어 설정을 분리 저장해. 저장 값이 없거나 잘못됐으면 영어를 사용하고, 언어 변경 시 새로고침하지 않도록 했어. 기존 UI의 접근성 레이블, 키 설정/업적/확인창 및 동적 보상 문자열도 번역 대상에 포함하고, 영어/한국어 문자열 쌍의 방향 검사를 추가했어.
7. 기존 구매/코인/기록/키 바인딩/그래픽/사운드 저장 키는 변경하지 않아.

## 변경 파일

- 수정 대상: `public/game/index.html`, `src/game/runtime/MainEngine.ts`, `app/layout.tsx`, `package.json`, `public/version.json`
- 신규 파일: `public/game/2.2.2.css`, `src/game/i18n/index.ts`, `src/game/i18n/locales/en.ts`, `src/game/i18n/locales/ko.ts`, `scripts/qa-2.2.2-ui-i18n.mjs`
- 적용 유틸리티 및 문서: `scripts/apply-2.2.2-chatgpt-patch.mjs`, `README_2.2.2_KO.md`, `PATCH_NOTES_2.2.2_CHATGPT.md`, 본 QA 보고서
- 삭제 파일: 없음

## QA 결과

이 패키지에 포함된 `scripts/qa-2.2.2-ui-i18n.mjs`는 적용된 프로젝트 폴더에서 실행하는 구조 검사야. 패치가 적용된 실제 프로젝트에서 아직 실행하지 않았으므로 이 보고서에서는 통과 개수를 미리 기입하지 않아.

| 항목 | 상태 | 설명 |
|---|---|---|
| 저장소 기준 커밋 확인 | PASS | main SHA 및 2.2.1 버전 읽기 확인 |
| ChatGPT 브랜치 생성 | BLOCKED | GitHub 연동이 API 403 권한 오류 반환 |
| Perplexity 브랜치/PR 접근 | NOT DONE | 독립 개발 규칙에 따라 열거나 참고하지 않음 |
| 패치 스크립트 구문 검사 | PASS | 로컬 Node 구문 검사 수행 |
| 실제 2.2.1 프로젝트에 패치 적용 | NOT TESTED | 원본 저장소 파일을 이 실행 환경에서 직접 수정할 수 없음 |
| 패치 적용 fixture 검사 | PASS | 지정 브랜치·SHA 메타데이터가 있는 분리된 2.2.1 fixture에 패치 적용, UI/i18n 구조 QA 25/25 PASS |
| UI/i18n TypeScript 검사 | PASS | i18n 모듈 3개 파일 strict 단독 검사 통과 |
| UI/i18n QA 스크립트 (실제 저장소) | NOT TESTED | 사용자의 전체 프로젝트에 적용 후 실행 필요 |
| TypeScript 전체 검사 | NOT TESTED | 로컬 프로젝트 의존성/컴파일 실행 필요 |
| Next.js 프로덕션 빌드 | NOT TESTED | 로컬 프로젝트에서 실행 필요 |
| Electron 실행 | NOT TESTED | Electron 환경에서 실행 필요 |
| Vercel 배포 | NOT TESTED | 사용자 프로젝트 배포 필요 |
| 브라우저 3D 프리뷰 | NOT TESTED | 실기기 Chrome/Edge에서 확인 필요 |
| 80 FPS 및 메모리 사용량 | NOT TESTED | 실제 하드웨어 측정 필요 |

## 제한 및 주의사항

- 기준 저장소에는 별도 ESLint 실행 스크립트가 없고 기존 `lint`는 `typecheck`의 별칭이야. 별도 ESLint 결과를 PASS로 기록하지 않았어.

- 기존 2.2.1에는 Time Attack Ghost 설정이 노출되어 있지 않아 이번 작업에서 새로 만들었다고 주장하지 않아.
- AI 참가자 수는 기존처럼 24대로 고정했어. UI에는 실제 숫자만 표시해.
- 현재의 트랙 프리뷰는 기존 생성형 SVG 트랙 표시를 유지해. 새로운 3D 트랙 렌더러를 구현했다고 주장하지 않아.
- GitHub 연동의 쓰기 권한이 403으로 거절되어 브랜치/커밋/PR을 만들지 못했어. 적용 스크립트도 지정된 로컬 브랜치와 기준 SHA를 검증하므로, GitHub Desktop에서 전용 브랜치를 먼저 만들어야 해. 관리자가 GitHub Desktop에서 지정 브랜치를 생성한 다음 패치 적용을 진행해야 해.
