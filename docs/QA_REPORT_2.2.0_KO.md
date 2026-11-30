# ULTIMATE RACING 2.2.0 — 입력 시스템 및 엔진 최적화 QA 보고서

## 변경 요약

- 키보드 입력을 단일 액션 플래그 직접 변경 방식에서 물리 키 식별자 `Set` + 키 토큰 참조 카운터 방식으로 변경했다.
- `keydown`과 `keyup`을 독립적으로 처리하므로 W를 해제해도 D가 눌려 있으면 오른쪽 조향이 계속 유지된다.
- `event.key`와 `event.code`를 함께 추적해 사용자 키 바인딩과 물리 키 레이아웃을 지원한다.
- key repeat는 눌림 상태만 유지하며 Escape/C/R/F3 단축키 콜백을 반복 호출하지 않는다.
- `blur`, `focus`, `visibilitychange`에서 눌린 키를 정리한다. 같은 포커스 상실이 `blur`와 `visibilitychange`에서 연속 발생해도 포커스 상실 콜백은 중복 실행하지 않는다.
- `VehicleController.resolveVehicleInput()`에서 throttle, brake, steering, drift, nitro를 분리한다. 대각 입력을 벡터 정규화하지 않는다.
- W+S는 가속/브레이크 중립, A+D는 조향 중립으로 처리한다. W+A, W+D, S+A, S+D는 각 축을 독립 유지한다.
- 레이스 시작, 메뉴 복귀, 일시정지 및 재개 시 입력 상태와 고정 시간 누산기를 초기화한다.
- F3 성능 오버레이에 1초 측정 창의 평균 프레임 시간과 최대 프레임 시간을 추가했다.

## 실제 수행한 검사

| 검사 | 결과 |
|---|---:|
| 기본 W/A/S/D 단독 입력 | 통과 |
| W+A / W+D 동시 입력 | 통과 |
| S+A / S+D 동시 입력 | 통과 |
| W+A+D / W+S / A+D 충돌 입력 | 통과 |
| W 해제 후 D 유지 | 통과 |
| D 해제 후 W 유지 | 통과 |
| key repeat 및 단축키 중복 | 통과 |
| blur 및 visibilitychange 초기화 | 통과 |
| UI 입력 요소의 네이티브 키 조작 | 통과 |
| 사용자 키 바인딩 및 event.code | 통과 |
| 드리프트/니트로와 조향/가속 동시 입력 | 통과 |
| attach 중복 등록 및 dispose 정리 | 통과 |
| 60Hz 프레임에서 120Hz 물리 2스텝 | 통과 |
| 긴 프레임 catch-up 최대 12스텝 제한 | 통과 |

입력/엔진 자동 테스트: **23/23 통과**.

TypeScript strict + noUnusedLocals + noUnusedParameters 검사: `InputManager.ts`, `VehicleController.ts`, 관련 타입 파일 대상 통과.

프로젝트 구조 회귀 QA: **17/17 통과**. 20개 트랙, 20대 차량, 24대 AI 설정의 존재를 검사했다.

## 아직 수행하지 않은 검사

- 실제 브라우저에서 물리 키보드로 W+D를 누르는 수동 주행 검증은 수행하지 못했다.
- 실제 하드웨어 키보드의 rollover/ghosting 한계는 측정하지 않았다.
- Next.js 전체 프로덕션 빌드와 Vercel 재배포는 이 작업 환경에서 실행하지 않았다.
- 실제 3D 장면에서 평균/최소/최대 FPS, CPU/GPU, 메모리 사용량은 측정하지 않았다.
- 80 FPS 목표 달성은 미확인이다.
- 드리프트/니트로 중 실제 주행 체감은 브라우저에서 확인해야 한다.

## 변경 파일

- `src/game/input/InputManager.ts`
- `src/game/vehicles/VehicleController.ts` (신규)
- `src/game/types/VehicleTypes.ts`
- `src/game/runtime/MainEngine.ts`
- `src/game/input/SettingsBridge.ts`
- `electron/preload.ts`
- `package.json`
- `public/version.json`
- `scripts/qa-input-system.mjs` (신규)
- `scripts/qa-typescript-migration.mjs`
- `README.md`
- `docs/CHANGELOG.md`

## 적용 방법

이 패치는 저장소 루트 기준 상대 경로로 구성되어 있다. 압축을 `Documents/grandprix25` 저장소 루트에 풀어 기존 파일을 덮어쓰고, GitHub Desktop에서 변경 사항을 확인한 뒤 커밋/푸시한다.

푸시 전 로컬 검사:

```bash
npm install
npm run typecheck
npm run qa
```

`npm run qa`는 먼저 `game:build`를 수행한 후 구조, 컴파일 산출물 및 입력 자동 테스트를 실행한다.
