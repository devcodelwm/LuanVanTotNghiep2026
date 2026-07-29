import { Link } from 'react-router-dom';

const Unauthorized = () => (
  <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
    <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 shadow-lg">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-error-container text-error">
        <span className="material-symbols-outlined">lock</span>
      </div>
      <h1 className="text-lg font-bold text-on-surface">Không có quyền truy cập</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Tài khoản hiện tại không có quyền mở trang này.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary"
      >
        Về trang chủ
      </Link>
    </div>
  </div>
);

export default Unauthorized;
