// Seeds example recipes into one house. Safe to re-run: recipes whose title already exists in the house are skipped,
// nothing is ever deleted.
// Run: node scripts/seed-recipes.mjs [houseUuid]
//   No argument: uses the only house in the database; with several houses it lists them and stops.
import { config } from 'dotenv';
import pg from 'pg';

config({ path: 'env/.env.development' });

const RECIPES = [
    {
        title: 'Spaghetti carbonara', servings: 2, prep_minutes: 25, tags: ['pasta', 'snel'],
        ingredients: [['200 g', 'spaghetti'], ['100 g', 'spekblokjes'], ['2', 'eieren'], ['40 g', 'parmezaan'], ['1', 'teentje look'], ['', 'zwarte peper']],
        instructions: '1. Kook de spaghetti beetgaar.\n2. Bak de spek krokant met de look.\n3. Klop eieren en parmezaan met peper.\n4. Meng de hete pasta met de spek, haal van het vuur en roer het eimengsel erdoor met een scheut kookwater.',
    },
    {
        title: 'Stoofvlees met friet', servings: 4, prep_minutes: 180, tags: ['vlees', 'belgisch'], favorite: true,
        ingredients: [['800 g', 'stoofvlees'], ['3', 'uien'], ['2 el', 'mosterd'], ['2 sneden', 'peperkoek'], ['50 cl', 'donker bier'], ['2 el', 'azijn'], ['800 g', 'frieten']],
        instructions: '1. Bak het vlees bruin en haal het uit de pan.\n2. Stoof de uien zacht.\n3. Voeg vlees, bier en azijn toe, smeer de peperkoek met mosterd en leg hem erop.\n4. Laat 2,5 uur zachtjes sudderen.\n5. Serveer met friet.',
    },
    {
        title: 'Tomatensoep met balletjes', servings: 4, prep_minutes: 40, tags: ['soep', 'snel'],
        ingredients: [['1 kg', 'tomaten'], ['1', 'ui'], ['1 l', 'groentebouillon'], ['250 g', 'gemengd gehakt'], ['1 el', 'tomatenpuree'], ['', 'basilicum']],
        instructions: '1. Fruit de ui, voeg tomaten, puree en bouillon toe en laat 20 minuten pruttelen.\n2. Rol van het gehakt kleine balletjes.\n3. Pureer de soep, voeg de balletjes toe en laat ze 8 minuten gaar worden.\n4. Werk af met basilicum.',
    },
    {
        title: 'Ovenschotel met prei en ham', servings: 4, prep_minutes: 60, tags: ['ovenschotel', 'vlees'],
        ingredients: [['1 kg', 'kruimige aardappelen'], ['4', 'stronken prei'], ['4 sneden', 'gekookte ham'], ['300 ml', 'melk'], ['150 g', 'geraspte kaas'], ['30 g', 'boter']],
        instructions: '1. Kook de aardappelen gaar en maak er puree van met boter en melk.\n2. Stoom de prei, rol hem in de ham en leg hem in een schaal.\n3. Bedek met puree en kaas.\n4. 25 minuten in de oven op 200 °C.',
    },
    {
        title: 'Kip curry met rijst', servings: 3, prep_minutes: 35, tags: ['rijst', 'pittig'],
        ingredients: [['500 g', 'kipfilet'], ['2 el', 'currypasta'], ['400 ml', 'kokosmelk'], ['1', 'rode paprika'], ['1', 'ui'], ['250 g', 'basmatirijst']],
        instructions: '1. Kook de rijst.\n2. Bak de kip met ui en paprika.\n3. Voeg de currypasta toe, dan de kokosmelk.\n4. Laat 15 minuten zachtjes koken en serveer met de rijst.',
    },
    {
        title: 'Wraps met kip en groenten', servings: 4, prep_minutes: 20, tags: ['snel'],
        ingredients: [['8', 'tortilla wraps'], ['400 g', 'kipreepjes'], ['1', 'komkommer'], ['2', 'tomaten'], ['', 'sla'], ['4 el', 'yoghurtsaus']],
        instructions: '1. Bak de kip gaar met kruiden.\n2. Snijd de groenten.\n3. Verwarm de wraps kort.\n4. Beleg met kip, groenten en saus en rol op.',
    },
    {
        title: 'Vegetarische chili sin carne', servings: 4, prep_minutes: 45, tags: ['vegetarisch', 'pittig'],
        ingredients: [['1 blik', 'kidneybonen'], ['1 blik', 'zwarte bonen'], ['1 blik', 'gepelde tomaten'], ['1', 'ui'], ['1', 'rode paprika'], ['1 blik', 'mais'], ['2 tl', 'komijn'], ['1 tl', 'paprikapoeder']],
        instructions: '1. Fruit ui en paprika met de kruiden.\n2. Voeg tomaten, bonen en mais toe.\n3. Laat 30 minuten zachtjes pruttelen.\n4. Serveer met rijst of brood.',
    },
    {
        title: 'Pizza margherita', servings: 2, prep_minutes: 90, tags: ['vegetarisch'],
        ingredients: [['300 g', 'bloem'], ['1 zakje', 'gedroogde gist'], ['150 ml', 'lauw water'], ['200 ml', 'tomatenpassata'], ['125 g', 'mozzarella'], ['', 'basilicum'], ['2 el', 'olijfolie']],
        instructions: '1. Kneed bloem, gist, water en olie tot een soepel deeg en laat 1 uur rijzen.\n2. Rol uit, besmeer met passata.\n3. Beleg met mozzarella.\n4. 10 minuten bakken op 250 °C en afwerken met basilicum.',
    },
    {
        title: 'Zalm met broccoli en aardappelen', servings: 2, prep_minutes: 30, tags: ['vis', 'snel'],
        ingredients: [['2', 'zalmfilets'], ['400 g', 'krieltjes'], ['1', 'broccoli'], ['1', 'citroen'], ['2 el', 'olijfolie']],
        instructions: '1. Kook de krieltjes 15 minuten.\n2. Stoom de broccoli 5 minuten.\n3. Bak de zalm 4 minuten per kant in olijfolie.\n4. Serveer met citroen.',
    },
    {
        title: 'Pannenkoeken', servings: 4, prep_minutes: 30, tags: ['zoet', 'dessert'],
        ingredients: [['250 g', 'bloem'], ['3', 'eieren'], ['500 ml', 'melk'], ['1 snuifje', 'zout'], ['', 'boter om te bakken'], ['', 'suiker of stroop']],
        instructions: '1. Klop bloem, eieren, melk en zout tot een glad beslag en laat 15 minuten rusten.\n2. Bak dunne pannenkoeken in boter.\n3. Serveer met suiker of stroop.',
    },
];

