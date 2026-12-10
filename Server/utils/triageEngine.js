/**
 * MediConnect Clinical Innovation #1:
 * Smart Symptom Triage & Doctor Recommendation Engine + Specialty Fee Fairness Analyzer
 */

export const SYMPTOM_CATALOG = [
  { id: 'chest_pain', label: 'Chest Tightness / Palpitations', specialty: 'Cardiology', weight: 88, urgency: 'urgent' },
  { id: 'shortness_breath', label: 'Shortness of Breath', specialty: 'Cardiology', weight: 85, urgency: 'urgent' },
  { id: 'high_bp', label: 'High Blood Pressure Monitoring', specialty: 'Cardiology', weight: 55, urgency: 'moderate' },
  { id: 'migraine', label: 'Severe Migraine / Dizziness', specialty: 'Neurology', weight: 72, urgency: 'moderate' },
  { id: 'numbness', label: 'Tingling / Nerve Numbness', specialty: 'Neurology', weight: 78, urgency: 'urgent' },
  { id: 'skin_rash', label: 'Persistent Skin Rash / Eczema', specialty: 'Dermatology', weight: 38, urgency: 'routine' },
  { id: 'acne_allergy', label: 'Allergic Hives / Skin Allergy', specialty: 'Dermatology', weight: 52, urgency: 'moderate' },
  { id: 'joint_pain', label: 'Joint Stiffness / Knee Injury', specialty: 'Orthopedics', weight: 56, urgency: 'moderate' },
  { id: 'back_pain', label: 'Chronic Lower Back Pain', specialty: 'Orthopedics', weight: 48, urgency: 'routine' },
  { id: 'child_fever', label: 'Pediatric Fever / Vaccination', specialty: 'Pediatrics', weight: 68, urgency: 'moderate' },
  { id: 'ear_sinus', label: 'Earache / Chronic Sinusitis', specialty: 'ENT', weight: 45, urgency: 'routine' },
  { id: 'blurred_vision', label: 'Blurred Vision / Eye Strain', specialty: 'Ophthalmology', weight: 62, urgency: 'moderate' },
  { id: 'general_checkup', label: 'Annual Health Checkup / Fatigue', specialty: 'General Medicine', weight: 25, urgency: 'routine' },
  { id: 'persistent_fever', label: 'Persistent Fever & Cough', specialty: 'General Medicine', weight: 64, urgency: 'moderate' },
];

export const evaluateTriage = (symptoms = [], reasonText = '') => {
  const normalizedList = Array.isArray(symptoms)
    ? symptoms.map((s) => String(s).toLowerCase().trim())
    : [];
  const combinedText = `${normalizedList.join(' ')} ${String(reasonText || '').toLowerCase()}`;

  const matchedItems = SYMPTOM_CATALOG.filter(
    (item) =>
      normalizedList.includes(item.id) ||
      normalizedList.includes(item.label.toLowerCase()) ||
      combinedText.includes(item.id.replace('_', ' ')) ||
      combinedText.includes(item.specialty.toLowerCase())
  );

  // Additional keyword heuristics if user typed free-text symptoms
  const keywordMap = [
    { re: /(chest|heart|palpitation|cardiac|breath)/, specialty: 'Cardiology', score: 85 },
    { re: /(migraine|headache|seizure|nerve|dizz)/, specialty: 'Neurology', score: 72 },
    { re: /(skin|rash|acne|eczema|itch|derma)/, specialty: 'Dermatology', score: 40 },
    { re: /(bone|knee|fracture|joint|spine|back|ortho)/, specialty: 'Orthopedics', score: 56 },
    { re: /(child|baby|infant|pediatric|vaccine)/, specialty: 'Pediatrics', score: 66 },
    { re: /(ear|nose|throat|sinus|tonsil|hearing)/, specialty: 'ENT', score: 48 },
    { re: /(eye|vision|blur|cataract|ocular)/, specialty: 'Ophthalmology', score: 60 },
  ];

  const specialtyScores = {};
  let maxWeight = 25;

  for (const item of matchedItems) {
    specialtyScores[item.specialty] = (specialtyScores[item.specialty] || 0) + item.weight;
    if (item.weight > maxWeight) maxWeight = item.weight;
  }

  for (const kw of keywordMap) {
    if (kw.re.test(combinedText)) {
      specialtyScores[kw.specialty] = (specialtyScores[kw.specialty] || 0) + kw.score;
      if (kw.score > maxWeight) maxWeight = kw.score;
    }
  }

  const rankedSpecialties = Object.entries(specialtyScores)
    .sort((a, b) => b[1] - a[1])
    .map(([spec]) => spec);

  const primarySpecialty = rankedSpecialties[0] || 'General Medicine';
  const secondarySpecialty = rankedSpecialties[1] || 'General Medicine';

  // Multi-symptom compounding bump
  const triageScore = Math.min(98, maxWeight + Math.max(0, matchedItems.length - 1) * 6);
  let triageUrgency = 'routine';
  let advisory = 'Routine clinical consultation recommended within the next 3–7 days.';

  if (triageScore >= 78) {
    triageUrgency = 'urgent';
    advisory =
      'High-priority symptoms detected. Book the earliest available specialist slot today, or seek emergency care (ER) immediately if symptoms worsen.';
  } else if (triageScore >= 50) {
    triageUrgency = 'moderate';
    advisory = 'Prompt specialist evaluation advised within 24–72 hours. Consider uploading prior lab reports.';
  }

  return {
    triageUrgency,
    triageScore,
    recommendedSpecialties: Array.from(new Set([primarySpecialty, secondarySpecialty])),
    advisory,
  };
};

