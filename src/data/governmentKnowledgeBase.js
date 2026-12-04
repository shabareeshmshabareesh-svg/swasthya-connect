// Verified Government Knowledge Base for Swasthya Sahayak.
// Rules:
// - Official government sources only (MoHFW, NHM, MoWCD, NHA, JanSuraksha, Labour, Karnataka HFW).
// - Distinguish National vs Karnataka-specific applicability.
// - Never fabricate exact rupee amounts, deadlines, or unverified eligibility.

export const SUGGESTED_QUESTIONS = {
  en: [
    'What benefits are available for ASHA workers?',
    'How can I check my incentive information?',
    'What insurance facilities are available for ASHA workers?',
    'What government schemes support pregnant women?',
    'What facilities are available for newborn babies?',
    'Where can villagers receive free treatment?',
    'What documents are required for Ayushman Bharat PM-JAY?',
  ],
  kn: [
    'ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
    'ನನ್ನ ಪ್ರೋತ್ಸಾಹಧನ (incentive) ಮಾಹಿತಿಯನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸುವುದು?',
    'ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗೆ ಯಾವ ವಿಮಾ ಸೌಲಭ್ಯಗಳು ಇವೆ?',
    'ಗರ್ಭಿಣಿಯರಿಗೆ ಬೆಂಬಲ ನೀಡುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಯಾವುವು?',
    'ನವಜಾತ ಶಿಶುಗಳಿಗೆ ಯಾವ ಸೌಲಭ್ಯಗಳು ಲಭ್ಯವಿವೆ?',
    'ಗ್ರಾಮಸ್ಥರು ಉಚಿತ ಚಿಕಿತ್ಸೆಯನ್ನು ಎಲ್ಲಿ ಪಡೆಯಬಹುದು?',
    'Ayushman Bharat PM-JAY ಯೋಜನೆಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?',
  ],
}

