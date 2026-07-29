const AmenityList = ({
  amenities = [],
  getAmenity = (value) => ({ icon: 'check_circle', label: value }),
  className = ''
}) => {
  return (
    <div className={['grid grid-cols-1 md:grid-cols-2 gap-4', className].filter(Boolean).join(' ')}>
      {amenities.map((amenity) => {
        const item = getAmenity(amenity);
        return (
          <div key={amenity} className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/10 font-medium">
            <span className="material-symbols-outlined text-primary text-[22px]">{item.icon}</span>
            <span className="text-xs text-on-surface-variant">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
};

export default AmenityList;
