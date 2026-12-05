// Approved MoHFW / NHM Field Guideline Reference Corpus for ASHA Workers.
// Rules:
// - Grounded in published MoHFW / NHM India ASHA operational guidelines only.
// - Never fabricate page numbers, URLs, diagnoses, or medication dosages.
// - Distinguish current guidance ('current') from outdated/superseded notes ('superseded').

export const GUIDELINE_SUGGESTED_QUESTIONS = {
  en: [
    'What are the maternal danger signs during pregnancy requiring urgent referral?',
    'What is the HBNC newborn home visit schedule and danger signs?',
    'What should an ASHA worker check during immunization mobilisation?',
    'When should a child with diarrhoea be referred urgently?',
    'What is checked during postnatal care (PNC) home visits?',
  ],
  kn: [
    'ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ತುರ್ತು ರೆಫರಲ್ ಅಗತ್ಯವಿರುವ ಅಪಾಯದ ಚಿಹ್ನೆಗಳು ಯಾವುವು?',
    'HBNC ನವಜಾತ ಶಿಶು ಮನೆ ಭೇಟಿ ವೇಳಾಪಟ್ಟಿ ಮತ್ತು ಅಪಾಯದ ಚಿಹ್ನೆಗಳು ಯಾವುವು?',
    'ಲಸಿಕಾಕರಣ ಅಭಿಯಾನದಲ್ಲಿ ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರು ಏನು ಪರಿಶೀಲಿಸಬೇಕು?',
    'ಭೇದಿ ಇರುವ ಮಗುವನ್ನು ಯಾವಾಗ ತಕ್ಷಣ ಆಸ್ಪತ್ರೆಗೆ ಕಳುಹಿಸಬೇಕು?',
    'ಪ್ರಸವೋತ್ತರ (PNC) ಮನೆ ಭೇಟಿಯಲ್ಲಿ ಏನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ?',
  ],
}

