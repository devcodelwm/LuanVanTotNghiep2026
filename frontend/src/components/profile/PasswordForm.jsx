import Button from '../ui/Button';
import Input from '../ui/Input';

const PasswordForm = ({
  oldPassword,
  newPassword,
  confirmPassword,
  onChange,
  onSubmit
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="border-b border-outline-variant/40 pb-4">
        <h2 className="text-lg font-extrabold text-on-surface">Đổi mật khẩu bảo mật</h2>
        <p className="text-sm font-medium text-on-surface-variant">Mật khẩu mới cần tối thiểu 6 ký tự.</p>
      </div>

      <div className="grid gap-4">
        <Input
          label="Mật khẩu hiện tại"
          type="password"
          value={oldPassword || ''}
          onChange={(event) => onChange?.({ oldPassword: event.target.value })}
        />
        <Input
          label="Mật khẩu mới"
          type="password"
          value={newPassword || ''}
          onChange={(event) => onChange?.({ newPassword: event.target.value })}
        />
        <Input
          label="Xác nhận mật khẩu mới"
          type="password"
          value={confirmPassword || ''}
          onChange={(event) => onChange?.({ confirmPassword: event.target.value })}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit">
          <span className="material-symbols-outlined text-base">lock_reset</span>
          Cập nhật mật khẩu
        </Button>
      </div>
    </form>
  );
};

export default PasswordForm;
