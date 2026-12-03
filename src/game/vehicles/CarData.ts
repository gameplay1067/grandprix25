import type { VehicleBasePerformance, VehicleDefinition, VehiclePerformance, VehiclePerformanceProfile } from '../types/VehicleTypes.js';

export const CAR_DATA: readonly VehicleDefinition[] =[
  {id:'UR-X01',name:'PULSE',className:'AERO HYPER COUPE',desc:'밸런스 잡힌 로우 슬렁 하이퍼 쿠페. 네온 시티를 가르는 기본형.',color:0x12c9e5,accent:0x8ff7ff,glass:0x071725,width:4.42,length:4.55,cabinW:2.03,cabinL:1.55,roofH:1.78,wing:0,kit:'splitter',pitch:1.00,wave:'sawtooth'},
  {id:'UR-X02',name:'VORTEX',className:'LONG-NOSE GT',desc:'길게 뻗은 노즈와 낮은 캐빈, 안정적인 GT 실루엣.',color:0xff5c75,accent:0xffd1dc,glass:0x1b1020,width:4.28,length:4.88,cabinW:1.92,cabinL:1.48,roofH:1.72,wing:1,kit:'canard',pitch:1.08,wave:'triangle'},
  {id:'UR-X03',name:'TEMPEST',className:'WIDE-BODY TRACK SPEC',desc:'넓은 펜더와 공격적인 에어로 파츠가 돋보이는 트랙 스펙.',color:0xffb347,accent:0xffedb8,glass:0x21180d,width:4.78,length:4.58,cabinW:2.08,cabinL:1.46,roofH:1.70,wing:2,kit:'fender',pitch:1.12,wave:'sawtooth'},
  {id:'UR-X04',name:'PHANTOM',className:'STEALTH HYPER GT',desc:'각진 루프 라인과 어두운 카본 파츠를 갖춘 스텔스 스타일.',color:0x9b8bff,accent:0xd7d1ff,glass:0x10102b,width:4.48,length:4.68,cabinW:1.96,cabinL:1.62,roofH:1.82,wing:3,kit:'fin',pitch:.94,wave:'square'},
  {id:'UR-X05',name:'APEX',className:'AERO CIRCUIT SPECIAL',desc:'대형 GT 윙과 긴 리어 디퓨저를 적용한 서킷 전용 스타일.',color:0x47e0a5,accent:0xbaffdf,glass:0x09261e,width:4.55,length:4.72,cabinW:1.92,cabinL:1.5,roofH:1.76,wing:4,kit:'gtwing',pitch:1.04,wave:'triangle'},
  {id:'UR-X06',name:'NOVA',className:'MID-ENGINE SPORT',desc:'중앙 흡기구와 컴팩트한 차체가 특징인 미드십 스포츠카.',color:0xf4f7ff,accent:0x9bd9ff,glass:0x182536,width:4.22,length:4.4,cabinW:1.88,cabinL:1.42,roofH:1.83,wing:1,kit:'scoop',pitch:1.16,wave:'sawtooth'},
  {id:'UR-X07',name:'TITAN',className:'MUSCLE HYPER COUPE',desc:'넓은 숄더와 굵은 범퍼, 묵직한 근육질 실루엣.',color:0xff67c8,accent:0xffc5e8,glass:0x291326,width:4.82,length:4.65,cabinW:2.16,cabinL:1.5,roofH:1.8,wing:2,kit:'splitter',pitch:.91,wave:'square'},
  {id:'UR-X08',name:'MIRAGE',className:'LIGHTWEIGHT AERO',desc:'가늘고 날렵한 바디와 공력 핀을 강조한 경량 레이서 디자인.',color:0x7fa9ff,accent:0xc8ddff,glass:0x101d38,width:4.18,length:4.78,cabinW:1.84,cabinL:1.58,roofH:1.69,wing:3,kit:'fin',pitch:1.1,wave:'triangle'},
  {id:'UR-X09',name:'SPECTER',className:'ENDURANCE GT',desc:'내구 레이스에서 영감을 받은 긴 윙과 낮은 GT 캐빈.',color:0xd2e05a,accent:0xf1ff9b,glass:0x20270b,width:4.58,length:4.9,cabinW:2.02,cabinL:1.66,roofH:1.77,wing:4,kit:'gtwing',pitch:.98,wave:'sawtooth'},
  {id:'UR-X10',name:'SOLARIS',className:'FUTURE CONCEPT',desc:'미래적인 캐노피와 분리형 에어로 핀을 갖춘 콘셉트 머신.',color:0x57d9ed,accent:0xffd46b,glass:0x082831,width:4.38,length:4.62,cabinW:1.9,cabinL:1.68,roofH:1.9,wing:2,kit:'canard',pitch:1.2,wave:'triangle'},
  {id:'UR-X11',name:'STREET FALCON',className:'LAUNCH CONTROL SPORT',desc:'긴 프런트 스플리터와 짧은 리어 캐빈을 갖춘 런치 특화 스포츠카.',color:0xe85b3d,accent:0xffd36e,glass:0x23140e,width:4.34,length:4.84,cabinW:1.88,cabinL:1.43,roofH:1.69,wing:1,kit:'splitter',pitch:1.09,wave:'sawtooth',price:200,specialAbility:{id:'street-falcon',label:'런치 컨트롤',description:'레이스 출발 후 3초 동안 가속력 8% 증가'}},
  {id:'UR-X12',name:'CORNER PHANTOM',className:'CORNERING AERO SPECIAL',desc:'낮은 차체와 넓은 트랙 폭, 카나드 에어로로 코너에 집중한 모델.',color:0x7765d9,accent:0xb9f6ff,glass:0x12132d,width:4.92,length:4.66,cabinW:1.9,cabinL:1.48,roofH:1.65,wing:4,kit:'canard',pitch:.98,wave:'triangle',price:400,specialAbility:{id:'corner-phantom',label:'액티브 코너링',description:'전용 셋업으로 조향·코너 속도 유지 약 3% 향상'}},
  {id:'UR-X13',name:'DRIFT VIPER',className:'DRIFT CHARGE SPECIAL',desc:'짧은 노즈와 넓은 펜더, 조절식 리어 윙을 갖춘 드리프트 머신.',color:0x3dcd9c,accent:0xc9ffe3,glass:0x0b2922,width:4.76,length:4.58,cabinW:1.95,cabinL:1.52,roofH:1.72,wing:3,kit:'fender',pitch:1.13,wave:'sawtooth',price:650,specialAbility:{id:'drift-viper',label:'드리프트 셀',description:'드리프트 게이지 충전량 15% 증가'}},
  {id:'UR-X14',name:'TURBO LYNX',className:'ACTIVE BOOST GT',desc:'중앙 흡기구와 긴 리어 덱, 대형 터빈 스타일 휠을 강조한 GT.',color:0xe7a63b,accent:0xffeb9a,glass:0x29200d,width:4.5,length:4.92,cabinW:1.91,cabinL:1.55,roofH:1.73,wing:4,kit:'scoop',pitch:1.18,wave:'square',price:900,specialAbility:{id:'turbo-lynx',label:'크루즈 터보',description:'깨끗한 직선 주행 4.2초 후 2.8초 가속 부스트 · 재사용 15초'}},
  {id:'UR-X15',name:'AERO SPECTER',className:'HIGH SPEED AERO GT',desc:'길게 뻗은 낮은 노즈와 공기 저항을 줄인 슬림 캐빈의 고속 GT.',color:0x9aa9bf,accent:0xffffff,glass:0x101c2b,width:4.26,length:5.04,cabinW:1.78,cabinL:1.52,roofH:1.62,wing:2,kit:'fin',pitch:1.02,wave:'triangle',price:1100,specialAbility:{id:'aero-specter',label:'롱레인지 에어로',description:'최고속도 8% 증가 · 초기 가속은 소폭 감소'}},
  {id:'UR-X16',name:'NITRO REAPER',className:'NITRO ENDURANCE SPEC',desc:'넓은 리어 디퓨저와 이중 윙으로 니트로 효율을 높인 내구형.',color:0x292f42,accent:0xff536d,glass:0x111725,width:4.82,length:4.86,cabinW:1.95,cabinL:1.61,roofH:1.74,wing:4,kit:'gtwing',pitch:1.05,wave:'sawtooth',price:1300,specialAbility:{id:'nitro-reaper',label:'니트로 리저브',description:'니트로 소모량 15% 감소 · 니트로 중 가속력 보너스'}},
  {id:'UR-X17',name:'PHANTOM RX',className:'BALANCED TRACK HYPER',desc:'매끄러운 숄더 라인과 절제된 에어로로 밸런스를 맞춘 프리미엄 쿠페.',color:0x4d86e8,accent:0xbad8ff,glass:0x101e32,width:4.56,length:4.78,cabinW:1.94,cabinL:1.56,roofH:1.75,wing:3,kit:'fin',pitch:1.08,wave:'triangle',price:1500,specialAbility:{id:'phantom-rx',label:'코너 탈출 회복',description:'정교한 드리프트 종료 후 2초간 가속력 7% 증가'}},
  {id:'UR-X18',name:'THUNDER GT',className:'HIGH SPEED TORQUE GT',desc:'긴 리어 오버행과 넓은 숄더, 고속 안정성 중심의 그랜드 투어러.',color:0xb8bfc8,accent:0x63dfff,glass:0x152431,width:4.88,length:5.02,cabinW:2.04,cabinL:1.62,roofH:1.78,wing:2,kit:'splitter',pitch:.92,wave:'square',price:1700,specialAbility:{id:'thunder-gt',label:'하이 스피드 토크',description:'70m/s 이상에서 가속력 7% · 최고속도 2% 보너스'}},
  {id:'UR-X19',name:'INFERNO X',className:'DRIFT NITRO HYPER',desc:'낮은 캡슐 캐빈과 공격적인 휠 아치, 짧은 리어 윙을 갖춘 드리프트 GT.',color:0xf05232,accent:0xffd0a4,glass:0x2c110b,width:4.72,length:4.7,cabinW:1.88,cabinL:1.49,roofH:1.68,wing:3,kit:'fender',pitch:1.22,wave:'sawtooth',price:1850,specialAbility:{id:'inferno-x',label:'인페르노 오버런',description:'드리프트 충전 20% 증가 · 종료 후 2.5초 가속 보너스'}},
  {id:'UR-X20',name:'PHANTOM OVERLORD',className:'ULTIMATE GRAND TOURER',desc:'확장된 롱 노즈, 낮은 글라스 캐빈과 액티브 GT 윙을 장착한 최상위 모델.',color:0xd5b45b,accent:0xfff0ba,glass:0x17160f,width:4.9,length:5.12,cabinW:2.0,cabinL:1.58,roofH:1.72,wing:4,kit:'gtwing',pitch:1.1,wave:'triangle',price:2000,specialAbility:{id:'phantom-overlord',label:'오버로드 시스템',description:'최고속도·가속·드리프트 충전·니트로 효율에 소폭 복합 보너스'}}
];

