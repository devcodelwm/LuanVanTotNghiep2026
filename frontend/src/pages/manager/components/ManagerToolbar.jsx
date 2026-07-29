const titles = {
  rooms: 'Quản lý Căn Homestay',
  types: 'Quản lý Loại Homestay',
  holidays: 'Quản lý Ngày Lễ',
  price_config: 'Cấu hình giá',
  approvals: 'Duyệt đơn đặt phòng',
  onsite_booking: 'Đặt phòng tại chỗ',
  coupons: 'Quản lý mã giảm giá',
  reviews: 'Quản lý đánh giá phản hồi',
  users: 'Quản lý tài khoản người dùng',
  stats: 'Báo cáo & Thống kê doanh thu'
};

const ActionButton = ({ icon, children, onClick }) => (
  <button
    onClick={onClick}
    className="bg-primary text-on-primary px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm shadow-primary/20"
  >
    <span className="material-symbols-outlined text-sm font-bold">{icon}</span>
    {children}
  </button>
);

const ManagerToolbar = ({
  activeTab,
  userRole,
  isAddUserOpen,
  onOpenSidebar,
  onCreateRoom,
  onCreateType,
  onCreateHoliday,
  onCreateCoupon,
  onOpenOnsiteBooking,
  onOpenAddUser
}) => {
  return (
    <div className="px-8 py-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-lowest shrink-0 select-none">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="md:hidden flex items-center justify-center p-1 rounded-lg hover:bg-surface-container text-on-surface"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>
        <h2 className="font-extrabold text-lg text-on-surface">{titles[activeTab] || ''}</h2>
      </div>

      <div>
        {activeTab === 'rooms' && <ActionButton icon="add" onClick={onCreateRoom}>Thêm căn mới</ActionButton>}
        {activeTab === 'types' && <ActionButton icon="add" onClick={onCreateType}>Thêm loại mới</ActionButton>}
        {activeTab === 'holidays' && <ActionButton icon="add" onClick={onCreateHoliday}>Thêm ngày lễ mới</ActionButton>}
        {activeTab === 'coupons' && <ActionButton icon="add" onClick={onCreateCoupon}>Thêm mã giảm giá</ActionButton>}
        {activeTab === 'approvals' && (userRole === 'admin' || userRole === 'manager') && (
          <ActionButton icon="add_task" onClick={onOpenOnsiteBooking}>Đặt phòng tại chỗ</ActionButton>
        )}
        {activeTab === 'users' && !isAddUserOpen && userRole === 'admin' && (
          <ActionButton icon="person_add" onClick={onOpenAddUser}>Thêm thành viên</ActionButton>
        )}
      </div>
    </div>
  );
};

export default ManagerToolbar;
