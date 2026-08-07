import SeverityGauge from "./SeverityGauge";
import "./InteractionResultCard.css";

// Maps severity IDs to card styling
const SEVERITY_TONE = {
  S001: "low",
  S002: "moderate",
  S003: "high",
  S004: "contra",
  S005: "unknown",
};

const EVIDENCE_LABELS = {
  "limited-data": {
    en: "Limited data",
    tw: "Adanse kakraa na ɛwɔ hɔ",
  },

  "emerging-evidence": {
    en: "Emerging evidence",
    tw: "Adanse foforo a ɛreba",
  },

  "traditional-use-caution": {
    en: "Traditional-use caution",
    tw: "Kɔkɔbɔ a egyina amammerɛ so",
  },

  "well-documented": {
    en: "Well documented",
    tw: "Wɔakyerɛw ho adanse yiye",
  },
};

export default function InteractionResultCard({ result, language }) {
  if (!result) return null;


  // NOT FOUND
  if (result.status === "NOT_FOUND") {
    return (
      <article className="result-card result-card--unknown">
        <p>{result.message}</p>
      </article>
    );
  }

  // NO INTERACTION FOUND
  if (result.status === "NO_INTERACTION_FOUND") {
    return (
      <article className="result-card result-card--low">
        <div className="result-card__header">
          <div>
            <p className="result-card__eyebrow">
              {language === "tw"
                ? "Wɔanhu nkitahodi"
                : "No documented interaction found"}
            </p>

            <h3>
              {result.herb.herb_name}
              <span className="result-card__plus"> + </span>
              {result.drug.drug_name}
            </h3>
          </div>
        </div>

        {/* <div className="result-card__summary">{result.message}</div> */}
        <div className="result-card__summary">
          {language === "tw"
            ? "Wɔanhu nkitahodi bi a wɔakyerɛw ato hɔ. Eyi nkyerɛ sɛ saa nkabom yi yɛ ahobammɔ koraa. Yɛsrɛ wo bisa oduruyɛfo anaa apɔwmuden ho ɔbenfo."
            : result.message}
        </div>
      </article>
    );
  }

  const { herb, drug, interaction } = result;

  const { severity, reference } = interaction;

  const tone = SEVERITY_TONE[severity.id] || "unknown";

  console.log("SUMMARY DATA:", {
    uiDisplay: interaction.uiDisplay,
    uiDisplayTw: interaction.uiDisplayTw,
    raw_ui_display: interaction.ui_display,
    raw_ui_display_tw: interaction.ui_display_tw,
  });


  console.log("Card language:", language);
  console.log("Result:", result);
  return (
    <article className={`result-card result-card--${tone}`}>
      {/* HEADER */}
      <div className="result-card__header hs-stagger">
        <div style={{ "--i": 0 }}>
          <p className="result-card__eyebrow">
            {tone === "unknown"
              ? language === "tw"
                ? "Adanse no nni mu pefee"
                : "Evidence unclear"
              : language === "tw"
                ? "Wohu nkitahodi"
                : "Interaction found"}
          </p>

          <h3>
            {herb.herb_name}

            <span className="result-card__plus"> + </span>

            {drug.drug_name}
          </h3>

          <p className="result-card__sub">
            {herb.local_name && `${herb.local_name} · `}

            {drug.generic_name}
          </p>
        </div>

        <div style={{ "--i": 1 }}>
          <SeverityGauge
            severityId={severity.id}
            severityName={
              language === "tw"
                ? severity.ui_display_tw || severity.ui_display
                : severity.ui_display
            }
            size="sm"
          />
        </div>
      </div>

      {/* SUMMARY */}
      {(interaction.uiDisplay || interaction.ui_display) && (
        <div className="result-card__summary hs-stagger">
          {language === "tw"
            ? interaction.uiDisplayTw ||
            interaction.ui_display_tw ||
            "Wɔnhu nkyerɛkyerɛmu bi."
            : interaction.uiDisplay ||
            interaction.ui_display ||
            "No summary available."}
        </div>
      )}

      {/* META */}
      <div className="result-card__meta hs-stagger">
        <span className="result-card__chip" style={{ "--i": 2 }}>
          {language === "tw" ? "Adanse: " : "Evidence: "}

          {/* {interaction.evidenceLevel || "Not stated"} */}
          {interaction.evidenceLevel
            ? language === "tw"
              ? EVIDENCE_LABELS[interaction.evidenceLevel]?.tw ||
              interaction.evidenceLevel
              : EVIDENCE_LABELS[interaction.evidenceLevel]?.en ||
              interaction.evidenceLevel
            : language === "tw"
              ? "Wɔankyerɛ"
              : "Not stated"}
        </span>

        {interaction.mechanism && (
          <span className="result-card__chip" style={{ "--i": 3 }}>
            {language === "tw"
              ? "Wɔakyerɛkyerɛ ɛkwan no mu"
              : "Mechanism documented"}
          </span>
        )}


        {interaction.guidance && (
          <div className="result-card__guidance">
            {language === "tw"
              ? interaction.guidanceTw || interaction.guidance
              : interaction.guidance}
          </div>
        )}
      </div>

      {/* DETAILS */}
      <dl className="result-card__body hs-stagger">
        {/* EFFECT */}

        <div className="result-card__row">
          <dt>{language === "tw" ? "Nkɛntɛnso" : "Effect"}</dt>

          <dd>
            {language === "tw"
              ? interaction.effectTw || interaction.effect
              : interaction.effect}
          </dd>
        </div>

        {/* MECHANISM */}

        {interaction.mechanism && (
          <div className="result-card__row">
            <dt>
              {language === "tw" ? "Ɛkwan a ɛfa so yɛ adwuma" : "Mechanism"}
            </dt>

            <dd>
              {language === "tw"
                ? interaction.mechanismTw || interaction.mechanism
                : interaction.mechanism}
            </dd>
          </div>
        )}

        {/* RECOMMENDATION */}

        <div className="result-card__row">
          <dt>{language === "tw" ? "Nyansahyɛ" : "Recommendation"}</dt>

          <dd className="result-card__recommendation">
            {language === "tw"
              ? interaction.recommendationTw || interaction.recommendation
              : interaction.recommendation}
          </dd>
        </div>
      </dl>

      {/* FOOTER */}

      <footer className="result-card__foot">

       {reference && (
  <div className="result-card__reference">

    <p>
      <strong>
        {language === "tw" ? "Fibea:" : "Source:"}
      </strong>{" "}
      {reference.title}

      {reference.year ? ` (${reference.year})` : ""}
    </p>


    <p>
      <strong>
        {language === "tw" ? "Ahyehyɛdeɛ:" : "Organization:"}
      </strong>{" "}
      {reference.organization || "Not specified"}
    </p>


    <p>
      <strong>
        {language === "tw" ? "Fibea su:" : "Source type:"}
      </strong>{" "}
      {reference.source_type || "Not specified"}
    </p>


    <p>
      <strong>
        {language === "tw" ? "Afe:" : "Year:"}
      </strong>{" "}
      {reference.year || "Not specified"}
    </p>


    {reference.reference_url && (
      <p>
        <strong>
          {language === "tw" ? "Link:" : "URL:"}
        </strong>{" "}
        <a
          href={reference.reference_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {language === "tw" ? "Hwɛ fibea" : "View source"}
        </a>
      </p>
    )}

  </div>
)}

        <p className="result-card__disclaimer">
          {language === "tw"
            ? "Eyi yɛ nhwɛso data ma adesua nkutoo. Bisa oduruyɛfo anaa apɔwmuden ho ɔbenfo ansa na woayɛ gyinae."
            : "Demo dataset for educational purposes. Always confirm with a qualified healthcare professional."}
        </p>

      </footer>
    </article>
  );
}
