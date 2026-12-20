import type { NpcId } from './npcs';
import type { NpcSoundCue } from './npcs';
import type { BilingualText, LandmarkId } from './types';

export type QuestObjective =
  | { kind: 'talk'; targetId: NpcId; label: BilingualText }
  | { kind: 'visit'; targetId: LandmarkId; label: BilingualText };

export interface QuestChapter {
  id: string;
  order: number;
  title: BilingualText;
  summary: BilingualText;
  completionCue: NpcSoundCue;
  objectives: QuestObjective[];
}

/** Five-chapter guided historical pilgrimage across Raigad Fort from road touch to Samadhi */
export const PILGRIMAGE_QUESTS: QuestChapter[] = [
  {
    id: 'quest_village_call',
    order: 1,
    title: { en: 'I. Call of Raigad', mr: '१. रायगडाची हाक' },
    summary: {
      en: 'Begin at the Pachad village base and start your climb past Chit Darwaja.',
      mr: 'पाचाड-रायगड गावातून प्रवास सुरू करून चित दरवाजापर्यंत पोहोचा.',
    },
    completionCue: 'none',
    objectives: [
      {
        kind: 'talk',
        targetId: 'village_elder',
        label: { en: 'Speak with Jiva Nana (Village Elder)', mr: 'जिवा नाना (गावातील ज्येष्ठ) यांच्याशी बोला' },
      },
      {
        kind: 'visit',
        targetId: 'chit_darwaja',
        label: { en: 'Reach Chit Darwaja', mr: 'चित दरवाजापर्यंत पोहोचा' },
      },
    ],
  },
  {
    id: 'quest_gates_citadel',
    order: 2,
    title: { en: 'II. Gates of the Citadel', mr: '२. बालेकिल्ल्याचे दरवाजे' },
    summary: {
      en: 'Conquer Maha Darwaja and climb through the fortified portals to the plateau.',
      mr: 'महादरवाजा व मेणा दरवाजा पार करून पालखी दरवाजा गाठा.',
    },
    completionCue: 'tutari',
    objectives: [
      {
        kind: 'talk',
        targetId: 'maha_captain',
        label: { en: 'Greet Subhedar Baji at Maha Darwaja', mr: 'महादरवाज्यावर सुभेदार बाजींना भेटा' },
      },
      {
        kind: 'visit',
        targetId: 'mena_darwaja',
        label: { en: 'Pass Mena Darwaja', mr: 'मेणा दरवाजा पार करा' },
      },
      {
        kind: 'talk',
        targetId: 'palkhi_guard',
        label: { en: 'Check in at Palkhi Darwaja', mr: 'पालखी दरवाजाच्या द्वारपालांशी बोला' },
      },
    ],
  },
  {
    id: 'quest_royal_court',
    order: 3,
    title: { en: 'III. Court of Swarajya', mr: '३. स्वराज्याचा दरबार' },
    summary: {
      en: 'Honor the Coronation Court, hear the Nagarkhana drums, and walk Rajwada.',
      mr: 'राजसभेला वंदन करा, नगारखान्याचा नगारा ऐका व राणी महाल पहा.',
    },
    completionCue: 'nagara',
    objectives: [
      {
        kind: 'visit',
        targetId: 'raj_sabha',
        label: { en: 'Visit Raj Sabha (Meghadambari)', mr: 'राजसभा (मेघडंबरी) येथे जा' },
      },
      {
        kind: 'talk',
        targetId: 'nagarkhana_drummer',
        label: { en: 'Meet Ustad Shankar at Nagarkhana', mr: 'नगारखान्यात उस्ताद शंकरांना भेटा' },
      },
      {
        kind: 'visit',
        targetId: 'rajwada',
        label: { en: 'Explore Queens Palaces (Rajwada)', mr: 'राणी महाल (राजवाडा) पहा' },
      },
    ],
  },
  {
    id: 'quest_market_waters',
    order: 4,
    title: { en: 'IV. Market & Sacred Waters', mr: '४. बाजारपेठ व जलसाठे' },
    summary: {
      en: 'Walk the bustling stone avenue of Bazaar Peth and gather water at Gangasagar.',
      mr: 'बाजारपेठेची पाहणी करून गंगासागर तलाव व शिरकाई देवी मंदिराला भेट द्या.',
    },
    completionCue: 'none',
    objectives: [
      {
        kind: 'talk',
        targetId: 'bazaar_merchant',
        label: { en: 'Talk to Sheth Govind at Bazaar Peth', mr: 'बाजारपेठेत शेठ गोविंद यांच्याशी बोला' },
      },
      {
        kind: 'visit',
        targetId: 'gangasagar',
        label: { en: 'Visit Gangasagar Lake', mr: 'गंगासागर तलाव येथे जा' },
      },
      {
        kind: 'visit',
        targetId: 'shirkai_devi',
        label: { en: 'Visit Shree Shirkai Devi Temple', mr: 'श्री शिरकाई देवी मंदिर पहा' },
      },
    ],
  },
  {
    id: 'quest_tribute',
    order: 5,
    title: { en: 'V. Tribute to Swarajya', mr: '५. शिवसमाधीस मानवंदना' },
    summary: {
      en: 'Ring the Jagdishwar bell, bow at the Samadhi & Waghya memorial, and overlook Takmak Tok.',
      mr: 'जगदीश्वर मंदिराची घंटा वाजवा, शिवसमाधीचे दर्शन घ्या व टकमक टोक पहा.',
    },
    completionCue: 'bell',
    objectives: [
      {
        kind: 'talk',
        targetId: 'temple_priest',
        label: { en: 'Meet Pujari Shastri at Jagdishwar', mr: 'जगदीश्वर मंदिरात पुजारी शास्त्रींशी बोला' },
      },
      {
        kind: 'visit',
        targetId: 'samadhi',
        label: { en: 'Pay Tribute at Shivaji Maharaj Samadhi', mr: 'शिवसमाधी व वाघ्या स्मृतीस्थळास वंदन करा' },
      },
      {
        kind: 'visit',
        targetId: 'takmak_tok',
        label: { en: 'Stand Watch at Takmak Tok', mr: 'टकमक टोकावरून दरीचे निरीक्षण करा' },
      },
    ],
  },
];

