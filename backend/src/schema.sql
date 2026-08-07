-- HerbSafe Database Schema
-- PostgreSQL 14+

{/*DROP TABLE IF EXISTS interaction CASCADE;
DROP TABLE IF EXISTS herb CASCADE;
DROP TABLE IF EXISTS drug CASCADE;
DROP TABLE IF EXISTS severity CASCADE;
DROP TABLE IF EXISTS reference CASCADE;

CREATE TABLE herb (
    herb_id      VARCHAR(10) PRIMARY KEY,
    herb_name    VARCHAR(100) NOT NULL,
    local_name   VARCHAR(100),
    scientific_name VARCHAR(120),  -- binomial name, e.g. Azadirachta indica
    description  TEXT,
    description_tw TEXT,           -- Twi translation of description
    created_at   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE drug (
    drug_id      VARCHAR(10) PRIMARY KEY,
    drug_name    VARCHAR(100) NOT NULL,
    generic_name VARCHAR(100) NOT NULL,
    drug_class   VARCHAR(80),      -- e.g. NSAID, ACE inhibitor, Sulfonylurea
    description  TEXT,
    description_tw TEXT,
    created_at   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE severity (
    severity_id   VARCHAR(10) PRIMARY KEY,
    severity_name VARCHAR(30) NOT NULL,
    -- 1=Low .. 4=Contraindicated, for sorting/logic.
    -- Rank 0 is reserved for "Insufficient Data", which is an absence of
    -- evidence rather than a point on the severity scale - it must never sort
    -- above Contraindicated.
    severity_rank INT NOT NULL,
    icon          VARCHAR(20),
    ui_display    VARCHAR(50),
    ui_display_tw VARCHAR(50)
);

CREATE TABLE reference (
    reference_id VARCHAR(10) PRIMARY KEY,
    title        TEXT NOT NULL,
    year         INT,
    journal      VARCHAR(160),     -- journal name / source type, e.g. "Phytotherapy Res. (Review)"
    url          TEXT              -- link to the source where one is published
);

CREATE TABLE interaction (
    interaction_id   VARCHAR(10) PRIMARY KEY,
    herb_id          VARCHAR(10) NOT NULL REFERENCES herb(herb_id),
    drug_id          VARCHAR(10) NOT NULL REFERENCES drug(drug_id),
    severity_id      VARCHAR(10) NOT NULL REFERENCES severity(severity_id),
    reference_id     VARCHAR(10) REFERENCES reference(reference_id),
    effect           TEXT NOT NULL,
    effect_tw        TEXT,
    mechanism        TEXT,
    recommendation   TEXT NOT NULL,
    recommendation_tw TEXT,
    evidence_level   VARCHAR(30) DEFAULT 'limited-data', -- well-documented | emerging-evidence | traditional-use-caution | limited-data
    created_at       TIMESTAMP DEFAULT NOW(),
    UNIQUE(herb_id, drug_id)
);


-- Enable fuzzy text search for "did you mean" matching
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_herb_name_trgm ON herb USING gin (herb_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_herb_local_trgm ON herb USING gin (local_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_drug_name_trgm ON drug USING gin (drug_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_drug_generic_trgm ON drug USING gin (generic_name gin_trgm_ops);
*/}



-- HerbSafe Database Schema
-- PostgreSQL 14+

DROP TABLE IF EXISTS interaction CASCADE;
DROP TABLE IF EXISTS herb CASCADE;
DROP TABLE IF EXISTS drug CASCADE;
DROP TABLE IF EXISTS severity CASCADE;
DROP TABLE IF EXISTS reference CASCADE;


-- HERBS TABLE

CREATE TABLE herb (
    herb_id VARCHAR(10) PRIMARY KEY,

    herb_name VARCHAR(100) NOT NULL,
    local_name VARCHAR(100),

    scientific_name VARCHAR(120),

    description TEXT,
    description_tw TEXT,

    created_at TIMESTAMP DEFAULT NOW()
);



-- DRUGS TABLE
CREATE TABLE drug (
    drug_id VARCHAR(10) PRIMARY KEY,

    drug_name VARCHAR(100) NOT NULL,

    generic_name VARCHAR(100) NOT NULL,

    drug_class VARCHAR(80),

    description TEXT,
    description_tw TEXT,

    created_at TIMESTAMP DEFAULT NOW()
);



-- SEVERITY TABLE

CREATE TABLE severity (
    severity_id VARCHAR(10) PRIMARY KEY,

    severity_name VARCHAR(30) NOT NULL,

    /*
      Severity ranking:
      0 = Insufficient data
      1 = Low risk
      2 = Moderate caution
      3 = High risk
      4 = Contraindicated
    */

    severity_rank INT NOT NULL,

    icon VARCHAR(20),

    ui_display VARCHAR(50),
    ui_display_tw VARCHAR(50)
);



-- REFERENCES TABLE

CREATE TABLE reference (
    reference_id VARCHAR(10) PRIMARY KEY,

    title TEXT NOT NULL,

    year INT,

    journal VARCHAR(160),

    url TEXT
);



-- INTERACTIONS TABLE

CREATE TABLE interaction (

    interaction_id VARCHAR(10) PRIMARY KEY,


    herb_id VARCHAR(10)
        NOT NULL
        REFERENCES herb(herb_id)
        ON DELETE CASCADE,


    drug_id VARCHAR(10)
        NOT NULL
        REFERENCES drug(drug_id)
        ON DELETE CASCADE,


    severity_id VARCHAR(10)
        NOT NULL
        REFERENCES severity(severity_id),


    reference_id VARCHAR(10)
        REFERENCES reference(reference_id),



    -- Explanation fields

    effect TEXT NOT NULL,

    effect_tw TEXT,


    mechanism TEXT,

    mechanism_tw TEXT,



    -- User recommendation

    recommendation TEXT NOT NULL,

    recommendation_tw TEXT,



    -- Short message displayed in chatbot

    ui_display TEXT,

    ui_display_tw TEXT,



    -- Detailed explanation

    guidance TEXT,

    guidance_tw TEXT,



    /*
      Evidence classification:
      - well-documented
      - emerging-evidence
      - traditional-use-caution
      - limited-data
    */

    evidence_level VARCHAR(30)
        DEFAULT 'limited-data',



    created_at TIMESTAMP DEFAULT NOW(),


    UNIQUE(herb_id, drug_id)

);



-- FUZZY SEARCH SUPPORT

CREATE EXTENSION IF NOT EXISTS pg_trgm;


CREATE INDEX IF NOT EXISTS idx_herb_name_trgm
ON herb USING gin (herb_name gin_trgm_ops);


CREATE INDEX IF NOT EXISTS idx_herb_local_trgm
ON herb USING gin (local_name gin_trgm_ops);


CREATE INDEX IF NOT EXISTS idx_drug_name_trgm
ON drug USING gin (drug_name gin_trgm_ops);


CREATE INDEX IF NOT EXISTS idx_drug_generic_trgm
ON drug USING gin (generic_name gin_trgm_ops);