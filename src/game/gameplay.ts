import type { BilingualText, SurfaceType, WeatherMode } from './types';

export type RestPointId =
  | 'village_arch'
  | 'chit_landing'
  | 'mid_steps_katti'
  | 'trek_ridge_rest'
  | 'maha_guard_niche'
  | 'gangasagar_ghat';

export type CollectibleId =
  | 'hon_village'
  | 'seal_chit'
  | 'tamrapatra_trek'
  | 'hon_maha'
  | 'coin_gangasagar'
  | 'seal_raj_sabha'
  | 'coin_bazaar'
  | 'tamrapatra_jagdishwar';

export type InfoBoardId =
  | 'board_village'
  | 'board_steps'
  | 'board_trek'
  | 'board_maha'
  | 'board_coronation'
  | 'board_hirkani';

export interface RestPointDef {
  id: RestPointId;
  x: number;
  z: number;
  radius: number;
  hasWaterRefill: boolean;
  name: BilingualText;
}

export interface CollectibleDef {
  id: CollectibleId;
  kind: 'hon' | 'seal' | 'tamrapatra';
  x: number;
  z: number;
  elevationYOffset: number;
  title: BilingualText;
  story: BilingualText;
}

export interface InfoBoardDef {
  id: InfoBoardId;
  x: number;
  z: number;
  rotY: number;
  era: BilingualText;
  title: BilingualText;
  body: BilingualText;
  fact: BilingualText;
}

/** Authentic resting spots (katti benches, shaded arches, and lake ghats) along the ascent & plateau */
export const REST_POINTS: RestPointDef[] = [
  {
    id: 'village_arch',
    x: -20,
    z: 146,
    radius: 6.5,
    hasWaterRefill: true,
    name: { en: 'Village Well & Shade', mr: 'गावातील विहीर व सावली' },
  },
  {
    id: 'chit_landing',
    x: -21,
    z: 102,
    radius: 5.5,
    hasWaterRefill: false,
    name: { en: 'Chit Darwaja Landing', mr: 'चित्त दरवाजा विश्रांतीस्थळ' },
  },
  {
    id: 'mid_steps_katti',
    x: -22,
    z: 83,
    radius: 5.5,
    hasWaterRefill: false,
    name: { en: 'Upper Steps Katti', mr: 'वरच्या पायऱ्यांचा कट्टा' },
  },
  {
    id: 'trek_ridge_rest',
    x: 4,
    z: 106,
    radius: 6.0,
    hasWaterRefill: false,
    name: { en: 'Paywat Ridge Shade', mr: 'पायवाट माथ्यावरील विसावा' },
  },
  {
    id: 'maha_guard_niche',
    x: -20,
    z: 62,
    radius: 6.0,
    hasWaterRefill: false,
    name: { en: 'Maha Darwaja Devdi', mr: 'महादरवाजा पहारेकरी देवडी' },
  },
  {
    id: 'gangasagar_ghat',
    x: -10,
    z: -4,
    radius: 14.0,
    hasWaterRefill: true,
    name: { en: 'Gangasagar Lake Ghat', mr: 'गंगासागर तलाव घाट' },
  },
];

