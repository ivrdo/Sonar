export type Polozaj = { lat: number; lng: number };

export type MjestoNaKarti = {
  id: number;
  name: string;
  address: string;
  city: string;
  position: Polozaj | null; // null: neispravne koordinate, mjesto je samo u popisu
  concerts: { id: number; title: string; startsAt: Date }[];
};
