# ULTIMATE RACING 2.1.0 — TypeScript 전환 결과 보고서

## 요약

2.0.1 업로드 ZIP을 원본으로 사용해 소스 구조를 확인하고 단계적 TypeScript 포팅을 수행했다. 원본 게임의 트랙/차량/AI 콘텐츠 및 메뉴 DOM을 보존하고, 게임 런타임 진입점을 TypeScript 모듈로 이전했다.

**정직한 완료 판정:** 2.1.0 마이그레이션 기반 파일은 생성됐지만, 요구사항의 “모든 핵심 로직 strict TypeScript 전환”, “모든 UI의 TSX 재구성”, “Next/Electron 빌드 및 실게임 실행 검증”은 아직 완전히 달성하지 못했다. 이 버전은 완전 완료판이 아니라 기존 게임 보존을 우선한 1차 모듈형 포팅본이다.

## A. 원본 분석

- 원본: `ULTIMATE_RACING_NEXT_2.0.1(2).zip`
- 원본 파일 수: 55개
- 원본 실제 레이스 엔진: `public/game/index.html`의 대형 인라인 JavaScript 블록
- 원본 UI 셸: Next.js App Router
- 원본 Electron: CommonJS `electron/main.cjs`, `electron/preload.cjs`
- 원본 Next.js: static export 설정
- 원본 게임 콘텐츠: 20개 트랙, 20대 차량, 24대 AI 상대
- 원본에는 `package-lock.json`이 포함되어 있지 않았다.

## B. 2.1.0 변경 파일 및 구조

### 게임 소스

- `src/game/main.ts`: 브라우저 게임 진입점
- `src/game/core/GameEngine.ts`: 초기화 오케스트레이션
- `src/game/core/GameLoop.ts`: 120Hz 고정 간격 업데이트
- `src/game/core/GameConfig.ts`: 렌더링/물리 설정값
- `src/game/core/ErrorLogger.ts`: 오류 로그 연결
- `src/game/input/InputManager.ts`: 키보드 상태 및 이벤트 리스너 수명주기
- `src/game/input/SettingsBridge.ts`: 기존 설정/키 변경/사운드 브리지
- `src/game/physics/DriftSystem.ts`: 드리프트 차체 각도 및 코너링 접지 계산
- `src/game/physics/CollisionSystem.ts`: 도로 가장자리 및 레이서 충돌 계산
- `src/game/physics/VehiclePhysics.ts`: 속도 HUD 관련 물리 유틸리티
- `src/game/physics/NitroSystem.ts`: 드리프트 충전/니트로 계산
- `src/game/vehicles/CarData.ts`: 기존 20대 차량 데이터 및 능력치 프로필
- `src/game/vehicles/CarManager.ts`: 차량 조회/인덱스/요약
- `src/game/tracks/TrackData.ts`: 기존 20개 트랙 및 환경 데이터
- `src/game/tracks/TrackManager.ts`: 중복 없는 트랙 선택 및 인덱스 제한
- `src/game/ai/AIDifficulty.ts`: AI 난이도 파라미터
- `src/game/systems/GrandPrixSystem.ts`: 그랑프리 단계/예상 거리 계산
- `src/game/rendering/Camera.ts`: 카메라 추적 프로필
- `src/game/rendering/Renderer.ts`: 디바이스 픽셀 비율 계산
- `src/game/runtime/MainEngine.ts`: 기존 3D 렌더러 및 레이스 시뮬레이션의 TypeScript 호환 런타임
- `src/game/fallback/CanvasFallback.ts`: 기존 Canvas 호환 모드
- `src/game/types/*`: 게임, 차량, 트랙, AI, DOM 타입
- `src/game/utils/math.ts`: clamp/lerp/smooth-step 유틸리티

### UI / 스타일 / Electron / 배포

- `src/components/GameCanvas.tsx`: React Client Component 게임 호스트
- `app/page.tsx`: React 호스트 페이지
- `app/layout.tsx`, `app/globals.css`: App Router 공통 레이아웃 및 스타일
- `public/game/index.html`: HTML 마크업만 유지하며 인라인 JS/CSS 제거
- `public/game/game.css`: 게임 CSS 외부 파일
- `public/game/**/*.js`: TypeScript를 브라우저용 ES Module로 컴파일한 런타임 출력
- `electron/main.ts`, `electron/preload.ts`: Electron TypeScript Main/Preload
- `electron/tsconfig.json`: Electron 전용 TypeScript 설정
- `tsconfig.game.json`: 게임 모듈 strict 타입 설정 및 브라우저 출력 설정
- `scripts/qa-typescript-migration.mjs`: 마이그레이션 구조 검사
- `scripts/qa-runtime-output.mjs`: 컴파일된 브라우저 출력의 구문 및 import 경로 검사
- `scripts/preview-static.mjs`: Next 정적 빌드 `out/` 미리보기 서버

기존 CommonJS Electron 진입점과 HTML 기반 구형 QA 스크립트는 삭제하지 않고 `docs/migration/` 아래 참고용으로 보관했다.

## C. 타입 안정성

