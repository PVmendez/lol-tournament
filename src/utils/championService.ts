export interface ChampionData {
  id: string;
  key: string;
  name: string;
  title: string;
  image: string;
  imageUrl: string;
  splash: string;
  splashUrl: string;
  tags: string[];
  stats: {
    hp: number;
    hpperlevel: number;
    mp: number;
    mpperlevel: number;
    movespeed: number;
    armor: number;
    armorperlevel: number;
    spellblock: number;
    spellblockperlevel: number;
    attackrange: number;
    hpregen: number;
    hpregenperlevel: number;
    mpregen: number;
    mpregenperlevel: number;
    crit: number;
    critperlevel: number;
    attackdamage: number;
    attackdamageperlevel: number;
    attackspeedperlevel: number;
    attackspeed: number;
  };
}

const DATA_DRAGON_BASE = "https://ddragon.leagueoflegends.com/cdn";
const LATEST_VERSION_URL =
  "https://ddragon.leagueoflegends.com/api/versions.json";

let cachedVersion: string | null = null;
let cachedChampions: ChampionData[] | null = null;

async function getLatestVersion(): Promise<string> {
  if (cachedVersion) return cachedVersion;

  try {
    const response = await fetch(LATEST_VERSION_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const versions: string[] = await response.json();
    if (!versions[0]) throw new Error("No version found");
    cachedVersion = versions[0];
    return cachedVersion;
  } catch (error) {
    console.error("Error fetching latest version:", error);
    return "14.3.1";
  }
}

function buildChampionImageUrl(version: string, championId: string): string {
  return `${DATA_DRAGON_BASE}/${version}/img/champion/${championId}.png`;
}

function buildChampionSplashUrl(championId: string): string {
  return `${DATA_DRAGON_BASE}/img/champion/splash/${championId}_0.jpg`;
}

export async function fetchAllChampions(): Promise<ChampionData[]> {
  if (cachedChampions && cachedChampions.length > 0) {
    return cachedChampions;
  }

  try {
    const version = await getLatestVersion();
    const url = `${DATA_DRAGON_BASE}/${version}/data/en_US/champion.json`;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const champions: ChampionData[] = [];

    for (const [_, champion] of Object.entries(data.data)) {
      const champ = champion as any;
      const championData: ChampionData = {
        id: champ.id,
        key: champ.key,
        name: champ.name,
        title: champ.title,
        image: champ.image.full,
        imageUrl: buildChampionImageUrl(version, champ.id),
        splash: `${champ.id}_0.jpg`,
        splashUrl: buildChampionSplashUrl(champ.id),
        tags: champ.tags || [],
        stats: champ.stats || {},
      };
      champions.push(championData);
    }

    champions.sort((a, b) => a.name.localeCompare(b.name));
    cachedChampions = champions;

    console.log(`${champions.length} campeones cargados desde Data Dragon`);
    return champions;
  } catch (error) {
    console.error("Error fetching champions from Data Dragon:", error);
    throw error;
  }
}

export async function fetchChampionByName(
  name: string
): Promise<ChampionData | null> {
  const champions = await fetchAllChampions();
  return (
    champions.find((c) => c.name.toLowerCase() === name.toLowerCase()) || null
  );
}

export async function fetchChampionsByRole(
  role: string
): Promise<ChampionData[]> {
  const champions = await fetchAllChampions();
  return champions.filter((c) => c.tags.includes(role));
}

export async function fetchAllRoles(): Promise<string[]> {
  const champions = await fetchAllChampions();
  const roles = new Set<string>();
  champions.forEach((c) => c.tags.forEach((tag) => roles.add(tag)));
  return Array.from(roles).sort();
}

export function clearCache(): void {
  cachedVersion = null;
  cachedChampions = null;
  console.log("Caché limpiado");
}
