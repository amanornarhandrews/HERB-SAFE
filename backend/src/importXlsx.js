/**
 * Merges the curated HerbSafe spreadsheet into the existing database.
 *
 * WHY THIS IS A MERGE AND NOT A RELOAD
 * The spreadsheet reuses the same ID space as the seed data but assigns
 * different meanings to it - in the file H001 is Neem and D001 is Paracetamol,
 * while in the seeded database H001 is Moringa and D001 is Glucophage/Metformin.
 * Importing by ID would therefore silently attach every interaction to the wrong
 * herb and drug. Entities are matched by NAME instead (English name, Twi/local
 * name, or generic drug name), and anything unmatched is inserted under a freshly
 * allocated ID so the two ID spaces never collide.
 *
 * MERGE POLICY (agreed with the project owner)
 *   - Where a herb+drug pair exists in both sources, the spreadsheet wins for
 *     the clinical fields, but the curated Twi translations already in the
 *     database are preserved - the file has no Twi content and mistranslating a
 *     safety warning is a real risk.
 *   - Existing rows the spreadsheet does not mention are left untouched. They
 *     carry the only Low and Contraindicated records in the dataset.
 *
 * Safe to run more than once: every write is an upsert keyed on natural keys.
 *
 *   node src/importXlsx.js [path/to/file.xlsx] [--dry-run]
 */

const path = require('path');
const XLSX = require('xlsx');
const { createPool } = require('./db');
require('dotenv').config();

const DEFAULT_FILE = path.join(__dirname, '..', 'HerbSafe Database new (1).xlsx');
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const FILE = args.find((a) => !a.startsWith('--')) || DEFAULT_FILE;

const pool = createPool();

// ---------------------------------------------------------------- helpers

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Spreadsheet cells carry hard line breaks from manual entry (one reference
 * packs three citations into a single cell). Collapse them so the text renders
 * as a single readable string in the UI without losing any content.
 */
const clean = (s) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim() || null);

/** "Neem (Dongoyaro)" -> { name: 'Neem', local: 'Dongoyaro' } */
function splitVernacular(raw) {
  const m = String(raw || '').match(/^([^(]+)\(([^)]*)\)\s*$/);
  if (!m) return { name: String(raw || '').trim(), local: null };
  return { name: m[1].trim(), local: m[2].replace(/\*/g, '').trim() || null };
}

/**
 * The sheet packs effect and mechanism into one cell as
 * "Additive hypoglycemic effect: Neem is antihyperglycemic."
 * 85 of 90 rows follow that shape; the rest are a single sentence with no
 * mechanism, which is stored whole as the effect.
 */
function splitEffect(text) {
  const t = String(text || '').trim();
  const i = t.indexOf(':');
  if (i <= 0) return { effect: t, mechanism: null };
  return { effect: t.slice(0, i).trim(), mechanism: t.slice(i + 1).trim() };
}

/**
 * One reference is a span ("2010-2022") rather than a single year, so the
 * column takes the first year and the full span is kept in the journal text
 * where nothing is lost.
 */
function parseYear(value) {
  if (typeof value === 'number') return value;
  const m = String(value || '').match(/\d{4}/);
  return m ? parseInt(m[0], 10) : null;
}

function journalWithSpan(journal, rawYear) {
  const isSpan = typeof rawYear === 'string' && /\d{4}\D+\d{4}/.test(rawYear);
  if (!isSpan) return journal;
  return journal ? `${journal} (${rawYear})` : String(rawYear);
}

