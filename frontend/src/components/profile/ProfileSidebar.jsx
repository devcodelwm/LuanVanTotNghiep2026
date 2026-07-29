const ProfileSidebar = ({
  avatarSrc,
  avatarInitials = 'U',
  name,
  email,
  joinYear,
  favoritesCount = 0,
  onAvatarUpload
}) => {
  return (
    <aside className="rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <label className="group relative h-28 w-28 cursor-pointer overflow-hidden rounded-full border-4 border-surface-container bg-primary/10 shadow-sm">
          {avatarSrc ? (
            <img src={avatarSrc} alt={name || 'Avatar'} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-extrabold text-primary">
              {avatarInitials}
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-scrim/60 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <span className="material-symbols-outlined">photo_camera</span>
          </span>
          <input type="file" accept="image/*" className="hidden" onChange={onAvatarUpload} />
        </label>

        <h3 className="mt-4 max-w-[240px] truncate text-lg font-extrabold text-on-surface">{name}</h3>
        <p className="mt-1 max-w-[240px] truncate text-sm font-medium text-on-surface-variant">{email}</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-surface-container p-3 text-center">
          <p className="text-sm font-black text-primary">{favoritesCount}</p>
          <p className="mt-1 text-[11px] font-bold uppercase text-on-surface-variant">Yêu thích</p>
        </div>
        <div className="rounded-lg bg-surface-container p-3 text-center">
          <p className="text-sm font-black text-primary">{joinYear || new Date().getFullYear()}</p>
          <p className="mt-1 text-[11px] font-bold uppercase text-on-surface-variant">Tham gia</p>
        </div>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
