package com.foodquality.identifier.data

data class IngredientEntry(
    val id: String,
    val canonicalName: String,
    val insOrENumber: String,
    val category: String,
    val purpose: String,
    val evidenceSummary: String,
    val hazardVsRiskNote: String,
    val regulatoryStatus: String,
    val sourceUrl: String,
    val aliases: List<String>,
)

object IngredientCatalog {
    const val EDUCATIONAL_NOTICE =
        "Chemical or INS/E-number names (such as INS 300 for Vitamin C or INS 322 for lecithin) do not indicate danger by themselves. Safety depends on dose, Acceptable Daily Intake (ADI), and overall diet."

    val entries: List<IngredientEntry> = listOf(
        IngredientEntry(
            id = "citric-acid",
            canonicalName = "Citric Acid",
            insOrENumber = "INS 330 / E330",
            category = "Antioxidant / Acidity",
            purpose = "Organic acid used for tart taste and pH preservation.",
            evidenceSummary = "Occurs naturally in citrus fruits; ADI 'not specified' across global agencies.",
            hazardVsRiskNote = "Low dietary hazard at food use levels; frequent sipping of acidic drinks can affect enamel.",
            regulatoryStatus = "Permitted under FSSAI, FAO/WHO Codex GSFA, EFSA, and US FDA GRAS.",
            sourceUrl = "https://www.fao.org/gsfaonline/additives/details.html?id=192",
            aliases = listOf("citric acid", "e330", "ins 330", "ins330", "330"),
        ),
        IngredientEntry(
            id = "ascorbic-acid",
            canonicalName = "Ascorbic Acid (Vitamin C)",
            insOrENumber = "INS 300 / E300",
            category = "Antioxidant / Acidity",
            purpose = "Antioxidant that prevents browning and oxidation.",
            evidenceSummary = "Essential Vitamin C nutrient safe in standard food concentrations.",
            hazardVsRiskNote = "Chemical numbering does not signal danger; this is Vitamin C.",
            regulatoryStatus = "Permitted GMP additive across FSSAI, Codex, EFSA, and FDA.",
            sourceUrl = "https://www.efsa.europa.eu/en/efsajournal/pub/4087",
            aliases = listOf("ascorbic acid", "vitamin c", "e300", "ins 300", "ins300", "300"),
        ),
        IngredientEntry(
            id = "lecithin",
            canonicalName = "Lecithin (Soy / Sunflower)",
            insOrENumber = "INS 322 / E322",
            category = "Emulsifier / Thickener",
            purpose = "Plant-derived phospholipid keeping oil and cocoa smooth.",
            evidenceSummary = "Naturally found in egg yolk, soybeans, and cell membranes.",
            hazardVsRiskNote = "Safe emulsifier; check allergen origin if you have soy allergy.",
            regulatoryStatus = "Permitted GMP emulsifier under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl = "https://www.efsa.europa.eu/en/efsajournal/pub/4742",
            aliases = listOf("lecithin", "soy lecithin", "sunflower lecithin", "e322", "ins 322", "322"),
        ),
        IngredientEntry(
            id = "sodium-benzoate",
            canonicalName = "Sodium Benzoate",
            insOrENumber = "INS 211 / E211",
            category = "Preservative",
            purpose = "Antimicrobial preservative in acidic drinks, pickles, and sauces.",
            evidenceSummary = "JECFA/EFSA ADI up to 5 mg/kg body weight/day (benzoic acid equivalents).",
            hazardVsRiskNote = "Regulated trace levels inhibit yeast and mold; avoid pairing with high Vitamin C heat storage.",
            regulatoryStatus = "Permitted within maximum category limits under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl = "https://www.efsa.europa.eu/en/efsajournal/pub/4433",
            aliases = listOf("sodium benzoate", "e211", "ins 211", "ins211", "211"),
        ),
        IngredientEntry(
            id = "potassium-sorbate",
            canonicalName = "Potassium Sorbate",
            insOrENumber = "INS 202 / E202",
            category = "Preservative",
            purpose = "Mold and yeast inhibitor in cheese, baked goods, and dips.",
            evidenceSummary = "Metabolized similarly to dietary fatty acids; EFSA ADI 11 mg/kg/day.",
            hazardVsRiskNote = "Low toxicity within regulatory food limits; prevents mycotoxin-forming molds.",
            regulatoryStatus = "Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.",
            sourceUrl = "https://www.efsa.europa.eu/en/efsajournal/pub/5625",
            aliases = listOf("potassium sorbate", "e202", "ins 202", "ins202", "202"),
        ),
        IngredientEntry(
            id = "msg",
            canonicalName = "Monosodium Glutamate (MSG)",
            insOrENumber = "INS 621 / E621",
            category = "Flavor Enhancer",
            purpose = "Umami amino acid salt found naturally in tomatoes and Parmesan.",
            evidenceSummary = "EFSA group ADI 30 mg/kg bw/day; clinical trials have not confirmed systemic reactions at culinary levels.",
            hazardVsRiskNote = "Contributes dietary sodium (~12% sodium by weight), though lower than table salt.",
            regulatoryStatus = "Permitted under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl = "https://www.efsa.europa.eu/en/efsajournal/pub/4910",
            aliases = listOf("msg", "monosodium glutamate", "e621", "ins 621", "621"),
        ),
        IngredientEntry(
            id = "aspartame",
            canonicalName = "Aspartame",
            insOrENumber = "INS 951 / E951",
            category = "Sweetener",
            purpose = "Low-calorie high-intensity sweetener.",
            evidenceSummary = "JECFA/EFSA reaffirmed ADI of 40 mg/kg body weight/day (~9-14 diet cans/day for a 70kg adult).",
            hazardVsRiskNote = "Individuals with PKU (phenylketonuria) must strictly avoid aspartame (phenylalanine source).",
            regulatoryStatus = "Permitted with mandatory PKU warning under FSSAI, Codex, FDA, and EFSA.",
            sourceUrl = "https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released",
            aliases = listOf("aspartame", "e951", "ins 951", "951"),
        ),
        IngredientEntry(
            id = "xanthan-gum",
            canonicalName = "Xanthan Gum",
            insOrENumber = "INS 415 / E415",
            category = "Emulsifier / Thickener",
            purpose = "Fermented soluble dietary fiber stabilizer used in dressings and sauces.",
            evidenceSummary = "EFSA concluded no safety concern for the general population.",
            hazardVsRiskNote = "Soluble fiber; very high intake can cause mild bloating.",
            regulatoryStatus = "Permitted under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl = "https://www.efsa.europa.eu/en/efsajournal/pub/4909",
            aliases = listOf("xanthan gum", "e415", "ins 415", "415"),
        ),
    )

    fun analyzeText(rawText: String): List<IngredientEntry> {
        val lower = rawText.lowercase()
        if (lower.isBlank()) return emptyList()
        return entries.filter { entry ->
            entry.aliases.any { alias -> lower.contains(alias) }
        }
    }
}
