import Foundation

struct IngredientEntry: Identifiable {
    let id: String
    let canonicalName: String
    let insOrENumber: String
    let category: String
    let purpose: String
    let evidenceSummary: String
    let hazardVsRiskNote: String
    let regulatoryStatus: String
    let sourceUrl: String
    let aliases: [String]
}

enum IngredientCatalog {
    static let educationalNotice =
        "Chemical or INS/E-number names (such as INS 300 for Vitamin C or INS 322 for lecithin) do not indicate danger by themselves. Safety depends on dose, Acceptable Daily Intake (ADI), and overall diet."

    static let entries: [IngredientEntry] = [
        IngredientEntry(
            id: "citric-acid",
            canonicalName: "Citric Acid",
            insOrENumber: "INS 330 / E330",
            category: "Antioxidant / Acidity",
            purpose: "Organic acid used for tart taste and pH preservation.",
            evidenceSummary: "Occurs naturally in citrus fruits; ADI 'not specified' across global agencies.",
            hazardVsRiskNote: "Low dietary hazard at food levels; frequent sipping of acidic drinks can affect tooth enamel.",
            regulatoryStatus: "Permitted under FSSAI, FAO/WHO Codex GSFA, EFSA, and US FDA GRAS.",
            sourceUrl: "https://www.fao.org/gsfaonline/additives/details.html?id=192",
            aliases: ["citric acid", "e330", "ins 330", "ins330", "330"]
        ),
        IngredientEntry(
            id: "ascorbic-acid",
            canonicalName: "Ascorbic Acid (Vitamin C)",
            insOrENumber: "INS 300 / E300",
            category: "Antioxidant / Acidity",
            purpose: "Antioxidant that prevents browning and oxidation.",
            evidenceSummary: "Essential Vitamin C nutrient safe in standard food concentrations.",
            hazardVsRiskNote: "Chemical numbering does not signal danger; this is Vitamin C.",
            regulatoryStatus: "Permitted GMP additive across FSSAI, Codex, EFSA, and FDA.",
            sourceUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/4087",
            aliases: ["ascorbic acid", "vitamin c", "e300", "ins 300", "ins300", "300"]
        ),
        IngredientEntry(
            id: "lecithin",
            canonicalName: "Lecithin (Soy / Sunflower)",
            insOrENumber: "INS 322 / E322",
            category: "Emulsifier / Thickener",
            purpose: "Plant-derived phospholipid keeping oil and cocoa smooth.",
            evidenceSummary: "Naturally found in egg yolk, soybeans, and cell membranes.",
            hazardVsRiskNote: "Safe emulsifier; check allergen origin if you have soy allergy.",
            regulatoryStatus: "Permitted GMP emulsifier under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/4742",
            aliases: ["lecithin", "soy lecithin", "sunflower lecithin", "e322", "ins 322", "322"]
        ),
        IngredientEntry(
            id: "sodium-benzoate",
            canonicalName: "Sodium Benzoate",
            insOrENumber: "INS 211 / E211",
            category: "Preservative",
            purpose: "Antimicrobial preservative in acidic drinks, pickles, and sauces.",
            evidenceSummary: "JECFA/EFSA ADI up to 5 mg/kg body weight/day (benzoic acid equivalents).",
            hazardVsRiskNote: "Regulated trace levels inhibit yeast and mold; avoid pairing with high Vitamin C heat storage.",
            regulatoryStatus: "Permitted within maximum category limits under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/4433",
            aliases: ["sodium benzoate", "e211", "ins 211", "ins211", "211"]
        ),
        IngredientEntry(
            id: "potassium-sorbate",
            canonicalName: "Potassium Sorbate",
            insOrENumber: "INS 202 / E202",
            category: "Preservative",
            purpose: "Mold and yeast inhibitor in cheese, baked goods, and dips.",
            evidenceSummary: "Metabolized similarly to dietary fatty acids; EFSA ADI 11 mg/kg/day.",
            hazardVsRiskNote: "Low toxicity within regulatory food limits; prevents mycotoxin-forming molds.",
            regulatoryStatus: "Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.",
            sourceUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/5625",
            aliases: ["potassium sorbate", "e202", "ins 202", "ins202", "202"]
        ),
        IngredientEntry(
            id: "msg",
            canonicalName: "Monosodium Glutamate (MSG)",
            insOrENumber: "INS 621 / E621",
            category: "Flavor Enhancer",
            purpose: "Umami amino acid salt found naturally in tomatoes and Parmesan.",
            evidenceSummary: "EFSA group ADI 30 mg/kg bw/day; clinical trials have not confirmed systemic reactions at culinary levels.",
            hazardVsRiskNote: "Contributes dietary sodium (~12% sodium by weight), though lower than table salt.",
            regulatoryStatus: "Permitted under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/4910",
            aliases: ["msg", "monosodium glutamate", "e621", "ins 621", "621"]
        ),
        IngredientEntry(
            id: "aspartame",
            canonicalName: "Aspartame",
            insOrENumber: "INS 951 / E951",
            category: "Sweetener",
            purpose: "Low-calorie high-intensity sweetener.",
            evidenceSummary: "JECFA/EFSA reaffirmed ADI of 40 mg/kg body weight/day (~9-14 diet cans/day for a 70kg adult).",
            hazardVsRiskNote: "Individuals with PKU (phenylketonuria) must strictly avoid aspartame (phenylalanine source).",
            regulatoryStatus: "Permitted with mandatory PKU warning under FSSAI, Codex, FDA, and EFSA.",
            sourceUrl: "https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released",
            aliases: ["aspartame", "e951", "ins 951", "951"]
        ),
        IngredientEntry(
            id: "xanthan-gum",
            canonicalName: "Xanthan Gum",
            insOrENumber: "INS 415 / E415",
            category: "Emulsifier / Thickener",
            purpose: "Fermented soluble dietary fiber stabilizer used in dressings and sauces.",
            evidenceSummary: "EFSA concluded no safety concern for the general population.",
            hazardVsRiskNote: "Soluble fiber; very high intake can cause mild bloating.",
            regulatoryStatus: "Permitted under FSSAI, Codex, EFSA, and FDA.",
            sourceUrl: "https://www.efsa.europa.eu/en/efsajournal/pub/4909",
            aliases: ["xanthan gum", "e415", "ins 415", "415"]
        ),
    ]

