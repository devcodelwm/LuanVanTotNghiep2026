import { STORAGE_KEYS, storageKeyFor } from '../constants';
import { readJson, writeJson } from '../utils';
import { apiDelete, apiGet, apiPost, apiPostForm, apiPut, setAuthTokenCookie } from './apiClient.js';

const normalizeRole = (role) => {
  const value = String(role || 'user').trim().toLowerCase();
  if (value === 'admin') return 'admin';
  if (value === 'manager' || value === 'quanly') return 'manager';
  if (value === 'user' || value === 'khach') return 'user';
  return 'user';
};

const normalizeImageUrl = (value) => {
  const url = typeof value === 'string' ? value.trim() : '';
  return /^(data:|blob:)/i.test(url) ? '' : url;
};

export const getUsers = () => {
  const users = readJson(null, STORAGE_KEYS.USERS, []);
  return Array.isArray(users)
    ? users.map((user) => ({
      ...user,
      role: normalizeRole(user?.role),
      avatar: normalizeImageUrl(user?.avatar),
      profile: user?.profile
        ? { ...user.profile, avatar: normalizeImageUrl(user.profile.avatar) }
        : user?.profile
    }))
    : [];
};

export const updateUserProfile = (email, updatedData) => {
  const current = getProfile(email);
  return saveProfile(email, { ...current, ...updatedData });
};

const rememberApiFailure = (error) => console.warn('Homer API sync failed:', error);

const upsertCachedUser = (user) => {
  if (!user?.email) return null;
  if (user.authToken) {
    setAuthTokenCookie(user.authToken);
  }
  const users = getUsers();
  const index = users.findIndex(item => String(item.email || '').toLowerCase() === String(user.email).toLowerCase());
  const nextUser = {
    ...user,
    role: normalizeRole(user.role),
    avatar: normalizeImageUrl(user.avatar),
    password: user.password || ''
  };

  if (index >= 0) users[index] = { ...users[index], ...nextUser };
  else users.push(nextUser);

  writeJson(null, STORAGE_KEYS.USERS, users);

  if (user.profile) {
    writeJson(null, storageKeyFor.profile(user.email), {
      ...user.profile,
      avatar: normalizeImageUrl(user.profile.avatar)
    });
  }
  if (Object.prototype.hasOwnProperty.call(user, 'avatar')) {
    writeJson(null, storageKeyFor.avatar(user.email), normalizeImageUrl(user.avatar));
  }

  return nextUser;
};

export const saveUsers = async (users) => {
  const nextUsers = (Array.isArray(users) ? users : []).map((user) => ({
    email: user.email,
    name: user.name,
    role: normalizeRole(user.role),
    password: user.password,
    isLocked: user.isLocked,
    phone: user.phone,
    gender: user.gender,
    dob: user.dob,
    address: user.address,
    avatar: normalizeImageUrl(user.avatar)
  }));
  const response = await apiPut('/users', { users: nextUsers });
  const savedUsers = Array.isArray(response?.data) ? response.data : nextUsers;
  writeJson(null, STORAGE_KEYS.USERS, savedUsers);
  return savedUsers;
};

export const setUserLocked = async (id, isLocked) => {
  const response = await apiPut(`/users/${encodeURIComponent(id)}/lock`, { isLocked: Boolean(isLocked) });
  const savedUser = response.data;
  const users = getUsers();
  const nextUsers = users.map((user) => (
    String(user.id) === String(savedUser.id) ? { ...user, ...savedUser } : user
  ));
  writeJson(null, STORAGE_KEYS.USERS, nextUsers);
  return savedUser;
};

export const setUserRole = async (id, role) => {
  const response = await apiPut(`/users/${encodeURIComponent(id)}/role`, { role });
  const savedUser = response.data;
  const users = getUsers();
  const nextUsers = users.map((user) => (
    String(user.id) === String(savedUser.id) ? { ...user, ...savedUser } : user
  ));
  writeJson(null, STORAGE_KEYS.USERS, nextUsers);
  return savedUser;
};

