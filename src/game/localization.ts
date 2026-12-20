import type { Language, WeatherMode } from './types';

export interface UiStrings {
  gameTitle: string;
  gameSubtitle: string;
  newGame: string;
  continueGame: string;
  exploreRaigad: string;
  historicalArchive: string;
  settings: string;
  resume: string;
  pauseTitle: string;
  saveProgress: string;
  savedNotice: string;
  returnToTitle: string;
  close: string;
  back: string;
  language: string;
  english: string;
  marathi: string;
  landmarks: string;
  discovered: string;
  undiscovered: string;
  achievements: string;
  unlocked: string;
  locked: string;
  visit: string;
  inspectPrompt: string;
  architectureHeading: string;
  elevationLabel: string;
  periodLabel: string;
  timeOfDay: string;
  dynamicCycle: string;
  weather: string;
  weatherClear: string;
  weatherMist: string;
  weatherMonsoon: string;
  mouseSensitivity: string;
  audioVolume: string;
  mute: string;
  unmute: string;
  on: string;
  off: string;
  controlHint: string;
  compassN: string;
  compassE: string;
  compassS: string;
  compassW: string;
  discoveredToast: string;
  achievementToast: string;
  metersShort: string;
  phaseLabel: string;
  crouching: string;
  running: string;
  climbing: string;
  dragHint: string;
  archiveSubtitle: string;
  allCategories: string;
  categoryGate: string;
  categoryRoyal: string;
  categorySacred: string;
  categoryWater: string;
  categoryBastion: string;
  categoryMarket: string;
  dawnLabel: string;
  noonLabel: string;
  duskLabel: string;
  nightLabel: string;
  resetProgress: string;
  nextStopLabel: string;
  pilgrimageComplete: string;
  listenNarration: string;
  stopNarration: string;
  narrationUnavailable: string;
  photoMode: string;
  exitPhotoMode: string;
  capturePhoto: string;
  hideUi: string;
  showUi: string;
  photoControlsHint: string;
  morningLabel: string;
  fieldOfView: string;
  routeAnalysis: string;
  stepsRouteLabel: string;
  trekRouteLabel: string;
  startAtRoadTouch: string;
  switchRouteLabel: string;
  stepLabel: string;
  distanceLabel: string;
  elevGainLabel: string;
  avgGradeLabel: string;
  estTimeLabel: string;
  difficultyLabel: string;
  surfaceLabel: string;
  stagesHeading: string;
  elevationProfileHeading: string;
  gradeLabel: string;
  easyLabel: string;
  moderateLabel: string;
  steepLabel: string;
  naturalTrailLabel: string;
  reachedGateLabel: string;
  minutesShort: string;
  staminaLabel: string;
  waterBottleLabel: string;
  drinkWater: string;
  bottleRefilled: string;
  bottleEmpty: string;
  restingLabel: string;
  firstPersonLabel: string;
  thirdPersonLabel: string;
  toggleViewLabel: string;
  relicsLabel: string;
  relicCollectedToast: string;
  readBoardPrompt: string;
  infoBoardHeading: string;
  didYouKnowHeading: string;
  surfaceStone: string;
  surfaceMud: string;
  surfaceWet: string;
  graphicsQuality: string;
  qualityLow: string;
  qualityMedium: string;
  qualityHigh: string;
  talkPrompt: string;
  questHeading: string;
  questCompleteToast: string;
  allQuestsDone: string;
  ringBellLabel: string;
  playNagaraLabel: string;
  blowTutariLabel: string;
  chapterProgressLabel: string;
}