export interface QuestEvaluation {
  activeQuest: QuestChapter | null;
  completedQuestIds: string[];
  activeObjective: QuestObjective | null;
  activeObjectiveDoneCount: number;
  activeObjectiveTotal: number;
  allComplete: boolean;
}

export function isObjectiveDone(
  obj: QuestObjective,
  discovered: Set<LandmarkId>,
  talked: Set<string>,
): boolean {
  return obj.kind === 'visit' ? discovered.has(obj.targetId) : talked.has(obj.targetId);
}

/** Pure deterministic quest progress evaluator (unit-tested with node:test) */
export function evaluateQuestProgress(
  discoveredIds: LandmarkId[],
  talkedNpcIds: string[],
): QuestEvaluation {
  const discovered = new Set<LandmarkId>(discoveredIds);
  const talked = new Set<string>(talkedNpcIds);
  const completedQuestIds: string[] = [];
  let activeQuest: QuestChapter | null = null;
  let activeObjective: QuestObjective | null = null;
  let activeObjectiveDoneCount = 0;
  let activeObjectiveTotal = 0;

  for (let i = 0; i < PILGRIMAGE_QUESTS.length; i++) {
    const q = PILGRIMAGE_QUESTS[i];
    const doneFlags = q.objectives.map((o) => isObjectiveDone(o, discovered, talked));
    const doneCount = doneFlags.filter(Boolean).length;
    if (doneCount === q.objectives.length) {
      completedQuestIds.push(q.id);
    } else if (!activeQuest) {
      activeQuest = q;
      activeObjectiveDoneCount = doneCount;
      activeObjectiveTotal = q.objectives.length;
      const nextIdx = doneFlags.findIndex((f) => !f);
      activeObjective = nextIdx >= 0 ? q.objectives[nextIdx] : null;
    }
  }

  return {
    activeQuest,
    completedQuestIds,
    activeObjective,
    activeObjectiveDoneCount,
    activeObjectiveTotal,
    allComplete: completedQuestIds.length === PILGRIMAGE_QUESTS.length,
  };
}