const client = new pg.Client({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
});
await client.connect();

try {
    const houses = (await client.query(
        `select h.uuid, h.name, (select count(*)::int from recipe r where r."houseUuid" = h.uuid) as recipes from house h order by h.created_at`,
    )).rows;

    let house = houses.find((row) => row.uuid === process.argv[2]);
    if (!house && houses.length === 1 && !process.argv[2]) house = houses[0];

    if (!house) {
        console.log(process.argv[2] ? `No house with uuid ${process.argv[2]}.` : 'Several houses found; pass the uuid of the one to seed:');
        for (const row of houses) console.log(`  ${row.uuid}  ${row.name}  (${row.recipes} recipes)`);
        process.exitCode = 1;
    } else {
        // Attributed to the house admin so the recipes show an author.
        const admin = (await client.query(
            `select "userUuid" from house_user where "houseUuid" = $1 order by (role = 'admin') desc limit 1`, [house.uuid],
        )).rows[0]?.userUuid ?? null;
        const existing = new Set((await client.query(`select lower(title) as t from recipe where "houseUuid" = $1`, [house.uuid])).rows.map((row) => row.t));

        let added = 0;
        for (const recipe of RECIPES) {
            if (existing.has(recipe.title.toLowerCase())) continue;
            await client.query(
                `insert into recipe(title, ingredients, instructions, servings, prep_minutes, tags, favorite, "houseUuid", "addedByUuid")
                 values($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                [recipe.title, JSON.stringify(recipe.ingredients.map(([amount, name]) => ({ name, amount }))), recipe.instructions,
                 recipe.servings, recipe.prep_minutes, JSON.stringify(recipe.tags), recipe.favorite ?? false, house.uuid, admin],
            );
            added++;
        }
        console.log(`House "${house.name}": ${added} recipes added, ${RECIPES.length - added} already there.`);
    }
} finally {
    await client.end();
}
