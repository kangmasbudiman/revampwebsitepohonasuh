"use client";

import { useEffect, useRef } from "react";
import {
  Map as MlMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { cincinLingkaran, type Titik } from "@/lib/geo";

// Satelit Esri jadi default: di dalam hutan peta jalan nyaris kosong,
// sedangkan citra satelit memperlihatkan tutupan pohon, sungai & bukaan.
const SATELIT: StyleSpecification = {
  version: 8,
  sources: {
    esri: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: "Tiles © Esri",
    },
  },
  layers: [{ id: "esri", type: "raster", source: "esri" }],
};
const STANDAR = "https://tiles.openfreemap.org/styles/liberty";

export type Basemap = "satelit" | "standar";
export type Fokus = { ke: "keduanya" | "pohon" | "saya"; n: number };
export type Posisi = Titik & { akurasi: number };

const TREE_PATH = "M12 2 6 10h3l-4 6h5v4h4v-4h5l-4-6h3z";

function elPohon(): HTMLElement {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "Lokasi pohon");
  el.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center">
      <div style="width:40px;height:40px;border-radius:9999px;background:#047857;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="${TREE_PATH}"/></svg>
      </div>
      <div style="width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:9px solid #047857;margin-top:-2px"></div>
    </div>`;
  return el;
}

function elSaya(): HTMLElement {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "Posisi Anda");
  el.innerHTML = `<span class="pa-gps-dot"></span>`;
  return el;
}

const KOSONG = { type: "FeatureCollection" as const, features: [] };

export default function PetaJarakPohon({
  pohon,
  posisi,
  basemap,
  fokus,
}: {
  pohon: Titik;
  posisi: Posisi | null;
  basemap: Basemap;
  fokus: Fokus;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const sayaRef = useRef<Marker | null>(null);
  const posisiRef = useRef<Posisi | null>(posisi);
  const sudahFitRef = useRef(false);
  // true setelah event "load" pertama. Jangan pakai map.loaded(): nilainya
  // false selama tile masih diunduh (internet lapangan lambat), sehingga
  // menunggu "load" yang sudah lewat → zoom tak pernah menyesuaikan.
  const siapRef = useRef(false);

  // Isi ulang layer garis & lingkaran akurasi dari posisi terbaru.
  const segarkanLayer = (map: MlMap) => {
    const p = posisiRef.current;
    const garis = map.getSource("garis") as GeoJSONSource | undefined;
    const akurasi = map.getSource("akurasi") as GeoJSONSource | undefined;
    if (!garis || !akurasi) return;
    if (!p) {
      garis.setData(KOSONG);
      akurasi.setData(KOSONG);
      return;
    }
    garis.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: [[p.lng, p.lat], [pohon.lng, pohon.lat]] },
    });
    akurasi.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "Polygon", coordinates: [cincinLingkaran(p, Math.max(p.akurasi, 3))] },
    });
  };

  const pasFokus = (map: MlMap, ke: Fokus["ke"], durasi = 600) => {
    const p = posisiRef.current;
    if (ke === "pohon" || !p) {
      map.easeTo({ center: [pohon.lng, pohon.lat], zoom: 18, duration: durasi });
    } else if (ke === "saya") {
      map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 17), duration: durasi });
    } else {
      map.fitBounds(
        [
          [Math.min(p.lng, pohon.lng), Math.min(p.lat, pohon.lat)],
          [Math.max(p.lng, pohon.lng), Math.max(p.lat, pohon.lat)],
        ],
        { padding: { top: 90, bottom: 60, left: 50, right: 70 }, maxZoom: 18, duration: durasi },
      );
    }
  };

  useEffect(() => {
    if (!boxRef.current) return;
    // Worker disajikan statis dari /public (lihat peta-desa-map).
    setWorkerUrl(new URL("/maplibre-gl-worker.mjs", window.location.origin).href);
    const map = new MlMap({
      container: boxRef.current,
      style: basemap === "satelit" ? SATELIT : STANDAR,
      center: [pohon.lng, pohon.lat],
      zoom: 17,
      maxZoom: 19,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ visualizePitch: false }), "top-right");
    new Marker({ element: elPohon(), anchor: "bottom" }).setLngLat([pohon.lng, pohon.lat]).addTo(map);

    map.once("load", () => {
      siapRef.current = true;
      // GPS sudah dapat posisi sebelum peta siap → tampilkan keduanya sekarang.
      if (posisiRef.current && !sudahFitRef.current) {
        sudahFitRef.current = true;
        pasFokus(map, "keduanya", 0);
      }
    });

    // Dipanggil ulang tiap ganti basemap (setStyle menghapus source/layer).
    map.on("style.load", () => {
      if (!map.getSource("akurasi")) {
        map.addSource("akurasi", { type: "geojson", data: KOSONG });
        map.addLayer({
          id: "akurasi-isi",
          type: "fill",
          source: "akurasi",
          paint: { "fill-color": "#3b82f6", "fill-opacity": 0.15 },
        });
        map.addLayer({
          id: "akurasi-tepi",
          type: "line",
          source: "akurasi",
          paint: { "line-color": "#3b82f6", "line-opacity": 0.5, "line-width": 1 },
        });
      }
      if (!map.getSource("garis")) {
        map.addSource("garis", { type: "geojson", data: KOSONG });
        map.addLayer({
          id: "garis-luar",
          type: "line",
          source: "garis",
          layout: { "line-cap": "round" },
          paint: { "line-color": "#ffffff", "line-width": 6, "line-opacity": 0.85 },
        });
        map.addLayer({
          id: "garis-dalam",
          type: "line",
          source: "garis",
          layout: { "line-cap": "round" },
          paint: { "line-color": "#f59e0b", "line-width": 3, "line-dasharray": [2, 1.5] },
        });
      }
      segarkanLayer(map);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      sayaRef.current = null;
      siapRef.current = false;
      sudahFitRef.current = false;
    };
    // Peta dibuat sekali per pohon; basemap & posisi diurus effect lain.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pohon.lat, pohon.lng]);

  // Ganti basemap.
  const basemapAwal = useRef(basemap);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || basemapAwal.current === basemap) return;
    basemapAwal.current = basemap;
    map.setStyle(basemap === "satelit" ? SATELIT : STANDAR);
  }, [basemap]);

  // Posisi GPS berubah → pindahkan titik biru, garis & lingkaran akurasi.
  useEffect(() => {
    posisiRef.current = posisi;
    const map = mapRef.current;
    if (!map) return;
    if (posisi) {
      if (!sayaRef.current) {
        sayaRef.current = new Marker({ element: elSaya() }).setLngLat([posisi.lng, posisi.lat]).addTo(map);
      } else {
        sayaRef.current.setLngLat([posisi.lng, posisi.lat]);
      }
      // Fix GPS pertama: tampilkan petugas & pohon sekaligus.
      if (!sudahFitRef.current) {
        // Belum siap → handler "load" di atas yang menyesuaikan.
        if (siapRef.current) {
          sudahFitRef.current = true;
          pasFokus(map, "keduanya");
        }
      } else if (siapRef.current) {
        // Petugas berjalan keluar layar → sesuaikan ulang agar petugas &
        // pohon tetap terlihat (tidak mengganggu bila keduanya masih tampak).
        const b = map.getBounds();
        if (!b.contains([posisi.lng, posisi.lat]) || !b.contains([pohon.lng, pohon.lat])) {
          pasFokus(map, "keduanya");
        }
      }
    } else if (sayaRef.current) {
      sayaRef.current.remove();
      sayaRef.current = null;
    }
    if (map.isStyleLoaded()) segarkanLayer(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posisi?.lat, posisi?.lng, posisi?.akurasi]);

  // Tombol fokus dari panel (nilai n berubah tiap klik).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fokus.n === 0) return;
    pasFokus(map, fokus.ke);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fokus.n]);

  return <div ref={boxRef} className="h-full w-full" />;
}
