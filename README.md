# Lâu Đài Xanh
npm install && npm run dev

Thông tin và HTML: src/sections.json. Tương tác, Google Calendar: src/main.jsx. CSS bổ sung: src/extra.css. Ảnh: public/assets/7P1A*.webp.
Hai bản đồ nhà trai và nhà gái đã được nhúng trong `src/main.jsx`. Hộp quà chưa có tài khoản thật. Google Calendar mặc định mỗi sự kiện 2 giờ; điều chỉnh nếu cần.

## V4
Music: replace public/music/wedding.mp3 or edit src/wedding-config.js. Music starts on opening the invitation; toggle at bottom right. Included audio is an original short synthesized instrumental loop.
Gift: edit giftAccounts in src/wedding-config.js; place your actual QR images in public/assets and set qr to /assets/your-qr.png. Demo bank details intentionally not used.

## Trang quản lý

- `/quan-ly/loi-chuc`: xem và xóa lời chúc.
- `/quan-ly/xac-nhan`: xem khách tham gia, không tham gia và tổng số người.

Lời chúc và RSVP dùng chung API trong `server.js`, lưu tập trung tại `data/wedding-data.json`. Dữ liệu `localStorage` cũ được tự động chuyển lên API một lần.

## Chạy production

```bash
npm run build
npm start
```

Cần deploy bằng dịch vụ chạy Node.js có ổ đĩa lưu bền vững (VPS, Railway volume, Render disk...). Không deploy riêng thư mục `dist` như website tĩnh, vì như vậy API và dữ liệu dùng chung sẽ không hoạt động. Có thể đặt biến `WEDDING_DATA_DIR` để chọn thư mục lưu dữ liệu bền vững trên server.