const en: UiStrings = {
  gameTitle: 'RAIGAD',
  gameSubtitle: 'The Land of Swarajya',
  newGame: 'New Game',
  continueGame: 'Continue',
  exploreRaigad: 'Explore Raigad',
  historicalArchive: 'Historical Archive',
  settings: 'Settings',
  resume: 'Resume',
  pauseTitle: 'Paused',
  saveProgress: 'Save Progress',
  savedNotice: 'Progress saved',
  returnToTitle: 'Main Menu',
  close: 'Close',
  back: 'Back',
  language: 'Language',
  english: 'English',
  marathi: 'मराठी',
  landmarks: 'Landmarks',
  discovered: 'Discovered',
  undiscovered: 'Undiscovered',
  achievements: 'Achievements',
  unlocked: 'Unlocked',
  locked: 'Locked',
  visit: 'Travel Here',
  inspectPrompt: 'Inspect',
  architectureHeading: 'Architecture',
  elevationLabel: 'Elevation',
  periodLabel: 'Era',
  timeOfDay: 'Time of Day',
  dynamicCycle: 'Dynamic Day/Night Cycle',
  weather: 'Atmosphere',
  weatherClear: 'Clear',
  weatherMist: 'Mountain Mist',
  weatherMonsoon: 'Monsoon Rain',
  mouseSensitivity: 'Camera Sensitivity',
  audioVolume: 'Ambience Volume',
  mute: 'Mute Audio',
  unmute: 'Unmute Audio',
  on: 'On',
  off: 'Off',
  controlHint: 'WASD Move · Drag Camera · Shift Run · Space Jump · C Crouch · V View · B Water · E Inspect · R Routes · P Photo · Esc Pause',
  compassN: 'N',
  compassE: 'E',
  compassS: 'S',
  compassW: 'W',
  discoveredToast: 'Landmark Discovered',
  achievementToast: 'Achievement Unlocked',
  metersShort: 'm',
  phaseLabel: 'Raigad Village Base',
  crouching: 'Crouching',
  running: 'Running',
  climbing: 'Climbing',
  dragHint: 'Click canvas or drag to look around',
  archiveSubtitle: 'Documented heritage sites and exploration milestones from Raigad Village to Raigad Fort.',
  allCategories: 'All',
  categoryGate: 'Gates',
  categoryRoyal: 'Royal',
  categorySacred: 'Sacred',
  categoryWater: 'Water',
  categoryBastion: 'Bastions',
  categoryMarket: 'Market',
  dawnLabel: 'Dawn',
  noonLabel: 'Midday',
  duskLabel: 'Dusk',
  nightLabel: 'Night',
  resetProgress: 'Reset Saved Progress',
  nextStopLabel: 'Next',
  pilgrimageComplete: 'All landmarks discovered',
  listenNarration: 'Listen',
  stopNarration: 'Stop',
  narrationUnavailable: 'Voice narration unavailable in this browser.',
  photoMode: 'Photo Mode',
  exitPhotoMode: 'Exit Photo Mode',
  capturePhoto: 'Save PNG',
  hideUi: 'Hide UI',
  showUi: 'Show UI',
  photoControlsHint: 'WASD Fly · Q/E Down/Up · Drag Look · Scroll Lens · Esc Exit',
  morningLabel: 'Morning',
  fieldOfView: 'Lens',
  routeAnalysis: 'Route & Step Analysis',
  stepsRouteLabel: 'Stone Steps',
  trekRouteLabel: 'Trekking Trail',
  startAtRoadTouch: 'Start at Road Touch',
  switchRouteLabel: 'Switch Route',
  stepLabel: 'Step',
  distanceLabel: 'Distance',
  elevGainLabel: 'Elevation Gain',
  avgGradeLabel: 'Avg Grade',
  estTimeLabel: 'Est. Time',
  difficultyLabel: 'Difficulty',
  surfaceLabel: 'Surface',
  stagesHeading: 'Stage-by-Stage Breakdown',
  elevationProfileHeading: 'Elevation Profile (350m Road Touch → 748m Maha Darwaja)',
  gradeLabel: 'grade',
  easyLabel: 'Easy',
  moderateLabel: 'Moderate',
  steepLabel: 'Steep',
  naturalTrailLabel: 'Natural Trail',
  reachedGateLabel: 'Reached Maha Darwaja',
  minutesShort: 'min',
  staminaLabel: 'Stamina',
  waterBottleLabel: 'Water',
  drinkWater: 'Sip Water',
  bottleRefilled: 'Water Bottle Refilled',
  bottleEmpty: 'Bottle Empty · Refill at Lake or Well',
  restingLabel: 'Resting',
  firstPersonLabel: 'First Person',
  thirdPersonLabel: 'Third Person',
  toggleViewLabel: 'Toggle Camera View (V)',
  relicsLabel: 'Relics',
  relicCollectedToast: 'Swarajya Relic Found',
  readBoardPrompt: 'Read History',
  infoBoardHeading: 'Raigad History Board',
  didYouKnowHeading: 'Trail Note',
  surfaceStone: 'Stone',
  surfaceMud: 'Trail',
  surfaceWet: 'Wet',
  graphicsQuality: 'Graphics Quality',
  qualityLow: 'Low',
  qualityMedium: 'Medium',
  qualityHigh: 'High',
  talkPrompt: 'Talk',
  questHeading: 'Pilgrimage Quest',
  questCompleteToast: 'Pilgrimage Chapter Complete',
  allQuestsDone: 'All 5 pilgrimage chapters complete',
  ringBellLabel: 'Ring Temple Bell',
  playNagaraLabel: 'Sound Nagara Drums',
  blowTutariLabel: 'Sound Tutari Call',
  chapterProgressLabel: 'Chapters',
};

