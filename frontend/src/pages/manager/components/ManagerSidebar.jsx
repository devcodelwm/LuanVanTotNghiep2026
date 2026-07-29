const managerTabs = [
  { id: 'rooms', icon: 'hotel', label: 'Quản lý căn Homestay' },
  { id: 'types', icon: 'category', label: 'Quản lý loại Homestay' },
  { id: 'holidays', icon: 'calendar_today', label: 'Quản lý ngày lễ' },
  { id: 'price_config', icon: 'payments', label: 'Cấu hình giá' },
  { id: 'approvals', icon: 'gavel', label: 'Duyệt đơn đặt căn' },
  { id: 'onsite_booking', icon: 'add_task', label: 'Đặt phòng tại chỗ' },
  { id: 'coupons', icon: 'sell', label: 'Quản lý mã giảm giá' },
  { id: 'reviews', icon: 'reviews', label: 'Quản lý đánh giá' }
];

const adminTabs = [
  { id: 'users', icon: 'group', label: 'Quản lý thành viên' },
  { id: 'stats', icon: 'bar_chart', label: 'Báo cáo & Thống kê' }
];

const ManagerSidebar = ({ activeTab, userRole, isOpen, onTabSwitch, onClose }) => {
  const itemClass = (tabId) => (
    `flex items-center gap-3 px-6 py-3.5 text-xs text-left border-l-4 transition-all ${
      activeTab === tabId
        ? 'text-primary border-primary bg-primary/5 font-extrabold'
        : 'text-on-surface-variant border-transparent hover:bg-surface-container-low/50 hover:text-on-surface'
    }`
  );

  return (
    <>
      <aside className={`w-64 border-r border-outline-variant/30 bg-surface-container-lowest flex flex-col shrink-0 z-[110] md:z-30 transition-transform duration-300 md:static fixed inset-y-0 left-0 ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-6 border-b border-outline-variant/30 flex items-center gap-3">
          <span className="material-symbols-outlined text-primary text-[32px]">{userRole === 'admin' ? 'admin_panel_settings' : 'manage_accounts'}</span>
          <div className="text-left">
            <h3 className="font-extrabold text-sm text-on-surface leading-tight">{userRole === 'admin' ? 'Homer Admin' : 'Homer Complex'}</h3>
            <p className="text-[9px] text-on-surface-variant/70 font-bold uppercase tracking-wider mt-0.5">{userRole === 'admin' ? 'Trang Quản trị viên' : 'Trang Quản lý'}</p>
          </div>
        </div>

        <div className="flex-grow py-4 flex flex-col gap-1 overflow-y-auto select-none font-semibold">
          {managerTabs.map((tab) => (
            <button key={tab.id} onClick={() => onTabSwitch(tab.id)} className={itemClass(tab.id)}>
              <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}

          {userRole === 'admin' && (
            <>
              <div className="mx-6 my-2 border-t border-outline-variant/20" />
              <p className="px-6 py-1 text-[9px] font-bold uppercase tracking-widest text-on-surface-variant/50 select-none">Quản trị viên</p>
              {adminTabs.map((tab) => (
                <button key={tab.id} onClick={() => onTabSwitch(tab.id)} className={itemClass(tab.id)}>
                  <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </aside>

      {isOpen && (
        <div onClick={onClose} className="fixed inset-0 bg-black/50 z-[100] md:hidden" />
      )}
    </>
  );
};

export default ManagerSidebar;
