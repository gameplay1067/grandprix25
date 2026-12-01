import { en, type TranslationKey } from './locales/en.js';
import { ko } from './locales/ko.js';

export type GameLanguage = 'en' | 'ko';
export const GAME_LANGUAGE_STORAGE_KEY = 'ur_language';
const dictionaries = { en, ko } as const;
let currentLanguage: GameLanguage = 'en';
let observer: MutationObserver | null = null;
let applying = false;

const legacyPairs: ReadonlyArray<readonly [string, string]> = [
  ['타임어택', 'TIME ATTACK'], ['AI 그랑프리', 'AI GRAND PRIX'], ['차량 선택', 'GARAGE'],
  ['게임 설정', 'GAME SETTINGS'], ['가속', 'ACCELERATE'], ['조향', 'STEERING'], ['목표', 'TARGET'],
  ['전체 게임 음량', 'MASTER VOLUME'], ['그림자와 렌더링 해상도 조정', 'ADJUST SHADOWS AND RENDER RESOLUTION'],
  ['데스크톱 앱 창 크기 / 웹 렌더링 비율', 'DESKTOP WINDOW SIZE / WEB RENDER SCALE'],
  ['키 설정 · KEY BINDINGS', 'KEY BINDINGS'], ['차량 복구', 'RESET VEHICLE POSITION'], ['카메라 변경', 'CHANGE CAMERA'], ['일시정지', 'PAUSE'],
  ['첫 완주', 'FIRST FINISH'], ['첫 우승', 'FIRST VICTORY'], ['월드 투어', 'WORLD TOUR'], ['기록 수집가', 'RECORD COLLECTOR'],
  ['레이싱 베테랑', 'RACING VETERAN'], ['포디엄 피니시', 'PODIUM FINISH'], ['레이스 1회 완주', 'COMPLETE 1 RACE'], ['레이스 10회 완주', 'COMPLETE 10 RACES'],
  ['AI 그랑프리 우승', 'WIN AN AI GRAND PRIX'], ['AI 그랑프리 TOP 3', 'AI GRAND PRIX TOP 3'],
  ['서로 다른 트랙 5개 기록', 'SET RECORDS ON 5 DIFFERENT TRACKS'], ['20개 트랙 모두 기록 등록', 'SET A RECORD ON ALL 20 TRACKS'],
  ['키 입력…', 'PRESS A KEY…'], ['키 설정 저장 완료', 'KEY BINDINGS SAVED'],
  ['R / C / F3 / F11 키는 시스템 조작용으로 예약돼 있어', 'R / C / F3 / F11 ARE RESERVED FOR SYSTEM CONTROLS'],
  ['FINISH · AI 결과 집계 중', 'FINISH · CALCULATING AI RESULTS'], ['현재 장착 중 · OWNED', 'CURRENTLY EQUIPPED'],
  ['Normal Mode: AI와 차량 간 실제 충돌이 적용돼.', 'Normal Mode: collisions between AI vehicles and the player are enabled.'],
  ['차량을 구매해 컬렉션에 추가할까?', 'Purchase this vehicle and add it to your collection?'],
  ['Ghost Mode: AI 차량끼리와 플레이어 사이의 충돌만 꺼져. 도로 경계·코스 주행 제한은 유지돼.', 'Ghost Mode disables collisions between AI vehicles and the player. Road boundaries and track limits still apply.'],
  ['달성 완료', 'ACHIEVED'], ['잠김', 'LOCKED'],
  ['맵 선택', 'TRACK SELECTION'], ['기록 / 통계', 'RECORDS / STATISTICS'], ['설정', 'SETTINGS'],
  ['조작 방법', 'DRIVING CONTROLS'], ['차고 닫기', 'CLOSE GARAGE'], ['슈퍼카 차고', 'SUPERCAR GARAGE'],
  ['차량 컬렉션', 'VEHICLE COLLECTION'], ['차량마다 주행 특성이 달라.', 'EACH VEHICLE HAS ITS OWN DRIVING CHARACTERISTICS.'],
  ['현재 선택된 트랙', 'SELECTED CIRCUIT'], ['현재 속도', 'SPEED'], ['현재 순위', 'POSITION'], ['랩 진행', 'LAP PROGRESS'],
  ['경과 시간', 'ELAPSED TIME'], ['레이싱 기록실', 'RACE RECORDS'], ['기록 내보내기', 'EXPORT RECORDS'],
  ['닫기', 'CLOSE'], ['돌아가기', 'BACK'], ['메인 메뉴', 'MAIN MENU'], ['잠시 멈춤', 'PAUSED'],
  ['계속 달리기', 'RESUME RACE'], ['다시 시작', 'RESTART'], ['레이스 완료', 'RACE COMPLETE'],
  ['한 번 더 달리기', 'RACE AGAIN'], ['확인', 'OK'], ['취소', 'CANCEL'], ['구매 확정', 'CONFIRM PURCHASE'],
  ['차량 구매 확인', 'CONFIRM VEHICLE PURCHASE'], ['차량 가격', 'VEHICLE PRICE'], ['구매 후 잔액', 'BALANCE AFTER PURCHASE'],
  ['무료 · 즉시 이용 가능', 'FREE · AVAILABLE NOW'], ['현재 장착 중', 'CURRENTLY EQUIPPED'], ['보유 차량 · 장착 가능', 'OWNED · READY TO EQUIP'],
  ['잠금 해제 필요', 'UNLOCK REQUIRED'], ['이 차량 선택', 'EQUIP VEHICLE'], ['이 차량 장착', 'EQUIP VEHICLE'],
  ['구매하기', 'PURCHASE'], ['코인이 부족해', 'NOT ENOUGH COINS'], ['이미 보유한 차량이야', 'YOU ALREADY OWN THIS VEHICLE'],
  ['차량 구매를 저장하지 못했어', 'COULD NOT SAVE THE VEHICLE PURCHASE'], ['먼저 코인을 사용해 차량을 구매해 줘', 'PURCHASE THIS VEHICLE WITH COINS FIRST'],
  ['차량 장착을 저장하지 못했어', 'COULD NOT SAVE THE VEHICLE SELECTION'], ['차량 위치를 복구했어', 'VEHICLE RESET'],
  ['완주 보상 없음', 'NO COMPLETION REWARD'],
  ['보상 저장 실패 · 코인 변동 없음', 'REWARD SAVE FAILED · COIN BALANCE UNCHANGED'],
  ['그랑프리 우승 보상 지급 완료', 'GRAND PRIX WIN REWARD PAID'],
  ['커리어 진행 저장 실패 · 다시 시도해 줘', 'CAREER PROGRESS COULD NOT BE SAVED · TRY AGAIN'],
  ['보상 없음', 'NO REWARD'], ['이미 정산된 타임어택', 'THIS TIME ATTACK HAS ALREADY BEEN SETTLED'],
  ['기본 완주 보상', 'BASE COMPLETION REWARD'], ['추가 보상 없음 · 보너스 확률 30%', 'NO EXTRA REWARD · 30% BONUS CHANCE'], ['완주하지 않아 보상 없음', 'NO REWARD · RACE NOT COMPLETED'],
  ['이미 정산된 레이스', 'THIS RACE HAS ALREADY BEEN SETTLED'], ['레이싱 기록이 초기화됐어', 'RACE RECORDS RESET'],
  ['아직 완주 기록이 없어.', 'NO COMPLETED RACES YET.'], ['타임어택이나 AI 그랑프리를 완주하면 이곳에 기록이 저장돼.', 'COMPLETE A TIME ATTACK OR AI GRAND PRIX TO SAVE A RECORD HERE.'],
  ['최고 속도', 'TOP SPEED'], ['가속력', 'ACCELERATION'], ['핸들링', 'HANDLING'], ['드리프트', 'DRIFT'],
  ['브레이크', 'BRAKES'], ['니트로', 'NITRO'], ['무료 차량', 'FREE VEHICLE'], ['구매 완료', 'PURCHASE COMPLETE'],
  ['선택 완료', 'SELECTION COMPLETE'], ['장착 완료', 'EQUIPPED'], ['그래픽 품질', 'GRAPHICS QUALITY'],
  ['낮음 · 성능 우선', 'LOW · PERFORMANCE'], ['보통 · 균형', 'MEDIUM · BALANCED'], ['높음 · 품질 우선', 'HIGH · QUALITY'],
  ['창 해상도', 'WINDOW RESOLUTION'], ['전체 화면', 'FULLSCREEN'], ['게임 사운드', 'GAME AUDIO'], ['배경 음악', 'BACKGROUND MUSIC'],
  ['시각 효과', 'VISUAL EFFECTS'], ['카메라 흔들림', 'CAMERA SHAKE'], ['사운드 음량', 'SOUND VOLUME'],
  ['엔진음, 드리프트, 니트로, UI 효과음', 'ENGINE, DRIFT, NITRO AND UI SOUND EFFECTS'],
  ['오리지널 신스 기반 레이싱 루프', 'ORIGINAL SYNTH RACING LOOP'], ['속도선, 니트로 플래시, 화면 강조 효과', 'SPEED LINES, NITRO FLASH AND SCREEN EFFECTS'],
  ['니트로와 충돌 시 약한 화면 흔들림', 'SUBTLE CAMERA SHAKE DURING NITRO AND COLLISIONS'],
  ['자동 · 현재 화면', 'AUTO · CURRENT DISPLAY'], ['조작 방법', 'DRIVING CONTROLS'], ['가속', 'ACCELERATE'], ['브레이크 / 후진', 'BRAKE / REVERSE'],
  ['좌회전', 'STEER LEFT'], ['우회전', 'STEER RIGHT'], ['기록 초기화', 'RESET RECORDS'], ['오류 로그 저장', 'EXPORT ERROR LOG'],
  ['저장하고 닫기', 'SAVE & CLOSE'], ['타임어택은 약 1분 코스야.', 'TIME ATTACK CIRCUITS TAKE ABOUT ONE MINUTE.'],
  ['선택한 트랙', 'SELECTED CIRCUIT'], ['그랑프리 코스 수', 'GRAND PRIX CIRCUITS'], ['AI 난이도', 'AI DIFFICULTY'],
  ['연속으로 달릴 코스 수', 'NUMBER OF CONSECUTIVE CIRCUITS'], ['AI가 선정한 코스', 'AI-SELECTED CIRCUITS'],
  ['연속 그랑프리 시작', 'START GRAND PRIX TOUR'], ['AI 코스 다시 선정', 'RESHUFFLE AI ROUTE'],
  ['일반 · 충돌 켜짐', 'NORMAL · COLLISIONS ON'], ['고스트 · 충돌 꺼짐', 'GHOST · COLLISIONS OFF'],
  ['무료', 'FREE'], ['보유', 'OWNED'], ['잠금', 'LOCKED'], ['전체', 'ALL'],
  ['쉬움', 'EASY'], ['보통', 'NORMAL'], ['어려움', 'HARD'], ['전문가', 'EXPERT'],
  ['네온 시티', 'NEON CITY'], ['해안 고속도로', 'COASTAL HIGHWAY'], ['사막 협곡', 'DESERT CANYON'],
  ['설산', 'SNOW MOUNTAINS'], ['열대 우림', 'TROPICAL JUNGLE'], ['화산 지대', 'VOLCANIC REGION'],
  ['국제공항', 'INTERNATIONAL AIRPORT'], ['항구 산업 지대', 'HARBOR INDUSTRIAL DISTRICT'], ['산악 숲길', 'MOUNTAIN FOREST'],
  ['야간 공업 지대', 'INDUSTRIAL NIGHT'], ['고가 미래 도시', 'FUTURISTIC SKYWAY'], ['전원 도로', 'COUNTRYSIDE ROAD'],
  ['비 내리는 도심', 'RAINY DOWNTOWN'], ['빙하 터널', 'GLACIER TUNNEL'], ['해안 절벽', 'SEASIDE CLIFFS'],
  ['고대 유적', 'ANCIENT RUINS'], ['야간 사막', 'DESERT NIGHT'], ['열대 리조트', 'TROPICAL RESORT'], ['고원 댐', 'HIGHLAND DAM'], ['심야 고속도로', 'MIDNIGHT EXPRESSWAY'],
  ['밸런스형', 'BALANCED'], ['코너 중심', 'DRIFT ROUTE'], ['직선 중심', 'SPEED ROUTE'],
  ['3D 그래픽을 시작하지 못했어', '3D GRAPHICS COULD NOT START'],
  ['Three.js CDN을 불러오지 못함', 'FAILED TO LOAD THE THREE.JS CDN'],
  ['WebGL 2.0 컨텍스트 생성에 실패했어:', 'FAILED TO CREATE A WEBGL 2.0 CONTEXT:'],
  ['브라우저 또는 그래픽 드라이버가 3D 가속을 제공하는지 확인해 줘.', 'CHECK THAT YOUR BROWSER AND GRAPHICS DRIVER SUPPORT 3D ACCELERATION.'],
  ['WebGL 초기화 실패:', 'WEBGL INITIALIZATION FAILED:'],
  ['그래픽 컨텍스트가 중단됐어. 탭을 새로고침하고 그래픽 품질을 낮음으로 설정해 다시 실행해 줘.', 'THE GRAPHICS CONTEXT WAS LOST. RELOAD THE TAB AND TRY AGAIN WITH LOW GRAPHICS QUALITY.'],
  ['WebGL 초기화에 실패했어.', 'WEBGL INITIALIZATION FAILED.'],
  ['브라우저에서 하드웨어 가속을 켜고 Chrome 또는 Edge를 다시 시작해 줘.', 'ENABLE HARDWARE ACCELERATION IN YOUR BROWSER AND RESTART CHROME OR EDGE.'],
  ['20개의 서로 다른 서킷을 선택해 달려 봐.', 'Choose from 20 unique circuits.'],
  ['코너 중심·직선 중심·밸런스형 트랙이 준비되어 있고, 드리프트와 니트로로 자신만의 주행을 완성할 수 있어.', 'Choose drift-focused, speed-focused or balanced circuits, then master your run with drift and nitro.'],
  ['타임어택은 약 1분 코스야.', 'Time Attack circuits take about one minute.'],
  ['AI 그랑프리에서는 2~20개 코스를 골라 24대 AI와 연속으로 달릴 수 있어.', 'In AI Grand Prix, race continuously against 24 AI opponents across 2–20 circuits.'],
  ['고속 코너링을 위해 설계된 밸런스형 아케이드 슈퍼카.', 'A balanced arcade supercar designed for high-speed cornering.'],
  ['차량 컬렉션', 'VEHICLE COLLECTION'], ['미리보기 선택', 'PREVIEW SELECTION'], ['구매 후 장착', 'EQUIP AFTER PURCHASE'],
  ['모든 코스는 약 1분 내외로 짧게 구성돼.', 'Every circuit is designed to take about one minute.'],
  ['직선과 코너 배치는 맵마다 달라.', 'The balance of straights and corners varies by circuit.'],
  ['AI 그랑프리 투어', 'AI GRAND PRIX TOUR'],
  ['코스 수를 정하면 AI가 중복 없이 코스를 선정해.', 'Choose the number of circuits and the AI will select a unique route.'],
  ['출발 후에는 코스 사이에 결과 화면이나 카운트다운 없이 계속 달려.', 'Race continuously between circuits with no results screen or countdown.'],
  ['연속으로 달릴 코스 수', 'NUMBER OF CONSECUTIVE CIRCUITS'], ['AI 차량 모드', 'AI VEHICLE MODE'],
  ['NORMAL MODE · 충돌 있음', 'NORMAL MODE · COLLISIONS ON'], ['GHOST MODE · 차량 간 충돌 없음', 'GHOST MODE · NO VEHICLE COLLISIONS'],
  ['Normal Mode: AI와 차량 간 충돌이 적용돼.', 'Normal Mode: collisions between AI vehicles and the player are enabled.'],
  ['CAREER ROUND', 'CAREER ROUND'], ['AI가 선정한 코스', 'AI-SELECTED CIRCUITS'], ['연속 그랑프리 시작', 'START GRAND PRIX TOUR'],
  ['레이아웃', 'LAYOUT'], ['목표 코스', 'TARGET LAP'], ['환경', 'ENVIRONMENT'], ['차량', 'VEHICLE'], ['무료 · 즉시 이용 가능', 'FREE · AVAILABLE NOW'],
  ['전체 20', 'ALL 20'], ['밸런스 · BALANCED', 'BALANCED'], ['코너 중심 · DRIFT', 'DRIFT FOCUSED'], ['직선 중심 · SPEED', 'SPEED FOCUSED'],
  ['최종 랩타임', 'FINAL LAP TIME'], ['서킷을 완주했어.', 'You completed the circuit.'], ['서킷을 완주했어', 'You completed the circuit'],
  ['숨을 고르고 다시 출발해.', 'Take a breath and get ready to race again.'], ['코너에서 방향키와 SPACE를 함께 누르면 드리프트해.', 'Hold a steering key and SPACE together to drift through corners.'],
  ['드리프트 중에는 속도를 최대한 유지하면서 니트로가 충전돼.', 'Drifting preserves as much speed as possible while charging nitro.'],
  ['ESC 일시정지', 'ESC PAUSE'], ['C 카메라 변경', 'C CHANGE CAMERA'], ['R 차량 복구', 'R RESET VEHICLE'], ['F3 성능 정보', 'F3 PERFORMANCE'],
  ['설정은 자동 저장돼.', 'Settings are saved automatically.'],
  ['저장 공간을 확인해 줘', 'CHECK AVAILABLE STORAGE SPACE'], ['해상도와 전체 화면은 데스크톱 앱에서 창에 적용되고, 브라우저에서는 렌더링 비율과 전체 화면 API를 사용해.', 'Resolution and fullscreen settings apply to the desktop window; the browser uses render scaling and the Fullscreen API.'],
  ['키 변경 버튼을 누른 뒤 원하는 키를 입력해.', 'Select a key binding, then press the key you want to use.'],
  ['NEON METROPOLIS', 'NEON METROPOLIS'],
  ['코인', 'COINS'], ['실시간 3D 모델', 'LIVE 3D MODEL'], ['실시간 3D 모델 미리보기', 'LIVE 3D MODEL PREVIEW'],
  ['레이스 개요', 'RACE OVERVIEW'], ['방식', 'FORMAT'], ['서킷', 'CIRCUIT'], ['트랙', 'TRACK'],
  ['레이스에 입장하기 전에 차량과 서킷을 선택해.', 'Choose a vehicle and circuit before entering the track.'],
  ['1개 서킷 · 타임 트라이얼', '1 CIRCUIT · TIME TRIAL'], ['타임어택 · 개인 기록 도전', 'TIME ATTACK · PERSONAL RECORD CHALLENGE'],
  ['얼티밋 레이싱 · 싱글 도전', 'ULTIMATE RACING · SOLO CHALLENGE'],
  ['싱글 도전', 'SOLO CHALLENGE'], ['개인 최고 기록', 'PERSONAL BEST'], ['목표 랩', 'TARGET LAP'],
  ['레이스 시작', 'START RACE'], ['그랑프리 시작', 'START GRAND PRIX'], ['선택한 차량', 'SELECTED VEHICLE'],
  ['선택한 서킷', 'SELECTED CIRCUIT'], ['차량 변경', 'CHANGE VEHICLE'], ['서킷 변경', 'CHANGE CIRCUIT'],
  ['전체 서킷', 'ALL CIRCUITS'], ['기록 없음', 'NO RECORD YET'],
  ['네온 메트로폴리스', 'NEON METROPOLIS'], ['코스탈 하이웨이', 'COASTAL HIGHWAY'], ['데저트 캐니언', 'DESERT CANYON'],
  ['알파인 스노우', 'ALPINE SNOW'], ['트로피컬 정글', 'TROPICAL JUNGLE'], ['볼케이노 서킷', 'VOLCANO CIRCUIT'],
  ['인터내셔널 에어포트', 'INTERNATIONAL AIRPORT'], ['하버 디스트릭트', 'HARBOR DISTRICT'], ['마운틴 포레스트', 'MOUNTAIN FOREST'],
  ['인더스트리얼 나이트', 'INDUSTRIAL NIGHT'], ['스카이웨이 시티', 'SKYWAY CITY'], ['컨트리사이드 런', 'COUNTRYSIDE RUN'],
  ['레이니 다운타운', 'RAINY DOWNTOWN'], ['글레이셔 터널', 'GLACIER TUNNEL'], ['씨사이드 클리프', 'SEASIDE CLIFF'],
  ['에인션트 루인즈', 'ANCIENT RUINS'], ['데저트 나이트', 'DESERT NIGHT'], ['트로피컬 리조트', 'TROPICAL RESORT'],
  ['하이랜드 댐', 'HIGHLAND DAM'], ['미드나이트 익스프레스웨이', 'MIDNIGHT EXPRESSWAY'],
  ['고속 직선과 연속 코너가 섞인 도심 서킷.', 'An urban circuit with fast straights and linked corners.'],
  ['바다를 따라 길게 뻗은 고속 구간과 넓은 U턴.', 'Long high-speed sections along the coast and wide U-turns.'],
  ['협곡 사이의 연속 S코너와 헤어핀을 공략하는 코스.', 'A canyon route with linked S-bends and hairpins.'],
  ['고도 변화가 많은 산악 헤어핀과 빠른 연속 코너.', 'Mountain hairpins with elevation changes and fast linked corners.'],
  ['숲길의 완만한 커브와 기술적인 중속 코너.', 'Flowing forest curves and technical medium-speed corners.'],
  ['용암 지대 주변의 급격한 방향 전환과 고저차.', 'Sharp direction changes and elevation shifts around volcanic terrain.'],
  ['활주로를 활용한 긴 풀스로틀 구간과 넓은 코너.', 'Long full-throttle runway sections and wide corners.'],
  ['컨테이너 터미널을 감아 도는 직선과 테크니컬 코너.', 'Straights and technical corners winding around the container terminal.'],
  ['좁은 산길과 잦은 코너로 드리프트가 중요한 코스.', 'A narrow mountain route where frequent corners reward drifting.'],
  ['공장 지대를 가로지르는 긴 직선과 고속 진입 코너.', 'Long straights through industrial yards and fast entry corners.'],
  ['고가도로를 질주하는 초고속 구간과 넓은 연결 램프.', 'Very high-speed elevated sections and wide connecting ramps.'],
  ['전원 도로의 완만한 굴곡과 짧은 가속 직선.', 'Gentle countryside bends and short acceleration straights.'],
  ['젖은 노면을 가정한 네온 도심 연속 코너 코스.', 'A neon city circuit with linked corners inspired by wet road conditions.'],
  ['얼음 터널의 긴 직선과 터널 출구의 빠른 코너.', 'Long icy tunnel straights and a fast corner at the exit.'],
  ['절벽 가장자리를 따라 이어지는 연속 헤어핀.', 'Linked hairpins following the cliff edge.'],
  ['유적 사이의 S자 구간과 중간 길이 직선이 균형을 이룸.', 'A balanced mix of S-bends through ruins and medium-length straights.'],
  ['사막 고속도로를 길게 달리고 넓은 코너에서 감속하는 코스.', 'A long desert highway followed by wide corners that reward braking.'],
  ['해변 리조트를 감싸는 중속 코너와 해안 직선.', 'Medium-speed corners around a beach resort and coastal straights.'],
  ['댐과 협곡을 연결하는 고저차 및 연속 방향 전환.', 'Elevation changes and linked direction changes between a dam and canyon.'],
  ['20개 트랙 중 직선 비중이 가장 높은 최고속도 코스.', 'The highest-speed circuit in the 20-track roster, with the greatest share of straights.'],
  ['밸런스 잡힌 로우 슬렁 하이퍼 쿠페.', 'A balanced, low-slung hyper coupe.'],
  ['길게 뻗은 노즈와 낮은 캐빈, 안정적인 GT 실루엣.', 'A long nose, low cabin and stable GT silhouette.'],
  ['넓은 펜더와 공격적인 에어로 파츠가 돋보이는 트랙 스펙.', 'Track-spec styling with wide fenders and aggressive aero parts.'],
  ['각진 루프 라인과 어두운 카본 파츠를 갖춘 스텔스 스타일.', 'A stealth design with an angular roofline and dark carbon details.'],
  ['대형 GT 윙과 긴 리어 디퓨저를 적용한 서킷 전용 스타일.', 'A circuit-focused design with a large GT wing and extended rear diffuser.'],
  ['중앙 흡기구와 컴팩트한 차체가 특징인 미드십 스포츠카.', 'A mid-engine sports car with a central intake and compact body.'],
  ['넓은 숄더와 굵은 범퍼, 묵직한 근육질 실루엣.', 'A muscular silhouette with broad shoulders and substantial bumpers.'],
  ['가늘고 날렵한 바디와 공력 핀을 강조한 경량 레이서 디자인.', 'A lightweight racer with a slim body and prominent aerodynamic fins.'],
  ['내구 레이스에서 영감을 받은 긴 윙과 낮은 GT 캐빈.', 'An endurance-inspired long wing and low GT cabin.'],
  ['미래적인 캐노피와 분리형 에어로 핀을 갖춘 콘셉트 머신.', 'A concept machine with a futuristic canopy and split aero fins.'],
  ['긴 프런트 스플리터와 짧은 리어 캐빈을 갖춘 런치 특화 스포츠카.', 'A launch-focused sports car with a long front splitter and short rear cabin.'],
  ['낮은 차체와 넓은 트랙 폭, 카나드 에어로로 코너에 집중한 모델.', 'A corner-focused model with a low body, wide track and canard aero.'],
  ['짧은 노즈와 넓은 펜더, 조절식 리어 윙을 갖춘 드리프트 머신.', 'A drift machine with a short nose, wide fenders and adjustable rear wing.'],
  ['중앙 흡기구와 긴 리어 덱, 대형 터빈 스타일 휠을 강조한 GT.', 'A GT with a central intake, long rear deck and turbine-style wheels.'],
  ['길게 뻗은 낮은 노즈와 공기 저항을 줄인 슬림 캐빈의 고속 GT.', 'A high-speed GT with an extended low nose and drag-reducing slim cabin.'],
  ['넓은 리어 디퓨저와 이중 윙으로 니트로 효율을 높인 내구형.', 'An endurance car with a wide rear diffuser and double wing for better nitro efficiency.'],
  ['매끄러운 숄더 라인과 절제된 에어로로 밸런스를 맞춘 프리미엄 쿠페.', 'A premium coupe balanced by smooth shoulders and restrained aero.'],
  ['긴 리어 오버행과 넓은 숄더, 고속 안정성 중심의 그랜드 투어러.', 'A grand tourer with a long rear overhang, wide shoulders and high-speed stability.'],
  ['낮은 캡슐 캐빈과 공격적인 휠 아치, 짧은 리어 윙을 갖춘 드리프트 GT.', 'A drift GT with a low capsule cabin, aggressive wheel arches and short rear wing.'],
  ['확장된 롱 노즈, 낮은 글라스 캐빈과 액티브 GT 윙을 장착한 최상위 모델.', 'A top-tier model with an extended long nose, low glass cabin and active GT wing.'],
  ['런치 컨트롤', 'LAUNCH CONTROL'], ['레이스 출발 후 3초 동안 가속력 8% 증가', 'Acceleration increases by 8% for 3 seconds after race launch.'],
  ['액티브 코너링', 'ACTIVE CORNERING'], ['전용 셋업으로 조향·코너 속도 유지 약 3% 향상', 'Dedicated setup improves steering and corner-speed retention by about 3%.'],
  ['드리프트 셀', 'DRIFT CELL'], ['드리프트 게이지 충전량 15% 증가', 'Drift gauge charge increased by 15%.'],
  ['크루즈 터보', 'CRUISE TURBO'], ['깨끗한 직선 주행 4.2초 후 2.8초 가속 부스트 · 재사용 15초', 'After 4.2 seconds of clean straight-line driving, gain a 2.8-second acceleration boost · 15-second cooldown.'],
  ['롱레인지 에어로', 'LONG-RANGE AERO'], ['최고속도 8% 증가 · 초기 가속은 소폭 감소', 'Top speed increased by 8% · initial acceleration is slightly reduced.'],
  ['니트로 리저브', 'NITRO RESERVE'], ['니트로 소모량 15% 감소 · 니트로 중 가속력 보너스', 'Nitro consumption reduced by 15% · acceleration bonus while boosting.'],
  ['코너 탈출 회복', 'CORNER EXIT RECOVERY'], ['정교한 드리프트 종료 후 2초간 가속력 7% 증가', 'Acceleration increases by 7% for 2 seconds after a clean drift exit.'],
  ['하이 스피드 토크', 'HIGH-SPEED TORQUE'], ['70m/s 이상에서 가속력 7% · 최고속도 2% 보너스', 'At speeds above 70 m/s: 7% acceleration and 2% top-speed bonus.'],
  ['인페르노 오버런', 'INFERNO OVERRUN'], ['드리프트 충전 20% 증가 · 종료 후 2.5초 가속 보너스', 'Drift charge increased by 20% · acceleration bonus for 2.5 seconds after drift exit.'],
  ['오버로드 시스템', 'OVERLOAD SYSTEM'], ['최고속도·가속·드리프트 충전·니트로 효율에 소폭 복합 보너스', 'Small combined bonuses to top speed, acceleration, drift charge and nitro efficiency.'],
  ['밸런스', 'BALANCED'], ['가속·최고속도·코너링이 고르게 균형 잡힌 올라운더.', 'An all-rounder with balanced acceleration, top speed and cornering.'],
  ['최고속도', 'TOP SPEED'], ['긴 직선에서 강한 최고속도와 효율적인 니트로.', 'Strong top speed on long straights and efficient nitro use.'],
  ['가속 특화', 'ACCELERATION FOCUSED'], ['출발과 중속 재가속이 빠른 스프린트형.', 'A sprint-focused car with quick launches and mid-speed acceleration.'],
  ['코너링 특화', 'CORNERING FOCUSED'], ['민첩한 조향과 높은 접지력으로 코너에서 강함.', 'Strong in corners with agile steering and high grip.'],
  ['트랙 스페셜', 'TRACK SPECIAL'], ['브레이크와 코너 탈출이 안정적인 서킷형.', 'A circuit specialist with stable braking and corner exits.'],
  ['미드십 가속', 'MID-ENGINE ACCELERATION'], ['초중반 가속과 니트로 반응이 뛰어난 미드십.', 'A mid-engine car with excellent launch and nitro response.'],
  ['파워 GT', 'POWER GT'], ['높은 토크와 속도 유지에 강하지만 코너는 묵직함.', 'Strong torque and speed retention, but heavier through corners.'],
  ['경량 코너링', 'LIGHTWEIGHT CORNERING'], ['가벼운 반응과 민첩한 방향 전환에 특화.', 'Specialized for light responses and agile direction changes.'],
  ['엔듀런스', 'ENDURANCE'], ['최고속도와 고속 안정성에 강한 장거리 GT.', 'A long-distance GT with strong top speed and high-speed stability.'],
  ['테크 밸런스', 'TECH BALANCE'], ['높은 니트로 효율과 균형 잡힌 전체 성능.', 'Efficient nitro use and balanced overall performance.'],
  ['출발 가속', 'LAUNCH ACCELERATION'], ['출발 직후 3초 동안 런치 컨트롤이 작동.', 'Launch control activates for 3 seconds after the start.'],
  ['접지력과 조향 반응이 뛰어나며 직선 최고속도는 낮음.', 'Excellent grip and steering response, with lower top speed on straights.'],
  ['드리프트 특화', 'DRIFT SPECIALIST'], ['드리프트 게이지 충전 15%와 드리프트 중 속도 유지, 종료 후 안정성 향상.', '15% more drift gauge charge, better speed retention during drifts and improved stability on exit.'],
  ['일정 시간 직선 주행을 유지하면 터보가 자동 발동.', 'Turbo activates automatically after maintaining a straight-line run for a set time.'],
  ['최고속도 특화', 'TOP-SPEED SPECIALIST'], ['높은 최고속도와 낮은 항력, 출발 가속은 다소 약함.', 'High top speed and low drag, but slightly weaker launch acceleration.'],
  ['니트로 효율', 'NITRO EFFICIENCY'], ['니트로 소모가 적고 사용 중 가속 보너스.', 'Lower nitro consumption and an acceleration bonus while boosting.'],
  ['밸런스 프리미엄', 'PREMIUM BALANCE'], ['균형 잡힌 성능과 드리프트 종료 후 빠른 가속 회복.', 'Balanced performance with quick acceleration recovery after drifting.'],
  ['고속 토크', 'HIGH-SPEED TORQUE'], ['고속 구간에서 더 강한 가속과 최고속도.', 'Stronger acceleration and top speed at high speeds.'],
  ['드리프트 오버런', 'DRIFT OVERRUN'], ['드리프트 충전과 종료 후 가속 보너스, 최고속도는 평균.', 'Extra drift charge and an acceleration bonus after drift exit, with average top speed.'],
  ['최상위 종합', 'TOP-TIER ALL-ROUND'], ['모든 영역에서 소폭 강하지만 한 분야의 극단적 우위는 없음.', 'Slightly stronger in every area without an extreme advantage in one category.'],
];

