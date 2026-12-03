# GRANDPRIX 26 — QA Report (Perplexity)

이 문서는 GRANDPRIX 26(2.2.2까지 ULTIMATE RACING)의 모든 Perplexity QA 기록을 하나로 합친 통합 QA 보고서입니다. 이전에 `docs/`에 버전별로 흩어져 있던 QA 보고서 12개(중복 1개 포함)와 원본 소스 무결성 기록 3개를 이 문서로 옮겼습니다. 앞으로의 QA 결과도 이 문서에 버전별로 추가합니다.

작성 원칙

- 실제로 실행한 검사만 PASS로 기록합니다. 실행하지 않은 검사는 NOT TESTED, 실행할 수 없었던 검사는 BLOCKED로 적습니다.
- 헤드리스 모델, 가상 시간 soak, 단위 테스트 결과는 실제 3D 플레이 측정값과 구분해서 적습니다.
- 아이디어, 향후 계획, 제안은 이 문서에 넣지 않습니다. 변경 내용은 [CHANGELOG.md](CHANGELOG.md)에, 구조 설명은 [ARCHITECTURE.md](ARCHITECTURE.md)에 있습니다.
- 원본 테스트 로그와 시뮬레이션 원시 데이터는 [`qa/`](qa/)와 [`simulation/`](simulation/) 폴더에 그대로 보관합니다.

---

## 1. Project Information

