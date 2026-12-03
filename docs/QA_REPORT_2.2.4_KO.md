# GRANDPRIX 26 — v2.2.4 QA 보고서

- 기준(base): `main` @ `305ec267afc023a9473e3190d91431d380ba3d59` (PR #9 머지)
- 브랜치: `feature/2.2.4-rally-physics-secret-coins`
- 테스트 환경: Linux 샌드박스, Chromium(Playwright, SwiftShader 소프트웨어 GL), Electron(xvfb)
- 주의: SwiftShader는 소프트웨어 렌더링이므로 FPS 수치는 실제 GPU 성능을 의미하지 않습니다.

## 1. 변경 요약

| 영역 | 내용 |
|---|---|
| 차량 비율 | `BODY_WIDTH_SCALE = 0.76`(`bodyWidthFor`)으로 차체 폭 축소, `CABIN_LENGTH_SCALE = 1.42`로 캐빈 길이 보정, 휠베이스 `WHEELBASE_FRONT .40 / REAR .41`, 아키타입별 트랙 비율(`TRACK_RATIO` speed .425 / power .45 / agile .435 / classic .44)로 타이어가 휠 아치에 맞게 배치. 범퍼·스플리터·램프 폭 축소, 도어 미러 추가. 차량별 형태 차이(아키타입, 스타일)는 유지 |
| 판정 일치 | `vehicleEnvelope` 반폭을 렌더링과 같은 `bodyWidthFor(width)` 기준으로 계산 → 시각 모델과 충돌 판정 폭 일치. 충돌 질량(`racerCollisionMass`)은 기존 값 유지 |
| 속도별 조향 | `STEERING_YAW_RATE_CURVE` / `STEERING_RESPONSE_CURVE`(smoothstep 보간)로 초저속은 빠르고 작은 반경, 고속은 부드럽게 |
| 속도별 드리프트 | 조향과 별도의 `DRIFT_ANGLE_CURVE` / `DRIFT_SLIP_CURVE`. 차체 각도는 지수 평활 + 최대 각속도 제한(진입 1.35 rad/s, 복귀 1.1 rad/s)으로 순간 회전·급정렬 없이 실제 속도를 따라감. AI 드리프트 각도도 같은 곡선(×0.92)으로 제한 |
| 도로 폭 | `GameConfig.grandPrixRoadWidth = 28.6`(기본 `roadWidth` 25.5 유지). AI 그랑프리 시작 시에만 넓은 폭으로 트랙 재구성, 타임어택 선택/메뉴 복귀 시 25.5로 재구성. 도로 메시·가드레일·차선 제한이 같은 `ROAD_WIDTH`를 사용, 트랙 데이터는 복제하지 않음 |
| 비밀 메뉴 | 메인 메뉴 노란 코인 아이콘 6회 연속 클릭(간격 2초 이내) → 숨은 `password` 버튼 표시. 다른 메뉴 클릭/메인 메뉴 이탈 시 카운트 초기화. 비밀번호 `incorrect`, 오답 시 `password is incorrect`(항상 영어). 정답 시 `secret coin producer` 화면 |
| 코인 | 빠른 추가(100/1,000/10,000/100,000), 직접 입력 추가/차감/설정, 변경 전·후 표시. 실제 `ur_economy_v1` 저장, 즉시 반영, 새로고침 후 유지. 음수·NaN·Infinity·소수 차단, 잔액 초과 차감 거부, 상한 999,999,999 |
| 버전 | 2.2.4 (package.json, version.json, GameConfig, preload fallback, About) |

## 2. 자동 테스트 결과 (실제 실행)

| 테스트 | 결과 |
|---|---|
| `npm run typecheck` (앱/게임/Electron) | 오류 0 |
| `npm run qa` — 마이그레이션 검사 (2.2.4 신규 7개 포함) | 33/33 PASS |
| `npm run qa` — 입력/엔진 테스트 | 23/23 PASS |
| `npm run build:web` (Next 정적 빌드) | 성공 |
| `npm run electron:build` | 성공 |
| Electron 실행(xvfb) | 제목 GRANDPRIX 26, 진단 v2.2.4 status PASS, AI 25대 |
| 26대 GP 회귀(gp26) | 15/15 PASS |
| 2.2.3a 회귀(t223reg) | 30/30 PASS |
| 2.2.4 비밀 메뉴/코인 | 33/33 PASS |
| 2.2.4 도로 폭 | 8/8 PASS |
| 2.2.4 조향/드리프트 | 7/7 PASS |

### 2.1 비밀 메뉴·코인 세부 항목
- 초기 상태: 메인 메뉴에 password 버튼 없음, 기본 메뉴 4개 유지
- 5회 클릭: 메뉴 안 나타남 / 클릭으로 코인 지급 없음 / 6회째: 나타남
- 다른 화면(차고) 이동 후 복귀 시 숨김, 3회 + 다른 메뉴 클릭 + 3회 = 나타나지 않음
- 오답: 영어·한국어 UI 모두 정확히 `password is incorrect` / 빈 입력 거부 / 입력창 type=password
- `  InCorrect  `(공백·대소문자) 정답 처리, 한국어 UI에서도 제목 `secret coin producer`
- +1,000 빠른 추가, 250 추가, 잔액 초과 차감 거부, 750 차감, `-5`·`abc`·`1.5`·`Infinity`·빈 값 거부, 100,000 설정
- 변경 전/후 표시, 메인 메뉴 코인 칩·차고 코인 표시 즉시 반영, 새로고침 후 유지
- 보유 차량 목록 변경 없음, 저장 스키마 3 유지, 페이지 오류 없음

### 2.2 도로 폭
- 메뉴 25.5 / 타임어택 25.5(차선 제한 10.179) / AI GP 28.6(차선 제한 11.729, 정확히 +1.55)
- GP 후 메뉴 복귀 25.5, 이어서 타임어택 차선 제한이 GP 이전과 동일 → 잔여 폭 없음
- GP AI 25대, AI 최대 |차선 오프셋| 10.98 < 도로 반폭 14.3

### 2.3 조향/드리프트 (게임 내 실측)
- 조향 요레이트: 6.8 m/s 0.66 rad/s(회전 반경 약 10 m) vs 59.7 m/s 0.39 rad/s
- 드리프트 각도: 27.6 m/s 0.12 rad, 61 m/s 0.43 rad, 81.9 m/s 0.45 rad (저속 0.25 rad 미만)
- 60 m/s에서 스로틀 없이 드리프트 유지: 속도 61.2 → 21.9 m/s 동안 각도 0.434 → 0.250 rad로 부드럽게 감소
- 드리프트 해제 시 샘플 간 최대 변화 0.05–0.11 rad → 급정렬 없음

## 3. 성능 비교 (SwiftShader, AI 25대 레이스, 참고용)

| 빌드 | draw calls/frame | triangles/frame | animate CPU ms |
|---|---|---|---|
| main (2.2.3a) | 609–659 | 89,991–92,039 | 12.3–13.0 |
| 2.2.4 | 673–688 | 93,461–94,489 | 10.9–12.0 |

도어 미러 추가로 draw call과 삼각형 수가 소폭 늘었지만, CPU 프레임 시간은 같은 수준입니다. 120 Hz 고정 물리 스텝은 입력/엔진 테스트로 확인했습니다.

## 4. 테스트하지 않은 항목 (NOT TESTED)
- 실제 GPU 하드웨어에서의 FPS / 80 FPS 유지 여부 (샌드박스는 소프트웨어 렌더링)
- 패키징된 설치 파일(Windows/macOS 인스톨러) 실행
- 실제 하드웨어·게임패드에서의 주관적 조향/드리프트 감각
- AI 그랑프리 전체 스테이지 완주 후 결과 화면까지의 전 구간 플레이
- 모든 차량을 하나씩 근접 촬영한 외형 검수 (대표 차량 시트 스크린샷만 확인)