const legacyToEnglish = new Map<string, string>(legacyPairs.map(([korean, english]) => [korean, english]));
const legacyToKorean = new Map<string, string>(legacyPairs.map(([korean, english]) => [english, korean]));
const legacyKeys = [...new Set(legacyPairs.flatMap(([korean, english]) => [korean, english]))].sort((a, b) => b.length - a.length);

function normalizeLanguage(value: unknown): GameLanguage {
  return value === 'ko' ? 'ko' : 'en';
}

export function getGameLanguage(): GameLanguage {
  return currentLanguage;
}

export function t(key: TranslationKey): string {
  const dictionary = dictionaries[currentLanguage] as Record<string, string>;
  return dictionary[key] ?? en[key] ?? key;
}

function translateLegacyText(value: string, language: GameLanguage): string {
  const direct = (language === 'en' ? legacyToEnglish : legacyToKorean).get(value.trim());
  if (direct) return direct;
  if (!value) return value;
  let result = value;
  for (const token of legacyKeys) {
    const replacement = (language === 'en' ? legacyToEnglish : legacyToKorean).get(token);
    if (!replacement) continue;
    result = result.split(token).join(replacement);
  }
  if (language === 'en') {
    result = result.replace(/(\d+)개 코스 · 약 (\d+)분 · 중복 없음/g, '$1 CIRCUITS · ~$2 MIN · NO DUPLICATES');
    result = result.replace(/(\d+)개 코스 · 약 (\d+)분/g, '$1 CIRCUITS · ~$2 MIN');
    result = result.replace(/(\d+)개 코스 연속 레이스에서 (\d+)위로 완주했어\./g, 'Finished in position $2 in a continuous $1-circuit tour.');
    result = result.replace(/(\d+)위 완주 보상 지급 완료/g, 'FINISH POSITION $1 REWARD PAID');
    result = result.replace(/(\d+)개 코스 총 레이스 시간/g, 'TOTAL TIME · $1 CIRCUITS');
    result = result.replace(/(\d+)개 코스/g, '$1 CIRCUITS');
    result = result.replace(/아직 (\d+)개 기록이 없어\./g, 'No records across $1 circuits yet.');
  } else {
    result = result.replace(/(\d+) CIRCUITS · ~?(\d+) MIN · NO DUPLICATES/g, '$1개 코스 · 약 $2분 · 중복 없음');
    result = result.replace(/(\d+) CIRCUITS · ~?(\d+) MIN/g, '$1개 코스 · 약 $2분');
    result = result.replace(/Finished in position (\d+) in a continuous (\d+)-circuit tour\./g, '$2개 코스 연속 레이스에서 $1위로 완주했어.');
    result = result.replace(/FINISH POSITION (\d+) REWARD PAID/g, '$1위 완주 보상 지급 완료');
    result = result.replace(/TOTAL TIME · (\d+) CIRCUITS/g, '$1개 코스 총 레이스 시간');
    result = result.replace(/(\d+) CIRCUITS/g, '$1개 코스');
  }
  return result;
}

