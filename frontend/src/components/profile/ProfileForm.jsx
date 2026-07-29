import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import DobPicker from './DobPicker';
import { sanitizePhone } from '../../utils/validation';

const ProfileForm = ({
  editMode,
  values,
  dobPicker,
  onChange,
  onSubmit,
  onEdit,
  onCancel
}) => {
  const profile = values || {};

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-outline-variant/40 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-on-surface">Thông tin cá nhân</h2>
          <p className="text-sm font-medium text-on-surface-variant">Cập nhật thông tin liên hệ và hồ sơ lưu trú.</p>
        </div>
        {editMode ? (
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel}>Hủy</Button>
            <Button type="submit">Lưu</Button>
          </div>
        ) : (
          <Button onClick={onEdit}>
            <span className="material-symbols-outlined text-base">edit</span>
            Chỉnh sửa
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Họ và tên" value={profile.name || ''} disabled={!editMode} onChange={(event) => onChange?.({ name: event.target.value })} />
        <Input label="Email" type="email" value={profile.email || ''} disabled />
        <Input label="Số điện thoại" type="tel" inputMode="numeric" maxLength={10} pattern="0[0-9]{9}" value={profile.phone || ''} disabled={!editMode} onChange={(event) => onChange?.({ phone: sanitizePhone(event.target.value) })} />
        <DobPicker
          value={profile.dob || ''}
          disabled={!editMode}
          open={dobPicker?.open}
          baseDate={dobPicker?.baseDate}
          showMonthSelect={dobPicker?.showMonthSelect}
          showYearSelect={dobPicker?.showYearSelect}
          pickerRef={dobPicker?.pickerRef}
          onToggleOpen={dobPicker?.onToggleOpen}
          onBaseDateChange={dobPicker?.onBaseDateChange}
          onToggleMonthSelect={dobPicker?.onToggleMonthSelect}
          onToggleYearSelect={dobPicker?.onToggleYearSelect}
          onChange={(dob) => onChange?.({ dob })}
        />
        <Select
          label="Giới tính"
          value={profile.gender || ''}
          disabled={!editMode}
          onChange={(event) => onChange?.({ gender: event.target.value })}
          options={[
            { value: '', label: 'Chưa chọn' },
            { value: 'male', label: 'Nam' },
            { value: 'female', label: 'Nữ' },
            { value: 'other', label: 'Khác' }
          ]}
        />
        <Input label="Địa chỉ" value={profile.address || ''} disabled={!editMode} onChange={(event) => onChange?.({ address: event.target.value })} />
      </div>
    </form>
  );
};

export default ProfileForm;
