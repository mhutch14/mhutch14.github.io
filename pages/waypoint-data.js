/*
 * Waypoint data: US travel cards, the points programs they belong to, and each program's
 * airline transfer partners. HAND-MAINTAINED SNAPSHOT — card terms change often.
 *
 * How this was checked (Dec 2, 2026): every card's fee, earn rates and notes were read on the
 * bank's own card page (the `url` field). Transfer partners: Capital One's and Bilt's lists were
 * read on their own pages; Chase's card page lists its partners but not the ratios; the Amex and
 * Citi partner pages would not load, so their lists still come from travel guides (NerdWallet,
 * The Points Guy, Upgraded Points, ...). Anything an official page didn't show has status
 * "unconfirmed" and a note, and the page tells people to check the bank's page. A program's
 * `partnersStatus` / `partnersNote` apply to every partner in it that has no status of its own.
 * Program `note`s are maintainer notes (not shown on the page) and come from travel guides.
 *
 * To update: change the facts, set `checked` to the date you confirmed them, and run the tests
 * (npm test checks every reference and link). Ratios are [points, miles]: [1000, 800] = 1,000
 * points become 800 miles. Earn rates are points (or miles) per $1. Categories:
 * dining, groceries, flights, hotels, gas, other, rent. Portal-only rates go in `notes`, not
 * `earn`, so the picker compares money spent normally.
 */
