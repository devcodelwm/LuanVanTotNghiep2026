import { Link } from 'react-router-dom';

const Logo = ({ onHomeClick }) => (
  <Link
    to="/"
    onClick={onHomeClick}
    className="flex h-full items-center gap-3 shrink-0 text-primary"
  >
    <span className="material-symbols-outlined text-[36px] leading-none">home</span>
    <span className="hidden sm:block text-[32px] leading-none font-black">Homer</span>
  </Link>
);

export default Logo;