    static let researchDossiers: [ResearchDossier] = [
        ResearchDossier(
            id: "artificial-ripening",
            title: "Artificial Ripening: Ethylene vs. Calcium Carbide",
            category: "Fruit Ripening Chemistry",
            summary: "Calcium carbide (CaC2) is prohibited under FSSAI regulations due to arsenic and phosphorus hydride traces. Controlled ethylene gas (<= 100 ppm) is permitted.",
            visualCanObserve: "Skin color uniformity vs. stem greenness gives informal sorting hints only.",
            labRequired: "Arsenic/phosphine residues and chemical ripening verification require GC/ICP-MS lab tests.",
            keyTakeaways: [
                "Wash mangoes and bananas under running water before cutting.",
                "Visual screening never certifies chemical adulteration absence."
            ],
            authorityName: "FSSAI Guidance Note",
            authorityUrl: "https://www.fssai.gov.in/"
        ),
        ResearchDossier(
            id: "cold-chain",
            title: "Cold-Chain 4°C Threshold & Microbial Boundaries",
            category: "Food Microbiology",
            summary: "Keeping perishables at or below 4°C slows pathogen replication across dairy, cut fruit, cooked meals, and meats.",
            visualCanObserve: "Moisture pooling, surface slime, dull pigment, and fungal spores.",
            labRequired: "Pathogens such as Salmonella or Listeria cannot be detected by camera photography.",
            keyTakeaways: [
                "Distinguish 'Use By' (safety deadline) from 'Best Before' (peak quality).",
                "Discard bulging packs or off-odor items regardless of visual score."
            ],
            authorityName: "USDA FSIS Cold Storage",
            authorityUrl: "https://www.fsis.usda.gov/"
        ),
        ResearchDossier(
            id: "adulteration",
            title: "Adulteration Screening & Lab Testing Limits",
            category: "Analytical Chemistry",
            summary: "Milk urea/detergent, metanil yellow, or Sudan dyes lack reliable visual RGB signatures.",
            visualCanObserve: "Visible particulates, insect damage, or oil clouding.",
            labRequired: "Requires FSSAI DART rapid spot reagents or NABL-accredited chromatography.",
            keyTakeaways: [
                "Validate 14-digit FSSAI licence status on foscos.fssai.gov.in.",
                "App barcode checks validate 14-digit syntax only, not active government registration."
            ],
            authorityName: "FSSAI FoSCoS Portal",
            authorityUrl: "https://foscos.fssai.gov.in/"
        ),
        ResearchDossier(
            id: "pesticide-washing",
            title: "Produce Surface Residues & Washing Chemistry",
            category: "Toxicology & Hygiene",
            summary: "Flowing potable water removes loose soil and surface microbes; a 1% baking-soda rinse can reduce some non-systemic residues.",
            visualCanObserve: "Surface dust, wax coating sheen, or mechanical bruising.",
            labRequired: "Systemic pesticide MRL compliance requires LC-MS/MS or GC-MS testing.",
            keyTakeaways: [
                "Avoid washing delicate berries until immediately before eating to prevent mold.",
                "Trim bruised or punctured areas prior to cooking or storage."
            ],
            authorityName: "Codex Alimentarius",
            authorityUrl: "https://www.fao.org/fao-who-codexalimentarius/"
        )
    ]

    static func analyzeText(_ rawText: String) -> [IngredientEntry] {
        let lower = rawText.lowercased()
        guard !lower.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return [] }
        return entries.filter { entry in
            entry.aliases.contains { alias in lower.contains(alias) }
        }
    }
}