export const BASE_PERFORMANCE: VehicleBasePerformance =Object.freeze({maxSpeed:100,acceleration:33.5,braking:58,handling:4.5,driftHandling:7.5,nitroPower:1.22,nitroAcceleration:25,offRoadSpeedLoss:20,driftSpeedLoss:.43,driftChargeRate:.173});

export const CAR_PROFILES: Readonly<Record<string, VehiclePerformanceProfile>> =Object.freeze({
  'UR-X01':{label:'밸런스',description:'가속·최고속도·코너링이 고르게 균형 잡힌 올라운더.',maxSpeed:1.01,acceleration:1.01,handling:1.01,drift:1.00,braking:1.00,grip:1.01,nitro:1.01,charge:1.00},
  'UR-X02':{label:'최고속도',description:'긴 직선에서 강한 최고속도와 효율적인 니트로.',maxSpeed:1.015,acceleration:.99,handling:.99,drift:.99,braking:.99,grip:1.00,nitro:1.02,charge:.99},
  'UR-X03':{label:'가속 특화',description:'출발과 중속 재가속이 빠른 스프린트형.',maxSpeed:1.015,acceleration:1.035,handling:.99,drift:.99,braking:1.00,grip:.99,nitro:1.025,charge:1.00},
  'UR-X04':{label:'코너링 특화',description:'민첩한 조향과 높은 접지력으로 코너에서 강함.',maxSpeed:1.00,acceleration:1.01,handling:1.07,drift:1.06,braking:1.04,grip:1.08,nitro:.98,charge:1.03},
  'UR-X05':{label:'트랙 스페셜',description:'브레이크와 코너 탈출이 안정적인 서킷형.',maxSpeed:1.00,acceleration:1.00,handling:1.07,drift:1.06,braking:1.05,grip:1.06,nitro:1.02,charge:1.07},
  'UR-X06':{label:'미드십 가속',description:'초중반 가속과 니트로 반응이 뛰어난 미드십.',maxSpeed:1.01,acceleration:1.02,handling:1.01,drift:1.00,braking:1.00,grip:1.00,nitro:1.02,charge:1.01},
  'UR-X07':{label:'파워 GT',description:'높은 토크와 속도 유지에 강하지만 코너는 묵직함.',maxSpeed:1.0175,acceleration:1.0175,handling:.98,drift:.98,braking:1.02,grip:.99,nitro:1.025,charge:.98},
  'UR-X08':{label:'경량 코너링',description:'가벼운 반응과 민첩한 방향 전환에 특화.',maxSpeed:1.00,acceleration:1.03,handling:1.07,drift:1.06,braking:1.04,grip:1.08,nitro:1.01,charge:1.04},
  'UR-X09':{label:'엔듀런스',description:'최고속도와 고속 안정성에 강한 장거리 GT.',maxSpeed:1.015,acceleration:.99,handling:.99,drift:.99,braking:1.02,grip:1.00,nitro:1.02,charge:.99},
  'UR-X10':{label:'테크 밸런스',description:'높은 니트로 효율과 균형 잡힌 전체 성능.',maxSpeed:1.01,acceleration:1.00,handling:1.01,drift:1.01,braking:1.00,grip:1.02,nitro:1.02,charge:1.02},
  'UR-X11':{label:'출발 가속',description:'출발 직후 3초 동안 런치 컨트롤이 작동.',maxSpeed:1.015,acceleration:1.035,handling:.99,drift:1.00,braking:1.00,grip:.99,nitro:1.00,charge:1.00,special:'street-falcon'},
  'UR-X12':{label:'코너링 특화',description:'접지력과 조향 반응이 뛰어나며 직선 최고속도는 낮음.',maxSpeed:.99,acceleration:.99,handling:1.04,drift:1.03,braking:1.03,grip:1.04,nitro:.99,charge:1.02,special:'corner-phantom'},
  'UR-X13':{label:'드리프트 특화',description:'드리프트 게이지 충전 15%와 드리프트 중 속도 유지, 종료 후 안정성 향상.',maxSpeed:.9975,acceleration:.9975,handling:1.015,drift:1.025,braking:1.00,grip:1.01,nitro:1.00,charge:1.00,special:'drift-viper'},
  'UR-X14':{label:'크루즈 터보',description:'일정 시간 직선 주행을 유지하면 터보가 자동 발동.',maxSpeed:1.01,acceleration:1.01,handling:1.00,drift:1.00,braking:1.00,grip:1.00,nitro:1.02,charge:1.00,special:'turbo-lynx'},
  'UR-X15':{label:'최고속도 특화',description:'높은 최고속도와 낮은 항력, 출발 가속은 다소 약함.',maxSpeed:.995,acceleration:.98,handling:.99,drift:.98,braking:.99,grip:1.00,nitro:1.02,charge:.99,special:'aero-specter'},
  'UR-X16':{label:'니트로 효율',description:'니트로 소모가 적고 사용 중 가속 보너스.',maxSpeed:1.01,acceleration:1.03,handling:1.02,drift:1.01,braking:1.02,grip:1.01,nitro:1.08,charge:1.03,special:'nitro-reaper'},
  'UR-X17':{label:'밸런스 프리미엄',description:'균형 잡힌 성능과 드리프트 종료 후 빠른 가속 회복.',maxSpeed:1.0075,acceleration:1.0175,handling:1.0275,drift:1.0275,braking:1.025,grip:1.0275,nitro:1.0275,charge:1.0275,special:'phantom-rx'},
  'UR-X18':{label:'고속 토크',description:'고속 구간에서 더 강한 가속과 최고속도.',maxSpeed:1.0025,acceleration:1.0125,handling:.955,drift:.965,braking:1.00,grip:.965,nitro:1.015,charge:.98,special:'thunder-gt'},
  'UR-X19':{label:'드리프트 오버런',description:'드리프트 충전과 종료 후 가속 보너스, 최고속도는 평균.',maxSpeed:1.01,acceleration:1.01,handling:1.02,drift:1.04,braking:1.02,grip:1.01,nitro:1.02,charge:1.00,special:'inferno-x'},
  'UR-X20':{label:'최상위 종합',description:'모든 영역에서 소폭 강하지만 한 분야의 극단적 우위는 없음.',maxSpeed:1.00,acceleration:1.00,handling:1.02,drift:1.02,braking:1.02,grip:1.02,nitro:1.02,charge:1.00,special:'phantom-overlord'}
});

