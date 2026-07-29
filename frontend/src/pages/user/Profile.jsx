import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useNotification } from '../../contexts/useNotification';
import { favoritesService, userService } from '../../services';
import { setRedirectAfterLogin } from '../../services/apiStore';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { PasswordForm, ProfileForm, ProfileSidebar } from '../../components/profile';

const Profile = () => {
  const navigate = useNavigate();
  const { isLoggedIn, userEmail, userName, updateName } = useAuth();
  const { showToast } = useNotification();
  const dobPickerRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile');
  const [editMode, setEditMode] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileDob, setProfileDob] = useState('');
  const [profileGender, setProfileGender] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [joinYear, setJoinYear] = useState(new Date().getFullYear());
  const [savedProfile, setSavedProfile] = useState({});
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarSrc, setAvatarSrc] = useState('');
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [isDobPickerOpen, setIsDobPickerOpen] = useState(false);
  const [showDobMonthSelect, setShowDobMonthSelect] = useState(false);
  const [showDobYearSelect, setShowDobYearSelect] = useState(false);
  const [dobBaseDate, setDobBaseDate] = useState(new Date(1990, 0, 1));

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dobPickerRef.current && !dobPickerRef.current.contains(event.target)) {
        setIsDobPickerOpen(false);
      }
    };

    if (isDobPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDobPickerOpen]);

  useEffect(() => {
    if (!isLoggedIn) {
      showToast('Vui lòng đăng nhập trước khi xem trang cá nhân!', 'error');
      setRedirectAfterLogin('/profile');
      navigate('/login');
    }
  }, [isLoggedIn, navigate, showToast]);

  useEffect(() => {
    if (!userEmail) return;

    const profile = userService.getProfile(userEmail);
    const nameVal = profile.name || userName || '';

    setProfileName(nameVal);
    setProfilePhone(profile.phone || '');
    setProfileDob(profile.dob || '');
    setProfileGender(profile.gender || '');
    setProfileAddress(profile.address || '');
    setJoinYear(profile.joinYear || new Date().getFullYear());
    setSavedProfile(profile);
    setAvatarSrc(userService.getAvatar(userEmail));

    const favorites = favoritesService.getFavorites(userEmail);
    setFavoritesCount(Object.values(favorites).filter(Boolean).length);
    favoritesService.loadFavoritesFromApi(userEmail)
      .then((apiFavorites) => setFavoritesCount(Object.values(apiFavorites).filter(Boolean).length))
      .catch(() => {});
  }, [userEmail, userName]);

  const avatarInitials = useMemo(() => {
    const name = profileName || userName || 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return (parts[0][0] || 'U').toUpperCase();
  }, [profileName, userName]);

  const handleAvatarUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Tệp đã chọn không phải là ảnh.', 'error');
      event.target.value = '';
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      showToast('Kích thước ảnh quá lớn! Tối đa là 3MB.', 'error');
      event.target.value = '';
      return;
    }

    try {
      const avatarUrl = await userService.saveAvatar(userEmail, file);
      if (!avatarUrl) {
        throw new Error('Máy chủ không trả về đường dẫn ảnh đại diện.');
      }
      setAvatarSrc(avatarUrl);
      window.dispatchEvent(new CustomEvent('homer-avatar-update', { detail: avatarUrl }));
      showToast('Đã cập nhật ảnh đại diện thành công!');
    } catch (error) {
      console.warn('Could not upload avatar:', error);
      showToast(error?.message || 'Không thể cập nhật ảnh đại diện.', 'error');
    } finally {
      event.target.value = '';
    }
  };

  const handleProfileChange = (patch) => {
    if (patch.name !== undefined) setProfileName(patch.name);
    if (patch.phone !== undefined) setProfilePhone(patch.phone);
    if (patch.dob !== undefined) {
      setProfileDob(patch.dob);
      setIsDobPickerOpen(false);
    }
    if (patch.gender !== undefined) setProfileGender(patch.gender);
    if (patch.address !== undefined) setProfileAddress(patch.address);
  };

  const handleSaveProfile = (event) => {
    event.preventDefault();
    if (!profileName.trim()) {
      showToast('Vui lòng nhập họ và tên!', 'error');
      return;
    }

    if (profilePhone.trim() && !/^0\d{9}$/.test(profilePhone.trim())) {
      showToast('Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0!', 'error');
      return;
    }

    const updatedProfile = {
      name: profileName.trim(),
      email: userEmail,
      phone: profilePhone.trim(),
      dob: profileDob,
      gender: profileGender,
      address: profileAddress.trim(),
      joinYear
    };

    userService.saveProfile(userEmail, updatedProfile);
    setSavedProfile(updatedProfile);
    updateName(updatedProfile.name);
    setEditMode(false);
    showToast('Đã lưu thông tin hồ sơ thành công!');
  };

  const handleCancelEdit = () => {
    setProfileName(savedProfile.name || '');
    setProfilePhone(savedProfile.phone || '');
    setProfileDob(savedProfile.dob || '');
    setProfileGender(savedProfile.gender || '');
    setProfileAddress(savedProfile.address || '');
    setEditMode(false);
    setIsDobPickerOpen(false);
  };

  const handlePasswordChange = (patch) => {
    if (patch.oldPassword !== undefined) setOldPassword(patch.oldPassword);
    if (patch.newPassword !== undefined) setNewPassword(patch.newPassword);
    if (patch.confirmPassword !== undefined) setConfirmPassword(patch.confirmPassword);
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      showToast('Vui lòng điền đầy đủ các trường đổi mật khẩu!', 'error');
      return;
    }

    if (newPassword.length < 6) {
      showToast('Mật khẩu mới cần tối thiểu 6 ký tự!', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp nhau!', 'error');
      return;
    }

    try {
      await userService.changePassword(userEmail, oldPassword, newPassword);
    } catch (error) {
      console.warn('API password change failed:', error);
      showToast('Mật khẩu hiện tại không chính xác hoặc API đang lỗi!', 'error');
      return;
    }

    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Đã thay đổi mật khẩu thành công!');
  };

  const handleToggleDobOpen = () => {
    if (profileDob && !isDobPickerOpen) {
      const date = new Date(profileDob);
      if (!Number.isNaN(date.getTime())) {
        setDobBaseDate(date);
      }
    }
    setIsDobPickerOpen((open) => !open);
    setShowDobMonthSelect(false);
    setShowDobYearSelect(false);
  };

  if (!isLoggedIn) return null;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />

      <main className="mx-auto flex w-full max-w-container-max flex-grow flex-col gap-6 px-margin-mobile pb-12 pt-[100px] md:px-margin-desktop">
        <div className="grid grid-cols-1 items-start gap-8 text-left lg:grid-cols-[280px_1fr]">
          <ProfileSidebar
            avatarSrc={avatarSrc}
            avatarInitials={avatarInitials}
            name={profileName || userName}
            email={userEmail}
            joinYear={joinYear}
            favoritesCount={favoritesCount}
            onAvatarUpload={handleAvatarUpload}
          />

          <section className="rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm md:p-8">
            <div className="mb-6 flex items-center justify-between border-b border-outline-variant/30 pb-4">
              <div className="flex flex-row flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-colors ${activeTab === 'profile' ? 'bg-primary/10 text-primary' : 'text-on-surface-variant hover:bg-surface-container'}`}
                >
                  <span className="material-symbols-outlined text-[18px]">account_circle</span>
                  <span>Thông tin tài khoản</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('password')}
                  className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-colors ${activeTab === 'password' ? 'bg-primary/10 text-primary' : 'text-on-surface-variant hover:bg-surface-container'}`}
                >
                  <span className="material-symbols-outlined text-[18px]">lock</span>
                  <span>Đổi mật khẩu bảo mật</span>
                </button>
              </div>
            </div>

            {activeTab === 'profile' ? (
              <ProfileForm
                editMode={editMode}
                values={{
                  name: profileName,
                  email: userEmail,
                  phone: profilePhone,
                  dob: profileDob,
                  gender: profileGender,
                  address: profileAddress
                }}
                dobPicker={{
                  open: isDobPickerOpen && editMode,
                  baseDate: dobBaseDate,
                  showMonthSelect: showDobMonthSelect,
                  showYearSelect: showDobYearSelect,
                  pickerRef: dobPickerRef,
                  onToggleOpen: handleToggleDobOpen,
                  onBaseDateChange: (date) => {
                    setDobBaseDate(date);
                    setShowDobMonthSelect(false);
                    setShowDobYearSelect(false);
                  },
                  onToggleMonthSelect: () => {
                    setShowDobMonthSelect((show) => !show);
                    setShowDobYearSelect(false);
                  },
                  onToggleYearSelect: () => {
                    setShowDobYearSelect((show) => !show);
                    setShowDobMonthSelect(false);
                  }
                }}
                onChange={handleProfileChange}
                onSubmit={handleSaveProfile}
                onEdit={() => setEditMode(true)}
                onCancel={handleCancelEdit}
              />
            ) : (
              <PasswordForm
                oldPassword={oldPassword}
                newPassword={newPassword}
                confirmPassword={confirmPassword}
                onChange={handlePasswordChange}
                onSubmit={handleChangePassword}
              />
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Profile;

