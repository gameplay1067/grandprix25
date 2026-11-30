<<<<<<< Updated upstream
# Vercel 배포 설정 수정 — 2.1.0

## 원인

`next.config.ts`는 `output: 'export'`로 정적 내보내기를 사용하고, 빌드 결과는 `out/`에 생성한다. 그러나 `vercel.json`의 `outputDirectory: 'out'`가 Vercel의 Next.js 프레임워크 빌더가 기대하는 Next.js 빌드 산출물 위치를 덮어써서 `/out/routes-manifest.json`을 찾게 만들었다.

Vercel의 `NEXT_NO_ROUTES_MANIFEST` 오류 안내는 Next.js 프로젝트에서 `outputDirectory`를 보통 지정하지 말고, 정적 export에서도 Output Directory를 override하지 말라고 안내한다.

## 변경

- `vercel.json`에서 `outputDirectory` 제거
- `framework: nextjs` 유지
- `buildCommand: npm run build:web` 유지 (`build:web`은 게임 TS 컴파일 후 `next build` 실행)
- `next.config.ts`의 `output: 'export'` 유지: Electron의 `out/` 패키징 경로를 보존하기 위함
- 마이그레이션 QA에서 Vercel의 `outputDirectory`가 없는 것을 검사하도록 변경
- README에서 Vercel과 Netlify의 출력 폴더 안내 분리

## Vercel 대시보드에서 확인할 설정

Project → Settings → Build and Deployment:

- Framework Preset: Next.js
- Build Command: `npm run build:web` (Override 사용 시)
- Output Directory: Override 해제 / 값 지정 안 함
- Root Directory: `.` (프로젝트 루트)

대시보드에 Output Directory override가 켜져 있고 `out`으로 지정되어 있으면 반드시 해제한다. `vercel.json`만 수정해도 프로젝트 설정의 별도 override가 남아 있으면 다시 영향을 줄 수 있다.

## 재배포 순서

1. 수정된 파일을 저장소의 기본 브랜치에 반영한다.
2. Vercel Project Settings에서 Output Directory override를 해제한다.
3. Deployments에서 최신 커밋을 Redeploy한다.
4. 빌드 로그에 `npm run build:web`와 `next build`가 성공했는지 확인한다.

## 검증 범위

이 수정은 오류 메시지와 저장소 설정을 대조한 구성 수정이다. 현재 컨테이너에서는 npm registry 접근이 되지 않아 Vercel 원격 빌드 자체는 실행하지 못했다. 재배포 성공 여부는 실제 Vercel 로그에서 확인해야 한다.
=======
# Vercel 배포 오류 수정 — 2.1.0

## 로그에서 확인한 실제 원인

Vercel 빌드 로그는 `npm run build:web`와 `next build`까지 정상 완료했고, Next.js가 `Exporting (2/2)`를 출력했다. 그 직후 Vercel CLI가 `/vercel/path0/out/routes-manifest.json`을 찾다가 실패했다.

저장소의 `vercel.json`에서는 이미 `outputDirectory`가 제거되어 있었다. 따라서 이전의 `vercel.json` 수정만으로는 충분하지 않았다. 실제 원인은 `next.config.ts`가 모든 환경에서 `output: 'export'`를 강제해 Vercel에서도 정적 export를 만들고 있었다는 점이다.

Next.js 정적 export는 `out/`에 파일을 생성한다. 반면 Vercel의 Next.js 프레임워크 어댑터는 일반 Next.js 빌드 산출물과 routes manifest를 기대한다. 두 출력 모드를 같은 빌드 환경에서 혼용하면 Vercel이 `out/routes-manifest.json`을 찾는 오류가 발생할 수 있다.

## 적용한 수정

- `next.config.ts`에서 `process.env.VERCEL === '1'`을 감지한다.
- Vercel 빌드에서는 `output: 'export'`와 `assetPrefix: '.'`를 설정하지 않는다. 따라서 Next.js가 기본 `.next/` 빌드 결과를 만든다.
- 로컬 개발 및 Electron/정적 호스트 빌드에서는 기존 `output: 'export'`와 `assetPrefix: '.'`를 유지해 `out/`을 생성한다.
- `vercel.json`의 `framework: 'nextjs'` 및 `buildCommand: 'npm run build:web'`를 유지한다.
- `vercel.json`의 `outputDirectory`는 계속 생략한다.
- 마이그레이션 QA는 Vercel과 비-Vercel의 출력 모드 분기를 검사한다.

Vercel의 공식 시스템 환경 변수 문서에 따르면 `VERCEL=1`은 빌드와 런타임에서 제공된다.

## Vercel 프로젝트 설정 확인

Vercel Dashboard → Project → Settings → Build and Deployment:

- Framework Preset: `Next.js`
- Build Command: `npm run build:web` (프로젝트 설정에서 override한 경우)
- Output Directory: **Override 비활성화**. `out` 또는 `.next`를 직접 입력하지 않는다.
- Install Command: `npm install` 또는 기본값
- Root Directory: `.` (저장소 루트)

`vercel.json`에서 속성을 생략했더라도 대시보드에 저장된 Output Directory override가 켜져 있으면 별도로 해제해야 한다.

## 예상되는 빌드 결과

- Vercel: `VERCEL=1` → `next build` → `.next/` → Vercel Next.js 어댑터 자동 감지
- 로컬/Electron: `VERCEL` 미설정 → `next build` 정적 export → `out/` → Electron의 `ur://` 프로토콜이 `out/`을 로드
- Netlify 등 정적 호스트: `VERCEL` 미설정 → 정적 export → `out/`을 배포 디렉터리로 사용

## 검증 범위와 남은 작업

이번 변경은 로그와 실제 설정을 대조해 출력 모드 충돌을 수정한 것이다. 로컬 정적 QA는 실행할 수 있지만, 이 환경에서는 사용자의 Vercel 프로젝트 설정을 직접 변경하거나 원격 Vercel 재배포를 실행할 수 없다. 따라서 최종 성공은 변경 사항을 GitHub에 반영하고 Vercel에서 새 배포가 완료되는지 확인해야 한다.
>>>>>>> Stashed changes
