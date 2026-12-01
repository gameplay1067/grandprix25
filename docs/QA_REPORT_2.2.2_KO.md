# ULTIMATE RACING 2.2.2 QA 보고서 (Perplexity 독립 구현)

- 브랜치: `feature/2.2.2-perplexity`
- 기준 커밋: `df95623d25c4f43e59fd4ab824e080e2442e8566` (origin/main)
- 상태 표기: PASS / FAIL / NOT TESTED / BLOCKED. 실제로 실행하지 않은 항목은 PASS로 기록하지 않았다.

## A. 구현 결과

### 완료
- 3D 프리뷰 근본 원인 수정 (PART 3) — Time Attack / AI Grand Prix / Garage 프리뷰
- 메인 메뉴 4개 (Time Attack, AI Grand Prix, Garage, Settings) (PART 4)
- Time Attack 설정 화면: 차량 + 3D 프리뷰 + 20개 트랙 카드(개인 기록 표시) + 선택 트랙 상세 (PART 5)
- AI Grand Prix 설정 화면: 난이도 easy/normal/hard/expert, 2–20 트랙, 24 AI(25대 그리드), Normal/Ghost 모드, 경로 재배치, 보상표 (PART 6)
- Garage: COINS / OWNED / LOCKED / TOTAL을 `ur_economy_v1` 실제 데이터로 계산, 가격·해금 규칙 변경 없음 (PART 7)
- 언어 시스템 English/한국어 (PART 8): 신규 사용자 기본 English, 브라우저/OS 언어 감지 없음, 즉시 전환, `ur_language` 저장, 잘못된 값 → English, 기존 저장 데이터 유지
- 모든 화면 Back + Home, Escape는 한 단계 뒤로 (PART 11)
- UI 스타일 `public/game/ui.css` 분리, TS 로직 분리, 신규 의존성 없음, 엔진 재작성 없음 (PART 9)

### 부분 구현
- 트랙 프리뷰: 선택 트랙 패널은 2D 트랙 맵(캔버스)이고, 3D는 메인 씬의 실시간 트랙 플라이오버(배경)로 제공한다. 트랙 전용 독립 WebGL 프리뷰는 만들지 않았다 (WebGL 컨텍스트 수를 늘리지 않기 위한 선택).

### 미구현
- 없음 (위 부분 구현 항목 제외)

### 발견한 기존 문제
- 카운트다운 중 Escape를 누르면 일시정지되지 않는다 (2.2.1부터 존재, 이번 범위에서 수정하지 않음).
- `npm run typecheck`에서 `electron/main.ts` TS2339 4건 (기존 코드, 이번 변경과 무관).
- ESLint 설정 파일이 저장소에 없음.

### 수정한 문제
1. 3D 프리뷰가 장착 차량 외에는 빈 화면 — 근본 원인: `applyCarSelection`이 장착 차량을 제외한 모든 `carVariantModels[i].root`를 `visible=false`로 만들고, 기존 프리뷰는 이 root를 `clone(true)`로 복제해 보이지 않는 차량까지 그대로 복제했다. 또한 카메라가 고정 좌표라 차량 크기별 프레이밍이 맞지 않았고, 프리뷰가 Garage에만 있었으며 숨겨진 상태의 크기(0)를 최소값으로 대체해 해상도가 틀어졌다.
   - 수정: `src/game/rendering/VehiclePreview.ts` 신규. 복제 시 visible 강제 true, `Box3` 기반 자동 프레이밍, 하나의 공유 WebGL 컨텍스트를 TA/GP/Garage 호스트 사이로 이동, 호스트가 보일 때만 렌더(화면 전환·탭 숨김 시 정지), `ResizeObserver`, 컨텍스트 손실 처리, 로딩 표시, WebGL 미지원 메시지, `dispose()`에서 `forceContextLoss()`.
2. BGM 음 주파수가 `NaN`이 될 수 있던 버그 (`SettingsBridge`: 스케일 인덱스 범위 초과) — 옥타브 보정 + 비정상 값 건너뜀.
3. Grand Prix 후 Time Attack 시작 시 GP 마지막 트랙 월드가 남던 문제 — TA 트랙 월드 재구성.
4. 1024px 폭에서 Time Attack/GP 패널 겹침, GP 빈 공간, Garage 카드 잘림 — 반응형 CSS 수정.

