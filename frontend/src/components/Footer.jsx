import React, { useState } from 'react';

const Footer = () => {
  const [modal, setModal] = useState({ show: false, title: '', content: '' });

  const footerData = {
    policy: {
      title: "Chính sách hủy phòng tại Homer Complex",
      content: (
        <>
          <p className="mb-2"><strong>1. Quy định chung về hủy phòng:</strong></p>
          <p className="mb-3">Tất cả các yêu cầu hủy đặt phòng phải được thực hiện trực tuyến thông qua hệ thống quản lý đặt phòng của khách hàng hoặc liên hệ trực tiếp với bộ phận chăm sóc khách hàng.</p>
          
          <p className="mb-2"><strong>2. Các mốc thời gian và mức hoàn cọc:</strong></p>
          <ul className="list-disc pl-5 mb-3 space-y-1">
            <li><strong>Hủy trước hơn 7 ngày so với ngày check-in:</strong> Khách hàng được hoàn trả 100% số tiền đã đặt cọc (hoặc được bảo lưu cho lần đặt phòng tiếp theo tùy chọn).</li>
            <li><strong>Hủy trong vòng từ 3 đến 7 ngày trước ngày check-in:</strong> Khách hàng được hoàn trả 50% số tiền đã đặt cọc.</li>
            <li><strong>Hủy trong vòng dưới 3 ngày trước ngày check-in:</strong> Khách hàng sẽ không được hoàn trả khoản tiền đặt cọc (0% hoàn cọc) do căn hộ đã được giữ chỗ cố định.</li>
          </ul>
          
          <p className="mb-2"><strong>3. Trường hợp bất khả kháng:</strong></p>
          <p className="mb-3">Trong các trường hợp thiên tai, dịch bệnh hoặc các lý do khẩn cấp quốc gia khác dẫn đến việc không thể thực hiện chuyến đi, Homer Complex hỗ trợ bảo lưu 100% giá trị cọc của khách hàng trong vòng 12 tháng kể từ ngày thông báo hủy.</p>
          
          <p className="mb-2"><strong>4. Quy trình nhận tiền hoàn cọc:</strong></p>
          <p className="mb-3">Số tiền hoàn cọc sẽ được chuyển khoản trực tiếp lại vào tài khoản ngân hàng của quý khách trong vòng 3 đến 5 ngày làm việc kể từ thời điểm yêu cầu hủy được xác nhận.</p>
        </>
      )
    },
    support: {
      title: "Trung tâm Hỗ trợ Khách hàng Homer Complex",
      content: (
        <>
          <p className="mb-3">Chào mừng bạn đến với trung tâm hỗ trợ của Homer Complex. Chúng tôi luôn sẵn sàng hỗ trợ quý khách 24/7.</p>
          
          <p className="mb-2"><strong>1. Kênh liên hệ nhanh:</strong></p>
          <ul className="list-disc pl-5 mb-3 space-y-1">
            <li><strong>Hotline chăm sóc khách hàng:</strong> 1900 8888 (24/7, cước cuộc gọi 1.000đ/phút)</li>
            <li><strong>Email hỗ trợ kỹ thuật và dịch vụ:</strong> support@homer.com</li>
            <li><strong>Địa chỉ văn phòng quản lý:</strong> Quần thể Homer Complex, Khu đô thị mới Thủ Thiêm, TP. Thủ Đức, TP. Hồ Chí Minh.</li>
          </ul>
          
          <p className="mb-2"><strong>2. Các câu hỏi thường gặp (FAQs):</strong></p>
          <p className="mb-1"><strong>Q: Giờ nhận phòng (check-in) và trả phòng (check-out) là khi nào?</strong></p>
          <p className="mb-3">A: Giờ nhận phòng tiêu chuẩn là từ 14:00 và giờ trả phòng là trước 12:00 trưa ngày hôm sau.</p>
          <p className="mb-1"><strong>Q: Tôi có được mang theo thú cưng không?</strong></p>
          <p className="mb-3">A: Tùy từng loại căn hộ sẽ có chính sách riêng. Vui lòng kiểm tra kỹ chi tiết tiện ích "Thân thiện với thú cưng" của phòng hoặc liên hệ bộ phận hỗ trợ trước khi đặt.</p>
          <p className="mb-1"><strong>Q: Làm thế nào để thanh toán số tiền còn lại sau khi đặt cọc?</strong></p>
          <p className="mb-3">A: Bạn có thể thanh toán bằng tiền mặt hoặc chuyển khoản/quẹt thẻ ngay khi làm thủ tục check-in tại quầy lễ tân.</p>
        </>
      )
    }
  };

  const openModal = (type, e) => {
    e.preventDefault();
    const data = footerData[type];
    if (data) {
      setModal({ show: true, title: data.title, content: data.content });
    }
  };

  const closeModal = () => {
    setModal({ show: false, title: '', content: '' });
  };

  return (
    <>
      <footer className="w-full bg-[#f8f9ff] border-t border-outline-variant/30 py-4">
        <div className="px-margin-mobile md:px-margin-desktop flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <a
              href="#"
              aria-label="Facebook"
              className="w-8 h-8 rounded-full border border-outline-variant/60 flex items-center justify-center text-on-surface hover:text-primary hover:border-primary transition-colors"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
                <path d="M14 8.5h2.2V5.1c-.4-.1-1.7-.2-3.2-.2-3.1 0-5.2 1.9-5.2 5.4v3H4.5V17h3.3v7H12v-7h3.3l.5-3.7H12v-2.6c0-1.1.3-2.2 2-2.2z" />
              </svg>
            </a>
            <a
              href="#"
              aria-label="Instagram"
              className="w-8 h-8 rounded-full border border-outline-variant/60 flex items-center justify-center text-on-surface hover:text-primary hover:border-primary transition-colors"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-none stroke-current stroke-2">
                <rect x="4" y="4" width="16" height="16" rx="4" />
                <circle cx="12" cy="12" r="3.5" />
                <circle cx="16.8" cy="7.2" r="0.8" className="fill-current stroke-none" />
              </svg>
            </a>
            <a
              href="#"
              aria-label="Zalo"
              className="w-8 h-8 rounded-full border border-outline-variant/60 flex items-center justify-center text-on-surface hover:text-primary hover:border-primary transition-colors"
            >
              <span className="text-[10px] font-black leading-none">Zalo</span>
            </a>
          </div>
          <div className="flex items-center gap-6">
            <a
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors underline-offset-4 hover:underline cursor-pointer"
              onClick={(e) => openModal('support', e)}
              href="#"
            >
              Hỗ trợ
            </a>
            <a
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors underline-offset-4 hover:underline cursor-pointer"
              onClick={(e) => openModal('policy', e)}
              href="#"
            >
              Chính sách hủy phòng
            </a>
            <div className="hidden md:flex items-center gap-2 ml-4">
              <span className="material-symbols-outlined text-sm text-on-surface">location_on</span>
              <span className="font-label-md text-on-surface font-semibold">
                Quần thể Homer Thủ Đức HCM
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {modal.show && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] transition-opacity duration-300"
          onClick={closeModal}
        >
          <div
            className="bg-surface-container-lowest border border-outline-variant rounded-3xl shadow-2xl p-6 w-[500px] max-w-[90vw] animate-scaleUp cursor-default flex flex-col gap-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-outline-variant/30">
              <h3 className="font-bold text-lg text-on-surface">{modal.title}</h3>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="text-xs text-on-surface-variant leading-relaxed max-h-[350px] overflow-y-auto pr-2 space-y-3 font-medium">
              {modal.content}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Footer;
