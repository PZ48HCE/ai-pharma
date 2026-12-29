import type { Product, StoreBranch } from '../types.ts';

export const JAPAN_CITY_CENTERS: Record<
  string,
  { id: string; nameEn: string; nameJa: string; lat: number; lng: number }
> = {
  shibuya: { id: 'shibuya', nameEn: 'Tokyo · Shibuya', nameJa: '東京・渋谷', lat: 35.6595, lng: 139.7004 },
  shinjuku: { id: 'shinjuku', nameEn: 'Tokyo · Shinjuku', nameJa: '東京・新宿', lat: 35.6909, lng: 139.7005 },
  akihabara: { id: 'akihabara', nameEn: 'Tokyo · Akihabara', nameJa: '東京・秋葉原', lat: 35.6984, lng: 139.7731 },
  osaka: { id: 'osaka', nameEn: 'Osaka · Dotonbori', nameJa: '大阪・道頓堀', lat: 34.6687, lng: 135.5013 },
  kyoto: { id: 'kyoto', nameEn: 'Kyoto · Kawaramachi', nameJa: '京都・河原町', lat: 35.0037, lng: 135.7686 },
  sapporo: { id: 'sapporo', nameEn: 'Sapporo · Tanukikoji', nameJa: '札幌・狸小路', lat: 43.057, lng: 141.3526 },
};