| 항목 | 내용 |
|---|---|
| 프로젝트 | GRANDPRIX 26 (2.2.2까지 ULTIMATE RACING) |
| QA 수행 | Perplexity |
| 현재 버전 | 2.2.5 |
| 보고서 갱신일 | 2026-12-04 |
| 저장소 | `gameplay1067/grandprix26` (이전 이름 `grandprix25`) |
| 기준 브랜치 | `main` |
| 2.2.5 기준 SHA | `f1abb8f62f2acbb8dad50f237e787e1cf9b89176` (PR #10 병합) |
| 2.2.5 작업 브랜치 | `feature/2.2.5-ai-grand-prix-race-flow` |

### 버전별 기준과 PR

| 버전 | 기준(base) | 브랜치 / PR | 비고 |
|---|---|---|---|
| 2.2.5 | `f1abb8f` (main, PR #10 병합) | `feature/2.2.5-ai-grand-prix-race-flow` | 이 문서의 5.1절 |
| 2.2.4 | `305ec26` (main, PR #9 병합) | `feature/2.2.4-rally-physics-secret-coins`, PR #10 | |
| 랠리 디자인 | main | PR #9 (버전 번호 없이 병합, 2.2.4에 포함) | |
| 2.2.3a | `2390f5d` (2.2.2, PR #6 병합 후) | `feature/2.2.3a-grandprix26`, PR #8 | |
| 2.2.2 | `df95623` | `feature/2.2.2-perplexity`, PR #6 | |
| 2.2.1 | `078b094` (main, PR #4 포함) | `feature/2.2.1-handling-tuning`, PR #5 | |
| 2.2.0 | — | ZIP 패치 | |
| 2.1.0 | 2.0.1 ZIP | PR #1, #2 (Vercel 빌드 수정) | GitHub 저장소 시작 |
| 1.8.0–2.0.1 | 이전 ZIP 백업 | — | GitHub 저장소 이전 |

### 원본 소스 무결성 기록 (SHA-256)

이전에 `docs/*SHA256*.txt` 파일 3개로 보관하던 값입니다.

| 기록 | SHA-256 | 대상 파일 |
|---|---|---|
| 최초 원본 | `32dc1f6a4a9b64ec5898900ad13d0041abe52c79d11a96e63324ce07df9aa06b` | `ultimate_racing_index.html` |
| 1.6.0 원본 | `6f19ade72637696744b775a8b63b47c742af8978d58d0e472e8abc2bb6e371ce` | `ULTIMATE_RACING_NEXT/public/game/index.html` (1.7.0 작업 기준) |
| 2.0.0 원본 | `3e11a8191c9bee896e8cb03f81bfa7f5bbd1cc5c0358fbefd822e862958536cf` | `public/game/index.html` |

---

## 2. Overall QA Summary

| 버전 | 주요 범위 | 자동 검사 | 브라우저 실행 검사 | 판정 |
|---|---|---|---|---|
| 2.2.5 | 체크포인트·맵 변경 안내, 3D 결승선, 결승 후 정렬 주차, Skip | migration 38/38, input 23/23, typecheck PASS, build:web·electron:build PASS | 레이스 흐름 40/40, gp26 15/15, t223reg 30/30, t224 47/47, Electron PASS | PASS (실 GPU 미검증) |
| 2.2.4 | 랠리 비율, 속도별 조향·드리프트, GP 넓은 도로, 비밀 코인 | migration 33/33, input 23/23 | gp26 15/15, t223reg 30/30, 비밀 메뉴 33/33, 도로 8/8, 조향 7/7 | PASS (실 GPU 미검증) |
| 2.2.3a | AI 25대(총 26대), GRANDPRIX 26 이름 변경 | migration 26/26, input 23/23, typecheck 0 errors | gp26 테스트, 2.2.2 회귀 30/30 | PASS (GP 완주 NOT TESTED) |
| 2.2.2 | UI 재설계, 3D 프리뷰 수정, 영어/한국어 | migration 23/23, input 23/23 | Playwright 30/30 | PASS (typecheck 기존 오류) |
| 2.2.1 | 조향 +5%, 충돌 카메라 흔들림 감소 | migration 17/17, input 23/23 | 카메라·조향·입력 측정 | PASS |
| 2.2.0 | 입력 시스템, 고정 시간 루프 | input 23/23, 구조 17/17 | NOT TESTED | 자동 검사 PASS |
| 2.1.0 | TypeScript 모듈 전환, Vercel 빌드 | 구조 15개, strict tsc(호환 3파일 제외) | NOT TESTED (의존성 설치 실패) | 부분 검증 |
| 2.0.1 | 드리프트 차체 회전 표시 | `npm run qa` 전체 통과 | NOT TESTED | 자동 검사 PASS |
| 2.0.0 | 가드레일, Easy AI, Ghost Mode, 순위 보상 | `npm run qa` 전체 통과 | BLOCKED (EGL 초기화 실패) | 자동 검사 PASS |
| 1.9.0 | 277km/h 상한 제거, 공통 충돌, 보상 | `npm run qa` 11개 스크립트 통과 | BLOCKED (DOM 결과 시간 초과) | 자동 검사 PASS |
| 1.8.0 | GP 경제, 상점, 차량 능력 | `npm run qa` 8개 스크립트 통과 | BLOCKED (CDN DNS 실패) | 자동 검사 PASS |
| Phase 6 | 물리·AI·트랙·UI 정적 검사 | 결정론적 시뮬레이션 100회 | WebGL2 프로브만 PASS | 부분 검증 |

모든 버전에서 실제 GPU의 FPS(80 FPS 목표 포함), 설치 파일 실행, 사람의 주관적 조작감은 측정하지 않았습니다.

---

## 3. Performance & Optimization

### 측정 환경

- 2.2.1 이후 브라우저 검사는 Playwright + Chromium 헤드리스와 SwiftShader 소프트웨어 WebGL에서 실행했습니다. 2.2.4부터는 Electron(xvfb) 실행도 확인했습니다.
- SwiftShader는 CPU로 그리기 때문에 프레임 시간이 200 ms를 넘습니다. 그래서 FPS 값은 실제 성능 지표로 쓰지 않고, draw call·삼각형 수·CPU 시간·메모리만 비교합니다.

### 버전별 수치

| 버전 | 항목 | 결과 |
|---|---|---|
| 2.2.5 | draw call / 삼각형 (AI 25대 레이스, 2회) | main 659–675 / 92,015–92,513 → 2.2.5 674 / 93,520–93,541 |
| 2.2.5 | `animate` / `updateAICars` CPU | main 13.73–14.10 / 3.84–4.84 ms → 2.2.5 12.54–12.70 / 2.93–3.54 ms |
| 2.2.5 | 메모리 (GP 3회 반복 후 메뉴) | geometry 651 → 651 → 651, texture 27 → 27 → 27, 남은 게이트 0 |
| 2.2.4 | draw call / 삼각형 (AI 25대 레이스) | main 609–659 / 89,991–92,039 → 2.2.4 673–688 / 93,461–94,489 |
| 2.2.4 | `animate` CPU | main 12.3–13.0 ms → 2.2.4 10.9–12.0 ms |
| 랠리 디자인 (PR #9) | AI 차량 정적 메시 | 차량마다 재질별 1개 메시로 병합. draw call 유지, 26대 출발 시 삼각형 약 +12k |
| 2.2.3a | `updateAICars` CPU | 24대 3.20/3.59 ms, 25대 3.76/3.19 ms (프로파일 2회씩, 측정 편차 범위) |
| 2.2.3a | `animate` JS | 24대 11.48/11.40 ms, 25대 12.96/11.18 ms |
| 2.2.3a | `getStandings` | 0.03–0.10 ms/프레임 |
| 2.2.3a | draw call / 삼각형 | 24대 625–682 / 91.8k–93.9k, 25대 720–724 / 94.6k–100.4k |
| 2.2.3a | JS 힙 (GC 후) | GP 6회 반복 19.5 → 20.1 MB, 62초 주행 20.1–20.3 MB. 증가 추세 없음 |
| 2.2.2 | 빌드 시간 | 게임 TS 약 2.4초, Next.js 약 19.6초 (First Load JS 103 kB) |
| 2.2.2 | WebGL 컨텍스트 | 메인 1 + 프리뷰 1. 화면 전환 18회 후에도 프리뷰 1개 |
| 2.2.2 | JS 힙 | 메뉴 약 16 MB, Garage 약 18 MB |
| 2.2.1 | JS 힙 (Time Attack 6초) | 16.6 MB, 2.2.0과 같음 |
| 2.2.1 | 프레임 시간 (SwiftShader) | 2.2.0 평균 265 ms / 2.2.1 평균 261 ms |
| 2.2.0 | 고정 시간 루프 | 60 Hz 프레임에서 120 Hz 물리 2스텝, 긴 프레임은 최대 12스텝으로 제한 (input 테스트) |
| 1.9.0 / 2.0.0 | 1시간 가상 물리 soak (120 Hz, 432,000스텝) | Node 실행 약 0.69–1.09초, heap 5.15 → 5.92 MB (1.9.0), 5.16 → 6.73 MB (2.0.0). 실제 게임 1시간 실행이 아님 |

### 성능 관련 구조 개선 (기록)

- Phase 6: AI가 같은 프레임의 교통 스냅샷 하나를 읽도록 변경, 미니맵 경로 캐시, Garage 프리뷰 렌더러 지연 초기화, 저 FPS 시 DPR/그림자를 낮추는 적응형 품질.
- 1.4.0–1.5.0: 동적 그림자 맵 렌더링을 끄고 조명 없는 지면/수면 사용.
- 2.2.2: 프리뷰는 호스트가 보일 때만 렌더하고 `ResizeObserver`로 크기 조정, dispose 시 `forceContextLoss()`.
- PR #9: AI 차량 정적 메시 병합.
- 2.2.5: 체크포인트·결승 구조물은 재질별 병합 메시로 만들고 실시간 조명과 그림자를 쓰지 않습니다. 트랙 월드를 버릴 때 캔버스 텍스처까지 해제합니다.

### 측정하지 않은 항목 (모든 버전 공통)

| 항목 | 상태 |
|---|---|
| 실제 GPU 평균/최소/최대 FPS, 80 FPS 유지 | NOT TESTED |
| 실제 게임 CPU/GPU 사용률 | NOT TESTED |
| 4시간 또는 1시간 실시간 연속 주행 | NOT TESTED |
| Windows 설치 파일(NSIS)·포터블 실행 | NOT TESTED |

---

## 4. Code & Function Inspection

### 빌드와 정적 검사

| 버전 | typecheck | game:build | build:web | electron:build | ESLint |
|---|---|---|---|---|---|
| 2.2.5 | PASS (0 errors) | PASS | PASS | PASS | BLOCKED (설정 없음) |
| 2.2.4 | PASS (0 errors) | PASS | PASS | PASS | BLOCKED |
| 2.2.3a | PASS (0 errors, `electron/main.ts` TS2339 4건 수정) | PASS (2.4–3.5초) | PASS (약 18.8초) | PASS | BLOCKED |
| 2.2.2 | FAIL (기존 `electron/main.ts` TS2339 4건) | PASS | PASS | NOT TESTED | BLOCKED |
| 2.2.1 | web·game PASS, electron FAIL (같은 4건) | PASS | PASS | NOT TESTED | BLOCKED |
| 2.1.0 | game 모듈 strict PASS (`MainEngine.ts`, `SettingsBridge.ts`, `CanvasFallback.ts`는 `@ts-nocheck`) | PASS | BLOCKED (npm `EAI_AGAIN`) | BLOCKED | — |

ESLint는 저장소에 설정 파일이 없어서 실행하지 않았습니다. `npm run lint`는 typecheck의 별칭입니다.

### 자동 QA 스크립트

| 스크립트 | 범위 | 최근 결과 |
|---|---|---|
| `scripts/qa-typescript-migration.mjs` (`qa:migration`) | 버전 메타데이터, 20개 트랙, 20대 차량, AI 25대·GRID 26, 저장 키, i18n, 2.2.4 조향·드리프트·도로·비밀 코인, 2.2.5 레이스 흐름 규칙 | 2.2.5: 38/38 PASS |
| `scripts/qa-runtime-output.mjs` (`qa:runtime`) | 컴파일 결과 구문, import 경로, 외부 CSS/모듈 진입점 | 2.2.5: PASS |
| `scripts/qa-input-system.mjs` (`qa:input`) | 동시 키 입력, 키 해제, key repeat, blur 초기화, 키 바인딩, 고정 시간 루프 | 2.2.5: 23/23 PASS |
| `docs/migration/legacy-qa-2.0.1/*.mjs` | 1.8.0–2.0.1 구형 검사 (static, settings, driving, physics, classification, balance, economy, guardrail, shop, sim, soak, drift, v2) | 2.0.1 시점 전체 통과. 현재 구조에서는 실행하지 않는 참고 보관본 |

### 단위·모델 검사 기록 (버전별 핵심 수치)

1.8.0

- 드리프트 충전: 기본 0.105/s → 0.125/s (+19.05%). 드리프트 키·조향(|0.12| 초과)·속도(16 m/s 초과) 없이는 0/s.
- 플레이어 성능: PULSE 최고속도 91 → 100 m/s(기본값), 가속 31 → 33.5 m/s². 플레이어 보정 후 106 m/s / 35.845 m/s².
- `makeAICar`의 `rival.variation` 미초기화로 AI 속도에 `NaN`이 들어갈 수 있던 문제를 찾아 .975–1.023 범위로 초기화.

1.9.0

- 277 km/h 정체 원인: 코너링 능력에 따라 목표 최고속도에 곱하던 `0.72` 배수. 제거 후 `cornerTractionState()`가 연속 계산.
- 공통 충돌(`resolveRacerCollision`, 반발계수 0.14): 동일 질량 30/20 m/s → 24.3/25.7 m/s, 운동량 51.136364 보존.
- 드리프트 충전 0.145 → 0.173/s (+19.31%). 35% → 100% 게이지 약 4.48초 → 3.86초 (45 m/s 모델).
- 타임어택 보상 기본 80 + 30% 확률 40. 100,000회 표본에서 보너스율 29.98%.
- GP 7연승 정산 테스트에서 일일 제한 없이 7건 모두 지급.

2.0.0

- 도로 경계 충돌: 근접 시 속도 손실 0, 실제 접촉 시 `1.2 + strength × 8.8` m/s 손실, 0.48초 재충돌 억제. 단위 테스트에서 약 1.62–8.19 m/s.
- 코너 106 m/s에서 `longitudinalGrip=0.975568` (가속력 약 2.44% 감소, 최대 3%).
- 속도계: 정지 `000`, 100 m/s `360` km/h.
- Ghost Mode 재질 복제·복원, 충돌 게이트, 보상 동등성 검사 통과.

2.0.1

- 원인: 드리프트 각도는 계산됐지만 플레이어 차체 렌더링(`car.rotation.y = vehicleYaw`)에 적용되지 않았음.
- 수정 후 기준 차량 차체 각도 0.380 rad(21.8°), 범위 0.34–0.43 rad, 목표 95% 도달 약 0.419초, 좌우 대칭 PASS.

2.2.0

- 입력 테스트 14개 케이스(W+A/W+D/S+A/S+D, W+S·A+D 중립, 키 개별 해제, repeat, blur, 바인딩, 드리프트/니트로 독립, attach/dispose, 고정 스텝) 23/23 PASS.

2.2.1

- 상수: `STEERING_STRENGTH` 1.00 → 1.05, `CAMERA_IMPACT_DAMPING` 0 → 0.20, `CAMERA_IMPACT_RECOVERY` 0.16 s, `CAMERA_IMPACT_MAX_YAW` 0.09 rad, `CAMERA_IMPACT_MAX_LATERAL` 0.35 m.
- 새 이벤트 리스너 없음, 프레임당 할당 없음.

2.2.4

- 게임 내 실측: 조향 요레이트 6.8 m/s 0.66 rad/s(반경 약 10 m), 59.7 m/s 0.39 rad/s.
- 드리프트 각도 27.6 m/s 0.12 rad, 61 m/s 0.43 rad, 81.9 m/s 0.45 rad. 해제 시 샘플 간 최대 변화 0.05–0.11 rad.
- 도로 폭: TA 25.5 m(차선 제한 10.179), GP 28.6 m(차선 제한 11.729). GP 후 메뉴 복귀 시 25.5 m로 복원.

### 헤드리스 시뮬레이션 기록

| 버전 | 횟수 | 결과 (모델 값, 실제 플레이 승률 아님) | 원시 데이터 |
|---|---|---|---|
| Phase 6 | 100회 (20개 트랙 × 5 시나리오, 25대) | AI 완주 2,400/2,400, 비정상 값 0, 충돌 후 잔여 근접 관측 1,434 | — |
| 1.8.0 | 5,000회, 10.49초 | 플레이어 우승 44.60%, 포디움 96.04%. Easy 100% / Normal 52.20% / Hard 13.15% / Expert 0.38% | [`simulation/race-simulation-5000.json`](simulation/race-simulation-5000.json) |
| 2.0.0 | 5,000회, 약 20.72초 | 플레이어 우승 80.14%, 포디움 96.16%. Easy 100% / Normal 80.60% / Hard 76.45% / Expert 54.23% | [`simulation/race-simulation-5000.csv`](simulation/race-simulation-5000.csv) |
| 1,000회 기록 | 1,000회 | 원시 데이터만 보관 | [`simulation/race-simulation-1000.json`](simulation/race-simulation-1000.json) |

전체 실행 로그: [`qa/automated-qa-log.txt`](qa/automated-qa-log.txt), 1시간 가상 soak: [`qa/physics-soak-1hour-virtual.json`](qa/physics-soak-1hour-virtual.json), 2.1.0·2.2.0 로그: [`qa/`](qa/).

---

## 5. Gameplay & UI Testing

### 5.1 v2.2.5 — AI Grand Prix 레이스 흐름

테스트 환경: Linux 샌드박스, Playwright + Chromium(SwiftShader), 로컬 정적 서버. 테스트 전용 훅은 URL에 `?qa=1`이 있을 때만 생깁니다(`window.GP26_QA`: 자동 조향, 위치 이동, 속도 지정). 일반 플레이에는 설치되지 않습니다.

테스트 스크립트는 저장소 밖의 Playwright 스크립트입니다. 아래는 2.2.5 최종 코드로 실제 실행한 결과입니다.

**체크포인트·맵 변경 안내 (14/14 PASS)**

| 항목 | 결과 |
|---|---|
| 레이스 시작 시 3D 체크포인트 게이트 생성, 라벨은 GP 경로 데이터의 실제 트랙 이름 | PASS |
| 안내 구간 전에는 안내 없음 | PASS |
| EN 예고: "The track changes ahead." / "Next Track: <실제 이름>", 페이드 인 | PASS |
| 체크포인트를 지나는 순간 트랙 전환, "Track Changed: <실제로 불러온 트랙>" | PASS |
| 안내 요소 1개, 중복 안내 없음 | PASS |
| 지난 게이트는 새 트랙 이음매에 다시 배치, 다음 구간 게이트 생성 | PASS |
| 안내가 3초 이상 보인 뒤 페이드 아웃 | PASS |
| 전환 중 레이스 계속 진행(정지·순간이동 없음) | PASS |
| KO 예고 "다음 구간에서 맵이 변경됩니다." / "다음 맵: <한국어 이름>" | PASS |
| KO 변경 "맵 변경: <이름>"(예고와 같은 이름), "체크포인트 2 / 2" | PASS |
| 마지막 구간: 체크포인트 게이트 없음, 안내 총 4회(반복 없음) | PASS |
| 2구간 게이트 라벨 정확 | PASS |
| 메뉴로 나가면 게이트·안내 정리 | PASS |
| 페이지 오류 없음 | PASS |

**결승선·주차·Skip (19/19 PASS)**

| 항목 | 결과 |
|---|---|
| 최종 트랙에 결승 아치·거리 표지·주차 구역 생성 | PASS |
| 플레이어와 AI가 같은 결승 거리(`raceStart + trackLength`)로 판정 | PASS |
| 드리프트 상태로 결승 통과(테스트가 실제로 드리프트함) | PASS |
| 통과 후 드리프트·니트로 종료, W+D+Space를 계속 눌러도 입력 무시 | PASS |
| 속도가 다시 오르지 않음(자연 감속) | PASS |
| 차체 방향이 부드럽게 정렬(150 ms당 최대 0.033 rad) | PASS |
| 완주 후 10초 동안 Skip 숨김 | PASS |
| 10초 후 미완주 AI가 있을 때 Skip 표시, 오른쪽 위(1181, 338), 라벨 "Skip" | PASS |
| 3번 연속 클릭에도 확정 1회(나머지 2회 무시) | PASS |
| 26행, 순위·ID 중복 없음, 완주 차량이 결승 통과 순서대로 앞 | PASS |
| 미완주 AI는 실제 진행(트랙 인덱스 → 코스 거리) 순서, 완주 차량보다 위로 가지 않음 | PASS |
| 완주 기록이 그대로 유지됨 | PASS |
| 26대 모두 번호 슬롯에 정확히 주차(게임 시간 31.8초) | PASS |
| 주차 중 겹침 없음(모든 스텝·모든 쌍 최소 간격 0.35 m) | PASS |
| 순간이동 없음(스텝당 최대 0.893 m, 뒤로 이동 0회) | PASS |
| 슬롯 번호 = 최종 순위 | PASS |
| 결과 화면 1회 표시, 순위 = 확정 순위 | PASS |
| 결과 후 확정 재호출 무시 | PASS |
| 페이지 오류 없음 | PASS |

**정상 완주·반복·Time Attack (7/7 PASS)**

| 항목 | 결과 |
|---|---|
| AI가 모두 먼저 완주한 경우 "complete"로 자동 확정, Skip 표시 안 됨 | PASS |
| 정상 확정 후 Skip 호출은 아무 일도 하지 않음 | PASS |
| 마지막에 통과한 플레이어는 26위 | PASS |
| 정상 완주 후에도 26대 모두 겹침 없이 주차(최소 0.254 m) | PASS |
| GP 3회 반복: 남은 게이트 없음, geometry·texture 수 변화 없음 | PASS |
| Skip 버튼 DOM 1개 | PASS |
| Time Attack: 체크포인트·결승 구조물·Skip·안내 없음 | PASS |

**회귀·빌드**

| 항목 | 결과 |
|---|---|
| `npm run qa` (migration 38/38, input/engine 23/23) | PASS |
| `npm run typecheck` | PASS |
| `npm run build:web`, `npm run electron:build` | PASS |
| 26대 GP 회귀(gp26) | 15/15 PASS |
| 2.2.3a 회귀(t223reg: 언어 저장, TA/GP 전환, 프리뷰 등) | 30/30 PASS |
| 2.2.4 회귀(t224: 비밀 메뉴, 넓은 도로, 속도별 드리프트) | 47/47 PASS |
| Electron 실행(xvfb) | PASS — 제목 GRANDPRIX 26, 진단 v2.2.5 PASS, AI 25대 |
| 화면 확인(게이트·아치·주차 구역 스크린샷) | 게이트와 아치가 도로 위에 바르게 서고 지형에 묻히지 않음. 슬롯 번호 표시 확인 |

**테스트 중 고친 문제**

- 주차 교착·겹침(B-18): 첫 구현은 19/26대만 주차하고, 차선 이동 중 옆 차와 겹쳤습니다(최소 간격 −4.1 m). 규칙을 바꾼 뒤 위 결과가 나왔습니다. 저장소 밖 시뮬레이션에서도 무작위 200회 모두 26대 주차, 최소 간격 0.35 m를 확인했습니다.
- 화면 밀림(B-22): Skip 버튼이 (1079, 280)에 그려졌습니다. 6절 B-22 참고. 수정 후 (1181, 338).
- 일부 실패는 테스트 쪽 문제였습니다. SwiftShader에서는 한 프레임이 0.45초 CSS 전환보다 길어서, 고정 대기 후 투명도를 읽으면 전환 시작 전 값이 나왔습니다. 투명도 변화를 기다리도록 테스트를 고쳤고, 게임 코드는 바꾸지 않았습니다.

**NOT TESTED**

- 실제 GPU에서 80 FPS 유지(샌드박스에는 소프트웨어 WebGL만 있음)
- Windows 설치 파일 생성·설치
- 조작감·연출의 주관적 평가

### 5.2 v2.2.4

| 항목 | 결과 |
|---|---|
| Electron 실행(xvfb) | PASS — 제목 GRANDPRIX 26, 진단 v2.2.4 PASS, AI 25대 |
| 26대 GP 회귀(gp26) | 15/15 PASS |
| 2.2.3a 회귀(t223reg) | 30/30 PASS |
| 비밀 메뉴·코인 | 33/33 PASS — 5회 클릭은 숨김, 6회째 표시. 다른 메뉴·화면 이동 시 초기화. 오답 문구 `password is incorrect`(EN/KO 동일). 추가·차감·설정, 잘못된 입력(`-5`, `abc`, `1.5`, `Infinity`, 빈 값) 거부, 새로고침 후 유지, 보유 차량 변경 없음 |
| 도로 폭 | 8/8 PASS — GP AI 최대 차선 오프셋 10.98 < 도로 반폭 14.3 |
| 조향·드리프트 | 7/7 PASS — 60 m/s에서 스로틀 없이 드리프트 유지 시 61.2 → 21.9 m/s 동안 각도 0.434 → 0.250 rad로 부드럽게 감소 |

### 5.3 v2.2.3a

| 항목 | 결과 |
|---|---|
| 플레이어 1 + AI 25 = 26대, ID·모델·출발 위치 고유 | PASS (26개 슬롯 고유, 최소 중심 간격 5.8 m, 9행) |
| 26대 출발, 트랙 추종, 62초 연속 주행 | PASS |
| AI–AI / 플레이어–AI 충돌 | PASS (24대 빌드와 같은 범위) |
| Ghost 모드 접촉 0 | PASS |
| 순위 1–26, 4개 난이도 | PASS |
| 기존 기능 회귀 30/30 (TA, GP, 차량 선택, Garage, 언어, 저장 보존, 3D 프리뷰, UI 버튼, 페이지 오류) | PASS |
| 이름 변경 (메뉴, 브라우저 제목, HUD, 설정, Electron 창 제목) | PASS |
| 차량 구매 흐름, 가드레일 체감 | NOT TESTED |
| GP 완주 후 결과 화면 | NOT TESTED (소프트웨어 렌더링에서 완주까지 진행하지 못함). 2.2.5에서 테스트 훅으로 검증 |

참고: 첫 실행의 정렬 검사 2건 FAIL은 테스트 쪽 반올림(0.1 m) 문제였고, 허용 오차를 맞춘 재실행에서 PASS.

### 5.4 v2.2.2

- Playwright 런타임 30/30 PASS: 시작 진단, ko-KR 브라우저에서도 신규 사용자 English, 메인 메뉴 4개, TA/GP/Garage 3D 프리뷰 픽셀 검사, 트랙 카드 20개, 언어 즉시 전환과 저장, Back/Home/Escape.
- 스크린샷 직접 검토: 1024×768, 1280×720, 1920×1080 × English/한국어 (메뉴, TA, GP, Garage, Settings, Records).
- Electron 실행, 실제 GPU 수동 플레이: NOT TESTED.

### 5.5 v2.2.1

카메라 흔들림 (같은 궤적 재현, `CAMERA_IMPACT_DAMPING` 0 vs 0.2)

| 시나리오 | 지표 | 2.2.0 | 2.2.1 | 변화 |
|---|---|---:|---:|---:|
| 가드레일 12회 | 평균 진폭 | 1.892° | 1.593° | −15.8% |
| | 최대 진폭 | 4.258° | 3.689° | −13.4% |
| | 평균 최대 각속도 | 529.7°/s | 416.6°/s | −21.4% |
| GP AI 접촉 27회 | 평균 진폭 | 1.643° | 1.511° | −8.0% |

- 조향 (0.6초 W+D): 47 m/s 7.04° → 7.39° (+5.0%).
- 입력 회귀 (Playwright 실제 키 이벤트): W+A, W+D, S+A, S+D, W 또는 D만 해제, 드리프트 중 W+D, 니트로 중 W+D 모두 PASS.
- 자동 주행 봇 40초: 스핀 없음, 직선 무입력 yaw 흔들림 0°/s.
- 실행 확인: 진단 2.2.1 PASS, TA·GP 실행, UI 버튼, 페이지 오류 없음.

### 5.6 v2.2.0 이전

- 2.2.0: 실제 브라우저에서 W+D 수동 주행, 키보드 rollover는 NOT TESTED.
- 2.1.0: 실제 브라우저 3D 테스트 NOT TESTED (Chromium/WebGL 환경 미검증).
- 2.0.0: Chromium 헤드리스를 WebGL 활성(EGL/SwiftANGLE 초기화 오류)과 GPU 비활성(DOM 시간 초과) 두 방식으로 시도했으나 BLOCKED. `npm run build`는 `next: not found`로 중단.
- 1.9.0: Chromium 헤드리스 60초 안에 DOM 결과를 얻지 못해 BLOCKED.
- 1.8.0: Three.js CDN DNS 실패로 3D 장면 BLOCKED.
- Phase 6: 정적 레이아웃 검사(1440×900, 1280×720, 1920×1080, 390×844)에서 화면 맞춤과 중복 ID 0 확인. Chromium 144 SwiftShader에서 WebGL2 컨텍스트·셰이더·드로우 PASS. 실제 게임 장면은 BLOCKED.

---

## 6. Bug & Issue Tracking

심각도: Critical(진행 불가·데이터 손실) / Major(핵심 기능 오동작) / Minor(체감 문제·표시 오류) / Trivial(문서·도구).

| ID | 설명 | 심각도 | 파일 / 함수 | 발생 조건 | 원인 | 상태 | 수정 |
|---|---|---|---|---|---|---|---|
| B-01 | AI 속도에 `NaN` 전파 가능 | Major | `makeAICar` | AI 생성 시 | `rival.variation` 미초기화 | 해결 (1.8.0) | .975–1.023 범위 결정론적 값으로 초기화 |
| B-02 | 기본 차량이 코너에서 약 277 km/h에 정체 | Major | 코너 목표 속도 계산 | 코너링 | 핸들링에 따른 `0.72` 최고속도 배수 | 해결 (1.9.0) | 배수 제거, `cornerTractionState()` 연속 계산 |
| B-03 | 가드레일 근처에서 이유 없이 감속 | Major | 도로 경계 처리 | 레일 근접 주행 | 근접만으로 속도 손실 적용 | 해결 (1.8.0–2.0.0) | 실제 바깥 방향 접촉 때만 `resolveRoadEdgeContact()`가 감속 |
| B-04 | GP 구간 전환 후 충돌 이력 오류 | Major | GP 좌표 재설정 | 구간 전환 | 이전 프레임 충돌 위치가 재설정되지 않음 | 해결 (1.7.0) | 재설정 후 이전 위치 갱신 |
| B-05 | Ghost Mode 초기화 순서 오류 가능 | Minor | AI 모드 초기화 | 로드 시 | 상태 변수가 초기화 함수보다 늦게 선언(TDZ) | 해결 (2.0.0) | 선언 순서 수정 |
| B-06 | 드리프트 중 차체가 회전해 보이지 않음 | Major | `updateCar()` 차체 렌더링 | 플레이어 드리프트 | `car.rotation.y`에 `driftAngle` 미적용 | 해결 (2.0.1) | `vehicleYaw + driftAngle` 적용, 카메라·충돌 외곽 일치 |
| B-07 | 가드레일 충돌 후 차가 벽 쪽으로 더 회전 | Major | 경계 충돌 반응 | 벽 접촉 | 반응 방향 반전 | 해결 (PR #4, 2.2.1) | 벽 반대 방향으로 편향 |
| B-08 | 키 하나를 떼면 다른 키 입력도 사라짐 | Major | `InputManager` | 동시 키 입력 | 액션 플래그 직접 변경 방식 | 해결 (2.2.0) | 물리 키 Set + 참조 카운터 |
| B-09 | 장착 차량 외에는 3D 프리뷰가 빈 화면 | Major | 기존 Garage 프리뷰 | 프리뷰 열기 | `visible=false` root를 `clone(true)` | 해결 (2.2.2) | `VehiclePreview.ts`, visible 강제, 공유 WebGL 컨텍스트 |
| B-10 | BGM 음 주파수 `NaN` | Minor | `SettingsBridge` | BGM 재생 | 스케일 인덱스 범위 초과 | 해결 (2.2.2) | 옥타브 보정, 비정상 값 건너뜀 |
| B-11 | GP 후 TA 시작 시 GP 트랙 월드가 남음 | Minor | 트랙 월드 선택 | GP → TA | TA 월드 재구성 누락 | 해결 (2.2.2) | TA 트랙 월드 재구성 |
| B-12 | 1024px에서 패널 겹침·카드 잘림 | Minor | `ui.css` | 좁은 화면 | 반응형 규칙 부족 | 해결 (2.2.2) | 반응형 CSS |
| B-13 | `electron/main.ts` TS2339 4건, 렌더러 로그 누락 | Minor | `console-message` 핸들러 | typecheck, Electron 실행 | Electron 38에서 폐기된 위치 인자 사용 | 해결 (2.2.3a) | Electron 38 API로 수정 |
| B-14 | 랠리 AI 차체가 0.76 높게 떠서 납작하게 보임 | Minor | AI 차량 모델 | 렌더링 | 차체 높이 오프셋 | 해결 (PR #9) | 섀시 위에 배치 |
| B-15 | Vercel 배포 시 `out/routes-manifest.json` 오류 | Major | `next.config.ts`, `vercel.json` | Vercel 빌드 | 모든 환경에서 정적 export 강제 | 해결 (2.1.0, PR #1·#2) | `VERCEL=1`일 때 일반 `.next` 빌드 |
| B-16 | 결승 후 드리프트가 계속됨 | Major | `maybeAdvanceGrandPrix` | 드리프트 상태로 결승 통과 | 결승 처리에서 드리프트·니트로 상태를 끄지 않음 | 해결 (2.2.5) | `playerCrossedFinish()`가 드리프트·니트로·입력을 끄고 차체 각도를 이어받아 부드럽게 정렬 |
| B-17 | 결승선에서 플레이어·AI가 즉시 정지, 판정 위치가 차량마다 다름 | Major | `maybeAdvanceGrandPrix`, `updateAICars` | 최종 트랙 완주 | 속도 0과 위치 고정, AI는 각자 출발 위치 기준 판정 | 해결 (2.2.5) | 공통 결승 거리 `finishLineDistance()`, 통과 후 정렬 주차 |
| B-18 | 결승 주차 교착(19/26대만 주차)과 차선 이동 중 겹침 | Major | `updateParcFerme` | 2.2.5 개발 중 테스트 | 슬롯 열 안에서 순위가 뒤바뀌어 앞 슬롯이 막힘, 제동 한계 때문에 늦은 감속, 차선 이동 시 옆 차 위치만 보고 횡방향 정지 거리를 무시 | 해결 (2.2.5, 개발 중 발견) | 같은 열 추월 금지, 슬롯 900 m부터 12 m 간격, 필요 제동력 계산(최대 30 m/s²), 두 차의 횡방향 정지 거리까지 확인 |
| B-19 | 카운트다운 중 Escape로 일시정지되지 않음 | Trivial | 일시정지 처리 | 카운트다운 | 카운트다운 상태 미처리 | 미해결 (2.2.1부터 존재) | — |
| B-20 | `VERCEL_DEPLOY_FIX_2.1.0_KO.md`에 병합 충돌 표시(`<<<<<<<`)가 남아 있음 | Trivial | 문서 | — | 충돌 해결 없이 커밋 | 해결 (2.2.5 문서 정리) | 최신 내용만 [SETUP.md](SETUP.md)로 이전 |
| B-21 | `docs/QA_REPORT.md`가 2.0.0 보고서와 완전히 같은 중복 파일 | Trivial | 문서 | — | 복사본 | 해결 (2.2.5 문서 정리) | 이 문서로 통합 후 삭제 |
| B-22 | 버튼 포커스·스크롤 시 게임 화면 전체가 102×58 px 밀림 | Minor | `#game` CSS | Skip 버튼이 화면 안으로 스크롤될 때(키보드 포커스 등) | `.speed-fx`가 `inset:-8%`로 화면보다 커서 `overflow:hidden`인 `#game`이 스크립트로 스크롤 가능 | 해결 (2.2.5) | `#game`에 `overflow:clip` |

### 알려진 구조적 한계 (버그 아님)

- 주행은 스플라인 기반 키네마틱 모델입니다. 산·바위·벽 메시마다 콜라이더를 둔 강체 물리 엔진이 아닙니다.
- 경제 데이터는 브라우저 `localStorage`에만 저장합니다. 서버 검증이나 기기 간 동기화가 없습니다.
- `MainEngine.ts`, `SettingsBridge.ts`, `CanvasFallback.ts`는 `@ts-nocheck` 호환 계층입니다.

---

## 7. Final QA Verdict

### 7.1 v2.2.5

**판정: PASS (실 GPU 미검증)**

| 영역 | 판정 | 근거 |
|---|---|---|
| 체크포인트·맵 변경 안내 | PASS | 14/14 |
| 3D 결승선·결승 처리 | PASS | 결승·주차 19/19 중 해당 항목, 화면 확인 |
| 결승 후 정렬 주차 | PASS | 26/26대 주차, 최소 간격 0.35 m, 순간이동 없음 |
| Skip | PASS | 10초 규칙, 1회 확정, 진행 기준 순위 |
| 기존 기능 회귀 | PASS | gp26 15/15, t223reg 30/30, t224 47/47, Electron |
| 성능 (draw call·삼각형·CPU) | PASS | main과 같은 수준(3절 수치) |
| 실 GPU 80 FPS | NOT TESTED | 소프트웨어 WebGL만 사용 가능 |
| Windows 설치 파일 | NOT TESTED | 설치 파일을 만들지 않음 |
| 주관적 조작감·연출 | NOT TESTED | 사람이 직접 플레이해야 함 |

Skip 표시 시간: 요구 사항에 5초와 10초가 함께 나와서 10초(`GP_SKIP_DELAY_S`)로 정했습니다.

### 7.2 이전 버전

| 버전 | 판정 | 근거 |
|---|---|---|
| 2.2.4 | PASS | 자동 검사·브라우저·Electron 검사 통과. 실 GPU FPS, 설치 파일, 주관적 조작감 NOT TESTED |
| 2.2.3a | PASS | 26대 그리드·레이스·회귀 통과. GP 완주 결과 화면 NOT TESTED |
| 2.2.2 | WARNING | 기능 검사 30/30 PASS, typecheck는 기존 Electron 오류로 FAIL (2.2.3a에서 해결) |
| 2.2.1 | PASS | 측정·회귀 통과. Electron 타입 오류는 기존 문제 |
| 2.2.0 | WARNING | 자동 검사만 PASS, 실제 브라우저 NOT TESTED |
| 2.1.0 | WARNING | 구조 검사 PASS, 의존성 설치 실패로 빌드·브라우저 BLOCKED |
| 2.0.1 | WARNING | 자동 검사 PASS, 브라우저 NOT TESTED |
| 2.0.0 | WARNING | 자동 검사 PASS, 브라우저 BLOCKED |
| 1.9.0 | WARNING | 자동 검사 PASS, 브라우저 BLOCKED |
| 1.8.0 | WARNING | 자동 검사·시뮬레이션 PASS, 브라우저 BLOCKED |
| Phase 6 | WARNING | 시뮬레이션·WebGL2 프로브 PASS, 실제 게임 장면 BLOCKED |
