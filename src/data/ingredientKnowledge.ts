/**
 * Platform-agnostic reference knowledge base for packaged food ingredients and
 * INS / E-number additives.
 *
 * Uses only standard TypeScript with zero browser/DOM/Node dependencies so the same
 * analysis rules and educational guidance can be reused on Web, Android, and iOS.
 *
 * Educational guidance only — never diagnostic or medical advice.
 * Chemical or INS/E-number names do not indicate danger by themselves.
 */

export type IngredientCategory =
  | 'Preservative'
  | 'Sweetener'
  | 'Emulsifier / Thickener'
  | 'Color'
  | 'Flavor Enhancer'
  | 'Antioxidant / Acidity'
  | 'Base Oil / Fat / Carbohydrate';

export type EvidenceConfidence =
  | 'High — Established Consensus'
  | 'Moderate — Regulatory ADI'
  | 'Limited / Under Review';

export interface IngredientKnowledgeEntry {
  id: string;
  canonicalName: string;
  commonNames: string[];
  insOrENumber?: string;
  category: IngredientCategory;
  purpose: string;
  evidenceSummary: string;
  hazardVsRiskNote: string;
  regulatoryStatus: string;
  sourceTitle: string;
  sourceUrl: string;
  confidence: EvidenceConfidence;
  aliases: string[];
}

export interface IngredientAnalysisResult {
  totalParsedTokens: number;
  matched: IngredientKnowledgeEntry[];
  unmatchedTerms: string[];
  unmatchedCount: number;
  coveragePercent: number;
  educationalNotice: string;
}

export const INGREDIENT_EDUCATIONAL_NOTICE =
  'Chemical or INS/E-number names (such as INS 300 for Vitamin C or INS 322 for lecithin) do not indicate danger by themselves. Safety depends on dose, Acceptable Daily Intake (ADI), and overall diet rather than presence alone. Educational reference only — not medical advice.';

