/**
 * HerbSafe seed data.
 *
 * IMPORTANT (read before demo/defense):
 * This dataset is a STARTER/PROTOTYPE dataset built for academic demonstration
 * of the system architecture (DB -> Rule Engine -> AI explainer). Interaction
 * entries reflect commonly cited pharmacological associations in herbal-medicine
 * literature, but the `reference` table uses generic source *types* rather than
 * fabricated specific citations. Before any real-world or clinical use, every
 * interaction record must be verified against authoritative sources (Ghana FDA
 * Herbal Medicines Guidelines, WHO Traditional Medicine Strategy, peer-reviewed
 * pharmacology literature) by a qualified pharmacist. The `evidence_level` field
 * exists precisely to make this uncertainty visible in the UI rather than hidden.
 */

const { createPool } = require('./db');
require('dotenv').config();

const pool = createPool();

const severities = [
  { severity_id: 'S001', severity_name: 'Low', severity_rank: 1, icon: 'check', ui_display: 'Low Risk', ui_display_tw: 'Asiane Ketewa' },
  { severity_id: 'S002', severity_name: 'Moderate', severity_rank: 2, icon: 'warning', ui_display: 'Use with Caution', ui_display_tw: 'Fa Ho Yiye' },
  { severity_id: 'S003', severity_name: 'High', severity_rank: 3, icon: 'cross', ui_display: 'High Risk', ui_display_tw: 'Asiane Kese' },
  { severity_id: 'S004', severity_name: 'Contraindicated', severity_rank: 4, icon: 'no-entry', ui_display: 'Do Not Use Together', ui_display_tw: 'Mfa Wonka Bom' },
  // Rank 0: an absence of evidence, not a point on the severity scale.
  { severity_id: 'S005', severity_name: 'Insufficient Data', severity_rank: 0, icon: 'question', ui_display: 'Not Enough Evidence', ui_display_tw: 'Adanse Nnooso' },
];

const references = [
  { reference_id: 'R001', title: 'Herb-Drug Interactions: A Systematic Review (general pharmacology literature)', year: 2023 },
  { reference_id: 'R002', title: 'WHO Traditional Medicine Strategy', year: 2025 },
  { reference_id: 'R003', title: 'Ghana FDA Herbal Medicines Safety Guidelines', year: 2024 },
  { reference_id: 'R004', title: 'Clinical review: coagulation-active herbs and anticoagulant/antiplatelet drugs', year: 2022 },
  { reference_id: 'R005', title: 'Review: antidiabetic herbs and glycaemic-control medication', year: 2021 },
  { reference_id: 'R006', title: 'Review: hypotensive herbs and antihypertensive medication', year: 2022 },
  { reference_id: 'R007', title: 'West African ethnobotanical / traditional-use pharmacology survey', year: 2023 },
  { reference_id: 'R008', title: 'Case reports and pharmacovigilance data on serotonergic herb-drug combinations', year: 2020 },
  { reference_id: 'R009', title: 'Cardioactive plant constituents and cardiac glycoside literature', year: 2021 },
  { reference_id: 'R010', title: 'Limited/preliminary data - no controlled human trials identified', year: 2024 },
];