/** 8 historic Swarajya relics (gold Hon coins, royal seals & copper-plate inscriptions) */
export const COLLECTIBLES: CollectibleDef[] = [
  {
    id: 'hon_village',
    kind: 'hon',
    x: -17,
    z: 138,
    elevationYOffset: 1.05,
    title: { en: 'Gold Hon Coin', mr: 'सोन्याचा होन' },
    story: {
      en: 'Struck during Chhatrapati Shivaji Maharaj’s coronation in 1674, the gold Hon inscribed with “Shri Raja Shiv” symbolized Swarajya’s economic sovereignty.',
      mr: '१६७४ च्या राज्याभिषेकाच्या वेळी पाडलेला “श्री राजा शिव” मुद्रा असलेला सुवर्ण होन हा स्वराज्याच्या आर्थिक स्वातंत्र्याचे प्रतीक होता.',
    },
  },
  {
    id: 'seal_chit',
    kind: 'seal',
    x: -25,
    z: 98,
    elevationYOffset: 1.1,
    title: { en: 'Maratha Gate Seal', mr: 'गड प्रवेश मुद्रा' },
    story: {
      en: 'Wax-stamped copper tokens checked at Chit Darwaja ensured only authorized messengers, traders, and garrison troops climbed higher toward Maha Darwaja.',
      mr: 'चित्त दरवाज्यावर तपासली जाणारी तांब्याची मुद्रा केवळ अधिकृत दूत, व्यापारी आणि मावळ्यांनाच महादरवाज्याकडे जाण्यास परवानगी देत असे.',
    },
  },
  {
    id: 'tamrapatra_trek',
    kind: 'tamrapatra',
    x: 6,
    z: 96,
    elevationYOffset: 1.15,
    title: { en: 'Trail Copper Scroll', mr: 'पायवाट ताम्रपत्र' },
    story: {
      en: 'Scout reports carried along the eastern forest Paywat allowed swift warnings across the Sahyadri valley below Raigad.',
      mr: 'पूर्वेकडील जंगलातील पायवाटेने पाठवलेले गुप्तहेरांचे संदेश सह्याद्रीच्या दऱ्याखोऱ्यांतून रायगडावर तात्काळ पोहोचवले जात.',
    },
  },
  {
    id: 'hon_maha',
    kind: 'hon',
    x: -24,
    z: 74,
    elevationYOffset: 1.1,
    title: { en: 'Coronation Hon', mr: 'राज्याभिषेक होन' },
    story: {
      en: 'Royal gold coins were showered at Maha Darwaja during the 1674 Rajyabhishek celebrations welcoming envoys from across Bharat.',
      mr: '१६७४ च्या शिवराज्याभिषेकात देशविदेशातील राजदूतांच्या स्वागतावेळी महादरवाज्यावर सुवर्ण होन अर्पण केले गेले.',
    },
  },
  {
    id: 'coin_gangasagar',
    kind: 'hon',
    x: -4,
    z: 2,
    elevationYOffset: 1.1,
    title: { en: 'Gangasagar Offering Coin', mr: 'गंगासागर अर्पण नाणे' },
    story: {
      en: 'Sacred waters from the Ganga and seven holy rivers were poured into Gangasagar Lake during Shivaji Maharaj’s coronation ritual.',
      mr: 'शिवराज्याभिषेकासाठी गंगा व सात पवित्र नद्यांचे जल आणून या गंगासागर तलावात अर्पण करण्यात आले होते.',
    },
  },
  {
    id: 'seal_raj_sabha',
    kind: 'seal',
    x: 16,
    z: 0,
    elevationYOffset: 1.15,
    title: { en: 'Rajmudra Replica Seal', mr: 'राजमुद्रा प्रतिकृती' },
    story: {
      en: '“Pratipachchandralekheva...” — growing like the first crescent moon, the royal Sanskrit seal affirmed Shivaji Maharaj’s rule for the welfare of all people.',
      mr: '“प्रतिपच्चंद्रलेखेव वर्धिष्णुर्विश्ववंदिता...” ही संस्कृत राजमुद्रा लोककल्याणासाठीच्या स्वराज्याचा उद्घोष करते.',
    },
  },
  {
    id: 'coin_bazaar',
    kind: 'hon',
    x: 16,
    z: -38,
    elevationYOffset: 1.1,
    title: { en: 'Bazaar Peth Trade Coin', mr: 'बाजारपेठेतील शिवराई' },
    story: {
      en: 'The twin stone rows of Bazaar Peth bustled with horse-mounted shoppers trading spices, cloth, and fine metalwork without dismounting.',
      mr: 'घोड्यावर बसूनही खरेदी करता येईल इतक्या उंच ओट्यांच्या या बाजारपेठेत मसाले, वस्त्रे व धातूंच्या वस्तूंचा व्यापार होत असे.',
    },
  },
  {
    id: 'tamrapatra_jagdishwar',
    kind: 'tamrapatra',
    x: 56,
    z: -24,
    elevationYOffset: 1.1,
    title: { en: 'Hiroji Inscription Plate', mr: 'हिरोजी इंदुलकर शिलालेख' },
    story: {
      en: 'At Jagdishwar Temple’s steps, chief architect Hiroji Indulkar asked for no riches—only the words “Seveche thayi tatpar Hiroji Indulkar” trodden by devotees.',
      mr: 'जगदीश्वर मंदिराच्या पायरीवर वास्तुविशारद हिरोजी इंदुलकरांनी कोणतेही धन न मागता “सेवेचे ठायी तत्पर हिरोजी इंदुलकर” असा नम्र शिलालेख कोरला.',
    },
  },
];

