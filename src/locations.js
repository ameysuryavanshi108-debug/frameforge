export const locations=[
 ['beach','Coral beach',/\b(beach|seaside|seashore|ocean shore)\b/],
 ['forest','Pine forest',/\b(forest|woods|woodland|campsite)\b/],
 ['snow','Alpine valley',/\b(snow|snowy|snowfall|alpine|ski resort)\b/],
 ['desert','Red canyon',/\b(desert|canyon|badlands)\b/],
 ['rooftop','City rooftop',/\b(rooftop|skyline|skyscraper)\b/],
 ['arcade','Neon arcade',/\b(arcade|gaming room)\b/],
 ['castle','Castle courtyard',/\b(castle|fortress|courtyard)\b/],
 ['space','Lunar base',/\b(lunar base|on the moon|moon base|space station|outer space)\b/]
];
export const extraLocations=Object.fromEntries(locations.map(([id])=>[id,[35,65]]));
export const inferLocation=text=>locations.find(([, ,pattern])=>pattern.test(text.toLowerCase()))?.[0];
