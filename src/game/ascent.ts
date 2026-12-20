import type { AscentRouteId, BilingualText } from './types';

export interface RouteWaypoint {
  x: number;
  z: number;
  /** Real-world cumulative trail distance (meters) from Raigad Village Road Touch */
  distM: number;
  /** Documented real-world elevation (meters above sea level) */
  elevM: number;
  /** Approximate cumulative stone step count (0 for trek route) */
  stepCount: number;
}

export interface RouteStage {
  id: string;
  title: BilingualText;
  startLabel: BilingualText;
  endLabel: BilingualText;
  startDistM: number;
  endDistM: number;
  startElevM: number;
  endElevM: number;
  startStep: number;
  endStep: number;
  gradePct: number;
  difficulty: 'easy' | 'moderate' | 'steep';
  surface: BilingualText;
  notes: BilingualText;
}

export interface AscentRouteData {
  id: AscentRouteId;
  name: BilingualText;
  shortName: BilingualText;
  subtitle: BilingualText;
  startPoint: BilingualText;
  endPoint: BilingualText;
  totalSteps: number;
  totalDistanceM: number;
  startElevM: number;
  endElevM: number;
  elevationGainM: number;
  avgGradePct: number;
  maxGradePct: number;
  estMinutesMin: number;
  estMinutesMax: number;
  difficultyLabel: BilingualText;
  summary: BilingualText;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  waypoints: RouteWaypoint[];
  stages: RouteStage[];
}

export interface AscentProgress {
  routeId: AscentRouteId;
  progressPct: number; // 0..100
  currentStep: number;
  totalSteps: number;
  distanceM: number;
  totalDistanceM: number;
  elevationM: number;
  gradePct: number;
  stageIndex: number;
  stage: RouteStage;
  distanceToRouteM: number;
  reachedMahaDarwaja: boolean;
}

/**
 * Single source of truth for the two authentic Raigad Fort ascent routes
 * starting down at the Raigad Village / Pachad Road Touch (350m) and
 * climbing all the way to Maha Darwaja (748m).
 */
export const STEPS_ROUTE_WAYPOINTS: RouteWaypoint[] = [
  { x: -24, z: 152, distM: 0, elevM: 350, stepCount: 0 },
  { x: -24, z: 138, distM: 120, elevM: 372, stepCount: 110 },
  { x: -24, z: 120, distM: 290, elevM: 408, stepCount: 280 },
  { x: -24, z: 96, distM: 520, elevM: 448, stepCount: 520 }, // Chit Darwaja
  { x: -23, z: 82, distM: 840, elevM: 590, stepCount: 980 }, // Mid-ridge zigzag flights
  { x: -22, z: 68, distM: 1150, elevM: 748, stepCount: 1450 }, // Maha Darwaja
];

export const TREK_ROUTE_WAYPOINTS: RouteWaypoint[] = [
  { x: -24, z: 152, distM: 0, elevM: 350, stepCount: 0 },
  { x: -24, z: 138, distM: 120, elevM: 372, stepCount: 0 }, // Shared village trailhead fork
  { x: -8, z: 132, distM: 310, elevM: 404, stepCount: 0 }, // Mango & teak grove entry
  { x: 10, z: 118, distM: 540, elevM: 465, stepCount: 0 }, // Lower eastern switchback
  { x: 2, z: 103, distM: 760, elevM: 538, stepCount: 0 }, // Forest rock bend
  { x: 14, z: 89, distM: 1010, elevM: 625, stepCount: 0 }, // Basalt shoulder scramble
  { x: 0, z: 79, distM: 1220, elevM: 702, stepCount: 0 }, // Exposed cliffside traverse
  { x: -22, z: 72, distM: 1380, elevM: 748, stepCount: 0 }, // Merges below Maha Darwaja
];

