# GRANDPRIX 26

**현재 버전:** 2.2.3a (npm `package.json` 버전은 semver 규칙에 따라 `2.2.3-a`)  
**이전 이름:** ULTIMATE RACING (2.2.2까지). 저장소 이름 `grandprix25`, 내부 식별자, LocalStorage 키는 호환성을 위해 그대로 유지한다.

## 2.2.3a — AI Grid Expansion & Game Rebranding

- AI Grand Prix 참가 차량: 플레이어 1대 + AI 25대 = 총 26대 (이전 AI 24대 / 총 25대).
- 참가 대수는 `src/game/core/GameConfig.ts`의 `GAME_INFO.aiOpponents`(25)와 `GRID_SIZE`(26) 한 곳에서 정의하고, 엔진·그리드·HUD·UI 문구가 이 값을 사용한다.
- 사용자 표시 이름을 GRANDPRIX 26으로 변경 (메인 메뉴 타이틀/로고, 브라우저 제목, Electron 창 제목·productName·바로가기, 설정의 게임 정보, 차고 문구).
- 기존 저장 데이터(코인, 구매 차량, 선택 차량, 기록, 설정, 키 바인딩, 언어, GP 누적 순위)는 그대로 유지. 패키징된 Electron 앱은 기존 `ULTIMATE RACING` userData 폴더를 계속 사용한다.
- 자세한 내용: `docs/CHANGELOG.md`, `docs/QA_REPORT_2.2.3a_KO.md`

## 이전 버전 기록 (ULTIMATE RACING 2.2.0)

**기반:** ULTIMATE RACING 2.0.1 업로드 원본  
**상태:** 2.1.0 TypeScript 기반 위에 다중 키 입력과 차량 입력 변환을 개선한 업데이트

## 2.2.0 핵심 변경

- `InputManager`를 물리 키 코드별 `Set` 기반 상태 관리로 변경해 여러 키를 독립적으로 추적.
- `keydown` / `keyup`을 캡처 단계에서 처리하고, 키 반복 이벤트 중복 단축키 실행을 방지.
- `blur`, `focus`, `visibilitychange`에서 입력 상태를 초기화하고 포커스 복귀 시에도 잔류 입력 제거.
- 사용자 키 바인딩과 `event.code` 물리 키 코드를 함께 지원.
- `VehicleController.resolveVehicleInput()`을 추가해 throttle, brake, steering, drift, nitro를 독립 축으로 변환. 대각 입력을 벡터 정규화하지 않으며 W+S 및 A+D는 중립 처리.
- 레이스 시작, 메뉴 복귀, 일시정지/재개 시 입력과 고정 물리 루프를 초기화.
- F3 성능 오버레이에 평균/최대 프레임 시간을 추가.
- `npm run qa:input`에 W/A/S/D 단독, 동시 입력, 키 해제, key repeat, 사용자 바인딩, 포커스 상실 및 Drift/Nitro 동시 입력 테스트 추가.

## 2.1.0 기반 구조 변경

- 게임 소스 진입점을 `src/game/main.ts`로 이동하고 TypeScript 컴파일 결과를 `public/game/`에 생성하도록 분리.
- 기존 3D 엔진과 Canvas 호환 엔진의 기능 코드를 `src/game/**/*.ts`로 이전. 기존 트랙, 차량, AI 구성 및 게임 UI 콘텐츠는 유지.
- 20개 트랙 데이터와 20대 차량 카탈로그를 별도 모듈로 분리.
- 드리프트, 도로 가장자리 반응, 차량 충돌, 니트로 계산을 독립 모듈로 분리.
- 120Hz 고정 시간 간격 물리 루프와 키보드 입력 수명주기를 독립 모듈로 분리.
- 카메라 추적 설정, 렌더러 픽셀 비율, AI 난이도, 그랑프리 트랙 선정, 차량 카탈로그 관리 모듈 추가.
- 게임 HTML에서 인라인 JavaScript와 인라인 CSS를 제거하고 외부 `main.js` 및 `game.css`를 사용.
- Next.js App Router 화면을 TSX 호스트 컴포넌트로 분리.
- Electron Main/Preload를 TypeScript로 작성하고, 모듈 스크립트가 `file://`에서 차단되는 상황을 피하도록 `ur://` 보안 프로토콜 핸들러를 구성.
- Next.js 15.5 패치 라인과 React 19.3 라인으로 의존성 업데이트.

## 실행 환경

- Node.js 20.9 이상 권장
- npm 10 이상
- Three.js 0.160.0은 기존 구현과 호환성을 위해 CDN에서 로드하며, CDN 두 곳이 모두 실패하면 기존 Canvas 호환 엔진을 사용.

## 설치 및 실행

```bash
npm install
npm run dev
```

브라우저 개발 서버는 Next.js UI 호스트를 열고, 게임 화면은 `/game/index.html`을 iframe으로 로드해.

## 타입 검사 및 QA

```bash
npm run typecheck
npm run qa
```