## B. 변경 파일
- 신규: `src/game/i18n/index.ts`, `src/game/i18n/locales/en.ts`, `src/game/i18n/locales/ko.ts`, `src/game/rendering/VehiclePreview.ts`, `src/components/LanguageProvider.tsx`, `public/game/ui.css`, `docs/QA_REPORT_2.2.2_KO.md` 및 컴파일 산출물 `public/game/i18n/**`, `public/game/rendering/VehiclePreview.js(.map)`
- 수정: `public/game/index.html`, `src/game/runtime/MainEngine.ts`, `src/game/core/GameEngine.ts`, `src/game/input/SettingsBridge.ts`, `src/game/fallback/CanvasFallback.ts`, `app/layout.tsx`, `electron/preload.ts`, `package.json`, `public/version.json`, `scripts/qa-typescript-migration.mjs`, `docs/CHANGELOG.md` 및 대응 `public/game/**/*.js(.map)`

## C. QA 결과

| 항목 | 결과 | 비고 |
|---|---|---|
| `npm run game:build` | PASS | 약 2.4초 |
| `npm run qa` (마이그레이션 체크) | PASS | 23/23 (2.2.2 신규 체크 6개 포함) |
| `npm run qa` (입력/엔진 테스트) | PASS | 23/23 |
| `npm run build:web` (Next.js) | PASS | 약 19.6초 |
| `npm run typecheck` | FAIL (기존) | `electron/main.ts` TS2339 4건, 이번 변경 파일에는 오류 없음 |
| ESLint | BLOCKED | 저장소에 ESLint 설정 없음 |
| Electron 실행 | NOT TESTED | 헤드리스 환경 |
| 실제 GPU 브라우저 수동 플레이 | NOT TESTED | |
| Playwright 런타임 테스트 (Chromium + SwiftShader WebGL) | PASS | 30/30 |

Playwright 런타임 테스트 세부 항목 (모두 PASS): 시작 진단 PASS, ko-KR 브라우저에서도 신규 사용자 English, 메인 메뉴 정확히 4개, TA 화면/3D 프리뷰 렌더(픽셀 검사), 트랙 카드 20개, 차량 변경 시 트랙 유지, 차량 변경 후 프리뷰, 잠긴 차량은 미리보기만(장착 안 됨) + 프리뷰 렌더, TA Back, GP 화면/프리뷰, GP 트랙 수 3 → 경로 3개, GP Home, Garage 프리뷰/다른 차량 프리뷰, Garage 통계 = 저장 데이터(0 / 10 / 10 / 20), 한국어 즉시 전환 + 저장, Escape → 메뉴, 화면 전환 18회 후 프리뷰 컨텍스트 1개 + 숨김 시 렌더 정지, 새로고침 후 언어 유지, 잘못된 언어 값 → English, TA 시작 시 선택 트랙 사용, 일시정지 → 메뉴, GP 시작(hard, 2트랙, 25대), GP 후 TA 트랙 복원, 페이지 오류 없음.

화면 확인(스크린샷 직접 검토): 1024×768, 1280×720, 1920×1080 × English/한국어 — 메뉴, TA, GP, Garage, Settings, Records.

## D. 성능

| 항목 | 값 | 비고 |
|---|---|---|
| 게임 TS 빌드 시간 | 약 2.4초 | `tsc -p tsconfig.game.json` |
| Next.js 빌드 시간 | 약 19.6초 | First Load JS 103 kB |
| 로드 시간 (진단 완료까지) | 약 1.7초 | 로컬 서버, 헤드리스 Chromium |
| WebGL 컨텍스트 수 | 메인 1 + 프리뷰 1 | 화면 전환 18회 후에도 프리뷰 1개 (이전: Garage 전용 별도 컨텍스트) |
| JS 힙 | 메뉴 약 16 MB, Garage 약 18 MB | 헤드리스 측정 |
| FPS | NOT TESTED (실제 GPU) | SwiftShader 소프트웨어 렌더링 값(1–3 FPS)은 실제 성능을 나타내지 않아 비교 지표로 쓰지 않음 |
| 프리뷰 | 숨김 시 렌더 정지 확인 | 이전에는 Garage에서만 매 프레임 렌더 |

## E. 자체 평가
- 3D 프리뷰는 CSS나 대체 이미지가 아닌 렌더링 경로 자체를 수정했고, 세 화면에서 독립적으로 렌더되는 것을 픽셀 검사로 확인했다.
- 한계: 실제 GPU 환경의 FPS, Electron 실행, 실제 사용자 수동 플레이는 검증하지 못했다. 트랙 전용 독립 3D 프리뷰는 부분 구현이다.
- 기존 가격, 해금 규칙, 저장 데이터 형식, 주행 물리는 변경하지 않았다.
- 최종 Merge 권한은 프로젝트 관리자에게 있다.
