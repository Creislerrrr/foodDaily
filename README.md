# foodDaily

A mobile app, that helps people to count their calories, protein, fat, overal micros and macros. Easier way of tracking your progress and diet.

Built with Expo (React Native, TypeScript), runs on Android and iOS.

## Features

- **Diary**: a calorie ring, protein / carbs / fat bars and four meals per day. You can move between days.
- **Less typing**:
  - every food you logged shows up under *Recent* with the portion you used last time, and the round **+** adds it again in one tap;
  - each meal offers **Same as yesterday**;
  - the add button picks the meal from the time of day;
  - **Undo** comes after every add or delete.
- **Search** covers basic foods and brands from Germany and the USA:
  - German names work as well ("Haferflocken", "Hähnchenbrust");
  - small typos are allowed ("bananna");
  - brands from the region you shop in come first.
- **Barcode scan**:
  - a product in the database opens directly;
  - a product the database does not have is looked up on [Open Food Facts](https://world.openfoodfacts.org) and remembered;
  - if Open Food Facts has no data either, the scan opens a short form to type in the label once.
- **Food page**: serving chips (1 cup, 1 slice, …), ½-steps or grams, live calories, a macro split, and vitamins and minerals with % of daily value.
- **Insights**: a 7-day calorie chart, averages, and the full macro / vitamin / mineral breakdown of a day.
- **Profile**: daily targets calculated with Mifflin–St Jeor (sex, age, height, weight, activity, goal), or set your own.
- Light and dark mode. Data is stored only on the phone, with no account.

## Run it

```bash
npm install
npx expo start          # scan the QR code with Expo Go (Android) or the Camera app (iOS)
npx expo start --web    # quick look in the browser
```

Checks: `npm run typecheck`, `npm run lint`, `npm run foods:check`.

## Food data

Foods live in `data/foods/*.json` ("packs"), one pack per region or source. The app bundles every pack in that folder:

| pack | foods | source |
|---|---|---|
| `generic.json` | 77 basic foods (fruit, vegetables, meat, fish, dairy, grains, drinks) with vitamins and minerals | USDA FoodData Central, rounded |
| `de-brands.json` | ~200 products from 38 German brands and supermarket labels (Müller, Ehrmann, Dr. Oetker, Ja!, Milsani, …) | Open Food Facts |
| `us-brands.json` | ~290 products from 50 US brands (Chobani, Quaker, Kirkland, Trader Joe's, …) | Open Food Facts |

Open Food Facts is crowd-sourced (ODbL licence), so single products can be wrong. Curated data can replace or extend these packs at any time.

### Adding more data

1. **From a spreadsheet** (Excel / Google Sheets → CSV, comma or semicolon separated, decimal commas are fine):
   ```bash
   npm run foods:csv -- my-foods.csv --out tr-brands.json --region TR --name "Turkey · brands"
   ```
   - Required columns: `name, kcal, protein, carbs, fat`, all per 100 g (or 100 ml).
   - Optional columns:
     - `brand`, `barcode`, `unit` (`g` or `ml`);
     - `aliases` (other names, separated by `|`);
     - `servings`, e.g. `1 cup=240|1 glass=250`;
     - any nutrient key from `data/nutrients.json` (`sugar`, `fiber`, `satFat`, `salt`, `vitC`, `iron`, `calcium`, …).
2. **From Open Food Facts by brand or barcode**:
   ```bash
   npm run foods:off -- --out de-brands.json --region DE --country germany --brands "Rügenwalder Mühle,Gazi" --per-brand 10
   npm run foods:off -- --out de-brands.json --region DE --barcodes 4008400402222,40255699
   ```
3. Then run `npm run foods:check`. It validates every pack (missing values, impossible macros, duplicate ids or barcodes) and regenerates `data/foods/index.ts`.

Pack format, one food per line:

```json
{ "id": "de-40255699", "name": "Milchreis - Kirsche", "brand": "Müller", "barcode": "40255699", "unit": "g",
  "per100": { "kcal": 108, "protein": 3, "carbs": 18.9, "sugar": 13, "fat": 2.2, "satFat": 1.4, "salt": 0.23 },
  "servings": [{ "label": "1 cup", "amount": 200 }] }
```

## Project layout

```
src/app/          screens (Expo Router): (tabs)/index = diary, insights, profile; add, food/[id], scan, custom-food, quick-add, welcome
src/components/   UI pieces: cards, chips, ring, bars, nutrient list, food row, toast
src/lib/          store (diary, favorites, own foods, profile), search, nutrition math, Open Food Facts lookup, theme
data/             nutrients.json (all nutrients + daily values) and food packs
scripts/          food data tools (CSV import, Open Food Facts import, validation)
```

Daily values: FDA 2020 for adults, EU reference intake for salt. Calorie targets are estimates, not medical advice.
