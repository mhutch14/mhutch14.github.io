/*
 * Mise (Quick Week Meal Plan) data and grocery-list logic, with no DOM access.
 * Loaded by pages/meal-plan.html (as window.MealPlanCore) and required by
 * tests/unit/meal-plan-core.test.js.
 *
 * Grocery item ids are "g0", "g1", ... in list order. Saved checkmarks use these ids,
 * so add new items at the END of an aisle's list only with care (it shifts later ids).
 */
const MealPlanCore = (() => {
  const WEEK = [
    ["Sun", null, null, ["Veggie omelet, toast & fruit", 15]],
    ["Mon", ["Overnight oats", 0], ["Chicken burrito bowl", 2], ["Sheet-pan salmon, sweet potato & broccoli", 25]],
    ["Tue", ["Yogurt parfait + 2 hard-boiled eggs", 0], ["Chicken burrito bowl", 2], ["Turkey tacos", 20]],
    ["Wed", ["Overnight oats", 0], ["Chicken burrito bowl", 2], ["Chicken & veggie stir-fry", 20]],
    ["Thu", ["Yogurt parfait + 2 hard-boiled eggs", 0], ["Turkey hummus wrap + carrots & apple", 3], ["Turkey & black bean quesadilla", 15]],
    ["Fri", ["Overnight oats", 0], ["Turkey hummus wrap + carrots & apple", 3], ["Garlic shrimp & zucchini pasta", 20]],
    ["Sat", null, null, ["Chicken sausage, peppers & potatoes sheet pan", 30]],
  ];

  const PREP = [
    ["Bake the chicken", "25 min, mostly hands-off", "Season about 1.5 lb of the chicken breast with taco seasoning and olive oil. Bake at 425°F for 20–22 min. Slice it, then split into 3 containers. Keep the rest of the chicken raw in the fridge for Wednesday."],
    ["Hard-boil 4 eggs", "12 min", "Cover the eggs with water and bring it to a boil. Turn off the heat, cover, and wait 10 min. Move them to cold water and keep them in their shells."],
    ["Build 3 burrito bowls", "10 min", "Divide 1½ rice pouches, a rinsed can of black beans, ¾ cup frozen corn, salsa, and cheese between the 3 containers. Add lettuce and avocado on the day you eat it."],
    ["Make 3 overnight oats jars", "5 min", "In each jar: ½ cup oats, ½ cup milk, ⅓ cup Greek yogurt, 1 tbsp chia, a little honey. Put frozen berries on top. They keep 4 days, so make Friday's jar on Wednesday night if you like it fresher."],
  ];

  const RECIPES = [
    {day:"Sun", name:"Veggie omelet, toast & fruit", mins:15,
     ing:["3 eggs","Handful of spinach","¼ bell pepper, diced","2 tbsp shredded cheese","1–2 slices whole-grain toast","Banana or apple"],
     steps:["Sauté the pepper in a little oil for 2 min, then add the spinach until it wilts.","Pour in the beaten eggs. Let them set for 2–3 min, add the cheese, and fold.","Serve with toast and fruit."]},
    {day:"Mon", name:"Sheet-pan salmon, sweet potato & broccoli", mins:25,
     ing:["1 salmon fillet (6–8 oz)","1 sweet potato, cut into ¾\" cubes","1 broccoli crown, cut into florets","Olive oil, salt, pepper, garlic powder","½ lemon"],
     steps:["Heat the oven to 425°F. Toss the sweet potato in oil and roast it for 10 min.","Add the broccoli and the seasoned salmon to the pan. Roast 12–14 min, until the salmon flakes.","Squeeze the lemon over it."],
     tip:"Frozen salmon fillets are fine. Thaw one in the fridge on Sunday night."},
    {day:"Tue", name:"Turkey tacos", mins:20,
     ing:["1 lb ground turkey (cook it all)","1 packet taco seasoning","3 small whole-wheat tortillas","Shredded lettuce, salsa, cheese, ½ avocado"],
     steps:["Brown the turkey for 7–8 min, breaking it up as it cooks.","Add the seasoning and ⅔ cup water and simmer 5 min.","Fill the tortillas. Save half the meat for Thursday."],
     tip:"This cooks Thursday's filling too, so Thursday dinner takes 15 minutes."},
    {day:"Wed", name:"Chicken & veggie stir-fry", mins:20,
     ing:["The rest of the raw chicken (~½ lb), cubed","½ bag frozen stir-fry vegetables","3 tbsp stir-fry or teriyaki sauce","1 microwave brown rice pouch (half of it)"],
     steps:["Sear the chicken in a hot pan with oil for 5–6 min, until cooked through.","Add the frozen veggies and cook 5 min.","Stir in the sauce for 1 min and serve over the rice."]},
    {day:"Thu", name:"Turkey & black bean quesadilla", mins:15,
     ing:["Leftover taco turkey","½ can black beans, rinsed","½ cup shredded cheese","2 large whole-wheat tortillas","Salsa, plus spinach as a side salad"],
     steps:["Spread the turkey, beans and cheese over half of each tortilla, then fold.","Cook in a dry pan for 3 min per side, until crisp.","Cut into wedges and serve with salsa and the salad."]},
    {day:"Fri", name:"Garlic shrimp & zucchini pasta", mins:20,
     ing:["3 oz whole-wheat spaghetti","½ lb frozen raw shrimp, thawed under cold water","1 zucchini, sliced","Handful of cherry tomatoes, halved","2 cloves garlic, parmesan, olive oil"],
     steps:["Boil the pasta for 9–10 min.","Meanwhile, sauté the zucchini for 3 min. Add the garlic and shrimp and cook 3–4 min, until pink.","Add the tomatoes and the drained pasta, a splash of pasta water, and parmesan."],
     tip:"Freeze the other half of the shrimp for next week."},
    {day:"Sat", name:"Chicken sausage, peppers & potatoes sheet pan", mins:30,
     ing:["2 precooked chicken sausage links, sliced","½ bag baby potatoes, halved","2 bell peppers, sliced","1 red onion, sliced","Olive oil, Italian seasoning"],
     steps:["Heat the oven to 425°F. Roast the potatoes for 10 min.","Add the peppers, onion and sausage and toss with oil and seasoning.","Roast 15–18 min more."],
     tip:"Freeze the other 2 sausage links."},
    {day:"Lunch", name:"Turkey hummus wrap (Thu & Fri)", mins:3,
     ing:["1 large whole-wheat tortilla","4 oz deli turkey","2 tbsp hummus","Spinach, sliced cucumber","Baby carrots + an apple on the side"],
     steps:["Spread the hummus, layer everything else on, and roll it tight.","Wrap it in foil. You can make it the night before."]},
  ];

  // [aisle, [name, qty, for, pantry?]]
  const LIST = [
    ["Produce", [
      ["Bananas", "1 bunch", "Breakfast, snacks"],
      ["Apples", "4", "Lunch sides, snacks"],
      ["Avocados", "3", "Bowls, tacos"],
      ["Lemon", "1", "Salmon"],
      ["Baby spinach", "1 tub (10 oz)", "Omelet, wraps, salad, pasta"],
      ["Shredded lettuce or romaine hearts", "1 bag / 3-pack", "Bowls, tacos"],
      ["Broccoli", "1 crown", "Salmon dinner"],
      ["Sweet potato", "1 large", "Salmon dinner"],
      ["Bell peppers", "3", "Omelet, sheet pan"],
      ["Red onion", "1", "Sheet pan"],
      ["Zucchini", "1", "Shrimp pasta"],
      ["Cherry tomatoes", "1 pint", "Pasta, salad"],
      ["Cucumber", "1", "Wraps"],
      ["Baby carrots", "1 bag (1 lb)", "Lunch sides"],
      ["Baby potatoes", "1 bag (1.5 lb)", "Sheet pan"],
      ["Garlic", "1 head", "Pasta"],
    ]],
    ["Meat & seafood", [
      ["Boneless chicken breast", "~2 lb", "Burrito bowls, stir-fry"],
      ["Lean ground turkey (93%)", "1 lb", "Tacos, quesadillas"],
      ["Salmon fillet", "1 (6–8 oz)", "Mon dinner"],
      ["Frozen raw shrimp, peeled", "1 bag (1 lb)", "Fri dinner"],
      ["Precooked chicken sausage", "1 pack (4 links)", "Sat dinner"],
    ]],
    ["Deli", [
      ["Sliced deli turkey (low sodium)", "½ lb", "Thu & Fri wraps"],
      ["Hummus", "1 tub (10 oz)", "Wraps, snacks"],
    ]],
    ["Dairy & eggs", [
      ["Eggs", "1 dozen", "Hard-boiled eggs, omelet"],
      ["Plain Greek yogurt (nonfat or 2%)", "1 tub (32 oz)", "Oats, parfaits"],
      ["Milk (2% or unsweetened almond)", "½ gallon", "Overnight oats"],
      ["Shredded Mexican cheese", "1 bag (8 oz)", "Bowls, tacos, quesadillas, omelet"],
      ["Grated parmesan", "1 small tub", "Pasta"],
    ]],
    ["Bread & tortillas", [
      ["Whole-wheat tortillas, large", "1 pack (8 ct)", "Wraps, quesadillas, tacos"],
      ["Whole-grain bread", "1 loaf", "Omelet toast"],
    ]],
    ["Grains & cans", [
      ["Old-fashioned rolled oats", "1 canister", "Overnight oats"],
      ["Chia seeds", "1 small bag", "Overnight oats"],
      ["Low-sugar granola", "1 bag", "Parfaits"],
      ["Microwave brown rice pouches", "3", "Bowls, stir-fry"],
      ["Whole-wheat spaghetti", "1 box", "Shrimp pasta"],
      ["Black beans", "2 cans", "Bowls, quesadillas"],
      ["Salsa", "1 jar (16 oz)", "Bowls, tacos, quesadillas"],
      ["Stir-fry or teriyaki sauce (lower sodium)", "1 bottle", "Stir-fry"],
      ["Taco seasoning", "2 packets", "Chicken, turkey"],
    ]],
    ["Frozen", [
      ["Mixed berries", "1 bag (2–3 lb)", "Oats, parfaits"],
      ["Stir-fry vegetable blend", "1 bag", "Stir-fry"],
      ["Sweet corn", "1 small bag", "Burrito bowls"],
    ]],
    ["Snacks (optional)", [
      ["Unsalted almonds", "1 bag", "Afternoon snack"],
      ["String cheese", "1 pack", "Afternoon snack"],
    ]],
    ["Pantry staples", [
      ["Olive oil", "", "Most dinners", true],
      ["Salt & pepper", "", "Everything", true],
      ["Garlic powder", "", "Salmon", true],
      ["Italian seasoning", "", "Sheet pan", true],
      ["Honey", "", "Overnight oats", true],
      ["Foil + 3 meal-prep containers + 3 jars", "", "Sunday prep", true],
    ]],
  ];

  /** Every grocery item with its id, aisle and pantry flag, in list order. */
  function items() {
    let n = 0;
    return LIST.flatMap(([aisle, list]) => list.map(([name, qty, forWhat, pantry]) =>
      ({ id: "g" + (n++), aisle, name, qty, forWhat, pantry: !!pantry })));
  }
  const visible = hidePantry => items().filter(it => !(hidePantry && it.pantry));
  /** How many of the shown items are checked off. */
  function progress(checked, hidePantry) {
    const shown = visible(hidePantry), got = shown.filter(it => checked[it.id]).length;
    return { got, total: shown.length, pct: shown.length ? got / shown.length * 100 : 0 };
  }
  /** The unchecked items as text grouped by aisle, ready to paste into a shopping app. */
  function copyText(checked, hidePantry) {
    const lines = [];
    LIST.forEach(([aisle]) => {
      const left = visible(hidePantry).filter(it => it.aisle === aisle && !checked[it.id]);
      if (left.length) lines.push(aisle.toUpperCase(), ...left.map(it => `- ${it.name}${it.qty ? " (" + it.qty + ")" : ""}`), "");
    });
    return lines.join("\n").trim() || "Everything is checked off.";
  }

  return { WEEK, PREP, RECIPES, LIST, items, progress, copyText };
})();
if (typeof module !== "undefined") module.exports = MealPlanCore;
else window.MealPlanCore = MealPlanCore;
