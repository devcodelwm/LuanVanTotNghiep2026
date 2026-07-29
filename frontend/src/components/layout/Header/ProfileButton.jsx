const ProfileButton = ({
  isLoggedIn,
  userName,
  userEmail,
  avatar,
  initials,
  onClick
}) => {
  if (isLoggedIn) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex items-center gap-3 rounded-full hover:bg-surface-container/70 py-1.5 pl-2 pr-2 transition-colors min-w-0"
      >
        <span className="hidden xl:block max-w-[190px] truncate text-[18px] text-on-surface">
          Xin chào, <strong>{userName || userEmail}</strong>
        </span>
        <span className="w-[52px] h-[52px] rounded-full bg-surface-container-high text-primary font-bold flex items-center justify-center overflow-hidden shrink-0">
          {avatar ? <img src={avatar} alt={userName || 'User'} className="w-full h-full object-cover" /> : initials}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-[56px] h-[56px] rounded-full border border-outline-variant bg-surface-container-lowest hover:bg-surface-container flex items-center justify-center text-on-surface transition-colors"
    >
      <span className="material-symbols-outlined text-[30px]">person</span>
    </button>
  );
};

export default ProfileButton;