// 20 herbs commonly used/available in Ghana / West Africa
const herbs = [
  { herb_id: 'H001', herb_name: 'Moringa', local_name: 'Moringa', description: 'Nutritious medicinal plant used for diabetes and hypertension.', description_tw: 'Aduro dua a wɔde di dwa ma sika nyarewa ne mogya bɔ mmoroso.' },
  { herb_id: 'H002', herb_name: 'Neem', local_name: 'Nim', description: 'Herbal plant commonly used for malaria and skin infections.', description_tw: 'Aduro dua a wɔde sa atiridii ne honam ani yare.' },
  { herb_id: 'H003', herb_name: 'Ginger', local_name: 'Akakaduro', description: 'Used for nausea, colds, and digestion.', description_tw: 'Wɔde sa yamtuo, ahomeka, ne aduane a ɛnyɛ mmerɛw wɔ yafunu mu.' },
  { herb_id: 'H004', herb_name: 'Garlic', local_name: 'Galik', description: 'Used for cardiovascular health and immunity.', description_tw: 'Wɔde di dwa ma akoma ne mogya akwan, ɛboa nso ho banbɔ.' },
  { herb_id: 'H005', herb_name: 'Prekese', local_name: 'Prekese', description: 'Traditional Ghanaian herb used in soups and diabetes management.', description_tw: 'Aburo aduro a wɔde noa nkwan na ɛboa sika nyarewa so.' },
  { herb_id: 'H006', herb_name: 'Turmeric', local_name: 'Turmeric', description: 'Root spice with anti-inflammatory properties, used traditionally for pain and digestion.', description_tw: 'Nhaban ntini a wɔde tew ɔyaw ne yafunu mu haw.' },
  { herb_id: 'H007', herb_name: 'Hibiscus', local_name: 'Sobolo', description: 'Flower infusion widely consumed as a drink; traditionally used to support blood pressure control.', description_tw: 'Nhwiren a wɔde noa nsu nom, ɛboa mogya bɔ mmoroso so.' },
  { herb_id: 'H008', herb_name: 'Aloe Vera', local_name: 'Aloe', description: 'Succulent plant used topically for skin and orally as a mild laxative/digestive aid.', description_tw: 'Aduro dua a wɔde sa honam ani yare ne yafunu mu haw.' },
  { herb_id: 'H009', herb_name: 'Cinnamon', local_name: 'Cinnamon', description: 'Bark spice traditionally used to support blood sugar control and as a digestive aid.', description_tw: 'Dua bark a wɔde boa sika mogya so ne aduane annyi.' },
  { herb_id: 'H010', herb_name: 'Bitter Kola', local_name: 'Bese', description: 'Nut chewed traditionally as a stimulant and for cough/throat relief.', description_tw: 'Aba a wɔka de ma ahoɔden na ɛboa wahoo.' },
  { herb_id: 'H011', herb_name: 'Soursop', local_name: 'Aluguntugui', description: 'Fruit and leaf infusion used traditionally for general wellness and blood pressure support.', description_tw: 'Aba ne nhaban a wɔde noa nsu boa akwahosan.' },
  { herb_id: 'H012', herb_name: 'Bitter Leaf', local_name: 'Awonwono', description: 'Leafy vegetable/herb traditionally used for diabetes and malaria management.', description_tw: 'Nhaban a wɔde boa sika nyarewa ne atiridii so.' },
  { herb_id: 'H013', herb_name: 'Kola Nut', local_name: 'Bese Kanea', description: 'Caffeine-containing nut used traditionally as a stimulant.', description_tw: 'Aba a ɛwɔ caffeine mu a wɔde ma ahoɔden.' },
  { herb_id: 'H014', herb_name: 'Griffonia', local_name: 'Griffonia', description: 'Seed extract rich in 5-HTP, used traditionally to support mood and sleep.', description_tw: 'Aba a wɔde boa adwenem ne nna.' },
  { herb_id: 'H015', herb_name: 'Cassia Alata', local_name: 'Samina Wisa', description: 'Leaf used topically for fungal skin conditions; occasionally taken as a mild laxative.', description_tw: 'Nhaban a wɔde sa honam ani yare ne yafunu mu haw.' },
  { herb_id: 'H016', herb_name: 'Xylopia', local_name: 'Hwentia', description: 'Seed pod spice used traditionally for respiratory complaints and digestion.', description_tw: 'Aba a wɔde sa ahomeka ne yafunu mu haw.' },
  { herb_id: 'H017', herb_name: 'Newbouldia', local_name: 'Sesemasa', description: 'Leaf/bark used traditionally for wound healing and general ailments; limited pharmacological data available.', description_tw: 'Nhaban/bark a wɔde sa akuru.' },
  { herb_id: 'H018', herb_name: 'African Mistletoe', local_name: 'Afe', description: 'Parasitic plant used traditionally for blood pressure and general wellness; contains cardioactive compounds.', description_tw: 'Aduro dua a wɔde boa mogya bɔ mmoroso so.' },
  { herb_id: 'H019', herb_name: 'Cocoa', local_name: 'Kokoo', description: 'Seed used as food and traditionally for mild stimulant and mood-supporting effects.', description_tw: 'Aba a wɔde yɛ aduane ne ahoɔden.' },
  { herb_id: 'H020', herb_name: 'Baobab', local_name: 'Ɔsa', description: 'Fruit pulp rich in Vitamin C, used traditionally as a general immune and digestive tonic.', description_tw: 'Aba mu nam a ɛwɔ Vitamin C, wɔde ma ho banbɔ.' },
];

