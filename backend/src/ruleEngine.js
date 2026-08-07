const db = require('./db');

/**
 * Rule-Based Interaction Engine
 * Implements Rules 1-4 exactly as specified in the design document.
 * This module is the ONLY component permitted to make interaction
 * determinations. It never calls the AI - it only reads verified
 * database records. The AI layer (see aiAssistant.js) consumes the
 * output of this engine and is never allowed to override it.
 */

// Rule 1 - Validate Input: resolve herb/drug by id or exact name
async function findHerbByIdentifier(identifier) {
  const { rows } = await db.query(
    `SELECT * FROM herb WHERE herb_id = $1 OR LOWER(herb_name) = LOWER($1) OR LOWER(local_name) = LOWER($1)`,
    [identifier]
  );
  return rows[0] || null;
}

async function findDrugByIdentifier(identifier) {
  const { rows } = await db.query(
    `SELECT * FROM drug WHERE drug_id = $1 OR LOWER(drug_name) = LOWER($1) OR LOWER(generic_name) = LOWER($1)`,
    [identifier]
  );
  return rows[0] || null;
}

// Fuzzy "did you mean" suggestions using pg_trgm similarity (Rule engine's
// search-assistance support function, backing Core Function 5 of the AI layer).
async function suggestHerbs(identifier, limit = 3) {
  const { rows } = await db.query(
    `SELECT herb_id, herb_name, local_name,
            GREATEST(similarity(herb_name, $1), similarity(local_name, $1)) AS score
     FROM herb
     WHERE similarity(herb_name, $1) > 0.2 OR similarity(local_name, $1) > 0.2
        OR herb_name ILIKE $1 || '%' OR local_name ILIKE $1 || '%'
     ORDER BY score DESC NULLS LAST, herb_name
     LIMIT $2`,
    [identifier, limit]
  );
  return rows;
}

async function suggestDrugs(identifier, limit = 3) {
  const { rows } = await db.query(
    `SELECT drug_id, drug_name, generic_name,
            GREATEST(similarity(drug_name, $1), similarity(generic_name, $1)) AS score
     FROM drug
     WHERE similarity(drug_name, $1) > 0.2 OR similarity(generic_name, $1) > 0.2
        OR drug_name ILIKE $1 || '%' OR generic_name ILIKE $1 || '%'
     ORDER BY score DESC NULLS LAST, drug_name
     LIMIT $2`,
    [identifier, limit]
  );
  return rows;
}

/**
 * checkInteraction(herbIdentifier, drugIdentifier)
 * Implements Rules 1-4 end to end and returns a structured, explainable result.
 */
async function checkInteraction(herbIdentifier, drugIdentifier) {
  // Rule 1 - Validate Input
  const herb = await findHerbByIdentifier(herbIdentifier);
  const drug = await findDrugByIdentifier(drugIdentifier);

  if (!herb || !drug) {
    const result = {
      status: 'NOT_FOUND',
      message: 'The selected herb or drug could not be found in the database.',
      herb: herb || null,
      drug: drug || null,
    };
    if (!herb) result.herbSuggestions = await suggestHerbs(herbIdentifier);
    if (!drug) result.drugSuggestions = await suggestDrugs(drugIdentifier);
    return result;
  }

  // Rule 2 - Interaction Found (search Interaction table using herbID/drugID)
  // const { rows } = await db.query(
  //   `SELECT i.*, s.severity_name, s.severity_rank, s.icon, s.ui_display, s.ui_display_tw,
  //           r.title AS reference_title, r.year AS reference_year
  //    FROM interaction i
  //    JOIN severity s ON i.severity_id = s.severity_id
  //    LEFT JOIN reference r ON i.reference_id = r.reference_id
  //    WHERE i.herb_id = $1 AND i.drug_id = $2`,
  //   [herb.herb_id, drug.drug_id]
  // );

  const { rows } = await db.query(
`SELECT 
    i.*,

    s.severity_name,
    s.severity_rank,
    s.icon,

    s.ui_display AS severity_ui_display,
    s.ui_display_tw AS severity_ui_display_tw,

    r.title AS reference_title,
    r.year AS reference_year

 FROM interaction i
 JOIN severity s ON i.severity_id = s.severity_id
 LEFT JOIN reference r ON i.reference_id = r.reference_id
 WHERE i.herb_id = $1 AND i.drug_id = $2`,
[herb.herb_id, drug.drug_id]
);

  if (rows.length === 0) {
    // Rule 3 - No Interaction Found
    return {
      status: 'NO_INTERACTION_FOUND',
      message: 'No documented interaction was found. This does not necessarily mean the combination is completely safe. Please consult a qualified healthcare professional.',
      herb,
      drug,
    };
  }

  const record = rows[0];

  // Rule 4 - Severity Evaluation (guidance text keyed by severity)
  const severityGuidance = {
    Low: 'Low risk. General precautions apply; monitor as advised.',
    Moderate: 'Use with caution. Monitoring is recommended.',
    High: 'High risk. Consultation with a healthcare professional is advised before use.',
    Contraindicated: 'Critical warning: this herb and drug should not be used together.',
    // Absence of evidence is not evidence of safety - say so explicitly.
    'Insufficient Data': 'There is not enough published evidence to judge this combination. Treat it as unverified and consult a healthcare professional before combining.',
  };

  return {
    status: 'INTERACTION_FOUND',
    herb,
    drug,
    // interaction: {
    //   interactionId: record.interaction_id,
    //   effect: record.effect,
    //   effectTw: record.effect_tw,
    //   mechanism: record.mechanism,
    //   recommendation: record.recommendation,
    //   recommendationTw: record.recommendation_tw,
    //   evidenceLevel: record.evidence_level,

    interaction: {
    interactionId: record.interaction_id,

    effect: record.effect,
    effectTw: record.effect_tw,

    mechanism: record.mechanism,
    mechanismTw: record.mechanism_tw,

    recommendation: record.recommendation,
    recommendationTw: record.recommendation_tw,

    uiDisplay: record.ui_display,
    uiDisplayTw: record.ui_display_tw,

    guidance: record.guidance,
    guidanceTw: record.guidance_tw,

    evidenceLevel: record.evidence_level,

      // severity: {
      //   id: record.severity_id,
      //   name: record.severity_name,
      //   rank: record.severity_rank,
      //   icon: record.icon,
      //   uiDisplay: record.ui_display,
      //   uiDisplayTw: record.ui_display_tw,
      //   guidance: severityGuidance[record.severity_name] || '',
      // },

      severity: {
    id: record.severity_id,
    name: record.severity_name,
    rank: record.severity_rank,
    icon: record.icon,

    uiDisplay: record.severity_ui_display,
    uiDisplayTw: record.severity_ui_display_tw,

    guidance: severityGuidance[record.severity_name] || '',
},
      reference: record.reference_id
        ? { id: record.reference_id, title: record.reference_title, year: record.reference_year }
        : null,
    },
  };
}

async function listHerbs() {
  const { rows } = await db.query(`SELECT * FROM herb ORDER BY herb_name`);
  return rows;
}

async function listDrugs() {
  const { rows } = await db.query(`SELECT * FROM drug ORDER BY drug_name`);
  return rows;
}

async function getHerbInfo(identifier) {
  return findHerbByIdentifier(identifier);
}

async function getDrugInfo(identifier) {
  return findDrugByIdentifier(identifier);
}

module.exports = {
  checkInteraction,
  findHerbByIdentifier,
  findDrugByIdentifier,
  suggestHerbs,
  suggestDrugs,
  listHerbs,
  listDrugs,
  getHerbInfo,
  getDrugInfo,
};
