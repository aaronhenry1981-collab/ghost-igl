import { CURRENT_R6_SEASON } from '../data/r6-season.js'

const current = CURRENT_R6_SEASON

// Ubisoft's official Battle Pass window does not establish the next launch date.
export const LIVE_SEASON = Object.freeze({
  code: current.season,
  name: current.name,
  startedOnLabel: 'December 1, 2026',
  battlePassEndsOn: '2027-03-01',
  battlePassEndsOnLabel: 'March 1, 2027',
  battlePassWindowLabel: 'December 1, 2026 – March 1, 2027',
  latestPatch: current.code,
  latestPatchOnLabel: current.patchDateLabel,
  verifiedOn: current.verifiedOn,
  verifiedOnLabel: new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long', timeZone: 'UTC',
  }).format(new Date(current.verifiedOn + 'T00:00:00Z')),
  seasonUrl: current.seasonUrl,
  battlePassUrl: 'https://www.ubisoft.com/en-us/game/rainbow-six/siege/shop/battlepass',
  latestPatchUrl: current.patchNotesUrl,
  newsUrl: 'https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates',
  highlights: Object.freeze([
    { title: 'Doc', text: 'The E-Heal Monitor lets Doc heal or revive one teammate remotely.' },
    { title: 'Ranked', text: 'Solo/Duo and Flex track ranks separately. Ranked opens at Clearance Level 30.' },
    { title: 'Bank', text: 'The update adds cover and a quicker entry near Alley Access.' },
    { title: 'MBZ-19', text: 'Jäger, Thunderbird and Warden can equip the new submachine gun.' },
  ]),
})

export const NEXT_SEASON = Object.freeze({
  code: 'Y12S1',
  launchAt: null,
})

export const SEASON_LABEL = `${LIVE_SEASON.code} · ${LIVE_SEASON.name}`
export const NEXT_SEASON_LABEL = NEXT_SEASON.code

// The "live" claim stops at the start (UTC) of the Battle Pass end date, so
// it can't outlive the season whatever time the switchover happens that day.
export function liveClaimEndsAt(live = LIVE_SEASON) {
  return Date.parse(`${live.battlePassEndsOn}T00:00:00Z`)
}

// 'countdown' when Ubisoft has announced the next launch and it is still
// ahead; 'live' when no date is announced and the live season's window is
// still open; 'hidden' otherwise.
export function seasonStatus(now = Date.now(), live = LIVE_SEASON, next = NEXT_SEASON) {
  if (next.launchAt) {
    const totalMs = Date.parse(next.launchAt) - now
    if (!(totalMs > 0)) return { state: 'hidden', totalMs: 0 }
    return {
      state: 'countdown',
      totalMs,
      days: Math.floor(totalMs / 86_400_000),
      hours: Math.floor((totalMs % 86_400_000) / 3_600_000),
      minutes: Math.floor((totalMs % 3_600_000) / 60_000),
    }
  }
  const claimEndsAt = liveClaimEndsAt(live)
  if (!(now < claimEndsAt)) return { state: 'hidden', totalMs: 0 }
  return { state: 'live', totalMs: claimEndsAt - now }
}
