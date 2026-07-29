import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HomerAPI from '../utils/HomerAPI';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // Tab State
  const [activeTab, setActiveTab] = useState('login'); // login, register

  // Login Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Register Form States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // Forgot Password States
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  // Email format validator
  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Handle Login Submit
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');

    const emailClean = loginEmail.trim().toLowerCase();
    
    // Validations
    if (!validateEmail(emailClean)) {
      setLoginError('Email không đúng định dạng!');
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError('Mật khẩu phải chứa ít nhất 6 ký tự!');
      return;
    }

    const users = HomerAPI.getUsers();
    const user = users.find(u => u.email.toLowerCase() === emailClean);

    if (!user || user.password !== loginPassword) {
      setLoginError('Email hoặc mật khẩu không chính xác!');
      return;
    }

    if (user.isLocked) {
      setLoginError('Tài khoản của bạn đã bị khóa bởi quản trị viên!');
      return;
    }

    // Call context login
    login(user, rememberMe);

    // Redirect to home or saved redirect path
    const redirectPath = localStorage.getItem('homer_redirect_after_login') || '/';
    localStorage.removeItem('homer_redirect_after_login');
    navigate(redirectPath);
  };

  // Handle Register Submit
  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    const nameClean = regName.trim();
    const emailClean = regEmail.trim().toLowerCase();

    // Validations
    if (!nameClean) {
      setRegError('Họ và tên không được bỏ trống!');
      return;
    }
    if (!validateEmail(emailClean)) {
      setRegError('Email không đúng định dạng!');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Mật khẩu phải chứa ít nhất 6 ký tự!');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Mật khẩu nhập lại không khớp!');
      return;
    }

    const users = HomerAPI.getUsers();
    const emailExists = users.some(u => u.email.toLowerCase() === emailClean);

    if (emailExists) {
      setRegError('Email này đã được sử dụng!');
      return;
    }

    // Create new user
    const newUser = {
      name: nameClean,
      email: emailClean,
      password: regPassword,
      role: 'user' // default client role
    };

    HomerAPI.saveUser(newUser);

    setRegSuccess('Đăng ký thành công! Đang tự động đăng nhập...');
    
    // Auto-login after 1.5s
    setTimeout(() => {
      login(newUser, false);
      navigate('/');
    }, 1500);
  };

  // Handle Forgot Password Submit
  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const emailClean = forgotEmail.trim().toLowerCase();
    if (!validateEmail(emailClean)) {
      setForgotError('Email không đúng định dạng!');
      return;
    }

    const users = HomerAPI.getUsers();
    const userExists = users.some(u => u.email.toLowerCase() === emailClean);

    if (!userExists) {
      setForgotError('Email không tồn tại trong hệ thống!');
      return;
    }

    setForgotSuccess('Yêu cầu khôi phục mật khẩu đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư!');
    setForgotEmail('');
  };

  return (
    <div className="pt-[120px] pb-stack-lg max-w-md mx-auto w-full px-margin-mobile flex flex-col justify-center min-h-[75vh] animate-scaleUp">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-8 shadow-xl space-y-6 text-left">
        
        {/* Logo and title */}
        <div className="text-center space-y-1">
          <div className="flex justify-center items-center gap-2 text-primary font-black text-lg">
            <span className="material-symbols-outlined text-[32px]">hotel</span>
            <span>Homer Complex</span>
          </div>
          <p className="text-xs text-on-surface-variant/70">Không gian sống thượng lưu, phục vụ chu đáo</p>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-outline-variant/20 font-bold text-xs select-none">
          <button 
            onClick={() => { setActiveTab('login'); setLoginError(''); }}
            className={`flex-1 py-3 text-center transition-all border-b-2 ${
              activeTab === 'login' 
                ? 'text-primary border-primary font-extrabold' 
                : 'text-on-surface-variant/60 border-transparent hover:text-on-surface'
            }`}
          >
            ĐĂNG NHẬP
          </button>
          <button 
            onClick={() => { setActiveTab('register'); setRegError(''); }}
            className={`flex-1 py-3 text-center transition-all border-b-2 ${
              activeTab === 'register' 
                ? 'text-primary border-primary font-extrabold' 
                : 'text-on-surface-variant/60 border-transparent hover:text-on-surface'
            }`}
          >
            ĐĂNG KÝ
          </button>
        </div>

        {/* LOGIN FORM */}
        {activeTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            {loginError && (
              <div className="bg-red-50 border border-red-200 text-error p-3 rounded-xl font-semibold leading-relaxed">
                {loginError}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Email đăng nhập *</label>
              <input 
                type="email" 
                placeholder="Ví dụ: customer@homer.com" 
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Mật khẩu *</label>
              <input 
                type="password" 
                placeholder="Mật khẩu của bạn" 
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between font-semibold">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-primary focus:ring-primary border-outline-variant w-4 h-4"
                />
                <span className="text-on-surface-variant/80">Ghi nhớ đăng nhập</span>
              </label>
              <button 
                type="button" 
                onClick={() => { setShowForgotModal(true); setForgotError(''); setForgotSuccess(''); }}
                className="text-primary hover:underline focus:outline-none"
              >
                Quên mật khẩu?
              </button>
            </div>

            <button 
              type="submit"
              className="w-full py-3 bg-primary text-on-primary font-bold rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity uppercase tracking-wider text-xs font-black mt-2"
            >
              Đăng nhập tài khoản
            </button>
          </form>
        )}

        {/* REGISTER FORM */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
            {regError && (
              <div className="bg-red-50 border border-red-200 text-error p-3 rounded-xl font-semibold leading-relaxed">
                {regError}
              </div>
            )}
            {regSuccess && (
              <div className="bg-green-50 border border-green-200 text-success p-3 rounded-xl font-semibold leading-relaxed">
                {regSuccess}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Họ và tên *</label>
              <input 
                type="text" 
                placeholder="Ví dụ: Nguyễn Văn A" 
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
                className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Email liên hệ *</label>
              <input 
                type="email" 
                placeholder="Ví dụ: user@example.com" 
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
                className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Mật khẩu mới *</label>
              <input 
                type="password" 
                placeholder="Mật khẩu tối thiểu từ 6 ký tự" 
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
                className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-semibold text-on-surface-variant">Xác nhận mật khẩu *</label>
              <input 
                type="password" 
                placeholder="Nhập lại mật khẩu mới" 
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                required
                className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none"
              />
            </div>

            <button 
              type="submit"
              className="w-full py-3 bg-primary text-on-primary font-bold rounded-2xl shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity uppercase tracking-wider text-xs font-black mt-2"
            >
              Đăng ký tài khoản
            </button>
          </form>
        )}

      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/55 z-[200] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 shadow-2xl w-full max-w-sm animate-scaleUp space-y-4 text-left">
            <div className="flex justify-between items-center pb-2 border-b border-outline-variant/10">
              <span className="font-bold text-xs text-on-surface uppercase tracking-wider">Khôi phục mật khẩu</span>
              <button 
                onClick={() => setShowForgotModal(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
              {forgotError && (
                <div className="bg-red-50 border border-red-200 text-error p-3 rounded-xl font-semibold leading-relaxed">
                  {forgotError}
                </div>
              )}
              {forgotSuccess && (
                <div className="bg-green-50 border border-green-200 text-success p-3 rounded-xl font-semibold leading-relaxed">
                  {forgotSuccess}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-on-surface-variant">Email tài khoản cần khôi phục *</label>
                <input 
                  type="email" 
                  placeholder="Ví dụ: your_email@gmail.com" 
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required={!forgotSuccess}
                  disabled={forgotSuccess}
                  className="rounded-xl border-outline-variant bg-transparent focus:border-primary focus:ring-primary py-2.5 px-3 focus:outline-none disabled:opacity-50 disabled:bg-surface-container"
                />
              </div>

              {!forgotSuccess ? (
                <button 
                  type="submit"
                  className="w-full py-2.5 bg-primary text-on-primary font-bold rounded-xl shadow-sm hover:opacity-90 transition-all font-black text-xs mt-2"
                >
                  Gửi yêu cầu khôi phục
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={() => setShowForgotModal(false)}
                  className="w-full py-2.5 bg-on-surface text-surface font-bold rounded-xl shadow-sm hover:opacity-90 transition-all font-black text-xs mt-2"
                >
                  Đóng cửa sổ
                </button>
              )}
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
