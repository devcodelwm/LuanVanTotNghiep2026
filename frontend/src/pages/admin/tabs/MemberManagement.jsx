import { ManagerSearch, ManagerTable } from '../../../components/manager';

const roleOptions = [
  { value: 'user', label: 'Khách hàng (user)' },
  { value: 'manager', label: 'Quản lý (manager)' },
  { value: 'admin', label: 'Quản trị viên (admin)' }
];

const MemberManagement = ({
  isAddUserOpen,
  addForm,
  onAddFormChange,
  onAddUserSubmit,
  onCloseAddUser,
  userQuery,
  onUserQueryChange,
  filteredUsers,
  users,
  currentUserEmail,
  getAvatar,
  onUserRoleChange,
  onToggleLockUser
}) => {
  if (isAddUserOpen) {
    return (
      <div className="mx-auto max-w-md animate-scaleUp rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-6 text-xs shadow-sm">
        <h3 className="mb-6 flex select-none items-center gap-2 border-b border-outline-variant/20 pb-3 text-sm font-extrabold uppercase tracking-wider text-on-surface">
          <span className="material-symbols-outlined text-primary">person_add</span>
          Thêm tài khoản thành viên mới
        </h3>

        <form onSubmit={onAddUserSubmit} className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-on-surface-variant">Họ và tên *</span>
            <input
              type="text"
              required
              value={addForm.name}
              onChange={(event) => onAddFormChange?.({ name: event.target.value })}
              placeholder="Ví dụ: Nguyễn Văn A"
              className="rounded-lg border border-outline-variant bg-transparent px-3 py-2.5 focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-on-surface-variant">Email đăng nhập *</span>
            <input
              type="email"
              required
              value={addForm.email}
              onChange={(event) => onAddFormChange?.({ email: event.target.value })}
              placeholder="user@example.com"
              className="rounded-lg border border-outline-variant bg-transparent px-3 py-2.5 focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-on-surface-variant">Mật khẩu khởi tạo *</span>
            <input
              type="password"
              required
              value={addForm.password}
              onChange={(event) => onAddFormChange?.({ password: event.target.value })}
              placeholder="Từ 6 ký tự trở lên"
              className="rounded-lg border border-outline-variant bg-transparent px-3 py-2.5 focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-on-surface-variant">Vai trò (Role) *</span>
            <select
              value={addForm.role}
              onChange={(event) => onAddFormChange?.({ role: event.target.value })}
              className="rounded-lg border border-outline-variant bg-transparent px-3 py-2 focus:border-primary"
            >
              {roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
          </label>

          <div className="flex select-none justify-end gap-3 border-t border-outline-variant/20 pt-4">
            <button type="button" onClick={onCloseAddUser} className="rounded-lg border border-outline-variant px-4 py-2 font-bold hover:bg-surface-container">
              Hủy bỏ
            </button>
            <button type="submit" className="rounded-lg bg-primary px-5 py-2 font-bold text-on-primary shadow-sm">
              Thêm tài khoản
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ManagerSearch
        value={userQuery}
        onChange={onUserQueryChange}
        placeholder="Tìm họ tên hoặc email thành viên..."
        countLabel={`Hiển thị ${filteredUsers.length} / ${users.length} tài khoản`}
      />

      <ManagerTable
        columns={[
          { key: 'name', label: 'Họ và tên' },
          { key: 'email', label: 'Email đăng nhập' },
          { key: 'role', label: 'Vai trò (Role)' },
          { key: 'actions', label: 'Thao tác', className: 'text-right' }
        ]}
        rows={filteredUsers}
        getRowKey={(user) => user.email}
        renderRow={(user) => {
          const isSelf = user.email.toLowerCase() === currentUserEmail.toLowerCase();
          const savedAvatar = getAvatar?.(user.email);
          const initials = user.name ? user.name.charAt(0).toUpperCase() : 'U';

          return (
            <tr key={user.email} className="border-b border-outline-variant/20 transition-colors hover:bg-surface-container-low/20">
              <td className="flex items-center gap-3 p-4 font-bold text-on-surface">
                <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center overflow-hidden rounded-full border border-outline-variant/30 bg-primary/10 text-xs font-bold text-primary">
                  {savedAvatar ? <img src={savedAvatar} alt="" className="h-full w-full object-cover" /> : <span>{initials}</span>}
                </div>
                <div>
                  <div>{user.name || 'N/A'}</div>
                  <div className="mt-0.5 flex select-none items-center gap-1.5">
                    {isSelf ? <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-normal text-primary">Tài khoản của bạn</span> : null}
                    {user.isLocked ? (
                      <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[9px] font-bold text-red-700">Đã khóa</span>
                    ) : (
                      <span className="rounded border border-green-200 bg-green-50 px-1.5 py-0.5 text-[9px] font-bold text-green-700">Hoạt động</span>
                    )}
                  </div>
                </div>
              </td>
              <td className="p-4 font-medium text-on-surface-variant">{user.email}</td>
              <td className="p-4">
                <select
                  disabled={isSelf}
                  value={user.role || 'user'}
                  onChange={(event) => onUserRoleChange?.(user.email, event.target.value)}
                  className="cursor-pointer rounded-lg border border-outline-variant bg-transparent px-2.5 py-1 text-xs focus:border-primary focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                </select>
              </td>
              <td className="select-none p-4 text-right">
                <button
                  type="button"
                  onClick={() => onToggleLockUser?.(user.email)}
                  disabled={isSelf}
                  className={`rounded-lg border bg-surface-container-lowest p-2 shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-40 ${user.isLocked ? 'border-green-500 text-green-600 hover:bg-green-50' : 'border-error text-error hover:bg-error/5'}`}
                  title={user.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                >
                  <span className="material-symbols-outlined text-[16px] font-bold">{user.isLocked ? 'lock_open' : 'lock'}</span>
                </button>
              </td>
            </tr>
          );
        }}
      />
    </div>
  );
};

export default MemberManagement;