// 30 common orthodox drugs available in Ghana
const drugs = [
  { drug_id: 'D001', drug_name: 'Glucophage', generic_name: 'Metformin', description: 'Oral medication for Type 2 diabetes.', description_tw: 'Aduro a wɔmene ma asikyire yaree a ɛtɔ SO abien (2).' },
  { drug_id: 'D002', drug_name: 'Norvasc', generic_name: 'Amlodipine', description: 'Medication for hypertension.', description_tw: 'Aduro a wɔde sa mogya bɔ mmoroso.' },
  { drug_id: 'D003', drug_name: 'Aspirin', generic_name: 'Acetylsalicylic Acid', description: 'Blood thinner and pain reliever.', description_tw: 'Aduro a ɛma mogya ho yɛ mmerɛw na ɛtew ɔyaw.' },
  { drug_id: 'D004', drug_name: 'Panadol', generic_name: 'Paracetamol', description: 'Pain and fever reducer.', description_tw: 'Aduro a ɛtew ɔyaw ne huraeɛ.' },
  { drug_id: 'D005', drug_name: 'Coumadin', generic_name: 'Warfarin', description: 'Anticoagulant used to prevent blood clots.', description_tw: 'Aduro a esiw kwan ma mogya antwa mu.' },
  { drug_id: 'D006', drug_name: 'Zestril', generic_name: 'Lisinopril', description: 'ACE inhibitor used for hypertension and heart failure.', description_tw: 'Aduro a wɔde sa mogya bɔ mmoroso ne akoma yare.' },
  { drug_id: 'D007', drug_name: 'Lipitor', generic_name: 'Atorvastatin', description: 'Cholesterol-lowering medication.', description_tw: 'Aduro a ɛtew mogya mu srade.' },
  { drug_id: 'D008', drug_name: 'Losec', generic_name: 'Omeprazole', description: 'Proton pump inhibitor for acid reflux and ulcers.', description_tw: 'Aduro a ɛboa yafunu mu ɔyaw ne akyea.' },
  { drug_id: 'D009', drug_name: 'Amoxil', generic_name: 'Amoxicillin', description: 'Penicillin-based antibiotic.', description_tw: 'Antibiotic a ɛko tia mmoawa.' },
  { drug_id: 'D010', drug_name: 'Cipro', generic_name: 'Ciprofloxacin', description: 'Broad-spectrum antibiotic.', description_tw: 'Antibiotic a ɛko tia mmoawa pii.' },
  { drug_id: 'D011', drug_name: 'Humulin', generic_name: 'Insulin', description: 'Hormone injection used to control blood glucose in diabetes.', description_tw: 'Aduro a wɔde pempem sika mogya mu.' },
  { drug_id: 'D012', drug_name: 'Cozaar', generic_name: 'Losartan', description: 'Angiotensin receptor blocker used for hypertension.', description_tw: 'Aduro a wɔde sa mogya bɔ mmoroso.' },
  { drug_id: 'D013', drug_name: 'Microzide', generic_name: 'Hydrochlorothiazide', description: 'Diuretic used for hypertension and fluid retention.', description_tw: 'Aduro a ɛma nsu firi honam mu.' },
  { drug_id: 'D014', drug_name: 'Zocor', generic_name: 'Simvastatin', description: 'Cholesterol-lowering medication.', description_tw: 'Aduro a ɛtew mogya mu srade.' },
  { drug_id: 'D015', drug_name: 'Synthroid', generic_name: 'Levothyroxine', description: 'Thyroid hormone replacement medication.', description_tw: 'Aduro a wɔde si thyroid ananmu.' },
  { drug_id: 'D016', drug_name: 'Zoloft', generic_name: 'Sertraline', description: 'SSRI antidepressant.', description_tw: 'Aduro a ɛboa adwenem haw so.' },
  { drug_id: 'D017', drug_name: 'Prozac', generic_name: 'Fluoxetine', description: 'SSRI antidepressant.', description_tw: 'Aduro a ɛboa adwenem haw so.' },
  { drug_id: 'D018', drug_name: 'Valium', generic_name: 'Diazepam', description: 'Benzodiazepine used for anxiety and muscle spasm.', description_tw: 'Aduro a ɛboa adwenem haw ne ɔkɔntɔnkye so.' },
  { drug_id: 'D019', drug_name: 'Dilantin', generic_name: 'Phenytoin', description: 'Anticonvulsant used to control seizures.', description_tw: 'Aduro a esiw ɔyare ntwitwa mu.' },
  { drug_id: 'D020', drug_name: 'Lanoxin', generic_name: 'Digoxin', description: 'Cardiac glycoside used for heart failure and arrhythmia.', description_tw: 'Aduro a wɔde sa akoma yare.' },
  { drug_id: 'D021', drug_name: 'Lasix', generic_name: 'Furosemide', description: 'Loop diuretic used for fluid overload and hypertension.', description_tw: 'Aduro a ɛma nsu firi honam mu ntɛmntɛm.' },
  { drug_id: 'D022', drug_name: 'Deltasone', generic_name: 'Prednisolone', description: 'Corticosteroid used for inflammation and immune conditions.', description_tw: 'Aduro a ɛtew ɔyaw ne ɔhonam mu ahoyeraw.' },
  { drug_id: 'D023', drug_name: 'Advil', generic_name: 'Ibuprofen', description: 'NSAID used for pain, fever, and inflammation.', description_tw: 'Aduro a ɛtew ɔyaw ne huraeɛ.' },
  { drug_id: 'D024', drug_name: 'Plavix', generic_name: 'Clopidogrel', description: 'Antiplatelet medication used to prevent blood clots.', description_tw: 'Aduro a esiw kwan ma mogya antwa mu.' },
  { drug_id: 'D025', drug_name: 'Flagyl', generic_name: 'Metronidazole', description: 'Antibiotic/antiprotozoal medication.', description_tw: 'Antibiotic a ɛko tia mmoawa.' },
  { drug_id: 'D026', drug_name: 'Coartem', generic_name: 'Artemether-Lumefantrine', description: 'First-line antimalarial combination therapy.', description_tw: 'Aduro a wɔde sa atiridii.' },
  { drug_id: 'D027', drug_name: 'Avloclor', generic_name: 'Chloroquine', description: 'Antimalarial medication.', description_tw: 'Aduro a wɔde sa atiridii.' },
  { drug_id: 'D028', drug_name: 'Rifadin', generic_name: 'Rifampicin', description: 'Antibiotic used primarily for tuberculosis.', description_tw: 'Aduro a wɔde sa ɔkɔntɔnkye yare.' },
  { drug_id: 'D029', drug_name: 'Nydrazid', generic_name: 'Isoniazid', description: 'Antibiotic used primarily for tuberculosis.', description_tw: 'Aduro a wɔde sa ɔkɔntɔnkye yare.' },
  { drug_id: 'D030', drug_name: 'Ultram', generic_name: 'Tramadol', description: 'Opioid-class pain medication.', description_tw: 'Aduro a ɛtew ɔyaw kɛse.' },
];

