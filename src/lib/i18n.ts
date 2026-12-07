import type { Church, Locale } from '@/types/church';

export interface CityPreset {
  id: string;
  lat: number;
  lon: number;
  label: Record<Locale, string>;
}

export const BELARUS_CITY_PRESETS: CityPreset[] = [
  { id: 'minsk', lat: 53.9006, lon: 27.559, label: { ru: 'Минск', en: 'Minsk' } },
  { id: 'brest', lat: 52.0976, lon: 23.7341, label: { ru: 'Брест', en: 'Brest' } },
  { id: 'grodno', lat: 53.6694, lon: 23.8131, label: { ru: 'Гродно', en: 'Grodno' } },
  { id: 'gomel', lat: 52.4345, lon: 30.9754, label: { ru: 'Гомель', en: 'Gomel' } },
  { id: 'vitebsk', lat: 55.1904, lon: 30.2049, label: { ru: 'Витебск', en: 'Vitebsk' } },
  { id: 'mogilev', lat: 53.9007, lon: 30.3313, label: { ru: 'Могилёв', en: 'Mogilev' } },
];

export const SEARCH_RADII_KM = [15, 50, 150] as const;

export const translations = {
  ru: {
    appName: 'GeoHoly',
    appSubtitle: 'Поиск ближайшей баптистской церкви в Беларуси',
    useMyLocation: 'Моё местоположение',
    locating: 'Определяем координаты...',
    searchPlaceholder: 'Введите город или адрес в Беларуси...',
    searchButton: 'Найти',
    searchingAddress: 'Поиск...',
    radiusLabel: 'Радиус поиска',
    km: 'км',
    m: 'м',
    nearestBadge: 'Ближайшая к вам',
    otherChurches: 'Другие церкви рядом',
    foundCount: 'Найдено церквей',
    noChurchesTitle: 'В выбранном радиусе церкви не найдены',
    noChurchesHint: 'Попробуйте увеличить радиус поиска до 50 или 150 км, либо выберите другой город.',
    expandRadius: 'Искать в радиусе 150 км',
    routeGoogle: 'Google Карты',
    routeYandex: 'Яндекс Карты',
    routeOsm: 'OSM',
    routeLabel: 'Построить маршрут',
    serviceTimes: 'Время служений',
    phone: 'Телефон',
    website: 'Сайт',
    addressFallback: 'Адрес не указан',
    youAreHere: 'Вы здесь',
    loadingChurches: 'Ищем баптистские церкви поблизости...',
    geoDenied: 'Доступ к геолокации запрещён. Введите город или адрес вручную или выберите город ниже.',
    geoInsecureContext: 'На телефоне GPS-геолокация работает только по HTTPS. Выберите город ниже или введите адрес вручную.',
    geoUnavailable: 'Не удалось определить местоположение. Введите город вручную.',
    geoUnsupported: 'Ваш браузер не поддерживает геолокацию.',
    fetchError: 'Не удалось загрузить данные о церквях. Попробуйте ещё раз.',
    geocodeEmpty: 'Адрес в Беларуси не найден. Попробуйте указать только город.',
    retry: 'Повторить',
    quickCities: 'Города Беларуси:',
    osmAttribution: 'GeoHoly • Справочник баптистских церквей Беларуси',
    defaultChurchName: 'Баптистская церковь',
    selectedLocation: 'Точка поиска',
  },
  en: {
    appName: 'GeoHoly',
    appSubtitle: 'Find the nearest Baptist church in Belarus',
    useMyLocation: 'Use my location',
    locating: 'Detecting location...',
    searchPlaceholder: 'Enter a city or address in Belarus...',
    searchButton: 'Search',
    searchingAddress: 'Searching...',
    radiusLabel: 'Search radius',
    km: 'km',
    m: 'm',
    nearestBadge: 'Nearest to you',
    otherChurches: 'Other nearby churches',
    foundCount: 'Churches found',
    noChurchesTitle: 'No churches found within this radius',
    noChurchesHint: 'Try expanding the search radius to 50 or 150 km, or choose another city.',
    expandRadius: 'Expand to 150 km',
    routeGoogle: 'Google Maps',
    routeYandex: 'Yandex Maps',
    routeOsm: 'OSM',
    routeLabel: 'Directions',
    serviceTimes: 'Service times',
    phone: 'Phone',
    website: 'Website',
    addressFallback: 'Address not listed',
    youAreHere: 'You are here',
    loadingChurches: 'Searching for nearby Baptist churches...',
    geoDenied: 'Location access was denied. Enter a city or address manually, or pick a city below.',
    geoInsecureContext: 'On mobile browsers, GPS geolocation requires HTTPS. Pick a city below or enter an address manually.',
    geoUnavailable: 'Unable to detect your location. Please enter a city manually.',
    geoUnsupported: 'Geolocation is not supported by your browser.',
    fetchError: 'Failed to load church data. Please try again.',
    geocodeEmpty: 'Location not found in Belarus. Try searching by city name.',
    retry: 'Retry',
    quickCities: 'Cities in Belarus:',
    osmAttribution: 'GeoHoly • Belarus Baptist Churches Directory',
    defaultChurchName: 'Baptist Church',
    selectedLocation: 'Search point',
  },
} as const;

export type TranslationDict = (typeof translations)[Locale];

export function getLocalizedChurchName(church: Church, locale: Locale): string {
  if (locale === 'en' && church.nameEn) {
    return church.nameEn;
  }
  return church.name;
}