export const HEALTHCARE_GUIDELINES = [
  {
    id: 'nhm-anc-danger-signs',
    title: 'NHM ASHA Training Module 6: Maternal Health & Antenatal Care',
    authority: 'Ministry of Health & Family Welfare (MoHFW) / National Health Mission (NHM)',
    section: 'Antenatal Care Home Visits & Maternal Danger Signs',
    pageRef: 'Module 6, ANC Referral Section',
    sourceUrl: 'https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=184&lid=257',
    versionDate: '2024-01',
    status: 'current',
    keywords: [
      'anc', 'antenatal', 'pregnancy', 'pregnant', 'maternal', 'bleeding', 'convulsion',
      'fits', 'fever', 'swelling', 'blurred vision', 'headache', 'referral', 'danger signs',
      'ಗರ್ಭಿಣಿ', 'ಗರ್ಭಾವಸ್ಥೆ', 'ರಕ್ತಸ್ರಾವ', 'ಜ್ವರ', 'ತಲೆನೋವು', 'ಊತ', 'ಅಪಾಯದ ಚಿಹ್ನೆ', 'ರೆಫರಲ್',
    ],
    en: {
      summary:
        'ASHA workers support pregnant women with early registration, at least 4 antenatal check-ups (including PMSMA/PHC visits), IFA and calcium adherence counselling, birth preparedness, and immediate referral for danger signs.',
      steps: [
        'Encourage early pregnancy registration and regular ANC check-ups at the Sub-Centre / PHC / VHSND.',
        'Check for maternal danger signs at every home visit: vaginal bleeding, severe headache with blurred vision, convulsions/fits, high fever, severe abdominal pain, or swelling of face and hands.',
        'If any danger sign is present, arrange immediate referral to the nearest First Referral Unit (FRU) / PHC / 108 ambulance without delay.',
      ],
      referralTrigger:
        'Immediate referral (108 / FRU): Vaginal bleeding, convulsions, severe headache/blurred vision, high fever, or reduced/absent fetal movement.',
    },
    kn: {
      summary:
        'ಗರ್ಭಿಣಿಯರಿಗೆ ಆರಂಭಿಕ ನೋಂದಣಿ, ಕನಿಷ್ಠ 4 ಪ್ರಸವಪೂರ್ವ ತಪಾಸಣೆಗಳು (ANC), ಕಬ್ಬಿಣ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಮಾತ್ರೆ ಸೇವನೆ ಸಲಹೆ, ಹೆರಿಗೆ ಸಿದ್ಧತೆ ಮತ್ತು ಅಪಾಯದ ಚಿಹ್ನೆಗಳು ಕಂಡುಬಂದಾಗ ತಕ್ಷಣ ರೆಫರಲ್ ಮಾಡಲು ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರು ಸಹಾಯ ಮಾಡುತ್ತಾರೆ.',
      steps: [
        'ಉಪ-ಕೇಂದ್ರ / ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ (PHC) / VHSND ನಲ್ಲಿ ಆರಂಭಿಕ ಗರ್ಭಿಣಿ ನೋಂದಣಿ ಮತ್ತು ನಿಯಮಿತ ANC ತಪಾಸಣೆಗೆ ಪ್ರೋತ್ಸಾಹಿಸಿ.',
        'ಪ್ರತಿ ಮನೆ ಭೇಟಿಯಲ್ಲಿ ತಾಯಿಯ ಅಪಾಯದ ಚಿಹ್ನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ: ಯೋನಿ ರಕ್ತಸ್ರಾವ, ದೃಷ್ಟಿ ಮಂದವಾಗುವ ತೀವ್ರ ತಲೆನೋವು, ಸೆಳೆತ/ಫಿಟ್ಸ್, ತೀವ್ರ ಜ್ವರ, ತೀವ್ರ ಹೊಟ್ಟೆ ನೋವು, ಅಥವಾ ಮುಖ ಮತ್ತು ಕೈಗಳ ಊತ.',
        'ಯಾವುದೇ ಅಪಾಯದ ಚಿಹ್ನೆ ಕಂಡುಬಂದರೆ ತಡಮಾಡದೆ ಹತ್ತಿರದ PHC / FRU ಆಸ್ಪತ್ರೆಗೆ (108 ಆಂಬ್ಯುಲೆನ್ಸ್ ಮೂಲಕ) ತಕ್ಷಣ ಕಳುಹಿಸಿ.',
      ],
      referralTrigger:
        'ತಕ್ಷಣದ ರೆಫರಲ್ (108 / FRU): ಯೋನಿ ರಕ್ತಸ್ರಾವ, ಸೆಳೆತ, ದೃಷ್ಟಿ ಮಂದವಾಗುವ ತಲೆನೋವು, ತೀವ್ರ ಜ್ವರ, ಅಥವಾ ಭ್ರೂಣದ ಚಲನೆ ಕಡಿಮೆಯಾಗುವುದು.',
    },
  },
  {
    id: 'nhm-hbnc-newborn',
    title: 'MoHFW Home-Based Newborn Care (HBNC) Operational Guidelines',
    authority: 'Ministry of Health & Family Welfare (MoHFW) / NHM',
    section: 'HBNC Visit Schedule & Newborn Danger Signs',
    pageRef: 'HBNC Operational Guidelines, Visit Schedule & Sick Newborn Assessment',
    sourceUrl: 'https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=1182&lid=364',
    versionDate: '2024-01',
    status: 'current',
    keywords: [
      'hbnc', 'newborn', 'infant', 'neonate', 'baby', 'home visit', 'schedule', 'day 1', 'day 3',
      'day 7', 'day 14', 'day 21', 'day 28', 'day 42', 'breathing', 'feeding', 'hypothermia', 'fever',
      'ನವಜಾತ', 'ಶಿಶು', 'ಮಗು', 'ಮನೆ ಭೇಟಿ', 'ವೇಳಾಪಟ್ಟಿ', 'ಉಸಿರಾಟ', 'ಹಾಲು ಕುಡಿಯದಿರುವುದು', 'ಜ್ವರ',
    ],
    en: {
      summary:
        'Under HBNC, ASHA workers conduct structured home visits on Days 1, 3, 7, 14, 21, 28, and 42 after birth (with Day 1 starting after discharge for institutional deliveries) to support warmth, early exclusive breastfeeding, cord care, and early detection of sickness.',
      steps: [
        'Complete scheduled HBNC visits (Days 1, 3, 7, 14, 21, 28, 42) and record temperature, weight, and feeding.',
        'Counsel on keeping the baby warm (skin-to-skin / Kangaroo Mother Care for low birth weight) and exclusive breastfeeding.',
        'Check for newborn danger signs: not able to feed/suck, fast breathing or chest indrawing, lethargy/unconsciousness, fever or body cold to touch, convulsions, or umbilical redness/pus.',
      ],
      referralTrigger:
        'Urgent referral to SNCU / PHC / FRU: Poor feeding, fast breathing/chest indrawing, lethargy, hypothermia, fever, or convulsions.',
    },
    kn: {
      summary:
        'HBNC ಮಾರ್ಗಸೂಚಿಯಡಿ, ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರು ಜನನದ ನಂತರ ದಿನ 1, 3, 7, 14, 21, 28 ಮತ್ತು 42 ರಂದು (ಆಸ್ಪತ್ರೆ ಹೆರಿಗೆಯಾದರೆ ಡಿಸ್ಚಾರ್ಜ್ ಆದ ದಿನದಿಂದ) ಮನೆ ಭೇಟಿ ನೀಡಿ ಶಿಶುವಿನ ಉಷ್ಣತೆ, ಸ್ತನ್ಯಪಾನ ಮತ್ತು ಆರೋಗ್ಯವನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.',
      steps: [
        'ನಿಗದಿತ HBNC ಭೇಟಿಗಳನ್ನು (ದಿನ 1, 3, 7, 14, 21, 28, 42) ಪೂರ್ಣಗೊಳಿಸಿ ತಾಪಮಾನ, ತೂಕ ಮತ್ತು ಹಾಲುಣಿಸುವಿಕೆಯನ್ನು ದಾಖಲಿಸಿ.',
        'ಮಗುವನ್ನು ಬೆಚ್ಚಗಿಡಲು (ಕಡಿಮೆ ತೂಕದ ಶಿಶುವಿಗೆ ಕಾಂಗರೂ ಮದರ್ ಕೇರ್) ಮತ್ತು ಕೇವಲ ತಾಯಿ ಹಾಲುಣಿಸಲು ಸಲಹೆ ನೀಡಿ.',
        'ನವಜಾತ ಶಿಶುವಿನ ಅಪಾಯದ ಚಿಹ್ನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ: ಹಾಲು ಕುಡಿಯಲು ಅಸಮರ್ಥತೆ, ವೇಗದ ಉಸಿರಾಟ/ಎದೆ ಒಳಗೆ ಎಳೆಯುವುದು, ಮಂಕಾಗಿರುವುದು, ಜ್ವರ ಅಥವಾ ತಣ್ಣಗಾಗುವುದು, ಸೆಳೆತ, ಅಥವಾ ಹೊಕ್ಕುಳಲ್ಲಿ ಕೀವು/ಕೆಂಪು.',
      ],
      referralTrigger:
        'ತಕ್ಷಣದ ರೆಫರಲ್ (SNCU / PHC / FRU): ಹಾಲು ಕುಡಿಯದಿರುವುದು, ವೇಗದ ಉಸಿರಾಟ, ಮಂಕುತನ, ತೀವ್ರ ತಂಪು/ಜ್ವರ, ಅಥವಾ ಸೆಳೆತ.',
    },
  },
  {
    id: 'nhm-uip-immunisation',
    title: 'MoHFW Universal Immunization Programme (UIP) Handbook for Health Workers',
    authority: 'Ministry of Health & Family Welfare (MoHFW)',
    section: 'Immunisation Mobilisation, MCP Card & Follow-up',
    pageRef: 'UIP Health Worker Guide, Session Mobilisation',
    sourceUrl: 'https://nhm.gov.in/index1.php?lang=1&level=2&sublinkid=824&lid=220',
    versionDate: '2024-01',
    status: 'current',
    keywords: [
      'uip', 'immunisation', 'immunization', 'vaccine', 'vaccination', 'mcp card', 'bcg', 'opv',
      'pentavalent', 'measles', 'mr', 'booster', 'vhsnd', 'aefi',
      'ಲಸಿಕೆ', 'ಲಸಿಕಾಕರಣ', 'ಪ್ರತಿರೋಧ', 'ತಾಯಂದಿರ ಕಾರ್ಡ್', 'MCP ಕಾರ್ಡ್', 'VHSND',
    ],
    en: {
      summary:
        'ASHA workers maintain the due-list of pregnant women and children under 5, mobilise families to VHSND/immunisation sessions with the MCP Card, and check for missed doses.',
      steps: [
        'Update the due-list with the ANM before every Village Health, Sanitation and Nutrition Day (VHSND).',
        'Remind families to bring the Mother and Child Protection (MCP) Card to every session so administered vaccines and next due dates are recorded.',
        'Follow up dropouts/missed doses and report any unusual symptoms after vaccination (AEFI) immediately to the ANM / Medical Officer.',
      ],
      referralTrigger:
        'Report to ANM / PHC Medical Officer immediately if any severe Adverse Event Following Immunisation (AEFI) such as high fever, swelling, or breathing difficulty occurs.',
    },
    kn: {
      summary:
        'ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರು ಗರ್ಭಿಣಿಯರು ಮತ್ತು 5 ವರ್ಷದೊಳಗಿನ ಮಕ್ಕಳ ಬಾಕಿ ಲಸಿಕೆ ಪಟ್ಟಿಯನ್ನು ನಿರ್ವಹಿಸಿ, ಕುಟುಂಬಗಳನ್ನು MCP ಕಾರ್ಡ್‌ನೊಂದಿಗೆ VHSND/ಲಸಿಕಾಕರಣ ಶಿಬಿರಗಳಿಗೆ ಕರೆತರುತ್ತಾರೆ.',
      steps: [
        'ಪ್ರತಿ VHSND ದಿನದ ಮೊದಲು ANM ಅವರೊಂದಿಗೆ ಬಾಕಿ ಇರುವ ಲಸಿಕೆಗಳ ಪಟ್ಟಿಯನ್ನು ನವೀಕರಿಸಿ.',
        'ಲಸಿಕೆ ವಿವರಗಳು ಮತ್ತು ಮುಂದಿನ ದಿನಾಂಕವನ್ನು ದಾಖಲಿಸಲು ಪ್ರತಿ ಭೇಟಿಗೆ MCP ಕಾರ್ಡ್ ತರಲು ಕುಟುಂಬಗಳಿಗೆ ನೆನಪಿಸಿ.',
        'ತಪ್ಪಿಹೋದ ಲಸಿಕೆಗಳನ್ನು ಫಾಲೋ-ಅಪ್ ಮಾಡಿ ಮತ್ತು ಲಸಿಕೆಯ ನಂತರ ತೀವ್ರ ಪ್ರತಿಕ್ರಿಯೆ (AEFI) ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ANM / ವೈದ್ಯಾಧಿಕಾರಿಗೆ ತಿಳಿಸಿ.',
      ],
      referralTrigger:
        'ಲಸಿಕೆಯ ನಂತರ ತೀವ್ರ ಜ್ವರ, ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ತೀವ್ರ ಅಸ್ವಸ್ಥತೆ ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ANM / PHC ವೈದ್ಯಾಧಿಕಾರಿಗೆ ತಿಳಿಸಿ.',
    },
  },
  {
    id: 'nhm-child-diarrhoea',
    title: 'MoHFW / NHM Childhood Diarrhoea Management & Referral Guidelines',
    authority: 'Ministry of Health & Family Welfare (MoHFW) / NHM',
    section: 'ORS Counselling & Dehydration Danger Signs',
    pageRef: 'IMNCI / IDCF Community Worker Protocol',
    sourceUrl: 'https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=1179&lid=363',
    versionDate: '2024-01',
    status: 'current',
    keywords: [
      'diarrhoea', 'diarrhea', 'ors', 'dehydration', 'child', 'loose motion', 'sunken eyes',
      'blood in stool', 'zinc', 'ಭೇದಿ', 'ಒಆರ್‌ಎಸ್', 'ನಿರ್ಜಲೀಕರಣ', 'ಮಗು', 'ರಕ್ತ ಭೇದಿ',
    ],
    en: {
      summary:
        'For children with diarrhoea, ASHA workers counsel caregivers on preparing ORS safely with clean water, continuing breastfeeding/feeding, and recognising dehydration danger signs that require urgent medical referral.',
      steps: [
        'Demonstrate preparing ORS using the full packet in the recommended volume of clean drinking water as printed on the ORS packet, and give frequent small sips.',
        'Advise continuing breastfeeding and age-appropriate soft fluids/foods.',
        'Check for danger signs: lethargy or unconsciousness, inability to drink, sunken eyes, blood in stool, persistent vomiting, or diarrhoea lasting more than 14 days.',
      ],
      referralTrigger:
        'Urgent referral to PHC / CHC: Child unable to drink, lethargic/unconscious, sunken eyes, blood in stool, or persistent vomiting.',
    },
    kn: {
      summary:
        'ಭೇದಿ ಇರುವ ಮಕ್ಕಳಿಗೆ ಶುದ್ಧ ನೀರಿನಲ್ಲಿ ORS ತಯಾರಿಸುವ ವಿಧಾನ, ತಾಯಿ ಹಾಲು/ಆಹಾರ ಮುಂದುವರಿಸುವುದು ಮತ್ತು ನಿರ್ಜಲೀಕರಣದ ಅಪಾಯದ ಚಿಹ್ನೆಗಳನ್ನು ಗುರುತಿಸುವ ಬಗ್ಗೆ ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರು ಪೋಷಕರಿಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತಾರೆ.',
      steps: [
        'ORS ಪ್ಯಾಕೆಟ್ ಮೇಲೆ ಸೂಚಿಸಿದಂತೆ ಶುದ್ಧ ಕುಡಿಯುವ ನೀರಿನಲ್ಲಿ ಪೂರ್ಣ ಪ್ಯಾಕೆಟ್ ಕಲಸಿ, ಸ್ವಲ್ಪ ಸ್ವಲ್ಪವಾಗಿ ಕುಡಿಸಲು ತೋರಿಸಿ.',
        'ಸ್ತನ್ಯಪಾನ ಮತ್ತು ವಯಸ್ಸಿಗೆ ತಕ್ಕ ಮೃದು ಆಹಾರವನ್ನು ಮುಂದುವರಿಸಲು ಸಲಹೆ ನೀಡಿ.',
        'ಅಪಾಯದ ಚಿಹ್ನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ: ಮಂಕುತನ, ನೀರು ಕುಡಿಯಲು ಸಾಧ್ಯವಾಗದಿರುವುದು, ಕಣ್ಣುಗಳು ಒಳಗೆ ಹೋಗಿರುವುದು, ಮಲದಲ್ಲಿ ರಕ್ತ, ಅಥವಾ ನಿರಂತರ ವಾಂತಿ.',
      ],
      referralTrigger:
        'ತಕ್ಷಣದ PHC / CHC ರೆಫರಲ್: ಮಗು ಕುಡಿಯಲು ಅಸಮರ್ಥವಾದರೆ, ಮಂಕಾಗಿದ್ದರೆ, ಕಣ್ಣುಗಳು ಗುಂಡಿ ಬಿದ್ದಿದ್ದರೆ, ಅಥವಾ ಮಲದಲ್ಲಿ ರಕ್ತ ಕಂಡುಬಂದರೆ.',
    },
  },
  {
    id: 'nhm-pnc-mother-newborn',
    title: 'NHM / MoHFW Postnatal Care (PNC) Operational Guidelines',
    authority: 'Ministry of Health & Family Welfare (MoHFW) / NHM',
    section: 'Postnatal Mother & Newborn Follow-up',
    pageRef: 'Maternal & Newborn Health PNC Checklist',
    sourceUrl: 'https://nhm.gov.in/index1.php?lang=1&level=3&sublinkid=184&lid=257',
    versionDate: '2024-01',
    status: 'current',
    keywords: [
      'pnc', 'postnatal', 'postpartum', 'delivery', 'mother', 'breastfeeding', 'bleeding', 'fever',
      'ಪ್ರಸವೋತ್ತರ', 'ಬಾಣಂತಿ', 'ಹೆರಿಗೆ ನಂತರ', 'ಸ್ತನ್ಯಪಾನ', 'ರಕ್ತಸ್ರಾವ',
    ],
    en: {
      summary:
        'Postnatal home visits monitor both the mother and newborn for recovery, exclusive breastfeeding, nutrition, and early detection of postpartum complications.',
      steps: [
        'Ask the mother about heavy bleeding, foul-smelling discharge, fever, breast engorgement, or pain.',
        'Support early and exclusive breastfeeding and advise nutritious diet and rest.',
        'Link the newborn to HBNC visits and birth-dose / UIP immunisation follow-up.',
      ],
      referralTrigger:
        'Immediate referral to PHC / FRU: Excessive postpartum bleeding, high fever, foul-smelling discharge, or severe abdominal pain.',
    },
    kn: {
      summary:
        'ಪ್ರಸವೋತ್ತರ ಮನೆ ಭೇಟಿಗಳಲ್ಲಿ ತಾಯಿ ಮತ್ತು ನವಜಾತ ಶಿಶುವಿನ ಚೇತರಿಕೆ, ಸಂಪೂರ್ಣ ಸ್ತನ್ಯಪಾನ, ಪೌಷ್ಟಿಕ ಆಹಾರ ಮತ್ತು ಪ್ರಸವೋತ್ತರ ತೊಂದರೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ.',
      steps: [
        'ತಾಯಿಗೆ ತೀವ್ರ ರಕ್ತಸ್ರಾವ, ದುರ್ವಾಸನೆಯ ಸ್ರಾವ, ಜ್ವರ, ಅಥವಾ ಸ್ತನ ನೋವು ಇದೆಯೇ ಎಂದು ಕೇಳಿ.',
        'ತಾಯಿ ಹಾಲುಣಿಸುವಿಕೆಗೆ ಬೆಂಬಲ ನೀಡಿ ಮತ್ತು ಪೌಷ್ಟಿಕ ಆಹಾರ ಹಾಗೂ ವಿಶ್ರಾಂತಿಗೆ ಸಲಹೆ ನೀಡಿ.',
        'ಮಗುವನ್ನು HBNC ಭೇಟಿಗಳು ಮತ್ತು ಲಸಿಕಾಕರಣ ಫಾಲೋ-ಅಪ್‌ಗೆ ಜೋಡಿಸಿ.',
      ],
      referralTrigger:
        'ತಕ್ಷಣದ PHC / FRU ರೆಫರಲ್: ಅತಿಯಾದ ರಕ್ತಸ್ರಾವ, ತೀವ್ರ ಜ್ವರ, ದುರ್ವಾಸನೆಯ ಸ್ರಾವ, ಅಥವಾ ತೀವ್ರ ಹೊಟ್ಟೆ ನೋವು.',
    },
  },
]