/** 6 historical wooden/basalt info boards positioned cleanly along walkways & viewpoints */
export const INFO_BOARDS: InfoBoardDef[] = [
  {
    id: 'board_village',
    x: -20.0,
    z: 150.2,
    rotY: -0.42,
    era: { en: 'Base Foothill · 350m', mr: 'पायथ्याचे गाव · ३५० मी' },
    title: { en: 'Raigad: Capital of Swarajya', mr: 'रायगड: हिंदवी स्वराज्याची राजधानी' },
    body: {
      en: 'In 1656, Chhatrapati Shivaji Maharaj won the towering hill fortress then known as Rairi. Recognizing its sheer basalt cliffs and commanding view across the Konkan, he commissioned Hiroji Indulkar to transform it into Raigad — the capital of Hindavi Swarajya.',
      mr: '१६५६ मध्ये छत्रपती शिवाजी महाराजांनी ‘रायरी’ हा दुर्दम्य डोंगरी किल्ला जिंकला. कोकणावर लक्ष ठेवणारे त्याचे अभेद्य कडे पाहून हिरोजी इंदुलकरांच्या देखरेखीखाली त्याला ‘रायगड’ हे स्वराज्याचे राजधानीचे रूप दिले गेले.',
    },
    fact: {
      en: 'From this road touch at 350m elevation, climbers choose either the historic stone stairway or the forested Paywat trekking ridge.',
      mr: '३५० मीटर उंचीवरील या रस्ता टचपासून ऐतिहासिक दगडी पायऱ्या किंवा जंगलातील पायवाट असे दोन मार्ग वर जातात.',
    },
  },
  {
    id: 'board_steps',
    x: -20.5,
    z: 112,
    rotY: -0.5,
    era: { en: 'Historic Stairway · 1,737 Steps', mr: 'ऐतिहासिक पायऱ्या · १,७३७ पायऱ्या' },
    title: { en: 'Engineering the Great Ascent', mr: 'चढणीचे अद्भुत स्थापत्य' },
    body: {
      en: 'Cut directly along the steep Sahyadri spur, the stone steps wind past Chit Darwaja to Maha Darwaja. Guard parapets, resting landings, and blind turns neutralized battering rams and forced attackers to climb slowly under arrow fire.',
      mr: 'सह्याद्रीच्या उभ्या कड्यावर कोरलेल्या या पायऱ्या चित्त दरवाजातून महादरवाज्यापर्यंत वळण घेत जातात. उंच तटबंदी, विश्रांतीचे कट्टे आणि वळणामुळे शत्रूला वेग घेणे अशक्य होते.',
    },
    fact: {
      en: 'Rest on stone landings or sip water (B) while climbing — steep sections quickly tire unprepared trekkers.',
      mr: 'खड्या चढणावर पायऱ्यांच्या कट्ट्यावर विश्रांती घ्या किंवा पाणी प्या (B).',
    },
  },
  {
    id: 'board_trek',
    x: 4.5,
    z: 112,
    rotY: 0.4,
    era: { en: 'Eastern Paywat Ridge', mr: 'पूर्वेकडील पायवाट मार्ग' },
    title: { en: 'The Sahyadri Monsoon Trail', mr: 'सह्याद्रीची पावसाळी पायवाट' },
    body: {
      en: 'During heavy Konkan monsoons, this natural earth-and-basalt ridge path turns slick with mountain mist and roaring cliff waterfalls. Generations of Mavala soldiers traversed these slopes swiftly carrying supplies and dispatches.',
      mr: 'मुसळधार कोकण पावसाळ्यात ही नैसर्गिक पायवाट धुके आणि कोसळणाऱ्या धबधब्यांनी न्हाऊन निघते. मावळे सैनिक या मार्गावरून वेगाने रसद व संदेश पोहोचवत.',
    },
    fact: {
      en: 'Switch weather to Monsoon Rain in Settings or Photo Mode to witness thunder, wet basalt sheen, and cliff waterfalls.',
      mr: 'मेघगर्जना, ओला काळा पाषाण आणि धबधबे पाहण्यासाठी सेटिंग्जमधून ‘पावसाळी सरी’ निवडा.',
    },
  },
  {
    id: 'board_maha',
    x: -18.5,
    z: 75,
    rotY: -0.45,
    era: { en: 'Maha Darwaja · 748m', mr: 'महादरवाजा · ७४८ मी' },
    title: { en: 'Sharabha Crest & Iron Doors', mr: 'शरभ शिल्प व लोखंडी खिळ्यांचे दरवाजे' },
    body: {
      en: 'Maha Darwaja’s twin 70-foot battered basalt bastions conceal a deep arched recess decorated with lotus medallions and twin Sharabha reliefs — mythical lion-eagles holding elephants, signifying strength beyond imperial rivals.',
      mr: 'सुमारे ७० फूट उंचीच्या दोन बुरुजांमध्ये महादरवाज्याची कमान लपलेली आहे. त्यावर कमळ फुले आणि चारही बाजूंनी हत्ती पेलणाऱ्या ‘शरभ’ शिल्पांचे कोरीव काम स्वराज्याचे सामर्थ्य दर्शवते.',
    },
    fact: {
      en: 'Press V to switch to First-Person View and look straight up to admire the carved Sharabha reliefs and kangura cresting.',
      mr: 'शरभ शिल्पे व कंगोरे जवळून वर पाहण्यासाठी V दाबून फर्स्ट-पर्सन कॅमेरा सुरू करा.',
    },
  },
  {
    id: 'board_coronation',
    x: 4,
    z: 10,
    rotY: -0.2,
    era: { en: '6 June 1674 · Raj Sabha', mr: '६ जून १६७४ · राजसभा' },
    title: { en: 'The Royal Coronation', mr: 'शिवराज्याभिषेक सोहळा' },
    body: {
      en: 'On Jyeshtha Shuddha Trayodashi (6 June 1674), Chhatrapati Shivaji Maharaj ascended the golden throne inside Raigad’s vast Raj Sabha. The acoustic Nagarkhana gallery opposite the throne carried every decree clearly across the court.',
      mr: 'ज्येष्ठ शुद्ध त्रयोदशी, ६ जून १६७४ रोजी रायगडाच्या भव्य राजसभेत छत्रपती शिवाजी महाराजांचा राज्याभिषेक झाला. समोरच्या नगारखान्यातील प्रतिध्वनीमुळे दरबारातील प्रत्येक शब्द स्पष्ट ऐकू येत असे.',
    },
    fact: {
      en: 'More than 50,000 guests gathered on the fort plateau, fed and sheltered across the surrounding royal quarters and Bazaar Peth.',
      mr: 'या ऐतिहासिक सोहळ्यासाठी सुमारे ५०,००० पाहुणे गडावर उपस्थित होते.',
    },
  },
  {
    id: 'board_hirkani',
    x: -54,
    z: 10,
    rotY: 0.5,
    era: { en: 'Western Cliff · Hirkani Buruj', mr: 'पश्चिम कडा · हिरकणी बुरुज' },
    title: { en: 'Legend of Hirkani', mr: 'मातेच्या धैर्याची हिरकणी कथा' },
    body: {
      en: 'When fort gates closed at sunset, a milkmaid named Hirkani climbed down this perilous sheer western cliff in pitch darkness to return to her crying infant below. Honoring her courage, Shivaji Maharaj fortified the cliff and named this bastion Hirkani Buruj.',
      mr: 'सूर्यास्तानंतर गडाचे दरवाजे बंद झाल्यावर आपल्या तान्हुल्यासाठी हिरकणी या गवळणीने अंधारात या अभेद्य पश्चिम कड्यावरून उतरून जाण्याचे धाडस केले. तिच्या धैर्याचा सन्मान म्हणून महाराजांनी येथे ‘हिरकणी बुरुज’ बांधला.',
    },
    fact: {
      en: 'During the monsoon season, heavy waterfall cascades spill right down the sheer cliffs beside this bastion.',
      mr: 'पावसाळ्यात या बुरुजाजवळील उभ्या कड्यावरून मोठे धबधबे कोसळतात.',
    },
  },
];

