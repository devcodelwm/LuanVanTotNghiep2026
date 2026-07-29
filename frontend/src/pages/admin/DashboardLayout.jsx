import Header from '../../components/Header';
import Footer from '../../components/Footer';

const navItems = [
  { key: 'users', icon: 'group', label: 'Quản lý thành viên' },
  { key: 'stats', icon: 'bar_chart', label: 'Báo cáo & Thống kê' }
];

const DashboardLayout = ({
  activeTab,
  isSidebarOpen,
  onOpenSidebar,
  onCloseSidebar,
  onTabSwitch,
  onAddUser,
  showAddUserAction,
  children
}) => {
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <Header />

      <div className="flex min-h-screen overflow-hidden pt-[84px]">
        <aside className={`fixed inset-y-0 left-0 z-[110] flex w-64 shrink-0 flex-col border-r border-outline-variant/30 bg-surface-container-lowest transition-transform duration-300 md:static ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
          <div className="flex items-center gap-3 border-b border-outline-variant/30 p-6">
            <span className="material-symbols-outlined text-[32px] text-primary">admin_panel_settings</span>
            <div className="text-left">
              <h3 className="text-sm font-extrabold leading-tight text-on-surface">Homer Admin</h3>
              <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-on-surface-variant/70">Trang Quản trị viên</p>
            </div>
          </div>

          <div className="flex flex-grow select-none flex-col gap-1 overflow-y-auto py-4 font-semibold">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onTabSwitch?.(item.key)}
                className={`flex items-center gap-3 border-l-4 px-6 py-3.5 text-left text-xs transition-all ${activeTab === item.key ? 'border-primary bg-primary/5 font-extrabold text-primary' : 'border-transparent text-on-surface-variant hover:bg-surface-container-low/50 hover:text-on-surface'}`}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </aside>

        {isSidebarOpen ? <div onClick={onCloseSidebar} className="fixed inset-0 z-[100] bg-black/50 md:hidden" /> : null}

        <div className="flex flex-grow flex-col overflow-hidden bg-surface/30 text-left">
          <div className="flex shrink-0 select-none items-center justify-between border-b border-outline-variant/30 bg-surface-container-lowest px-8 py-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenSidebar}
                className="flex items-center justify-center rounded-lg p-1 text-on-surface hover:bg-surface-container md:hidden"
              >
                <span className="material-symbols-outlined">menu</span>
              </button>
              <h2 className="text-lg font-extrabold text-on-surface">
                {activeTab === 'users' ? 'Quản lý tài khoản người dùng' : 'Báo cáo & Thống kê doanh thu'}
              </h2>
            </div>

            {showAddUserAction ? (
              <button
                type="button"
                onClick={onAddUser}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-on-primary shadow-sm shadow-primary/20 transition-opacity hover:opacity-90"
              >
                <span className="material-symbols-outlined text-sm font-bold">person_add</span>
                Thêm thành viên
              </button>
            ) : null}
          </div>

          <main className="flex-grow overflow-y-auto p-8">{children}</main>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default DashboardLayout;
