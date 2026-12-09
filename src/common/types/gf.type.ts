// Girlfriend mode data of a character: the card (written by hand) and the
// seed (written by a model from the card).
export interface IGfSeed {
  canon: string[];
  now: { text: string; inDays?: number }[];
  pace: {
    speed: 'slow' | 'medium' | 'fast';
    warms: string;
    cools: string;
    gifts: string;
  };
  voice: { style: string; examples: string[] };
  openings: { premise: string; first: string }[];
}

export interface IGfCharacter {
  characterId: string;
  card: string;
  isEnabled: boolean;
  seed: IGfSeed | null;
  seededAt: string | null;
}