export const ASCENT_ROUTES: Record<AscentRouteId, AscentRouteData> = {
  steps: {
    id: 'steps',
    name: { en: 'Stone Steps Ascent (Paayri Marg)', mr: 'पायरी मार्ग (दगडी पायऱ्या)' },
    shortName: { en: 'Stone Steps', mr: 'दगडी पायऱ्या' },
    subtitle: {
      en: 'Historic carved basalt stairway from Raigad Village through Chit Darwaja',
      mr: 'रायगड गावापासून चित दरवाजामार्गे जाणारा ऐतिहासिक दगडी पायऱ्यांचा मार्ग',
    },
    startPoint: { en: 'Raigad Village · Road Touch (350m)', mr: 'रायगड गाव · रस्ता टच (३५० मी)' },
    endPoint: { en: 'Maha Darwaja (748m)', mr: 'महादरवाजा (७४८ मी)' },
    totalSteps: 1450,
    totalDistanceM: 1150,
    startElevM: 350,
    endElevM: 748,
    elevationGainM: 398,
    avgGradePct: 35,
    maxGradePct: 48,
    estMinutesMin: 55,
    estMinutesMax: 75,
    difficultyLabel: { en: 'Moderate · Structured Climb', mr: 'मध्यम · नियमित पायऱ्यांचा मार्ग' },
    summary: {
      en: 'Follows the centuries-old dressed basalt staircase with 6 resting landings (katti), low parapet edges, and Chit Darwaja midway before arriving directly beneath the twin bastions of Maha Darwaja. Note: continuing above Maha Darwaja into the citadel brings the total traditional climb to ~1,737 steps.',
      mr: 'रायगड गावच्या रस्त्यावरून सुरू होणारा हा पारंपरिक मार्ग ६ विश्रांती टप्प्यांमधून (कट्टे) आणि चित दरवाजातून थेट महादरवाजापर्यंत जातो. टीप: महादरवाजाच्या पुढे गडमाथ्यापर्यंत एकूण पारंपरिक चढण सुमारे १,७३७ पायऱ्यांची मानली जाते.',
    },
    spawnX: -24,
    spawnZ: 152,
    spawnYaw: 0,
    waypoints: STEPS_ROUTE_WAYPOINTS,
    stages: [
      {
        id: 'steps_village',
        title: { en: 'Road Touch to Village Fork', mr: 'रस्ता टच ते गाव फाटा' },
        startLabel: { en: 'Road Touch', mr: 'रस्ता टच' },
        endLabel: { en: 'Trailhead Arch', mr: 'प्रारंभ कमान' },
        startDistM: 0,
        endDistM: 120,
        startElevM: 350,
        endElevM: 372,
        startStep: 1,
        endStep: 110,
        gradePct: 18,
        difficulty: 'easy',
        surface: { en: 'Village stone approach & wide paving', mr: 'गावातील रुंद दगडी मार्ग' },
        notes: {
          en: 'Warm-up approach past traditional Pachad/Raigad village homes, shade trees, and the drinking-water well.',
          mr: 'रायगड गावातील कौलारू घरे, विहीर आणि सावलीच्या झाडांजवळून सुरू होणारा सोपा पहिला टप्पा.',
        },
      },
      {
        id: 'steps_foothill',
        title: { en: 'Foothill Terraced Flights', mr: 'पायथ्याचे पायऱ्यांचे टप्पे' },
        startLabel: { en: 'Trailhead Arch', mr: 'प्रारंभ कमान' },
        endLabel: { en: 'Lower Rest Landing', mr: 'खालचा विश्रांती कट्टा' },
        startDistM: 120,
        endDistM: 290,
        startElevM: 372,
        endElevM: 408,
        startStep: 111,
        endStep: 280,
        gradePct: 22,
        difficulty: 'easy',
        surface: { en: 'Wide low-riser basalt treads (18–20 cm)', mr: 'रुंद व कमी उंचीच्या काळ्या दगडांच्या पायऱ्या' },
        notes: {
          en: 'Consistent rhythm with shade canopy and stone parapet seating benches on the first rest platform.',
          mr: 'सुरुवातीच्या विश्रांती कट्ट्यासह लयबद्ध चढण आणि सावलीचा मार्ग.',
        },
      },
      {
        id: 'steps_chit',
        title: { en: 'Chit Darwaja Approach', mr: 'चित दरवाजा चढण' },
        startLabel: { en: 'Lower Rest Landing', mr: 'खालचा विश्रांती कट्टा' },
        endLabel: { en: 'Chit Darwaja', mr: 'चित दरवाजा' },
        startDistM: 290,
        endDistM: 520,
        startElevM: 408,
        endElevM: 448,
        startStep: 281,
        endStep: 520,
        gradePct: 26,
        difficulty: 'moderate',
        surface: { en: 'Dressed basalt stairs & fortified threshold', mr: 'घडीव दगडी पायऱ्या व संरक्षक प्रवेशद्वार' },
        notes: {
          en: 'Historic lower gateway guarding the hill spur. Ideal spot to pause, check water, and gaze back over Raigad Village.',
          mr: 'डोंगरपायथ्यावरील पहिले ऐतिहासिक प्रवेशद्वार; येथून गावाचे व दरीचे विहंगम दृश्य दिसते.',
        },
      },
      {
        id: 'steps_midridge',
        title: { en: 'Mid-Ridge Parapet Flights', mr: 'मधल्या कड्यावरील पायऱ्या' },
        startLabel: { en: 'Chit Darwaja', mr: 'चित दरवाजा' },
        endLabel: { en: 'Mid-Ridge Overlook', mr: 'मध्यम कडा निरीक्षण कट्टा' },
        startDistM: 520,
        endDistM: 840,
        startElevM: 448,
        endElevM: 590,
        startStep: 521,
        endStep: 980,
        gradePct: 44,
        difficulty: 'steep',
        surface: { en: 'Steep cut-stone steps with side parapet', mr: 'खड्या कातळात कोरलेल्या पायऱ्या व संरक्षक कठडा' },
        notes: {
          en: 'Steepest sustained stair pitch of the climb. Take shorter pauses at the lantern-lit stone landings.',
          mr: 'या मार्गातील सर्वात खडा टप्पा; विश्रांती कट्ट्यांवर थांबून सावकाश चढावे.',
        },
      },
      {
        id: 'steps_upper',
        title: { en: 'Maha Darwaja Final Ascent', mr: 'महादरवाजा अंतिम चढण' },
        startLabel: { en: 'Mid-Ridge Overlook', mr: 'मध्यम कडा निरीक्षण कट्टा' },
        endLabel: { en: 'Maha Darwaja', mr: 'महादरवाजा' },
        startDistM: 840,
        endDistM: 1150,
        startElevM: 590,
        endElevM: 748,
        startStep: 981,
        endStep: 1450,
        gradePct: 48,
        difficulty: 'steep',
        surface: { en: 'Fortified twin-bastion stairway', mr: 'भव्य बुरुजांच्या छायेतील दगडी पायऱ्या' },
        notes: {
          en: 'Monumental approach directly under the twin curved towers of Maha Darwaja and the fluttering Bhagwa Dhwaj.',
          mr: 'भगव्या ध्वजाखालील महादरवाजाच्या दोन्ही प्रचंड बुरुजांसमोर पोहोचणारा अंतिम टप्पा.',
        },
      },
    ],
  },
  trek: {
    id: 'trek',
    name: { en: 'Village Trekking Trail (Paywat)', mr: 'ट्रेकिंग पायवाट (डोंगरी मार्ग)' },
    shortName: { en: 'Trekking Trail', mr: 'ट्रेकिंग मार्ग' },
    subtitle: {
      en: 'Natural forest switchback & basalt ridge scramble starting from Raigad Village',
      mr: 'रायगड गावातूनच सुरू होणारी नैसर्गिक जंगली व खडकाळ डोंगरी पायवाट',
    },
    startPoint: { en: 'Raigad Village · Road Touch (350m)', mr: 'रायगड गाव · रस्ता टच (३५० मी)' },
    endPoint: { en: 'Maha Darwaja Junction (748m)', mr: 'महादरवाजा संगम (७४८ मी)' },
    totalSteps: 0,
    totalDistanceM: 1380,
    startElevM: 350,
    endElevM: 748,
    elevationGainM: 398,
    avgGradePct: 29,
    maxGradePct: 42,
    estMinutesMin: 70,
    estMinutesMax: 95,
    difficultyLabel: { en: 'Challenging · Natural Terrain', mr: 'आव्हानात्मक · नैसर्गिक ट्रेक' },
    summary: {
      en: 'Branches east right at the Raigad Village trailhead arch. Winds through monsoon teak groves, stacked stone cairns, loose basalt scree switchbacks, and a breezy ridge shoulder before rejoining the main rampart beneath Maha Darwaja.',
      mr: 'रायगड गावातील प्रारंभ कमानीजवळूनच पूर्वेकडे वळणारा हा ट्रेकिंग मार्ग सागवानाच्या जंगलातून, दगडांच्या दिशादर्शक खुणांवरून (कॅर्न्स) आणि खडकाळ वळणांवरून थेट महादरवाजाच्या पायथ्याशी मिळतो.',
    },
    spawnX: -24,
    spawnZ: 152,
    spawnYaw: 0,
    waypoints: TREK_ROUTE_WAYPOINTS,
    stages: [
      {
        id: 'trek_fork',
        title: { en: 'Road Touch to Village Fork', mr: 'रस्ता टच ते गाव फाटा' },
        startLabel: { en: 'Road Touch', mr: 'रस्ता टच' },
        endLabel: { en: 'East Trail Signpost', mr: 'पूर्व ट्रेक दिशाफलक' },
        startDistM: 0,
        endDistM: 120,
        startElevM: 350,
        endElevM: 372,
        startStep: 0,
        endStep: 0,
        gradePct: 18,
        difficulty: 'easy',
        surface: { en: 'Shared village stone lane', mr: 'गावातील सामायिक दगडी रस्ता' },
        notes: {
          en: 'Starts at the exact same Raigad Village road-head before turning right onto the dirt trekking track.',
          mr: 'पायऱ्यांच्या मार्गाप्रमाणेच रायगड गावाच्या रस्त्यापासून सुरू होऊन फाट्यावर उजवीकडे वळतो.',
        },
      },
      {
        id: 'trek_grove',
        title: { en: 'Mango & Teak Grove Trail', mr: 'आंबा व सागवान वनमार्ग' },
        startLabel: { en: 'East Trail Signpost', mr: 'पूर्व ट्रेक दिशाफलक' },
        endLabel: { en: 'East Forest Switchback', mr: 'पूर्व वन वळण' },
        startDistM: 120,
        endDistM: 540,
        startElevM: 372,
        endElevM: 465,
        startStep: 0,
        endStep: 0,
        gradePct: 22,
        difficulty: 'easy',
        surface: { en: 'Packed laterite soil & roots', mr: 'तांबडी माती व झाडांच्या मुळ्यांची पायवाट' },
        notes: {
          en: 'Shaded foothill traverse marked with painted orange-white trail blazes on boulders and wooden posts.',
          mr: 'सावलीचा व थंड हवेचा टप्पा; दगडांवरील नारिंगी-पांढऱ्या खुणांचे अनुसरण करा.',
        },
      },
      {
        id: 'trek_cairn',
        title: { en: 'Forest Rock Bend', mr: 'वन खडक वळण' },
        startLabel: { en: 'East Forest Switchback', mr: 'पूर्व वन वळण' },
        endLabel: { en: 'Basalt Ridge Cairn', mr: 'काळा पाषाण खुणेचा टप्पा' },
        startDistM: 540,
        endDistM: 1010,
        startElevM: 465,
        endElevM: 625,
        startStep: 0,
        endStep: 0,
        gradePct: 34,
        difficulty: 'moderate',
        surface: { en: 'Loose Sahyadri gravel & stepped boulders', mr: 'खडकाळ उतार-चढण व मोठे दगड' },
        notes: {
          en: 'Steadier switchbacks save your knees compared to vertical risers; stay mindful of wet rock during monsoon.',
          mr: 'पायऱ्यांपेक्षा गुडघ्यांवर कमी ताण, पण पावसाळ्यात दगड निसरडे असतात.',
        },
      },
      {
        id: 'trek_shoulder',
        title: { en: 'Windy Valley Shoulder', mr: 'दरीकाठचा वाऱ्याचा टप्पा' },
        startLabel: { en: 'Basalt Ridge Cairn', mr: 'काळा पाषाण खुणेचा टप्पा' },
        endLabel: { en: 'Maha Darwaja Junction', mr: 'महादरवाजा संगम' },
        startDistM: 1010,
        endDistM: 1380,
        startElevM: 625,
        endElevM: 748,
        startStep: 0,
        endStep: 0,
        gradePct: 39,
        difficulty: 'steep',
        surface: { en: 'Natural basalt ledge & cliff traverse', mr: 'नैसर्गिक काळ्या दगडाचा कडा' },
        notes: {
          en: 'Sweeping panoramic views of the Pachad valley below before rejoining the stone stair apron right under Maha Darwaja.',
          mr: 'पाचाड दरीच्या अफाट दृश्यासह थेट महादरवाजाच्या खालील मुख्य मार्गावर संगम होतो.',
        },
      },
    ],
  },
};