// Interaction records. evidence_level flags how solid the association is.
const interactions = [
  { interaction_id: 'I001', herb_id: 'H001', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May increase blood glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Monitor blood glucose closely and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye na bisa ɔdɔkota.' },
  { interaction_id: 'I002', herb_id: 'H001', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May lower blood pressure excessively', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect', recommendation: 'Monitor blood pressure regularly.', recommendation_tw: 'Hwɛ wo mogya bɔ so daa.' },
  { interaction_id: 'I003', herb_id: 'H001', drug_id: 'D005', severity_id: 'S002', reference_id: 'R004', evidence_level: 'traditional-use-caution',
    effect: 'Moringa leaves contain Vitamin K, which may theoretically reduce Warfarin\'s effect', effect_tw: 'Moringa nhaban wɔ Vitamin K a ebetumi ama Warfarin annyɛ adwuma yiye.',
    mechanism: 'Vitamin K antagonism of anticoagulant activity', recommendation: 'Maintain consistent intake if used together and monitor INR with your doctor.', recommendation_tw: 'Di no pɛpɛɛpɛ berɛ biara na bisa ɔdɔkota INR nhwehwɛmu.' },
  { interaction_id: 'I004', herb_id: 'H003', drug_id: 'D003', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya adwiri ho asiane kɔ soro.',
    mechanism: 'Reduced platelet aggregation', recommendation: 'Avoid concurrent use unless advised by a healthcare professional.', recommendation_tw: 'Nfa wɔnka bom gye sɛ ɔdɔkota kyerɛ wo.' },
  { interaction_id: 'I005', herb_id: 'H003', drug_id: 'D005', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya adwiri ho asiane kɔ soro.',
    mechanism: 'Additive antiplatelet/anticoagulant effect', recommendation: 'Avoid concurrent use; consult a healthcare professional before combining.', recommendation_tw: 'Nfa wɔnka bom; bisa ɔdɔkota ansa.' },
  { interaction_id: 'I006', herb_id: 'H003', drug_id: 'D001', severity_id: 'S001', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May mildly enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kakraa.',
    mechanism: 'Possible additive hypoglycaemic effect', recommendation: 'Use with caution and monitor blood glucose.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya mu sika.' },
  { interaction_id: 'I007', herb_id: 'H004', drug_id: 'D005', severity_id: 'S004', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Significant increase in bleeding risk', effect_tw: 'Mogya adwiri ho asiane kɛse kɔ soro.',
    mechanism: 'Potentiates anticoagulant activity', recommendation: 'Combination should generally be avoided.', recommendation_tw: 'Ɛsɛ sɛ wɔnfa wɔnka bom.' },
  { interaction_id: 'I008', herb_id: 'H004', drug_id: 'D024', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya adwiri ho asiane kɔ soro.',
    mechanism: 'Additive antiplatelet effect', recommendation: 'Avoid concurrent use unless advised by a healthcare professional.', recommendation_tw: 'Nfa wɔnka bom gye sɛ ɔdɔkota kyerɛ wo.' },
  { interaction_id: 'I009', herb_id: 'H004', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect', recommendation: 'Monitor blood pressure regularly, especially when starting combined use.', recommendation_tw: 'Hwɛ wo mogya bɔ so daa, titiriw wɔ mfitiaseɛ.' },
  { interaction_id: 'I010', herb_id: 'H002', drug_id: 'D004', severity_id: 'S001', reference_id: 'R003', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara.',
    mechanism: 'Unknown', recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ nsɛnkyerɛnne foforo biara.' },
  { interaction_id: 'I011', herb_id: 'H005', drug_id: 'D001', severity_id: 'S002', reference_id: 'R002', evidence_level: 'traditional-use-caution',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Possible additive effect', recommendation: 'Consult a healthcare professional before combining.', recommendation_tw: 'Bisa ɔdɔkota ansa na woafa wɔnka bom.' },
  { interaction_id: 'I012', herb_id: 'H005', drug_id: 'D002', severity_id: 'S002', reference_id: 'R007', evidence_level: 'traditional-use-caution',
    effect: 'May lower blood pressure further', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect (traditional use data)', recommendation: 'Monitor blood pressure and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya bɔ so na bisa ɔdɔkota.' },
  { interaction_id: 'I013', herb_id: 'H006', drug_id: 'D005', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya adwiri ho asiane kɔ soro.',
    mechanism: 'Curcumin inhibits platelet aggregation and may potentiate anticoagulant effect', recommendation: 'Avoid concurrent use unless advised by a healthcare professional.', recommendation_tw: 'Nfa wɔnka bom gye sɛ ɔdɔkota kyerɛ wo.' },
  { interaction_id: 'I014', herb_id: 'H006', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Monitor blood glucose closely.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye.' },
  { interaction_id: 'I015', herb_id: 'H006', drug_id: 'D024', severity_id: 'S002', reference_id: 'R004', evidence_level: 'emerging-evidence',
    effect: 'May increase bleeding risk', effect_tw: 'Ebetumi ama mogya adwiri ho asiane kɔ soro.',
    mechanism: 'Additive antiplatelet effect', recommendation: 'Use with caution; consult a healthcare professional.', recommendation_tw: 'Fa ho yiye; bisa ɔdɔkota.' },
  { interaction_id: 'I016', herb_id: 'H007', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect', recommendation: 'Monitor blood pressure regularly.', recommendation_tw: 'Hwɛ wo mogya bɔ so daa.' },
  { interaction_id: 'I017', herb_id: 'H007', drug_id: 'D013', severity_id: 'S002', reference_id: 'R006', evidence_level: 'traditional-use-caution',
    effect: 'May affect fluid and electrolyte balance alongside a diuretic', effect_tw: 'Ebetumi asakra nsu ne ntoma a ɛwɔ honam mu.',
    mechanism: 'Combined diuretic-like and hypotensive effect', recommendation: 'Monitor blood pressure and electrolytes; consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya bɔ so ne honam mu ntoma; bisa ɔdɔkota.' },
  { interaction_id: 'I018', herb_id: 'H008', drug_id: 'D020', severity_id: 'S003', reference_id: 'R009', evidence_level: 'well-documented',
    effect: 'Laxative effect of Aloe vera may cause potassium loss, increasing risk of Digoxin toxicity', effect_tw: 'Aloe vera betumi ama potassium kɔ, na ama Digoxin ayɛ ɔhaw.',
    mechanism: 'Hypokalaemia potentiating cardiac glycoside toxicity', recommendation: 'Avoid concurrent use unless advised and monitored by a healthcare professional.', recommendation_tw: 'Nfa wɔnka bom gye sɛ ɔdɔkota hwɛ wo yiye.' },
  { interaction_id: 'I019', herb_id: 'H008', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Monitor blood glucose closely.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye.' },
  { interaction_id: 'I020', herb_id: 'H009', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Monitor blood glucose closely, especially at higher cinnamon doses.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye.' },
  { interaction_id: 'I021', herb_id: 'H009', drug_id: 'D005', severity_id: 'S002', reference_id: 'R004', evidence_level: 'emerging-evidence',
    effect: 'Cassia-type cinnamon coumarin content may increase bleeding risk', effect_tw: 'Cinnamon mu nsuo betumi ama mogya adwiri ho asiane kɔ soro.',
    mechanism: 'Coumarin potentiation of anticoagulant effect', recommendation: 'Use with caution; avoid high doses; consult a healthcare professional.', recommendation_tw: 'Fa ho yiye; bisa ɔdɔkota.' },
  { interaction_id: 'I022', herb_id: 'H010', drug_id: 'D018', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Stimulant effect of bitter kola may counteract sedative effect of diazepam', effect_tw: 'Bese ahoɔden betumi ama Valium annyɛ adwuma yiye.',
    mechanism: 'Pharmacodynamic antagonism (stimulant vs sedative)', recommendation: 'Use with caution and inform your prescriber.', recommendation_tw: 'Fa ho yiye na ka kyerɛ ɔdɔkota.' },
  { interaction_id: 'I023', herb_id: 'H010', drug_id: 'D002', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'May reduce effectiveness of blood pressure medication', effect_tw: 'Ebetumi ama mogya bɔ aduro annyɛ adwuma yiye.',
    mechanism: 'Stimulant properties may counteract antihypertensive effect', recommendation: 'Use with caution and monitor blood pressure.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya bɔ so.' },
  { interaction_id: 'I024', herb_id: 'H011', drug_id: 'D002', severity_id: 'S002', reference_id: 'R010', evidence_level: 'traditional-use-caution',
    effect: 'May lower blood pressure further', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect (traditional use data, limited controlled studies)', recommendation: 'Monitor blood pressure and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya bɔ so na bisa ɔdɔkota.' },
  { interaction_id: 'I025', herb_id: 'H012', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Monitor blood glucose closely and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye na bisa ɔdɔkota.' },
  { interaction_id: 'I026', herb_id: 'H012', drug_id: 'D011', severity_id: 'S003', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'Risk of excessive glucose-lowering when combined with insulin', effect_tw: 'Sika mogya so betumi atew kɛse sɛ wɔde bom Insulin.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Avoid unsupervised combination; requires close medical monitoring.', recommendation_tw: 'Nfa wɔnka bom a ɔdɔkota nhwɛ; ɛhia hwɛsoɔ pɛpɛɛpɛ.' },
  { interaction_id: 'I027', herb_id: 'H012', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect', recommendation: 'Monitor blood pressure regularly.', recommendation_tw: 'Hwɛ wo mogya bɔ so daa.' },
  { interaction_id: 'I028', herb_id: 'H013', drug_id: 'D015', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Caffeine content may reduce absorption of thyroid medication if taken together', effect_tw: 'Caffeine betumi ama thyroid aduro annyɛ adwuma yiye.',
    mechanism: 'Reduced gastrointestinal absorption', recommendation: 'Separate intake by at least 4 hours from thyroid medication.', recommendation_tw: 'Twe ntam nnɔnhwerew 4 wɔ aduro no ne kola nut ntam.' },
  { interaction_id: 'I029', herb_id: 'H013', drug_id: 'D018', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Caffeine may counteract sedative effect', effect_tw: 'Caffeine betumi ama Valium annyɛ adwuma yiye.',
    mechanism: 'Pharmacodynamic antagonism', recommendation: 'Use with caution and inform your prescriber.', recommendation_tw: 'Fa ho yiye na ka kyerɛ ɔdɔkota.' },
  { interaction_id: 'I030', herb_id: 'H013', drug_id: 'D002', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Caffeine may transiently raise blood pressure, counteracting medication', effect_tw: 'Caffeine betumi ama mogya bɔ so kɔ soro kakraa.',
    mechanism: 'Sympathomimetic stimulant effect', recommendation: 'Limit intake and monitor blood pressure.', recommendation_tw: 'Tew ho na hwɛ wo mogya bɔ so.' },
  { interaction_id: 'I031', herb_id: 'H014', drug_id: 'D016', severity_id: 'S004', reference_id: 'R008', evidence_level: 'well-documented',
    effect: 'Risk of serotonin syndrome (agitation, high fever, rapid heart rate)', effect_tw: 'Asiane kɛse wɔ adwenem mu (ahopopo, ɔhyew kɛse, akoma bɔ ntɛm).',
    mechanism: 'Additive serotonergic effect (5-HTP + SSRI)', recommendation: 'Combination should be avoided; consult a healthcare professional immediately if symptoms occur.', recommendation_tw: 'Ɛsɛ sɛ wɔnfa wɔnka bom; sɛ nsɛnkyerɛnne ba a, bisa ɔdɔkota ntɛm.' },
  { interaction_id: 'I032', herb_id: 'H014', drug_id: 'D017', severity_id: 'S004', reference_id: 'R008', evidence_level: 'well-documented',
    effect: 'Risk of serotonin syndrome (agitation, high fever, rapid heart rate)', effect_tw: 'Asiane kɛse wɔ adwenem mu (ahopopo, ɔhyew kɛse, akoma bɔ ntɛm).',
    mechanism: 'Additive serotonergic effect (5-HTP + SSRI)', recommendation: 'Combination should be avoided; consult a healthcare professional immediately if symptoms occur.', recommendation_tw: 'Ɛsɛ sɛ wɔnfa wɔnka bom; sɛ nsɛnkyerɛnne ba a, bisa ɔdɔkota ntɛm.' },
  { interaction_id: 'I033', herb_id: 'H014', drug_id: 'D018', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'May enhance sedative effect', effect_tw: 'Ebetumi ama nna aduro no yɛ adwuma kɛse.',
    mechanism: 'Additive CNS depressant/serotonergic effect', recommendation: 'Use with caution; avoid driving or operating machinery.', recommendation_tw: 'Fa ho yiye; nkyi kar so.' },
  { interaction_id: 'I015b', herb_id: 'H015', drug_id: 'D009', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara.',
    mechanism: 'Unknown / limited systemic absorption data for typical topical use', recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ nsɛnkyerɛnne foforo biara.' },
  { interaction_id: 'I034', herb_id: 'H016', drug_id: 'D004', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara.',
    mechanism: 'Unknown / no controlled studies identified', recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ nsɛnkyerɛnne foforo biara.' },
  { interaction_id: 'I035', herb_id: 'H017', drug_id: 'D023', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'No significant documented interaction identified', effect_tw: 'Wɔnhu haw kɛse biara.',
    mechanism: 'Unknown / very limited pharmacological data available', recommendation: 'Use with caution given limited data; consult a healthcare professional if symptoms occur.', recommendation_tw: 'Fa ho yiye; bisa ɔdɔkota sɛ nsɛnkyerɛnne ba a.' },
  { interaction_id: 'I036', herb_id: 'H018', drug_id: 'D020', severity_id: 'S004', reference_id: 'R009', evidence_level: 'traditional-use-caution',
    effect: 'Mistletoe contains cardioactive compounds that may dangerously interact with cardiac medication', effect_tw: 'Afe wɔ nneɛma a ɛka akoma ho a ebetumi ayɛ ɔhaw kɛse.',
    mechanism: 'Potential additive cardiac glycoside-like activity', recommendation: 'Combination should generally be avoided; consult a cardiologist.', recommendation_tw: 'Ɛsɛ sɛ wɔnfa wɔnka bom; bisa akoma ho dɔkota.' },
  { interaction_id: 'I037', herb_id: 'H018', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'traditional-use-caution',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect (traditional use data)', recommendation: 'Monitor blood pressure closely and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya bɔ so yiye na bisa ɔdɔkota.' },
  { interaction_id: 'I038', herb_id: 'H019', drug_id: 'D020', severity_id: 'S002', reference_id: 'R009', evidence_level: 'limited-data',
    effect: 'Theobromine content may mildly affect cardiac rhythm alongside cardiac medication', effect_tw: 'Kokoo mu nneɛma betumi aka akoma bɔ so kakraa.',
    mechanism: 'Mild additive cardiostimulant effect', recommendation: 'Use in moderation and inform your prescriber.', recommendation_tw: 'Fa ho kakraa na ka kyerɛ ɔdɔkota.' },
  { interaction_id: 'I039', herb_id: 'H019', drug_id: 'D018', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Mild stimulant content may slightly reduce sedative effect', effect_tw: 'Ebetumi ama nna aduro no annyɛ adwuma yiye kakraa.',
    mechanism: 'Mild pharmacodynamic antagonism', recommendation: 'Use in moderation; monitor for reduced sedative effect.', recommendation_tw: 'Fa ho kakraa.' },
  { interaction_id: 'I040', herb_id: 'H020', drug_id: 'D009', severity_id: 'S001', reference_id: 'R003', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara.',
    mechanism: 'Unknown', recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ nsɛnkyerɛnne foforo biara.' },
  { interaction_id: 'I041', herb_id: 'H020', drug_id: 'D026', severity_id: 'S001', reference_id: 'R003', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara.',
    mechanism: 'Unknown', recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ nsɛnkyerɛnne foforo biara.' },
  { interaction_id: 'I042', herb_id: 'H002', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'traditional-use-caution',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya bɔ so tew kɛse.',
    mechanism: 'Additive antihypertensive effect (traditional use data)', recommendation: 'Monitor blood pressure and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya bɔ so na bisa ɔdɔkota.' },
  { interaction_id: 'I043', herb_id: 'H002', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', recommendation: 'Monitor blood glucose closely.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye.' },
  { interaction_id: 'I044', herb_id: 'H003', drug_id: 'D002', severity_id: 'S001', reference_id: 'R006', evidence_level: 'limited-data',
    effect: 'May mildly lower blood pressure', effect_tw: 'Ebetumi ama mogya bɔ so tew kakraa.',
    mechanism: 'Mild additive antihypertensive effect', recommendation: 'Use with caution and monitor blood pressure.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya bɔ so.' },
  { interaction_id: 'I045', herb_id: 'H004', drug_id: 'D001', severity_id: 'S001', reference_id: 'R005', evidence_level: 'limited-data',
    effect: 'May mildly enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kakraa.',
    mechanism: 'Mild additive hypoglycaemic effect', recommendation: 'Use with caution and monitor blood glucose.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya mu sika.' },
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const s of severities) {
      await client.query(
        `INSERT INTO severity (severity_id, severity_name, severity_rank, icon, ui_display, ui_display_tw)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (severity_id) DO NOTHING`,
        [s.severity_id, s.severity_name, s.severity_rank, s.icon, s.ui_display, s.ui_display_tw]
      );
    }

    for (const r of references) {
      await client.query(
        `INSERT INTO reference (reference_id, title, year) VALUES ($1,$2,$3) ON CONFLICT (reference_id) DO NOTHING`,
        [r.reference_id, r.title, r.year]
      );
    }

    for (const h of herbs) {
      await client.query(
        `INSERT INTO herb (herb_id, herb_name, local_name, description, description_tw)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (herb_id) DO NOTHING`,
        [h.herb_id, h.herb_name, h.local_name, h.description, h.description_tw]
      );
    }

    for (const d of drugs) {
      await client.query(
        `INSERT INTO drug (drug_id, drug_name, generic_name, description, description_tw)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (drug_id) DO NOTHING`,
        [d.drug_id, d.drug_name, d.generic_name, d.description, d.description_tw]
      );
    }

    for (const i of interactions) {
      await client.query(
        `INSERT INTO interaction
          (interaction_id, herb_id, drug_id, severity_id, reference_id, effect, effect_tw, mechanism, recommendation, recommendation_tw, evidence_level)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (interaction_id) DO NOTHING`,
        [i.interaction_id, i.herb_id, i.drug_id, i.severity_id, i.reference_id, i.effect, i.effect_tw, i.mechanism, i.recommendation, i.recommendation_tw, i.evidence_level]
      );
    }

    await client.query('COMMIT');
    console.log(`Seed complete: ${herbs.length} herbs, ${drugs.length} drugs, ${severities.length} severities, ${references.length} references, ${interactions.length} interactions.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