- `tsconfig.json`, `tsconfig.game.json`, `electron/tsconfig.json`에서 `strict: true`를 설정했다.
- 추출된 게임 데이터/수학/물리/카탈로그/관리 모듈은 strict TypeScript로 작성했다.
- 기존 `MainEngine.ts`, `SettingsBridge.ts`, `CanvasFallback.ts`는 큰 동작 변경과 레거시 DOM/Three.js 코드의 누락 타입을 한 번에 해결하는 위험을 피하기 위해 `@ts-nocheck` 호환 경계로 남았다.
- 따라서 “전체 소스 strict 통과”라고 주장하지 않는다. 실제로 직접 실행한 strict 검사는 `src/game` 전체를 대상으로 했지만 위 세 호환 파일은 검사 제외 지시의 영향을 받는다.
- Electron 및 Next.js 의존성 기반 전체 프로젝트 타입 검사는 의존성 설치 실패로 실행하지 못했다.

## D. 기존 기능 보존 확인 범위

코드 이전 중 기존 게임 콘텐츠 및 요소를 보존했다.

- 20개 트랙 데이터
- 20대 차량 데이터/차량 성능 프로필
- 24대 AI 생성 루프
- Time Attack / AI Grand Prix 메뉴와 레이스 UI DOM
- Garage, 차량 상점, 코인, 기록, 업적 관련 DOM
- Ghost Mode, 난이도 설정, 키 설정/리매핑
- 드리프트/니트로/충돌/가드레일 계산 코드
- Three.js CDN 로드와 Canvas fallback
- LocalStorage 저장 키 및 데이터 구조

콘텐츠 카운트와 진입점 구조는 자동 QA로 확인했지만, 각 버튼과 실제 경기의 상호작용은 브라우저에서 재실행하지 못했다.

## E. 빌드 및 테스트 결과

| 검사 | 결과 | 메모 |
|---|---|---|
| 마이그레이션 구조 QA | PASS | 15개 검사 통과 |
| 게임 모듈 strict tsc | PASS | 전역 TypeScript 5.8.3; 임시 type-only Three.js module shim 사용, 호환 파일 3개는 `@ts-nocheck` |
| TypeScript에서 브라우저 JS 출력 | PASS | `public/game/**/*.js` 생성 |
| 출력 JavaScript 구문 검사 | PASS | Node.js ESM parser로 컴파일된 27개 파일 검사 |
| App/TSX/Electron 소스 문법 파싱 | PASS | 전역 TypeScript transpile parser, 5개 파일; 의존성 기반 타입 검사는 아님 |
| 로컬 모듈 import 경로 검사 | PASS | 상대경로 모듈 파일 존재 검사 |
| HTML 인라인 JS 제거 | PASS | 외부 `main.js` 한 개만 사용 |
| HTML 인라인 style 제거 | PASS | 정적 스타일은 `game.css`로 이동 |
| Next.js 전체 타입 검사 | 미실행 | npm 패키지 설치 불가 |
| Next.js 프로덕션 빌드 | 미실행 | npm registry DNS `EAI_AGAIN` |
| Electron TypeScript 빌드 | 미실행 | Electron/Node 타입 패키지 미설치 |
| Windows EXE/NSIS/Portable | 미실행 | Windows 빌드 미실행 |
| 실제 브라우저 3D 테스트 | 미실행 | Chromium/WebGL 환경 미검증 |
| 80 FPS / CPU / GPU / 메모리 | 미측정 | 실측 장비 테스트 미실행 |

### 의존성 설치 실패

`npm install --package-lock-only --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=20000`를 실행했으나 npm registry DNS 조회에서 `EAI_AGAIN`이 발생했다. 그 결과 `package-lock.json`은 생성되지 않았다. 파일을 임의로 만들거나 설치/빌드가 성공했다고 보고하지 않는다.

## F. 남은 작업

1. `MainEngine.ts`를 AIController, VehicleController, TrackGenerator, Lighting, Effects, SaveSystem, EconomySystem, RecordSystem 등으로 기능 단위 추가 분리.
2. Three.js renderer와 레이스 루프의 legacy `@ts-nocheck` 제거 및 모든 함수/DOM/Three.js 객체 타입 부여.
3. 설정 브리지와 Canvas fallback의 `@ts-nocheck` 제거.
4. 게임 메뉴/HUD DOM을 React TSX 컴포넌트로 점진적으로 이전. 현재는 React host iframe 구조.
5. npm install 성공 후 package-lock.json 생성/검토, 전체 `npm run typecheck`, `npm run build:web`, `npm run electron:build` 실행.
6. 실제 브라우저에서 메뉴, 차고, 구매, 설정, Time Attack, Grand Prix, 드리프트, Ghost Mode, 저장/불러오기 테스트.
7. Windows에서 NSIS와 portable EXE 생성 및 실행 테스트.
8. 실제 FPS 및 장시간 메모리/CPU/GPU 측정.

## G. 결론

2.1.0 ZIP은 원본 2.0.1을 기반으로 TypeScript 소스 구조, 별도 CSS, React 호스트, Electron TS 엔트리, 120Hz 게임 루프 및 주요 계산 모듈을 제공한다. 기존 콘텐츠는 유지했다. 그러나 대형 레이스 엔진과 게임 UI의 완전한 strict TypeScript/TSX 전환 및 전체 제품 빌드는 아직 남아 있다. 이 상태를 2.1.0의 1차 마이그레이션 베이스로 사용하고 다음 2.1.x에서 남은 모듈을 계속 분리하는 것이 안전하다.
