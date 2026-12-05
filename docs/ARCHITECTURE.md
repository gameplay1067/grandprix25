# GRANDPRIX 26 — 아키텍처

이 문서는 GRANDPRIX 26의 소스 구조와 주요 시스템의 동작 방식을 설명합니다. 검사 결과는 [2.2.7 Codex QA](qa/2.2.7-billboard-codex.md)와 [이전 Perplexity 기록](QA%20Report%20-%20Perplexity.md)에, 버전별 변경 내용은 [CHANGELOG.md](CHANGELOG.md)에 있습니다.

## 1. 전체 구조

```text
app/                  Next.js App Router 호스트 페이지 (layout.tsx, page.tsx, globals.css)
src/components/       React 클라이언트 컴포넌트 (GameCanvas.tsx, LanguageProvider.tsx)
src/game/             게임 TypeScript 소스 → tsconfig.game.json으로 public/game/에 컴파일
public/game/          게임 HTML(index.html), CSS(game.css, ui.css), 컴파일된 ES 모듈
electron/             Electron Main/Preload (main.ts, preload.ts, tsconfig.json)
scripts/              QA 스크립트와 정적 미리보기 서버
docs/migration/       2.1.0 전환 때 보관한 구형 Electron·QA 코드 (참고용, 빌드에 쓰이지 않음)
```

- 웹: React 호스트가 `public/game/index.html`을 iframe으로 불러옵니다. 게임 메뉴와 HUD는 이 HTML의 DOM입니다.
- 데스크톱: Electron이 Next.js 정적 export 결과(`out/`)를 `ur://` 프로토콜로 불러옵니다.
- Three.js 0.160.0은 CDN에서 불러옵니다. 불러오지 못하면 `fallback/CanvasFallback.ts`의 2D Canvas 호환 모드로 실행합니다.
- 컴파일된 `public/game/**/*.js`도 저장소에 커밋합니다. 소스를 바꾸면 `npm run game:build`로 다시 만들어야 합니다.

## 2. 게임 모듈 (`src/game/`)

| 폴더 | 파일 | 역할 |
|---|---|---|
| `core/` | `GameConfig.ts` | `GAME_INFO`(버전, AI 25대, `GRID_SIZE` 26), 도로 폭(타임어택 25.5 m, 그랑프리 28.6 m), 렌더링·물리 설정 |
| | `GameEngine.ts`, `GameLoop.ts` | 초기화 순서, 120 Hz 고정 시간 루프 (긴 프레임은 최대 12스텝) |
| | `ErrorLogger.ts` | 오류 기록 연결 |
| `runtime/` | `MainEngine.ts` | 3D 장면, 트랙 월드, 플레이어·AI 주행, 그랑프리 진행, HUD, 화면 전환 |
| `input/` | `InputManager.ts` | 물리 키 `Set` + 키 토큰 참조 카운터, `event.key`/`event.code` 추적, blur·visibility 초기화 |
| | `SettingsBridge.ts` | 설정 화면, 키 바인딩, 사운드 |
| `vehicles/` | `CarData.ts`, `CarManager.ts` | 20대 차량 데이터와 성능 프로필 |
| | `VehicleController.ts` | throttle / brake / steering / drift / nitro 축 분리 |
| | `RallyKit.ts` | 랠리 차체 비율, 키트 부품, 정적 메시 병합(`mergeGeometries`) |
| `physics/` | `DriftSystem.ts`, `CollisionSystem.ts`, `VehiclePhysics.ts`, `NitroSystem.ts` | 드리프트 각도, 코너 접지, 도로 경계·차량 간 충돌, 속도 HUD, 니트로 충전 |
| `ai/` | `AIDifficulty.ts` | Easy / Normal / Hard / Expert 파라미터 |
| `tracks/` | `TrackData.ts`, `TrackManager.ts` | 20개 트랙, 환경, 그랑프리 경로 선택 |
| `systems/` | `GrandPrixSystem.ts` | 그랑프리 구간과 예상 거리 |
| | `RaceFlow.ts` | 레이스 흐름 규칙과 확정된 결과 스냅샷 (아래 4절) |
| | `SecretCoinProducer.ts` | 비밀 코인 메뉴 (2.2.4) |
| `rendering/` | `Camera.ts`, `Renderer.ts` | 카메라 추적, 픽셀 비율 |
| | `VehiclePreview.ts` | TA/GP/Garage가 함께 쓰는 하나의 3D 프리뷰 컨텍스트 |
| | `RaceGates.ts` | 체크포인트 게이트, 결승 아치, 거리 표지판, 주차 구역 |
| | `GrandPrixPodium.ts`, `PodiumPeople.ts` | 시상식 장면·카메라·퇴장과 인스턴싱 캐릭터 |
| | `GrandPrixBillboard.ts` | 실제 결과로 그리는 3D 전광판 표면과 순차 공개 |
| `i18n/` | `index.ts`, `locales/en.ts`, `locales/ko.ts` | 영어/한국어 문구. 신규 사용자는 English, `ur_language`에 저장 |
| `types/` | `*.ts`, `Global.d.ts` | 게임·차량·트랙·AI·DOM 타입 |
| `utils/` | `math.ts` | clamp / lerp / smoothstep |