export function distanceToPolyline(
  px: number,
  pz: number,
  pts: RouteWaypoint[],
): { dist: number; segIndex: number; t: number } {
  let bestDist = Infinity;
  let bestSeg = 0;
  let bestT = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq < 1e-6 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * abx + (pz - a.z) * abz) / lenSq));
    const cx = a.x + abx * t;
    const cz = a.z + abz * t;
    const d = Math.hypot(px - cx, pz - cz);
    if (d < bestDist) {
      bestDist = d;
      bestSeg = i;
      bestT = t;
    }
  }
  return { dist: bestDist, segIndex: bestSeg, t: bestT };
}

export function detectClosestRoute(px: number, pz: number): AscentRouteId {
  // Below the shared village fork, keep steps default unless clearly east on trek
  const dSteps = distanceToPolyline(px, pz, STEPS_ROUTE_WAYPOINTS).dist;
  const dTrek = distanceToPolyline(px, pz, TREK_ROUTE_WAYPOINTS).dist;
  if (pz < 136 && dTrek + 1.5 < dSteps) return 'trek';
  return 'steps';
}

export function computeAscentProgress(
  px: number,
  pz: number,
  routeId: AscentRouteId,
): AscentProgress {
  const route = ASCENT_ROUTES[routeId];
  const proj = distanceToPolyline(px, pz, route.waypoints);
  const a = route.waypoints[proj.segIndex];
  const b = route.waypoints[proj.segIndex + 1];
  const distM = a.distM + (b.distM - a.distM) * proj.t;
  const elevM = a.elevM + (b.elevM - a.elevM) * proj.t;
  const currentStep = Math.round(a.stepCount + (b.stepCount - a.stepCount) * proj.t);
  const progressPct = Math.max(0, Math.min(100, (distM / route.totalDistanceM) * 100));

  let stageIndex = 0;
  for (let i = 0; i < route.stages.length; i++) {
    if (distM >= route.stages[i].startDistM) {
      stageIndex = i;
    }
  }
  const stage = route.stages[stageIndex];

  return {
    routeId,
    progressPct,
    currentStep,
    totalSteps: route.totalSteps,
    distanceM: Math.round(distM),
    totalDistanceM: route.totalDistanceM,
    elevationM: Math.round(elevM),
    gradePct: stage.gradePct,
    stageIndex,
    stage,
    distanceToRouteM: proj.dist,
    reachedMahaDarwaja: pz <= 72,
  };
}
