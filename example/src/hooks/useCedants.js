import { useState, useEffect, useMemo } from 'react';
import { CEDANTS, getCedantsByCob } from '../constants/data';
import { getCedantCompCodes } from '../api/borderoApi';

/**
 * Custom Hook: useCedants
 * Menyediakan daftar cedant yang tersinkronisasi dengan kode perusahaan (comp_code)
 * dari database PostgreSQL, schema clickhouse, tabel company, dengan fallback ke konstanta lokal.
 * Dilengkapi in-memory caching untuk mencegah request berulang.
 */
export function useCedants(filterCob = null) {
  // Inisialisasi awal dengan data statis (Zero latency)
  const initialList = useMemo(() => {
    return filterCob ? getCedantsByCob(filterCob) : CEDANTS;
  }, [filterCob]);

  const [cedantList, setCedantList] = useState(initialList);
  const [compCodeMap, setCompCodeMap] = useState(() => {
    const m = {};
    CEDANTS.forEach(c => { if (c.comp_code) m[c.code] = c.comp_code; });
    return m;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchCodes() {
      setLoading(true);
      try {
        const res = await getCedantCompCodes();
        if (!active || !res?.data?.length) return;

        const apiCodes = res.data;
        const newMap = {};

        CEDANTS.forEach((cedant) => {
          const match = apiCodes.find((api) => {
            const shrt = (api.comp_shrt_name || '').toLowerCase();
            const nm   = (api.comp_name || '').toLowerCase();
            const cKey = cedant.code.toLowerCase();
            const keyMap = {
              tripakarta: ['tripakarta', 'tri pakarta', 'tripa'],
              aca: ['central asia', 'aca', 'central'],
              buanaindependent: ['buana ind', 'buana', 'independent'],
              askrida: ['askrida', 'bangun askrida'],
              jamkridajabar: ['jamkrida jabar', 'jamkrida'],
              jakrejabar: ['jasa raharja', 'jakre', 'jasa rahar'],
              askrindo: ['askrindo', 'asuransi kredit indonesia'],
              jamkrindo: ['jamkrindo', 'jaminan kredit indonesia'],
              raksa: ['raksa', 'pratikara', 'raksa p'],
              tokiomarine: ['tokio m', 'tokio marine', 'tokio'],
              wahanatata: ['wahana t', 'wahana tata', 'wahana', 'aswata'],
              zurich: ['zurich'],
              astrabuana: ['astrabuana', 'astra buana'],
              lippo: ['lippo ins', 'lippo general', 'lippo'],
              allianz: ['allianz u', 'allianz utama', 'allianz'],
              chinains: ['china ins', 'china taiping', 'china insurance'],
              jasindo: ['jasindo', 'jasa indonesia'],
              sompo: ['sompo insurance', 'sompo'],
              bintang: ['bintang', 'asuransi bintang'],
              sinarmas: ['sinar mas', 'sinarmas'],
              jasaraharjaputera: ['jasa r.p', 'jasa rp', 'jasaraharja putra', 'jasaraharja putera'],
            };
            const keywords = keyMap[cKey] || [cKey];
            return keywords.some(kw => shrt.includes(kw) || nm.includes(kw));
          });

          newMap[cedant.code] = match ? match.comp_code : (cedant.comp_code || '');
        });

        if (active) {
          setCompCodeMap(newMap);
          const updatedList = (filterCob ? getCedantsByCob(filterCob) : CEDANTS).map(c => ({
            ...c,
            comp_code: newMap[c.code] || c.comp_code || ''
          }));
          setCedantList(updatedList);
        }
      } catch (err) {
        console.warn('Failed to load dynamic comp codes in useCedants:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchCodes();

    return () => {
      active = false;
    };
  }, [filterCob]);

  return {
    cedants: cedantList,
    compCodeMap,
    loading
  };
}

export default useCedants;