export const KNOWLEDGE_ENTRIES: IngredientKnowledgeEntry[] = [
  {
    id: 'citric-acid',
    canonicalName: 'Citric Acid',
    commonNames: ['Citric Acid', 'Acidity Regulator (330)', 'E330', 'INS 330'],
    insOrENumber: 'INS 330 / E330',
    category: 'Antioxidant / Acidity',
    purpose: 'Natural-identical organic acid used for tart flavor and pH control to slow spoilage.',
    evidenceSummary:
      'Occurs naturally in citrus fruits; widely accepted across global food safety authorities with no numerical ADI limit needed (ADI "not specified").',
    hazardVsRiskNote:
      'Low dietary hazard at food use levels; concentrated acidic drinks can affect dental enamel only with frequent sipping.',
    regulatoryStatus: 'Permitted under FSSAI Food Additives Regs, FAO/WHO Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'FAO/WHO Codex GSFA — Citric Acid (INS 330)',
    sourceUrl: 'https://www.fao.org/gsfaonline/additives/details.html?id=192',
    confidence: 'High — Established Consensus',
    aliases: ['citric acid', 'e330', 'ins 330', 'ins330', '330'],
  },
  {
    id: 'ascorbic-acid',
    canonicalName: 'Ascorbic Acid (Vitamin C)',
    commonNames: ['Vitamin C', 'L-Ascorbic Acid', 'E300', 'INS 300'],
    insOrENumber: 'INS 300 / E300',
    category: 'Antioxidant / Acidity',
    purpose: 'Antioxidant that prevents browning and rancidity while preserving vitamin value.',
    evidenceSummary:
      'Essential water-soluble nutrient (Vitamin C) and antioxidant; routine packaged food antioxidant concentrations are well within safe nutritional ranges.',
    hazardVsRiskNote:
      'A chemical INS number does not imply risk—this is ordinary Vitamin C; excess supplementation above ~2,000 mg/day can cause mild GI discomfort.',
    regulatoryStatus: 'Permitted GMP additive across FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA Scientific Opinion — Ascorbic Acid (E300)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4087',
    confidence: 'High — Established Consensus',
    aliases: ['ascorbic acid', 'vitamin c', 'e300', 'ins 300', 'ins300', '300'],
  },
  {
    id: 'lecithin',
    canonicalName: 'Lecithin (Soy / Sunflower)',
    commonNames: ['Soy Lecithin', 'Sunflower Lecithin', 'Emulsifier (322)', 'E322', 'INS 322'],
    insOrENumber: 'INS 322 / E322',
    category: 'Emulsifier / Thickener',
    purpose: 'Phospholipid emulsifier that keeps cocoa butter, oils, and water smoothly blended.',
    evidenceSummary:
      'EFSA re-evaluation concluded no safety concern at reported food uses; individuals with severe soy allergy should check the botanical source label.',
    hazardVsRiskNote:
      'General food risk is very low; allergen risk applies specifically to soy-allergic consumers when derived from unrefined soy.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA (ADI not specified), and FDA GRAS.',
    sourceTitle: 'EFSA Re-evaluation of Lecithins (E322)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4742',
    confidence: 'High — Established Consensus',
    aliases: ['lecithin', 'soy lecithin', 'soya lecithin', 'sunflower lecithin', 'e322', 'ins 322', 'ins322', '322'],
  },
  {
    id: 'sodium-benzoate',
    canonicalName: 'Sodium Benzoate',
    commonNames: ['Class II Preservative (211)', 'Benzoate', 'E211', 'INS 211'],
    insOrENumber: 'INS 211 / E211',
    category: 'Preservative',
    purpose: 'Antimicrobial preservative used in acidic sauces, pickles, and beverages to inhibit yeast and mold.',
    evidenceSummary:
      'Evaluated by JECFA & EFSA with an Acceptable Daily Intake (ADI) of 5 mg/kg body weight/day (as benzoic acid equivalents); prevents faster microbial spoilage.',
    hazardVsRiskNote:
      'Risk depends on total daily exposure vs ADI. Combination with ascorbic acid in high heat/light can trace-form benzene, which manufacturers monitor closely.',
    regulatoryStatus: 'Permitted up to strict maximum limits (ppm) under FSSAI, Codex GSFA, EFSA, and FDA.',
    sourceTitle: 'EFSA Scientific Opinion — Benzoic Acid & Benzoates (E210–E213)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4433',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['sodium benzoate', 'benzoic acid', 'e211', 'ins 211', 'ins211', '211', 'e210', 'ins 210'],
  },
  {
    id: 'potassium-sorbate',
    canonicalName: 'Potassium Sorbate',
    commonNames: ['Sorbic Acid Salt', 'Preservative (202)', 'E202', 'INS 202'],
    insOrENumber: 'INS 202 / E202',
    category: 'Preservative',
    purpose: 'Inhibits mold and yeast growth in cheese, baked goods, dips, and fruit products.',
    evidenceSummary:
      'EFSA established a group ADI of 11 mg/kg body weight/day; extensively studied low-toxicity antimicrobial preservative.',
    hazardVsRiskNote:
      'Permitted commercial concentrations keep exposure below ADI for most diets; protects high-moisture foods from mold mycotoxins.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA — Follow-up Re-evaluation of Sorbic Acid & Potassium Sorbate (E200, E202)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/5625',
    confidence: 'High — Established Consensus',
    aliases: ['potassium sorbate', 'sorbic acid', 'e202', 'ins 202', 'ins202', '202', 'e200'],
  },
  {
    id: 'calcium-propionate',
    canonicalName: 'Calcium Propionate',
    commonNames: ['Preservative (282)', 'Propionate', 'E282', 'INS 282'],
    insOrENumber: 'INS 282 / E282',
    category: 'Preservative',
    purpose: 'Prevents mold and bacterial "rope" spoilage in packaged sliced breads and bakery products.',
    evidenceSummary:
      'Propionic acid occurs naturally in fermented foods and gut metabolism; EFSA confirmed no safety concern at permitted bakery levels.',
    hazardVsRiskNote:
      'Permitted bakery usage helps stop rapid bread mold growth without adding significant risk.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA — Re-evaluation of Propionic Acid & Propionates (E280–E283)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/3779',
    confidence: 'High — Established Consensus',
    aliases: ['calcium propionate', 'sodium propionate', 'e282', 'ins 282', 'ins282', '282', 'e281'],
  },
  {
    id: 'sodium-nitrite',
    canonicalName: 'Sodium Nitrite / Nitrate',
    commonNames: ['Curing Salt', 'E250', 'E251', 'INS 250'],
    insOrENumber: 'INS 250 / E250',
    category: 'Preservative',
    purpose: 'Curing agent in processed meats that blocks lethal Clostridium botulinum bacteria and preserves pink color.',
    evidenceSummary:
      'Prevents botulism hazard in cured meats; EFSA ADI is 0.07 mg/kg bw/day. High dietary intake of nitrite-cured processed meats is linked to nitrosamine formation risk.',
    hazardVsRiskNote:
      'Strong trade-off example: essential at controlled ppm for botulism prevention, while frequent excess consumption of processed meats carries long-term health risk.',
    regulatoryStatus: 'Strictly capped ppm limits under FSSAI, Codex GSFA, EFSA, and FDA.',
    sourceTitle: 'EFSA Re-evaluation of Nitrites (E249–E250)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4786',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['sodium nitrite', 'sodium nitrate', 'potassium nitrite', 'e250', 'ins 250', 'e251', 'ins 251'],
  },
  {
    id: 'sulfites',
    canonicalName: 'Sulfites / Sulphur Dioxide',
    commonNames: ['Sodium Metabisulphite', 'Sulphites', 'E220–E228', 'INS 223'],
    insOrENumber: 'INS 220–228 / E220–E228',
    category: 'Preservative',
    purpose: 'Antioxidant & antimicrobial preservative for dried fruits, juices, wines, and potato snacks.',
    evidenceSummary:
      'Generally tolerated within group ADI (0.7 mg/kg bw/day as SO2), but declared as a priority allergen because sulfites can trigger asthma reactions in sensitive people.',
    hazardVsRiskNote:
      'Important distinction: safe within ADI for non-sensitive individuals, yet an acute airway hazard for sulfite-sensitive asthmatics (mandatory labeling above 10 ppm).',
    regulatoryStatus: 'Permitted with mandatory allergen declaration above 10 mg/kg (FSSAI, Codex, FDA, EU).',
    sourceTitle: 'FAO/WHO Codex GSFA — Sulfites Group Standard',
    sourceUrl: 'https://www.fao.org/gsfaonline/additives/index.html',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['sulfite', 'sulfites', 'sulphite', 'sulphites', 'sulphur dioxide', 'sulfur dioxide', 'sodium metabisulphite', 'sodium metabisulfite', 'potassium metabisulfite', 'e220', 'e223', 'e224', 'ins 223', 'ins 224'],
  },
  {
    id: 'tbhq',
    canonicalName: 'TBHQ (Tertiary Butylhydroquinone)',
    commonNames: ['Antioxidant (319)', 'E319', 'INS 319'],
    insOrENumber: 'INS 319 / E319',
    category: 'Antioxidant / Acidity',
    purpose: 'Fat-soluble antioxidant that prevents frying oils and fried snacks from turning rancid.',
    evidenceSummary:
      'JECFA & EFSA set an ADI of 0.7 mg/kg bw/day. Effective at very small ppm concentrations in high-oil snacks.',
    hazardVsRiskNote:
      'Permitted micro-doses in fats delay lipid oxidation; eating large volumes of ultra-processed fried snacks is the broader nutritional concern.',
    regulatoryStatus: 'Permitted up to strict fat-basis limits (typically <=200 ppm) under FSSAI, Codex GSFA, and FDA.',
    sourceTitle: 'EFSA Scientific Opinion — TBHQ (E319)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/84',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['tbhq', 'tertiary butylhydroquinone', 'e319', 'ins 319', 'ins319', '319'],
  },
  {
    id: 'bha',
    canonicalName: 'BHA (Butylated Hydroxyanisole)',
    commonNames: ['Antioxidant (320)', 'E320', 'INS 320'],
    insOrENumber: 'INS 320 / E320',
    category: 'Antioxidant / Acidity',
    purpose: 'Synthetic antioxidant used to prevent rancidity in fats, oils, and dry mixes.',
    evidenceSummary:
      'EFSA established an ADI of 1.0 mg/kg bw/day; rodent high-dose studies prompted regulatory review, though dietary levels remain far lower.',
    hazardVsRiskNote:
      'High-dose animal hazard tests far exceed typical food exposure, yet many manufacturers now replace E320 with tocopherols (Vitamin E) or rosemary extract.',
    regulatoryStatus: 'Permitted with ppm caps under FSSAI, Codex, FDA, and EFSA.',
    sourceTitle: 'EFSA Re-evaluation of BHA (E320)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/2392',
    confidence: 'Limited / Under Review',
    aliases: ['bha', 'butylated hydroxyanisole', 'e320', 'ins 320', 'ins320', '320'],
  },
  {
    id: 'phosphoric-acid',
    canonicalName: 'Phosphoric Acid',
    commonNames: ['Acidity Regulator (338)', 'E338', 'INS 338'],
    insOrENumber: 'INS 338 / E338',
    category: 'Antioxidant / Acidity',
    purpose: 'Provides sharp tang and microbial stability in cola beverages and select processed foods.',
    evidenceSummary:
      'EFSA derived a group ADI of 40 mg phosphorus/kg bw/day from all dietary phosphate sources.',
    hazardVsRiskNote:
      'Occasional beverage use stays within ADI; frequent excess intake alongside low calcium diet or kidney disease requires monitoring total phosphorus.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA Re-evaluation of Phosphoric Acid & Phosphates (E338–E452)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/5674',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['phosphoric acid', 'e338', 'ins 338', 'ins338', '338'],
  },
  {
    id: 'aspartame',
    canonicalName: 'Aspartame',
    commonNames: ['Artificial Sweetener (951)', 'E951', 'INS 951'],
    insOrENumber: 'INS 951 / E951',
    category: 'Sweetener',
    purpose: 'Non-nutritive high-intensity sweetener (~200x sweeter than sugar) used in sugar-free drinks and foods.',
    evidenceSummary:
      'JECFA & EFSA maintain an ADI of 40 mg/kg bw/day; WHO/IARC classified aspartame in Group 2B ("possibly carcinogenic — limited evidence") while JECFA reaffirmed existing ADI is safe at normal consumption.',
    hazardVsRiskNote:
      'Classic hazard-vs-risk distinction: IARC evaluates potential hazard strength (limited evidence), while JECFA evaluates real-world dietary exposure against ADI. Must carry a phenylalanine warning for PKU.',
    regulatoryStatus: 'Permitted under FSSAI, FDA, EFSA, and JECFA with mandatory PKU warning label.',
    sourceTitle: 'WHO / JECFA & IARC Joint Assessment — Aspartame',
    sourceUrl: 'https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released',
    confidence: 'Limited / Under Review',
    aliases: ['aspartame', 'e951', 'ins 951', 'ins951', '951'],
  },
  {
    id: 'sucralose',
    canonicalName: 'Sucralose',
    commonNames: ['Sweetener (955)', 'E955', 'INS 955'],
    insOrENumber: 'INS 955 / E955',
    category: 'Sweetener',
    purpose: 'Zero-calorie chlorinated sugar derivative (~600x sweeter than sucrose) stable in beverages and baked items.',
    evidenceSummary:
      'Permitted globally with an ADI of 5 mg/kg (FDA) to 15 mg/kg bw/day (JECFA/EFSA). Most ingested sucralose passes unabsorbed; long-term microbiome effects remain studied.',
    hazardVsRiskNote:
      'Safe within regulatory ADI for beverage/tabletop use; WHO advises non-sugar sweeteners do not by themselves guarantee long-term weight control.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA with sweetener declaration.',
    sourceTitle: 'FAO/WHO Codex GSFA — Sucralose (INS 955)',
    sourceUrl: 'https://www.fao.org/gsfaonline/additives/details.html?id=334',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['sucralose', 'e955', 'ins 955', 'ins955', '955'],
  },
  {
    id: 'acesulfame-k',
    canonicalName: 'Acesulfame Potassium (Ace-K)',
    commonNames: ['Acesulfame K', 'E950', 'INS 950'],
    insOrENumber: 'INS 950 / E950',
    category: 'Sweetener',
    purpose: 'Calorie-free high-intensity sweetener often blended with sucralose or aspartame to balance aftertaste.',
    evidenceSummary:
      'JECFA & FDA set an ADI of 15 mg/kg bw/day (EFSA 9 mg/kg); rapidly excreted unchanged by kidneys.',
    hazardVsRiskNote:
      'Normal diet-beverage intake stays well below ADI; individuals limiting total added sweetness should check overall diet balance.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA.',
    sourceTitle: 'FDA Additional Information About High-Intensity Sweeteners',
    sourceUrl: 'https://www.fda.gov/food/food-additives-petitions/high-intensity-sweeteners',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['acesulfame', 'acesulfame potassium', 'acesulfame k', 'ace k', 'e950', 'ins 950', 'ins950', '950'],
  },
  {
    id: 'xanthan-gum',
    canonicalName: 'Xanthan Gum',
    commonNames: ['Thickener (415)', 'Stabilizer', 'E415', 'INS 415'],
    insOrENumber: 'INS 415 / E415',
    category: 'Emulsifier / Thickener',
    purpose: 'Fermented soluble polysaccharide that thickens sauces, dressings, and gluten-free batters.',
    evidenceSummary:
      'EFSA concluded no safety concern for the general population (ADI "not specified") at standard food uses.',
    hazardVsRiskNote:
      'Acts like soluble dietary fiber; only very large intakes can cause mild bloating, and infant formula applications have stricter safeguards.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA.',
    sourceTitle: 'EFSA Re-evaluation of Xanthan Gum (E415)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4909',
    confidence: 'High — Established Consensus',
    aliases: ['xanthan gum', 'xanthan', 'e415', 'ins 415', 'ins415', '415'],
  },
  {
    id: 'guar-gum',
    canonicalName: 'Guar Gum',
    commonNames: ['Stabilizer (412)', 'Thickener', 'E412', 'INS 412'],
    insOrENumber: 'INS 412 / E412',
    category: 'Emulsifier / Thickener',
    purpose: 'Plant-derived soluble fiber from guar beans used to prevent ice-crystal separation and thicken sauces.',
    evidenceSummary:
      'EFSA & JECFA classify guar gum with ADI "not specified" for standard food use.',
    hazardVsRiskNote:
      'Safe plant gum in ordinary foods; mild gas is possible only if consumed in high concentrated fiber supplement amounts.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA Re-evaluation of Guar Gum (E412)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4669',
    confidence: 'High — Established Consensus',
    aliases: ['guar gum', 'e412', 'ins 412', 'ins412', '412'],
  },
  {
    id: 'carrageenan',
    canonicalName: 'Carrageenan',
    commonNames: ['Gelling Agent (407)', 'Seaweed Extract', 'E407', 'INS 407'],
    insOrENumber: 'INS 407 / E407',
    category: 'Emulsifier / Thickener',
    purpose: 'Red-seaweed hydrocolloid used to stabilize chocolate milk, plant milks, and dairy desserts.',
    evidenceSummary:
      'Food-grade undegraded carrageenan has an EFSA temporary ADI of 75 mg/kg bw/day; distinct from degraded poligeenan, while gut inflammation research continues.',
    hazardVsRiskNote:
      'Permitted food additive with ongoing scientific monitoring around intestinal inflammation and infant exposure.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, FDA, and EFSA (under review for refined specs).',
    sourceTitle: 'EFSA Re-evaluation of Carrageenan (E407)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/5238',
    confidence: 'Limited / Under Review',
    aliases: ['carrageenan', 'e407', 'ins 407', 'ins407', '407'],
  },
  {
    id: 'mono-diglycerides',
    canonicalName: 'Mono- and Diglycerides of Fatty Acids',
    commonNames: ['Emulsifier (471)', 'E471', 'INS 471'],
    insOrENumber: 'INS 471 / E471',
    category: 'Emulsifier / Thickener',
    purpose: 'Fat-derived emulsifiers that keep bread soft and bind oil and water in spreads and ice cream.',
    evidenceSummary:
      'Digested similarly to dietary fats; EFSA concluded no numerical ADI is required for general adult foods.',
    hazardVsRiskNote:
      'Check dietary source (plant vs animal) if vegetarian/vegan; overall risk depends on total saturated fat diet rather than the emulsifier alone.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA Re-evaluation of Mono- and Diglycerides (E471)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/5043',
    confidence: 'High — Established Consensus',
    aliases: ['mono and diglycerides', 'mono- and diglycerides', 'monoglycerides', 'diglycerides', 'e471', 'ins 471', 'ins471', '471'],
  },
  {
    id: 'caramel-color',
    canonicalName: 'Caramel Color (Classes I–IV)',
    commonNames: ['Caramel Colour', 'E150a', 'E150d', 'INS 150d'],
    insOrENumber: 'INS 150a–150d / E150a–d',
    category: 'Color',
    purpose: 'Dark brown colorant used in colas, soy sauces, gravies, and bakery products.',
    evidenceSummary:
      'EFSA established a group ADI of 300 mg/kg bw/day (and 100 mg/kg bw/day for E150c). Sulfite-ammonia Class IV (E150d) requires strict control of trace 4-MEI.',
    hazardVsRiskNote:
      'Plain caramel (E150a) is heated sugar, whereas E150c/d use ammonium salts—regulators limit trace by-products so beverage exposure stays within ADI.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA with maximum purity specs.',
    sourceTitle: 'EFSA Scientific Opinion — Caramel Colours (E150a–d)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/2004',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['caramel color', 'caramel colour', 'caramel', 'e150', 'e150a', 'e150c', 'e150d', 'ins 150d', 'ins 150a', '150d'],
  },
  {
    id: 'tartrazine',
    canonicalName: 'Tartrazine (FD&C Yellow 5)',
    commonNames: ['Synthetic Food Colour (102)', 'Yellow 5', 'E102', 'INS 102'],
    insOrENumber: 'INS 102 / E102',
    category: 'Color',
    purpose: 'Bright yellow synthetic azo dye used in candies, beverages, noodles, and snack seasonings.',
    evidenceSummary:
      'JECFA & EFSA set an ADI of 10 mg/kg (JECFA) / 7.5 mg/kg (EFSA); rare sensitivity/urticaria occurs in aspirin-intolerant people, and EU requires a child-activity notice.',
    hazardVsRiskNote:
      'Permitted within limits, but serves purely cosmetic coloring; children consuming many brightly dyed snacks may approach higher exposures.',
    regulatoryStatus: 'Permitted with maximum limits & labeling under FSSAI, FDA (Yellow 5), and EU/EFSA.',
    sourceTitle: 'EFSA Scientific Opinion — Tartrazine (E102)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/1331',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['tartrazine', 'yellow 5', 'fd&c yellow 5', 'e102', 'ins 102', 'ins102', '102'],
  },
  {
    id: 'allura-red',
    canonicalName: 'Allura Red AC (FD&C Red 40)',
    commonNames: ['Red 40', 'E129', 'INS 129'],
    insOrENumber: 'INS 129 / E129',
    category: 'Color',
    purpose: 'Synthetic red food dye used in confectionery, beverages, and dessert mixes.',
    evidenceSummary:
      'JECFA & EFSA set an ADI of 7 mg/kg bw/day; EU requires packaging warning regarding activity/attention in children while US/India allow within limits.',
    hazardVsRiskNote:
      'Cosmetic dye with regulatory caps; limiting ultra-processed dyed sweets reduces unnecessary exposure in children.',
    regulatoryStatus: 'Permitted within ppm caps under FSSAI, FDA (Red 40), and EFSA.',
    sourceTitle: 'EFSA Scientific Opinion — Allura Red AC (E129)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/1327',
    confidence: 'Moderate — Regulatory ADI',
    aliases: ['allura red', 'red 40', 'fd&c red 40', 'e129', 'ins 129', 'ins129', '129'],
  },
  {
    id: 'msg',
    canonicalName: 'Monosodium Glutamate (MSG)',
    commonNames: ['Flavour Enhancer (621)', 'E621', 'INS 621'],
    insOrENumber: 'INS 621 / E621',
    category: 'Flavor Enhancer',
    purpose: 'Sodium salt of L-glutamic acid providing savory umami depth in soups, seasonings, and snacks.',
    evidenceSummary:
      'Chemically identical to free glutamate occurring naturally in tomatoes, cheese, and mushrooms. EFSA set a group ADI of 30 mg/kg bw/day for glutamic acid & glutamates.',
    hazardVsRiskNote:
      'Double-blind studies have not substantiated severe systemic illness at typical meal doses, though high single fasting doses may cause mild temporary flushing in sensitive individuals.',
    regulatoryStatus: 'Permitted with labeling under FSSAI, Codex GSFA, EFSA, and FDA GRAS.',
    sourceTitle: 'EFSA Re-evaluation of Glutamic Acid & Glutamates (E620–E625)',
    sourceUrl: 'https://www.efsa.europa.eu/en/efsajournal/pub/4910',
    confidence: 'High — Established Consensus',
    aliases: ['monosodium glutamate', 'msg', 'e621', 'ins 621', 'ins621', '621', 'flavour enhancer 621'],
  },
  {
    id: 'disodium-inosinate-guanylate',
    canonicalName: 'Disodium Guanylate / Inosinate',
    commonNames: ['Flavour Enhancer (627 / 631)', 'E627', 'E631', 'INS 627 / 631'],
    insOrENumber: 'INS 627 / 631',
    category: 'Flavor Enhancer',
    purpose: 'Nucleotide flavor enhancers used at tiny amounts with MSG/yeast extract to amplify savory taste.',
    evidenceSummary:
      'JECFA set ADI "not specified"; metabolized via purine pathways like dietary meat/yeast nucleotides.',
    hazardVsRiskNote:
      'Very low dietary amounts; people on strict low-purine gout diets generally moderate concentrated savory extracts.',
    regulatoryStatus: 'Permitted under FSSAI, Codex GSFA, EFSA, and FDA.',
    sourceTitle: 'FAO/WHO Codex GSFA — Disodium 5-Ribonucleotides',
    sourceUrl: 'https://www.fao.org/gsfaonline/additives/index.html',
    confidence: 'High — Established Consensus',
    aliases: ['disodium guanylate', 'disodium inosinate', 'e627', 'e631', 'ins 627', 'ins 631', '627', '631', 'e635', 'ins 635'],
  },
  {
    id: 'palm-oil',
    canonicalName: 'Palm Oil / Palmolein',
    commonNames: ['Refined Palmolein Oil', 'Edible Vegetable Oil (Palm)'],
    category: 'Base Oil / Fat / Carbohydrate',
    purpose: 'Heat-stable cooking & frying oil giving crispness to snacks and shelf stability to spreads.',
    evidenceSummary:
      'Rich in ~50% saturated fatty acids (palmitic acid); ICMR-NIN & WHO recommend moderating total saturated fat (<10% of daily energy) and varying cooking oils.',
    hazardVsRiskNote:
      'Nutritional risk relates to excess total saturated fat intake over time rather than acute toxicity.',
    regulatoryStatus: 'Legal edible oil under FSSAI Food Products Standards and Codex Fats/Oils.',
    sourceTitle: 'WHO Healthy Diet — Saturated Fat & Trans-Fat Guidance',
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
    confidence: 'High — Established Consensus',
    aliases: ['palm oil', 'palmolein', 'refined palmolein', 'palm fat', 'palm kernel oil'],
  },
  {
    id: 'hydrogenated-fat',
    canonicalName: 'Hydrogenated / Partially Hydrogenated Vegetable Oil',
    commonNames: ['Vanaspati', 'Shortening', 'Trans Fat Source'],
    category: 'Base Oil / Fat / Carbohydrate',
    purpose: 'Solidified vegetable fat used for flaky pastry texture and prolonged shelf stability.',
    evidenceSummary:
      'Partial hydrogenation creates industrial trans fatty acids (iTFA), which WHO, FSSAI, and FDA strongly restrict because trans fats raise LDL cholesterol and heart-disease risk.',
    hazardVsRiskNote:
      'Established public-health consensus: minimize or avoid industrial trans fats; FSSAI caps industrial trans fat <=2% in oils/fats.',
    regulatoryStatus: 'Industrial trans fats strictly capped (<=2%) under FSSAI & banned in partially hydrogenated form by FDA.',
    sourceTitle: 'WHO REPLACE Action Package — Eliminate Trans Fat',
    sourceUrl: 'https://www.who.int/teams/nutrition-and-food-safety/replace-trans-fat',
    confidence: 'High — Established Consensus',
    aliases: ['partially hydrogenated', 'hydrogenated vegetable oil', 'vanaspati', 'trans fat', 'shortening'],
  },
  {
    id: 'sugar-syrup',
    canonicalName: 'Added Sugars / Glucose-Fructose Syrup',
    commonNames: ['Sugar', 'Liquid Glucose', 'Invert Sugar', 'High Fructose Corn Syrup'],
    category: 'Base Oil / Fat / Carbohydrate',
    purpose: 'Sweetness, browning, moisture retention, and preservative water-activity lowering in jams/snacks.',
    evidenceSummary:
      'Safe acute food energy source; WHO & ICMR-NIN recommend keeping free sugars below 10% (ideally <5%) of daily energy intake to lower metabolic and dental risk.',
    hazardVsRiskNote:
      'Nutritional risk comes from frequent high-dose excess intake across beverages and ultra-processed foods, not trace recipe use.',
    regulatoryStatus: 'Mandatory nutrition declaration on packaged labels (FSSAI, FDA, Codex).',
    sourceTitle: 'WHO Guideline: Sugars Intake for Adults and Children',
    sourceUrl: 'https://www.who.int/publications/i/item/9789241549028',
    confidence: 'High — Established Consensus',
    aliases: ['sugar', 'cane sugar', 'invert sugar', 'liquid glucose', 'glucose syrup', 'high fructose corn syrup', 'corn syrup', 'dextrose', 'fructose'],
  },
  {
    id: 'salt-sodium',
    canonicalName: 'Edible Common Salt / Iodized Salt',
    commonNames: ['Salt', 'Sodium Chloride', 'Iodised Salt'],
    category: 'Base Oil / Fat / Carbohydrate',
    purpose: 'Flavoring, dough strengthening, and traditional water-binding preservative.',
    evidenceSummary:
      'Essential electrolyte and public-health vehicle for iodine; WHO recommends adults keep sodium under 2,000 mg/day (~5 g salt) to reduce hypertension risk.',
    hazardVsRiskNote:
      'Risk is cumulative daily excess sodium across packaged snacks, pickles, and meals.',
    regulatoryStatus: 'Mandatory sodium/salt declaration under FSSAI, FDA, and Codex nutrition labeling.',
    sourceTitle: 'WHO Fact Sheet — Sodium Reduction',
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/salt-reduction',
    confidence: 'High — Established Consensus',
    aliases: ['salt', 'iodised salt', 'iodized salt', 'common salt', 'sea salt', 'rock salt', 'black salt'],
  },
  {
    id: 'maltodextrin',
    canonicalName: 'Maltodextrin',
    commonNames: ['Starch Hydrolysate', 'Bulking Agent'],
    category: 'Base Oil / Fat / Carbohydrate',
    purpose: 'Easily digested starch-derived powder used as a seasoning carrier, filler, or crisp texture agent.',
    evidenceSummary:
      'Rapidly absorbed carbohydrate (high glycemic index) recognized as safe for general food manufacturing.',
    hazardVsRiskNote:
      'Low toxicological concern; people managing blood glucose should consider its glycemic contribution when listed near the top of ingredients.',
    regulatoryStatus: 'Permitted food ingredient / GRAS under FSSAI, Codex, and FDA.',
    sourceTitle: 'FDA 21 CFR 184.1444 — Maltodextrin (GRAS)',
    sourceUrl: 'https://www.fda.gov/food/food-additives-petitions',
    confidence: 'High — Established Consensus',
    aliases: ['maltodextrin', 'modified starch', 'corn starch'],
  },
  {
    id: 'milk-whey-solids',
    canonicalName: 'Milk Solids / Whey / Casein',
    commonNames: ['Skimmed Milk Powder', 'Whey Powder', 'Dairy Solids'],
    category: 'Base Oil / Fat / Carbohydrate',
    purpose: 'Provides dairy protein, creamy texture, and Maillard browning in biscuits, chocolate, and sauces.',
    evidenceSummary:
      'Standard nutritious dairy ingredients; major global allergen ("Milk") for individuals with cow milk protein allergy or severe lactose intolerance.',
    hazardVsRiskNote:
      'Nutritious for non-allergic consumers; mandatory allergen declaration protects milk-allergic consumers.',
    regulatoryStatus: 'Major declared allergen under FSSAI, Codex Alimentarius, FDA, and EU regulations.',
    sourceTitle: 'FAO/WHO Codex General Standard for Labelling of Prepackaged Foods',
    sourceUrl: 'https://www.fao.org/fao-who-codexalimentarius/en/',
    confidence: 'High — Established Consensus',
    aliases: ['milk solids', 'skimmed milk powder', 'milk powder', 'whey', 'whey powder', 'butterfat', 'milk fat'],
  },
];

