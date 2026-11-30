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
