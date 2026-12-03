# GRANDPRIX 26 문서

| 문서 | 내용 |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | 버전별 변경 내용 (최신 버전이 위) |
| [QA Report - Perplexity.md](QA%20Report%20-%20Perplexity.md) | 모든 버전의 QA 결과, 성능, 버그 기록, 최종 판정 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 소스 구조, 주요 시스템, 저장 데이터, 빌드 출력 모드 |
| [SETUP.md](SETUP.md) | 설치, 빌드 명령, Vercel·정적 호스트·Electron 배포 |

## 보관 자료

| 폴더 | 내용 |
|---|---|
| [`qa/`](qa/) | QA 원본 로그 (2.0.0 자동 QA, 1시간 가상 soak, 2.1.0·2.2.0 검사 로그) |
| [`simulation/`](simulation/) | 헤드리스 레이스 시뮬레이션 원시 데이터 (1,000회·5,000회) |
| [`migration/`](migration/) | 2.1.0 TypeScript 전환 때 보관한 구형 Electron·QA 코드 |

새 버전의 QA 결과는 QA Report에 버전별 절로 추가하고, CHANGELOG에는 변경 내용만 적습니다.
