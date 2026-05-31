import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Truck,
  Bot,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/brand/Logo'
import { NetworkBackground } from '@/components/brand/NetworkBackground'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/inventory', label: 'Inventory', icon: Package },
  { path: '/suppliers', label: 'Suppliers', icon: Truck },
  { path: '/agents', label: 'AI Agents', icon: Bot },
  { path: '/reports', label: 'Reports', icon: FileText },
  { path: '/settings', label: 'Settings', icon: Settings },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const NavContent = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      <div className={cn('flex items-center px-4 py-5', collapsed && !mobile ? 'justify-center px-2' : 'justify-between')}>
        <Logo size="md" showText={!collapsed || mobile} collapsed={collapsed && !mobile} />
        {!mobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden rounded-lg p-1.5 text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-muted)]/50 hover:text-[var(--color-foreground)] lg:flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 px-2">
        {navItems.map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path
          return (
            <Link
              key={path}
              to={path}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? label : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                collapsed && !mobile && 'justify-center px-2',
                isActive
                  ? 'nav-active bg-[#22C55E]/10 text-[var(--color-primary)] glow-green-sm'
                  : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-surface)] hover:text-[var(--color-foreground)]',
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', isActive && 'text-[var(--color-primary)]')} />
              {(!collapsed || mobile) && <span>{label}</span>}
              {isActive && (
                <span className="absolute right-2 h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] shadow-[0_0_6px_#22C55E] lg:hidden" />
              )}
            </Link>
          )
        })}
      </nav>

      <div className={cn('border-t border-[var(--color-border)] p-3', collapsed && !mobile && 'px-2')}>
        {(!collapsed || mobile) && (
          <div className="mb-3 truncate px-1 text-xs text-[var(--color-muted-foreground)]">
            {user?.email}
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          className={cn('w-full border-[var(--color-border)]', collapsed && !mobile && 'px-0')}
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          {(!collapsed || mobile) && <span>Sign Out</span>}
        </Button>
      </div>
    </>
  )

  return (
    <div className="flex min-h-screen bg-[var(--color-background)]">
      <aside
        className={cn(
          'hidden flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-all duration-300 lg:flex',
          collapsed ? 'w-[68px]' : 'w-64',
        )}
      >
        <NavContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-72 flex-col bg-[var(--color-surface)] shadow-2xl">
            <button
              className="absolute right-4 top-5 rounded-lg p-1 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
              onClick={() => setMobileOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent mobile />
          </aside>
        </div>
      )}

      <div className="relative flex flex-1 flex-col">
        <NetworkBackground nodeCount={25} opacity={0.2} className="fixed inset-0" />
        <header className="relative z-10 flex h-14 items-center border-b border-[var(--color-border)] bg-[var(--color-background)]/80 px-4 backdrop-blur-md lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-1.5 hover:bg-[var(--color-surface)]">
            <Menu className="h-5 w-5" />
          </button>
          <Logo size="sm" className="ml-3" />
        </header>
        <main className="relative z-10 flex-1 overflow-auto p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
