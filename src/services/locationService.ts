import { Platform } from 'react-native';
import * as Location from 'expo-location';

export interface UserLocationState {
  status: 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';
  lat: number | null;
  lng: number | null;
  selectedCityKey: string;
  errorMessage?: string | null;
}

export const JAPAN_CITIES = [
  { id: 'shibuya', label: 'Tokyo · Shibuya', ja: '渋谷' },
  { id: 'shinjuku', label: 'Tokyo · Shinjuku', ja: '新宿' },
  { id: 'akihabara', label: 'Tokyo · Akihabara', ja: '秋葉原' },
  { id: 'osaka', label: 'Osaka · Dotonbori', ja: '道頓堀' },
  { id: 'kyoto', label: 'Kyoto · Kawaramachi', ja: '京都' },
  { id: 'sapporo', label: 'Sapporo · Tanukikoji', ja: '札幌' },
];

export async function requestUserGpsLocation(): Promise<{
  granted: boolean;
  lat?: number;
  lng?: number;
  error?: string;
}> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return {
        granted: false,
        error: 'Browser geolocation is unavailable — choose your Japan city below to see nearby stores.',
      };
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            granted: true,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => {
          if (err.code === 1) {
            resolve({
              granted: false,
              error: 'Location permission was declined. You can allow it anytime or pick a Japan area below.',
            });
          } else {
            resolve({
              granted: false,
              error: 'Could not lock GPS signal right now. Showing stores for your selected Japan area.',
            });
          }
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
      );
    });
  }

  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        granted: false,
        error: 'Location permission denied. Pick a Japan city below to see stores carrying this product.',
      };
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      granted: true,
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
    };
  } catch {
    return {
      granted: false,
      error: 'Could not retrieve device GPS right now. Pick a Japan city below instead.',
    };
  }
}