## 3. 타입 안정성

- `tsconfig.json`, `tsconfig.game.json`, `electron/tsconfig.json` 모두 `strict: true`입니다.
- `MainEngine.ts`, `SettingsBridge.ts`, `CanvasFallback.ts`는 아직 `@ts-nocheck` 호환 계층입니다. 2.1.0 전환 때 큰 동작 변경을 피하려고 남겼습니다. 그래서 프로젝트 전체가 완전한 strict TypeScript라고 말할 수는 없습니다.
- 새 로직은 strict 모듈로 분리합니다. 예: `VehicleController.ts`, `RaceFlow.ts`, `RaceGates.ts`, `SecretCoinProducer.ts`.

## 4. AI 그랑프리 레이스 흐름 (2.2.5)

### 구간 전환과 체크포인트

- 그랑프리는 여러 트랙을 하나의 연속 도로로 잇습니다. 각 트랙 길이의 84% 지점(`grandPrixStageTriggerDistance()`)이 다음 트랙으로 넘어가는 전환 지점입니다.
- 이 지점에 3D 체크포인트 게이트를 세웁니다(`buildCheckpointGate`). 게이트 이름은 그랑프리 경로 데이터의 다음 트랙 이름을 그대로 씁니다.
- 게이트 빔 높이는 12.2 m(`GATE_BEAM_CLEARANCE`)이고 기둥은 도로 바깥에 둡니다.
- 전환 시 `transitionGrandPrixStage`가 좌표를 다시 잡습니다. 지나온 게이트는 이음매 목록으로 옮겨 같은 위치에 남겨 두고, 다음 게이트를 새로 세웁니다. 차량은 멈추거나 순간이동하지 않습니다.

### 맵 변경 안내

- `trackNoticePhase()`: 전환 지점 620 m 전(`TRACK_NOTICE_LEAD_M`)부터 "다음 구간에서 맵이 변경됩니다 / 다음 맵: X"를 4.6초 동안 보여 줍니다.
- 전환이 일어나는 같은 스텝에서 "맵 변경: X"를 3.8초 동안 보여 줍니다.
- 안내는 하나의 `#trackNotice` 요소를 다시 씁니다. 표시 시간은 프레임 dt로 세고, 페이드는 CSS가 처리합니다. 구간마다 각 안내를 한 번만 기록합니다(`noticeLog`).

### 결승선

- 결승 판정 거리는 모든 차량이 같은 `finishLineDistance() = raceStartDistance + trackLength`입니다.
- 최종 트랙에서 플레이어가 700 m 이상 달리면 결승 아치, 체커 라인, 거리 표지판, 주차 구역을 한 번 만듭니다(`buildFinishArch`, `buildDistanceBoard`, `buildParcFerme`).
- 구조물은 재질별로 병합한 메시이고, 실시간 조명과 그림자를 쓰지 않습니다. 트랙 월드를 버릴 때 형상·재질·캔버스 텍스처를 함께 해제합니다.
- 같은 스텝에서 여러 차량이 넘으면 `queueFinishCrossing` / `commitFinishCrossings`가 넘어간 거리(overshoot) 순서로 확정합니다.

### 결승 후 주차

- 통과한 플레이어는 드리프트·니트로·조향이 꺼지고 입력을 무시합니다. 차체 각도는 그대로 이어받아 부드럽게 도로 방향으로 돌아옵니다.
- `parcSlot(position)`: 결승선 뒤 900 m에서 시작해 12 m 간격(차 두 대 길이 + 여유, 이웃 차가 차선을 바꿀 공간), 홀수 순위는 왼쪽(−4.2 m), 짝수 순위는 오른쪽(+4.2 m) 차선입니다. 1–26위가 서로 다른 번호 슬롯을 가집니다.
- `updateParcFerme`: 고정 물리 스텝마다 실행합니다. 각 차는 `parcTargetSpeed`로 슬롯 앞에서 멈출 속도를 계산하고, `approachSpeed`로 가감속합니다.
- 앞 차와의 간격 규칙(`followSpeedLimit`, 앞 차 속도 + 22 m/s² 제동 거리 기준):
  - 지금 옆으로 겹치는 차는 차 길이만큼 뒤에서 따라갑니다(강한 제한, 필요하면 최대 30 m/s²까지 제동).
  - 같은 슬롯 열(홀수/짝수 순위) 안에서는 더 좋은 순위의 차를 추월하지 않습니다. 낮은 순위 차량이 앞쪽 슬롯에 먼저 섰으면 높은 순위 차량은 안전거리를 유지하며 바깥쪽으로 돌아갑니다.
  - 차선 이동 경로가 겹칠 차는 9.5 m/s²로 부드럽게 물러납니다(약한 제한).
