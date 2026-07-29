import React, { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { useNotification } from '../../contexts/useNotification';
import { userService } from '../../services';
import { consumeRedirectAfterLogin } from '../../services/apiStore';
import Header from '../../components/Header';
import Footer from '../../components/Footer';

const getRedirectTarget = (role = 'user', from = '') => {
  const redirectUrl = from || consumeRedirectAfterLogin();

  if (role === 'admin') return '/admin';
  if (role === 'manager') return '/manager';

  if (!redirectUrl) return '/';
  if (redirectUrl.startsWith('/') && !redirectUrl.includes('.html')) return redirectUrl;

  if (redirectUrl.includes('room.html')) {
    const params = new URLSearchParams(redirectUrl.split('?')[1]);
    const isCheckout = params.get('cart_checkout') === 'true';
    const idVal = params.get('id');
    return isCheckout ? `/homestay/cart?cart_checkout=true` : `/homestay/${idVal}`;
  }
  if (redirectUrl.includes('profile.html')) return '/profile';
  if (redirectUrl.includes('bookings.html') || redirectUrl.includes('history.html')) return '/bookings';
  if (redirectUrl.includes('admin.html')) return '/admin';
  if (redirectUrl.includes('manager.html')) return '/manager';
  return '/';
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, isLoggedIn, userRole } = useAuth();
  const { showToast } = useNotification();

  // Tab State: 'login' | 'register'
  const [activeTab, setActiveTab] = useState('login');

  // Error Banner State
  const [errorMsg, setErrorMsg] = useState('');

  // Form Inputs: Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Form Inputs: Register
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirmPassword, setShowRegisterConfirmPassword] = useState(false);
  const [registerStep, setRegisterStep] = useState('details');
  const [registerOtp, setRegisterOtp] = useState('');
  const [registerOtpExpiresAt, setRegisterOtpExpiresAt] = useState(null);
  const [registerOtpTimeLeft, setRegisterOtpTimeLeft] = useState(0);
  const [isRegisterSubmitting, setIsRegisterSubmitting] = useState(false);

  // Forgot Password Modal
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotPassword, setForgotPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isForgotSubmitting, setIsForgotSubmitting] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);
  const [otpTimeLeft, setOtpTimeLeft] = useState(0);

  // Redirect checking on load
  useEffect(() => {
    if (isLoggedIn) {
      navigate(getRedirectTarget(userRole, location.state?.from), { replace: true });
      return;
    }
    const tabParam = searchParams.get('tab');
    if (tabParam === 'register') {
      setActiveTab('register');
    } else {
      setActiveTab('login');
    }
  }, [searchParams, isLoggedIn, navigate, userRole, location.state]);

  useEffect(() => {
    if (!isForgotModalOpen || forgotStep !== 'otp' || !otpExpiresAt) {
      return undefined;
    }

    const updateOtpTimer = () => {
      const secondsLeft = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000));
      setOtpTimeLeft(secondsLeft);

      if (secondsLeft <= 0) {
        setIsForgotModalOpen(false);
        setForgotStep('email');
        setForgotOtp('');
        setForgotPassword('');
        setForgotConfirmPassword('');
        setOtpExpiresAt(null);
        setOtpTimeLeft(0);
        setActiveTab('login');
        setErrorMsg('Mã OTP đã hết hạn. Vui lòng bấm Quên mật khẩu để gửi mã mới.');
      }
    };

    updateOtpTimer();
    const timerId = window.setInterval(updateOtpTimer, 1000);
    return () => window.clearInterval(timerId);
  }, [forgotStep, isForgotModalOpen, otpExpiresAt]);

  useEffect(() => {
    if (registerStep !== 'otp' || !registerOtpExpiresAt) {
      return undefined;
    }

    const updateRegisterOtpTimer = () => {
      const secondsLeft = Math.max(0, Math.ceil((registerOtpExpiresAt - Date.now()) / 1000));
      setRegisterOtpTimeLeft(secondsLeft);

      if (secondsLeft <= 0) {
        setRegisterStep('details');
        setRegisterOtp('');
        setRegisterOtpExpiresAt(null);
        setErrorMsg('Mã OTP đăng ký đã hết hạn. Vui lòng gửi mã mới.');
      }
    };

    updateRegisterOtpTimer();
    const timerId = window.setInterval(updateRegisterOtpTimer, 1000);
    return () => window.clearInterval(timerId);
  }, [registerStep, registerOtpExpiresAt]);

  const formatOtpTimeLeft = (seconds) => {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remainSeconds = safeSeconds % 60;
    return `${minutes}:${String(remainSeconds).padStart(2, '0')}`;
  };

  // Handle Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const email = loginEmail.trim();
    const password = loginPassword.trim();

    if (!email || !password) {
      setErrorMsg('Vui lòng nhập email và mật khẩu!');
      return;
    }

    try {
      const matchedUser = await userService.loginWithApi(email, password);

      if (matchedUser.isLocked) {
        setErrorMsg('Tài khoản của bạn đã bị khóa vì vi phạm điều khoản!');
        return;
      }

      // Login trigger in Context
      flushSync(() => {
        login(matchedUser.email, matchedUser.name, matchedUser.role || 'user', rememberMe);
      });

      // Create isolated profile data if missing
      if (!userService.hasProfile(matchedUser.email)) {
        const profile = matchedUser.profile && typeof matchedUser.profile === 'object' ? matchedUser.profile : {};
        userService.saveProfile(matchedUser.email, {
          ...profile,
          name: profile.name || matchedUser.name || '',
          email: matchedUser.email,
          phone: profile.phone || matchedUser.phone || '',
          bio: profile.bio || ''
        });
      }

      showToast('Đăng nhập thành công!');

      navigate(getRedirectTarget(matchedUser.role || 'user', location.state?.from));
    } catch (error) {
      console.warn('API login failed:', error);
      const validationMessages = Object.values(error?.response?.errors || {}).flat().join(' ');
      if (validationMessages.toLowerCase().includes('tài khoản đã bị khóa')) {
        setErrorMsg('Tài khoản đã bị khóa.');
      } else {
        setErrorMsg('Email hoặc mật khẩu không chính xác!');
      }
    }
  };

  // Handle Register Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const name = registerName.trim();
    const email = registerEmail.trim();
    const password = registerPassword.trim();
    const confirmPassword = registerConfirmPassword.trim();

    if (!name || !email || !password || !confirmPassword) {
      setErrorMsg('Vui lòng điền đầy đủ thông tin đăng ký!');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMsg('Định dạng email không hợp lệ!');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Mật khẩu đăng ký phải từ 6 ký tự trở lên!');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Nhập lại mật khẩu không khớp hoàn toàn!');
      return;
    }

    const users = userService.getUsers();

    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      setErrorMsg('Email này đã được sử dụng để đăng ký tài khoản!');
      return;
    }

    setIsRegisterSubmitting(true);
    try {
      const result = await userService.requestRegistrationOtp({ name, email, password });
      const expiresInMinutes = Number(result?.expiresInMinutes || 5);
      setRegisterEmail(result?.email || email);
      setRegisterStep('otp');
      setRegisterOtp('');
      setRegisterOtpExpiresAt(Date.now() + expiresInMinutes * 60 * 1000);
      setRegisterOtpTimeLeft(expiresInMinutes * 60);
      showToast('Mã OTP đã được gửi đến email của bạn!');
    } catch (error) {
      console.warn('Could not send registration OTP:', error);
      setErrorMsg('Không thể gửi OTP. Email có thể đã tồn tại hoặc hệ thống gửi mail đang lỗi.');
    } finally {
      setIsRegisterSubmitting(false);
    }
  };

  const handleRegisterOtpSubmit = async (e) => {
    e.preventDefault();
    const email = registerEmail.trim();
    const otp = registerOtp.trim();

    if (registerOtpTimeLeft <= 0) {
      setErrorMsg('Mã OTP đăng ký đã hết hạn. Vui lòng gửi mã mới.');
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setErrorMsg('Mã OTP phải gồm đúng 6 chữ số.');
      return;
    }

    setErrorMsg('');
    setIsRegisterSubmitting(true);

    try {
      const registeredUser = await userService.verifyRegistrationOtp({ email, otp });

      setLoginEmail(registeredUser.email || email);
      setLoginPassword('');
      setRegisterPassword('');
      setRegisterConfirmPassword('');
      setRegisterOtp('');
      setRegisterStep('details');
      setActiveTab('login');
      showToast('Đăng ký tài khoản thành công. Vui lòng đăng nhập!');
      navigate('/login?tab=login', { replace: true });
    } catch (error) {
      console.warn('Could not verify registration OTP:', error);
      const otpErrors = error?.response?.errors || {};
      if (otpErrors.otp_locked) {
        setRegisterStep('details');
        setRegisterName('');
        setRegisterEmail('');
        setRegisterPassword('');
        setRegisterConfirmPassword('');
        setRegisterOtp('');
        setRegisterOtpExpiresAt(null);
        setRegisterOtpTimeLeft(0);
        setErrorMsg('Bạn đã nhập sai quá nhiều lần, vui lòng đăng ký lại');
      } else if (otpErrors.otp_expired) {
        setErrorMsg('OTP đã hết hạn');
      } else {
        setErrorMsg('OTP không đúng');
      }
    } finally {
      setIsRegisterSubmitting(false);
    }
  };

  // Handle Forgot Password Submit
  const resetForgotModal = () => {
    setIsForgotModalOpen(false);
    setForgotStep('email');
    setForgotEmail('');
    setForgotOtp('');
    setForgotPassword('');
    setForgotConfirmPassword('');
    setForgotError('');
    setIsForgotSubmitting(false);
    setOtpExpiresAt(null);
    setOtpTimeLeft(0);
  };

  const openForgotModal = () => {
    setForgotStep('email');
    setForgotOtp('');
    setForgotPassword('');
    setForgotConfirmPassword('');
    setForgotError('');
    setOtpExpiresAt(null);
    setOtpTimeLeft(0);
    setIsForgotModalOpen(true);
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const email = forgotEmail.trim();
    if (!email) return;

    setForgotError('');
    setIsForgotSubmitting(true);

    try {
      const resetInfo = await userService.requestPasswordResetOtp(email);
      const expiresInMinutes = Number(resetInfo?.expiresInMinutes || 5);
      setForgotEmail(email);
      setForgotStep('otp');
      setOtpExpiresAt(Date.now() + expiresInMinutes * 60 * 1000);
      setOtpTimeLeft(expiresInMinutes * 60);
      showToast('Mã OTP đã được gửi đến email của bạn!');
    } catch (error) {
      console.warn('Could not send password reset OTP:', error);
      setForgotError('Email không tồn tại hoặc không thể gửi OTP. Vui lòng kiểm tra lại.');
    } finally {
      setIsForgotSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    const email = forgotEmail.trim();
    const otp = forgotOtp.trim();
    const password = forgotPassword.trim();
    const confirmPassword = forgotConfirmPassword.trim();

    if (otpTimeLeft <= 0) {
      setForgotError('Mã OTP đã hết hạn. Vui lòng gửi lại mã mới.');
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setForgotError('Mã OTP phải gồm đúng 6 chữ số.');
      return;
    }

    if (password.length < 6) {
      setForgotError('Mật khẩu mới phải từ 6 ký tự trở lên.');
      return;
    }

    if (password !== confirmPassword) {
      setForgotError('Nhập lại mật khẩu mới không khớp.');
      return;
    }

    setForgotError('');
    setIsForgotSubmitting(true);

    try {
      await userService.resetPasswordWithOtp({ email, otp, password });
      setLoginEmail(email);
      setLoginPassword('');
      resetForgotModal();
      showToast('Đổi mật khẩu thành công. Vui lòng đăng nhập lại!');
    } catch (error) {
      console.warn('Could not reset password with OTP:', error);
      setForgotError('Mã OTP không đúng, đã hết hạn hoặc không thể đổi mật khẩu.');
    } finally {
      setIsForgotSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-surface">
      <Header />

      <main className="flex-grow flex items-center justify-center p-4 pt-28 pb-16">
        {/* Card Container */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-xl p-6 w-full max-w-[500px] animate-scaleUp flex flex-col gap-4 text-left">
          
          {/* Logo segment */}
          <div className="flex flex-col items-center gap-1 text-center select-none">
            <span className="material-symbols-outlined text-primary text-[40px]">cottage</span>
            <h2 className="text-xl font-bold text-on-surface tracking-tight">Chào mừng đến với Homer</h2>
          </div>

          {/* Tab Selector */}
          <div className="flex border-b border-outline-variant select-none">
            <button
              onClick={() => { setActiveTab('login'); setErrorMsg(''); }}
              className={`flex-1 pb-2 text-sm font-semibold transition-all ${activeTab === 'login' ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant border-b-2 border-transparent hover:text-on-surface'}`}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => { setActiveTab('register'); setErrorMsg(''); }}
              className={`flex-1 pb-2 text-sm font-semibold transition-all ${activeTab === 'register' ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant border-b-2 border-transparent hover:text-on-surface'}`}
            >
              Đăng ký
            </button>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-3.5 bg-error-container text-error border border-error/20 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-scaleUp">
              <span className="material-symbols-outlined text-base">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Login Form */}
          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2 px-3"
                  placeholder="name@example.com"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">Mật khẩu</label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2 px-3 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface focus:outline-none flex items-center justify-center"
                    tabIndex="-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">{showLoginPassword ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs mt-1 select-none">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-primary focus:ring-primary border-outline-variant w-3.5 h-3.5"
                  />
                  <span className="text-on-surface-variant font-medium">Ghi nhớ đăng nhập</span>
                </label>
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); openForgotModal(); }}
                  className="text-primary hover:underline font-bold"
                >
                  Quên mật khẩu?
                </a>
              </div>
              <button
                type="submit"
                className="w-full bg-primary text-on-primary py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity mt-1"
              >
                Đăng nhập
              </button>
            </form>
          )}

          {/* Register Form */}
          {activeTab === 'register' && registerStep === 'details' && (
            <form onSubmit={handleRegisterSubmit} className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2 px-3"
                  placeholder="Nguyễn Văn A"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">Email</label>
                <input
                  type="email"
                  required
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2 px-3"
                  placeholder="name@example.com"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">Mật khẩu</label>
                <div className="relative">
                  <input
                    type={showRegisterPassword ? "text" : "password"}
                    required
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    className="w-full rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2 px-3 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface focus:outline-none flex items-center justify-center"
                    tabIndex="-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">{showRegisterPassword ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wide">Nhập lại MK</label>
                <div className="relative">
                  <input
                    type={showRegisterConfirmPassword ? "text" : "password"}
                    required
                    value={registerConfirmPassword}
                    onChange={(e) => setRegisterConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2 px-3 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterConfirmPassword(!showRegisterConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface focus:outline-none flex items-center justify-center"
                    tabIndex="-1"
                  >
                    <span className="material-symbols-outlined text-[18px]">{showRegisterConfirmPassword ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={isRegisterSubmitting}
                className="col-span-2 w-full bg-primary text-on-primary py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity mt-1 disabled:opacity-60"
              >
                  {isRegisterSubmitting ? 'Đang đăng ký...' : 'Đăng ký'}
              </button>
            </form>
          )}

          {activeTab === 'register' && registerStep === 'otp' && (
            <form onSubmit={handleRegisterOtpSubmit} className="flex flex-col gap-4">
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Nhập mã OTP 6 chữ số đã gửi đến <strong className="text-on-surface">{registerEmail}</strong> để hoàn tất đăng ký.
              </p>
              <div className="rounded-2xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary flex items-center justify-between">
                <span>Mã OTP hết hạn sau</span>
                <span className="font-black tabular-nums">{formatOtpTimeLeft(registerOtpTimeLeft)}</span>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Mã OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  autoFocus
                  value={registerOtp}
                  onChange={(e) => setRegisterOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="rounded-xl border border-outline-variant bg-transparent text-center text-lg font-bold tracking-[0.35em] focus:border-primary focus:ring-0 py-2.5 px-3"
                  placeholder="000000"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRegisterStep('details');
                    setRegisterOtp('');
                    setRegisterOtpExpiresAt(null);
                    setRegisterOtpTimeLeft(0);
                    setErrorMsg('');
                  }}
                  className="flex-1 border border-outline-variant py-3 rounded-xl font-bold text-sm hover:bg-surface-container transition-colors"
                >
                  Đổi thông tin
                </button>
                <button
                  type="submit"
                  disabled={isRegisterSubmitting || registerOtpTimeLeft <= 0}
                  className="flex-1 bg-primary text-on-primary py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {isRegisterSubmitting ? 'Đang xác thực...' : 'Xác nhận OTP'}
                </button>
              </div>
            </form>
          )}

        </div>
      </main>

      {/* --- Forgot Password Modal --- */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[150] transition-opacity duration-300">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[400px] max-w-[90vw] animate-scaleUp text-left flex flex-col gap-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
              <h3 className="font-bold text-lg text-on-surface">Khôi phục mật khẩu</h3>
              <button
                type="button"
                onClick={resetForgotModal}
                className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {forgotStep === 'email'
                ? 'Nhập email đã đăng ký. Hệ thống sẽ gửi mã OTP 6 chữ số, có hiệu lực trong 5 phút.'
                : `Nhập mã OTP đã gửi đến ${forgotEmail} và mật khẩu mới của bạn.`}
            </p>
            
            {forgotError && (
              <div className="p-3 bg-error-container text-error border border-error/20 rounded-2xl text-xs font-semibold">
                {forgotError}
              </div>
            )}

            {forgotStep === 'email' ? (
              <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Email của bạn</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2.5 px-3"
                    placeholder="name@example.com"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isForgotSubmitting}
                  className="w-full bg-primary text-on-primary py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity mt-2 disabled:opacity-60"
                >
                  {isForgotSubmitting ? 'Đang gửi...' : 'Gửi mã OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="flex flex-col gap-4">
                <div className="rounded-2xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary flex items-center justify-between">
                  <span>Mã OTP hết hạn sau</span>
                  <span className="font-black tabular-nums">{formatOtpTimeLeft(otpTimeLeft)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Mã OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="rounded-xl border border-outline-variant bg-transparent text-center text-lg font-bold tracking-[0.35em] focus:border-primary focus:ring-0 py-2.5 px-3"
                    placeholder="000000"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Mật khẩu mới</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={forgotPassword}
                    onChange={(e) => setForgotPassword(e.target.value)}
                    className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2.5 px-3"
                    placeholder="Tối thiểu 6 ký tự"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Nhập lại mật khẩu mới</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    className="rounded-xl border border-outline-variant bg-transparent text-sm focus:border-primary focus:ring-0 py-2.5 px-3"
                    placeholder="Nhập lại mật khẩu"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep('email');
                      setForgotOtp('');
                      setForgotPassword('');
                      setForgotConfirmPassword('');
                      setForgotError('');
                      setOtpExpiresAt(null);
                      setOtpTimeLeft(0);
                    }}
                    className="flex-1 border border-outline-variant py-3 rounded-xl font-bold text-sm hover:bg-surface-container transition-colors"
                  >
                    Đổi email
                  </button>
                  <button
                    type="submit"
                    disabled={isForgotSubmitting || otpTimeLeft <= 0}
                    className="flex-1 bg-primary text-on-primary py-3 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
                  >
                    {isForgotSubmitting ? 'Đang lưu...' : 'Đổi mật khẩu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default Login;