export interface StaminaStepInput {
  stamina: number;
  hydrationBoostTimer: number;
  isMoving: boolean;
  isRunning: boolean;
  isClimbing: boolean;
  isCrouching: boolean;
  isAtRestPoint: boolean;
  dt: number;
}

export interface StaminaStepResult {
  stamina: number;
  hydrationBoostTimer: number;
  exhausted: boolean;
  canRun: boolean;
}

/** Pure stamina & hydration recovery solver (unit-tested with node:test) */
export function updateStaminaState(input: StaminaStepInput): StaminaStepResult {
  const dt = Math.max(0, Math.min(input.dt, 0.25));
  let boost = Math.max(0, input.hydrationBoostTimer - dt);
  let s = input.stamina;

  const isExerting = input.isMoving && (input.isRunning || input.isClimbing);
  if (isExerting) {
    let drain = 0;
    if (input.isRunning) drain += input.isClimbing ? 18.5 : 12.0;
    else if (input.isClimbing) drain += 5.8;
    // Hydration sip slightly slows climbing fatigue
    if (boost > 0) drain *= 0.65;
    s -= drain * dt;
  } else {
    let recover = input.isMoving ? 6.5 : 14.5;
    if (input.isCrouching && !input.isMoving) recover += 7.0;
    if (input.isAtRestPoint) recover += 24.0;
    if (boost > 0) recover *= 1.45;
    s += recover * dt;
  }

  s = Math.max(0, Math.min(100, s));
  const exhausted = s <= 4;
  return {
    stamina: s,
    hydrationBoostTimer: boost,
    exhausted,
    canRun: s > 6,
  };
}