export const INGREDIENT_CATALOG: IngredientKnowledgeEntry[] = KNOWLEDGE_ENTRIES;

function splitRawIngredientTokens(ingredientsText: string, additives: string[]): string[] {
  const tokens: string[] = [];
  if (ingredientsText.trim()) {
    // Extract both outer phrases and parenthetical codes (e.g., "Acidity Regulator (330)" -> both phrase & "330")
    const rough = ingredientsText
      .replace(/[•|;]/g, ',')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    for (const piece of rough) {
      const cleaned = piece
        .replace(/^(ingredients?|contains?)\s*:\s*/i, '')
        .replace(/\.+$/, '')
        .trim();
      if (!cleaned) continue;
      tokens.push(cleaned);

      // Extract additive codes inside parentheses like "(INS 330, 322)"
      const parenMatches = cleaned.match(/\(([^)]+)\)/g);
      if (parenMatches) {
        for (const p of parenMatches) {
          const inner = p.slice(1, -1).split(/[/,&]+/).map((s) => s.trim()).filter(Boolean);
          for (const sub of inner) {
            if (sub.length >= 2) tokens.push(sub);
          }
        }
      }
    }
  }

  for (const add of additives) {
    const clean = String(add || '').trim();
    if (clean) tokens.push(clean);
  }

  return Array.from(new Set(tokens));
}