const RAW_BRANCHES: Omit<StoreBranch, 'distanceKm' | 'walkMinutes' | 'googleMapsUrl'>[] = [
  // === TOKYO: SHIBUYA ===
  {
    id: 'br-matsukiyo-shibuya',
    storeId: 'matsumoto-kiyoshi',
    chainNameEn: 'Matsumoto Kiyoshi',
    chainNameJa: 'マツモトキヨシ',
    branchNameEn: 'Shibuya Part 1 Flagship',
    branchNameJa: '渋谷Part1店',
    city: 'Tokyo',
    area: 'Shibuya',
    addressEn: '22-3 Udagawacho, Shibuya-ku, Tokyo',
    lat: 35.6601,
    lng: 139.6996,
    hours: '09:00–22:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
  {
    id: 'br-donki-shibuya',
    storeId: 'don-quijote',
    chainNameEn: 'MEGA Don Quijote',
    chainNameJa: 'MEGAドン・キホーテ',
    branchNameEn: 'Shibuya Main Store (24H)',
    branchNameJa: '渋谷本店',
    city: 'Tokyo',
    area: 'Shibuya',
    addressEn: '28-6 Udagawacho, Shibuya-ku, Tokyo',
    lat: 35.6606,
    lng: 139.6978,
    hours: 'Open 24 Hours',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'discount',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
  {
    id: 'br-sundrug-shibuya',
    storeId: 'sundrug',
    chainNameEn: 'Sundrug',
    chainNameJa: 'サンドラッグ',
    branchNameEn: 'Shibuya Center-Gai',
    branchNameJa: '渋谷店',
    city: 'Tokyo',
    area: 'Shibuya',
    addressEn: '23-11 Udagawacho, Shibuya-ku, Tokyo',
    lat: 35.6604,
    lng: 139.6991,
    hours: '10:00–22:45',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },
  {
    id: 'br-bic-shibuya',
    storeId: 'bic-camera',
    chainNameEn: 'Bic Camera',
    chainNameJa: 'ビックカメラ',
    branchNameEn: 'Shibuya East Exit (Drug & Beauty Floor)',
    branchNameJa: '渋谷東口店',
    city: 'Tokyo',
    area: 'Shibuya',
    addressEn: '1-24-12 Shibuya, Shibuya-ku, Tokyo',
    lat: 35.6596,
    lng: 139.7024,
    hours: '10:00–22:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'electronics',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },

  // === TOKYO: SHINJUKU ===
  {
    id: 'br-matsukiyo-shinjuku',
    storeId: 'matsumoto-kiyoshi',
    chainNameEn: 'Matsumoto Kiyoshi',
    chainNameJa: 'マツモトキヨシ',
    branchNameEn: 'Shinjuku San-chome',
    branchNameJa: '新宿三丁目店',
    city: 'Tokyo',
    area: 'Shinjuku',
    addressEn: '3-17-3 Shinjuku, Shinjuku-ku, Tokyo',
    lat: 35.6914,
    lng: 139.7036,
    hours: '09:30–22:30',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
  {
    id: 'br-donki-shinjuku',
    storeId: 'don-quijote',
    chainNameEn: 'Don Quijote',
    chainNameJa: 'ドン・キホーテ',
    branchNameEn: 'Shinjuku Kabukicho (24H)',
    branchNameJa: '新宿歌舞伎町店',
    city: 'Tokyo',
    area: 'Shinjuku',
    addressEn: '1-16-5 Kabukicho, Shinjuku-ku, Tokyo',
    lat: 35.6939,
    lng: 139.7014,
    hours: 'Open 24 Hours',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'discount',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
  {
    id: 'br-cocokara-shinjuku',
    storeId: 'cocokara-fine',
    chainNameEn: 'Cocokara Fine',
    chainNameJa: 'ココカラファイン',
    branchNameEn: 'Shinjuku East Flagship',
    branchNameJa: '新宿東口店',
    city: 'Tokyo',
    area: 'Shinjuku',
    addressEn: '3-26-14 Shinjuku, Shinjuku-ku, Tokyo',
    lat: 35.6911,
    lng: 139.7018,
    hours: '10:00–22:30',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },
  {
    id: 'br-alpen-shinjuku',
    storeId: 'alpen-sports',
    chainNameEn: 'Alpen TOKYO',
    chainNameJa: 'アルペン東京',
    branchNameEn: 'Shinjuku East Unika Bldg',
    branchNameJa: '新宿東口店',
    city: 'Tokyo',
    area: 'Shinjuku',
    addressEn: '3-23-7 Shinjuku, Shinjuku-ku, Tokyo',
    lat: 35.6932,
    lng: 139.7008,
    hours: '10:00–22:00',
    taxFree: true,
    pharmacistOnDuty: false,
    storeCategory: 'department',
    carriedCategories: ['daily', 'beverages'],
  },

  // === TOKYO: AKIHABARA & TOKYO STATION ===
  {
    id: 'br-laox-akihabara',
    storeId: 'laox',
    chainNameEn: 'LAOX Duty-Free',
    chainNameJa: 'ラオックス',
    branchNameEn: 'Akihabara Main Souvenir & Drug Store',
    branchNameJa: '秋葉原本店',
    city: 'Tokyo',
    area: 'Akihabara',
    addressEn: '1-2-9 Sotokanda, Chiyoda-ku, Tokyo',
    lat: 35.6987,
    lng: 139.7712,
    hours: '10:00–20:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'department',
    carriedCategories: ['snacks', 'cosmetics', 'medicine', 'daily'],
  },
  {
    id: 'br-edion-akihabara',
    storeId: 'edion',
    chainNameEn: 'EDION',
    chainNameJa: 'エディオン',
    branchNameEn: 'AKIBA Store',
    branchNameJa: 'AKIBA店',
    city: 'Tokyo',
    area: 'Akihabara',
    addressEn: '1-2-9 Sotokanda, Chiyoda-ku, Tokyo',
    lat: 35.6982,
    lng: 139.7709,
    hours: '09:30–19:30',
    taxFree: true,
    pharmacistOnDuty: false,
    storeCategory: 'electronics',
    carriedCategories: ['daily', 'cosmetics', 'snacks'],
  },
  {
    id: 'br-tokyo-station-omiyage',
    storeId: 'laox',
    chainNameEn: 'Tokyo Gift Palette (Tokyo Station)',
    chainNameJa: '東京ギフトパレット（東京駅）',
    branchNameEn: 'Yaesu North Gate — Tokyo Banana & Shiroi Koibito',
    branchNameJa: '八重洲北口',
    city: 'Tokyo',
    area: 'Tokyo Station',
    addressEn: '1-9-1 Marunouchi, Chiyoda-ku, Tokyo',
    lat: 35.6815,
    lng: 139.7681,
    hours: '09:30–20:30',
    taxFree: true,
    pharmacistOnDuty: false,
    storeCategory: 'souvenir',
    carriedCategories: ['snacks', 'beverages'],
  },

  // === OSAKA: DOTONBORI & NAMBA ===
  {
    id: 'br-donki-dotonbori',
    storeId: 'don-quijote',
    chainNameEn: 'Don Quijote',
    chainNameJa: 'ドン・キホーテ',
    branchNameEn: 'Dotonbori Ferris Wheel Store',
    branchNameJa: '道頓堀店',
    city: 'Osaka',
    area: 'Dotonbori',
    addressEn: '7-13 Soemoncho, Chuo-ku, Osaka',
    lat: 34.6691,
    lng: 135.5029,
    hours: 'Open 24 Hours',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'discount',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
  {
    id: 'br-tsuruha-dotonbori',
    storeId: 'tsuruha-drug',
    chainNameEn: 'Tsuruha Drug',
    chainNameJa: 'ツルハドラッグ',
    branchNameEn: 'Dotonbori Central Pharmacy',
    branchNameJa: '道頓堀中央店',
    city: 'Osaka',
    area: 'Dotonbori',
    addressEn: '1-7-21 Dotonbori, Chuo-ku, Osaka',
    lat: 34.6686,
    lng: 135.5021,
    hours: '09:00–23:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },
  {
    id: 'br-matsukiyo-shinsaibashi',
    storeId: 'matsumoto-kiyoshi',
    chainNameEn: 'Matsumoto Kiyoshi',
    chainNameJa: 'マツモトキヨシ',
    branchNameEn: 'Shinsaibashi South',
    branchNameJa: '心斎橋南店',
    city: 'Osaka',
    area: 'Shinsaibashi',
    addressEn: '2-5-5 Shinsaibashisuji, Chuo-ku, Osaka',
    lat: 34.6708,
    lng: 135.5011,
    hours: '10:00–22:30',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },
  {
    id: 'br-edion-namba',
    storeId: 'edion',
    chainNameEn: 'EDION',
    chainNameJa: 'エディオン',
    branchNameEn: 'Namba Main Flagship',
    branchNameJa: 'なんば本店',
    city: 'Osaka',
    area: 'Namba',
    addressEn: '3-2-18 Namba, Chuo-ku, Osaka',
    lat: 34.6657,
    lng: 135.5015,
    hours: '10:00–21:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'electronics',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },

  // === KYOTO ===
  {
    id: 'br-sundrug-kyoto',
    storeId: 'sundrug',
    chainNameEn: 'Sundrug',
    chainNameJa: 'サンドラッグ',
    branchNameEn: 'Kyoto Shinkyogoku',
    branchNameJa: '新京極店',
    city: 'Kyoto',
    area: 'Kawaramachi',
    addressEn: '549 Nakanocho, Nakagyo-ku, Kyoto',
    lat: 35.0046,
    lng: 135.7671,
    hours: '10:00–22:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },
  {
    id: 'br-donki-kyoto',
    storeId: 'don-quijote',
    chainNameEn: 'Don Quijote',
    chainNameJa: 'ドン・キホーテ',
    branchNameEn: 'Kyoto Shijo Kawaramachi',
    branchNameJa: '京都四条河原町店',
    city: 'Kyoto',
    area: 'Kawaramachi',
    addressEn: '321 Shiogamacho, Nakagyo-ku, Kyoto',
    lat: 35.0042,
    lng: 135.7694,
    hours: '10:00–02:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'discount',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },

  // === SAPPORO (HOKKAIDO) ===
  {
    id: 'br-satudora-sapporo',
    storeId: 'satudora',
    chainNameEn: 'SATUDORA (Sapporo Drug)',
    chainNameJa: 'サツドラ',
    branchNameEn: 'Tanukikoji 5-chome Tax-Free Flagship',
    branchNameJa: '狸小路5丁目店',
    city: 'Sapporo',
    area: 'Tanukikoji',
    addressEn: 'Minami 3-jo Nishi 5, Chuo-ku, Sapporo',
    lat: 43.0568,
    lng: 141.3519,
    hours: '10:00–23:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
  {
    id: 'br-tsuruha-sapporo',
    storeId: 'tsuruha-drug',
    chainNameEn: 'Tsuruha Drug',
    chainNameJa: 'ツルハドラッグ',
    branchNameEn: 'Sapporo Tanukikoji 4',
    branchNameJa: '狸小路4丁目店',
    city: 'Sapporo',
    area: 'Tanukikoji',
    addressEn: 'Minami 2-jo Nishi 4, Chuo-ku, Sapporo',
    lat: 43.0574,
    lng: 141.3533,
    hours: '09:00–22:00',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'drugstore',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'daily'],
  },
  {
    id: 'br-donki-sapporo',
    storeId: 'don-quijote',
    chainNameEn: 'MEGA Don Quijote',
    chainNameJa: 'MEGAドン・キホーテ',
    branchNameEn: 'Sapporo Tanukikoji Main (24H)',
    branchNameJa: '札幌狸小路本店',
    city: 'Sapporo',
    area: 'Tanukikoji',
    addressEn: 'Minami 3-jo Nishi 4-12-1, Chuo-ku, Sapporo',
    lat: 43.0569,
    lng: 141.3535,
    hours: 'Open 24 Hours',
    taxFree: true,
    pharmacistOnDuty: true,
    storeCategory: 'discount',
    carriedCategories: ['medicine', 'cosmetics', 'snacks', 'beverages', 'daily'],
  },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isInJapanBounds(lat: number, lng: number): boolean {
  return lat >= 24 && lat <= 46 && lng >= 122 && lng <= 146;
}

export function findNearbyStoresForProduct(options: {
  lat?: number;
  lng?: number;
  cityKey?: string;
  product?: Product | null;
  limit?: number;
}): {
  referenceArea: string;
  usingLiveJapanGps: boolean;
  outsideJapanNotice: boolean;
  stores: StoreBranch[];
} {
  const { lat, lng, cityKey, product, limit = 6 } = options;

  let refLat = JAPAN_CITY_CENTERS.shibuya.lat;
  let refLng = JAPAN_CITY_CENTERS.shibuya.lng;
  let referenceArea = JAPAN_CITY_CENTERS.shibuya.nameEn;
  let usingLiveJapanGps = false;
  let outsideJapanNotice = false;

  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    if (isInJapanBounds(lat, lng)) {
      refLat = lat;
      refLng = lng;
      referenceArea = 'Your Current GPS Location in Japan';
      usingLiveJapanGps = true;
    } else {
      outsideJapanNotice = true;
      const fallbackCity = JAPAN_CITY_CENTERS[cityKey || 'shibuya'] || JAPAN_CITY_CENTERS.shibuya;
      refLat = fallbackCity.lat;
      refLng = fallbackCity.lng;
      referenceArea = fallbackCity.nameEn;
    }
  } else if (cityKey && JAPAN_CITY_CENTERS[cityKey]) {
    refLat = JAPAN_CITY_CENTERS[cityKey].lat;
    refLng = JAPAN_CITY_CENTERS[cityKey].lng;
    referenceArea = JAPAN_CITY_CENTERS[cityKey].nameEn;
  }

  let candidates = RAW_BRANCHES;
  if (product) {
    const matched = RAW_BRANCHES.filter(
      (b) =>
        product.applicableStoreIds.includes(b.storeId) ||
        b.carriedCategories.includes(product.category)
    );
    if (matched.length > 0) candidates = matched;
  }

  const enriched: StoreBranch[] = candidates
    .map((b) => {
      const dist = haversineKm(refLat, refLng, b.lat, b.lng);
      const walkMin = Math.max(1, Math.round((dist * 1000) / 78));
      const mapsQuery = encodeURIComponent(`${b.chainNameEn} ${b.branchNameEn} ${b.addressEn}`);
      return {
        ...b,
        distanceKm: Number(dist.toFixed(2)),
        walkMinutes: walkMin,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`,
      };
    })
    .sort((a, b) => {
      // Strongly prefer branches carrying the exact applicableStoreIds + closest distance
      const aDirect = product?.applicableStoreIds.includes(a.storeId) ? 0 : 1;
      const bDirect = product?.applicableStoreIds.includes(b.storeId) ? 0 : 1;
      // For OTC medicine, boost pharmacist-on-duty stores within 2km
      const aPharm = product?.isOtcMedicine && a.pharmacistOnDuty ? -0.15 : 0;
      const bPharm = product?.isOtcMedicine && b.pharmacistOnDuty ? -0.15 : 0;
      return (a.distanceKm || 0) + aDirect * 1.2 + aPharm - ((b.distanceKm || 0) + bDirect * 1.2 + bPharm);
    })
    .slice(0, limit);

  return {
    referenceArea,
    usingLiveJapanGps,
    outsideJapanNotice,
    stores: enriched,
  };
}
