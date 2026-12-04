// Configurable state -> districts and region -> suggested languages mapping.

export const STATES = [
  'Karnataka',
  'Kerala',
  'Tamil Nadu',
  'Andhra Pradesh',
  'Telangana',
  'Other states',
]

export const DISTRICTS_BY_STATE = {
  Karnataka: ['Dakshina Kannada', 'Udupi', 'Mysuru', 'Bengaluru Urban', 'Other districts'],
  Kerala: ['Thiruvananthapuram', 'Ernakulam', 'Kozhikode', 'Other districts'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Other districts'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Other districts'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Other districts'],
  'Other states': ['Other districts'],
}

export const LANGUAGES = {
  en: { code: 'en', name: 'English', nativeName: 'English' },
  kn: { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  tcy: {
    code: 'tcy',
    name: 'Tulu',
    nativeName: 'Tulu (ತುಳು)',
    usesEnglishFallback: true,
  },
  ml: { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  ta: { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  te: { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
}

const REGION_LANGUAGE_MAP = {
  Karnataka: {
    'Dakshina Kannada': ['tcy', 'kn'],
    Udupi: ['tcy', 'kn'],
    Mysuru: ['kn'],
    'Bengaluru Urban': ['kn', 'en'],
    _default: ['kn'],
  },
  Kerala: { _default: ['ml'] },
  'Tamil Nadu': { _default: ['ta'] },
  'Andhra Pradesh': { _default: ['te'] },
  Telangana: { _default: ['te'] },
  'Other states': { _default: ['en'] },
}

export function getDistrictsForState(state) {
  return DISTRICTS_BY_STATE[state] || ['Other districts']
}

export function getSuggestedLanguages(state, district) {
  const stateMap = REGION_LANGUAGE_MAP[state]
  if (!stateMap) return ['en']
  return stateMap[district] || stateMap._default || ['en']
}
