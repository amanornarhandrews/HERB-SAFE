/*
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
 *
 * NOTE ON SCHEMA CHANGE: the `interaction` table now includes five additional
 * columns not present in the original prototype: mechanism_tw, ui_display,
 * ui_display_tw, guidance, guidance_tw. Run a matching migration, e.g.:
 *   ALTER TABLE interaction
 *     ADD COLUMN mechanism_tw TEXT,
 *     ADD COLUMN ui_display TEXT,
 *     ADD COLUMN ui_display_tw TEXT,
 *     ADD COLUMN guidance TEXT,
 *     ADD COLUMN guidance_tw TEXT;
 * before running this seed script, or the INSERT below will fail.
 */

const { createPool } = require('./db');
require('dotenv').config();

const pool = createPool();

const severities = [
  { 
    severity_id: 'S001', 
    severity_name: 'Low', 
    severity_rank: 1, 
    icon: 'check', 
    ui_display: 'Low Risk', 
    ui_display_tw: 'Asiane no sua' 
  },

  { 
    severity_id: 'S002', 
    severity_name: 'Moderate', 
    severity_rank: 2, 
    icon: 'warning', 
    ui_display: 'Use with Caution', 
    ui_display_tw: 'Fa Ahwɛyiye' 
  },

  { 
    severity_id: 'S003', 
    severity_name: 'High', 
    severity_rank: 3, 
    icon: 'cross', 
    ui_display: 'High Risk', 
    ui_display_tw: 'Asiane Kɛse' 
  },

  { 
    severity_id: 'S004', 
    severity_name: 'Contraindicated', 
    severity_rank: 4, 
    icon: 'no-entry', 
    ui_display: 'Do Not Use Together', 
    ui_display_tw: 'Mfa Nka Bom' 
  },

  { 
    severity_id: 'S005', 
    severity_name: 'Insufficient Data', 
    severity_rank: 0, 
    icon: 'question', 
    ui_display: 'Not Enough Evidence', 
    ui_display_tw: 'Adanse A Ɛnnɔɔso' 
  },
];