/** Next free id for a prefix, e.g. nextId('H', ['H001','H002']) -> 'H003' */
function makeIdAllocator(prefix, existingIds) {
  let max = 0;
  for (const id of existingIds) {
    const m = String(id).match(new RegExp(`^${prefix}(\\d+)$`));
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return () => `${prefix}${String(++max).padStart(3, '0')}`;
}

// The spreadsheet has no evidence_level column. Derive it from the severity
// bucket rather than inventing a confidence the source does not claim.
function evidenceFor(severityId) {
  return severityId === 'S005' ? 'limited-data' : 'emerging-evidence';
}

// ------------------------------------------------------------------- main

async function main() {
  const wb = XLSX.readFile(FILE);
  const sheet = (n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: null });

  const xHerbs = sheet('Herbs');
  const xDrugs = sheet('Drugs');
  const xRefs = sheet('References');
  const xInter = sheet('Interactions');

  const client = await pool.connect();
  const stats = {
    herbsMatched: 0, herbsAdded: 0, herbsEnriched: 0,
    drugsMatched: 0, drugsAdded: 0, drugsEnriched: 0,
    refsAdded: 0, interUpdated: 0, interAdded: 0,
  };

  try {
    await client.query('BEGIN');

    // -- severity: ensure the spreadsheet's 5th bucket exists ---------------
    await client.query(
      `INSERT INTO severity (severity_id, severity_name, severity_rank, icon, ui_display, ui_display_tw)
       VALUES ('S005', 'Insufficient Data', 0, 'question', 'Not Enough Evidence', 'Adanse Nnooso')
       ON CONFLICT (severity_id) DO NOTHING`
    );

    // -- herbs -------------------------------------------------------------
    const { rows: dbHerbs } = await client.query('SELECT herb_id, herb_name, local_name FROM herb');
    const allocHerb = makeIdAllocator('H', dbHerbs.map((h) => h.herb_id));
    const herbIdMap = {}; // spreadsheet herbID -> database herb_id

    for (const r of xHerbs) {
      const { name, local } = splitVernacular(r['herbName (vernacular name)']);
      const hit = dbHerbs.find(
        (d) =>
          norm(d.herb_name) === norm(name) ||
          norm(d.local_name) === norm(name) ||
          (local && (norm(d.herb_name) === norm(local) || norm(d.local_name) === norm(local)))
      );

      if (hit) {
        herbIdMap[r.herbID] = hit.herb_id;
        stats.herbsMatched++;
        // Enrich in place: add the scientific name, and fill local_name /
        // description only where the database has nothing.
        const res = await client.query(
          `UPDATE herb
              SET scientific_name = COALESCE($2, scientific_name),
                  local_name      = COALESCE(local_name, $3),
                  description     = COALESCE(NULLIF(description, ''), $4)
            WHERE herb_id = $1`,
          [hit.herb_id, clean(r.scientificName), local, clean(r.description)]
        );
        if (res.rowCount) stats.herbsEnriched++;
      } else {
        const id = allocHerb();
        herbIdMap[r.herbID] = id;
        stats.herbsAdded++;
        await client.query(
          `INSERT INTO herb (herb_id, herb_name, local_name, scientific_name, description)
           VALUES ($1, $2, $3, $4, $5)`,
          [id, name, local, clean(r.scientificName), clean(r.description)]
        );
        dbHerbs.push({ herb_id: id, herb_name: name, local_name: local });
      }
    }

    // -- drugs -------------------------------------------------------------
    const { rows: dbDrugs } = await client.query('SELECT drug_id, drug_name, generic_name FROM drug');
    const allocDrug = makeIdAllocator('D', dbDrugs.map((d) => d.drug_id));
    const drugIdMap = {};

    for (const r of xDrugs) {
      const { name: brand } = splitVernacular(r.commonDrugName);
      // Generic names carry qualifiers the database does not use:
      // "Warfarin sodium" -> warfarin, "Human Insulin" -> insulin.
      const generic = norm(String(r.genericName).replace(/\(.*\)/, '').replace(/\+/g, ' '));
      const genericHead = generic.replace(/^human /, '').split(' ')[0];

      const hit = dbDrugs.find((d) => {
        const dg = norm(String(d.generic_name).replace(/-/g, ' '));
        if (dg === generic) return true;
        if (norm(d.drug_name) === norm(brand)) return true;
        // Head-word match guards against "warfarin" vs "warfarin sodium".
        return genericHead.length > 5 && dg.split(' ')[0] === genericHead;
      });

      if (hit) {
        drugIdMap[r.drugID] = hit.drug_id;
        stats.drugsMatched++;
        const res = await client.query(
          `UPDATE drug
              SET drug_class  = COALESCE($2, drug_class),
                  description = COALESCE(NULLIF(description, ''), $3)
            WHERE drug_id = $1`,
          [hit.drug_id, clean(r.drugClass), clean(r.description)]
        );
        if (res.rowCount) stats.drugsEnriched++;
      } else {
        const id = allocDrug();
        drugIdMap[r.drugID] = id;
        stats.drugsAdded++;
        await client.query(
          `INSERT INTO drug (drug_id, drug_name, generic_name, drug_class, description)
           VALUES ($1, $2, $3, $4, $5)`,
          [id, brand, clean(r.genericName), clean(r.drugClass), clean(r.description)]
        );
        dbDrugs.push({ drug_id: id, drug_name: brand, generic_name: r.genericName });
      }
    }

    // -- references --------------------------------------------------------
    // The file's R001-R009 are real citations that collide with the seed's
    // generic R001-R010 placeholders, so they are re-keyed onto fresh ids.
    const { rows: dbRefs } = await client.query('SELECT reference_id, title FROM reference');
    const allocRef = makeIdAllocator('R', dbRefs.map((r) => r.reference_id));
    const refIdMap = {};

    for (const r of xRefs) {
      const title = clean(r['title / source']);
      const existing = dbRefs.find((d) => norm(d.title) === norm(title));
      if (existing) {
        refIdMap[r.referenceID] = existing.reference_id;
        continue;
      }
      const id = allocRef();
      refIdMap[r.referenceID] = id;
      stats.refsAdded++;
      
      await client.query(
  `INSERT INTO reference 
   (reference_id, title, organization, source_type, year, reference_url)
   VALUES ($1, $2, $3, $4, $5, $6)`,
  [
    id,
    clean(title),
    clean(r.organization || r['organization']),
    clean(r['journal / type']),
    parseYear(r.year),
    clean(r.URL)
  ]
);

    }

    // -- interactions ------------------------------------------------------
    const { rows: dbInter } = await client.query('SELECT interaction_id, herb_id, drug_id FROM interaction');
    const allocInter = makeIdAllocator('I', dbInter.map((i) => i.interaction_id));
    const byPair = new Map(dbInter.map((i) => [`${i.herb_id}|${i.drug_id}`, i.interaction_id]));

    const skipped = [];
    for (const r of xInter) {
      const herbId = herbIdMap[r.herbID];
      const drugId = drugIdMap[r.drugID];
      if (!herbId || !drugId) {
        skipped.push(`${r.interactionID} (herb ${r.herbID} / drug ${r.drugID})`);
        continue;
      }

      const { effect, mechanism } = splitEffect(clean(r['effect (mechanism)']));
      const referenceId = refIdMap[r.referenceID] || null;
      const existingId = byPair.get(`${herbId}|${drugId}`);

      if (existingId) {
        // Spreadsheet wins on clinical fields; curated Twi text is kept.
        await client.query(
          `UPDATE interaction
              SET severity_id    = $2,
                  reference_id   = $3,
                  effect         = $4,
                  mechanism      = $5,
                  recommendation = $6,
                  evidence_level = $7
            WHERE interaction_id = $1`,
          [existingId, r.severityID, referenceId, clean(effect), clean(mechanism), clean(r.recommendation), evidenceFor(r.severityID)]
        );
        stats.interUpdated++;
      } else {
        const id = allocInter();
        await client.query(
          `INSERT INTO interaction
             (interaction_id, herb_id, drug_id, severity_id, reference_id,
              effect, mechanism, recommendation, evidence_level)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, herbId, drugId, r.severityID, referenceId, clean(effect), clean(mechanism), clean(r.recommendation), evidenceFor(r.severityID)]
        );
        byPair.set(`${herbId}|${drugId}`, id);
        stats.interAdded++;
      }
    }

    if (DRY_RUN) {
      await client.query('ROLLBACK');
      console.log('DRY RUN - rolled back, nothing was written.\n');
    } else {
      await client.query('COMMIT');
    }

    console.log(`Source: ${path.basename(FILE)}`);
    console.log(`  herbs        : ${stats.herbsMatched} matched (${stats.herbsEnriched} enriched), ${stats.herbsAdded} added`);
    console.log(`  drugs        : ${stats.drugsMatched} matched (${stats.drugsEnriched} enriched), ${stats.drugsAdded} added`);
    console.log(`  references   : ${stats.refsAdded} added`);
    console.log(`  interactions : ${stats.interUpdated} updated, ${stats.interAdded} added`);
    if (skipped.length) console.log(`  SKIPPED (unmapped): ${skipped.join(', ')}`);

    const { rows: totals } = await client.query(
      `SELECT (SELECT count(*) FROM herb) AS herbs,
              (SELECT count(*) FROM drug) AS drugs,
              (SELECT count(*) FROM interaction) AS interactions,
              (SELECT count(*) FROM reference) AS refs`
    );
    console.log(`\nDatabase now holds: ${totals[0].herbs} herbs, ${totals[0].drugs} drugs, ` +
                `${totals[0].interactions} interactions, ${totals[0].refs} references.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});
