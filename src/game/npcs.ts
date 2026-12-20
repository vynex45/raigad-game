import type { BilingualText } from './types';

export type NpcRole = 'guard' | 'villager' | 'elder' | 'drummer' | 'merchant' | 'priest';
export type NpcSoundCue = 'bell' | 'nagara' | 'tutari' | 'none';

export type NpcId =
  | 'village_elder'
  | 'chit_guard'
  | 'maha_captain'
  | 'palkhi_guard'
  | 'nagarkhana_drummer'
  | 'raj_sabha_guard'
  | 'bazaar_merchant'
  | 'gangasagar_villager'
  | 'hirkani_elder'
  | 'temple_priest';

export interface NpcDef {
  id: NpcId;
  role: NpcRole;
  name: BilingualText;
  title: BilingualText;
  greeting: BilingualText;
  lore: BilingualText;
  x: number;
  z: number;
  yaw: number;
  /** Optional slow patrol destination */
  patrolEndX?: number;
  patrolEndZ?: number;
  tunicColor: number;
  turbanColor: number;
  dhotiColor: number;
  soundCue: NpcSoundCue;
}

/**
 * Ten living historical characters stationed across Raigad Village, the stone gates,
 * royal court, Bazaar Peth, Gangasagar Lake, Hirkani Buruj, and Jagdishwar Temple.
 */
