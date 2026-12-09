import { useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Compass,
  Cpu,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { AuthViewMode, GamerProfile, NavSection } from '../types';

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: typeof Home;
  publicAccessible?: boolean;
}

export const MAIN_NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore Games', icon: Compass, publicAccessible: true },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy },
  { id: 'communities', label: 'Communities', icon: Users, publicAccessible: true },
  { id: 'leaderboards', label: 'Leaderboards', icon: ShieldCheck, publicAccessible: true },
  { id: 'find-players', label: 'Find Players', icon: UserPlus },
  { id: 'ai-lab', label: 'AI Lab', icon: Cpu },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenLanding: () => void;
  onOpenAuth: (mode: AuthViewMode) => void;
  onLogout: () => void;
  isAuthenticated: boolean;
  demoPreviewMode: boolean;
  profile: GamerProfile;
  unreadNotifications: number;
  unreadMessages: number;
  children: React.ReactNode;
}

export function AppShell({
  activeSection,
  onNavigate,
  onOpenLanding,
  onOpenAuth,
  onLogout,
  isAuthenticated,
  demoPreviewMode,
  profile,
  unreadNotifications,
  unreadMessages,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNavItems =
    isAuthenticated || demoPreviewMode
      ? MAIN_NAV_ITEMS
      : MAIN_NAV_ITEMS.filter((item) => item.publicAccessible);

  const activeItem =
    MAIN_NAV_ITEMS.find((item) => item.id === activeSection) ??
    (activeSection === 'admin'
      ? { id: 'admin' as NavSection, label: 'Admin Preview', icon: ShieldCheck }
      : MAIN_NAV_ITEMS[0]);

  const handleNavClick = (section: NavSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  const renderBadgeCount = (id: NavSection) => {
    if (!isAuthenticated && !demoPreviewMode) return null;
    if (id === 'notifications' && unreadNotifications > 0) {
      return (
        <span className="ml-auto font-mono text-xs tabular-nums text-[#22D3EE]">
          {unreadNotifications}
        </span>
      );
    }
    if (id === 'messages' && unreadMessages > 0) {
      return (
        <span className="ml-auto font-mono text-xs tabular-nums text-[#8B5CF6]">
          {unreadMessages}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F4F5F8] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Primary Sidebar"
        className={`hidden lg:flex flex-col shrink-0 border-r border-[#1C202E] bg-[#0C0E14] transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#1C202E]">
          <button
            type="button"
            onClick={() => handleNavClick(isAuthenticated || demoPreviewMode ? 'home' : 'explore')}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#22D3EE] rounded-md"
            aria-label="YourUniverse Home"
          >
            <BrandMark compact={collapsed} />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-2 rounded-lg text-[#9BA3B4] hover:text-[#F4F5F8] hover:bg-[#171B26] transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#7C3AED]/15 text-[#F4F5F8] border border-[#7C3AED]/40'
                    : 'text-[#A2AAB9] hover:text-[#F4F5F8] hover:bg-[#151824] border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#22D3EE]' : 'text-[#7F889B]'}`}
                  aria-hidden="true"
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && renderBadgeCount(item.id)}
              </button>
            );
          })}

          {!isAuthenticated && !demoPreviewMode && (
            <div className="pt-4 mt-4 border-t border-[#1C202E] space-y-1">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#E5E7EB] hover:bg-[#151824] transition-colors whitespace-nowrap"
              >
                <LogIn className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                {!collapsed && <span>Login</span>}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-[#7C3AED] text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>Sign Up</span>}
              </button>
            </div>
          )}
        </nav>

        <div className="border-t border-[#1C202E] p-3 space-y-1.5">
          {(isAuthenticated || demoPreviewMode) && (
            <button
              type="button"
              onClick={() => handleNavClick('admin')}
              aria-current={activeSection === 'admin' ? 'page' : undefined}
              title={collapsed ? 'Admin Preview' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                activeSection === 'admin'
                  ? 'bg-[#1A1E2C] text-[#F4F5F8] border border-[#2D3349]'
                  : 'text-[#8A93A6] hover:text-[#F4F5F8] hover:bg-[#151824] border border-transparent'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#8B5CF6]" aria-hidden="true" />
              {!collapsed && <span className="truncate">Admin Preview (Stage 8)</span>}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLanding}
            title={collapsed ? 'Landing Overview' : undefined}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#8A93A6] hover:text-[#F4F5F8] hover:bg-[#151824] transition-colors whitespace-nowrap"
          >
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">Landing Overview</span>}
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onLogout}
              title={collapsed ? 'Logout' : undefined}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#FCA5A5] hover:bg-[#23151A] transition-colors whitespace-nowrap"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">Logout</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#1C202E] bg-[#09090D]/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#232736] bg-[#11131B] text-[#E5E7EB] hover:bg-[#191C28]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="lg:hidden">
              <BrandMark />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm text-[#9BA3B4] min-w-0">
              <span>YourUniverse</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#F4F5F8] truncate">{activeItem.label}</span>
              {!isAuthenticated && demoPreviewMode && (
                <span className="ml-2 text-xs text-[#FBBF24]">· Demo UI Preview</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNavClick('notifications')}
                  aria-label={`Notifications (${unreadNotifications} unread)`}
                  className="relative p-2 rounded-lg border border-[#232736] bg-[#101219] text-[#B4BCCB] hover:text-[#F4F5F8] hover:bg-[#171A25] transition-colors"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('profile')}
                  className="flex items-center gap-2.5 rounded-lg border border-[#232736] bg-[#101219] px-2.5 py-1.5 hover:bg-[#171A25] transition-colors whitespace-nowrap"
                >
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-md object-cover bg-[#1A1D29]"
                    />
                  ) : (
                    <User className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline text-sm font-medium text-[#F4F5F8]">
                    @{profile.username}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#262B3D] bg-[#101219] px-3 py-1.5 text-xs font-medium text-[#E5E7EB] hover:bg-[#191D2A] transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="rounded-lg border border-[#262B3D] bg-[#101219] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[#F4F5F8] hover:bg-[#191D2A] transition-colors whitespace-nowrap"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="rounded-lg bg-[#7C3AED] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/75"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              className="relative z-10 w-72 max-w-[85vw] bg-[#0C0E14] border-r border-[#1E2230] flex flex-col h-full"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-[#1C202E]">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-[#9BA3B4] hover:text-white hover:bg-[#181C28]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#7C3AED]/15 text-[#F4F5F8] border border-[#7C3AED]/40'
                          : 'text-[#A2AAB9] hover:text-[#F4F5F8] hover:bg-[#151824] border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#22D3EE]' : 'text-[#7F889B]'}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                      {renderBadgeCount(item.id)}
                    </button>
                  );
                })}
              </nav>
              <div className="border-t border-[#1C202E] p-3 space-y-1.5">
                {!isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAuth('login');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#F4F5F8] hover:bg-[#151824]"
                    >
                      <LogIn className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAuth('signup');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-[#7C3AED] text-white"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Sign Up
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#FCA5A5] hover:bg-[#23151A]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLanding();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#9BA3B4] hover:text-white hover:bg-[#151824]"
                >
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  Landing Overview
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Scroll Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
