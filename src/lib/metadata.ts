import { profile } from '../../content/index.ts'

/** "About · Diegox"; the home page is "Diegox · Diego Adrian Charca Flores" (contracts/routes.md). */
export function pageTitle(page?: string): string {
  return page ? `${page} · ${profile.nickname}` : `${profile.nickname} · ${profile.fullName}`
}
