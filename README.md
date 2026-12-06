# Bloom & Brew — Tiệm Hoa Tươi & Cafe Hai Tầng (2D + 3D)

Website tham quan tương tác cho tiệm hoa tươi kiêm quán cà phê **Bloom & Brew**, xây dựng bằng **Vite + React + TypeScript + Three.js (`@react-three/fiber` / `@react-three/drei`) + Zustand + Tailwind CSS**.

## Tính năng chính
- **Trang chủ 2D tương tác (`Tour 2D`):** 6 góc chụp chuẩn 16:9 đồng bộ Sáng / Chiều / Tối (`webp`), chấm hotspot zoom chuyển cảnh, thanh thông tin cửa hàng (giờ mở cửa, địa chỉ, Google Maps, SĐT/Zalo), bộ lọc hoa theo dịp & ngân sách.
- **Không gian 3D hai tầng & phố đi bộ:** Hỗ trợ 4 phương án mặt bằng (`A–D`, tới `168m² × 2`), 3 chế độ camera (`Tour dẫn`, `Đi tự do` desktop/mobile joystick, `Tổng thể` nguyên mái & cắt mái theo tầng), `InstancedMesh` tối ưu draw calls và cài đặt đồ họa (`Bloom`, `Adaptive DPR`, `Perf HUD`).
- **Tự cắm bó hoa 3D & Giỏ đặt gộp:** Chọn đến 15 cành hoa, giấy gói, viết thiệp, xuất ảnh PNG, **chia sẻ công thức qua URL (`?bouquet=1&...`)**, và gộp hoa + cafe/bánh + đặt bàn vào 1 đơn gửi Zalo.

## Lệnh phát triển & Deploy
```bash
npm install
npm run dev      # Chạy local dev server
npm test         # Chạy toàn bộ Vitest unit tests
npm run build    # Kiểm tra TypeScript và build thư mục tĩnh dist/
npm run preview  # Xem trước bản build production
```

Thư mục `dist/` đã kèm sẵn `public/_redirects` và `public/_headers`, sẵn sàng deploy lên **Cloudflare Pages**, **Netlify**, hoặc **Vercel**.

- **Founder:** Đặng Việt Nhơn (món quà từ Lưu Phạm Toàn)
- **Địa chỉ:** 24 Trương Văn Thành, Phường Tăng Nhơn Phú, TP. Hồ Chí Minh · **SĐT/Zalo:** `0824596459`
