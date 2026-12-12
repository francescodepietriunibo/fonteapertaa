import { stripHashPrefix } from './tagUtils';

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  hamlet?: string;
  state?: string;
  region?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
}

export type DetectLocationResult =
  | {
      ok: true;
      cityTag: string;
      regionTag: string;
      detectedTags: string[];
      primaryLocation: string;
    }
  | {
      ok: false;
      error: string;
    };

export function formatLocationTag(raw: string): string {
  const cleaned = stripHashPrefix(raw).replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return '';

  const parts = cleaned
    .split(/[\s\-_/']+/)
    .map((part) => part.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);

  if (parts.length === 0) return '';

  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
    .slice(0, 48);
}

export async function detectCurrentBrowserLocation(): Promise<DetectLocationResult> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return {
      ok: false,
      error:
        'La geolocalizzazione non è supportata dal tuo browser. Puoi aggiungere manualmente la tua città qui sotto.',
    };
  }

  return new Promise<DetectLocationResult>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          resolve({
            ok: false,
            error:
              'Coordinate non valide ricevute dal dispositivo. Inserisci la città manualmente qui sotto.',
          });
          return;
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 10000);

        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
            String(latitude)
          )}&lon=${encodeURIComponent(String(longitude))}&accept-language=it`;

          const response = await fetch(url, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          });

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          const data = (await response.json()) as NominatimResponse;
          const addr = data?.address;

          const rawCity =
            addr?.city ||
            addr?.town ||
            addr?.village ||
            addr?.municipality ||
            addr?.hamlet ||
            '';
          const rawRegion = addr?.state || addr?.region || '';

          const cityTag = formatLocationTag(rawCity);
          const regionTag = formatLocationTag(rawRegion);

          const detectedTags: string[] = [];
          if (cityTag && cityTag.toLowerCase() !== 'italia') {
            detectedTags.push(cityTag);
          }
          if (
            regionTag &&
            regionTag.toLowerCase() !== 'italia' &&
            regionTag.toLowerCase() !== cityTag.toLowerCase()
          ) {
            detectedTags.push(regionTag);
          }

          if (detectedTags.length === 0) {
            resolve({
              ok: false,
              error:
                'Posizione rilevata, ma non è stato possibile identificare città o regione. Aggiungile manualmente qui sotto.',
            });
            return;
          }

          resolve({
            ok: true,
            cityTag,
            regionTag,
            detectedTags,
            primaryLocation: cityTag || regionTag,
          });
        } catch {
          resolve({
            ok: false,
            error:
              'Impossibile recuperare il nome della località in questo momento. Riprova o inserisci la città manualmente.',
          });
        } finally {
          window.clearTimeout(timeoutId);
        }
      },
      (geoError) => {
        if (geoError.code === geoError.PERMISSION_DENIED) {
          resolve({
            ok: false,
            error:
              'Permesso di geolocalizzazione negato. Abilita la posizione nelle impostazioni del browser oppure aggiungi manualmente la tua città.',
          });
        } else if (geoError.code === geoError.TIMEOUT) {
          resolve({
            ok: false,
            error:
              'Tempo scaduto durante il rilevamento della posizione. Riprova o inserisci la città manualmente.',
          });
        } else {
          resolve({
            ok: false,
            error:
              'Posizione attuale non disponibile al momento. Puoi comunque aggiungere manualmente la tua città qui sotto.',
          });
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  });
}
