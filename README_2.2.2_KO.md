# 2.2.2 ChatGPT 독립 구현 패키지 적용 방법

이 패키지는 `main`의 `2.2.1` 기준에 맞춰 검사하는 로컬 적용 패키지야. GitHub 브랜치 생성/Push/PR은 자동으로 하지 않아.

## 1. 먼저 전용 브랜치 만들기

1. GitHub Desktop에서 `grandprix25` 저장소를 선택해.
2. `Fetch origin`을 누르고 `main`의 기준 커밋이 아래 SHA인지 확인해. 다른 커밋으로 `main`이 이동했다면 Pull하거나 패치를 적용하지 말고 중단해.

   `df95623d25c4f43e59fd4ab824e080e2442e8566`
3. 현재 브랜치가 해당 SHA의 `main`인지 확인해.
4. `Branch` → `New Branch`를 선택해 이름을 `feature/2.2.2-chatgpt`로 지정해.
5. 새 브랜치가 위의 정확한 SHA에서 만들어졌는지 History에서 확인해. 패치 스크립트가 `.git` 메타데이터도 검사해서 지정 브랜치/커밋이 아니면 파일을 수정하지 않고 중단해.

Perplexity 브랜치나 PR을 열 필요는 없어. 서로 독립적으로 작업해야 해.

## 2. 패키지 적용

1. ZIP 파일을 열고 내부 파일과 폴더를 로컬 `Documents/grandprix25` 저장소 루트에 덮어써서 압축 해제해.
2. `.git`과 `node_modules`는 건드리지 마.
3. 저장소 루트에서 명령 프롬프트/PowerShell을 열고 다음 명령을 실행해.

```bash
node scripts/apply-2.2.2-chatgpt-patch.mjs
```

스크립트는 `package.json`과 `public/version.json`이 모두 2.2.1인지, 수정 대상 소스의 기준 문구가 정확히 하나씩 존재하는지 먼저 확인해. 예상하지 못한 파일 상태면 변경하지 않고 중단해. 수정 전에 기존 파일을 `.ur222-backup-...` 폴더로 백업해.

## 3. 테스트

```bash
npm run qa:2.2.2
npm run typecheck
npm run lint
npm run build:web
```

기존 `lint` 스크립트는 별도 ESLint 실행기가 아니라 `typecheck` 별칭이야. 실제 게임을 Chrome/Edge에서 열고 Garage, Time Attack, AI Grand Prix에서 차량 프리뷰가 보이는지 확인해. 프리뷰에서 마우스를 드래그해 카메라 시점이 회전하는지도 확인해. 언어를 English → Korean → English로 바꾸고 새로고침 후에도 선택이 저장됐는지 확인해.

Vercel 환경 변수/설정은 기존 2.2.1 배포 구성을 유지해. Output Directory override는 기존 해결 상태대로 OFF로 둬.

## 4. 커밋 및 PR

QA 후 GitHub Desktop의 변경 파일을 확인하고 `ULTIMATE RACING 2.2.2 — ChatGPT Independent Implementation` 메시지로 커밋한 뒤 `Push origin` 해. 그 다음 GitHub에서 다음 제목으로 PR을 생성해.

`ULTIMATE RACING 2.2.2 — Independent AI Implementation (ChatGPT)`

Base는 `main`, compare는 `feature/2.2.2-chatgpt`로 설정해. Merge는 두 결과를 비교한 뒤 관리자만 결정해.

> 전체 프로젝트 빌드와 브라우저/Electron WebGL 검증은 이 패키지를 만든 환경에서 수행하지 않았어. 반드시 위 테스트를 실행하고 결과를 확인해.
