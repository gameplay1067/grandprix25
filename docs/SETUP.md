# GRANDPRIX 26 — 설치, 빌드, 배포

기본 실행 명령은 저장소 [README](../README.md#실행-방법)에 있습니다. 이 문서는 빌드 출력 방식과 배포 설정을 자세히 설명합니다.

## 준비

- Node.js 20.9 이상, npm 10 이상

```bash
npm install
```

## 명령

| 명령 | 동작 |
|---|---|
| `npm run dev` | 게임 모듈을 빌드한 뒤 Next.js 개발 서버 실행 |
| `npm run game:build` | `src/game/**/*.ts`를 `public/game/`에 컴파일 (`tsconfig.game.json`) |
| `npm run build:web` | `game:build` 후 `next build` |
| `npm start` | 정적 export 결과(`out/`)를 로컬에서 미리보기 |
| `npm run typecheck` | Next.js, 게임 모듈, Electron 타입 검사 (`npm run lint`도 같은 명령) |
| `npm run qa` | `game:build` 후 마이그레이션·런타임 출력·입력 QA |
| `npm run electron:build` | Electron Main/Preload 컴파일 |
| `npm run desktop` | 전체 빌드 후 Electron 실행 |
| `npm run dist:win` / `npm run dist:win:portable` | Windows 설치 파일(NSIS) / 포터블 실행 파일 생성 (`release/`) |

Windows에서는 `build-windows.bat`도 쓸 수 있습니다.

## 빌드 출력 방식

`next.config.ts`는 환경에 따라 출력 방식을 나눕니다.

| 환경 | 조건 | 결과 |
|---|---|---|
| Vercel | `VERCEL=1` (Vercel이 빌드 때 제공) | 일반 Next.js 빌드 → `.next/` → Vercel Next.js 어댑터가 자동 감지 |
| 로컬 / Electron | `VERCEL` 없음 | 정적 export → `out/` → Electron이 `ur://` 프로토콜로 로드 |
| Netlify 등 정적 호스트 | `VERCEL` 없음 | 정적 export → `out/`을 배포 폴더로 사용 |

## Vercel 설정

`vercel.json`은 `framework: "nextjs"`, `buildCommand: "npm run build:web"`이고, `outputDirectory`는 지정하지 않습니다.

Vercel Dashboard → Project → Settings → Build and Deployment에서 다음을 확인합니다.

- Framework Preset: `Next.js`
- Build Command: `npm run build:web` (override한 경우)
- Output Directory: override 끄기. `out`이나 `.next`를 직접 입력하지 않습니다.
- Install Command: `npm install` 또는 기본값
- Root Directory: `.`

### `out/routes-manifest.json` 오류

- 증상: `next build`와 export는 끝났는데 Vercel이 `/vercel/path0/out/routes-manifest.json`을 찾다가 실패합니다.
- 원인: 정적 export(`out/`)와 Vercel의 Next.js 어댑터가 기대하는 일반 빌드가 섞였기 때문입니다.
- 해결: 위의 `VERCEL=1` 분기를 유지합니다. 대시보드에 Output Directory override가 남아 있으면 끄고 Redeploy합니다.

## ZIP 패치 적용 (GitHub 저장소 이전 방식)

2.2.0까지는 패치를 ZIP으로 배포했습니다. ZIP 경로는 저장소 루트 기준입니다.

1. 로컬 저장소 루트에 압축을 풀어 같은 파일을 덮어씁니다.
2. `npm install`, `npm run typecheck`, `npm run qa`를 실행합니다.
3. GitHub Desktop 등으로 커밋하고 푸시합니다. Vercel은 `npm run build:web`으로 다시 빌드합니다.

2.2.1부터는 기능 브랜치와 Pull Request로 변경을 올립니다.