const WAYPOINT_DATA = {
  checked: "2026-12-02",
  checkedWhere: "on the banks' own pages, except items marked Unconfirmed",
  method: "Card fees, earn rates and notes were confirmed on each bank's own card page on Dec 2, 2026. Capital One's and Bilt's transfer partners were confirmed on their own pages; Chase's page lists its partners but not the ratios, and the Amex and Citi partner pages didn't load, so those come from travel guides and are marked Unconfirmed. Sign-up bonuses are a rough typical range, not the current offer.",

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
    copa:       { name: "Copa Airlines", program: "ConnectMiles", alliance: "Star Alliance" },
    delta:      { name: "Delta", program: "SkyMiles", alliance: "SkyTeam" },
    emirates:   { name: "Emirates", program: "Skywards", alliance: "none" },
    etihad:     { name: "Etihad", program: "Etihad Guest", alliance: "none" },
    eva:        { name: "EVA Air", program: "Infinity MileageLands", alliance: "Star Alliance" },
    finnair:    { name: "Finnair", program: "Finnair Plus", alliance: "oneworld" },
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
      note: "Partner list read on the Sapphire Preferred page (Transfer Points). Guides report World of Hyatt (hotel) dropping to 4:3 for Sapphire Preferred holders in fall 2026; not shown on Chase's page.",
      partnersStatus: "unconfirmed", partnersNote: "Partner confirmed on Chase's card page; the 1:1 ratio is from travel guides (Chase's page doesn't show ratios).",
      partners: ["aerlingus", "aeroplan", "flyingblue", "ba", "iberia", "jetblue", "singapore", "southwest", "united", "virgin"]
        .map(airline => ({ airline, ratio: [1, 1] }))
    },
    amex: {
      name: "Amex Membership Rewards", bank: "amex", url: "https://www.americanexpress.com/en-us/benefits/rewards/membership-rewards/",
      note: "Guides report Etihad left the US program in 2026. Amex's transfer page (global.americanexpress.com/rewards/transfer) didn't load for checking.",
      partnersStatus: "unconfirmed", partnersNote: "From travel guides; Amex's partner page couldn't be checked.",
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
      note: "Ratios are for Strata Premier / Strata Elite. Citi's card pages name American, JetBlue, Virgin Atlantic, Cathay and EVA as partners; thankyou.com didn't load, so the rest is from guides (no-fee cards at 10:7, Aeromexico left in early 2026).",
      partnersStatus: "unconfirmed", partnersNote: "From travel guides; Citi's card pages don't show the full list or ratios.",
      partners: [
        ...["american", "avianca", "cathay", "etihad", "eva", "flyingblue", "jetblue", "qantas", "qatar", "singapore", "thai", "turkish", "virgin"]
          .map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "emirates", ratio: [5, 4] },
        { airline: "jal", ratio: [1, 1], status: "unconfirmed", note: "Reported as added in fall 2026; not shown on Citi's pages." }
      ]
    },
    capone: {
      name: "Capital One Miles", bank: "capone", url: "https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/",
      note: "List and ratios read on Capital One's transfer-partner page (updated Nov 2, 2026).",
      partners: [
        ...["aeromexico", "aeroplan", "avianca", "ba", "cathay", "etihad", "finnair", "flyingblue", "qantas", "qatar", "singapore", "tap", "turkish"]
          .map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "copa", ratio: [4, 3] },
        { airline: "emirates", ratio: [4, 3] },
        { airline: "eva", ratio: [4, 3] },
        { airline: "jal", ratio: [4, 3] },
        { airline: "jetblue", ratio: [5, 3] },
        { airline: "virgin", ratio: [1, 1], status: "unconfirmed", note: "Capital One lists Virgin Red (Virgin's rewards club), not Flying Club directly." }
      ]
    },
    bilt: {
      name: "Bilt Rewards", bank: "bilt", url: "https://www.bilt.com/rewards",
      note: "List read on bilt.com/rewards (also Amtrak, not an airline). No Delta or American. Guides report World of Hyatt (hotel) moving to 4:3 on Jan 1, 2027; not shown on Bilt's page.",
      partnersStatus: "unconfirmed", partnersNote: "Partner confirmed on Bilt's page, which says points move 1:1 to almost all partners without naming the exceptions.",
      partners: [
        ...["aerlingus", "aeroplan", "flyingblue", "alaska", "avianca", "ba", "cathay", "emirates", "etihad", "iberia", "jal",
          "jetblue", "qatar", "southwest", "tap", "turkish", "united"].map(airline => ({ airline, ratio: [1, 1] })),
        { airline: "virgin", ratio: [1, 1], status: "unconfirmed", note: "Bilt lists Virgin Red (Virgin's rewards club), not Flying Club directly." }
      ]
    }
  },

  cards: [
    { id: "chase-sapphire-preferred", name: "Chase Sapphire Preferred", bank: "chase", program: "chase", fee: 95,
      earn: { dining: 3, groceries: 1, flights: 2, hotels: 2, gas: 3, other: 1 },
      notes: ["5x on travel booked through Chase Travel", "3x at gas stations and EV charging", "3x online groceries and top streaming", "$100 yearly Chase Travel hotel credit", "Global Entry / TSA PreCheck / NEXUS credit (up to $120 every 4 years)"],
      bonus: "Typically 60,000–100,000 points", url: "https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred",
      checked: "2026-12-02", status: "ok" },
    { id: "chase-sapphire-reserve", name: "Chase Sapphire Reserve", bank: "chase", program: "chase", fee: 795,
      earn: { dining: 3, flights: 4, hotels: 4, other: 1 },
      notes: ["4x on flights and hotels booked direct", "8x on travel booked through Chase Travel", "$300 yearly travel credit", "Lounge access (Sapphire Lounges, Priority Pass)"],
      bonus: "Typically 100,000–125,000 points", url: "https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve",
      checked: "2026-12-02", status: "ok" },
    { id: "amex-gold", name: "American Express Gold Card", bank: "amex", program: "amex", fee: 325,
      earn: { dining: 4, groceries: 4, flights: 3, other: 1 },
      notes: ["4x at restaurants up to $50,000 a year, then 1x", "4x at US supermarkets up to $25,000 a year, then 1x", "3x on flights booked directly or through Amex Travel", "Dining, Uber, Resy and Dunkin' credits"],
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
      notes: ["12x on hotels, car rentals and attractions, 6x on flights through Citi Travel", "6x at restaurants on Citi Nights (Fri/Sat 6 PM–6 AM ET)", "Up to $300 yearly off a 2+ night Citi Travel hotel stay", "Priority Pass and 4 Admirals Club passes a year"],
      bonus: "Typically 75,000–100,000 points", url: "https://www.citi.com/credit-cards/citi-strata-elite-credit-card",
      checked: "2026-12-02", status: "ok" },
    { id: "capone-venture", name: "Capital One Venture", bank: "capone", program: "capone", fee: 95,
      earn: { other: 2 },
      notes: ["5x on hotels, vacation rentals and rental cars through Capital One Travel", "Simple: 2x on everything"],
      bonus: "Typically 75,000 miles", url: "https://www.capitalone.com/credit-cards/venture/",
      checked: "2026-12-02", status: "ok" },
    { id: "capone-venture-x", name: "Capital One Venture X", bank: "capone", program: "capone", fee: 395,
      earn: { other: 2 },
      notes: ["10x on hotels and rental cars, 5x on flights and vacation rentals through Capital One Travel", "$300 yearly Capital One Travel credit", "10,000 bonus miles each anniversary", "Capital One and Priority Pass lounge access"],
      bonus: "Typically 75,000–100,000 miles", url: "https://www.capitalone.com/credit-cards/venture-x/",
      checked: "2026-12-02", status: "ok" },
    { id: "bilt-blue", name: "Bilt Blue Card", bank: "bilt", program: "bilt", fee: 0,
      earn: { other: 1, rent: 1 },
      notes: ["Rent or mortgage with no transaction fee: 0.5x–1.25x depending on how your everyday spending compares with the payment (shown here as 1x), or up to 1x by spending Bilt Cash", "Up to 4x at Bilt partner restaurants", "3x hotels, 2x flights through Bilt Travel"],
      bonus: "$100 of Bilt Cash", url: "https://www.bilt.com/card",
      checked: "2026-12-02", status: "ok" },
    { id: "bilt-obsidian", name: "Bilt Obsidian Card", bank: "bilt", program: "bilt", fee: 95,
      earn: { dining: 3, flights: 2, hotels: 2, other: 1, rent: 1 },
      notes: ["Pick 3x on dining OR groceries (groceries up to $25,000 a year; shown here as dining)", "2x on other travel", "Rent or mortgage: 0.5x–1.25x with no transaction fee, depending on everyday spending (shown as 1x)", "Up to 6x at Bilt partner restaurants; 4x hotels, 3x flights through Bilt Travel", "$100 yearly Bilt Travel hotel credit ($50 twice a year)"],
      bonus: "$200 of Bilt Cash", url: "https://www.bilt.com/card",
      checked: "2026-12-02", status: "ok" },
    { id: "bilt-palladium", name: "Bilt Palladium Card", bank: "bilt", program: "bilt", fee: 495,
      earn: { other: 2, rent: 1 },
      notes: ["2x on everyday purchases", "Rent or mortgage: 0.5x–1.25x with no transaction fee, depending on everyday spending (shown as 1x)", "Up to 5x at Bilt partner restaurants", "$400 yearly Bilt Travel hotel credit ($200 twice a year)", "$200 of Bilt Cash a year, Priority Pass"],
      bonus: "50,000 points + Gold Status, plus $300 of Bilt Cash", url: "https://www.bilt.com/card",
      checked: "2026-12-02", status: "ok" },
    { id: "delta-skymiles-gold", name: "Delta SkyMiles Gold (Amex)", bank: "amex", cobrand: "delta", fee: 150,
      earn: { flights: 2, dining: 2, groceries: 2, other: 1 },
      notes: ["2x on Delta purchases (shown as flights)", "First checked bag free on Delta", "Annual fee $0 the first year"],
      bonus: "Typically 40,000–80,000 miles", url: "https://www.americanexpress.com/us/credit-cards/card/delta-skymiles-gold-american-express-card/",
      checked: "2026-12-02", status: "ok" },
    { id: "united-explorer", name: "United Explorer (Chase)", bank: "chase", cobrand: "united", fee: 150,
      earn: { flights: 3, dining: 2, hotels: 2, other: 1 },
      notes: ["3x on United purchases (shown as flights); 9x total on United flights counting MileagePlus fare miles", "2x dining and hotels booked direct", "First checked bag free, 2 United Club passes a year", "Annual fee $0 the first year"],
      bonus: "Typically 50,000–80,000 miles", url: "https://creditcards.chase.com/travel-credit-cards/united/united-explorer",
      checked: "2026-12-02", status: "ok" },
    { id: "aadvantage-platinum-select", name: "AAdvantage Platinum Select (Citi)", bank: "citi", cobrand: "american", fee: 99,
      earn: { flights: 2, dining: 2, gas: 2, other: 1 },
      notes: ["2x on American purchases (shown as flights)", "First checked bag free on American domestic flights", "Annual fee waived the first year"],
      bonus: "Typically 50,000–75,000 miles", url: "https://www.citi.com/credit-cards/citi-aadvantage-platinum-select-world-elite-mastercard",
      checked: "2026-12-02", status: "ok" }
  ]
};
if (typeof module !== "undefined") module.exports = WAYPOINT_DATA;
else window.WAYPOINT_DATA = WAYPOINT_DATA;