function translateNode(node: Node, language: GameLanguage): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement;
    if (!parent || parent.closest('script,style,textarea,input,canvas,pre,code,[data-no-translate]')) return;
    const raw = node.nodeValue ?? '';
    const trimmed = raw.trim();
    if (!trimmed) return;
    const converted = translateLegacyText(trimmed, language);
    if (converted !== trimmed) {
      const leading = raw.match(/^\s*/)?.[0] ?? '';
      const trailing = raw.match(/\s*$/)?.[0] ?? '';
      node.nodeValue = `${leading}${converted}${trailing}`;
    }
    return;
  }
  if (!(node instanceof Element)) return;
  const key = node.getAttribute('data-i18n');
  if (key) node.textContent = t(key as TranslationKey);
  const titleKey = node.getAttribute('data-i18n-title');
  const title = node.getAttribute('title');
  const nextTitle = titleKey ? t(titleKey as TranslationKey) : title ? translateLegacyText(title, language) : null;
  if (nextTitle !== null && nextTitle !== title) node.setAttribute('title', nextTitle);
  const ariaKey = node.getAttribute('data-i18n-aria');
  const ariaLabel = node.getAttribute('aria-label');
  const nextAriaLabel = ariaKey ? t(ariaKey as TranslationKey) : ariaLabel ? translateLegacyText(ariaLabel, language) : null;
  if (nextAriaLabel !== null && nextAriaLabel !== ariaLabel) node.setAttribute('aria-label', nextAriaLabel);
  const placeholderKey = node.getAttribute('data-i18n-placeholder');
  const placeholder = node.getAttribute('placeholder');
  const nextPlaceholder = placeholderKey ? t(placeholderKey as TranslationKey) : placeholder ? translateLegacyText(placeholder, language) : null;
  if (nextPlaceholder !== null && nextPlaceholder !== placeholder) node.setAttribute('placeholder', nextPlaceholder);
  for (const child of Array.from(node.childNodes)) translateNode(child, language);
}

