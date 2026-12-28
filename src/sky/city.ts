// The city in the browser's time zone, which is all the sign needs (feature 009, research R3): no
// question, no data and no request.

/** A zone without a city (`UTC`, `Etc/GMT+3`) gets the sky over Greenwich. */
export const NO_CITY = 'Greenwich'

const AREA = /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//

/** Old spellings, states and names the zones write in one word. */
const TODAY: Record<string, string> = {
  ACT: 'Canberra',
  Asmera: 'Asmara',
  Ashkhabad: 'Ashgabat',
  Calcutta: 'Kolkata',
  Chungking: 'Chongqing',
  ComodRivadavia: 'Comodoro Rivadavia',
  Dacca: 'Dhaka',
  DumontDUrville: 'Dumont d’Urville',
  Faeroe: 'Faroe',
  Godthab: 'Nuuk',
  Ho_Chi_Minh: 'Ho Chi Minh City',
  Katmandu: 'Kathmandu',
  Kiev: 'Kyiv',
  Knox_IN: 'Knox',
  LHI: 'Lord Howe',
  Macao: 'Macau',
  NSW: 'Sydney',
  North: 'Darwin',
  Ponape: 'Pohnpei',
  Queensland: 'Brisbane',
  Rangoon: 'Yangon',
  Saigon: 'Ho Chi Minh City',
  South: 'Adelaide',
  Tasmania: 'Hobart',
  Thimbu: 'Thimphu',
  Truk: 'Chuuk',
  Ujung_Pandang: 'Makassar',
  Ulan_Bator: 'Ulaanbaatar',
  Uzhgorod: 'Uzhhorod',
  Victoria: 'Melbourne',
  West: 'Perth',
  Yancowinna: 'Broken Hill',
  Zaporozhye: 'Zaporizhzhia',
}

export function cityOf(zone: string | undefined): string {
  if (!zone || !AREA.test(zone)) return NO_CITY
  const last = zone.slice(zone.lastIndexOf('/') + 1)
  return TODAY[last] ?? last.replaceAll('_', ' ')
}

/** The browser's zone; some privacy settings hide it or say UTC. */
export function deviceZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}