export const computeSpecialtyMedians = (doctors = []) => {
  const bySpec = {};
  for (const doc of doctors) {
    const spec = doc.specialization || 'General Medicine';
    if (!bySpec[spec]) bySpec[spec] = [];
    bySpec[spec].push(Number(doc.fees) || 0);
  }

  const medians = {};
  for (const [spec, fees] of Object.entries(bySpec)) {
    const sorted = [...fees].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medians[spec] =
      sorted.length % 2 !== 0
        ? sorted[mid]
        : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return medians;
};

export const getFeeFairness = (fee, medianFee) => {
  if (!medianFee || medianFee <= 0) {
    return { label: 'Standard Rate', deltaPct: 0, tier: 'fair' };
  }
  const deltaPct = Math.round(((fee - medianFee) / medianFee) * 100);
  if (deltaPct <= -10) {
    return { label: 'Value Rate', deltaPct, tier: 'value' };
  }
  if (deltaPct <= 15) {
    return { label: 'Fair Market', deltaPct, tier: 'fair' };
  }
  return { label: 'Premium Specialist', deltaPct, tier: 'premium' };
};

export const scoreDoctorForPatient = (doctor, triage, preferences = {}, specialtyMedian = 100) => {
  const { city = '', consultationType = '' } = preferences;
  const [primarySpec, secondarySpec] = triage.recommendedSpecialties || [];

  // 1. Specialty Fit (50 pts)
  let specPoints = 15;
  if (doctor.specialization === primarySpec) {
    specPoints = 50;
  } else if (doctor.specialization === secondarySpec) {
    specPoints = 35;
  } else if (doctor.specialization === 'General Medicine') {
    specPoints = 25;
  }

  // 2. Experience & Slots (25 pts)
  const expPoints = Math.min(15, Math.round((Number(doctor.experience) || 0) * 1.1));
  const slotPoints = Math.min(10, (doctor.availableSlots?.length || 0) * 2);

  // 3. Fee Fairness & Preference Bonus (15 pts)
  const fairness = getFeeFairness(doctor.fees, specialtyMedian);
  let feePoints = fairness.tier === 'value' ? 15 : fairness.tier === 'fair' ? 12 : 8;
  if (city && doctor.city?.toLowerCase().includes(city.toLowerCase())) {
    feePoints = Math.min(15, feePoints + 3);
  }
  if (consultationType && doctor.consultationTypes?.includes(consultationType)) {
    feePoints = Math.min(15, feePoints + 2);
  }

  // 4. Patient Rating (10 pts)
  const ratingPoints = Math.round(((Number(doctor.rating) || 4.5) / 5) * 10);

  const matchScore = Math.min(99, Math.max(35, specPoints + expPoints + slotPoints + feePoints + ratingPoints));
  return {
    matchScore,
    feeFairness: fairness,
    specialtyMedian,
  };
};