const references = [
{
  reference_id: 'R001',
  title: 'Herb-Drug Interactions: A Systematic Review (General Pharmacology Literature)',
  organization: 'Scientific Literature Review',
  source_type: 'Research Review',
  year: 2023,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R002',
  title: 'WHO Traditional Medicine Strategy',
  organization: 'World Health Organization',
  source_type: 'Guideline',
  year: 2025,
  reference_url: 'https://www.who.int/teams/integrated-health-services/traditional-complementary-and-integrative-medicine'
},
{
  reference_id: 'R003',
  title: 'Ghana FDA Herbal Medicines Safety Guidelines',
  organization: 'Ghana Food and Drugs Authority',
  source_type: 'Safety Guideline',
  year: 2024,
  reference_url: 'https://fdaghana.gov.gh'
},
{
  reference_id: 'R004',
  title: 'Clinical Review: Coagulation-Active Herbs and Anticoagulant/Antiplatelet Drugs',
  organization: 'Clinical Pharmacology Literature',
  source_type: 'Clinical Review',
  year: 2022,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R005',
  title: 'Review: Antidiabetic Herbs and Glycaemic-Control Medication',
  organization: 'Pharmacology Literature',
  source_type: 'Research Review',
  year: 2021,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R006',
  title: 'Review: Hypotensive Herbs and Antihypertensive Medication',
  organization: 'Pharmacology Literature',
  source_type: 'Research Review',
  year: 2022,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R007',
  title: 'West African Ethnobotanical and Traditional-Use Pharmacology Survey',
  organization: 'Ethnobotanical Research Literature',
  source_type: 'Survey Review',
  year: 2023,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R008',
  title: 'Case Reports and Pharmacovigilance Data on Serotonergic Herb-Drug Combinations',
  organization: 'Pharmacovigilance Literature',
  source_type: 'Case Report Review',
  year: 2020,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R009',
  title: 'Cardioactive Plant Constituents and Cardiac Glycoside Literature',
  organization: 'Cardiovascular Pharmacology Literature',
  source_type: 'Research Review',
  year: 2021,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
{
  reference_id: 'R010',
  title: 'Limited Preliminary Data - No Controlled Human Trials Identified',
  organization: 'Evidence Assessment',
  source_type: 'Evidence Note',
  year: 2024,
  reference_url: 'https://pubmed.ncbi.nlm.nih.gov/'
},
];
// 20 herbs commonly used/available in Ghana / West Africa
const herbs = [
  { 
    herb_id: 'H001', 
    herb_name: 'Moringa', 
    local_name: 'Moringa', 
    description: 'Leafy plant rich in vitamins and antioxidants. Traditionally used to support general nutrition and studied for possible mild blood-sugar-lowering effects.', 
    description_tw: 'Dua a ne nhaban wɔ vitamin ne nneɛma a ɛbɔ nipadua ho ban pii. Wɔde di dwuma wɔ amammerɛ mu de boa nipadua ahoɔden, na wɔresua sɛ ebetumi aboa ama mogya mu asikyire so atew kakra.' 
  },

  { 
    herb_id: 'H002', 
    herb_name: 'Neem', 
    local_name: 'Nim', 
    description: 'Bitter-leaved tree traditionally used for malaria-related symptoms and skin conditions. The leaves and bark are the parts most commonly used.', 
    description_tw: 'Dua a ne nhaban yɛ nwene, wɔde di dwuma wɔ amammerɛ mu de boa atiridii ho nsɛm ne honam ani yare. Nhaban ne dua no ho yɛ nneɛma a wɔtaa de di dwuma.' 
  },

  { 
    herb_id: 'H003', 
    herb_name: 'Ginger', 
    local_name: 'Akakaduro', 
    description: 'Root commonly used as a spice and traditional remedy for nausea, colds, and digestive discomfort.', 
    description_tw: 'Ntini a wɔde noa aduane na wɔde di dwuma wɔ amammerɛ mu de boa yamtuo, awɔw ne yafunu mu haw.' 
  },

  { 
    herb_id: 'H004', 
    herb_name: 'Garlic', 
    local_name: 'Galik', 
    description: 'Bulb used as a food seasoning and traditionally believed to support heart health and immunity. It may have mild blood-thinning effects.', 
    description_tw: 'Aba a wɔde noa aduane na wɔgye di sɛ ɛboa akoma ne nipadua ho banbɔ. Ebetumi ama mogya atwa mu ntɛmntɛm kakra.' 
  },

  { 
    herb_id: 'H005', 
    herb_name: 'Prekese', 
    local_name: 'Prekese', 
    description: 'Ghanaian aromatic pod spice commonly used in soups, especially light soup. It is traditionally used to support general health and blood-sugar management.', 
    description_tw: 'Dua aba a ɛyɛ huam a wɔde noa nkwan, titiriw nkwan fitaa. Wɔde di dwuma wɔ amammerɛ mu de boa akwahosan ne mogya mu asikyire sohwɛ.' 
  },
  { 
    herb_id: 'H006', 
    herb_name: 'Turmeric', 
    local_name: 'Turmeric', 
    description: 'Root spice containing curcumin, traditionally used for its anti-inflammatory properties and to support digestion.', 
    description_tw: 'Ntini a ɛwɔ curcumin mu, wɔde di dwuma wɔ amammerɛ mu de boa ɔhonam mu ahoyeraw so ne yafunu mu adwuma.' 
  },

  { 
    herb_id: 'H007', 
    herb_name: 'Hibiscus', 
    local_name: 'Sobolo', 
    description: 'Dried flower petals brewed as a popular drink in Ghana. Traditionally used to support healthy blood pressure and general wellness.', 
    description_tw: 'Nhwiren a wɔyow na wɔde yɛ sobolo a agye din wɔ Ghana. Wɔde di dwuma wɔ amammerɛ mu de boa mogya bɔ a ɛfata ne akwahosan.' 
  },

  { 
    herb_id: 'H008', 
    herb_name: 'Aloe Vera', 
    local_name: 'Aloe', 
    description: 'Succulent plant commonly used on the skin for burns and skin conditions. The inner gel is sometimes taken orally, but prolonged internal use may affect body electrolyte balance.', 
    description_tw: 'Dua a ne mu nsu wɔ mu a wɔtaa de sa ɔhyew ne honam ani yare. Ɛtɔ da a nnipa nom ne mu nsu no, nanso sɛ wɔde di dwuma bere tenten a ebetumi asakra nipadua mu nkyene tebea.' 
  },

  { 
    herb_id: 'H009', 
    herb_name: 'Cinnamon', 
    local_name: 'Cinnamon', 
    description: 'Bark spice traditionally used to support blood-sugar control and digestion. Cassia cinnamon, a common commercial type, contains coumarin, which in high amounts may affect blood clotting.', 
    description_tw: 'Dua ho nwini a wɔde yɛ aduane no mu huam na wɔde di dwuma wɔ amammerɛ mu de boa mogya mu asikyire sohwɛ ne yafunu mu adwuma. Cassia cinnamon a wɔtaa tɔn no wɔ coumarin mu, na sɛ wɔfa pii a ebetumi aka mogya a ɛtwa ho.' 
  },

  { 
    herb_id: 'H010', 
    herb_name: 'Bitter Kola', 
    local_name: 'Bese', 
    description: 'Nut traditionally chewed for its mild stimulant effect and sometimes used for cough and throat discomfort.', 
    description_tw: 'Aba a wɔtaa ka de nya ahoɔden kakra. Wɔde di dwuma wɔ amammerɛ mu nso de boa ɛwa ne mene mu haw.' 
  },
  { 
    herb_id: 'H011', 
    herb_name: 'Soursop', 
    local_name: 'Aluguntugui', 
    description: 'Fruit and leaf preparations are traditionally used for general wellness. Some traditional uses include supporting blood pressure, although strong human evidence is limited.', 
    description_tw: 'Aba ne nhaban a wɔde yɛ aduro anaa nsa wɔ amammerɛ mu de boa akwahosan. Ebinom gye di sɛ ɛboa mogya bɔ so, nanso nnipa so nhwehwɛmu a emu yɛ den nni hɔ.' 
  },

  { 
    herb_id: 'H012', 
    herb_name: 'Bitter Leaf', 
    local_name: 'Awonwono', 
    description: 'Leafy vegetable used in cooking and traditionally used to support diabetes and malaria management. Some studies suggest it may have blood-sugar-lowering effects.', 
    description_tw: 'Nhaban a wɔde noa aduane na wɔde di dwuma wɔ amammerɛ mu de boa asikyire yare ne atiridii sohwɛ. Nhwehwɛmu bi kyerɛ sɛ ebetumi atew mogya mu asikyire so.' 
  },

  { 
    herb_id: 'H013', 
    herb_name: 'Kola Nut', 
    local_name: 'Bese Kanea', 
    description: 'Caffeine-containing nut traditionally chewed as a stimulant. Its caffeine content may interact with some medicines.', 
    description_tw: 'Aba a ɛwɔ caffeine mu a wɔtaa ka de nya ahoɔden. Caffeine a ɛwɔ mu no betumi aka aduro ahorow bi ho.' 
  },

  { 
    herb_id: 'H014', 
    herb_name: 'Griffonia', 
    local_name: 'Griffonia', 
    description: 'Seed extract rich in 5-HTP, a substance involved in serotonin production. Traditionally used to support mood and sleep, but should not be combined with antidepressants without medical advice.', 
    description_tw: 'Aba mu ade a ɛwɔ 5-HTP pii, ade a ɛboa serotonin a ɛwɔ nipadua mu no yɛ. Wɔde di dwuma wɔ amammerɛ mu de boa adwenem tebea ne nna, nanso ɛnsɛ sɛ wɔde ka adwenem yare ho aduro bom a oduruyɛfo nhwɛ.' 
  },

  { 
    herb_id: 'H015', 
    herb_name: 'Cassia Alata', 
    local_name: 'Samina Wisa', 
    description: 'Leaf commonly used on the skin for fungal infections and other skin conditions. It may also be used internally as a mild laxative.', 
    description_tw: 'Nhaban a wɔtaa de sa honam ani ntontan yare ne honam ani haw ahorow. Ɛtɔ da a wɔnom no nso sɛ aduro a ɛboa ma yafunu tu kakra.' 
  },
    { 
    herb_id: 'H016', 
    herb_name: 'Xylopia', 
    local_name: 'Hwentia', 
    description: 'Aromatic seed pod used as a spice in cooking and traditionally used to support respiratory health and digestion.', 
    description_tw: 'Aba a ɛyɛ huam a wɔde noa aduane. Wɔde di dwuma wɔ amammerɛ mu de boa ahome mu yare ne yafunu mu adwuma.' 
  },

  { 
    herb_id: 'H017', 
    herb_name: 'Newbouldia', 
    local_name: 'Sesemasa', 
    description: 'Leaves and bark traditionally used for wound healing and general health purposes. Scientific information about its drug interactions is very limited.', 
    description_tw: 'Nhaban ne dua ho nwini a wɔde di dwuma wɔ amammerɛ mu de boa akuru ayaresa ne akwahosan. Nhwehwɛmu a ɛfa sɛnea ɛka nnuro ho no yɛ kakraa bi.' 
  },

  { 
    herb_id: 'H018', 
    herb_name: 'African Mistletoe', 
    local_name: 'Afe', 
    description: 'Parasitic plant traditionally used to support blood pressure. It contains compounds that may affect the heart, so caution is needed when used with heart medicines.', 
    description_tw: 'Dua bi a ɛtena dua foforo so a wɔde di dwuma wɔ amammerɛ mu de boa mogya bɔ. Ɛwɔ nneɛma bi a ebetumi aka akoma no, enti ɛsɛ sɛ wɔhwɛ yiye bere a wɔde ka akoma aduro ho.' 
  },

  { 
    herb_id: 'H019', 
    herb_name: 'Cocoa', 
    local_name: 'Kokoo', 
    description: 'Seeds used to make foods and drinks. Cocoa contains theobromine and caffeine, which may have mild stimulant effects on the body and heart.', 
    description_tw: 'Aba a wɔde yɛ aduan ne nsa. Kokoo wɔ theobromine ne caffeine mu a ebetumi ama nipadua ne akoma anya ahoɔden kakra.' 
  },

  { 
    herb_id: 'H020', 
    herb_name: 'Baobab', 
    local_name: 'Ɔsa', 
    description: 'Fruit pulp rich in vitamin C, traditionally used as a general wellness and digestive support food.', 
    description_tw: 'Aba no mu nam a ɛyɛ ma na ɛwɔ Vitamin C pii. Wɔde di dwuma wɔ amammerɛ mu de boa nipadua ho banbɔ ne yafunu mu adwuma.' 
  }
 
 ];


// 30 common orthodox drugs available in Ghana
const drugs = [
    { 
    drug_id: 'D001', 
    drug_name: 'Glucophage', 
    generic_name: 'Metformin', 
    description: 'Oral medication used to manage Type 2 diabetes by helping to lower blood sugar levels.', 
    description_tw: 'Aduro a wɔmene de hwɛ asikyire yareɛ a ɛtɔ so mmienu (2) so, na ɛboa ma mogya mu asikyire so tew.' 
  },

  { 
    drug_id: 'D002', 
    drug_name: 'Norvasc', 
    generic_name: 'Amlodipine', 
    description: 'Calcium-channel blocker used to manage high blood pressure and support heart health.', 
    description_tw: 'Aduro a wɔde hwɛ mogya mmoroso so na ɛboa akoma akwahosan.' 
  },

  { 
    drug_id: 'D003', 
    drug_name: 'Aspirin', 
    generic_name: 'Acetylsalicylic Acid', 
    description: 'Medication used for pain relief and, at low doses, to reduce the risk of blood clots.', 
    description_tw: 'Aduro a ɛtew ɔyaw so, na sɛ wɔfa no kakra a ɛboa ma mogya ntwitwa mu anaa mogya mmɔ mu.' 
  },

  { 
    drug_id: 'D004', 
    drug_name: 'Panadol', 
    generic_name: 'Paracetamol', 
    description: 'Common medication used to reduce pain and fever.', 
    description_tw: 'Aduro a wɔde tew ɔyaw ne atiridi so.' 
  },

  { 
    drug_id: 'D005', 
    drug_name: 'Coumadin', 
    generic_name: 'Warfarin', 
    description: 'Anticoagulant medication used to prevent and treat blood clots. Regular INR monitoring is needed during use.', 
    description_tw: 'Aduro a ɛboa ma mogya ntwitwa mu, na wɔde siw mogya a ɛbɛyɛ nhyiam no kwan. Ɛhia sɛ wɔhwɛ INR so bere nyinaa.' 
  },

  { 
    drug_id: 'D006', 
    drug_name: 'Zestril', 
    generic_name: 'Lisinopril', 
    description: 'ACE inhibitor used to manage high blood pressure and heart failure.', 
    description_tw: 'Aduro a wɔde hwɛ mogya mmoroso ne akoma a ɛyɛ mmerɛw so.' 
  },

  { 
    drug_id: 'D007', 
    drug_name: 'Lipitor', 
    generic_name: 'Atorvastatin', 
    description: 'Statin medication used to lower cholesterol levels in the blood.', 
    description_tw: 'Aduro a ɛtew cholesterol anaa srade a ɛwɔ mogya mu no so.' 
  },

  { 
    drug_id: 'D008', 
    drug_name: 'Losec', 
    generic_name: 'Omeprazole', 
    description: 'Proton pump inhibitor used to reduce stomach acid and manage acid reflux and stomach ulcers.', 
    description_tw: 'Aduro a ɛtew yafunu mu nsu a ɛyɛ den so, na ɛboa yafunu mu hye ne akuru a ɛwɔ yafunu mu.' 
  },

  { 
    drug_id: 'D009', 
    drug_name: 'Amoxil', 
    generic_name: 'Amoxicillin', 
    description: 'Penicillin-type antibiotic used to treat infections caused by bacteria.', 
    description_tw: 'Antibiotic a ɛko tia yareɛ a bakteria de ba.' 
  },

  { 
    drug_id: 'D010', 
    drug_name: 'Cipro', 
    generic_name: 'Ciprofloxacin', 
    description: 'Broad-spectrum antibiotic used to treat different types of bacterial infections.', 
    description_tw: 'Antibiotic a ɛko tia bakteria ahorow pii a ɛde yareɛ ba.' 
  },
  { 
    drug_id: 'D011', 
    drug_name: 'Humulin', 
    generic_name: 'Insulin', 
    description: 'Injectable hormone medication used to control blood glucose levels in people with diabetes.', 
    description_tw: 'Aduro a wɔde pempem nipadua mu a ɛboa ma wɔhwɛ mogya mu asikyire so wɔ nnipa a wɔwɔ asikyire yareɛ mu.' 
  },

  { 
    drug_id: 'D012', 
    drug_name: 'Cozaar', 
    generic_name: 'Losartan', 
    description: 'Angiotensin receptor blocker used to manage high blood pressure and support heart and kidney protection.', 
    description_tw: 'Aduro a wɔde hwɛ mogya mmoroso so na ɛboa akoma ne asaabo ho banbɔ.' 
  },

  { 
    drug_id: 'D013', 
    drug_name: 'Microzide', 
    generic_name: 'Hydrochlorothiazide', 
    description: 'Diuretic medication used for high blood pressure and fluid buildup. It may affect potassium levels in the body.', 
    description_tw: 'Aduro a ɛboa ma nsu a ɛboro so fi nipadua mu na wɔde hwɛ mogya mmoroso so. Ebetumi aka potassium dodow a ɛwɔ nipadua mu.' 
  },

  { 
    drug_id: 'D014', 
    drug_name: 'Zocor', 
    generic_name: 'Simvastatin', 
    description: 'Statin medication used to lower cholesterol levels in the blood.', 
    description_tw: 'Aduro a ɛtew cholesterol anaa srade a ɛwɔ mogya mu no so.' 
  },

  { 
    drug_id: 'D015', 
    drug_name: 'Synthroid', 
    generic_name: 'Levothyroxine', 
    description: 'Thyroid hormone replacement medication used when the body does not produce enough thyroid hormone. It is usually taken separately from food and other medicines.', 
    description_tw: 'Aduro a ɛsi thyroid hormone ananmu bere a nipadua no nyɛ thyroid hormone pii. Wɔtaa nom no a aduan ne nnuro foforo nka ho.' 
  },

  { 
    drug_id: 'D016', 
    drug_name: 'Zoloft', 
    generic_name: 'Sertraline', 
    description: 'SSRI antidepressant medication used to manage depression and anxiety disorders.', 
    description_tw: 'Aduro a ɛboa ma wɔhwɛ adwenem awerɛhow ne dadwen so.' 
  },

  { 
    drug_id: 'D017', 
    drug_name: 'Prozac', 
    generic_name: 'Fluoxetine', 
    description: 'SSRI antidepressant medication used to manage depression and anxiety disorders.', 
    description_tw: 'Aduro a ɛboa ma wɔhwɛ adwenem awerɛhow ne dadwen so.' 
  },

  { 
    drug_id: 'D018', 
    drug_name: 'Valium', 
    generic_name: 'Diazepam', 
    description: 'Benzodiazepine medication used for anxiety, muscle spasms, and sedation. It can cause drowsiness.', 
    description_tw: 'Aduro a wɔde hwɛ dadwen ne ntini mu kyɛfa so, na ebetumi ama obi anya nna.' 
  },

  { 
    drug_id: 'D019', 
    drug_name: 'Dilantin', 
    generic_name: 'Phenytoin', 
    description: 'Anticonvulsant medication used to control seizures.', 
    description_tw: 'Aduro a wɔde hwɛ ɔyare a ɛma obi twitware no so.' 
  },

  { 
    drug_id: 'D020', 
    drug_name: 'Lanoxin', 
    generic_name: 'Digoxin', 
    description: 'Cardiac medication used for heart failure and certain irregular heart rhythms. It has a narrow safety range, and low potassium levels can increase toxicity risk.', 
    description_tw: 'Aduro a wɔde hwɛ akoma a ɛyɛ mmerɛw ne akoma bɔ a ɛnyɛ pɛpɛɛpɛ so. Ɛsɛ sɛ wɔhwɛ no yiye, efisɛ potassium a ɛba fam betumi ama aduro no ayɛ hu.' 
  },
    { 
    drug_id: 'D021', 
    drug_name: 'Lasix', 
    generic_name: 'Furosemide', 
    description: 'Loop diuretic medication used to reduce excess fluid in the body and manage high blood pressure. It may lower potassium levels.', 
    description_tw: 'Aduro a ɛboa ma nsu a ɛboro so fi nipadua mu na wɔde hwɛ mogya mmoroso so. Ebetumi atew potassium a ɛwɔ nipadua mu no so.' 
  },

  { 
    drug_id: 'D022', 
    drug_name: 'Deltasone', 
    generic_name: 'Prednisolone', 
    description: 'Corticosteroid medication used to reduce inflammation and manage immune-related conditions.', 
    description_tw: 'Aduro a wɔde tew nipadua mu ahoyeraw so na ɛboa ma wɔhwɛ yareɛ a ɛfa nipadua ho banbɔ nhyehyɛeɛ no so.' 
  },

  { 
    drug_id: 'D023', 
    drug_name: 'Advil', 
    generic_name: 'Ibuprofen', 
    description: 'NSAID medication used to relieve pain, reduce fever, and decrease inflammation.', 
    description_tw: 'Aduro a ɛtew ɔyaw so, ɛtew atiridi so, na ɛboa ma nipadua mu ahoyeraw so tew.' 
  },

  { 
    drug_id: 'D024', 
    drug_name: 'Plavix', 
    generic_name: 'Clopidogrel', 
    description: 'Antiplatelet medication used to reduce the risk of blood clots, often after heart events or stroke.', 
    description_tw: 'Aduro a ɛboa ma mogya ntwitwa mu, na wɔtaa de di dwuma de siw mogya a ɛbɛyɛ nhyiam no kwan bere a obi anya akoma haw anaa stroke akyi.' 
  },

  { 
    drug_id: 'D025', 
    drug_name: 'Flagyl', 
    generic_name: 'Metronidazole', 
    description: 'Antibiotic and antiprotozoal medication used to treat certain bacterial and parasite infections. Alcohol should be avoided during treatment.', 
    description_tw: 'Aduro a ɛko tia bakteria ne mmoawa nketenkete bi a ɛde yareɛ ba. Ɛnsɛ sɛ wɔnom nsa bere a wɔde aduro no redi dwuma.' 
  },

  { 
    drug_id: 'D026', 
    drug_name: 'Coartem', 
    generic_name: 'Artemether-Lumefantrine', 
    description: 'Combination antimalarial medication used as a first-line treatment for uncomplicated malaria.', 
    description_tw: 'Aduro a wɔde ka bom de sa atiridii a emu nnyɛ den.' 
  },

  { 
    drug_id: 'D027', 
    drug_name: 'Avloclor', 
    generic_name: 'Chloroquine', 
    description: 'Antimalarial medication used to prevent or treat certain malaria infections.', 
    description_tw: 'Aduro a wɔde siw anaa sa atiridii ahorow bi.' 
  },

  { 
    drug_id: 'D028', 
    drug_name: 'Rifadin', 
    generic_name: 'Rifampicin', 
    description: 'Antibiotic mainly used to treat tuberculosis. It can affect how the liver processes many other medicines.', 
    description_tw: 'Aduro a wɔde sa akisikuru (tuberculosis) titiriw. Ebetumi aka sɛnea berɛ no di nnuro foforo ho dwuma.' 
  },

  { 
    drug_id: 'D029', 
    drug_name: 'Nydrazid', 
    generic_name: 'Isoniazid', 
    description: 'Antibiotic mainly used as part of treatment for tuberculosis.', 
    description_tw: 'Aduro a wɔde di dwuma titiriw wɔ akisikuru (tuberculosis) ayaresa mu.' 
  },

  { 
    drug_id: 'D030', 
    drug_name: 'Ultram', 
    generic_name: 'Tramadol', 
    description: 'Opioid-class pain medication used for moderate to severe pain.', 
    description_tw: 'Aduro a ɛwɔ opioid kuw mu a wɔde tew ɔyaw a emu yɛ den anaa nea ɛyɛ kɛse so.' 
  }

];


// Interaction records. evidence_level flags how solid the association is.
const interactions = [
 
  { interaction_id: 'I001', herb_id: 'H001', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May increase blood glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikyire so atew dodo.',
    mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Moringa ne Glucophage nyinaa boa ma mogya mu asikyire so tew, enti sɛ wɔde bom a ebetumi atew no dodo.',
    recommendation: 'Monitor blood glucose closely and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mu asikyire yiye na bisa ɔyaresafo anaa ɔdɔkota afotu.',
    ui_display: 'Moringa may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Moringa betumi ama Glucophage anya tumi kɛse wɔ mogya mu asikyire a wɔtew so.',
    guidance: 'Watch for signs of low blood sugar (shakiness, sweating, dizziness, confusion), especially when starting or changing doses. Evidence for this specific combination is still emerging, so check with your prescriber before regular use together.',
    guidance_tw: 'Hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikyire so atew dodo (ahopopo, fifiri, ahodwiriw, ne adwenem basabasa), titiriw bere a worehyɛ ase anaa resesa aduro dodow. Saa nnuro yi a wɔde bom no ho adanseɛ da so ara yɛ foforo, enti bisa wo dɔkota ansa na wode wɔn aka bom daa.' 
  },

  { interaction_id: 'I002', herb_id: 'H001', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May lower blood pressure excessively', effect_tw: 'Ebetumi ama mogya mmoroso so atew dodo.',
    mechanism: 'Additive antihypertensive effect', mechanism_tw: 'Moringa ne Norvasc nyinaa boa ma mogya mmoroso so tew, enti sɛ wɔde bom a ebetumi atew dodo.',
    recommendation: 'Monitor blood pressure regularly.', recommendation_tw: 'Hwɛ wo mogya mmoroso daa.',
    ui_display: 'Moringa may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Moringa betumi ama Norvasc anya tumi kɛse wɔ mogya mmoroso a wɔtew so.',
    guidance: 'Watch for dizziness or light-headedness, especially when standing up quickly, and check blood pressure regularly at home if possible.',
    guidance_tw: 'Hwɛ sɛ wo ti reyɛ wo yaw, ahodwiriw, anaa wote sɛ wobɛhwe ase, titiriw sɛ wosɔre ntɛm. Sɛ ɛbɛyɛ yiye a, hwɛ wo mogya mmoroso daa wɔ fie.' 
  },

  { interaction_id: 'I003', herb_id: 'H001', drug_id: 'D005', severity_id: 'S002', reference_id: 'R004', evidence_level: 'traditional-use-caution',
    effect: 'Moringa leaves contain Vitamin K, which may theoretically reduce Warfarin\'s effect', effect_tw: 'Moringa nhaban wɔ Vitamin K mu, na ebetumi ama Warfarin adwuma so tew.',
    mechanism: 'Vitamin K antagonism of anticoagulant activity', mechanism_tw: 'Vitamin K a ɛwɔ Moringa mu betumi ako atia Warfarin adwuma a ɛsiw mogya ntwitwa mu.',
    recommendation: 'Maintain consistent intake if used together and monitor INR with your doctor.', recommendation_tw: 'Sɛ wode wɔn bom a, di Moringa no dodow a ɛyɛ pɛ daa na wo ne ɔdɔkota nhwɛ INR.',
    ui_display: 'Moringa\'s Vitamin K content may work against Coumadin (Warfarin).', ui_display_tw: 'Vitamin K a ɛwɔ Moringa mu betumi atew Coumadin (Warfarin) adwuma so.',
    guidance: 'Don\'t start or stop eating Moringa suddenly while on Warfarin, as sudden changes in Vitamin K intake are what most affect INR. Tell your doctor about regular Moringa use so your INR monitoring accounts for it.',
    guidance_tw: 'Mfa Moringa nnidi aseɛ anaa nnyae no mpofirim bere a woredi Warfarin. Vitamin K dodow a ɛsesa ntɛm na ebetumi aka INR. Ka kyerɛ wo dɔkota sɛ wodi Moringa daa na wɔnhwɛ INR no yiye.' 
  },

  { interaction_id: 'I004', herb_id: 'H003', drug_id: 'D003', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya a ɛtu ho asiane kɔ soro.',
    mechanism: 'Reduced platelet aggregation', mechanism_tw: 'Akakaduro betumi atew platelet adwuma so, na sɛ wɔde Aspirin bom a mogya a ɛtu ho asiane kɔ soro.',
    recommendation: 'Avoid concurrent use unless advised by a healthcare professional.', recommendation_tw: 'Mfa wɔn bom gye sɛ ɔdɔkota anaa ɔyaresafo aka akyerɛ wo.',
    ui_display: 'Combining Ginger with Aspirin raises the risk of bleeding.', ui_display_tw: 'Akakaduro ne Aspirin a wɔde bom betumi ama mogya a ɛtu ho asiane akɔ soro.',
    guidance: 'Watch for unusual bruising, bleeding gums, blood in urine or stool, or nosebleeds, and seek medical attention if these occur. Avoid large medicinal doses of ginger.',
    guidance_tw: 'Hwɛ sɛnkyerɛnne te sɛ honam ani akuro a ɛba kwa, ɛse mu mogya, mogya wɔ nsu mu anaa agyanan mu, ne hwene mu mogya. Sɛ ɛba a, kɔ ɔdɔkota hɔ. Mfa Akakaduro dodow kɛse sɛ aduro.' 
  },

  { interaction_id: 'I005', herb_id: 'H003', drug_id: 'D005', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya a ɛtu ho asiane kɔ soro.',
    mechanism: 'Additive antiplatelet/anticoagulant effect', mechanism_tw: 'Akakaduro ne Warfarin nyinaa betumi aka mogya a ɛntwitwa mu ho, na wɔde bom a asiane no kɔ soro.',
    recommendation: 'Avoid concurrent use; consult a healthcare professional before combining.', recommendation_tw: 'Mfa wɔn bom; bisa ɔdɔkota anaa ɔyaresafo ansa.',
    ui_display: 'Ginger may increase bleeding risk when combined with Coumadin (Warfarin).', ui_display_tw: 'Akakaduro ne Coumadin (Warfarin) a wɔde bom betumi ama mogya a ɛtu ho asiane akɔ soro.',
    guidance: 'Watch for unusual bruising, bleeding gums, or blood in urine or stool, and tell your doctor if you use ginger regularly so INR monitoring can account for it.',
    guidance_tw: 'Hwɛ sɛnkyerɛnne te sɛ honam ani akuro a ɛba kwa, ɛse mu mogya, anaa mogya wɔ nsu mu. Ka kyerɛ wo dɔkota sɛ wodi Akakaduro daa na wɔde ahyɛ INR nhwehwɛmu no mu.' 
  },


  { interaction_id: 'I006', herb_id: 'H003', drug_id: 'D001', severity_id: 'S001', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May mildly enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikyire so atew kakraa.',
    mechanism: 'Possible additive hypoglycaemic effect', mechanism_tw: 'Akakaduro betumi aboa Glucophage ama mogya mu asikyire so atew kakraa.',
    recommendation: 'Use with caution and monitor blood glucose.', recommendation_tw: 'Fa ahwɛyiye na hwɛ wo mogya mu asikyire.',
    ui_display: 'Ginger may slightly add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Akakaduro betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kakraa kɛse.',
    guidance: 'Effect is generally mild at typical food/tea amounts of ginger; be more cautious with concentrated ginger supplements or extracts.',
    guidance_tw: 'Sɛ wɔde Akakaduro kakraa gu aduane anaa nsa mu a, mpɛn pii no ɛnyɛ den. Nanso, fa ahwɛyiye wɔ Akakaduro aduro a wɔayɛ no den anaa nea wɔatwa mu de ayɛ supplement.' 
  },

  { interaction_id: 'I007', herb_id: 'H004', drug_id: 'D005', severity_id: 'S004', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Significant increase in bleeding risk', effect_tw: 'Mogya a ɛtu ho asiane kɛse kɔ soro.',
    mechanism: 'Potentiates anticoagulant activity', mechanism_tw: 'Galik betumi ama Warfarin adwuma no ayɛ den kɛse, na ɛma mogya a ɛtu ho asiane kɔ soro.',
    recommendation: 'Combination should generally be avoided.', recommendation_tw: 'Ɛsɛ sɛ wɔkwati sɛ wɔde wɔn bom gye sɛ ɔdɔkota aka ho afotu.',
    ui_display: 'Do not combine Garlic (supplements/high doses) with Coumadin (Warfarin) without medical guidance.', ui_display_tw: 'Mfa Galik aduro dodow anaa supplements nka Coumadin (Warfarin) ho gye sɛ ɔdɔkota akyerɛ wo.',
    guidance: 'Concentrated garlic supplements carry more risk than normal cooking amounts. If you take Warfarin, tell your doctor before starting any garlic supplement, and seek urgent care for unusual bleeding or bruising.',
    guidance_tw: 'Galik supplement anaa aduro dodow a wɔayɛ no den no wɔ asiane kɛse sen Galik a wɔde noa aduane. Sɛ woredi Warfarin a, ka kyerɛ wo dɔkota ansa na woafi Galik supplement ase. Sɛ mogya tu anaa honam ani adwiri a ɛnyɛ adwene ba a, kɔ ayaresabea ntɛm.' 
  },

  { interaction_id: 'I008', herb_id: 'H004', drug_id: 'D024', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya a ɛtu ho asiane kɔ soro.',
    mechanism: 'Additive antiplatelet effect', mechanism_tw: 'Galik ne Plavix nyinaa betumi aka platelet adwuma, na wɔde bom a mogya a ɛtu ho asiane kɔ soro.',
    recommendation: 'Avoid concurrent use unless advised by a healthcare professional.', recommendation_tw: 'Mfa wɔn bom gye sɛ ɔdɔkota anaa ɔyaresafo aka akyerɛ wo.',
    ui_display: 'Garlic supplements may increase bleeding risk when combined with Plavix.', ui_display_tw: 'Galik supplement betumi ama mogya a ɛtu ho asiane akɔ soro sɛ wɔde ka Plavix ho.',
    guidance: 'This mainly applies to concentrated garlic supplements rather than normal cooking amounts. Watch for unusual bruising or bleeding and inform your prescriber before combining.',
    guidance_tw: 'Eyi fa Galik supplement a ɛyɛ den ho titiriw, na ɛnyɛ Galik kakraa a wɔde noa aduane. Hwɛ sɛ honam ani adwiri anaa mogya tu ba, na ka kyerɛ wo dɔkota ansa na woade wɔn bom.' 
  },

  { interaction_id: 'I009', herb_id: 'H004', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya mmoroso so atew dodo.',
    mechanism: 'Additive antihypertensive effect', mechanism_tw: 'Galik ne Norvasc nyinaa boa ma mogya mmoroso so tew, enti wɔde bom a ebetumi atew dodo.',
    recommendation: 'Monitor blood pressure regularly, especially when starting combined use.', recommendation_tw: 'Hwɛ wo mogya mmoroso daa, titiriw bere a worefi ase de wɔn bom.',
    ui_display: 'Garlic may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Galik betumi ama Norvasc tumi a ɛtew mogya mmoroso so no ayɛ kɛse.',
    guidance: 'Watch for dizziness, especially in the first weeks of combined use, and check blood pressure regularly.',
    guidance_tw: 'Hwɛ sɛ ahodwiriw anaa wo ti retwa, titiriw nnawɔtwe a edi kan bere a wode wɔn bom. Hwɛ wo mogya mmoroso daa.' 
  },

  { interaction_id: 'I010', herb_id: 'H002', drug_id: 'D004', severity_id: 'S001', reference_id: 'R003', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Adanse biara nni hɔ a ɛkyerɛ sɛ ɔhaw kɛse wɔ wɔn ntam.',
    mechanism: 'Unknown', mechanism_tw: 'Wɔnnim.',
    recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ahwɛyiye na hwɛ sɛnkyerɛnne biara a ɛnyɛ nea wotaa hu.',
    ui_display: 'No significant interaction is documented between Neem and Panadol.', ui_display_tw: 'Adanse biara nni hɔ a ɛkyerɛ ɔhaw kɛse wɔ Nim ne Panadol ntam.',
    guidance: 'Evidence here is limited rather than reassuring — this reflects an absence of documented problems, not proof of safety. Use normal caution and stop if you notice anything unusual.',
    guidance_tw: 'Adanse a ɛwɔ ha no sua; ɛnkyerɛ sɛ wɔaka sɛ ɛyɛ ahotɔ koraa. Ɛkyerɛ ara ne sɛ wɔnhu ɔhaw a wɔakyerɛw ato hɔ. Fa ahwɛyiye sɛnea ɛsɛ, na sɛ biribi a ɛnyɛ usual ba a, gyae.' 
  },
  
  { interaction_id: 'I011', herb_id: 'H005', drug_id: 'D001', severity_id: 'S002', reference_id: 'R002', evidence_level: 'traditional-use-caution',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikyire so atew kɛse.',
    mechanism: 'Possible additive effect', mechanism_tw: 'Prekese betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    recommendation: 'Consult a healthcare professional before combining.', recommendation_tw: 'Bisa ɔdɔkota anaa ɔyaresafo ansa na wode wɔn bom.',
    ui_display: 'Prekese may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Prekese betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    guidance: 'Evidence is based mainly on traditional use rather than controlled trials. Monitor blood sugar if you use Prekese regularly alongside Glucophage, and watch for symptoms of low blood sugar.',
    guidance_tw: 'Adanseɛ a ɛwɔ ha no gyina amammerɛ mu dwumadie so titiriw, na ɛnyɛ nhwehwɛmu a wɔayɛ no pɛpɛɛpɛ. Hwɛ wo mogya mu asikyire sɛ wode Prekese di dwuma daa ka Glucophage ho, na hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikyire so atew dodo.' 
  },

  { interaction_id: 'I012', herb_id: 'H005', drug_id: 'D002', severity_id: 'S002', reference_id: 'R007', evidence_level: 'traditional-use-caution',
    effect: 'May lower blood pressure further', effect_tw: 'Ebetumi ama mogya mmoroso so atew dodo.',
    mechanism: 'Additive antihypertensive effect (traditional use data)', mechanism_tw: 'Prekese betumi ama Norvasc tumi a ɛtew mogya mmoroso so no ayɛ kɛse (gyina amammerɛ mu dwumadie ho nsɛm so).',
    recommendation: 'Monitor blood pressure and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mmoroso daa na bisa ɔdɔkota anaa ɔyaresafo.',
    ui_display: 'Prekese may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Prekese betumi ama Norvasc tumi a ɛtew mogya mmoroso so no ayɛ kɛse.',
    guidance: 'Watch for dizziness or light-headedness and check blood pressure regularly.',
    guidance_tw: 'Hwɛ sɛ ahodwiriw, wo ti retwa, anaa wote sɛ wobɛhwe ase, na hwɛ wo mogya mmoroso daa.' 
  },

  { interaction_id: 'I013', herb_id: 'H006', drug_id: 'D005', severity_id: 'S003', reference_id: 'R004', evidence_level: 'well-documented',
    effect: 'Increased bleeding risk', effect_tw: 'Mogya a ɛtu ho asiane kɔ soro.',
    mechanism: 'Curcumin inhibits platelet aggregation and may potentiate anticoagulant effect', mechanism_tw: 'Curcumin a ɛwɔ Turmeric mu betumi atew platelet adwuma so, na ama Warfarin tumi no ayɛ kɛse.',
    recommendation: 'Avoid concurrent use unless advised by a healthcare professional.', recommendation_tw: 'Mfa wɔn bom gye sɛ ɔdɔkota anaa ɔyaresafo aka akyerɛ wo.',
    ui_display: 'Turmeric supplements may increase bleeding risk when combined with Coumadin (Warfarin).', ui_display_tw: 'Turmeric supplement betumi ama mogya a ɛtu ho asiane akɔ soro sɛ wɔde ka Coumadin (Warfarin) ho.',
    guidance: 'Risk is higher with concentrated turmeric/curcumin supplements than with normal cooking amounts. Watch for unusual bruising or bleeding and tell your doctor before combining.',
    guidance_tw: 'Asiane no kɔ soro wɔ Turmeric/curcumin supplement a ɛyɛ den sen Turmeric kakraa a wɔde noa aduane. Hwɛ sɛ mogya tu anaa honam ani adwiri a ɛnyɛ adwene ba, na ka kyerɛ wo dɔkota ansa na wode wɔn bom.' 
  },

  { interaction_id: 'I014', herb_id: 'H006', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikyire so atew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Turmeric betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    recommendation: 'Monitor blood glucose closely.', recommendation_tw: 'Hwɛ wo mogya mu asikyire yiye.',
    ui_display: 'Turmeric may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Turmeric betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    guidance: 'Watch for symptoms of low blood sugar, especially with concentrated turmeric/curcumin supplements rather than normal cooking amounts.',
    guidance_tw: 'Hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikyire so atew dodo, titiriw sɛ wode Turmeric/curcumin supplement a ɛyɛ den di dwuma sen Turmeric a wɔde noa aduane.' 
  },

  { interaction_id: 'I015', herb_id: 'H006', drug_id: 'D024', severity_id: 'S002', reference_id: 'R004', evidence_level: 'emerging-evidence',
    effect: 'May increase bleeding risk', effect_tw: 'Ebetumi ama mogya a ɛtu ho asiane akɔ soro.',
    mechanism: 'Additive antiplatelet effect', mechanism_tw: 'Turmeric ne Plavix nyinaa betumi aka platelet adwuma, na wɔde bom a mogya a ɛtu ho asiane kɔ soro.',
    recommendation: 'Use with caution; consult a healthcare professional.', recommendation_tw: 'Fa ahwɛyiye; bisa ɔdɔkota anaa ɔyaresafo.',
    ui_display: 'Turmeric supplements may increase bleeding risk when combined with Plavix.', ui_display_tw: 'Turmeric supplement betumi ama mogya a ɛtu ho asiane akɔ soro sɛ wɔde ka Plavix ho.',
    guidance: 'Watch for unusual bruising or bleeding, particularly with concentrated turmeric supplements.',
    guidance_tw: 'Hwɛ sɛ honam ani adwiri a ɛnyɛ adwene anaa mogya tu ba, titiriw sɛ wode Turmeric supplement a ɛyɛ den di dwuma.' 
  },

  { interaction_id: 'I016', herb_id: 'H007', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya mmoroso so atew dodo.',
    mechanism: 'Additive antihypertensive effect', mechanism_tw: 'Sobolo betumi ama Norvasc tumi a ɛtew mogya mmoroso so no ayɛ kɛse.',
    recommendation: 'Monitor blood pressure regularly.', recommendation_tw: 'Hwɛ wo mogya mmoroso daa.',
    ui_display: 'Sobolo (Hibiscus) may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Sobolo betumi ama Norvasc tumi a ɛtew mogya mmoroso so no ayɛ kɛse.',
    guidance: 'Watch for dizziness or light-headedness, especially if you drink sobolo regularly in large amounts, and check blood pressure at home if possible.',
    guidance_tw: 'Hwɛ sɛ ahodwiriw, wo ti retwa, anaa wote sɛ wobɛhwe ase, titiriw sɛ wonom Sobolo dodow daa. Sɛ ebetumi a, hwɛ wo mogya mmoroso wɔ fie.' 
  },
 
  { interaction_id: 'I017', herb_id: 'H007', drug_id: 'D013', severity_id: 'S002', reference_id: 'R006', evidence_level: 'traditional-use-caution',
    effect: 'May affect fluid and electrolyte balance alongside a diuretic', effect_tw: 'Ebetumi asakra nsu ne nkyene a ɛwɔ nipadua mu.',
    mechanism: 'Combined diuretic-like and hypotensive effect', mechanism_tw: 'Sobolo ne Microzide nyinaa betumi aka nsu a ɛwɔ nipadua mu ne mogya mmoroso so.',
    recommendation: 'Monitor blood pressure and electrolytes; consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mmoroso ne nkyene a ɛwɔ nipadua mu, na bisa ɔdɔkota anaa ɔyaresafo.',
    ui_display: 'Sobolo (Hibiscus) may add to Microzide\'s effects on fluid balance and blood pressure.', ui_display_tw: 'Sobolo betumi ama Microzide tumi a ɛka nsu a ɛwɔ nipadua mu ne mogya mmoroso so no ayɛ kɛse.',
    guidance: 'Watch for dizziness, muscle cramps, or unusual tiredness, which can signal an electrolyte imbalance, and mention regular sobolo use to your prescriber.',
    guidance_tw: 'Hwɛ sɛ ahodwiriw, ntini mu kyɛfa, anaa ɔbrɛ a ɛnyɛ nea wotaa nya ba. Eyinom betumi akyerɛ sɛ nkyene a ɛwɔ nipadua mu no nsɛ. Ka kyerɛ wo dɔkota sɛ wonom Sobolo daa.'
  },

  { interaction_id: 'I018', herb_id: 'H008', drug_id: 'D020', severity_id: 'S003', reference_id: 'R009', evidence_level: 'well-documented',
    effect: 'Laxative effect of Aloe vera may cause potassium loss, increasing risk of Digoxin toxicity', effect_tw: 'Aloe vera a ɛboa yafunu ma ɛkɔ yiye betumi atew potassium so, na ama Digoxin ayɛ asiane.',
    mechanism: 'Hypokalaemia potentiating cardiac glycoside toxicity', mechanism_tw: 'Sɛ potassium so tew wɔ nipadua mu a, ebetumi ama Digoxin adwuma ayɛ hu.',
    recommendation: 'Avoid concurrent use unless advised and monitored by a healthcare professional.', recommendation_tw: 'Mfa wɔn bom gye sɛ ɔdɔkota rehwɛ wo yiye.',
    ui_display: 'Aloe vera taken internally can be dangerous when combined with Lanoxin (Digoxin).', ui_display_tw: 'Sɛ wɔmene Aloe vera na wɔde ka Lanoxin (Digoxin) ho a, ebetumi ayɛ asiane kɛse.',
    guidance: 'Signs of Digoxin toxicity (nausea, vomiting, visual changes, irregular heartbeat) need urgent medical attention. This concern applies to internal/oral use of aloe as a laxative — topical skin use is not implicated.',
    guidance_tw: 'Sɛnkyerɛnne te sɛ yamtuo, ɔfe, aniwa mu nsakrae, anaa akoma a ɛnbɔ pɛpɛɛpɛ hia ayaresa ntɛm. Eyi fa Aloe vera a wɔmene sɛ yafunu aduro ho; ɛnyɛ Aloe vera a wɔde sa honam ani.'
  },

  { interaction_id: 'I019', herb_id: 'H008', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikyire so atew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Aloe vera betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    recommendation: 'Monitor blood glucose closely.', recommendation_tw: 'Hwɛ wo mogya mu asikyire yiye.',
    ui_display: 'Aloe vera taken internally may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Aloe vera a wɔmene betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    guidance: 'Watch for symptoms of low blood sugar, and note this applies to internal use of aloe rather than topical skin application.',
    guidance_tw: 'Hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikyire so atew dodo. Hyɛ no nsow sɛ eyi fa Aloe vera a wɔmene ho, ɛnyɛ nea wɔde sa honam ani.'
  },

  { interaction_id: 'I020', herb_id: 'H009', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikyire so atew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Cinnamon betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse, titiriw sɛ wɔfa dodow kɛse.',
    recommendation: 'Monitor blood glucose closely, especially at higher cinnamon doses.', recommendation_tw: 'Hwɛ wo mogya mu asikyire yiye, titiriw sɛ wofa Cinnamon dodow kɛse.',
    ui_display: 'Cinnamon may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Cinnamon betumi ama Glucophage tumi a ɛtew mogya mu asikyire so no ayɛ kɛse.',
    guidance: 'Effect is usually mild at typical food amounts; be more cautious with concentrated cinnamon supplements. Watch for symptoms of low blood sugar.',
    guidance_tw: 'Sɛ wɔde Cinnamon kakraa gu aduane mu a, mpɛn pii no asiane no sua. Fa ahwɛyiye wɔ Cinnamon supplement a ɛyɛ den ho, na hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikyire so atew dodo.'
  },

  { interaction_id: 'I021', herb_id: 'H009', drug_id: 'D005', severity_id: 'S002', reference_id: 'R004', evidence_level: 'emerging-evidence',
    effect: 'Cassia-type cinnamon coumarin content may increase bleeding risk', effect_tw: 'Coumarin a ɛwɔ Cassia Cinnamon mu betumi ama mogya a ɛtu ho asiane akɔ soro.',
    mechanism: 'Coumarin potentiation of anticoagulant effect', mechanism_tw: 'Coumarin a ɛwɔ Cinnamon (Cassia) mu betumi ama Warfarin adwuma ayɛ kɛse.',
    recommendation: 'Use with caution; avoid high doses; consult a healthcare professional.', recommendation_tw: 'Fa ahwɛyiye; nkwati dodow kɛse, na bisa ɔdɔkota anaa ɔyaresafo.',
    ui_display: 'High doses of Cassia-type cinnamon may increase bleeding risk when combined with Coumadin (Warfarin).', ui_display_tw: 'Cinnamon (Cassia) dodow kɛse betumi ama mogya a ɛtu ho asiane akɔ soro sɛ wɔde ka Coumadin (Warfarin) ho.',
    guidance: 'Normal cooking amounts of cinnamon carry lower risk than concentrated supplements. Watch for unusual bruising or bleeding and tell your doctor if you use cinnamon supplements regularly.',
    guidance_tw: 'Cinnamon a wɔde noa aduane no wɔ asiane ketewa sen Cinnamon supplement a ɛyɛ den. Hwɛ sɛ mogya tu anaa honam ani adwiri a ɛnyɛ adwene ba, na ka kyerɛ wo dɔkota sɛ wode Cinnamon supplement di dwuma daa.'
  },

  { interaction_id: 'I022', herb_id: 'H010', drug_id: 'D018', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Stimulant effect of bitter kola may counteract sedative effect of diazepam', effect_tw: 'Bese tumi a ɛma ahoɔden betumi atew Valium tumi a ɛma obi yɛ dinn no so.',
    mechanism: 'Pharmacodynamic antagonism (stimulant vs sedative)', mechanism_tw: 'Bese tumi a ɛma obi yɛ kɔkɔɔ betumi ako atia Valium tumi a ɛma obi dwo.',
    recommendation: 'Use with caution and inform your prescriber.', recommendation_tw: 'Fa ahwɛyiye na ka kyerɛ wo dɔkota.',
    ui_display: 'Bitter Kola\'s stimulant effect may work against Valium\'s calming effect.', ui_display_tw: 'Bese betumi atew Valium tumi a ɛma obi dwo no so.',
    guidance: 'If Valium seems less effective than expected, mention bitter kola use to your prescriber rather than increasing the dose yourself.',
    guidance_tw: 'Sɛ wote sɛ Valium nnyɛ adwuma sɛnea wɔhwɛ kwan a, ka kyerɛ wo dɔkota sɛ wodi Bese. Mma wo nsesa aduro dodow wo ankasa.'
  },
  
  
    { interaction_id: 'I023', herb_id: 'H010', drug_id: 'D002', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'May reduce effectiveness of blood pressure medication', effect_tw: 'Ebetumi ama mogya mmoroso aduro no annyɛ adwuma yiye.',
    mechanism: 'Stimulant properties may counteract antihypertensive effect', mechanism_tw: 'Bese tumi a ɛma obi yɛ kɔkɔɔ betumi ako atia Norvasc adwuma a ɛtew mogya mmoroso so.',
    recommendation: 'Use with caution and monitor blood pressure.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya mmoroso.',
    ui_display: 'Bitter Kola may reduce how well Norvasc controls blood pressure.', ui_display_tw: 'Bese betumi ama Norvasc annyɛ adwuma yiye wɔ mogya mmoroso so.',
    guidance: 'If your blood pressure readings rise unexpectedly, mention regular bitter kola use to your doctor.',
    guidance_tw: 'Sɛ wo mogya mmoroso kɔ soro a wonhwɛ kwan a, ka kyerɛ ɔdɔkota sɛ wodi Bese daa.'
  },

  { interaction_id: 'I024', herb_id: 'H011', drug_id: 'D002', severity_id: 'S002', reference_id: 'R010', evidence_level: 'traditional-use-caution',
    effect: 'May lower blood pressure further', effect_tw: 'Ebetumi ama mogya mmoroso so tew kɛse.',
    mechanism: 'Additive antihypertensive effect (traditional use data, limited controlled studies)', mechanism_tw: 'Aluguntugui betumi aboa Norvasc ma mogya mmoroso so tew kɛse (nea wɔasua wɔ amammerɛ mu, nanso nhwehwɛmu kɛse nni hɔ).',
    recommendation: 'Monitor blood pressure and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mmoroso na bisa ɔdɔkota.',
    ui_display: 'Soursop may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Aluguntugui betumi aboa Norvasc ma mogya mmoroso so tew kɛse.',
    guidance: 'Evidence is limited to traditional-use reports rather than controlled trials. Watch for dizziness and check blood pressure regularly.',
    guidance_tw: 'Adanse no gyina amammerɛ mu dwumadie so titiriw, ɛnyɛ nhwehwɛmu a wɔahwɛ yiye. Hwɛ sɛ wo ti mu retwa na hwɛ wo mogya mmoroso daa.'
  },

  { interaction_id: 'I025', herb_id: 'H012', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama sika mogya so tew kɛse.',
    mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Awonwono betumi aka Glucophage adwuma ho, na sika mogya so tew kɛse.',
    recommendation: 'Monitor blood glucose closely and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya mu sika yiye na bisa ɔdɔkota.',
    ui_display: 'Bitter Leaf may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Awonwono betumi ama Glucophage tumi a ɛtew sika mogya so no ayɛ kɛse.',
    guidance: 'Watch for symptoms of low blood sugar, especially if bitter leaf is eaten regularly and in larger amounts.',
    guidance_tw: 'Hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ sika mogya so atew dodo, titiriw sɛ wodi Awonwono dodow daa.'
  },

  { interaction_id: 'I026', herb_id: 'H012', drug_id: 'D011', severity_id: 'S003', reference_id: 'R005', evidence_level: 'emerging-evidence',
    effect: 'Risk of excessive glucose-lowering when combined with insulin', effect_tw: 'Sika mogya so betumi atew dodo sɛ wɔde bom ne Insulin.',
    mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Awonwono betumi aka Insulin adwuma ho kɛse, na sika mogya so atew dodo.',
    recommendation: 'Avoid unsupervised combination; requires close medical monitoring.', recommendation_tw: 'Mfa wɔn bom bere a ɔdɔkota nhwɛ wo; ɛhia hwɛso pɛpɛɛpɛ.',
    ui_display: 'Bitter Leaf combined with Insulin raises the risk of dangerously low blood sugar.', ui_display_tw: 'Sɛ wɔde Awonwono ka Insulin ho a, sika mogya so betumi atew dodo ayɛ asiane.',
    guidance: 'Severe hypoglycaemia (confusion, seizures, loss of consciousness) is a medical emergency. Do not combine bitter leaf with insulin without your prescriber actively adjusting and monitoring your insulin dose.',
    guidance_tw: 'Sɛ sika mogya so tew dodo (adwenem basabasa, ɔyare ntwitwa mu, anaa obi nya awerɛho) a, ɛyɛ tebea a ɛhia ayaresa ntɛm. Mfa Awonwono nka Insulin ho gye sɛ ɔdɔkota resesa na ɔrehwɛ wo Insulin dodow.'
  },

  { interaction_id: 'I027', herb_id: 'H012', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'emerging-evidence',
    effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya mmoroso so tew kɛse.',
    mechanism: 'Additive antihypertensive effect', mechanism_tw: 'Awonwono betumi aka Norvasc adwuma ho, na mogya mmoroso so tew kɛse.',
    recommendation: 'Monitor blood pressure regularly.', recommendation_tw: 'Hwɛ wo mogya mmoroso daa.',
    ui_display: 'Bitter Leaf may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Awonwono betumi ama Norvasc tumi a ɛtew mogya mmoroso so no ayɛ kɛse.',
    guidance: 'Watch for dizziness or light-headedness and check blood pressure regularly.',
    guidance_tw: 'Hwɛ sɛ wo ti mu retwa anaa wote sɛ worebɛhwe ase, na hwɛ wo mogya mmoroso daa.'
  },

  { interaction_id: 'I028', herb_id: 'H013', drug_id: 'D015', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Caffeine content may reduce absorption of thyroid medication if taken together', effect_tw: 'Caffeine a ɛwɔ Kola Nut mu betumi ama thyroid aduro no nnyɛ adwuma yiye.',
    mechanism: 'Reduced gastrointestinal absorption', mechanism_tw: 'Caffeine betumi asiw kwan a yafunu fa Synthroid no.',
    recommendation: 'Separate intake by at least 4 hours from thyroid medication.', recommendation_tw: 'Ma nnɔnhwerew 4 ntam wɔ thyroid aduro ne Kola Nut ntam.',
    ui_display: 'Kola Nut\'s caffeine may reduce how well Synthroid is absorbed.', ui_display_tw: 'Caffeine a ɛwɔ Kola Nut mu betumi asiw sɛnea nipadua fa Synthroid no.',
    guidance: 'Take Synthroid on an empty stomach and wait at least 4 hours before chewing kola nut or drinking caffeinated beverages. Watch for symptoms of under-treated thyroid (fatigue, weight gain, feeling cold) if levels seem off.',
    guidance_tw: 'Mene Synthroid wɔ anɔpa a yafunu da hɔ na twɛn nnɔnhwerew 4 ansa na woaka Bese Kanea anaa wonom biribi a caffeine wɔ mu. Hwɛ sɛnkyerɛnne te sɛ ɔbrɛ, mu duru a ɛkɔ soro, anaa awɔw a wote no kakraa sɛ thyroid aduro no nnyɛ adwuma yiye.'
  },

  { interaction_id: 'I029', herb_id: 'H013', drug_id: 'D018', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Caffeine may counteract sedative effect', effect_tw: 'Caffeine betumi ama Valium tumi a ɛma obi dwo no ayɛ mmerɛw.',
    mechanism: 'Pharmacodynamic antagonism', mechanism_tw: 'Caffeine betumi ako atia Valium tumi a ɛma obi dwo.',
    recommendation: 'Use with caution and inform your prescriber.', recommendation_tw: 'Fa ho yiye na ka kyerɛ ɔdɔkota.',
    ui_display: 'Kola Nut\'s caffeine may work against Valium\'s calming effect.', ui_display_tw: 'Caffeine a ɛwɔ Kola Nut mu betumi atew Valium tumi a ɛma obi dwo no so.',
    guidance: 'If Valium seems less effective, mention kola nut use to your prescriber rather than adjusting the dose yourself.',
    guidance_tw: 'Sɛ Valium nnyɛ adwuma sɛnea wɔhwɛ kwan a, ka kyerɛ ɔdɔkota sɛ wodi Bese Kanea, na mfa aduro dodow no nsesa wo ankasa.'
  },
  
      { interaction_id: 'I030', herb_id: 'H013', drug_id: 'D002', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'Caffeine may transiently raise blood pressure, counteracting medication', effect_tw: 'Caffeine betumi ama mogya mmoroso akɔ soro kakraa bere tiaa mu.',
    mechanism: 'Sympathomimetic stimulant effect', mechanism_tw: 'Caffeine betumi ama nipadua ayɛ kɔkɔɔ na ama mogya mmoroso akɔ soro kakraa.',
    recommendation: 'Limit intake and monitor blood pressure.', recommendation_tw: 'Tew Kola Nut a wodi no so na hwɛ wo mogya mmoroso.',
    ui_display: 'Kola Nut\'s caffeine may briefly raise blood pressure, working against Norvasc.', ui_display_tw: 'Caffeine a ɛwɔ Kola Nut mu betumi ama mogya mmoroso akɔ soro kakraa na ako atia Norvasc.',
    guidance: 'The effect on blood pressure from caffeine is usually short-lived. Limit kola nut intake and check blood pressure if you notice it running higher than usual.',
    guidance_tw: 'Caffeine tumi a ɛka mogya mmoroso no taa ntena mu kyɛ. Tew Bese Kanea a wodi no so, na hwɛ wo mogya mmoroso sɛ ɛkɔ soro sen sɛnea wotaa yɛ.'
  },

  { interaction_id: 'I031', herb_id: 'H014', drug_id: 'D016', severity_id: 'S004', reference_id: 'R008', evidence_level: 'well-documented',
    effect: 'Risk of serotonin syndrome (agitation, high fever, rapid heart rate)', effect_tw: 'Serotonin asiane wɔ nipadua mu (ahopopo, ɔhyew kɛse, akoma bɔ ntɛm).',
    mechanism: 'Additive serotonergic effect (5-HTP + SSRI)', mechanism_tw: '5-HTP a ɛwɔ Griffonia mu ka Zoloft (SSRI) adwuma ho, na ebetumi ama serotonin ayɛ pii wɔ nipadua mu.',
    recommendation: 'Combination should be avoided; consult a healthcare professional immediately if symptoms occur.', recommendation_tw: 'Ɛnsɛ sɛ wɔde wɔn bom; sɛ nsɛnkyerɛnne ba a, kɔ ɔdɔkota hɔ ntɛm.',
    ui_display: 'Do not combine Griffonia with Zoloft — risk of serotonin syndrome.', ui_display_tw: 'Mfa Griffonia nka Zoloft ho — ebetumi ayɛ serotonin asiane.',
    guidance: 'Serotonin syndrome is a medical emergency. Seek immediate care for agitation, confusion, rapid heartbeat, high fever, muscle stiffness, or sweating if you have taken both.',
    guidance_tw: 'Serotonin syndrome yɛ tebea a ɛhia ayaresa ntɛm. Kɔ ɔdɔkota hɔ ntɛm sɛ ahopopo, adwenem basabasa, akoma bɔ ntɛm, ɔhyew kɛse, ntini a ɛyɛ den, anaa fifiri a ɛnyɛ adwene ba sɛ woafa wɔn nyinaa.'
  },

  { interaction_id: 'I032', herb_id: 'H014', drug_id: 'D017', severity_id: 'S004', reference_id: 'R008', evidence_level: 'well-documented',
    effect: 'Risk of serotonin syndrome (agitation, high fever, rapid heart rate)', effect_tw: 'Serotonin asiane wɔ nipadua mu (ahopopo, ɔhyew kɛse, akoma bɔ ntɛm).',
    mechanism: 'Additive serotonergic effect (5-HTP + SSRI)', mechanism_tw: '5-HTP a ɛwɔ Griffonia mu ka Prozac (SSRI) adwuma ho, na ebetumi ama serotonin ayɛ pii wɔ nipadua mu.',
    recommendation: 'Combination should be avoided; consult a healthcare professional immediately if symptoms occur.', recommendation_tw: 'Ɛnsɛ sɛ wɔde wɔn bom; sɛ nsɛnkyerɛnne ba a, kɔ ɔdɔkota hɔ ntɛm.',
    ui_display: 'Do not combine Griffonia with Prozac — risk of serotonin syndrome.', ui_display_tw: 'Mfa Griffonia nka Prozac ho — ebetumi ayɛ serotonin asiane.',
    guidance: 'Serotonin syndrome is a medical emergency. Seek immediate care for agitation, confusion, rapid heartbeat, high fever, muscle stiffness, or sweating if you have taken both.',
    guidance_tw: 'Serotonin syndrome yɛ tebea a ɛhia ayaresa ntɛm. Kɔ ɔdɔkota hɔ ntɛm sɛ ahopopo, adwenem basabasa, akoma bɔ ntɛm, ɔhyew kɛse, ntini a ɛyɛ den, anaa fifiri a ɛnyɛ adwene ba sɛ woafa wɔn nyinaa.'
  },

  { interaction_id: 'I033', herb_id: 'H014', drug_id: 'D018', severity_id: 'S002', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'May enhance sedative effect', effect_tw: 'Ebetumi ama Valium tumi a ɛma obi dwo no ayɛ kɛse.',
    mechanism: 'Additive CNS depressant/serotonergic effect', mechanism_tw: 'Griffonia betumi aka Valium adwuma ho na ama obi adwo kɛse.',
    recommendation: 'Use with caution; avoid driving or operating machinery.', recommendation_tw: 'Fa ho yiye; nni kar anaa mfiri a ɛhia ahwɛyiye.',
    ui_display: 'Griffonia may increase Valium\'s sedative (sleepy) effect.', ui_display_tw: 'Griffonia betumi ama Valium tumi a ɛma nna ba no ayɛ kɛse.',
    guidance: 'Avoid driving or operating machinery until you know how the combination affects you, and watch for excessive drowsiness or slowed breathing.',
    guidance_tw: 'Nni kar anaa mfiri a ɛyɛ den kosi sɛ wubehu sɛnea wɔnka bom no ka wo. Hwɛ nna pii anaa ahome a ɛyɛ brɛoo.'
  },

  { interaction_id: 'I034', herb_id: 'H016', drug_id: 'D004', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara a wɔakyerɛw ho.',
    mechanism: 'Unknown / no controlled studies identified', mechanism_tw: 'Wɔnnim / wɔnhu nhwehwɛmu a wɔayɛ pɛpɛɛpɛ.',
    recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ nsɛnkyerɛnne biara a ɛnyɛ daa.',
    ui_display: 'No significant interaction is documented between Xylopia and Panadol.', ui_display_tw: 'Wɔnhu haw kɛse biara wɔ Hwentia ne Panadol ntam.',
    guidance: 'This reflects a lack of research rather than confirmed safety. Use normal caution and stop if you notice anything unusual.',
    guidance_tw: 'Eyi kyerɛ sɛ nhwehwɛmu nnɔɔso, ɛnyɛ sɛ wɔahu sɛ ɛyɛ ahotɔ koraa. Fa ho yiye na sɛ woahu biribi a ɛnyɛ daa a, gyae.'
  },

  { interaction_id: 'I035', herb_id: 'H017', drug_id: 'D023', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
    effect: 'No significant documented interaction identified', effect_tw: 'Wɔnhu haw kɛse biara a wɔakyerɛw ho.',
    mechanism: 'Unknown / very limited pharmacological data available', mechanism_tw: 'Wɔnnim / nhwehwɛmu a ɛfa aduro ne nipadua ho nnɔɔso.',
    recommendation: 'Use with caution given limited data; consult a healthcare professional if symptoms occur.', recommendation_tw: 'Fa ho yiye esiane sɛ nhwehwɛmu no sua nti; bisa ɔdɔkota sɛ nsɛnkyerɛnne bi ba.',
    ui_display: 'Very little research exists on Newbouldia and drug interactions.', ui_display_tw: 'Nhwehwɛmu a ɛfa Sesemasa ne aduro ntam nkitahodie ho nnɔɔso.',
    guidance: 'Because pharmacological data on this herb is very limited, treat the absence of documented interactions as unproven rather than safe, and watch closely for any unusual symptoms.',
    guidance_tw: 'Esiane sɛ nhwehwɛmu a ɛfa saa dua yi ho nnɔɔso nti, mfa sɛ wɔnhu haw no nkyerɛ sɛ ɛyɛ ahotɔ. Hwɛ yiye wɔ nsɛnkyerɛnne biara a ɛnyɛ daa ho.'
  },

{ interaction_id: 'I036', herb_id: 'H018', drug_id: 'D020', severity_id: 'S004', reference_id: 'R009', evidence_level: 'traditional-use-caution',
  effect: 'Mistletoe contains cardioactive compounds that may dangerously interact with cardiac medication', effect_tw: 'Afe wɔ nneɛma a ebetumi aka akoma aduro ho na ama ayɛ asiane kɛse.',
  mechanism: 'Potential additive cardiac glycoside-like activity', mechanism_tw: 'Afe mu nneɛma betumi ayɛ adwuma te sɛ Digoxin na ama akoma ho haw ayɛ kɛse.',
  recommendation: 'Combination should generally be avoided; consult a cardiologist.', recommendation_tw: 'Ɛsɛ sɛ wɔmfa wɔn bom; bisa akoma ho dɔkota ansa.',
  ui_display: 'Do not combine African Mistletoe with Lanoxin (Digoxin) without a cardiologist\'s guidance.', ui_display_tw: 'Mfa Afe nka Lanoxin (Digoxin) ho gye sɛ akoma ho dɔkota ama wo kwan.',
  guidance: 'Watch for signs of cardiac glycoside toxicity — nausea, vomiting, visual disturbances, or irregular heartbeat — and seek urgent care if these occur.', guidance_tw: 'Hwɛ sɛnkyerɛnne te sɛ yamtuo, ɔfe, aniwa mu nsakrae, anaa akoma a ɛrebɔ no nyɛ pɛ. Sɛ eyinom ba a, kɔ ayaresabea ntɛm.' },


{ interaction_id: 'I037', herb_id: 'H018', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'traditional-use-caution',
  effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya bɔ so atew kɛse.',
  mechanism: 'Additive antihypertensive effect (traditional use data)', mechanism_tw: 'Afe betumi aka Norvasc adwuma ho na ama mogya bɔ so atew kɛse (nea wɔasua wɔ amammerɛ mu adwuma so).',
  recommendation: 'Monitor blood pressure closely and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya bɔ so yiye na bisa ɔdɔkota.',
  ui_display: 'African Mistletoe may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Afe betumi aboa Norvasc ma mogya bɔ so atew kɛse.',
  guidance: 'Watch for dizziness or light-headedness and check blood pressure regularly. Because mistletoe also affects the heart, mention its use to your doctor even if blood pressure control seems fine.', guidance_tw: 'Hwɛ sɛ wo ti mu retwa anaa wote sɛ worebɛhwe ase, na hwɛ wo mogya bɔ so daa. Esiane sɛ Afe betumi aka akoma nso nti, ka kyerɛ ɔdɔkota sɛ wodi Afe, sɛ mpo wo mogya bɔ so te sɛnea ɛsɛ.' },


{ interaction_id: 'I038', herb_id: 'H019', drug_id: 'D020', severity_id: 'S002', reference_id: 'R009', evidence_level: 'limited-data',
  effect: 'Theobromine content may mildly affect cardiac rhythm alongside cardiac medication', effect_tw: 'Theobromine a ɛwɔ Kokoo mu betumi aka akoma bɔ so kakraa.',
  mechanism: 'Mild additive cardiostimulant effect', mechanism_tw: 'Theobromine a ɛwɔ Kokoo mu betumi ama akoma anya ahoɔden kakraa bere a wɔde ka Digoxin ho.',
  recommendation: 'Use in moderation and inform your prescriber.', recommendation_tw: 'Fa no kakraa na ka kyerɛ ɔdɔkota.',
  ui_display: 'Large amounts of Cocoa may mildly affect heart rhythm alongside Lanoxin (Digoxin).', ui_display_tw: 'Kokoo dodow betumi aka akoma bɔ so kakraa sɛ wɔde ka Lanoxin (Digoxin) ho.',
  guidance: 'Normal food amounts of cocoa/chocolate are lower risk than concentrated cocoa supplements. Report any palpitations or irregular heartbeat to your doctor.', guidance_tw: 'Kokoo anaa chocolate dodow a wɔde di aduane mu yɛ asiane ketewa sen Kokoo aduro a wɔatwa mu (supplements). Sɛ wote sɛ wo koma rebɔ ntɛm anaa ɛrebɔ no nyɛ pɛ a, ka kyerɛ ɔdɔkota.' },


{ interaction_id: 'I039', herb_id: 'H019', drug_id: 'D018', severity_id: 'S001', reference_id: 'R010', evidence_level: 'limited-data',
  effect: 'Mild stimulant content may slightly reduce sedative effect', effect_tw: 'Ebetumi ama nna aduro no annyɛ adwuma yiye kakraa.',
  mechanism: 'Mild pharmacodynamic antagonism', mechanism_tw: 'Kokoo mu nneɛma a ɛma ahoɔden betumi ako atia Valium nna adwuma kakraa.',
  recommendation: 'Use in moderation; monitor for reduced sedative effect.', recommendation_tw: 'Fa no kakraa na hwɛ sɛ nna aduro no adwuma resesa anaa.',
  ui_display: 'Cocoa\'s mild stimulant content may slightly work against Valium\'s calming effect.', ui_display_tw: 'Kokoo mu ahoɔden nneɛma betumi ama Valium a ɛma dwoeɛ no adwuma tew kakraa.',
  guidance: 'Effect is generally mild at normal food amounts; limit cocoa/chocolate close to when you take Valium if you notice it feels less effective.', guidance_tw: 'Mpɛn pii no Kokoo/chocolate a wɔde di aduane mu nyɛ asiane kɛse. Sɛ wohu sɛ Valium nnyɛ adwuma yiye a, tew Kokoo/chocolate a wodi bere a worefa Valium no ho.' },


{ interaction_id: 'I040', herb_id: 'H020', drug_id: 'D009', severity_id: 'S001', reference_id: 'R003', evidence_level: 'limited-data',
  effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara a ɛda adi.',
  mechanism: 'Unknown', mechanism_tw: 'Wɔnnim.',
  recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa no ahwɛyiye na hwɛ sɛnkyerɛnne biara a ɛnyɛ sɛnea ɛte daa.',
  ui_display: 'No significant interaction is documented between Baobab and Amoxil.', ui_display_tw: 'Wɔnhu haw kɛse biara wɔ Ɔsa ne Amoxil ntam.',
  guidance: 'This reflects a lack of documented problems, not proof of safety. Use normal caution and stop if you notice anything unusual.', guidance_tw: 'Eyi kyerɛ sɛ wɔnhu haw a wɔakyerɛw ho asɛm, nanso ɛnkyerɛ sɛ ɛyɛ ahotɔ koraa. Fa no yiye na sɛ woahu biribi a ɛnyɛ adwene a, gyae.' },
  
  { interaction_id: 'I041', herb_id: 'H020', drug_id: 'D026', severity_id: 'S001', reference_id: 'R003', evidence_level: 'limited-data',
  effect: 'No significant documented interaction', effect_tw: 'Wɔnhu haw kɛse biara.',
  mechanism: 'Unknown', mechanism_tw: 'Wɔnnim.',
  recommendation: 'Use with caution and monitor for unusual symptoms.', recommendation_tw: 'Fa ho yiye na hwɛ sɛnkyerɛnne biara a ɛnyɛ ɔkwan so.',
  ui_display: 'No significant interaction is documented between Baobab and Coartem.', ui_display_tw: 'Wɔnhu haw kɛse biara wɔ Ɔsa ne Coartem ntam.',
  guidance: 'This reflects a lack of documented problems, not proof of safety. Use normal caution and stop if you notice anything unusual, and complete the full Coartem course as prescribed.', guidance_tw: 'Eyi kyerɛ sɛ wɔnhu haw biara a wɔakyerɛw ho, ɛnyɛ sɛ wɔahu sɛ ɛyɛ ahotɔ koraa. Fa ho yiye, na sɛ woahu biribi a ɛnyɛ ɔkwan so a, gyae. Di Coartem no nyinaa sɛnea ɔdɔkota akyerɛ.' },

{ interaction_id: 'I042', herb_id: 'H002', drug_id: 'D002', severity_id: 'S002', reference_id: 'R006', evidence_level: 'traditional-use-caution',
  effect: 'May enhance blood-pressure-lowering effect', effect_tw: 'Ebetumi ama mogya nhyɛso so atew kɛse.',
  mechanism: 'Additive antihypertensive effect (traditional use data)', mechanism_tw: 'Nim betumi aka Norvasc adwuma ho na ama mogya nhyɛso so atew kɛse (nea wɔasua wɔ amammerɛ mu adwuma so).',
  recommendation: 'Monitor blood pressure and consult a healthcare professional.', recommendation_tw: 'Hwɛ wo mogya nhyɛso na bisa ɔdɔkota.',
  ui_display: 'Neem may add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Nim betumi aka Norvasc adwuma ho na ama mogya nhyɛso so atew kɛse.',
  guidance: 'Watch for dizziness or light-headedness and check blood pressure regularly, especially when starting combined use.', guidance_tw: 'Hwɛ sɛ wo ti mu retwa anaa wote sɛ worebɛhwe ase, na hwɛ wo mogya nhyɛso daa, titiriw bere a wofiri ase de wɔn bom.' },

{ interaction_id: 'I043', herb_id: 'H002', drug_id: 'D001', severity_id: 'S002', reference_id: 'R005', evidence_level: 'emerging-evidence',
  effect: 'May enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikre so atew kɛse.',
  mechanism: 'Additive hypoglycaemic effect', mechanism_tw: 'Nim betumi aka Glucophage adwuma ho na ama mogya mu asikre so atew kɛse.',
  recommendation: 'Monitor blood glucose closely.', recommendation_tw: 'Hwɛ wo mogya mu asikre yiye.',
  ui_display: 'Neem may add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Nim betumi aka Glucophage adwuma ho na ama mogya mu asikre so atew kɛse.',
  guidance: 'Watch for symptoms of low blood sugar, especially if neem is used regularly alongside diabetes medication.', guidance_tw: 'Hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikre so atew dodo, titiriw sɛ wodi Nim daa ka asikre yareɛ aduro ho.' },

{ interaction_id: 'I044', herb_id: 'H003', drug_id: 'D002', severity_id: 'S001', reference_id: 'R006', evidence_level: 'limited-data',
  effect: 'May mildly lower blood pressure', effect_tw: 'Ebetumi ama mogya nhyɛso so atew kakraa.',
  mechanism: 'Mild additive antihypertensive effect', mechanism_tw: 'Ginger betumi aka Norvasc adwuma ho kakraa na ama mogya nhyɛso so atew.',
  recommendation: 'Use with caution and monitor blood pressure.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya nhyɛso.',
  ui_display: 'Ginger may slightly add to Norvasc\'s blood-pressure-lowering effect.', ui_display_tw: 'Ginger betumi aka Norvasc adwuma ho kakraa na ama mogya nhyɛso so atew.',
  guidance: 'Effect is usually mild at typical food/tea amounts of ginger. Watch for dizziness, especially with concentrated ginger supplements.', guidance_tw: 'Mpɛn pii no, Ginger a wɔde ka aduane anaa nsa mu no nyɛ den. Hwɛ sɛ wo ti mu retwa, titiriw sɛ wode Ginger aduro dodow (supplements) di.' },

{ interaction_id: 'I045', herb_id: 'H004', drug_id: 'D001', severity_id: 'S001', reference_id: 'R005', evidence_level: 'limited-data',
  effect: 'May mildly enhance glucose-lowering effect', effect_tw: 'Ebetumi ama mogya mu asikre so atew kakraa.',
  mechanism: 'Mild additive hypoglycaemic effect', mechanism_tw: 'Galik betumi aka Glucophage adwuma ho kakraa na ama mogya mu asikre so atew.',
  recommendation: 'Use with caution and monitor blood glucose.', recommendation_tw: 'Fa ho yiye na hwɛ wo mogya mu asikre.',
  ui_display: 'Garlic may slightly add to Glucophage\'s blood-sugar-lowering effect.', ui_display_tw: 'Galik betumi aka Glucophage adwuma ho kakraa na ama mogya mu asikre so atew.',
  guidance: 'Effect is usually mild at normal cooking amounts of garlic; be more cautious with concentrated garlic supplements. Watch for symptoms of low blood sugar.', guidance_tw: 'Galik a wɔde noa aduane no taa nyɛ asiane kɛse. Fa ho yiye wɔ Galik aduro dodow (supplements) ho, na hwɛ sɛnkyerɛnne a ɛkyerɛ sɛ mogya mu asikre so atew dodo.' },


];

async function seed() {
  let client;

  try {
    client = await pool.connect();

    await client.query('BEGIN');

    for (const s of severities) {
      await client.query(
        `INSERT INTO severity
          (severity_id, severity_name, severity_rank, icon, ui_display, ui_display_tw)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (severity_id) DO NOTHING`,
        [
          s.severity_id,
          s.severity_name,
          s.severity_rank,
          s.icon,
          s.ui_display,
          s.ui_display_tw,
        ],
      );
    }

    for (const r of references) {
      await client.query(
        `INSERT INTO reference
          (reference_id, title, organization, source_type, year, reference_url)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (reference_id) DO NOTHING`,
        [
          r.reference_id,
          r.title,
          r.organization,
          r.source_type,
          r.year,
          r.reference_url,
        ],
      );
    }

    for (const h of herbs) {
      await client.query(
        `INSERT INTO herb
          (herb_id, herb_name, local_name, description, description_tw)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (herb_id) DO NOTHING`,
        [
          h.herb_id,
          h.herb_name,
          h.local_name,
          h.description,
          h.description_tw,
        ],
      );
    }

    for (const d of drugs) {
      await client.query(
        `INSERT INTO drug
          (drug_id, drug_name, generic_name, description, description_tw)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (drug_id) DO NOTHING`,
        [
          d.drug_id,
          d.drug_name,
          d.generic_name,
          d.description,
          d.description_tw,
        ],
      );
    }

    for (const i of interactions) {
      await client.query(
        `INSERT INTO interaction
          (
            interaction_id,
            herb_id,
            drug_id,
            severity_id,
            reference_id,
            effect,
            effect_tw,
            mechanism,
            mechanism_tw,
            recommendation,
            recommendation_tw,
            ui_display,
            ui_display_tw,
            guidance,
            guidance_tw,
            evidence_level
          )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
         ON CONFLICT (interaction_id) DO NOTHING`,
        [
          i.interaction_id,
          i.herb_id,
          i.drug_id,
          i.severity_id,
          i.reference_id,
          i.effect,
          i.effect_tw,
          i.mechanism,
          i.mechanism_tw,
          i.recommendation,
          i.recommendation_tw,
          i.ui_display,
          i.ui_display_tw,
          i.guidance,
          i.guidance_tw,
          i.evidence_level,
        ],
      );
    }

    await client.query('COMMIT');

    console.log(
      `Seed complete: ${herbs.length} herbs, ${drugs.length} drugs, ${severities.length} severities, ${references.length} references, ${interactions.length} interactions.`,
    );
  } catch (err) {
    if (client) {
      await client.query('ROLLBACK');
    }

    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

seed();