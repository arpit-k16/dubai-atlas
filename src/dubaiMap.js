export const satelliteSource = {
  date: '15 Nov 2026',
  url: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_40RCN_20261115_0_L2A',
};

export const photographs = {
  hotel: {
    asset: 'downtown-dubai.webp',
    title: 'Downtown Dubai from Burj Khalifa',
    alt: 'Nighttime view of Downtown Dubai from the Burj Khalifa',
    credit: 'Gfilip · 2023 · CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Dubai_Downtown_captured_from_the_top_of_Burj_Khalifa.jpg',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  visitors: {
    asset: 'dubai-airport.webp',
    title: 'Dubai International Airport',
    alt: 'Satellite image of the Dubai International Airport runways and terminals',
    credit: `Copernicus Sentinel-2 · ${satelliteSource.date}`,
    url: satelliteSource.url,
  },
};

// WGS 84 bounds of the bundled Sentinel-2 crop, in west, south, east, north order.
const bounds = { west:55.105, south:25.071, east:55.405, north:25.294 };
const midLatitude = (bounds.south+bounds.north)/2;
export const mapWidth = 36;
export const mapDepth = mapWidth * (bounds.north-bounds.south)
  / ((bounds.east-bounds.west)*Math.cos(midLatitude*Math.PI/180));

export const mapPlaces = [
  { id:'marina', name:'Dubai Marina', latitude:25.0842, longitude:55.1448 },
  { id:'palm', name:'Palm Jumeirah', latitude:25.1181, longitude:55.1333 },
  { id:'islands', name:'The World Islands', latitude:25.2261, longitude:55.1665 },
  { id:'creek', name:'Dubai Creek', latitude:25.2625, longitude:55.3136 },
];

export function mapPosition(latitude,longitude,height=0) {
  const x=(longitude-bounds.west)/(bounds.east-bounds.west)-0.5;
  const z=(bounds.north-latitude)/(bounds.north-bounds.south)-0.5;
  return [x*mapWidth,height,z*mapDepth];
}