/** Determine footstep sound material from terrain surface & weather */
export function resolveSurfaceType(
  onStairs: boolean,
  pathFactor: number,
  weather: WeatherMode,
  distToWaterEdge: number,
): SurfaceType {
  if (weather === 'monsoon' || distToWaterEdge < 2.2) return 'wet';
  if (onStairs || pathFactor > 0.35) return 'stone';
  return 'mud';
}

export function findNearestRestPoint(x: number, z: number): RestPointDef | null {
  let best: RestPointDef | null = null;
  let bestD = Infinity;
  for (let i = 0; i < REST_POINTS.length; i++) {
    const r = REST_POINTS[i];
    const d = Math.hypot(x - r.x, z - r.z);
    if (d <= r.radius && d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

export function findNearestInfoBoard(x: number, z: number, maxDist = 4.6): InfoBoardDef | null {
  let best: InfoBoardDef | null = null;
  let bestD = Infinity;
  for (let i = 0; i < INFO_BOARDS.length; i++) {
    const b = INFO_BOARDS[i];
    const d = Math.hypot(x - b.x, z - b.z);
    if (d <= maxDist && d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

export function findCollectiblePickup(
  x: number,
  z: number,
  collected: Set<CollectibleId>,
  pickupRadius = 2.9,
): CollectibleDef | null {
  for (let i = 0; i < COLLECTIBLES.length; i++) {
    const c = COLLECTIBLES[i];
    if (collected.has(c.id)) continue;
    if (Math.hypot(x - c.x, z - c.z) <= pickupRadius) {
      return c;
    }
  }
  return null;
}
