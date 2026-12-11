# Bản đồ dân cư và hạ tầng

Mở index.html để xem sáu lớp dữ liệu xuất từ QGIS. Dữ liệu và thư viện bản đồ
được lưu trong thư mục này nên có thể dùng nền trống khi không có Internet.

Để dùng tất cả các chế độ nền, mở PowerShell trong thư mục dự án và chạy:

    python -m http.server 8000 --bind 127.0.0.1

Sau đó mở http://127.0.0.1:8000/ trong trình duyệt. Nền đường phố OpenStreetMap
và nền vệ tinh Esri World Imagery cần kết nối Internet. Khi mở index.html trực
tiếp từ ổ đĩa, tùy chọn nền đường phố sẽ bị tắt vì máy chủ tile OpenStreetMap
yêu cầu trình duyệt gửi thông tin trang giới thiệu (HTTP Referer).

Mở bảng Lớp bản đồ để bật/tắt lớp, xem Chú giải và đổi nền. Bấm vào một cụm
điểm dân cư để phóng to hoặc tách các điểm ở mức zoom cao nhất. Bấm vào một
đối tượng để xem thuộc tính. Về toàn vùng đưa bản đồ về khung nhìn bao quát
khu vực dữ liệu. Tọa độ hiển thị theo thứ tự kinh độ, vĩ độ (WGS 84).

Trong bảng Lớp bản đồ, nhập tên có dấu hoặc không dấu để tìm điểm dân cư và
đơn vị hành chính; chọn kết quả để phóng bản đồ đến đối tượng và xem thông tin.
Tìm kiếm dùng dữ liệu đi kèm nên vẫn hoạt động khi ngoại tuyến. Có thể lọc
điểm dân cư theo đơn vị hành chính và loại địa điểm; số lượng kết quả cập nhật
theo bộ lọc.

Bấm vào một đơn vị hành chính trên bản đồ (hoặc chọn từ ô tìm kiếm) để xem
thống kê tổng số điểm dân cư và phân loại theo từng loại địa điểm, kèm nút lọc
nhanh các điểm thuộc khu vực đó. Dùng hai nút Đo khoảng cách và Đo diện tích ở
góc trên bên trái để chấm nhiều điểm đo độ dài (m/km) hoặc khoanh vùng tính
diện tích (ha, km²) và chu vi; hỗ trợ hoàn tác, nhấp đúp hoặc bấm điểm đầu để
kết thúc và hoạt động hoàn toàn ngoại tuyến.

Khi đăng lên máy chủ web, giữ nguyên cấu trúc và tải lên toàn bộ thư mục.
