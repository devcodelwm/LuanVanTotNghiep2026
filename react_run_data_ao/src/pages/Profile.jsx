import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HomerAPI from '../utils/HomerAPI';

export default function Profile() {
  const { currentUser, updateCurrentUser, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Guard routing
  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
    }
  }, [isLoggedIn, navigate]);

  // Tab State
  const [activeTab, setActiveTab] = useState('personal'); // personal, security

  // User Stats State
  const [favCount, setFavCount] = useState(0);
  const [avatarBase64, setAvatarBase64] = useState('');

  // Tab 1 States: Personal Info
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Nam');
  const [address, setAddress] = useState('');
  const [nation, setNation] = useState('Việt Nam');
  const [personalSuccess, setPersonalSuccess] = useState('');

  // Tab 2 States: Security Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [secError, setSecError] = useState('');
  const [secSuccess, setSecSuccess] = useState('');

  // Load profile & stats
  const syncProfileData = () => {
    if (!currentUser) return;
    const email = currentUser.email;

    // Load avatar
    const savedAvatar = localStorage.getItem(`homer_avatar_${email}`) || '';
    setAvatarBase64(savedAvatar);

    // Calculate favorites count
    try {
      const favs = JSON.parse(localStorage.getItem(`homer_favorites_${email}`) || '{}');
      const count = Object.values(favs).filter(val => val === true).length;
      setFavCount(count);
    } catch (e) {}

    // Load profile
    const profile = HomerAPI.getUserProfile(email);
    setFullName(currentUser.name || profile.name || '');
    setPhone(profile.phone || '');
    setDob(profile.dob || '2000-01-01');
    setGender(profile.gender || 'Nam');
    setAddress(profile.address || '');
    setNation(profile.nation || 'Việt Nam');
  };

  useEffect(() => {
    syncProfileData();
  }, [currentUser]);

  if (!currentUser) return null;

  // Handle image upload & compression
  const compressImage = (file, maxWidth = 400, maxHeight = 400, quality = 0.7) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const base64 = canvas.toDataURL('image/jpeg', quality);
          resolve(base64);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chỉ tải lên tệp tin hình ảnh!');
      return;
    }

    const compressedBase64 = await compressImage(file);
    const email = currentUser.email;
    localStorage.setItem(`homer_avatar_${email}`, compressedBase64);
    setAvatarBase64(compressedBase64);

    // Sync header dropdown instantly
    window.dispatchEvent(new Event('storage-update'));
  };

  // Submit Personal Info Profile
  const handlePersonalSubmit = (e) => {
    e.preventDefault();
    setPersonalSuccess('');

    const email = currentUser.email;
    const nameClean = fullName.trim();
    if (!nameClean) {
      alert('Họ và tên không được để trống!');
      return;
    }

    const updatedProfile = {
      name: nameClean,
      phone,
      dob,
      gender,
      address,
      nation
    };

    // Save
    HomerAPI.updateUserProfile(email, updatedProfile);

    // Sync context state
    updateCurrentUser({
      ...currentUser,
      name: nameClean
    });

    setIsEditing(false);
    setPersonalSuccess('Cập nhật thông tin cá nhân thành công!');
    setTimeout(() => setPersonalSuccess(''), 3000);

    // Sync header dropdown
    window.dispatchEvent(new Event('storage-update'));
  };

  // Submit Password Change Security
  const handleSecuritySubmit = (e) => {
    e.preventDefault();
    setSecError('');
    setSecSuccess('');

    const users = HomerAPI.getUsers();
    const uIdx = users.findIndex(u => u.email.toLowerCase() === currentUser.email.toLowerCase());
    if (uIdx === -1) {
      setSecError('Không tìm thấy tài khoản người dùng!');
      return;
    }

    const dbUser = users[uIdx];
    if (currentPassword !== dbUser.password) {
      setSecError('Mật khẩu hiện tại không chính xác!');
      return;
    }

    if (newPassword.length < 6) {
      setSecError('Mật khẩu mới phải chứa ít nhất 6 ký tự!');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setSecError('Mật khẩu nhập lại không khớp!');
      return;
    }

    // Save
    users[uIdx].password = newPassword;
    localStorage.setItem('homer_users', JSON.stringify(users));

    // Update active user state
    updateCurrentUser({
      ...currentUser,
      password: newPassword
    });

    // Clear inputs
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setSecSuccess('Thay đổi mật khẩu tài khoản thành công!');
    setTimeout(() => setSecSuccess(''), 3000);
  };

  return (
    <div className="pt-[100px] md:pt-[120px] pb-stack-lg max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop text-left">
      <h1 className="font-display-lg text-headline-md md:text-display-lg-mobile text-on-surface font-extrabold mb-6">Tài khoản của tôi</h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        
        {/* Left Column: Avatar & Profile stats */}
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col items-center text-center space-y-4">
          <div className="relative group w-24 h-24 rounded-full overflow-hidden border-2 border-outline-variant/50 shadow-md">
            {avatarBase64 ? (
              <img src={avatarBase64} alt={currentUser.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-primary/10 text-primary flex items-center justify-center font-black text-2xl select-none">
                {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
            <label className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer select-none text-[9px] font-bold">
              <span className="material-symbols-outlined text-sm">photo_camera</span>
              ĐỔI ẢNH
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </label>
          </div>

          <div>
            <h2 className="font-extrabold text-sm text-on-surface">{currentUser.name || 'Người dùng'}</h2>
            <p className="text-[10px] text-on-surface-variant/70 mt-0.5">{currentUser.email}</p>
          </div>

          <div className="w-full border-t border-outline-variant/20 pt-4 flex justify-around text-xs font-semibold text-on-surface-variant">
            <div className="flex flex-col items-center">
              <span className="font-black text-on-surface text-sm">{favCount}</span>
              <span className="text-[10px] text-on-surface-variant/60 font-bold uppercase tracking-wider mt-0.5">Yêu thích</span>
            </div>
            <div className="w-[1px] bg-outline-variant/20 h-8"></div>
            <div className="flex flex-col items-center">
              <span className="font-black text-on-surface text-sm">2026</span>
              <span className="text-[10px] text-on-surface-variant/60 font-bold uppercase tracking-wider mt-0.5">Từ năm</span>
            </div>
          </div>
        </div>

        {/* Right Column: Settings Tabs */}
        <div className="lg:col-span-3 bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-sm flex flex-col gap-6">
          
          {/* Tab Selection */}
          <div className="flex border-b border-outline-variant/20 font-bold text-xs select-none gap-6">
            <button 
              onClick={() => { setActiveTab('personal'); setIsEditing(false); }}
              className={`pb-3 transition-all border-b-2 ${
                activeTab === 'personal' 
                  ? 'text-primary border-primary font-extrabold' 
                  : 'text-on-surface-variant/60 border-transparent hover:text-on-surface'
              }`}
            >
              Thông tin cá nhân
            </button>
            <button 
              onClick={() => setActiveTab('security')}
              className={`pb-3 transition-all border-b-2 ${
                activeTab === 'security' 
                  ? 'text-primary border-primary font-extrabold' 
                  : 'text-on-surface-variant/60 border-transparent hover:text-on-surface'
              }`}
            >
              Bảo mật & Đổi mật khẩu
            </button>
          </div>

          {/* TAB 1: PERSONAL INFO */}
          {activeTab === 'personal' && (
            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-outline-variant/10 pb-2">
                <span className="font-bold text-xs text-on-surface uppercase tracking-wider">Thông tin lý lịch cá nhân</span>
                {!isEditing && (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-1.5 text-primary hover:underline font-bold"
                  >
                    <span className="material-symbols-outlined text-sm">edit</span>
                    Sửa thông tin
                  </button>
                )}
              </div>

              {personalSuccess && (
                <div className="bg-green-50 border border-green-200 text-success p-3 rounded-xl font-semibold leading-relaxed">
                  {personalSuccess}
                </div>
              )}

              <form onSubmit={handlePersonalSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Họ và tên *</label>
                    <input 
                      type="text" 
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={!isEditing}
                      required
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:bg-surface-container-low/40 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Email (Không thể thay đổi)</label>
                    <input 
                      type="email" 
                      value={currentUser.email}
                      disabled
                      className="rounded-xl border-outline-variant bg-surface-container-low/50 text-on-surface-variant/50 py-2.5 px-3 cursor-not-allowed border"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Số điện thoại</label>
                    <input 
                      type="text" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={!isEditing}
                      placeholder="Ví dụ: 0912345678"
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:bg-surface-container-low/40 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Ngày sinh</label>
                    <input 
                      type="date" 
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      disabled={!isEditing}
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:bg-surface-container-low/40 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Giới tính</label>
                    <select 
                      value={gender} 
                      onChange={(e) => setGender(e.target.value)}
                      disabled={!isEditing}
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:bg-surface-container-low/40 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-on-surface-variant">Quốc tịch</label>
                    <input 
                      type="text" 
                      value={nation}
                      onChange={(e) => setNation(e.target.value)}
                      disabled={!isEditing}
                      className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:bg-surface-container-low/40 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-on-surface-variant">Địa chỉ hiện tại</label>
                  <input 
                    type="text" 
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    disabled={!isEditing}
                    placeholder="Ví dụ: Quận 1, TP. Hồ Chí Minh"
                    className="w-full rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:bg-surface-container-low/40 disabled:text-on-surface-variant/60 disabled:cursor-not-allowed"
                  />
                </div>

                {isEditing && (
                  <div className="flex gap-3 justify-end pt-4 border-t border-outline-variant/10">
                    <button 
                      type="button" 
                      onClick={() => { setIsEditing(false); syncProfileData(); }}
                      className="px-5 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all font-bold"
                    >
                      Hủy bỏ
                    </button>
                    <button 
                      type="submit"
                      className="px-5 py-2.5 bg-primary text-on-primary font-bold rounded-xl shadow-sm hover:opacity-90 transition-opacity"
                    >
                      Lưu thông tin
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* TAB 2: SECURITY PASSWORD */}
          {activeTab === 'security' && (
            <div className="space-y-4 text-xs">
              <div className="border-b border-outline-variant/10 pb-2">
                <span className="font-bold text-xs text-on-surface uppercase tracking-wider">Đổi mật khẩu tài khoản</span>
              </div>

              {secError && (
                <div className="bg-red-50 border border-red-200 text-error p-3 rounded-xl font-semibold leading-relaxed">
                  {secError}
                </div>
              )}
              {secSuccess && (
                <div className="bg-green-50 border border-green-200 text-success p-3 rounded-xl font-semibold leading-relaxed">
                  {secSuccess}
                </div>
              )}

              <form onSubmit={handleSecuritySubmit} className="space-y-4 max-w-sm">
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-on-surface-variant">Mật khẩu hiện tại *</label>
                  <input 
                    type="password" 
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-on-surface-variant">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
                  <input 
                    type="password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-on-surface-variant">Xác nhận mật khẩu mới *</label>
                  <input 
                    type="password" 
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                    className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
                  />
                </div>

                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-primary text-on-primary font-bold rounded-xl shadow-sm hover:opacity-90 transition-opacity"
                >
                  Cập nhật mật khẩu
                </button>
              </form>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
