// Curated offline reference guide for ASHA workers and community members.
// Provides reliable offline lookup when cloud AI is unavailable.
// Workers should always verify exact amounts and latest circulars with their PHC / Block Health Officer.

export const BENEFIT_CATEGORIES = [
  { id: 'all', label: 'All Benefits' },
  { id: 'asha', label: 'For ASHA Workers' },
  { id: 'community', label: 'For Community Members' },
]

export const QUICK_QUESTIONS = [
  { category: 'asha', text: 'What incentives and payments are available for ASHA workers?' },
  { category: 'asha', text: 'What insurance and pension schemes cover ASHA workers?' },
  { category: 'asha', text: 'What kits, training, and equipment support do ASHAs receive?' },
  { category: 'community', text: 'What maternal healthcare schemes like JSY and JSSK are available?' },
  { category: 'community', text: 'What free immunisation and child health services are provided?' },
  { category: 'community', text: 'How does Ayushman Bharat (PM-JAY) and free hospital referral work?' },
]

export const GOVERNMENT_BENEFITS = [
  {
    id: 'asha-incentives',
    category: 'asha',
    title: 'ASHA Performance-Based Incentives & Honorarium',
    summary:
      'ASHA workers receive task-based incentives under the National Health Mission (NHM) along with state-specific fixed honorariums where applicable.',
    keyPoints: [
      'Routine incentives for antenatal check-ups (ANC), institutional delivery accompaniment, home-based newborn care (HBNC), and full immunisation.',
      'Additional incentives for family planning counseling, TB/malaria/leprosy follow-up, and NCD screening.',
      'Monthly payments are processed through the PHC/block using ASHA Payment / NHM registers or state portals.',
    ],
    verifyWith: 'ANM, PHC Medical Officer, or Block Community Mobilizer (BCM) for current state incentive rates.',
    keywords: ['incentive', 'payment', 'salary', 'honorarium', 'money', 'asha', 'anc', 'delivery', 'nhm'],
  },
  {
    id: 'asha-insurance-pension',
    category: 'asha',
    title: 'Insurance & Pension Schemes for ASHA Workers',
    summary:
      'ASHA workers are eligible for central social security schemes and state-level welfare or pension support.',
    keyPoints: [
      'Pradhan Mantri Jeevan Jyoti Bima Yojana (PMJJBY) for life cover and Pradhan Mantri Suraksha Bima Yojana (PMSBY) for accidental cover.',
      'Pradhan Mantri Shram Yogi Maan-Dhan (PM-SYM) voluntary pension scheme for eligible unorganised/frontline workers.',
      'Extended Ayushman Bharat (AB-PMJAY) coverage for ASHA workers and their families (check state rollout status).',
    ],
    verifyWith: 'Block Health Office or District ASHA Nodal Officer for enrollment and state welfare benefits.',
    keywords: ['insurance', 'pension', 'pmjjby', 'pmsby', 'pmsym', 'ayushman', 'welfare', 'asha', 'cover'],
  },
  {
    id: 'asha-training-equipment',
    category: 'asha',
    title: 'Training, Kits & Equipment Support for ASHAs',
    summary:
      'ASHA workers receive induction/refresher training and essential field kits to carry out community health duties.',
    keyPoints: [
      'ASHA Drug Kit with basic essential supplies (ORS, IFA tablets, paracetamol, bandages) replenished through the PHC/Sub-centre.',
      'Home-Based Newborn Care (HBNC) kit including weighing scale, thermometer, and counseling flipcharts.',
      'Induction and periodic refresher trainings with travel/daily allowance as per NHM norms.',
    ],
    verifyWith: 'Sub-centre ANM or PHC Pharmacist for kit replenishment and training schedules.',
    keywords: ['training', 'kit', 'equipment', 'drug', 'hbnc', 'mobile', 'allowance', 'supplies', 'asha'],
  },
  {
    id: 'community-maternal',
    category: 'community',
    title: 'Maternal Healthcare Schemes (JSY, JSSK, PMSMA & PMMVY)',
    summary:
      'Pregnant women and new mothers receive free care, cash assistance, and safe delivery support at government facilities.',
    keyPoints: [
      'Janani Suraksha Yojana (JSY): Cash assistance for institutional delivery in government or accredited facilities.',
      'Janani Shishu Suraksha Karyakram (JSSK): Free delivery (including C-section), medicines, diagnostics, blood, diet, and free transport.',
      'Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA): Free specialist antenatal check-up on the 9th of every month.',
      'Pradhan Mantri Matru Vandana Yojana (PMMVY): Maternity benefit installments for eligible mothers.',
    ],
    verifyWith: 'ANM, Anganwadi Worker, or PHC for eligibility documents (MCP card, bank account, Aadhaar).',
    keywords: ['maternal', 'pregnant', 'pregnancy', 'jsy', 'jssk', 'pmsma', 'pmmvy', 'delivery', 'mother', 'anc'],
  },
  {
    id: 'community-child-immunisation',
    category: 'community',
    title: 'Child Healthcare & Universal Immunisation Programme (UIP)',
    summary:
      'Free vaccines and newborn/child health screening are provided at government health centres and Village Health & Nutrition Days (VHND).',
    keyPoints: [
      'Free routine vaccines (BCG, OPV, Pentavalent, Rotavirus, Measles-Rubella, etc.) under UIP and Mission Indradhanush.',
      'JSSK entitles sick newborns and infants (up to 1 year) to free treatment, medicines, diagnostics, and transport.',
      'Rashtriya Bal Swasthya Karyakram (RBSK) screens children for birth defects, deficiencies, diseases, and developmental delays.',
    ],
    verifyWith: 'ANM at the Sub-centre or VHND session for vaccination schedules and MCP card updates.',
    keywords: ['child', 'baby', 'newborn', 'infant', 'immunisation', 'immunization', 'vaccine', 'uip', 'rbsk', 'vhnd'],
  },
  {
    id: 'community-insurance-hospital',
    category: 'community',
    title: 'Free Hospital Services, Ayushman Bharat (PM-JAY) & Referral',
    summary:
      'Community members can access free primary care at Health & Wellness Centres and cashless secondary/tertiary hospitalisation under PM-JAY.',
    keyPoints: [
      'Free outpatient consultation, essential medicines, and basic lab tests at Sub-centres / Ayushman Arogya Mandirs, PHCs, and CHCs.',
      'Ayushman Bharat (AB-PMJAY) provides cashless hospitalisation cover up to ₹5 lakh per eligible family per year at empanelled hospitals.',
      'Free 108 / 102 emergency and maternal/neonatal ambulance transport for referrals to CHC or District Hospitals.',
    ],
    verifyWith: 'Nearest PHC/CHC Helpdesk or Ayushman Mitra for PM-JAY card verification and referral slips.',
    keywords: ['hospital', 'free', 'insurance', 'ayushman', 'pmjay', 'referral', 'ambulance', '108', '102', 'phc', 'chc'],
  },
  {
    id: 'community-nutrition',
    category: 'community',
    title: 'Nutrition Programmes (ICDS, POSHAN & Anaemia Mukt Bharat)',
    summary:
      'Pregnant women, lactating mothers, children, and adolescents receive supplementary nutrition and micronutrient support.',
    keyPoints: [
      'Anganwadi Centres (ICDS) provide Take-Home Rations (THR) and hot cooked meals for eligible children and mothers.',
      'Anaemia Mukt Bharat provides free Iron & Folic Acid (IFA) tablets/syrup and deworming (Albendazole).',
      'Growth monitoring and severe acute malnutrition (SAM) referral to Nutrition Rehabilitation Centres (NRC).',
    ],
    verifyWith: 'Anganwadi Worker (AWW) or ANM for nutrition entitlements and growth monitoring.',
    keywords: ['nutrition', 'food', 'anganwadi', 'icds', 'poshan', 'ifa', 'iron', 'anaemia', 'anemia', 'malnutrition'],
  },
]

export function findMatchingBenefits(question = '', category = 'all') {
  const pool =
    category === 'all'
      ? GOVERNMENT_BENEFITS
      : GOVERNMENT_BENEFITS.filter((item) => item.category === category)

  const q = question.trim().toLowerCase()
  if (!q) return pool

  const tokens = q.split(/\s+/).filter((w) => w.length > 2)
  const scored = pool
    .map((item) => {
      const haystack = `${item.title} ${item.summary} ${item.keyPoints.join(' ')} ${item.keywords.join(' ')}`.toLowerCase()
      let score = 0
      tokens.forEach((tok) => {
        if (haystack.includes(tok)) score += 1
      })
      return { item, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)

  return scored.length > 0 ? scored.map((s) => s.item) : pool.slice(0, 3)
}