const mr: UiStrings = {
  gameTitle: 'रायगड',
  gameSubtitle: 'स्वराज्याची भूमी',
  newGame: 'नवीन खेळ',
  continueGame: 'पुढे सुरू ठेवा',
  exploreRaigad: 'रायगड भ्रमंती',
  historicalArchive: 'ऐतिहासिक संग्रह',
  settings: 'सेटिंग्ज',
  resume: 'पुन्हा सुरू करा',
  pauseTitle: 'थांबवले',
  saveProgress: 'प्रगती जतन करा',
  savedNotice: 'प्रगती जतन झाली',
  returnToTitle: 'मुख्य मेनू',
  close: 'बंद करा',
  back: 'मागे',
  language: 'भाषा',
  english: 'English',
  marathi: 'मराठी',
  landmarks: 'ऐतिहासिक स्थळे',
  discovered: 'शोध पूर्ण',
  undiscovered: 'अन्वेषण बाकी',
  achievements: 'सन्मान व कामगिरी',
  unlocked: 'प्राप्त',
  locked: 'अप्राप्त',
  visit: 'येथे जा',
  inspectPrompt: 'माहिती पहा',
  architectureHeading: 'स्थापत्य वैशिष्ट्ये',
  elevationLabel: 'उंची',
  periodLabel: 'कालखंड',
  timeOfDay: 'दिवसाची वेळ',
  dynamicCycle: 'बदलते दिवस-रात्र चक्र',
  weather: 'वातावरण',
  weatherClear: 'स्वच्छ आकाश',
  weatherMist: 'डोंगरी धुके',
  weatherMonsoon: 'पावसाळी सरी',
  mouseSensitivity: 'कॅमेरा संवेदनशीलता',
  audioVolume: 'ध्वनी पातळी',
  mute: 'ध्वनी बंद करा',
  unmute: 'ध्वनी सुरू करा',
  on: 'सुरू',
  off: 'बंद',
  controlHint: 'WASD चालणे · ड्रॅग कॅमेरा · Shift धावणे · Space उडी · C खाली · V दृश्य · B पाणी · E माहिती · R मार्ग · P फोटो · Esc थांबा',
  compassN: 'उ',
  compassE: 'पू',
  compassS: 'द',
  compassW: 'प',
  discoveredToast: 'नवीन ऐतिहासिक स्थळ सापडले',
  achievementToast: 'नवीन कामगिरी प्राप्त',
  metersShort: 'मी',
  phaseLabel: 'रायगड गाव पायथा',
  crouching: 'वाकून चालणे',
  running: 'धावणे',
  climbing: 'चढण',
  dragHint: 'आजुबाजूला पाहण्यासाठी कॅनव्हास ड्रॅग करा',
  archiveSubtitle: 'रायगड गाव पायथ्यापासून किल्ले रायगडावरील दस्तऐवजीकरण केलेली ऐतिहासिक स्थळे.',
  allCategories: 'सर्व',
  categoryGate: 'दरवाजे',
  categoryRoyal: 'शाही वास्तू',
  categorySacred: 'पवित्र स्थळे',
  categoryWater: 'जलसाठे',
  categoryBastion: 'बुरुज व कडे',
  categoryMarket: 'बाजारपेठ',
  dawnLabel: 'पहाट',
  noonLabel: 'दुपार',
  duskLabel: 'सायंकाळ',
  nightLabel: 'रात्र',
  resetProgress: 'जतन केलेली प्रगती पुसा',
  nextStopLabel: 'पुढील स्थळ',
  pilgrimageComplete: 'सर्व ऐतिहासिक स्थळे पाहून झाली',
  listenNarration: 'कथन ऐका',
  stopNarration: 'थांबवा',
  narrationUnavailable: 'या ब्राउझरमध्ये आवाज कथन उपलब्ध नाही.',
  photoMode: 'फोटो मोड',
  exitPhotoMode: 'फोटो मोड बंद करा',
  capturePhoto: 'फोटो जतन करा',
  hideUi: 'UI लपवा',
  showUi: 'UI दाखवा',
  photoControlsHint: 'WASD फिरा · Q/E खाली/वर · ड्रॅग करा · स्क्रोल लेन्स · Esc बाहेर',
  morningLabel: 'सकाळ',
  fieldOfView: 'लेन्स',
  routeAnalysis: 'मार्ग व पायऱ्यांचे विश्लेषण',
  stepsRouteLabel: 'दगडी पायऱ्या',
  trekRouteLabel: 'ट्रेकिंग मार्ग',
  startAtRoadTouch: 'रस्ता टचवरून सुरू करा',
  switchRouteLabel: 'मार्ग बदला',
  stepLabel: 'पायरी',
  distanceLabel: 'अंतर',
  elevGainLabel: 'उंचीतील वाढ',
  avgGradeLabel: 'सरासरी उतार',
  estTimeLabel: 'अंदाजे वेळ',
  difficultyLabel: 'कठीणपणा',
  surfaceLabel: 'पृष्ठभाग',
  stagesHeading: 'टप्प्याटप्प्याचे विश्लेषण',
  elevationProfileHeading: 'उंची आलेख (३५० मी रस्ता टच → ७४८ मी महादरवाजा)',
  gradeLabel: 'चढण',
  easyLabel: 'सोपा',
  moderateLabel: 'मध्यम',
  steepLabel: 'खडा',
  naturalTrailLabel: 'नैसर्गिक पायवाट',
  reachedGateLabel: 'महादरवाजा येथे पोहोचलो',
  minutesShort: 'मिनिटे',
  staminaLabel: 'ऊर्जा',
  waterBottleLabel: 'पाणी',
  drinkWater: 'पाणी प्या',
  bottleRefilled: 'पाण्याची बाटली भरली',
  bottleEmpty: 'बाटली रिकामी · तलाव किंवा विहिरीवर भरा',
  restingLabel: 'विश्रांती',
  firstPersonLabel: 'प्रथम व्यक्ती',
  thirdPersonLabel: 'तृतीय व्यक्ती',
  toggleViewLabel: 'कॅमेरा दृश्य बदला (V)',
  relicsLabel: 'ऐतिहासिक ठेवा',
  relicCollectedToast: 'स्वराज्य स्मृतिचिन्ह सापडले',
  readBoardPrompt: 'इतिहास वाचा',
  infoBoardHeading: 'रायगड इतिहास फलक',
  didYouKnowHeading: 'मार्ग सूचना',
  surfaceStone: 'दगड',
  surfaceMud: 'माती',
  surfaceWet: 'ओला',
  graphicsQuality: 'ग्राफिक्स गुणवत्ता',
  qualityLow: 'कमी',
  qualityMedium: 'मध्यम',
  qualityHigh: 'उच्च',
  talkPrompt: 'बोला',
  questHeading: 'गडयात्रा मोहीम',
  questCompleteToast: 'गडयात्रा टप्पा पूर्ण',
  allQuestsDone: 'सर्व ५ गडयात्रा टप्पे पूर्ण',
  ringBellLabel: 'मंदिर घंटा वाजवा',
  playNagaraLabel: 'नगारा वाजवा',
  blowTutariLabel: 'तुतारी फुंका',
  chapterProgressLabel: 'टप्पे',
};

export const STRINGS: Record<Language, UiStrings> = { en, mr };

export function getStrings(lang: Language): UiStrings {
  return STRINGS[lang];
}

export function getWeatherLabel(weather: WeatherMode, lang: Language): string {
  const s = STRINGS[lang];
  if (weather === 'mist') return s.weatherMist;
  if (weather === 'monsoon') return s.weatherMonsoon;
  return s.weatherClear;
}

export function getTimePeriodLabel(hour: number, lang: Language): string {
  const s = STRINGS[lang];
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 9.5) return s.dawnLabel;
  if (h >= 9.5 && h < 16.5) return s.noonLabel;
  if (h >= 16.5 && h < 19.5) return s.duskLabel;
  return s.nightLabel;
}

export function formatTimeClock(hour: number): string {
  const h = Math.floor(((hour % 24) + 24) % 24);
  const m = Math.floor((((hour % 24) + 24) % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
