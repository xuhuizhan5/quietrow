import type { KeyCounts } from './session.ts';

export const collections = {
  everyday: {
    name: 'Everyday',
    words:
      'again almost answer arrive ask awake basket begin bench better book borrow bring bus busy call carry chair change check choose clear close coat coffee come corner could count cup daily day dinner door early easy empty enough enter evening every extra family find finish first floor follow fresh friend front gentle give glass good greet guess hand happy hear help here hold home hope hour house keep kind know lamp later learn leave left lend letter light line list little look lunch mail make meet minute money more morning move music name near need next note often once offer open order other pack page paper park pause pay pen people phone pick place plan plant play please point pocket post quiet quick read ready rest return ride right room round safe save seat second send share shelf short show simple since sit slow small smile soon sound spare speak spend start stay step still stop store story street table take talk team thank thing think ticket time today together touch town train trip true turn under visit voice wait wake walk want warm wash watch water week well where while whole wide window wish with wonder word work world write year young zip',
  },
  outdoors: {
    name: 'Outdoors',
    words:
      'acorn alder amber apple aspen autumn bank bark bay beach beech bend berry birch bloom bluff branch breeze brook brush bud canyon cedar chalk clay clear cliff cloud clover coast cone creek crest dawn deer delta dew dune dusk earth east elm fern field fir flock fog forest fox frost garden glade grass gravel grove gull haze heather hedge hill horizon island ivy jay lake lark leaf ledge lichen light lily maple marsh meadow mist moon moss nest north oak ocean olive otter owl path pebble petal pine pond pool poppy quail rain reed ridge rill river rock root rose rush sand shade shore sky slope snow soil south sparrow spring spruce stone stream summit sunlight surf swift thorn thyme tide trail tree trout valley vine water wave west wild willow wind wing wood wren yarrow',
  },
  workshop: {
    name: 'Workshop',
    words:
      'adjust align angle anvil apron arch assemble axle balance base beam bevel bit blade block board bolt brace bracket brass brush buff build cable carve cast cedar center chain chalk chisel clamp clay coil copper cord cork corner craft curve cut depth design detail dial dowel draft draw drill drive edge elbow etched fabric fasten felt file fit fixture flange flat fold forge frame gauge gear glass grain grid grind grip groove guide hammer handle hinge hook iron jack jig joint kit knot latch lathe layer leather length level lever lift line link loop mallet mark mask match measure mesh metal mill model mold motor mount nail notch nut oak oil pad paint panel paper paste patch peg pencil pick pilot pin pipe plane plank plate plumb polish press prime print pull punch rack rail rasp reed refine repair resin ring rivet rod roll rope rotate rough round ruler rust sand saw scale score scrap screw seal seam set shaft shape sharp sheet shelf shim sketch slide smooth snap socket span speed spindle spring square stack steel stitch stone strip stud tack tape test thread tile tin tool trace trim tube tune turn twist valve vise wax weave wedge wheel width wire wood wool wrench zinc',
  },
  kitchen: {
    name: 'Kitchen',
    words:
      'almond apple apron bake barley basil batter bean beat beet bench berry blend boil bowl braise bread brew brine broth brown brush butter cake carrot celery cheese cherry chill chop clove cocoa coffee cook cool corn cover crack cream crisp crumb crust cube cup curry dash dates dice dill dip dish dough drain dress drink dry dust egg fennel fill fish flakes flour fold fork fresh fruit garlic glaze grain grape grate green grill grind herb honey jar juice kale knead ladle layer leek lemon lentil lime loaf maple mash meal melon melt milk mince mint mix mug mushroom noodle nut oat oil olive onion orange oven pan pasta peach pear peel pepper pesto pickle pie pinch plate plum poach pod pot pour press proof prune pulse puree radish raisin recipe reduce rice rinse ripe rise roast roll root rosemary rub rye sage salad salt sauce scoop score scrub season seed serve set shake sheet shell sieve sift simmer skim slice slow soak soft soup sour spice spill spinach spoon spread squash squeeze steam steep stew stir stock strain sugar sweet syrup tea tender thyme toast toss tray trim turnip vanilla warm wash water whisk zest',
  },
} as const;

export type Collection = keyof typeof collections;
export const lengths = [15, 25, 40] as const;
export type Length = (typeof lengths)[number];

/** Rank recurring misses using a small prior so one stray key cannot dominate the next lesson. */
export function focusLetters(history: KeyCounts[]): string[] {
  const totals: KeyCounts = {};
  for (const counts of history) {
    for (const [key, value] of Object.entries(counts)) {
      if (!/^[a-z]$/.test(key)) continue;
      const total = (totals[key] ??= { attempts: 0, misses: 0 });
      total.attempts += value.attempts;
      total.misses += value.misses;
    }
  }
  const rate = (v: KeyCounts[string]) => v.misses / (v.attempts + 5);
  return Object.entries(totals)
    .filter(([, v]) => v.misses >= 2)
    .sort((a, b) => rate(b[1]) - rate(a[1]))
    .slice(0, 3)
    .map(([key]) => key);
}

/** Weighted sampling without replacement keeps each passage varied, including adaptive lessons. */
export function passage(
  collection: Collection,
  length: Length,
  focus: string[] = [],
  random = Math.random,
): string {
  const pool = collections[collection].words.split(' ').map((word) => {
    const weight = 1 + focus.filter((letter) => word.includes(letter)).length * 2;
    return { word, rank: -Math.log(1 - random()) / weight };
  });
  pool.sort((a, b) => a.rank - b.rank);
  return pool
    .slice(0, length)
    .map((entry) => entry.word)
    .join(' ');
}