export const FORT_NPCS: NpcDef[] = [
  {
    id: 'village_elder',
    role: 'elder',
    name: { en: 'Jiva Nana', mr: 'जिवा नाना' },
    title: { en: 'Raigad Village Elder', mr: 'रायगड गावचे ज्येष्ठ' },
    greeting: {
      en: 'Jai Shivray! Every true pilgrimage begins here in the village valley before climbing toward the citadel.',
      mr: 'जय शिवराय! गडावर थेट न जाता खऱ्या यात्रेची सुरुवात येथे पाचाड-रायगड गावातूनच होते.',
    },
    lore: {
      en: 'Drink from the village well, check your water flask with B, and take either the historic stone stairway through Chit Darwaja or the forested Paywat ridge.',
      mr: 'विहिरीतून पाणी भरून घ्या, प्रवासात B दाबून पाणी प्या, आणि चित दरवाजाच्या पायऱ्या किंवा जंगलातील पायवाट यापैकी कोणताही मार्ग निवडा.',
    },
    x: -25.8,
    z: 148.2,
    yaw: 0.42,
    tunicColor: 0x7b5630,
    turbanColor: 0xc95a22,
    dhotiColor: 0xd4cab2,
    soundCue: 'none',
  },
  {
    id: 'chit_guard',
    role: 'guard',
    name: { en: 'Mavala Kondaji', mr: 'मावळा कोंडाजी' },
    title: { en: 'Chit Darwaja Sentry', mr: 'चित दरवाजा पहारेकरी' },
    greeting: {
      en: 'Halt and rest your breath, traveler. Over five hundred stone steps lie behind you — the steeper ascent begins ahead.',
      mr: 'थोडा विसावा घ्या पांथस्थ! पाचशेहून अधिक पायऱ्या पार करून आलात — पुढे महादरवाज्याची खडी चढण सुरू होते.',
    },
    lore: {
      en: 'Chit Darwaja checked every messenger and grain caravan entering the upper ramparts. Stay close to the stone parapet when monsoon winds sweep the ridge.',
      mr: 'गडावर येणाऱ्या प्रत्येक दूताची व रसदीची तपासणी चित दरवाज्यावर होत असे. पावसाळी वाऱ्यात कठड्याजवळून सावधपणे चाला.',
    },
    x: -21.4,
    z: 100.2,
    yaw: -0.25,
    patrolEndX: -21.4,
    patrolEndZ: 93.8,
    tunicColor: 0x3b362f,
    turbanColor: 0xd96b27,
    dhotiColor: 0xcfc4ac,
    soundCue: 'none',
  },
  {
    id: 'maha_captain',
    role: 'guard',
    name: { en: 'Subhedar Baji', mr: 'सुभेदार बाजी' },
    title: { en: 'Maha Darwaja Captain', mr: 'महादरवाजा किल्लेदार' },
    greeting: {
      en: 'Welcome to the Great Gate of Swarajya! Sound the Tutari — another pilgrim has conquered the climb to Maha Darwaja!',
      mr: 'स्वराज्याच्या महादरवाज्यात आपले स्वागत! तुतारी वाजू दे — आणखी एका यात्रेकरूने गड सर केला!',
    },
    lore: {
      en: 'Built beneath the watchful eye of Hiroji Indulkar, these twin bastions hide our gate from direct cannon fire. Look up to see the carved Sharabha reliefs flanking the arch.',
      mr: 'हिरोजी इंदुलकरांनी बांधलेले हे दुहेरी बुरुज शत्रूच्या तोफांचा मारा रोखतात. कमानीवर कोरलेली ‘शरभ’ शिल्पे नक्की पहा.',
    },
    x: -25.4,
    z: 75.8,
    yaw: 0.35,
    tunicColor: 0x2e2b27,
    turbanColor: 0xe0601e,
    dhotiColor: 0xd8ceb8,
    soundCue: 'tutari',
  },
  {
    id: 'palkhi_guard',
    role: 'guard',
    name: { en: 'Tanaji More', mr: 'तानाजी मोरे' },
    title: { en: 'Palkhi Darwaja Gatekeeper', mr: 'पालखी दरवाजा द्वारपाल' },
    greeting: {
      en: 'Step respectfully through Palkhi Darwaja. Just ahead lies the royal corridor to Rajwada and the Coronation Court.',
      mr: 'पालखी दरवाज्यातून पुढे या. येथून थेट राणी महाल आणि छत्रपतींच्या राजसभेचा मार्ग सुरू होतो.',
    },
    lore: {
      en: 'Only royal palanquins and trusted court nobles passed directly through this portal into the inner Balekilla citadel.',
      mr: 'केवळ राजपरिवाराच्या पालख्या आणि विश्वासू सरदारांनाच या दरवाज्यातून बालेकिल्ल्यात प्रवेश दिला जात असे.',
    },
    x: -8.6,
    z: 2.2,
    yaw: -0.6,
    tunicColor: 0x3f372e,
    turbanColor: 0xd15d22,
    dhotiColor: 0xd4cab2,
    soundCue: 'none',
  },
  {
    id: 'nagarkhana_drummer',
    role: 'drummer',
    name: { en: 'Ustad Shankar', mr: 'उस्ताद शंकर' },
    title: { en: 'Royal Nagarchi', mr: 'शाही नगारची' },
    greeting: {
      en: 'Listen closely — strike the twin Nagara drums here and the vaulted stone echo carries straight to the throne of Raj Sabha!',
      mr: 'कान देऊन ऐका — या नगारखान्यात नगारा वाजला की त्याचा प्रतिध्वनी थेट राजसभेच्या सिंहासनापर्यंत पोहोचतो!',
    },
    lore: {
      en: 'Our ancestors shaped this acoustic gallery so royal announcements and ceremonial drumbeats resonated across the entire coronation courtyard.',
      mr: 'ध्वनीशास्त्राचा असा वापर केला आहे की येथे हळू आवाजात उच्चारलेला शब्दही सिंहासनाजवळ स्पष्ट ऐकू येतो.',
    },
    x: 19.2,
    z: 6.2,
    yaw: 1.35,
    tunicColor: 0x7e2e1d,
    turbanColor: 0xe39e38,
    dhotiColor: 0xdfd4bc,
    soundCue: 'nagara',
  },
  {
    id: 'raj_sabha_guard',
    role: 'guard',
    name: { en: 'Mavala Yesaji', mr: 'मावळा येसाजी' },
    title: { en: 'Coronation Court Guard', mr: 'राजसभा पहारेकरी' },
    greeting: {
      en: 'You stand where Chhatrapati Shivaji Maharaj was crowned sovereign on 6 June 1674 under the Meghadambari canopy.',
      mr: '६ जून १६७४ रोजी याच पावन राजसभेत छत्रपती शिवाजी महाराजांचा शिवराज्याभिषेक सोहळा पार पडला.',
    },
    lore: {
      en: 'Envoys, scholars, and over fifty thousand citizens gathered across this plateau during the founding ceremony of Hindavi Swarajya.',
      mr: 'हिंदवी स्वराज्याच्या या राज्याभिषेकासाठी देशविदेशातील प्रतिनिधी आणि ५०,००० हून अधिक नागरिक उपस्थित होते.',
    },
    x: 4.6,
    z: 7.4,
    yaw: 0.4,
    patrolEndX: -4.2,
    patrolEndZ: 7.4,
    tunicColor: 0x2f2924,
    turbanColor: 0xe26820,
    dhotiColor: 0xd6ccba,
    soundCue: 'none',
  },
  {
    id: 'bazaar_merchant',
    role: 'merchant',
    name: { en: 'Sheth Govind', mr: 'शेठ गोविंद' },
    title: { en: 'Bazaar Peth Trader', mr: 'बाजारपेठ व्यापारी' },
    greeting: {
      en: 'Twenty-two raised stone shops lined this wide street — tall enough that cavalrymen bought spices and silk straight from horseback!',
      mr: 'या रुंद बाजारपेठेत बावीस उंच दगडी ओटे होते — घोड्यावरून न उतरताही सरदार मसाले व वस्त्रे खरेदी करत!',
    },
    lore: {
      en: 'Stone gutters kept the monsoon rainwater draining cleanly off the ochre flagstones so trade thrived even during heavy Sahyadri rains.',
      mr: 'पावसाचे पाणी वाहून जाण्यासाठी दोन्ही बाजूंना दगडी गटारे बांधलेली असल्याने पावसाळ्यातही व्यापार सुरळीत सुरू असे.',
    },
    x: 31.6,
    z: -16.8,
    yaw: -0.95,
    tunicColor: 0x9c6e34,
    turbanColor: 0xe7c47a,
    dhotiColor: 0xe4dcc9,
    soundCue: 'none',
  },
  {
    id: 'gangasagar_villager',
    role: 'villager',
    name: { en: 'Radhabai', mr: 'राधाबाई' },
    title: { en: 'Citadel Water Keeper', mr: 'गडावरील जलसेविका' },
    greeting: {
      en: 'Fill your flask at the ghat steps! Gangasagar holds the sacred waters brought from seven rivers for the coronation.',
      mr: 'घाटाच्या पायऱ्यांवरून पाणी भरून घ्या! राज्याभिषेकासाठी सात पवित्र नद्यांचे जल या गंगासागर तलावात अर्पण केले गेले.',
    },
    lore: {
      en: 'Rainwater harvesting reservoirs like Gangasagar, Hatti Talav, and Kolimb Lake sustained the entire hill garrison all year long.',
      mr: 'गंगासागर, हत्ती तलाव आणि कोळींब तलाव या जलसाठ्यांमुळे गडावरील वस्तीला वर्षभर मुबलक पाणी मिळत असे.',
    },
    x: -11.6,
    z: -13.5,
    yaw: -1.1,
    tunicColor: 0x9c3d42,
    turbanColor: 0xe2b458,
    dhotiColor: 0xd9cdb4,
    soundCue: 'none',
  },
  {
    id: 'hirkani_elder',
    role: 'villager',
    name: { en: 'Pandit Raghunath', mr: 'पंडित रघुनाथ' },
    title: { en: 'Bastion Chronicler', mr: 'बुरुज इतिहासकार' },
    greeting: {
      en: 'Look down over this vertical drop — in darkness, Hirkani descended right along this ridge to reach her crying infant.',
      mr: 'या अथांग कड्याकडे पहा — अंधाऱ्या रात्री आपल्या बाळासाठी हिरकणी याच कड्यावरून खाली उतरून गेली.',
    },
    lore: {
      en: 'Moved by a mother’s fearless devotion, Maharaj rewarded Hirkani and fortified this exposed western cliff into Hirkani Buruj.',
      mr: 'मातृप्रेमाच्या या असीम धाडसाचा गौरव म्हणून महाराजांनी हिरकणीचा सन्मान केला आणि हा बुरुज बांधून घेतला.',
    },
    x: -67.8,
    z: 8.2,
    yaw: 1.45,
    tunicColor: 0xc2b59b,
    turbanColor: 0xd66424,
    dhotiColor: 0xdbd3c0,
    soundCue: 'none',
  },
  {
    id: 'temple_priest',
    role: 'priest',
    name: { en: 'Pujari Shastri', mr: 'पुजारी शास्त्री' },
    title: { en: 'Jagdishwar Temple Priest', mr: 'जगदीश्वर मंदिर पुजारी' },
    greeting: {
      en: 'Ring the brass ghanta before entering the sanctum. Ahead to the east rest Chhatrapati Shivaji Maharaj and faithful Waghya.',
      mr: 'गाभाऱ्यात जाण्यापूर्वी पितळी घंटा वाजवा. पूर्वेकडे छत्रपती शिवाजी महाराजांची समाधी आणि स्वामिनिष्ठ वाघ्याचे स्मृतीस्थळ आहे.',
    },
    lore: {
      en: 'Look closely at the stone step beneath your feet — Hiroji Indulkar carved only his humble prayer to remain forever in service at the threshold.',
      mr: 'पायरीवरचा शिलालेख पहा — हिरोजी इंदुलकरांनी कोणतेही धन न मागता “सेवेचे ठायी तत्पर हिरोजी इंदुलकर” अशी नम्र नोंद केली आहे.',
    },
    x: 52.8,
    z: -25.2,
    yaw: -1.55,
    tunicColor: 0xe68436,
    turbanColor: 0xf0e8d8,
    dhotiColor: 0xf0e8d8,
    soundCue: 'bell',
  },
];

export function getNpcById(id: string | null | undefined): NpcDef | undefined {
  if (!id) return undefined;
  return FORT_NPCS.find((n) => n.id === id);
}

/** Pure nearest-NPC lookup for interaction prompt (`E` to talk) */
export function findNearestNpc(x: number, z: number, maxDist = 4.8): NpcDef | null {
  let best: NpcDef | null = null;
  let bestD = Infinity;
  for (let i = 0; i < FORT_NPCS.length; i++) {
    const n = FORT_NPCS[i];
    const d = Math.hypot(x - n.x, z - n.z);
    if (d <= maxDist && d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}