- 차선 이동은 두 차의 횡방향 정지 거리까지 미리 보고, 이동하면 간격이 좁아질 때는 멈춥니다. 최소 여유는 0.35 m입니다.
- 위치는 항상 연속으로 움직입니다. 순간이동은 쓰지 않습니다.

### 최종 순위와 Skip

- `classifyGrandPrix()`: 완주한 차는 결승 통과 순서를 그대로 유지합니다. 완주하지 못한 차는 실제 진행(트랙 인덱스, 그다음 코스 거리) 순서로 뒤에 붙입니다. 무작위 요소가 없습니다.
- `finalizeGrandPrixClassification(reason)`은 한 번만 실행됩니다. 이후 `getStandings()`는 고정된 순위를 돌려줍니다.
- Skip 버튼(`skipButtonVisible`): 플레이어 완주 후 10초(`GP_SKIP_DELAY_S`)가 지났고, 완주하지 못한 AI가 1대 이상 있고, 아직 순위가 확정되지 않았을 때만 보입니다.
- Skip을 누르지 않아도 완주 30초(`GP_AUTO_FINALIZE_S`) 후에는 자동으로 확정합니다.
- 정상 재생은 순위가 확정되고 정렬 주차가 끝나면 시작합니다. 주차가 정지 상태로 교착되거나 제한 시간을 지나면 결과 시각화로 이어갑니다. AI 도착 대기 건너뛰기는 기존 순위 확정 로직을 거친 직후 3D 전광판을 엽니다.

### 3D 시상식과 결과 (2.2.7)

- `startGrandPrixPodium`은 기존 기록·시즌 포인트·보상 처리를 한 번 호출하고, 지급 이후의 잔액과 다음 라운드를 확정 순위와 함께 복사합니다. 미완주 진행률은 실제 체크포인트 사이의 구간 거리에서 구합니다.
- `GrandPrixPodium`은 상위 3대의 차량 형상과 별도의 3D 무대를 기존 WebGL 렌더러로 그립니다. 정상 재생은 60초, 시상식 건너뛰기는 시작 5초 뒤부터 가능합니다.
- `GrandPrixBillboard`는 넓은 화면의 2열 표와 좁은 화면의 1열 표를 각각 필요할 때 한 번 그립니다. 화면의 깊이를 사용하며, 셰이더에서 순위·구간 기록·보상을 순차 공개합니다. 직접 결과 경로는 최초 프레임부터 모두 표시합니다.
- 26명 결과를 읽을 시간 뒤에 인물이 퇴장합니다. 출연 인물이 없는 직접 결과 경로에서는 새 인물을 만들지 않습니다. 빈 무대에는 결과와 잔해가 유지되며 다시 플레이·홈 버튼이 나타납니다.
- 무대와 캐릭터는 인스턴싱으로 묶고 파티클은 고정 버퍼에서 재사용합니다. 퇴장 직후 캐릭터 GPU 자원을 해제하고, 최종 화면이 정지하면 반복 렌더링을 멈춥니다. 두 버튼은 다음 장면으로 이동할 때 나머지 전광판·무대 자원을 해제합니다.

### 테스트 훅

- URL에 `?qa=1`이 있을 때만 `window.GP26_QA`를 설치합니다. 기능: 자동 조향, 위치 이동, 속도 지정, 체크포인트·결승 앞으로 이동, Skip, 확정.
- 일반 실행에는 설치되지 않습니다. 진단 값은 `window.ULTIMATE_RACING_DIAGNOSTICS.raceFlow`에서 읽을 수 있습니다.

## 5. 저장 데이터

- LocalStorage 키는 `ur_*` 접두어를 유지합니다. 예: `ur_economy_v1`(코인·보유 차량, 스키마 3), `ur_language`, `ur_ai_vehicle_mode`.
- 이름이 GRANDPRIX 26으로 바뀌었어도 저장소 이름, 저장 키, Electron appId와 userData 폴더는 그대로입니다.

## 6. 빌드 출력 모드

- `next.config.ts`는 `process.env.VERCEL === '1'`이면 일반 Next.js 빌드(`.next/`)를 만듭니다.
- 그 밖의 환경(로컬, Electron, 정적 호스팅)에서는 `output: 'export'`와 `assetPrefix: '.'`로 `out/`을 만듭니다.
- 배포 설정은 [SETUP.md](SETUP.md)를 참고하세요.
