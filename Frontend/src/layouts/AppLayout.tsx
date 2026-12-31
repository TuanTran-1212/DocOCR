import {
  NavLink,
  Outlet,
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  PanelLeftClose,
  PanelLeftOpen,
  ClipboardCheck,
  FolderOpen,
  LogOut,
  Menu,
  ScrollText,
  SlidersHorizontal,
  UploadCloud,
  Users,
  BarChart3,
  UserCircle,
  FileCheck2,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useReviewQueue } from '@/hooks/useDocuments';
import { ROLE_LABEL } from '@/constants/labels';
import { PageContainer } from '@/components/ui/PageContainer';

function SidebarLink({
  to,
  icon,
  children,
  badge,
}: {
  to: string;
  icon: ReactNode;
  children: ReactNode;
  badge?: number;
}) {
  const hasBadge = badge !== undefined && badge > 0;
  const tooltipLabel = typeof children === 'string' ? children : undefined;
  const [tooltip, setTooltip] = useState<{
    top: number;
    left: number;
  } | null>(null);

  // Đo vị trí mục đang hover: giữa theo chiều dọc, sát mép phải của sidebar
  const showTooltip = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const sidebarRight =
      element.closest('aside')?.getBoundingClientRect().right ?? rect.right;

    setTooltip({
      top: rect.top + rect.height / 2,
      left: sidebarRight,
    });
  };

  return (
    <NavLink
      to={to}
      onMouseEnter={(event) => showTooltip(event.currentTarget)}
      onMouseLeave={() => setTooltip(null)}
      onFocus={(event) => showTooltip(event.currentTarget)}
      onBlur={() => setTooltip(null)}
      className={({ isActive }) =>
        `relative mx-0.5 text-ink-muted my-px flex min-h-9 items-center gap-2.5 rounded-[0.4rem] px-3 py-2 text-sm no-underline transition-colors group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0 ${
          isActive
            ? 'bg-primary-soft text-primary font-semibold'
            : 'hover:bg-primary-soft/80 hover:text-primary font-medium'
        }`
      }
    >
      <span className="relative flex shrink-0">
        {icon}
        {hasBadge && (
          <span className="bg-st-pending-fg absolute -top-1 -right-1 hidden h-2 w-2 rounded-full group-data-[collapsed=true]:block" />
        )}
      </span>
      <span className="flex-1 truncate group-data-[collapsed=true]:sr-only">
        {children}
      </span>
      {hasBadge && (
        <span className="bg-st-pending-bg text-st-pending-fg rounded-full px-2 py-0.5 text-xs font-semibold group-data-[collapsed=true]:hidden">
          {badge}
        </span>
      )}

      {tooltipLabel && tooltip && (
        <span
          aria-hidden="true"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="bg-ink pointer-events-none fixed z-50 hidden -translate-y-1/2 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white shadow-lg group-data-[collapsed=true]:block"
        >
          {tooltipLabel}
        </span>
      )}
    </NavLink>
  );
}

function SidebarHeading({
  children,
  showName,
}: {
  children: ReactNode;
  showName: boolean;
}) {
  return (
    <>
      {/* đường kẻ thay cho chữ khi thu gọn */}
      {showName && (
        <hr className="border-line m-0 my-3 hidden border-t group-data-[collapsed=true]:block" />
      )}
      <h6 className="text-ink m-0 mt-5 mb-1 px-3 text-[11px] font-semibold tracking-[0.06em] uppercase group-data-[collapsed=true]:sr-only">
        {children}
      </h6>
    </>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const queue = useReviewQueue();
  const pendingReviewCount = queue.data?.length ?? 0;

  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileNavOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isMobileNavOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="bg-primary fixed inset-x-0 top-0 z-40 flex h-(--spacing-navbar) items-center justify-between gap-2 px-3 text-white shadow-sm sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMobileNavOpen((open) => !open)}
            aria-expanded={isMobileNavOpen}
            aria-controls="app-sidebar"
            aria-label={isMobileNavOpen ? 'Đóng menu' : 'Mở menu'}
            className="rounded p-1.5 text-white hover:bg-white/15 lg:hidden"
          >
            {isMobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link
            to="/documents"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex min-w-0 items-center gap-2 text-white no-underline"
          >
            <FileCheck2 size={33} className="shrink-0" />
            <div className="flex min-w-0 flex-col">
              <b className="truncate">Văn thư số</b>
              <small className="truncate">THÔNG MINH</small>
            </div>
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          <div className="hidden items-center gap-2 sm:flex">
            <UserCircle size={20} className="shrink-0" />
            <span className="max-w-40 truncate">{user?.fullName}</span>
            <span className="hidden rounded bg-white/15 px-2 py-0.5 text-xs lg:inline">
              {user ? ROLE_LABEL[user.role] : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Đăng xuất"
            className="flex items-center gap-1.5 rounded px-2 py-1 text-white hover:bg-white/15"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </header>

      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          onClick={() => setIsMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        data-collapsed={isCollapsed && !isMobileNavOpen}
        className={`group w-sidebar fixed top-(--spacing-navbar) bottom-0 left-0 z-40 transition-[width,transform] duration-300 data-[collapsed=true]:w-(--spacing-sidebar-collapsed) ${
          isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Button sidebar */}
        <button
          type="button"
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          aria-expanded={!isCollapsed}
          aria-controls="app-sidebar"
          aria-label={isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
          className="border-line text-ink-muted hover:text-primary absolute top-31 -right-3 z-10 hidden h-6 w-6 items-center justify-center rounded-full border bg-white shadow-sm transition-colors lg:flex"
        >
          {isCollapsed ? (
            <PanelLeftOpen size={14} />
          ) : (
            <PanelLeftClose size={14} />
          )}
        </button>

        {/* Vùng cuộn */}
        <div className="border-line bg-sidebar h-full overflow-x-hidden overflow-y-auto border-r px-2 py-3">
          <nav
            aria-label="Điều hướng chính"
            onClick={() => setIsMobileNavOpen(false)}
          >
            <SidebarLink to="/documents" icon={<FolderOpen size={18} />}>
              Kho văn bản
            </SidebarLink>
            <SidebarLink to="/upload" icon={<UploadCloud size={18} />}>
              Tải lên
            </SidebarLink>
            <SidebarLink
              to="/review"
              icon={<ClipboardCheck size={18} />}
              badge={pendingReviewCount}
            >
              Chờ rà soát
            </SidebarLink>

            {user?.role === 'Admin' && (
              <>
                <SidebarHeading showName={true}>Quản trị</SidebarHeading>
                <SidebarLink to="/admin/users" icon={<Users size={18} />}>
                  Người dùng
                </SidebarLink>
                <SidebarLink
                  to="/admin/rules"
                  icon={<SlidersHorizontal size={18} />}
                >
                  Quy tắc phân loại
                </SidebarLink>
                <SidebarLink
                  to="/admin/audit-logs"
                  icon={<ScrollText size={18} />}
                >
                  Nhật ký thao tác
                </SidebarLink>
                <SidebarLink to="/admin/stats" icon={<BarChart3 size={18} />}>
                  Thống kê
                </SidebarLink>
              </>
            )}
          </nav>
        </div>
      </aside>

      <main
        className={`mt-1 pt-(--spacing-navbar) transition-[margin] duration-300 ${
          isCollapsed
            ? 'lg:ml-(--spacing-sidebar-collapsed)'
            : 'lg:ml-sidebar'
        }`}
      >
        <PageContainer>
          <Outlet />
        </PageContainer>
      </main>
    </div>
  );
}