function normalizeForMatch(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findBestEntryForToken(token: string): IngredientKnowledgeEntry | null {
  const lowerRaw = token.toLowerCase().trim();
  const stripped = normalizeForMatch(token);
  if (!stripped && !lowerRaw) return null;

  // Check INS / E-number code pattern first (e.g., "E330", "INS 211", "330")
  const codeMatch = lowerRaw.match(/\b(?:e|ins)?\s*-?\s*(\d{3,4}[a-d]?)\b/i);
  const codeDigits = codeMatch ? codeMatch[1] : null;

  for (const entry of KNOWLEDGE_ENTRIES) {
    for (const alias of entry.aliases) {
      if (
        lowerRaw === alias ||
        stripped === alias ||
        (alias.length >= 5 && stripped.includes(alias)) ||
        (codeDigits && (alias === codeDigits || alias === `e${codeDigits}` || alias === `ins ${codeDigits}`))
      ) {
        return entry;
      }
    }
  }

  return null;
}

export function analyzeIngredients(
  ingredientsText?: string | null,
  additives: string[] = []
): IngredientAnalysisResult {
  const rawTokens = splitRawIngredientTokens(String(ingredientsText || ''), additives);
  const matchedMap = new Map<string, IngredientKnowledgeEntry>();
  const unmatchedTerms: string[] = [];

  for (const token of rawTokens) {
    // Ignore tiny percentage numbers or filler words
    if (/^\d+(\.\d+)?%?$/.test(token)) continue;
    const hit = findBestEntryForToken(token);
    if (hit) {
      matchedMap.set(hit.id, hit);
    } else {
      const displayClean = token.replace(/\s+/g, ' ').trim();
      if (displayClean.length >= 3 && !unmatchedTerms.includes(displayClean)) {
        unmatchedTerms.push(displayClean);
      }
    }
  }

  // Deduplicate outer-phrase unmatched tokens if inside matched parentheticals
  const filteredUnmatched = unmatchedTerms.filter((term) => {
    const norm = normalizeForMatch(term);
    if (!norm || norm.length < 3) return false;
    // Skip generic class header like "Acidity Regulator (330)" if INS 330 was already matched
    const codeMatch = term.toLowerCase().match(/\b(?:e|ins)?\s*-?\s*(\d{3,4}[a-d]?)\b/);
    if (codeMatch) {
      const code = codeMatch[1];
      for (const m of matchedMap.values()) {
        if (m.aliases.some((a) => a === code || a === `e${code}` || a === `ins ${code}`)) {
          return false;
        }
      }
    }
    return true;
  });

  const matched = Array.from(matchedMap.values());
  const totalBase = matched.length + filteredUnmatched.length;
  const coveragePercent = totalBase > 0 ? Math.round((matched.length / totalBase) * 100) : 0;

  return {
    totalParsedTokens: totalBase,
    matched,
    unmatchedTerms: filteredUnmatched.slice(0, 18),
    unmatchedCount: filteredUnmatched.length,
    coveragePercent,
    educationalNotice: INGREDIENT_EDUCATIONAL_NOTICE,
  };
}
