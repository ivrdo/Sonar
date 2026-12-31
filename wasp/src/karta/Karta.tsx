import "leaflet/dist/leaflet.css"; // bez ovoga je karta razbacana
import { useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Link } from "wasp/client/router";
import type { MjestoNaKarti, Polozaj } from "./types";

type MjestoSPolozajem = MjestoNaKarti & { position: Polozaj };

// Vlastita oznaka: krug s brojem koncerata; odabrana je tamnija
function oznaka(broj: number, odabrana: boolean) {
  const boja = odabrana ? "bg-tekst-prva" : "bg-akcent";
  return L.divIcon({
    className: "", // miče zadani bijeli kvadrat
    html: `<span class="${boja} text-bijela flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold shadow">${broj}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// useMap radi samo unutar MapContainera, zato je ovo zasebna komponenta
function PomakniNa({ position }: { position?: Polozaj }) {
  const map = useMap();
  const lat = position?.lat;
  const lng = position?.lng;
  useEffect(() => {
    if (lat !== undefined && lng !== undefined) map.flyTo([lat, lng], 15);
  }, [map, lat, lng]);
  return null;
}

type KartaProps = {
  mjesta: MjestoSPolozajem[]; // barem jedno
  odabranoId: number | null;
  onOdaberi: (id: number) => void;
  onNedostupna: () => void;
};

export function Karta({
  mjesta,
  odabranoId,
  onOdaberi,
  onNedostupna,
}: KartaProps) {
  const ucitano = useRef(false);
  const greske = useRef(0);

  return (
    // isolate: Leafletov z-index ide do 1000, bez ovoga karta prekrije tabove
    <div className="border-rubovi-1 desktop:h-[calc(100vh-10rem)] isolate h-72 overflow-hidden rounded-xl border">
      <MapContainer
        bounds={L.latLngBounds(mjesta.map((m) => m.position))}
        boundsOptions={{ padding: [30, 30], maxZoom: 14 }}
        className="h-full w-full"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
          eventHandlers={{
            tileload: () => {
              ucitano.current = true;
            },
            // nijedna sličica nije stigla, a više ih je palo: usluga ne radi
            tileerror: () => {
              greske.current += 1;
              if (!ucitano.current && greske.current >= 3) onNedostupna();
            },
          }}
        />
        <PomakniNa
          position={mjesta.find((m) => m.id === odabranoId)?.position}
        />
        {mjesta.map((m) => (
          <Marker
            key={m.id}
            position={m.position}
            title={m.name}
            icon={oznaka(m.concerts.length, m.id === odabranoId)}
            eventHandlers={{ click: () => onOdaberi(m.id) }}
          >
            <Popup>
              <div className="font-bold">{m.name}</div>
              <div>
                {m.address}, {m.city}
              </div>
              {m.concerts.slice(0, 3).map((k) => (
                <Link
                  key={k.id}
                  to="/concerts/:id"
                  params={{ id: k.id }}
                  className="text-akcent! mt-1 block font-semibold"
                >
                  {k.title}
                </Link>
              ))}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
