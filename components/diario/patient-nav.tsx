'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Flame,
  Target,
  BarChart3,
  History,
  Trophy,
  User,
  LogOut,
  Calendar,
  MessageSquare,
  Sparkles,
} from 'lucide-react'
import clsx from 'clsx'
import { NavigationPending } from './navigation-pending'

// Preload read-only dashboards in full. Hoje and Metas retain the default
// loading-shell prefetch because their meal setup currently runs on first visit.
function dashboardPrefetch(href: string) {
  return ['/paciente/historico', '/paciente/analise', '/paciente/jornada'].includes(href) ? true : null
}

interface PatientNavProps {
  patientName: string
  levelInfo: {
    level: number
    title?: string
    currentLevelXp: number
    nextLevelXpRequirement: number
    progressPercent: number
    totalXp: number
  }
  streak: number
  hasGoals: boolean
}

export function PatientNav({ patientName, levelInfo, streak, hasGoals }: PatientNavProps) {
  const pathname = usePathname()

  const navItems = [
    { label: 'Hoje', href: '/paciente', icon: Calendar, exact: true },
    { label: 'Metas', href: '/paciente/metas', icon: Target },
    { label: 'Histórico', href: '/paciente/historico', icon: History },
    { label: 'Análise', href: '/paciente/analise', icon: BarChart3 },
    { label: 'Jornada', href: '/paciente/jornada', icon: Trophy },
  ]

  const secondaryItems = [
    { label: 'Feedback Semanal', href: '/paciente/feedback', icon: MessageSquare },
    { label: 'Meu Perfil', href: '/paciente/perfil', icon: User },
  ]

  return (
    <>
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 border-r border-slate-800 text-slate-200 min-h-screen p-5 shrink-0 fixed left-0 top-0 bottom-0 z-30">
        {/* Brand */}
        <div className="flex items-center gap-3 pb-6 border-b border-slate-800">
          <img src="/brand/invictus-symbol.png" alt="Invictus Igor Menezes" className="w-10 h-10 rounded-xl object-cover shadow-lg shadow-slate-950/20" />
          <div>
            <h1 className="font-bold text-white tracking-wide leading-none">INVICTUS</h1>
            <p className="text-xs text-amber-400 font-semibold tracking-wider uppercase mt-1">Diário de Hábitos</p>
          </div>
        </div>

        {/* User Warrior Card */}
        <div className="my-5 p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/60 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
              Nível {levelInfo.level}
            </span>
            {streak > 0 && (
              <span className="flex items-center gap-1 text-xs font-bold text-orange-400 bg-orange-950/60 border border-orange-500/30 px-2 py-0.5 rounded-full">
                <Flame size={12} className="fill-orange-400 text-orange-400" />
                {streak}d
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-white truncate mb-2">{patientName}</p>
          
          {/* XP Progress Bar */}
          <div className="w-full bg-slate-700/60 h-2 rounded-full overflow-hidden mb-1">
            <div
              className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 font-medium">
            <span>{levelInfo.currentLevelXp} XP</span>
            <span>{levelInfo.nextLevelXpRequirement} XP</span>
          </div>
        </div>

        {/* Primary Navigation */}
        <div className="space-y-1 flex-1">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 px-3 mb-2">Diário Invictus</p>
          {navItems.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={dashboardPrefetch(item.href)}
                aria-current={isActive ? 'page' : undefined}
                className={clsx(
                  'relative flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors duration-150',
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                )}
              >
                <NavigationPending />
                <Icon size={18} className={clsx(isActive ? 'text-slate-950' : 'text-slate-400')} />
                <span>{item.label}</span>
                {item.href === '/paciente/metas' && !hasGoals && (
                  <span className="ml-auto w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </Link>
            )
          })}

          <div className="pt-6 pb-2">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 px-3 mb-2">Clínica & Perfil</p>
            {secondaryItems.map((item) => {
              const isActive = pathname.startsWith(item.href)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={clsx(
                    'relative flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors duration-150',
                    isActive
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  )}
                >
                  <NavigationPending />
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Logout */}
        <div className="pt-4 border-t border-slate-800">
          <form action="/auth/logout" method="POST">
            <button
              type="submit"
              className="w-full flex items-center gap-3 px-3 py-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 rounded-xl text-sm font-medium transition-colors cursor-pointer"
            >
              <LogOut size={16} />
              <span>Sair da Conta</span>
            </button>
          </form>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/brand/invictus-symbol.png" alt="Invictus Igor Menezes" className="w-8 h-8 rounded-lg object-cover" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-sm">INVICTUS</span>
              <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-1.5 py-0.2 rounded">
                Nv. {levelInfo.level}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate max-w-[140px]">{patientName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {streak > 0 && (
            <div className="flex items-center gap-1 text-xs font-bold text-orange-400 bg-orange-950/60 border border-orange-500/30 px-2 py-1 rounded-full">
              <Flame size={13} className="fill-orange-400" />
              <span>{streak}d</span>
            </div>
          )}
          <Link
            href="/paciente/metas"
            aria-current={pathname === '/paciente/metas' ? 'page' : undefined}
            aria-label="Metas"
            className={clsx(
              'relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors',
              pathname === '/paciente/metas' && 'bg-slate-800 text-amber-400'
            )}
            title="Metas"
          >
            <NavigationPending />
            <Target size={18} />
          </Link>
          <Link
            href="/paciente/perfil"
            aria-current={pathname === '/paciente/perfil' ? 'page' : undefined}
            aria-label="Meu Perfil"
            className={clsx(
              'relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors',
              pathname === '/paciente/perfil' && 'bg-slate-800 text-amber-400'
            )}
            title="Meu Perfil"
          >
            <NavigationPending />
            <User size={18} />
          </Link>
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 z-40 px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {[...navItems.filter(i => i.href !== '/paciente/metas'), secondaryItems[0]].map((item) => {
            const isActive = item.href === '/paciente' ? pathname === item.href : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={dashboardPrefetch(item.href)}
                aria-current={isActive ? 'page' : undefined}
                className={clsx(
                  'relative flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-colors duration-150',
                  isActive
                    ? 'text-amber-400 font-bold bg-amber-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                )}
              >
                <NavigationPending />
                <Icon size={19} className={clsx(isActive ? 'text-amber-400 stroke-[2.5]' : 'text-slate-400')} />
                <span className="text-[10px] mt-1">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