export const deleteUser = async (idOrEmail) => {
  const users = getUsers();
  const target = users.find((user) => (
    String(user.id) === String(idOrEmail) ||
    String(user.email || '').toLowerCase() === String(idOrEmail || '').toLowerCase()
  ));

  if (!target?.id) {
    throw new Error('Không tìm thấy ID tài khoản cần xóa.');
  }

  await apiDelete(`/users/${encodeURIComponent(target.id)}`);
  const nextUsers = users.filter((user) => String(user.id) !== String(target.id));
  writeJson(null, STORAGE_KEYS.USERS, nextUsers);
  return nextUsers;
};

export const findUserByEmail = (email) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;
  return getUsers().find((user) => String(user.email || '').toLowerCase() === normalizedEmail) || null;
};

export const getProfile = (email) => {
  if (!email) return {};
  const profile = readJson(null, storageKeyFor.profile(email), {});
  return profile && typeof profile === 'object'
    ? { ...profile, avatar: normalizeImageUrl(profile.avatar) }
    : {};
};

export const hasProfile = (email) => {
  if (!email) return false;
  return Boolean(getProfile(email) && Object.keys(getProfile(email)).length);
};

export const saveProfile = (email, profile) => {
  if (!email) return {};
  const nextProfile = writeJson(null, storageKeyFor.profile(email), profile || {});
  apiPost('/profile', { email, profile: nextProfile }).catch(rememberApiFailure);
  return nextProfile;
};

export const getAvatar = (email) => {
  if (!email) return '';
  const avatarUrl = normalizeImageUrl(readJson(null, storageKeyFor.avatar(email), ''));
  writeJson(null, storageKeyFor.avatar(email), avatarUrl);
  return avatarUrl;
};

export const saveAvatar = async (email, file) => {
  if (!email) return '';
  if (typeof File === 'undefined' || !(file instanceof File)) {
    throw new Error('Ảnh đại diện không hợp lệ.');
  }

  const formData = new FormData();
  formData.append('email', email);
  formData.append('avatar_file', file, file.name);
  const response = await apiPostForm('/profile', formData);
  const avatarUrl = normalizeImageUrl(response?.data?.avatar || response?.data?.user?.avatar);
  writeJson(null, storageKeyFor.avatar(email), avatarUrl);
  return avatarUrl;
};

export const loginWithApi = async (email, password) => {
  const response = await apiPost('/auth/login', { email, password });
  return upsertCachedUser(response.data);
};

export const requestRegistrationOtp = async ({ name, email, password }) => {
  const response = await apiPost('/auth/register', { name, email, password });
  return response.data;
};

export const verifyRegistrationOtp = async ({ email, otp }) => {
  const response = await apiPost('/auth/register/verify', { email, otp });
  return response.data;
};

export const currentUserWithApi = async () => {
  const response = await apiGet('/auth/me');
  return response.data ? upsertCachedUser(response.data) : null;
};

export const logoutWithApi = async () => {
  setAuthTokenCookie('');
  await apiPost('/auth/logout', {});
  return true;
};

export const changePassword = async (email, oldPassword, newPassword) => {
  await apiPost('/profile/password', { email, oldPassword, newPassword });
  const users = getUsers();
  const index = users.findIndex((user) => String(user.email || '').toLowerCase() === String(email).toLowerCase());
  if (index >= 0) {
    users[index].password = newPassword;
    writeJson(null, STORAGE_KEYS.USERS, users);
  }
  return true;
};

export const requestPasswordResetOtp = async (email) => {
  const response = await apiPost('/auth/forgot-password', { email });
  return response.data;
};

export const resetPasswordWithOtp = async ({ email, otp, password }) => {
  await apiPost('/auth/reset-password', { email, otp, password });
  return true;
};

export const refreshUsersFromApi = async () => {
  const response = await apiGet('/users');
  const users = Array.isArray(response.data) ? response.data.map(upsertCachedUser).filter(Boolean) : [];
  return users;
};