export const GOVERNMENT_KNOWLEDGE_BASE = [
  {
    id: 'nhm-asha-incentives',
    schemeName: 'NHM ASHA Incentives & Performance-Based Support',
    category: 'asha',
    description:
      'Under the National Health Mission (NHM), ASHA workers receive task-based incentives for community health mobilisation, maternal care, immunisation, and disease-control activities.',
    intendedBeneficiaries: 'Accredited Social Health Activists (ASHAs) working under NHM.',
    eligibility:
      'Active ASHA workers selected and registered under the respective State/District NHM programme.',
    benefits:
      'Task-based incentives for antenatal check-up accompaniment, institutional delivery support, Home-Based Newborn Care (HBNC), full immunisation mobilisation, and priority public health tasks. Exact rates vary by activity and state circulars.',
    requiredDocuments:
      'ASHA diary/register, duly verified monthly claim/voucher forms, and linked bank account details registered with the PHC/Block.',
    applicationProcess:
      'Submit monthly activity records and claim forms to the Sub-centre ANM / PHC Medical Officer or Block Community Mobilizer (BCM) for verification and bank transfer.',
    officialSourceName: 'National Health Mission (NHM) – ASHA Programme',
    officialSourceUrl: 'https://nhm.gov.in/index1.php?lang=1&level=1&sublinkid=150&lid=226',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['asha', 'incentive', 'payment', 'honorarium', 'salary', 'money', 'claim', 'nhm', 'voucher'],
  },
  {
    id: 'karnataka-asha-welfare',
    schemeName: 'Karnataka ASHA Fixed Honorarium & State Support',
    category: 'asha',
    description:
      'In Karnataka, ASHA workers receive a state-supported monthly honorarium in addition to central NHM task-based incentives, subject to state government budget circulars.',
    intendedBeneficiaries: 'Registered ASHA workers in Karnataka.',
    eligibility:
      'Active ASHA workers registered under the Karnataka Health & Family Welfare Department / NHM Karnataka.',
    benefits:
      'Monthly state honorarium plus NHM task-based incentives, ASHA drug/HBNC kits, and state welfare notifications. Exact current monthly amounts must be confirmed against the latest state circular.',
    requiredDocuments:
      'ASHA registration ID, monthly work report verified by ANM/PHC, and bank passbook linked with state ASHA portal.',
    applicationProcess:
      'Monthly reports are verified at the PHC / Taluk Health Office and disbursed through the state DBT / ASHA Soft system.',
    officialSourceName: 'Karnataka Health & Family Welfare Department',
    officialSourceUrl: 'https://karhfw.karnataka.gov.in/',
    stateApplicability: 'Karnataka',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'partial-verify-locally',
    keywords: ['karnataka', 'asha', 'honorarium', 'state', 'payment', 'welfare', 'kit', 'ashasoft'],
  },
  {
    id: 'pmjjby-asha',
    schemeName: 'Pradhan Mantri Jeevan Jyoti Bima Yojana (PMJJBY)',
    category: 'asha',
    description:
      'A government-backed one-year renewable life insurance scheme offering life cover in case of death due to any reason.',
    intendedBeneficiaries: 'Eligible bank/post-office account holders aged 18–50 years, including ASHA workers.',
    eligibility:
      'Individuals aged 18 to 50 years with an active savings bank or post office account and Aadhaar/KYC consent for auto-debit.',
    benefits:
      'Life insurance cover of ₹2 lakh payable to the nominee upon the insured member’s death. Check with your Block Health Office whether state NHM subsidises the annual premium for ASHAs.',
    requiredDocuments:
      'Savings bank account, Aadhaar card / KYC document, nominee details, and consent-cum-declaration form.',
    applicationProcess:
      'Enroll through your bank branch, bank mitr, or net-banking, or via the District/Block ASHA Nodal Officer if enrolled in a group drive.',
    officialSourceName: 'JanSuraksha Portal (Dept. of Financial Services, Govt. of India)',
    officialSourceUrl: 'https://jansuraksha.gov.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['pmjjby', 'insurance', 'life', 'asha', 'cover', 'jeevan', 'jyoti', 'nominee'],
  },
  {
    id: 'pmsby-asha',
    schemeName: 'Pradhan Mantri Suraksha Bima Yojana (PMSBY)',
    category: 'asha',
    description:
      'A government-backed accidental death and disability insurance scheme renewed annually.',
    intendedBeneficiaries: 'Eligible bank/post-office account holders aged 18–70 years, including ASHA workers.',
    eligibility:
      'Individuals aged 18 to 70 years with an active savings bank or post office account and consent for annual auto-debit.',
    benefits:
      'Accidental death cover and total permanent disability cover of ₹2 lakh, and partial permanent disability cover of ₹1 lakh, as per scheme rules.',
    requiredDocuments:
      'Savings bank account, Aadhaar/KYC details, nominee details, and enrollment consent form.',
    applicationProcess:
      'Apply at your bank branch, via bank mitr, or through your Block Health Office if facilitated for ASHA workers.',
    officialSourceName: 'JanSuraksha Portal (Dept. of Financial Services, Govt. of India)',
    officialSourceUrl: 'https://jansuraksha.gov.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['pmsby', 'accident', 'insurance', 'suraksha', 'asha', 'disability', 'cover'],
  },
  {
    id: 'pmsym-pension',
    schemeName: 'Pradhan Mantri Shram Yogi Maan-Dhan (PM-SYM)',
    category: 'asha',
    description:
      'A voluntary and contributory pension scheme for unorganised sector workers providing an assured monthly pension after age 60.',
    intendedBeneficiaries: 'Eligible unorganised/frontline workers aged 18–40 years (verify ASHA eligibility under current state/central norms).',
    eligibility:
      'Age 18–40 years, monthly income up to ₹15,000, not covered under EPFO/ESIC/NPS, and not an income-tax payer.',
    benefits:
      'Assured minimum monthly pension of ₹3,000 after attaining the age of 60 years, with matching central government contribution.',
    requiredDocuments:
      'Aadhaar card and savings bank account / Jan Dhan account (IFSC).',
    applicationProcess:
      'Enroll at the nearest Common Service Centre (CSC) or via the official Maan-Dhan portal.',
    officialSourceName: 'Ministry of Labour & Employment – Maan-Dhan Portal',
    officialSourceUrl: 'https://maandhan.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['pension', 'pmsym', 'maandhan', 'retirement', 'asha', 'old age', '60'],
  },
  {
    id: 'pmmvy-maternal',
    schemeName: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    category: 'community',
    description:
      'A maternity benefit programme providing partial wage-loss compensation and nutrition support for pregnant women and lactating mothers.',
    intendedBeneficiaries: 'Eligible pregnant women and lactating mothers (for first living child, and second child if a girl, per revised Mission Shakti guidelines).',
    eligibility:
      'Pregnant women and lactating mothers meeting socio-economic/category criteria under PMMVY (confirm exact current category list with Anganwadi/PHC).',
    benefits:
      'Direct Benefit Transfer (DBT) maternity cash installments into the beneficiary’s bank/post-office account upon meeting ANC and immunisation milestones.',
    requiredDocuments:
      'MCP (Mother and Child Protection) card, Aadhaar card, bank/post office passbook linked with Aadhaar, and category eligibility proof if required.',
    applicationProcess:
      'Register through the nearest Anganwadi Centre (AWC) or authorised health facility / ASHA & AWW support.',
    officialSourceName: 'Ministry of Women and Child Development (MoWCD)',
    officialSourceUrl: 'https://wcd.nic.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['pmmvy', 'pregnant', 'pregnancy', 'maternal', 'mother', 'matru', 'vandana', 'maternity', 'cash'],
  },
  {
    id: 'jsy-delivery',
    schemeName: 'Janani Suraksha Yojana (JSY)',
    category: 'community',
    description:
      'A safe motherhood intervention under NHM to reduce maternal and neonatal mortality by promoting institutional delivery among pregnant women.',
    intendedBeneficiaries: 'Pregnant women delivering in government or accredited private health facilities (especially BPL/SC/ST and LPS/HPS norms).',
    eligibility:
      'Pregnant women meeting state-specific JSY eligibility criteria (Low Performing vs High Performing States norms; confirm local criteria with ANM/PHC).',
    benefits:
      'Cash assistance to the mother for institutional delivery, plus ASHA incentive for antenatal care and delivery accompaniment.',
    requiredDocuments:
      'MCP card, JSY card / BPL or caste certificate where applicable, Aadhaar, and bank account details.',
    applicationProcess:
      'Register early during pregnancy with the ASHA/ANM and deliver at a government or JSY-accredited hospital; payment is transferred via DBT.',
    officialSourceName: 'National Health Mission (NHM) – JSY',
    officialSourceUrl: 'https://nhm.gov.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['jsy', 'janani', 'suraksha', 'delivery', 'pregnant', 'maternal', 'institutional', 'hospital'],
  },
  {
    id: 'jssk-free-care',
    schemeName: 'Janani Shishu Suraksha Karyakram (JSSK)',
    category: 'community',
    description:
      'Entitles all pregnant women delivering in public health institutions and sick infants up to one year of age to completely free and cashless healthcare.',
    intendedBeneficiaries: 'All pregnant women (including postnatal up to 6 weeks) and sick newborns/infants up to 1 year of age at public health facilities.',
    eligibility:
      'Available to every pregnant woman and sick newborn/infant up to 1 year visiting government health institutions—no income/BPL restriction.',
    benefits:
      'Free normal and C-section delivery, free drugs and consumables, free diagnostics, free diet during stay, free blood provision if needed, and free transport (home-to-facility, referral, and drop-back).',
    requiredDocuments:
      'MCP card / registration slip at the government health facility (no user fees are charged).',
    applicationProcess:
      'Visit any Government Sub-centre, PHC, CHC, or District Hospital, or call 102/108 ambulance for free transport.',
    officialSourceName: 'Ministry of Health & Family Welfare / NHM – JSSK',
    officialSourceUrl: 'https://nhm.gov.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['jssk', 'newborn', 'baby', 'infant', 'pregnant', 'free', 'delivery', 'transport', 'ambulance', 'treatment'],
  },
  {
    id: 'ab-pmjay',
    schemeName: 'Ayushman Bharat – Pradhan Mantri Jan Arogya Yojana (AB-PMJAY)',
    category: 'community',
    description:
      'World’s largest government-funded health assurance scheme providing cashless secondary and tertiary hospitalisation cover at empanelled public and private hospitals.',
    intendedBeneficiaries: 'Eligible vulnerable families (SECC/RSBY criteria, senior citizens 70+ under expanded rules, and eligible ASHA/AWW/AWH families where notified).',
    eligibility:
      'Verify beneficiary status using mobile number/ration card/Aadhaar on the official PM-JAY portal or with an Ayushman Mitra (do not assume eligibility without checking).',
    benefits:
      'Cashless hospitalisation cover up to ₹5 lakh per eligible family per year for covered secondary and tertiary procedures, including pre- and post-hospitalisation expenses.',
    requiredDocuments:
      'Ayushman Card (PM-JAY e-card), Aadhaar card, and Ration Card / family ID for verification at the hospital.',
    applicationProcess:
      'Check eligibility at an empanelled hospital Ayushman Mitra desk, CSC, or official PM-JAY portal/app to generate the Ayushman Card.',
    officialSourceName: 'National Health Authority (NHA) – PM-JAY',
    officialSourceUrl: 'https://pmjay.gov.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['ayushman', 'pmjay', 'insurance', 'hospital', 'cashless', 'treatment', '5 lakh', 'card', 'asha'],
  },
  {
    id: 'uip-immunisation',
    schemeName: 'Universal Immunisation Programme (UIP) & Public Health Services',
    category: 'community',
    description:
      'Provides free routine vaccinations to all children and pregnant women, along with free primary care at Ayushman Arogya Mandirs, PHCs, CHCs, and District Hospitals.',
    intendedBeneficiaries: 'All infants, children, pregnant women, and community members seeking public healthcare.',
    eligibility:
      'Universal and free at all government health centres and Village Health & Nutrition Days (VHND).',
    benefits:
      'Free vaccines against vaccine-preventable diseases (BCG, OPV, Pentavalent, Rotavirus, PCV, Measles-Rubella, Td, etc.), free OPD consultations, essential medicines, and basic lab tests.',
    requiredDocuments:
      'MCP (Mother and Child Protection) card for immunisation tracking; OPD slip at government clinics.',
    applicationProcess:
      'Attend scheduled VHND / Anganwadi immunisation sessions or visit the nearest Sub-centre, PHC, CHC, or District Hospital.',
    officialSourceName: 'Ministry of Health & Family Welfare (MoHFW)',
    officialSourceUrl: 'https://mohfw.gov.in/',
    stateApplicability: 'National',
    lastVerifiedDate: '2026-11-01',
    language: 'en',
    verificationStatus: 'verified-reference',
    keywords: ['immunisation', 'immunization', 'vaccine', 'uip', 'child', 'baby', 'free', 'treatment', 'phc', 'chc', 'hospital', 'vhnd'],
  },
]