export function playerSpecial(style: VehicleDefinition){return CAR_PROFILES[style.id]?.special||style.specialAbility?.id||''}

export function performanceFor(style: VehicleDefinition): VehiclePerformance{const p=CAR_PROFILES[style.id]||CAR_PROFILES['UR-X01'];return {maxSpeed:BASE_PERFORMANCE.maxSpeed*p.maxSpeed,acceleration:BASE_PERFORMANCE.acceleration*p.acceleration,braking:BASE_PERFORMANCE.braking*p.braking,handling:BASE_PERFORMANCE.handling*p.handling,driftHandling:BASE_PERFORMANCE.driftHandling*p.drift,nitroPower:BASE_PERFORMANCE.nitroPower*p.nitro,nitroAcceleration:BASE_PERFORMANCE.nitroAcceleration*p.nitro,offRoadSpeedLoss:BASE_PERFORMANCE.offRoadSpeedLoss,driftSpeedLoss:BASE_PERFORMANCE.driftSpeedLoss/p.grip,driftChargeRate:BASE_PERFORMANCE.driftChargeRate*p.charge,grip:p.grip,special:p.special||''};}

/**
 * 2.2.4 realistic rally proportions: CarData `width` is a design value; the rendered body is
 * `width * BODY_WIDTH_SCALE` wide. The old body was ~1.6x longer than wide (a real rally car is
 * ~2.2x). The collision envelope uses the same scaled width so the model and the hit box always match.
 * Stats, prices and racerCollisionMass (handling weight) still use the unscaled CarData values.
 */
export const BODY_WIDTH_SCALE = 0.76;
export function bodyWidthFor(width: number): number{return width*BODY_WIDTH_SCALE;}
/** Wheel positions as a share of CarData length (2.2.4: longer wheelbase, shorter overhangs). */
export const WHEELBASE_FRONT = 0.40, WHEELBASE_REAR = 0.41;
/** Greenhouse length multiplier: the old cabin covered ~22% of the body length (real cars ~40%). Visual only. */
export const CABIN_LENGTH_SCALE = 1.42;

export function vehicleEnvelope(style: Pick<VehicleDefinition, 'width' | 'length'>,yawError=0): VehicleEnvelope{const halfWidth=bodyWidthFor(style.width)*.56+.24,halfLength=style.length*.88+.42,c=Math.abs(Math.cos(yawError)),s=Math.abs(Math.sin(yawError));return {halfWidth:halfWidth*c+halfLength*s,halfLength:halfLength*c+halfWidth*s};}

export interface VehicleEnvelope { readonly halfWidth: number; readonly halfLength: number; }
