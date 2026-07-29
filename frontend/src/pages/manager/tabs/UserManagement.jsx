const normalizeRole = (role) => {
  const value = String(role || 'user').trim().toLowerCase();
  if (value === 'quanly') return 'manager';
  if (value === 'khach') return 'user';
  return value;
};

const roleOptions = [
  ['user', 'Khách hàng (user)'],
  ['manager', 'Quản lý (manager)'],
  ['admin', 'Quản trị viên (admin)']
];

const UserManagement = ({
  users,
  filteredUsers,
  userQuery,
  userEmail,
  isAddUserOpen,
  addForm,
  onQueryChange,
  onAddFormChange,
  onCloseAddUser,
  onSubmitAddUser,
  onUserRoleChange,
  onToggleLockUser,
  getAvatar
}) => {
  return (
    <div className="space-y-4">
      {isAddUserOpen ? (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm max-w-md mx-auto animate-scaleUp text-xs">
          <h3 className="font-extrabold text-sm text-on-surface mb-6 uppercase tracking-wider border-b border-outline-variant/20 pb-3 flex items-center gap-2 select-none">
            <span className="material-symbols-outlined text-primary">person_add</span>
            Thêm tài khoản thành viên mới
          </h3>
          <form onSubmit={onSubmitAddUser} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Họ và tên *</label>
              <input type="text" required value={addForm.name} onChange={(event) => onAddFormChange({ name: event.target.value })} placeholder="Ví dụ: Nguyễn Văn A" className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2.5 px-3" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Email đăng nhập *</label>
              <input type="email" required value={addForm.email} onChange={(event) => onAddFormChange({ email: event.target.value })} placeholder="user@example.com" className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2.5 px-3" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Mật khẩu khởi tạo *</label>
              <input type="password" required value={addForm.password} onChange={(event) => onAddFormChange({ password: event.target.value })} placeholder="Từ 6 ký tự trở lên" className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2.5 px-3" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Vai trò (Role) *</label>
              <select value={addForm.role} onChange={(event) => onAddFormChange({ role: event.target.value })} className="rounded-xl border border-outline-variant bg-transparent focus:border-primary py-2 px-3">
                {roleOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/20 select-none">
              <button type="button" onClick={onCloseAddUser} className="px-4 py-2 border border-outline-variant rounded-xl font-bold hover:bg-surface-container">Hủy bỏ</button>
              <button type="submit" className="px-5 py-2 bg-primary text-on-primary rounded-xl font-bold shadow-md">Thêm tài khoản</button>
            </div>
          </form>
        </div>
      ) : (
        <>
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex gap-3 items-center shadow-sm select-none">
            <div className="relative flex-grow max-w-md">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
              <input type="text" value={userQuery} onChange={(event) => onQueryChange(event.target.value)} placeholder="Tìm họ tên hoặc email thành viên..." className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-outline-variant bg-transparent focus:border-primary focus:ring-0" />
            </div>
            <span className="ml-auto text-[10px] text-on-surface-variant font-bold">Hiển thị {filteredUsers.length} / {users.length} tài khoản</span>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant/40 text-on-surface-variant font-bold select-none">
                    <th className="p-4">Họ và tên</th>
                    <th className="p-4">Email đăng nhập</th>
                    <th className="p-4">Vai trò (Role)</th>
                    <th className="p-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => {
                    const isSelf = user.email.toLowerCase() === (userEmail || '').toLowerCase();
                    const savedAvatar = getAvatar(user.email);
                    const initials = user.name ? user.name.charAt(0).toUpperCase() : 'U';
                    return (
                      <tr key={user.email} className="border-b border-outline-variant/20 hover:bg-surface-container-low/20 transition-colors">
                        <td className="p-4 font-bold text-on-surface flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden select-none border border-outline-variant/30">
                            {savedAvatar ? <img src={savedAvatar} alt="" className="w-full h-full object-cover" /> : <span>{initials}</span>}
                          </div>
                          <div>
                            <div>{user.name || 'N/A'}</div>
                            <div className="flex items-center gap-1.5 mt-0.5 select-none">
                              {isSelf && <span className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-normal">Tài khoản của bạn</span>}
                              {user.isLocked ? (
                                <span className="text-[9px] bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 rounded font-bold">Đã khóa</span>
                              ) : (
                                <span className="text-[9px] bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-bold">Hoạt động</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-medium text-on-surface-variant">{user.email}</td>
                        <td className="p-4">
                          <select disabled={isSelf} value={normalizeRole(user.role)} onChange={(event) => onUserRoleChange(user.email, event.target.value)} className="rounded-xl border border-outline-variant bg-transparent text-xs py-1 px-2.5 focus:border-primary focus:ring-0 cursor-pointer">
                            {roleOptions.map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-4 text-right select-none">
                          <button onClick={() => onToggleLockUser(user.email)} disabled={isSelf} className={`p-2 border rounded-xl transition-all bg-surface-container-lowest shadow-sm disabled:opacity-40 disabled:cursor-not-allowed ${user.isLocked ? 'border-green-500 text-green-600 hover:bg-green-50' : 'border-error text-error hover:bg-error/5'}`} title={user.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}>
                            <span className="material-symbols-outlined text-[16px] font-bold">{user.isLocked ? 'lock_open' : 'lock'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default UserManagement;
