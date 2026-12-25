// Reihenfolge = Reihenfolge auf der Liste. Führendes Leerzeichen: nur als ganzes Wort (" ei" trifft nicht "Brei").
const WORDS = {
  'Obst & Gemüse': 'obst,gemüse,apfel,äpfel,banane,birne,orange,mandarine,clementine,zitrone,limette,grapefruit,traube,beere,kirsche,pfirsich,nektarine,aprikose,pflaume,zwetschge,mango,kiwi,ananas,melone,avocado,granatapfel,feige,dattel,rhabarber,tomate,gurke,paprika,zucchini,aubergine,kartoffel,zwiebel,schalotte,knoblauch,ingwer,möhre,karotte,salat,rucola,spinat,mangold,brokkoli,broccoli,kohl,kohlrabi,wirsing,lauch,porree,sellerie,fenchel,spargel,radieschen,rettich,rote bete,kürbis,champignon,pilz,maiskolben,grüne bohnen,zuckerschote,kresse,kräuter,petersilie,schnittlauch,basilikum,dill,minze,koriander,rosmarin,thymian,chili,peperoni,sprosse',
  'Brot': 'brot,brötchen,semmel,schrippe,toast,baguette,ciabatta,brezel,croissant,bagel,wrap,tortilla,fladen,kuchen,berliner,stollen',
  'Kühlregal': 'milch,butter,margarine,käse,quark,skyr,joghurt,jogurt,sahne,schmand,creme fraiche,crème fraîche, ei,eier,mozzarella,feta,parmesan,gouda,emmentaler,camembert,ricotta,mascarpone,halloumi,kefir,ayran,pudding,tofu,hummus,tzatziki,teig,gnocchi,tortellini,fleischsalat,kartoffelsalat,nudelsalat,krautsalat',
  'Fleisch': 'fleisch, hack,hähnchen,huhn,hühnchen,pute,rind,schwein,lamm,ente,gans,gulasch,schnitzel,steak,filet,kotelett,braten,brust,keule,wurst,würstchen,wiener,bratwürste,salami,schinken,speck,bacon,aufschnitt,mortadella,leber,frikadelle,cevapcici,fisch,lachs,forelle,garnele,kasseler,schinkenwürfel',
  'Vorräte': 'nudel,spaghetti,penne,fusilli,pasta,lasagneplatte,reis,couscous,bulgur,quinoa,mehl,zucker,salz,pfeffer,gewürz,öl,essig,senf,ketchup,mayonnaise,mayo,soße,sauce,pesto,brühe,brühwürfel,suppe,tomatenmark,gehackte tomaten,passierte tomaten,stückige tomaten,geschälte tomaten,dosentomate,mais,bohne,linse,kichererbse,erbse,thunfisch,olive,sauerkraut,saure gurke,gewürzgurke,essiggurke,cornichon,kokosmilch,kondensmilch,haferflocke,müsli,cornflakes,marmelade,konfitüre,honig,nutella,schokocreme,erdnussbutter,erdnussmus,apfelmus,kaffee,espresso,tee,kakao,backpulver,natron,hefe,vanillezucker,puddingpulver,speisestärke,paniermehl,semmelbrösel,paprikapulver,zimt,curry,oregano,muskatnuss,sirup,rosine,püree,knäckebrot,zwieback,tahini,kürbiskerne,sonnenblumenkerne',
  'Süßes & Snacks': 'schokolade, schoki,keks,plätzchen,waffel,gummibärchen,haribo,bonbon,lakritz,kaugummi,praline,riegel,chips,flips,salzstange,cracker,popcorn,nüsse,erdnuss,cashew,mandel,pistazie,studentenfutter,süßigkeiten,marshmallow,lebkuchen,ostereier,snack',
  'Tiefkühl': 'eis,eiswürfel,pizza,pommes,fischstäbchen,rahmspinat,kroketten,rösti,frühlingsrolle',
  'Getränke': 'wasser,sprudel,saft,schorle,cola,fanta,sprite,limo,limonade,eistee,bier,radler,wein,weißwein,rotwein,sekt,prosecco,aperol, gin, rum,wodka,vodka,whisky,likör,tonic,energy,energydrink,red bull,smoothie,getränk',
  'Drogerie & Haushalt': 'papier,klopapier,küchenrolle,taschentücher,tempo,serviette,shampoo,spülung,duschgel,seife, deo,deodorant,zahnpasta,zahncreme,zahnbürste,zahnseide,mundwasser,creme,lotion,rasierer,rasierklinge,rasierschaum,tampon,binde,slipeinlage,windel,feuchttücher,watte,wattepad,wattestäbchen,pflaster,waschmittel,waschpulver,weichspüler,spülmittel,spülmaschinentab,tabs,spülmaschinensalz,klarspüler,reiniger,entkalker,schwamm,schwämme,lappen,müllbeutel,müllsäcke,gefrierbeutel,alufolie,frischhaltefolie,folie,batterie,glühbirne,kerze,streichhölzer,feuerzeug,kleber,futter,katzenstreu,kaffeefilter,filtertüte',
  'Sonstiges': '',
};

export const CATEGORIES = Object.keys(WORDS);
const RULES = Object.entries(WORDS).flatMap(([category, words]) => words.split(',').filter(Boolean)
  .map(word => ({ category, length: word.length, pattern: new RegExp(`${word}(?:e|n|en|er|s|es)? `) })));

// Eigene Korrektur zuerst. Sonst zählt das Wortende ("Hafermilch" -> Milch), der längste Treffer gewinnt ("Milchreis" -> Reis).
export function categorize(name, learned) {
  const key = name.toLowerCase();
  if (Object.hasOwn(learned, key)) return learned[key];
  const text = ` ${key.replace(/[^\p{L}\d]+/gu, ' ')} `;
  if (/ tk |tiefkühl|gefroren/.test(text)) return 'Tiefkühl';
  return RULES.reduce((best, rule) => rule.length > best.length && rule.pattern.test(text) ? rule : best,
    { category: 'Sonstiges', length: 0 }).category;
}