function applyTranslations(language: GameLanguage): void {
  if (!document.body || applying) return;
  applying = true;
  try {
    document.documentElement.lang = language;
    translateNode(document.body, language);
    const root = document.getElementById('game');
    if (root) {
      root.setAttribute('data-language', language);
      root.querySelectorAll<HTMLElement>('[data-i18n]').forEach(element => {
        const key = element.dataset.i18n as TranslationKey | undefined;
        if (key) element.textContent = t(key);
      });
    }
  } finally {
    applying = false;
  }
}

export function setGameLanguage(value: unknown): GameLanguage {
  currentLanguage = normalizeLanguage(value);
  try { localStorage.setItem(GAME_LANGUAGE_STORAGE_KEY, currentLanguage); }
  catch (error) { console.warn('[ULTIMATE RACING] Language preference could not be saved.', error); }
  applyTranslations(currentLanguage);
  window.dispatchEvent(new CustomEvent('ur-language-change', { detail: currentLanguage }));
  return currentLanguage;
}

export function initGameLanguage(): GameLanguage {
  if (observer) return currentLanguage;
  let stored: string | null = null;
  try { stored = localStorage.getItem(GAME_LANGUAGE_STORAGE_KEY); }
  catch (error) { console.warn('[ULTIMATE RACING] Language preference could not be read.', error); }
  currentLanguage = normalizeLanguage(stored);
  applyTranslations(currentLanguage);
  if (typeof MutationObserver !== 'undefined' && document.body) {
    observer = new MutationObserver(records => {
      if (applying) return;
      for (const record of records) {
        if (record.type === 'childList') {
          record.addedNodes.forEach(node => {
            applying = true;
            try { translateNode(node, currentLanguage); }
            finally { applying = false; }
          });
        } else if (record.type === 'attributes' && record.target instanceof Element) {
          applying = true;
          try { translateNode(record.target, currentLanguage); }
          finally { applying = false; }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-i18n', 'data-i18n-title', 'data-i18n-aria', 'data-i18n-placeholder', 'title', 'aria-label', 'placeholder'] });
  }
  return currentLanguage;
}