- `npm run typecheck`: Next.js/React, 게임 모듈, Electron 코드 타입 검사.
- `npm run qa:migration`: 버전, 콘텐츠 수, 모듈 구성, 보안 설정 및 배포 설정을 검사.
- `npm run qa:runtime`: 컴파일된 브라우저 모듈의 JavaScript 구문, 로컬 import 경로, 외부 CSS/JS 진입점을 검사.
- `npm run qa:input`: 실제 InputManager/VehicleController TypeScript를 메모리에서 컴파일해 키 조합과 해제 동작을 자동 검사.

## 정적 사이트 빌드 및 미리보기

```bash
npm run build:web
npm start
```

`npm run build:web`은 게임 TypeScript 모듈을 `public/game/`에 컴파일한 다음 Next.js를 빌드해. Vercel 배포에서는 Vercel이 제공하는 `VERCEL=1` 환경 변수를 감지해 일반 Next.js 빌드(`.next/`)를 생성하고, 로컬/Electron 빌드에서는 정적 export(`out/`)를 생성해. `npm start`는 로컬 정적 export의 `out/`을 미리보기해.

Vercel에서는 Framework Preset을 `Next.js`, Build Command를 `npm run build:web`로 사용하고 Output Directory override는 비활성화해. `vercel.json`에도 `outputDirectory`를 지정하지 않아야 해. Netlify처럼 정적 파일을 직접 배포하는 호스트에서는 Vercel 환경 변수가 설정되지 않으므로 `npm run build:web` 실행 후 `out`을 배포 디렉터리로 사용해.

## Windows Electron 빌드

```powershell
npm install
npm run build
npm run dist:win
```

Portable 빌드:

```powershell
npm run dist:win:portable
```

빌드 산출물은 `release/`에 생성돼. 이 업로드 작업에서는 Windows 빌드를 실행하지 못했으므로 실제 EXE 생성 여부는 미검증이야.

## 프로젝트 구조

```text
app/                         Next.js App Router 및 글로벌 CSS
src/components/              React TSX 호스트
src/game/core/                게임 시작점, 설정, 고정 시간 루프, 오류 기록
src/game/physics/             드리프트, 충돌, 차량 물리, 니트로 계산
src/game/vehicles/            차량 데이터 및 카탈로그 관리
src/game/ai/                  AI 난이도 설정
src/game/tracks/              20개 트랙 데이터 및 그랑프리 경로 관리
src/game/rendering/            카메라 및 렌더러 설정
src/game/systems/              그랑프리 진행 로직
src/game/input/                키보드 입력과 설정 연결
src/game/runtime/              기존 3D 레이스 엔진의 TypeScript 호환 런타임
src/game/fallback/              기존 Canvas 호환 런타임
src/game/types/                게임/차량/트랙/AI 타입
public/game/                   게임 HTML, CSS 및 TypeScript 컴파일 결과
 electron/                     TypeScript Electron Main/Preload
scripts/                       마이그레이션 QA와 정적 미리보기 서버
```

## 중요한 마이그레이션 한계

이 버전은 2.0.1의 거대한 단일 게임 스크립트를 그대로 HTML에 남겨 두지 않고 TypeScript 소스로 이전했으며, 주요 계산과 데이터 일부를 모듈로 추출한 **단계적 포팅본**이야. 그러나 모든 구형 코드가 완전한 strict typing 상태가 된 것은 아니야.

- `src/game/runtime/MainEngine.ts`는 기존 3D 렌더러·메뉴 연결·AI 주행 코드를 크게 변경하지 않기 위해 `@ts-nocheck` 호환 계층으로 유지돼.
- `src/game/input/SettingsBridge.ts`와 `src/game/fallback/CanvasFallback.ts`도 기존 DOM/Canvas 브리지 보존을 위해 호환 계층으로 남아 있어.
- React TSX는 현재 전체 화면을 감싸는 `GameCanvas` 호스트야. 실제 게임 메뉴와 HUD DOM은 기존 HTML 구조로 보존되어 있으며, 각 메뉴를 개별 React 컴포넌트로 완전 재작성한 것은 아니야.
- `SaveSystem`, `EconomySystem`, `RecordSystem`, `AIController`, `VehicleController`, `TrackGenerator`, `Lighting`, `Effects`를 모두 독립 클래스/모듈로 분리한 단계는 아직 아니야. 기존 구현은 런타임 호환을 위해 `MainEngine.ts`에 일부 남아 있어.
- 원본 2.0.1 QA 스크립트는 monolithic HTML 내부의 함수 위치를 기준으로 작성되어 있었어. 이전 과정에서 소스 위치가 바뀌어 기존 스크립트는 `docs/migration/legacy-qa-2.0.1/`에 참고용으로 보존했고, 2.1.0에서는 새로운 구조 QA와 컴파일 출력 검사를 사용해.

자세한 내용은 [`docs/TS_MIGRATION_2.1.0_KO.md`](docs/TS_MIGRATION_2.1.0_KO.md)를 확인해.
