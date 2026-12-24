export const locations=[
 ['beach','Coral beach',/\b(beach|seaside|seashore|ocean shore)\b/],
 ['forest','Pine forest',/\b(forest|woods|woodland|campsite)\b/],
 ['snow','Alpine valley',/\b(snow|snowy|snowfall|alpine|ski resort)\b/],
 ['desert','Red canyon',/\b(desert|canyon|badlands)\b/],
 ['rooftop','City rooftop',/\b(rooftop|skyline|skyscraper)\b/],
 ['arcade','Neon arcade',/\b(arcade|gaming room)\b/],
 ['castle','Castle courtyard',/\b(castle(?! street)|fortress|courtyard)\b/],
 ['space','Lunar base',/\b(lunar base|on the moon|moon base|space station|outer space)\b/],
 ['metro','Midnight metro',/\b(metro|subway|train platform|train station)\b/],
 ['garden','Lantern garden',/\b(lantern garden|cherry blossoms?|sakura|japanese garden)\b/],
 ['harbor','Lighthouse harbor',/\b(harbo[u]?r|marina|lighthouse|fishing pier|boardwalk|docks)\b/],
 ['observatory','Summit observatory',/\b(observatory|planetarium|telescope|stargazing)\b/],
 ['aquarium','Ocean gallery',/\b(aquarium|ocean gallery|fish tunnel|marine exhibit)\b/],
 ['carnival','Starlight carnival',/\b(carnival|funfair|ferris wheel|amusement park|theme park)\b/],
 ['village','Castle street',/\b(castle street|old town|medieval village|royal avenue)\b/],
 ['market','Supermarket',/\b(supermarket|grocery (store|aisle|shop)|groceries)\b/]
];
export const extraLocations=Object.fromEntries(locations.map(([id])=>[id,[35,65]]));
export const inferLocation=text=>locations.find(([, ,pattern])=>pattern.test(text.toLowerCase()))?.[0];
