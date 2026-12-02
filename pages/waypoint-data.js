/*
 * Waypoint data: US travel cards, the points programs they belong to, and each program's
 * airline transfer partners. HAND-MAINTAINED SNAPSHOT — card terms change often.
 *
 * How this was checked (Dec 2, 2026): cross-checked across 2–3 independent travel guides
 * (NerdWallet, The Points Guy, Upgraded Points, One Mile at a Time, AwardWallet, issuer-focused
 * guides). The banks' own pages could not be loaded from the build environment, so nothing here
 * is marked as officially verified. Where guides disagreed, the item has status "unconfirmed"
 * and a note, and the page tells people to check the bank's page.
 *
 * To update: change the facts, set `checked` to the date you confirmed them, and run the tests
 * (npm test checks every reference and link). Ratios are [points, miles]: [1000, 800] = 1,000
 * points become 800 miles. Earn rates are points (or miles) per $1. Categories:
 * dining, groceries, flights, hotels, gas, other, rent. Portal-only rates go in `notes`, not
 * `earn`, so the picker compares money spent normally.
 */
const WAYPOINT_DATA = {
  checked: "2026-12-02",
  method: "Cross-checked across several independent travel guides; not yet confirmed on the banks' own pages.",

  // rough planning values in cents per point/mile (what a careful traveler typically gets)
  pointValue: { chase: 1.5, amex: 1.5, citi: 1.4, capone: 1.4, bilt: 1.5, cobrand: 1.2 },

  banks: { chase: "Chase", amex: "American Express", citi: "Citi", capone: "Capital One", bilt: "Bilt" },

  airlines: {
    aerlingus:  { name: "Aer Lingus", program: "AerClub", alliance: "oneworld" },
    aeromexico: { name: "Aeromexico", program: "Aeromexico Rewards", alliance: "SkyTeam" },
    aeroplan:   { name: "Air Canada", program: "Aeroplan", alliance: "Star Alliance" },
    flyingblue: { name: "Air France / KLM", program: "Flying Blue", alliance: "SkyTeam" },
    alaska:     { name: "Alaska / Hawaiian", program: "Atmos Rewards", alliance: "oneworld" },
    american:   { name: "American Airlines", program: "AAdvantage", alliance: "oneworld" },
    ana:        { name: "ANA", program: "Mileage Club", alliance: "Star Alliance" },
    avianca:    { name: "Avianca", program: "LifeMiles", alliance: "Star Alliance" },
    ba:         { name: "British Airways", program: "British Airways Club", alliance: "oneworld" },
    cathay:     { name: "Cathay Pacific", program: "Asia Miles", alliance: "oneworld" },
    delta:      { name: "Delta", program: "SkyMiles", alliance: "SkyTeam" },
    emirates:   { name: "Emirates", program: "Skywards", alliance: "none" },
    etihad:     { name: "Etihad", program: "Etihad Guest", alliance: "none" },
    eva:        { name: "EVA Air", program: "Infinity MileageLands", alliance: "Star Alliance" },
    iberia:     { name: "Iberia", program: "Iberia Club", alliance: "oneworld" },
    jal:        { name: "Japan Airlines", program: "JAL Mileage Bank", alliance: "oneworld" },
    jetblue:    { name: "JetBlue", program: "TrueBlue", alliance: "none" },
    qantas:     { name: "Qantas", program: "Frequent Flyer", alliance: "oneworld" },
    qatar:      { name: "Qatar Airways", program: "Privilege Club", alliance: "oneworld" },
    singapore:  { name: "Singapore Airlines", program: "KrisFlyer", alliance: "Star Alliance" },
    southwest:  { name: "Southwest", program: "Rapid Rewards", alliance: "none" },
    tap:        { name: "TAP Air Portugal", program: "Miles&Go", alliance: "Star Alliance" },
    thai:       { name: "Thai Airways", program: "Royal Orchid Plus", alliance: "Star Alliance" },
    turkish:    { name: "Turkish Airlines", program: "Miles&Smiles", alliance: "Star Alliance" },
    united:     { name: "United", program: "MileagePlus", alliance: "Star Alliance" },
    virgin:     { name: "Virgin Atlantic", program: "Flying Club", alliance: "SkyTeam" }
  },

  programs: {
    chase: {
      name: "Chase Ultimate Rewards", bank: "chase", url: "https://www.chase.com/personal/credit-cards/ultimate-rewards",
      note: "World of Hyatt (hotel) drops to 4:3 for Sapphire Preferred holders in fall 2026; Sapphire Reserve stays 1:1.",
      partners: ["aerlingus", "aeroplan", "flyingblue", "ba", "iberia", "jetblue", "singapore", "southwest", "united", "virgin"]
        .map(airline => ({ airline, ratio: [1, 1] }))
    },
    amex: {
      name: "Amex Membership Rewards", bank: "amex", url: "https://www.americanexpress.com/us/rewards/membership-rewards/",
      note: "Etihad left the US program in 2026.",
      partners: [
        ...["aerlingus", "aeroplan", "ana", "avianca", "ba", "delta", "flyingblue", "iberia", "qantas", "qatar", "singapore", "virgin"]
          .map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "aeromexico", ratio: [1000, 1600] },
        { airline: "cathay", ratio: [5, 4] },
        { airline: "emirates", ratio: [5, 4] },
        { airline: "jetblue", ratio: [250, 200] }
      ]
    },
    citi: {
      name: "Citi ThankYou", bank: "citi", url: "https://www.thankyou.com/",
      note: "Ratios shown are for Strata Premier / Strata Elite. No-fee Citi cards transfer at 10:7. Citi is the only bank program that transfers to American AAdvantage. Aeromexico left in early 2026.",
      partners: [
        ...["american", "avianca", "cathay", "etihad", "eva", "flyingblue", "jetblue", "qantas", "qatar", "singapore", "thai", "turkish", "virgin"]
          .map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "emirates", ratio: [5, 4] },
        { airline: "jal", ratio: [1, 1], status: "unconfirmed", note: "Reported as added in fall 2026." }
      ]
    },
    capone: {
      name: "Capital One Miles", bank: "capone", url: "https://www.capitalone.com/credit-cards/travel-partners",
      note: "",
      partners: [
        ...["aeromexico", "aeroplan", "avianca", "ba", "cathay", "etihad", "flyingblue", "qantas", "qatar", "singapore", "tap", "turkish"]
          .map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "emirates", ratio: [4, 3] },
        { airline: "eva", ratio: [4, 3] },
        { airline: "jal", ratio: [4, 3] },
        { airline: "jetblue", ratio: [5, 3] },
        { airline: "virgin", ratio: [1, 1], status: "unconfirmed", note: "Some guides now list this as Virgin Red." }
      ]
    },
    bilt: {
      name: "Bilt Rewards", bank: "bilt", url: "https://www.bilt.com/",
      note: "No Delta transfers. World of Hyatt (hotel) moves to 4:3 on Jan 1, 2027.",
      partners: [
        ...["aerlingus", "aeroplan", "flyingblue", "alaska", "american", "avianca", "ba", "cathay", "emirates", "etihad", "iberia", "jal",
          "qatar", "southwest", "tap", "turkish", "united", "virgin"].map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "jetblue", ratio: [1, 1], status: "unconfirmed", note: "Newest partner; start date reported inconsistently." }
      ]
    }
  },

  cards: [
    { id: "chase-sapphire-preferred", name: "Chase Sapphire Preferred", bank: "chase", program: "chase", fee: 95,
      earn: { dining: 3, groceries: 1, flights: 2, hotels: 2, gas: 3, other: 1 },
      notes: ["5x on travel booked through Chase Travel", "3x online groceries and streaming", "$100 yearly Chase Travel hotel credit"],
      bonus: "Typically 60,000–100,000 points", url: "https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred",
      checked: "2026-12-02", status: "unconfirmed", statusNote: "3x on gas is a 2026 change reported by one guide." },
    { id: "chase-sapphire-reserve", name: "Chase Sapphire Reserve", bank: "chase", program: "chase", fee: 795,
      earn: { dining: 3, flights: 4, hotels: 4, other: 1 },
      notes: ["8x on travel booked through Chase Travel", "$300 yearly travel credit", "Lounge access (Sapphire Lounges, Priority Pass)", "Keeps 1:1 transfers to World of Hyatt"],
      bonus: "Typically 100,000–125,000 points", url: "https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve",
      checked: "2026-12-02", status: "ok" },
    { id: "amex-gold", name: "American Express Gold Card", bank: "amex", program: "amex", fee: 325,
      earn: { dining: 4, groceries: 4, flights: 3, other: 1 },
      notes: ["4x at US supermarkets up to $25,000 a year, then 1x", "3x on flights booked directly or through Amex Travel", "Dining and Uber credits"],
      bonus: "Typically 60,000–100,000 points", url: "https://www.americanexpress.com/us/credit-cards/card/gold-card/",
      checked: "2026-12-02", status: "ok" },
    { id: "amex-platinum", name: "The Platinum Card from American Express", bank: "amex", program: "amex", fee: 895,
      earn: { flights: 5, other: 1 },
      notes: ["5x on flights booked directly or through Amex Travel (up to $500,000 a year)", "5x on prepaid hotels through Amex Travel", "Broadest lounge access, many credits"],
      bonus: "Typically 80,000–175,000 points", url: "https://www.americanexpress.com/us/credit-cards/card/platinum/",
      checked: "2026-12-02", status: "ok" },
    { id: "citi-strata-premier", name: "Citi Strata Premier", bank: "citi", program: "citi", fee: 95,
      earn: { dining: 3, groceries: 3, gas: 3, flights: 3, hotels: 3, other: 1 },
      notes: ["10x on hotels, car rentals and attractions through Citi Travel", "$100 yearly hotel savings on a $500+ Citi Travel stay"],
      bonus: "Typically 60,000–75,000 points", url: "https://www.citi.com/credit-cards/citi-strata-premier-credit-card",
      checked: "2026-12-02", status: "ok" },
    { id: "citi-strata-elite", name: "Citi Strata Elite", bank: "citi", program: "citi", fee: 595,
      earn: { dining: 3, other: 1.5 },
      notes: ["12x on hotels through Citi Travel", "6x at restaurants on Citi Nights (Fri/Sat evenings)", "Lounge access and hotel credits"],
      bonus: "Typically 75,000–100,000 points", url: "https://www.citi.com/credit-cards/citi-strata-elite-credit-card",
      checked: "2026-12-02", status: "unconfirmed", statusNote: "Guides describe the everyday and dining rates differently." },
    { id: "capone-venture", name: "Capital One Venture", bank: "capone", program: "capone", fee: 95,
      earn: { other: 2 },
      notes: ["5x on hotels and rental cars through Capital One Travel", "Simple: 2x on everything"],
      bonus: "Typically 75,000 miles", url: "https://www.capitalone.com/credit-cards/venture/",
      checked: "2026-12-02", status: "ok" },
    { id: "capone-venture-x", name: "Capital One Venture X", bank: "capone", program: "capone", fee: 395,
      earn: { other: 2 },
      notes: ["10x on hotels and rental cars, 5x on flights through Capital One Travel", "$300 yearly Capital One Travel credit", "10,000 bonus miles each anniversary", "Lounge access (guest rules tightened in 2026)"],
      bonus: "Typically 75,000–100,000 miles", url: "https://www.capitalone.com/credit-cards/venture-x/",
      checked: "2026-12-02", status: "ok" },
    { id: "bilt-blue", name: "Bilt Blue Card", bank: "bilt", program: "bilt", fee: 0,
      earn: { other: 1, rent: 1 },
      notes: ["Earns on rent or mortgage with no transaction fee, under Bilt's housing rules", "Up to 4x at Bilt partner restaurants"],
      bonus: "Varies", url: "https://www.bilt.com/card",
      checked: "2026-12-02", status: "unconfirmed", statusNote: "Bilt 2.0 rent earning depends on Bilt Cash and how much you spend; guides describe it differently." },
    { id: "bilt-obsidian", name: "Bilt Obsidian Card", bank: "bilt", program: "bilt", fee: 95,
      earn: { dining: 3, other: 1, rent: 1 },
      notes: ["Pick 3x on dining OR groceries (shown here as dining)", "Up to 6x at Bilt partner restaurants", "$100 yearly Bilt Travel hotel credit"],
      bonus: "Varies", url: "https://www.bilt.com/card",
      checked: "2026-12-02", status: "unconfirmed", statusNote: "Rent earning depends on Bilt Cash and spending; check Bilt's terms." },
    { id: "bilt-palladium", name: "Bilt Palladium Card", bank: "bilt", program: "bilt", fee: 495,
      earn: { other: 2, rent: 1 },
      notes: ["2x on everyday purchases", "Up to 5x at Bilt partner restaurants", "Yearly hotel credit (amount reported differently)"],
      bonus: "Varies", url: "https://www.bilt.com/card",
      checked: "2026-12-02", status: "unconfirmed", statusNote: "Hotel credit amount and rent earning reported differently across guides." },
    { id: "delta-skymiles-gold", name: "Delta SkyMiles Gold (Amex)", bank: "amex", cobrand: "delta", fee: 150,
      earn: { flights: 2, dining: 2, groceries: 2, other: 1 },
      notes: ["2x on Delta purchases (shown as flights)", "First checked bag free on Delta", "Annual fee often waived the first year"],
      bonus: "Typically 40,000–80,000 miles", url: "https://www.americanexpress.com/us/credit-cards/card/delta-skymiles-gold-american-express-card/",
      checked: "2026-12-02", status: "ok" },
    { id: "united-explorer", name: "United Explorer (Chase)", bank: "chase", cobrand: "united", fee: 150,
      earn: { flights: 2, dining: 2, hotels: 2, other: 1 },
      notes: ["2x on United purchases (shown as flights)", "First checked bag free on United", "Annual fee often waived the first year"],
      bonus: "Typically 50,000–70,000 miles", url: "https://www.theexplorercard.com/",
      checked: "2026-12-02", status: "unconfirmed", statusNote: "Annual fee listed as $150 by most guides, $95 by one." },
    { id: "aadvantage-platinum-select", name: "AAdvantage Platinum Select (Citi)", bank: "citi", cobrand: "american", fee: 99,
      earn: { flights: 2, dining: 2, gas: 2, other: 1 },
      notes: ["2x on American purchases (shown as flights)", "First checked bag free on American domestic flights", "Annual fee often waived the first year"],
      bonus: "Typically 50,000–75,000 miles", url: "https://www.citi.com/credit-cards/citi-aadvantage-platinum-elite-credit-card",
      checked: "2026-12-02", status: "ok" }
  ]
};
if (typeof module !== "undefined") module.exports = WAYPOINT_DATA;
else window.WAYPOINT_DATA = WAYPOINT_DATA;
