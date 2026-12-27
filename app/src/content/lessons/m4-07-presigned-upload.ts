import type { Lesson } from '../../types';

export const m4_07_presigned_upload: Lesson = {
  slug: 'm4-07-presigned-upload',
  module: 4,
  order: 7,
  code: '4.7',
  title: 'Upload file lớn & Presigned URL',
  subtitle: 'Vì sao không bao giờ đẩy video 1 GB đi qua App Server — làm chủ kiến trúc Control Plane / Data Plane: xin Presigned URL → PUT thẳng lên S3/R2/MinIO, Multipart Upload song song, Resumable Upload (`tus`) và kiểm soát chi phí/bảo mật.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Sau bài học này, bạn có thể tự thiết kế luồng upload ảnh, tài liệu và video dung lượng lớn (từ vài chục MB tới hàng GB) đi thẳng từ trình duyệt/app lên AWS S3, Cloudflare R2 hoặc MinIO mà không làm nghẽn App Server, không sợ rớt mạng giữa chừng và không bị hacker đánh sập ví cloud.',
    applications: [
      {
        situation: 'Xây dựng tính năng đăng video sản phẩm cho sàn TMĐT (Shopee, TikTok Shop) hoặc nộp video bài giảng EdTech nặng 500 MB–2 GB',
        howYouUseIt: 'Tách Control Plane (App Server ký Presigned URL 1 KB) khỏi Data Plane (Client PUT thẳng lên S3/R2), kết hợp S3 Multipart Upload cắt mảnh 10 MB tải song song để tăng tốc gấp 4× và chịu được rớt Wi-Fi.',
      },
      {
        situation: 'Lưu trữ tài liệu nhạy cảm (ảnh CCCD eKYC, hợp đồng lao động, sao kê ngân hàng) trên Cloud Storage',
        howYouUseIt: 'Khóa Bucket Private 100% (chặn truy cập công khai), đặt tên file bằng UUID ngẫu nhiên và cấp **Presigned GET URL** sống đúng 60 giây chỉ sau khi App Server kiểm tra đúng quyền sở hữu của người xem.',
      },
      {
        situation: 'Điều tra sự cố hóa đơn AWS S3 tăng bất thường hoặc lỗi `CompleteMultipartUpload` trên trình duyệt',
        howYouUseIt: 'Cấu hình ngay S3 Lifecycle Rule `AbortIncompleteMultipartUpload` tự dọn mảnh upload bỏ dở sau 24 giờ, và khai báo `ExposeHeaders: ["ETag"]` trong CORS Policy của Bucket.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend / Mobile Developer', 'Cloud / Solutions Architect', 'DevOps / SRE'],
  },
  outcomes: [
    'Phân tích chính xác 3 lý do đẩy file lớn qua App Server (Proxy Upload) gây nhân đôi băng thông, cạn RAM/kết nối và dính lỗi `504 Gateway Timeout`',
    'Thiết kế trọn vẹn luồng Direct-to-Storage bằng **Presigned URL / Presigned POST Policy** (AWS S3, Cloudflare R2, MinIO) có khóa kích thước, kiểu file và TTL ngắn mà không lộ AWS Secret Key',
    'Làm chủ cơ chế **S3 Multipart Upload** (chia mảnh song song + thu thập `ETag` + `CompleteMultipartUpload`) và giao thức mở **Resumable Upload (`tus`)** để nối tiếp đúng byte khi rớt 4G/Wi-Fi',
    'Xây dựng hậu kỳ an toàn với **S3 Event Notification → Queue → Worker** (kiểm tra Magic Bytes, quét mã độc, nén video) kèm quy tắc dọn rác chi phí `AbortIncompleteMultipartUpload`',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt / App', sublabel: 'Video 1 GB', x: 130, y: 230 },
    { id: 'api', kind: 'server', label: 'App Server (API)', sublabel: 'Auth + Ký URL nhẹ', x: 470, y: 115 },
    { id: 's3', kind: 'cdn', label: 'Object Storage', sublabel: 'S3 / R2 / MinIO', x: 520, y: 345 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'fileKey + status', x: 840, y: 115 },
    { id: 'worker', kind: 'queue', label: 'Queue / Worker', sublabel: 'Quét virus & Nén video', x: 840, y: 345 },
  ],
  edges: [
    { from: 'client', to: 'api', label: '1. Xin Presigned URL (1 KB)' },
    { from: 'client', to: 's3', label: '2. PUT thẳng 1 GB lên S3!' },
    { from: 'api', to: 'db', label: 'Lưu metadata PENDING' },
    { from: 's3', to: 'worker', label: '3. S3 Event → Xử lý nền' },
    { from: 'worker', to: 'db', label: 'Đánh dấu READY' },
  ],
  steps: [
    {
      title: 'Vấn đề: Đẩy video 1 GB đi qua App Server (Proxy Upload) — công thức làm sập toàn hệ thống!',
      shortTitle: 'Nghẽn Proxy',
      phase: 'problem',
      body: 'Nếu 100 người dùng cùng bấm upload video 1 GB đi qua App Server (Node.js/Java) rồi App Server mới đẩy tiếp sang S3: băng thông mạng của máy chủ bị nhân đôi (100 GB vào + 100 GB ra), ổ đĩa tạm/RAM đầy ứ, và NGINX/Cloudflare lập tức cắt kết nối vì **Timeout 60–100 giây** (`504 Gateway Timeout`). Tệ nhất là mọi API đăng nhập, đặt hàng khác cũng chết lây vì hết sạch kết nối!',
      callouts: [
        { kind: 'key', title: 'Chi phí ẩn cực đắt của Proxy Upload', text: 'Bắt App Server làm "ống dẫn nước" cho file lớn khiến bạn trả tiền gấp đôi cho băng thông và phải thuê hàng chục máy chủ đắt đỏ chỉ để trung chuyển byte!' },
      ],
      visibleNodes: ['client', 'api', 's3'],
      highlight: ['api'],
      packets: [
        { from: 'client', to: 'api', type: 'error', label: 'POST 1 GB video → Nghẽn RAM & băng thông!' },
        { from: 'api', to: 's3', type: 'lost', label: '504 Gateway Timeout sau 60s!' },
      ],
      metrics: { 'Tải qua App Server': '100 GB (Quá tải!)', 'Rủi ro 504 Timeout': 'Rất cao' },
    },
    {
      title: 'Tư duy kiến trúc: Tách biệt Control Plane (điều khiển nhẹ) & Data Plane (dữ liệu nặng)',
      shortTitle: 'Tách 2 luồng',
      phase: 'setup',
      body: 'Để một App Server nhỏ bé 2 GB RAM vẫn phục vụ được hàng nghìn người tải video 4K cùng lúc, các kỹ sư tách hệ thống làm 2 luồng riêng biệt: **Control Plane** (App Server chỉ xác thực đăng nhập, kiểm tra hạn mức và cấp giấy phép vài trăm byte) và **Data Plane** (trình duyệt bắn thẳng hàng GB dữ liệu tới hạ tầng Object Storage chuyên dụng như AWS S3, Cloudflare R2 hoặc MinIO).',
      visibleNodes: ['client', 'api', 's3'],
      highlight: ['api', 's3'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Control Plane: Chỉ vài trăm byte JSON' },
        { from: 'client', to: 's3', type: 'event', label: 'Data Plane: Toàn bộ 1 GB đi thẳng Storage' },
      ],
      metrics: { 'Vai trò App Server': 'Xác thực & Cấp phép', 'Vai trò S3 / R2': 'Hứng băng thông khổng lồ' },
    },
    {
      title: 'Bước 1: Client gửi metadata siêu nhẹ (500 bytes) lên App Server xin "Vé tạm"',
      shortTitle: 'Xin Vé ký sẵn',
      phase: 'solution',
      body: 'Client KHÔNG gửi bất kỳ byte video nào lên App Server! Nó chỉ gửi `POST /v1/uploads/presign { filename, contentType: "video/mp4", sizeBytes: 52428800 }`. App Server kiểm tra phiên đăng nhập, kiểm tra dung lượng cho phép, tự sinh một `fileKey` ngẫu nhiên bằng **UUID** (tuyệt đối không dùng tên file thô của người dùng!) rồi ghi 1 bản ghi `PENDING` vào Database.',
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'POST /uploads/presign (500 bytes)' },
        { from: 'api', to: 'db', type: 'event', label: 'INSERT upload (key=uuid.mp4, status=PENDING)' },
      ],
      metrics: { 'Dữ liệu qua API': '≈ 500 bytes', 'Đặt tên Key': 'UUID ngẫu nhiên' },
    },
    {
      title: 'Bước 2: App Server ký Presigned URL cục bộ (0 ms mạng!) — Không bao giờ lộ Secret Key!',
      shortTitle: 'Ký cục bộ 0ms',
      phase: 'solution',
      body: 'Điều kỳ diệu: với Single PUT, App Server **không cần gọi mạng sang AWS S3** để xin URL! Nó chỉ dùng AWS Secret Key nằm an toàn trên Backend chạy hàm băm **AWS Signature Version 4 (HMAC-SHA256)** ngay trên CPU trong `< 1 ms` để tạo ra một URL chứa chữ ký tạm (`X-Amz-Signature=...`) chỉ có hiệu lực đúng **5 phút**, khóa chặt vào duy nhất 1 `fileKey`, 1 `Content-Type` và `Content-Length` cố định!',
      callouts: [
        { kind: 'myth', title: 'Xóa bỏ hiểu lầm bảo mật', text: 'AWS Secret Key KHÔNG BAO GIỜ rời khỏi Backend! Trình duyệt chỉ nhận được 1 đường dẫn dùng tạm 5 phút cho đúng 1 file duy nhất — không thể sửa sang file khác hay dịch ngược ra khóa bí mật.' },
      ],
      visibleNodes: ['client', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'api', to: 'client', type: 'response', label: '200 OK { uploadUrl (TTL 5p), fileKey }' },
      ],
      metrics: { 'Thời gian ký URL': '< 1 ms (HMAC cục bộ)', 'Thời hạn vé (TTL)': '300 giây (5 phút)' },
    },
    {
      title: 'Bước 3: Trình duyệt `PUT` thẳng file lên S3 / R2 / MinIO + Lưu ý cấu hình CORS!',
      shortTitle: 'PUT thẳng S3',
      phase: 'solution',
      body: 'Trình duyệt cầm `uploadUrl` và bắn thẳng HTTP `PUT` kèm dữ liệu file lên Object Storage (AWS S3 / Cloudflare R2 / MinIO). S3 tự tính lại chữ ký SigV4 để xác nhận đúng hạn 5 phút và đúng `Content-Type` đã ký, lưu file bền bỉ rồi trả `200 OK` kèm header `ETag`. Vì request đi sang domain khác, bạn **bắt buộc cấu hình CORS** trên Bucket cho phép method `PUT` và expose header `ETag`!',
      visibleNodes: ['client', 'api', 's3', 'db'],
      highlight: ['client', 's3'],
      packets: [
        { from: 'client', to: 's3', type: 'request', label: 'PUT https://r2.../uuid.mp4?X-Amz-Signature=...' },
        { from: 's3', to: 'client', type: 'response', label: '200 OK + ETag: "9b2cf535..."' },
      ],
      metrics: { 'Tải file qua App Server': '0 byte!', 'Header CORS quan trọng': 'ExposeHeaders: ["ETag"]' },
    },
    {
      title: 'Nâng cấp #1 cho file > 100 MB: S3 Multipart Upload cắt mảnh tải song song!',
      shortTitle: 'Cắt mảnh S3',
      phase: 'solution',
      body: 'Nếu video nặng 2 GB mà bị rớt mạng ở 95%, tải lại cả cục 2 GB bằng 1 lệnh `PUT` sẽ là cơn ác mộng! Với **S3 Multipart Upload**, App Server gọi `CreateMultipartUpload` lấy `uploadId`, trình duyệt cắt video thành 200 mảnh (mỗi mảnh 10 MB), tải **4–6 mảnh song song** (nhanh gấp 4×) và gom mã `ETag` của từng mảnh. Mảnh #188 rớt mạng → chỉ gửi lại đúng 10 MB đó rồi gọi `CompleteMultipartUpload` để S3 tự ghép!',
      callouts: [
        { kind: 'changed', title: 'Nhớ bật Lifecycle Rule dọn rác!', text: 'Nếu khách tải 80% rồi đóng tab bỏ đi, các mảnh chưa ghép sẽ **nằm ẩn trên S3 và bị tính phí mãi mãi**! Luôn bật quy tắc `AbortIncompleteMultipartUpload` tự xóa sau 1–3 ngày.' },
      ],
      visibleNodes: ['client', 'api', 's3'],
      highlight: ['client', 's3'],
      packets: [
        { from: 'client', to: 's3', type: 'request', label: 'PUT Part 1..4 song song (10 MB/mảnh)' },
        { from: 's3', to: 'client', type: 'response', label: 'Trả ETag từng mảnh' },
        { from: 'client', to: 'api', type: 'request', label: 'POST /complete (danh sách PartNumber + ETag)' },
      ],
      metrics: { 'Tốc độ upload': 'Tăng 3–5× (song song)', 'Rớt mạng ở 95%': 'Chỉ gửi lại 1 mảnh 10 MB' },
    },
    {
      title: 'Nâng cấp #2 cho mạng di động chập chờn: Giao thức mở Resumable Upload (`tus`)',
      shortTitle: 'Resume (tus)',
      phase: 'solution',
      body: 'Khi người dùng đang upload video trên điện thoại bước vào thang máy mất 4G, giao thức mở **`tus` (`tus.io`)** giúp nối tiếp chính xác tới từng byte mà không mất dù chỉ 1 MB đã gửi! Ngay khi có mạng lại, app gửi `HEAD /files/abc` hỏi *"Server đã nhận tới byte nào?"*, server trả `Upload-Offset: 52428800` → app lập tức gửi `PATCH` tiếp tục từ đúng byte thứ 52.428.800!',
      visibleNodes: ['client', 's3'],
      highlight: ['client', 's3'],
      packets: [
        { from: 'client', to: 's3', type: 'request', label: 'HEAD /files/abc (Hỏi vị trí đã nhận)' },
        { from: 's3', to: 'client', type: 'response', label: 'Upload-Offset: 52428800 (50 MB)' },
        { from: 'client', to: 's3', type: 'event', label: 'PATCH từ byte 52428800 → Tiếp tục mượt mà!' },
      ],
      metrics: { 'Chuẩn mở': 'tus.io (HEAD + PATCH)', 'Độ chính xác nối tiếp': 'Tới từng byte (Offset)' },
    },
    {
      title: 'Bước 4: S3 Event Notification → Worker hậu kỳ kiểm tra Magic Bytes, quét virus & nén video!',
      shortTitle: 'S3 Event nền',
      phase: 'solution',
      body: 'Đừng bao giờ tin mù quáng khi trình duyệt gọi API báo *"Em tải xong rồi"* (khách có thể gửi file giả hoặc chưa tải đủ). Khi S3 lưu xong file, chính S3 tự bắn sự kiện **`ObjectCreated`** vào Message Queue. Worker đọc file lên kiểm tra kích thước thật, kiểm tra **Magic Bytes** đúng định dạng video/ảnh, quét mã độc, nén chuyển mã HLS (1080p/720p) rồi mới đổi trạng thái DB sang `READY`!',
      callouts: [
        { kind: 'good', title: 'Đóng vòng khép kín an toàn', text: 'Bucket luôn giữ **Private 100%**. Khi người dùng hợp lệ muốn xem lại file riêng tư (hợp đồng, CCCD), App Server cấp **Presigned GET URL** sống 60 giây!' },
      ],
      visibleNodes: ['s3', 'worker', 'db'],
      highlight: ['s3', 'worker', 'db'],
      packets: [
        { from: 's3', to: 'worker', type: 'event', label: 'S3 Event: ObjectCreated (uuid.mp4)' },
        { from: 'worker', to: 'db', type: 'event', label: 'Verify Magic Bytes + Transcode → READY' },
      ],
      metrics: { 'Nguồn xác thực': 'S3 Event (Server-side)', 'Chống file giả': 'Kiểm tra Magic Bytes' },
    },
    {
      title: 'Tổng kết: App Server giữ quyền & ký vé — Object Storage gánh trọn băng thông!',
      shortTitle: 'Tổng kết',
      phase: 'recap',
      body: 'Kiến trúc **Presigned URL + Multipart / `tus` + S3 Event Worker + Lifecycle Cleanup** là tiêu chuẩn vàng của mọi nền tảng hiện đại (YouTube, Shopee, TikTok, Google Drive). Học chuẩn S3 Presigned URL một lần, bạn áp dụng được ngay cho AWS S3, Cloudflare R2 (0đ phí băng thông tải ra), Google Cloud Storage và MinIO tự host!',
      visibleNodes: ['client', 'api', 's3', 'db', 'worker'],
      highlight: ['api', 's3', 'worker'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Control Plane (Auth + Sign)' },
        { from: 'client', to: 's3', type: 'request', label: 'Data Plane (Direct PUT / Multipart)' },
        { from: 's3', to: 'worker', type: 'event', label: 'Async Verify & Transcode' },
      ],
      metrics: { 'Kiến trúc chuẩn': 'Tách Control Plane & Data Plane' },
    },
  ],
  theory: {
    intro:
      'Một trong những nguyên tắc kiến trúc quan trọng bậc nhất khi thiết kế hệ thống web chịu tải cao là **tách biệt Control Plane (luồng điều khiển, xác thực, phân quyền nhẹ) và Data Plane (luồng vận chuyển hàng GB dữ liệu nặng)**. **Presigned URL** kết hợp **Multipart Upload** và giao thức **`tus`** chính là hiện thân hoàn hảo của nguyên tắc này.',
    beginnerAnalogy: {
      headline: 'Proxy Upload là "Bắt giám đốc tự vác 100 bao gạo qua văn phòng", còn Presigned URL là "Giám đốc ký Giấy Thông Hành 5 phút vào thẳng kho lớn"!',
      story:
        '- **Cách cũ (Proxy qua App Server)**: Khách chở 100 bao gạo (video 1 GB) tới cửa văn phòng giao dịch. Anh lễ tân (`App Server`) phải tự tay vác từng bao đi xuyên qua phòng làm việc rồi chở sang kho tổng (`S3`). Văn phòng tắc nghẽn, khách khác đứng ngoài chờ dài cổ và bị đuổi về (`504 Timeout`)!\n- **Cách Presigned URL**: Khách chỉ đưa tờ phiếu kê khai nhẹ tênh (`500 bytes`) cho lễ tân xem giấy tờ tùy thân. Lễ tân kiểm tra xong liền **ký một tờ Giấy Thông Hành (`Presigned URL`)** ghi rõ: *"Chỉ cho phép biển số xe này đổ đúng 1 bao gạo loại A vào đúng ô kệ #UUID trong vòng 5 phút!"*. Khách lái thẳng xe tải vào cổng kho công nghiệp (`S3/R2`) đổ hàng cực nhanh!\n- **Còn Multipart Upload / `tus`**: Thay vì vác 1 cục đá nguyên khối nặng 1 tấn lên cầu thang (trượt chân ở bậc 95 là lăn xuống vác lại từ đầu), bạn chia thành **100 viên gạch nhỏ 10 kg** — 4 người cùng khiêng song song nhanh gấp 4 lần, lỡ rớt 1 viên chỉ nhặt lại đúng viên đó!\n- **Và nhân viên kiểm kho (`S3 Event + Worker`)**: Khi xe đổ hàng vào ô #UUID xong, cảm biến cửa kho tự reo chuông gọi nhân viên kiểm định ra cân lại trọng lượng thật, kiểm tra hàng giả rồi mới ghi vào sổ cái (`DB = READY`)!',
      mapping: [
        { realLife: 'Lễ tân chỉ kiểm tra thẻ và ký giấy thông hành', techConcept: 'App Server ký Presigned URL (Control Plane)', meaning: 'Chỉ xử lý xác thực/phân quyền (< 1 KB), không tốn RAM hay băng thông tải file.' },
        { realLife: 'Giấy thông hành khóa chặt ô kệ, loại hàng, trọng lượng và hạn 5 phút', techConcept: 'Presigned PUT URL / Presigned POST Policy', meaning: 'URL có chữ ký mật mã AWS SigV4 cho phép upload tạm mà KHÔNG lộ khóa bí mật.' },
        { realLife: 'Kho bãi công nghiệp sức chứa & cổng xe tải gần như vô hạn', techConcept: 'Object Storage (AWS S3, Cloudflare R2, MinIO)', meaning: 'Gánh toàn bộ băng thông Data Plane và lưu trữ bền bỉ 99.999999999%.' },
        { realLife: 'Chia kiện 1 tấn thành 100 thùng nhỏ khiêng song song, rớt thùng nào khiêng lại thùng đó', techConcept: 'S3 Multipart Upload / Giao thức `tus`', meaning: 'Tăng tốc 3–5× và phục hồi (resume) ngay vị trí rớt mạng.' },
        { realLife: 'Cảm biến cửa kho tự gọi đội kiểm định chất lượng và đội dọn đồ bỏ quên', techConcept: 'S3 Event Notification + Lifecycle Rule', meaning: 'Xác thực Magic Bytes/virus ở hậu kỳ và tự động xóa mảnh upload bỏ dở tránh tốn tiền oan.' },
      ],
    },
    sections: [
      {
        heading: '1. So sánh 3 kỹ thuật Upload file: Khi nào dùng Multipart Form, Presigned PUT hay Multipart/tus?',
        paragraphs: [
          'Không phải mọi file đều cần quy trình Multipart Upload phức tạp. Một ảnh đại diện 500 KB có thể gửi nhanh qua `multipart/form-data` hoặc Single Presigned PUT, trong khi một video bài giảng 2 GB trên mạng 4G di động bắt buộc cần cắt mảnh song song và nối tiếp. Hãy chọn đúng kỹ thuật theo bảng chuẩn sau:',
        ],
        table: {
          headers: ['Kỹ thuật Upload', 'Kích thước phù hợp', 'Tải qua App Server', 'Tải song song & Resume khi rớt mạng?', 'Ví dụ thực tế'],
          rows: [
            ['`multipart/form-data` qua App Server', 'Nhỏ (≤ 5–10 MB)', 'Cao (đi qua RAM/mạng API)', 'Không', 'Ảnh đại diện nhỏ, form đính kèm đơn giản'],
            ['Presigned URL (Single PUT / POST)', 'Trung bình (5 MB – 100 MB)', '**0 byte file**', 'Không (phải gửi lại nếu đứt giữa chừng)', 'Ảnh sản phẩm chất lượng cao, file PDF, ảnh CCCD'],
            ['S3 Multipart Upload + Presigned URL', 'Lớn (100 MB – 5 TB)', '**0 byte file**', '**Có** (tải 4–6 mảnh song song, retry đúng mảnh lỗi)', 'Upload video khóa học, tệp thiết kế CAD, backup'],
            ['Giao thức mở `tus` (`HEAD` + `PATCH`)', 'Lớn trên mạng di động chập chờn', 'Qua server `tus` chuyên biệt (tusd)', '**Có ở mức từng byte (`Upload-Offset`)**', 'Cloudflare Stream, Vimeo, Supabase Storage'],
          ],
        },
      },
      {
        heading: '2. Cơ chế toán học AWS SigV4: Tại sao Single Presigned PUT tốn 0 ms gọi mạng?',
        paragraphs: [
          'Nhiều người mới nhầm tưởng App Server phải gửi một HTTP request sang AWS S3 để "xin" một Presigned URL. Thực tế với **Single PUT/GET**, quá trình tạo URL diễn ra **100% cục bộ trên CPU của App Server trong chưa đầy 1 mili-giây**! AWS SDK chỉ gom tên Bucket, đường dẫn `Key`, thời hạn `X-Amz-Expires=300`, các header bắt buộc (`host`, `content-type`, `content-length`) rồi chạy thuật toán ký **AWS Signature Version 4 (HMAC-SHA256)** bằng `AWS_SECRET_ACCESS_KEY`.',
          'Khi trình duyệt gửi `PUT` kèm URL đó tới S3, chính S3 cũng lấy `AWS_SECRET_ACCESS_KEY` lưu sẵn trong kho AWS để tính lại chữ ký tương tự. Nếu kẻ xấu sửa dù chỉ 1 ký tự — đổi `Key` sang thư mục người khác, sửa hạn từ `300` thành `999999`, hoặc đổi `Content-Type` từ `video/mp4` sang `text/html` — chữ ký lập tức không khớp và S3 trả ngay **`403 SignatureDoesNotMatch`**!',
        ],
        code: {
          language: 'typescript',
          caption: 'Sinh Presigned PUT URL có khóa chặt Content-Type, Content-Length và TTL 5 phút (AWS SDK v3)',
          content: `import crypto from 'node:crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3Client = new S3Client({
  region: 'auto', // Dùng 'auto' cho Cloudflare R2 hoặc 'ap-southeast-1' cho AWS Singapore
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY!,
    secretAccessKey: process.env.S3_SECRET_KEY!, // Nằm 100% trên Backend, KHÔNG bao giờ gửi xuống Client!
  },
});

export async function createVideoUploadTicket(userId: string, sizeBytes: number) {
  if (sizeBytes <= 0 || sizeBytes > 100 * 1024 * 1024) {
    throw new Error('Dung lượng file vượt quá giới hạn 100 MB cho Single PUT');
  }

  // Luôn sinh Key bằng UUID để chống ghi đè & Path Traversal (../../)
  const fileKey = 'uploads/' + userId + '/' + crypto.randomUUID() + '.mp4';

  const command = new PutObjectCommand({
    Bucket: 'edtech-private-uploads',
    Key: fileKey,
    ContentType: 'video/mp4',     // Khóa chặt MIME type vào chữ ký SigV4
    ContentLength: sizeBytes,     // Khóa chính xác dung lượng byte (gửi sai -> 403!)
  });

  // Ký cục bộ (0 ms network call), hết hạn sau đúng 300 giây (5 phút)
  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });
  return { fileKey, uploadUrl, expiresIn: 300 };
}`,
        },
      },
      {
        heading: '3. Presigned PUT vs Presigned POST Policy & Cấu hình CORS + Lifecycle Rule bắt buộc',
        paragraphs: [
          'Một câu hỏi kinh điển của kỹ sư Backend: nếu trình duyệt chưa biết chính xác kích thước file hoặc muốn đặt khoảng dung lượng linh hoạt (ví dụ *"cho phép từ 1 byte đến tối đa 50 MB"*), ta nên dùng **Presigned POST Policy** thay vì Presigned PUT.',
          'Presigned POST cho phép nhúng một chính sách JSON có điều kiện `["content-length-range", 1, 52428800]` và `["starts-with", "$Content-Type", "image/"]` — S3 sẽ chặn ngay ở cổng nếu người dùng cố tình gửi file 50 GB làm cháy hóa đơn của bạn!',
          'Ngoài ra, 90% lỗi "Upload bị kẹt trên trình duyệt" và "Hóa đơn S3 phình to bất thường" đến từ việc quên 2 cấu hình JSON cực kỳ quan trọng ngay lúc tạo Bucket dưới đây:',
        ],
        code: {
          language: 'json',
          caption: '2 cấu hình sống còn trên S3/R2 Bucket: CORS (nhớ ExposeHeaders ETag!) & Lifecycle dọn rác',
          content: `{
  "CORS_Config": [
    {
      "AllowedOrigins": ["https://app.edtech.vn"],
      "AllowedMethods": ["PUT", "POST", "GET", "HEAD"],
      "AllowedHeaders": ["Content-Type", "Content-MD5", "x-amz-*"],
      "ExposeHeaders": ["ETag"],
      "MaxAgeSeconds": 3600
    }
  ],
  "Lifecycle_Rule": {
    "ID": "cleanup-incomplete-multipart-uploads",
    "Status": "Enabled",
    "Filter": { "Prefix": "" },
    "AbortIncompleteMultipartUpload": {
      "DaysAfterInitiation": 1
    }
  }
}`,
        },
      },
      {
        heading: '4. Vòng đời S3 Multipart Upload, Giao thức `tus` & Bảo vệ UGC khỏi Stored XSS',
        paragraphs: [
          'Với **S3 Multipart Upload** (mỗi mảnh tối thiểu **5 MB**, trừ mảnh cuối cùng, tối đa **10.000 mảnh** → hỗ trợ file lên tới 5 TB), quy trình gồm đúng 4 bước: **(1) `CreateMultipartUpload`** (App Server gọi S3 để nhận `UploadId` duy nhất); **(2) Ký Presigned URL cho từng mảnh** (`?partNumber=N&uploadId=...`); **(3) Trình duyệt đẩy song song 4–6 mảnh** bằng `PUT`, đọc header `ETag` trả về (đó là lý do thiếu `ExposeHeaders: ["ETag"]` sẽ làm trình duyệt đọc ra `null` và hỏng bước ghép!); và **(4) `CompleteMultipartUpload`** gửi danh sách cặp `(PartNumber, ETag)` để S3 tự ghép thành file hoàn chỉnh trong tích tắc.',
          'Với **giao thức mở `tus` (`https://tus.io`)**, cơ chế nối tiếp được chuẩn hóa hoàn toàn qua HTTP: Client gọi `POST` tạo tài nguyên upload, đẩy từng chunk bằng `PATCH` kèm `Upload-Offset`, và bất cứ khi nào mạng 4G chập chờn bị đứt, Client chỉ cần gửi `HEAD` hỏi lại `Upload-Offset` hiện tại trên server rồi tiếp tục đúng từ byte kế tiếp.',
        ],
        bullets: [
          '**Phòng thủ Stored XSS từ file người dùng (UGC)**: Tuyệt đối không phục vụ file người dùng tải lên (đặc biệt là `.svg`, `.html`, `.xml`) trực tiếp dưới cùng tên miền chính (`app.vn/uploads/...`), vì file `.svg` có thể nhúng `<script>` chiếm đoạt cookie phiên đăng nhập! Luôn phục vụ nội dung UGC từ một **domain tách biệt hoàn toàn** (như `googleusercontent.com` tách khỏi `google.com`) hoặc ép header `Content-Disposition: attachment` và chuyển đổi lại ảnh sang WebP/JPEG ở Worker.',
          '**Dọn rác file mồ côi (Orphaned `PENDING` files)**: Nếu người dùng tải xong file lên S3 nhưng không bao giờ bấm nút "Đăng bài", hãy gắn tag hoặc lưu vào prefix `tmp/` có S3 Lifecycle tự xóa sau 24 giờ; chỉ chuyển sang prefix `permanent/` khi bài đăng/đơn hàng đã được xác nhận.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Lỗ hổng cháy ví Cloud: Ký Presigned PUT URL mà quên ràng buộc dung lượng!',
        scenario: 'Backend ký một Presigned PUT URL có hiệu lực 10 phút cho tính năng đổi ảnh đại diện nhưng KHÔNG khóa `ContentLength` và không dùng `Presigned POST` có `content-length-range`.',
        impact: 'Kẻ tấn công lấy URL hợp lệ đó rồi dùng `curl.exe` bơm thẳng một file rác nặng 50 GB lên Bucket của bạn (hoặc gửi lặp lại nhiều lần trong 10 phút), khiến hóa đơn lưu trữ và băng thông AWS tăng vọt!',
        mitigation: 'Dùng **Presigned POST Policy** có điều kiện `["content-length-range", 1, 10485760]` (hoặc khóa chặt `ContentLength` trong Presigned PUT), đặt TTL ngắn (1–5 phút), áp Rate Limit trên endpoint `/presign` và kiểm tra lại dung lượng thật ở Worker S3 Event.',
      },
      {
        title: 'Hóa đơn S3 tăng hàng nghìn USD vì mảnh Multipart Upload bỏ dở (Orphaned Parts)',
        scenario: 'Tính năng upload video bằng S3 Multipart Upload chạy ổn định, nhưng có hàng nghìn người dùng tải tới 70–80% video 2 GB rồi tắt tab hoặc mất mạng luôn không quay lại.',
        impact: 'Các mảnh upload dở dang đó **KHÔNG hiển thị trên giao diện danh sách file thông thường của S3 Console**, nhưng AWS vẫn **tính tiền lưu trữ đầy đủ hàng tháng**! Nhiều công ty bất ngờ phát hiện hàng chục TB "rác tàng hình" sau vài tháng vận hành.',
        mitigation: 'Bắt buộc cấu hình quy tắc **S3 Bucket Lifecycle: `AbortIncompleteMultipartUpload` sau 1–3 ngày** ngay trong Terraform/CloudFormation lúc khởi tạo Bucket!',
      },
      {
        title: 'Trình duyệt upload Multipart thành công 200 OK nhưng `response.headers.get("ETag")` luôn trả về `null`!',
        scenario: 'Frontend tải từng mảnh 10 MB lên S3 bằng `fetch(partUrl, { method: "PUT", body: chunk })`. S3 trả về `200 OK` kèm header `ETag` (nhìn thấy rõ trong tab Network), nhưng code JavaScript đọc `res.headers.get("ETag")` lại ra `null` khiến bước `CompleteMultipartUpload` thất bại!',
        impact: 'Mọi lượt upload file lớn trên trình duyệt đều lỗi ở bước cuối cùng dù 100% dữ liệu đã đẩy lên S3 thành công.',
        mitigation: 'Theo chuẩn CORS của trình duyệt, JavaScript chỉ được đọc một số header cơ bản trừ khi server khai báo rõ. Bắt buộc thêm **`"ExposeHeaders": ["ETag"]`** vào cấu hình CORS của Bucket S3/R2/MinIO!',
      },
      {
        title: 'Đồng hồ máy chủ bị lệch (Clock Skew) gây lỗi `403 RequestTimeTooSkewed`',
        scenario: 'Một container backend chạy trong môi trường tự quản lý bị lệch đồng hồ hệ thống quá 15 phút so với giờ chuẩn UTC.',
        impact: 'Toàn bộ Presigned URL do máy chủ đó sinh ra đều mang timestamp lệch quá ngưỡng cho phép của AWS SigV4 → S3 từ chối 100% lượt upload của người dùng với mã `403 RequestTimeTooSkewed`!',
        mitigation: 'Luôn bật đồng bộ thời gian **NTP / Chrony** trên mọi máy chủ và giám sát cảnh báo `clock_skew` trong hệ thống Monitoring.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đặt tên đường dẫn (`Key`) khi lưu file người dùng lên S3/R2',
        junior: 'Lấy nguyên tên file người dùng gửi lên (`uploads/${userId}/${req.body.filename}`) → tải 2 file cùng tên `hop-dong.pdf` bị ghi đè mất file cũ, hoặc kẻ xấu gửi `../../public/app.js` (Path Traversal)!',
        senior: 'Luôn sinh `Key` bằng **UUID v4/v7 ngẫu nhiên** (`uploads/2026/05/0192a3f4-...`), lưu tên hiển thị gốc vào cột `original_filename` trong Database và gắn header `Content-Disposition: attachment; filename="..."` khi tải về.',
      },
      {
        topic: 'Cấp quyền xem lại tài liệu riêng tư (ảnh CCCD, hợp đồng, video khóa học trả phí)',
        junior: 'Mở Public Read toàn bộ Bucket S3 để gắn link ảnh vào thẻ `<img>` cho tiện → bất kỳ ai đoán được link hoặc chia sẻ link ra ngoài đều tải trộm được toàn bộ dữ liệu khách hàng!',
        senior: 'Bật **Block All Public Access (Private 100%)** trên Bucket. Khi người dùng có quyền muốn xem tài liệu, App Server kiểm tra quyền sở hữu trong DB rồi ký **Presigned GET URL** (hoặc CloudFront Signed URL/Cookie) chỉ sống 60 giây!',
      },
      {
        topic: 'Xác nhận một file đã upload hoàn tất và hợp lệ hay chưa',
        junior: 'Tin tưởng hoàn toàn vào request `POST /uploads/complete` từ Frontend gọi lên rồi lập tức đổi trạng thái DB sang `READY` và cho hiển thị ra trang chủ.',
        senior: 'Để chính **S3 Event Notification** (hoặc Backend tự gọi `HeadObject` kiểm tra trực tiếp trên S3) kích hoạt Worker xác thực kích thước thật, kiểm tra **Magic Bytes**, quét virus và nén ảnh/video trước khi chuyển trạng thái sang `READY`.',
      },
      {
        topic: 'Lựa chọn hạ tầng Object Storage để tối ưu chi phí băng thông xem video/ảnh',
        junior: 'Lưu video khóa học trên AWS S3 và để học viên tải trực tiếp từ S3 với phí băng thông ra Internet (Egress Fee) khoảng 0.09 USD/GB → 100 TB băng thông/tháng tốn gần 9.000 USD tiền mạng!',
        senior: 'Tận dụng chuẩn S3 API tương thích: dùng **Cloudflare R2** (0đ phí Egress) hoặc đặt **CDN (CloudFront / Cloudflare)** có cache phía trước Bucket, giảm 70–90% chi phí băng thông hàng tháng.',
      },
    ],
    myths: [
      {
        myth: 'Dùng Presigned URL nghĩa là phải gửi AWS Secret Key xuống JavaScript trình duyệt để trình duyệt tự đăng nhập vào S3.',
        truth:
          'TUYỆT ĐỐI KHÔNG! AWS Secret Key nằm 100% an toàn trên Backend. Backend chỉ dùng khóa đó tính ra **1 chuỗi chữ ký ngắn hạn gắn vào 1 URL duy nhất** (`X-Amz-Signature`) — có URL đó kẻ gian cũng không thể truy cập file khác hay suy ngược ra Secret Key.',
      },
      {
        myth: 'Mỗi lần tạo Single Presigned PUT URL, App Server phải tốn 1 lần gọi mạng sang máy chủ AWS S3 (mất 50–150 ms).',
        truth:
          'Sai! Với Single PUT và Single GET, Presigned URL là phép tính mật mã **HMAC-SHA256 (SigV4) chạy hoàn toàn cục bộ trên CPU** của App Server (0 ms gọi mạng!). Chỉ riêng bước khởi tạo **Multipart Upload (`CreateMultipartUpload`)** mới cần 1 lần gọi mạng sang S3 để xin `UploadId`.',
      },
      {
        myth: 'Nếu người dùng upload Multipart được 80% rồi đóng trình duyệt, AWS S3 sẽ tự động dọn sạch các mảnh dở dang đó miễn phí.',
        truth:
          'KHÔNG HỀ! S3 giữ các mảnh upload dở dang đó vô thời hạn (và ẩn khỏi danh sách file thường) đồng thời **tính tiền lưu trữ đều đặn từng tháng** cho tới khi bạn bật Lifecycle Rule `AbortIncompleteMultipartUpload`!',
      },
      {
        myth: 'Khóa `ContentType: "image/jpeg"` trong Presigned URL là đảm bảo 100% file tải lên chắc chắn là ảnh JPEG thật.',
        truth:
          'Chưa đủ! S3 chỉ kiểm tra xem HTTP Header `Content-Type` do trình duyệt gửi có khớp chuỗi `"image/jpeg"` hay không — kẻ xấu vẫn có thể gửi nội dung file mã độc hoặc file `.html` kèm header `Content-Type: image/jpeg`. Vì vậy vẫn cần Worker đọc **Magic Bytes** thật của file sau khi upload xong!',
      },
    ],
    references: [
      { label: 'AWS S3 Docs — Uploading Objects Using Presigned URLs', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html' },
      { label: 'AWS S3 Docs — Uploading and Copying Objects Using Multipart Upload', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html' },
      { label: 'Cloudflare R2 Docs — Presigned URLs & Zero Egress Architecture', url: 'https://developers.cloudflare.com/r2/api/s3/presigned-urls/' },
      { label: 'tus.io — Open Protocol for Resumable File Uploads', url: 'https://tus.io/protocols/resumable-upload' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee & Sàn Thương mại điện tử tại Việt Nam',
      tag: 'Upload hàng triệu ảnh/video mỗi ngày',
      title: 'Hàng trăm nghìn nhà bán hàng đăng ảnh và video sản phẩm cùng lúc trong mùa Sale mà App Server vẫn nhẹ tênh',
      story:
        'Vào các dịp Mega Sale (9.9, 11.11, 12.12), hàng trăm nghìn chủ shop đồng loạt đăng tải hàng triệu ảnh chất lượng cao và video giới thiệu sản phẩm. Thay vì đẩy lưu lượng khổng lồ đó qua cụm API quản lý sản phẩm (Control Plane), ứng dụng Shopee/Seller Center cấp **Presigned Upload URL** đẩy thẳng media lên cụm Object Storage phân tán. Ngay khi lưu xong, hệ thống sự kiện tự động kích hoạt Worker nén ảnh sang định dạng WebP nhiều kích cỡ, cắt video thành HLS và đẩy ra CDN biên gần người mua nhất.',
      takeaway: 'Tách Control Plane khỏi Data Plane là bí quyết giúp các sàn TMĐT xử lý hàng triệu lượt upload mỗi ngày với chi phí máy chủ tối ưu.',
    },
    {
      app: 'YouTube, TikTok & Google Drive',
      tag: 'Resumable & Chunked Upload',
      title: 'Đang tải video 4K nặng 3 GB lên YouTube thì mất Wi-Fi — bật mạng lại vẫn nối tiếp từ 78%!',
      story:
        'YouTube và Google Drive áp dụng cơ chế **Resumable Chunked Upload** (tương đồng với giao thức mở `tus`): trước khi truyền byte video nào, trình duyệt mở một phiên upload và nhận URL phiên duy nhất. Video được cắt thành từng khối nhỏ (chunks) đẩy thẳng lên cụm máy chủ lưu trữ chuyên biệt, liên tục đồng bộ `Upload-Offset` để tự động nối lại mỗi khi mạng 4G/Wi-Fi bị gián đoạn — thậm chí YouTube bắt đầu chuyển mã các đoạn đầu ngay trong lúc các đoạn sau vẫn đang tải lên!',
      takeaway: 'File càng lớn và mạng di động càng chập chờn, chia mảnh (Chunking) và nối tiếp (Resumable) càng mang lại trải nghiệm sống còn.',
    },
    {
      app: 'Cloudflare R2 + Các nền tảng EdTech tại Việt Nam',
      tag: 'Tối ưu 80% chi phí băng thông (0đ Egress)',
      title: 'Học viên nộp hàng chục nghìn video thuyết trình bằng Presigned URL thẳng lên Cloudflare R2',
      story:
        'Nhiều nền tảng học tiếng Anh và luyện thi trực tuyến tại Việt Nam từng đau đầu vì hóa đơn băng thông Egress của AWS S3 khi học viên và giáo viên liên tục tải lên/xem lại video bài tập. Nhờ **Cloudflare R2 tương thích 100% API của AWS S3** (giữ nguyên toàn bộ code `getSignedUrl` của AWS SDK v3) nhưng **miễn phí hoàn toàn phí băng thông tải ra (0đ Egress Fee)**, các đội kỹ thuật chuyển đổi chỉ trong 1 ngày và tiết kiệm tới 70–80% chi phí hạ tầng lưu trữ hàng tháng.',
      takeaway: 'Học chuẩn S3 Presigned URL một lần, bạn sử dụng trơn tru trên cả AWS S3, Cloudflare R2, Google Cloud Storage và MinIO tự host!',
    },
  ],
  lab: {
    summary: 'Thực hành trực tiếp luồng Presigned URL trên Windows PowerShell: khởi chạy Object Storage tương thích S3 ngay trên máy bằng MinIO (Docker), đo thời gian ký cục bộ, đẩy file thẳng bằng `curl.exe --upload-file` và tự tay kiểm chứng lỗi `403 SignatureDoesNotMatch` khi đổi sai `Content-Type`.',
    tools: ['Windows PowerShell', 'Docker (MinIO)', 'Node.js', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Khởi chạy Object Storage tương thích 100% S3 ngay trên máy bằng MinIO',
        instruction: 'Mở Windows PowerShell và khởi chạy container MinIO để có máy chủ S3 cục bộ tại `http://127.0.0.1:9000` (giao diện quản trị Web Console ở `http://127.0.0.1:9001`, đăng nhập `admin` / `password123`).',
        command: 'docker run -d --name minio-lab -p 9000:9000 -p 9001:9001 -e MINIO_ROOT_USER=admin -e MINIO_ROOT_PASSWORD=password123 quay.io/minio/minio server /data --console-address ":9001"',
        expectedOutput: 'a91f3c8e7b2d4f0192837465ab...\nMinIO API: http://127.0.0.1:9000 | Console: http://127.0.0.1:9001',
        tip: 'Sau khi mở `http://127.0.0.1:9001`, hãy tạo một Bucket tên `uploads-private` ở chế độ Private để sẵn sàng nhận file.',
      },
      {
        title: 'Bước 2: Kiểm chứng tốc độ ký chữ ký cục bộ HMAC-SHA256 (< 1 ms, 0 ms gọi mạng)',
        instruction: 'Chạy lệnh Node.js sau để mô phỏng bước ký chữ ký chuẩn SigV4 cục bộ trên CPU của App Server và đo thời gian thực thi bằng `performance.now()`.',
        command: 'node -e "const c=require(\'crypto\'); const t0=performance.now(); const key=\'uploads/\'+c.randomUUID()+\'.mp4\'; const sig=c.createHmac(\'sha256\',\'s3_secret_demo\').update(\'PUT\\n\'+key+\'\\nvideo/mp4\\nexp=300\').digest(\'hex\'); console.log(\'FileKey:\', key); console.log(\'X-Amz-Signature:\', sig); console.log(\'Sign time (ms):\', (performance.now()-t0).toFixed(3));"',
        expectedOutput: 'FileKey: uploads/8f3e1a2b-4c5d-4e6f-8a9b-1c2d3e4f5a6b.mp4\nX-Amz-Signature: 7c9a2f4b8e1d...\nSign time (ms): 0.421',
        tip: 'Chưa tới 0.5 mili-giây và không tốn một gói tin mạng nào! App Server 2 GB RAM có thể ký hàng chục nghìn Presigned URL mỗi giây.',
      },
      {
        title: 'Bước 3: Upload thẳng file lên Presigned URL bằng `curl.exe -X PUT --upload-file`',
        instruction: 'Sau khi tạo 1 file thử `demo.txt` và sinh `presignedUrl` từ AWS SDK v3 trỏ về MinIO/S3, dùng `curl.exe` bắn trực tiếp file lên Storage kèm đúng `Content-Type` đã ký và quan sát mã `200 OK` cùng `ETag`.',
        command: 'curl.exe -i -X PUT -H "Content-Type: video/mp4" --upload-file demo.mp4 "<PRESIGNED_URL_CUA_BAN>"',
        expectedOutput: 'HTTP/1.1 200 OK\nETag: "9b2cf535f27731c974343645a3985328"\nServer: MinIO\nContent-Length: 0',
        tip: 'Thử đổi sai header thành `-H "Content-Type: image/png"` rồi chạy lại cùng URL đó — S3/MinIO sẽ lập tức chặn đứng bằng lỗi `403 SignatureDoesNotMatch`!',
      },
      {
        title: 'Bước 4: Kiểm tra cấu hình CORS Preflight (`OPTIONS`) và header `Access-Control-Expose-Headers: ETag`',
        instruction: 'Dùng `curl.exe -i -X OPTIONS` gửi yêu cầu Preflight mô phỏng trình duyệt để kiểm chứng Bucket đã cho phép method `PUT` và mở khóa đọc `ETag` cho Multipart Upload hay chưa.',
        command: 'curl.exe -i -X OPTIONS -H "Origin: https://app.edtech.vn" -H "Access-Control-Request-Method: PUT" http://127.0.0.1:9000/uploads-private/test.mp4',
        expectedOutput: 'HTTP/1.1 200 OK\nAccess-Control-Allow-Origin: https://app.edtech.vn\nAccess-Control-Allow-Methods: PUT, POST, GET, HEAD\nAccess-Control-Expose-Headers: ETag',
        tip: 'Nhớ dừng và xóa container sau khi xong bài thực hành bằng lệnh `docker rm -f minio-lab`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi làm S3 Multipart Upload từ trình duyệt, nếu quên thêm `ETag` vào `ExposeHeaders` trong cấu hình CORS của Bucket thì bước `CompleteMultipartUpload` chắc chắn sẽ thất bại?',
      'Vì sao không nên chỉ dựa vào API `POST /uploads/complete` do trình duyệt gọi lên để tin chắc rằng file đã được tải lên đầy đủ và đúng định dạng ảnh/video an toàn?',
      'Sự khác biệt lớn nhất về hiệu năng và chi phí giữa việc ký Single Presigned PUT URL với khởi tạo Multipart Upload (`CreateMultipartUpload`) là gì?',
      'Nếu người dùng lỡ upload xong file vào Bucket Private nhưng không bao giờ bấm "Lưu bài viết", bạn thiết kế cơ chế dọn rác như thế nào để tránh phình chi phí lưu trữ?',
    ],
  },
  quiz: [
    {
      id: 'm4-07-q1',
      kind: 'single',
      prompt: 'Lợi ích kiến trúc lớn nhất của việc dùng **Presigned URL** thay vì đẩy file video 1 GB đi qua App Server (Proxy Upload) là gì?',
      options: [
        'Tự nén video 1 GB xuống dưới 50 MB ngay trong trình duyệt trước khi gửi',
        'Đưa luồng dữ liệu nặng đi thẳng từ Client lên S3/R2, giải phóng RAM và băng thông App Server',
        'Cho phép trình duyệt bỏ qua hoàn toàn bước xác thực đăng nhập và kiểm tra phân quyền trên Backend',
        'Mở công khai quyền ghi Public Write cho toàn bộ Bucket S3 để bất kỳ khách hàng nào cũng tải nhanh',
      ],
      correctIndex: 1,
      explanation: 'App Server chỉ làm nhiệm vụ Control Plane siêu nhẹ (xác thực + ký URL vài trăm byte); toàn bộ 1 GB dữ liệu đi thẳng giữa Client và hạ tầng S3/R2/MinIO.',
    },
    {
      id: 'm4-07-q2',
      kind: 'single',
      prompt: 'Trong cơ chế **S3 Multipart Upload**, điều gì xảy ra nếu 1 mảnh 10 MB bị lỗi mạng khi đã tải được 85% của một video nặng 1 GB?',
      options: [
        'Trình duyệt bắt buộc hủy toàn bộ `UploadId` hiện tại và phải tải lại toàn bộ 1 GB dữ liệu từ đầu',
        'Chỉ cần tải lại duy nhất mảnh 10 MB bị lỗi mà vẫn giữ nguyên các mảnh đã tải xong',
        'S3 tự động bỏ qua mảnh 10 MB bị lỗi và ghép các mảnh còn lại thành video bị thiếu đoạn giữa',
        'App Server phải tự tải mảnh 10 MB lỗi đó từ khách rồi đẩy hộ lên S3',
      ],
      correctIndex: 1,
      explanation: 'Multipart Upload chia file lớn thành nhiều mảnh độc lập có đánh số (`PartNumber`), cho phép tải 4–6 mảnh song song và chỉ retry duy nhất mảnh gặp sự cố mạng.',
    },
    {
      id: 'm4-07-q3',
      kind: 'incident',
      context: 'Hóa đơn AWS S3 tháng này của công ty bất ngờ tăng vọt thêm **3.000 USD** dù giao diện quản lý Bucket chỉ hiển thị tổng cộng 200 GB file hợp lệ. Đội vận hành kiểm tra thấy tính năng upload video 2 GB bằng S3 Multipart Upload mới ra mắt 2 tháng trước và rất nhiều người dùng đóng trình duyệt giữa chừng.',
      prompt: 'Nguyên nhân có khả năng cao nhất và cách khắc phục triệt để là gì?',
      options: [
        'Do băng thông tải xuống Egress tăng đột biến khi hàng nghìn người dùng mở xem lại video 2 GB mỗi ngày',
        'Do mảnh Multipart bỏ dở vẫn bị tính phí → bật Lifecycle Rule `AbortIncompleteMultipartUpload`',
        'Do thời hạn TTL của Presigned URL đặt quá ngắn (5 phút) khiến S3 tự tạo nhiều bản sao lưu mỗi lần ký',
        'Do Bucket ở chế độ Private nên AWS tính thêm phụ phí ký SigV4 mỗi `PUT`',
      ],
      correctIndex: 1,
      explanation: 'Các mảnh của Multipart Upload chưa gọi `Complete` hay `Abort` sẽ nằm ẩn vô thời hạn và bị tính phí lưu trữ như file bình thường. Bật Lifecycle Rule `AbortIncompleteMultipartUpload` là cấu hình bắt buộc.',
    },
    {
      id: 'm4-07-q4',
      kind: 'incident',
      context: 'Đội Frontend triển khai S3 Multipart Upload trên trình duyệt. Khi bấm tải file 300 MB, tất cả 30 mảnh 10 MB đều trả về `200 OK` (mở Network tab thấy rõ header `ETag` trong từng response). Tuy nhiên code JavaScript gọi `res.headers.get("ETag")` luôn nhận về `null`, làm bước `CompleteMultipartUpload` thất bại 100%!',
      prompt: 'Cấu hình nào trên Bucket S3/R2 đang bị thiếu?',
      options: [
        'Chưa chuyển quyền truy cập Bucket từ Private sang chế độ Public Read-Write cho mọi người dùng',
        'Thiếu khai báo `"ExposeHeaders": ["ETag"]` trong cấu hình CORS của Bucket',
        'Chưa truyền `AWS_SECRET_ACCESS_KEY` xuống trình duyệt để JavaScript giải mã header `ETag`',
        'Chưa kích hoạt quy tắc Lifecycle `AbortIncompleteMultipartUpload` trong mục quản trị Bucket',
      ],
      correctIndex: 1,
      explanation: 'Theo bảo mật CORS của trình duyệt, JavaScript không được phép đọc các non-safelisted response headers như `ETag` từ domain khác trừ khi Bucket S3/R2 trả về `Access-Control-Expose-Headers: ETag`.',
    },
    {
      id: 'm4-07-q5',
      kind: 'single',
      prompt: 'Để tạo ra một **Single Presigned PUT URL**, App Server cần thực hiện thao tác nào sau đây?',
      options: [
        'Gửi một yêu cầu mạng nặng sang AWS S3 để cấp phát trước dung lượng trống cho file 1 GB trên đĩa',
        'Gửi `AWS_SECRET_ACCESS_KEY` xuống trình duyệt để JS tự tính chữ ký',
        'Ký cục bộ bằng AWS SigV4 (HMAC-SHA256) trên Backend trong `< 1 ms`, không gọi mạng',
        'Tạm thời tắt chính sách `Block All Public Access` của Bucket trong 5 phút để trình duyệt đẩy file',
      ],
      correctIndex: 2,
      explanation: 'Single Presigned PUT/GET URL được tính hoàn toàn cục bộ trên CPU của App Server trong < 1 ms nhờ thuật toán SigV4, không tốn round-trip mạng sang S3 và không bao giờ làm lộ Secret Key.',
    },
    {
      id: 'm4-07-q6',
      kind: 'single',
      prompt: 'Giao thức mở **`tus` (`tus.io`)** giải quyết bài toán nổi bật nào trong upload file dung lượng lớn?',
      options: [
        'Thay thế HTTP/HTTPS bằng kênh WebSocket hai chiều để tăng tốc upload',
        'Chuẩn hóa Resumable Upload qua HTTP (`HEAD`/`PATCH`) để nối tiếp đúng từ byte bị ngắt',
        'Tự động chuyển mã video MP4 sang định dạng HLS nhiều độ phân giải ngay trên trình duyệt của khách',
        'Tự động ký chữ ký AWS SigV4 trên trình duyệt mà không cần gọi API xin Presigned URL từ Backend',
      ],
      correctIndex: 1,
      explanation: '`tus` chuẩn hóa cơ chế tạm dừng và nối tiếp ở mức từng byte offset qua HTTP (`HEAD`/`PATCH`), được sử dụng rộng rãi bởi Cloudflare Stream, Vimeo và Supabase Storage.',
    },
  ],
  interview: [
    {
      question: 'Trong luồng Presigned URL, làm thế nào ngăn chặn người dùng lách luật để đổi `Content-Type` hoặc upload một file rác nặng 10 GB vượt quá hạn mức 50 MB đã quy định?',
      answer:
        'Có 2 cách chuẩn kỹ sư tùy nhu cầu: (1) Với **Presigned POST**, khai báo chính sách `Conditions` gồm `["content-length-range", 1, 52428800]` và `["starts-with", "$Content-Type", "image/"]` — chính S3 sẽ chặn đứng ở tầng lưu trữ nếu vi phạm trước khi ghi xong; (2) Với **Presigned PUT**, ký buộc chính xác `ContentLength` và `ContentType` vào chữ ký SigV4 (nếu client gửi lệch 1 byte hoặc sai MIME type sẽ bị `403 SignatureDoesNotMatch`). Kết hợp thêm lớp bảo vệ hậu kỳ: **S3 Event Notification → Worker** kiểm tra lại kích thước thật và **Magic Bytes** của file, đồng thời áp Rate Limit ở endpoint `/presign`.',
    },
    {
      question: 'Tại sao tạo Single Presigned PUT URL không cần gọi mạng sang S3 (0 ms network), nhưng với **S3 Multipart Upload** thì bước khởi tạo `CreateMultipartUpload` lại BẮT BUỘC phải gọi mạng sang S3?',
      answer:
        'Với Single PUT, URL ký sẵn chỉ là kết quả toán học thuần túy (HMAC-SHA256 theo chuẩn AWS SigV4) từ các tham số đã biết trước (Bucket, Key, Secret, TTL) nên Backend tự tính cục bộ trong < 1 ms. Còn với **Multipart Upload**, S3 phải khởi tạo một phiên ghép mảnh ở phía hạ tầng lưu trữ và cấp phát một mã **`UploadId` duy nhất** để theo dõi hàng trăm mảnh rời rạc; các Presigned URL cho từng mảnh (`?partNumber=1&uploadId=...`) đều phải chứa `UploadId` này nên bước `CreateMultipartUpload` bắt buộc có 1 lần gọi mạng sang S3.',
    },
    {
      question: 'Khi thiết kế hệ thống lưu trữ ảnh CCCD và hợp đồng nhạy cảm cho ứng dụng Fintech/Ngân hàng, bạn cấu hình Bucket S3 và luồng xem ảnh như thế nào để đạt chuẩn bảo mật cao nhất?',
      answer:
        'Tôi áp dụng kiến trúc Zero-Public 4 lớp: (1) **Block All Public Access (Private 100%)** trên Bucket và bật mã hóa phía máy chủ **SSE-KMS**; (2) Lưu file với `Key` dạng UUID ngẫu nhiên (không chứa số CCCD hay tên khách trong đường dẫn); (3) Khi nhân viên thẩm định hoặc chính chủ cần xem ảnh, họ gọi API Backend kèm phiên đăng nhập → Backend kiểm tra quyền RBAC/ABAC, ghi **Audit Log** (ai xem, lúc nào) rồi mới cấp **Presigned GET URL sống đúng 30–60 giây**; (4) Thiết lập S3 Lifecycle chuyển sang lưu trữ lạnh hoặc tự xóa theo quy định pháp luật lưu trữ dữ liệu cá nhân.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc trọn gói Upload Video khóa học (tối đa 2 GB) cho nền tảng EdTech',
    brief: `Giảng viên cần tải lên video bài giảng nặng tối đa 2 GB từ mạng Wi-Fi gia đình không ổn định, sau đó học viên đã mua khóa học có thể xem mượt trên web/mobile. Hãy trình bày bản thiết kế kỹ thuật gồm đủ 4 phần:
1) Vòng đời API (Control Plane vs Data Plane) sử dụng **S3 Multipart Upload + Presigned URL** (chỉ rõ các endpoint, kích thước mỗi mảnh, số luồng song song, xử lý retry mảnh lỗi).
2) Bảo mật & CORS bắt buộc (Private Bucket, đặt tên Key UUID, ràng buộc dung lượng & \`Content-Type\`, CORS \`ExposeHeaders: ["ETag"]\`, cách cấp quyền xem video cho học viên).
3) Xử lý hậu kỳ bất đồng bộ (S3 Event Notification → Queue → Worker kiểm tra Magic Bytes, chuyển mã HLS 1080p/720p, cập nhật DB \`READY\`).
4) Tối ưu chi phí lưu trữ & băng thông (Lifecycle Rule \`AbortIncompleteMultipartUpload\` và chiến lược R2 / CDN giảm phí Egress).`,
    rubric: [
      '30% Vòng đời Multipart Upload chính xác (`CreateMultipartUpload` → xin Presigned URL từng mảnh 10 MB → PUT song song + gom `ETag` → `CompleteMultipartUpload`)',
      '25% Bảo mật & CORS đầy đủ (Private Bucket, UUID Key, TTL ngắn, CORS `ExposeHeaders: ["ETag"]`, Signed URL khi xem)',
      '25% Hậu kỳ bất đồng bộ chặt chẽ (S3 Event → Queue → Worker kiểm tra Magic Bytes + chuyển mã HLS → đổi DB sang `READY`)',
      '20% Tối ưu chi phí thực tế (Lifecycle Rule `AbortIncompleteMultipartUpload` sau 1 ngày, dọn file mồ côi `tmp/`, dùng Cloudflare R2 hoặc CDN giảm Egress)',
    ],
    sampleSolution: `### 1. Vòng đời Multipart Upload (Control Plane vs Data Plane)
1. **Khởi tạo phiên**: Client gọi \`POST /v1/videos/uploads\` gửi \`{ filename, sizeBytes <= 2GB, contentType: "video/mp4" }\`. App Server kiểm tra quyền giảng viên, sinh \`fileKey = "raw/" + uuid() + ".mp4"\`, gọi S3 \`CreateMultipartUpload\` lấy \`uploadId\`, lưu DB trạng thái \`PENDING\`.
2. **Xin vé ký sẵn theo lô**: Client cắt video 2 GB thành 200 mảnh (mỗi mảnh **10 MB**, đạt chuẩn tối thiểu ≥ 5 MB của S3), gọi \`POST /v1/videos/uploads/{id}/part-urls\` nhận danh sách Presigned PUT URL (TTL **10 phút**).
3. **Đẩy song song & Retry cục bộ**: Client tải song song **4 mảnh/lúc** trực tiếp lên S3/R2, lưu cặp \`(PartNumber, ETag)\` từ response header (nhờ cấu hình CORS expose \`ETag\`). Nếu mảnh #142 rớt mạng, chỉ retry đúng 10 MB của mảnh #142 bằng Exponential Backoff.
4. **Hoàn tất ghép file**: Client gửi \`POST /v1/videos/uploads/{id}/complete\` kèm mảng \`[{ PartNumber, ETag }]\` → App Server gọi \`CompleteMultipartUpload\` để S3 ghép thành file hoàn chỉnh.

### 2. Bảo mật & Cấu hình CORS
- **Private 100%**: Bật \`Block All Public Access\` cho cả Bucket gốc (\`raw/\`) lẫn Bucket phân phối (\`hls/\`).
- **CORS trên Bucket**: Cho phép đúng \`AllowedOrigins: ["https://studio.edtech.vn"]\`, \`AllowedMethods: ["PUT", "HEAD"]\` và bắt buộc \`ExposeHeaders: ["ETag"]\`.
- **Chống xem lậu**: Khi học viên đã mua khóa học bấm phát video, Backend cấp **CloudFront/R2 Signed Cookie** (hoặc Signed URL ngắn hạn) cho thư mục phân đoạn HLS của đúng bài học đó.

### 3. Hậu kỳ bất đồng bộ (Async Pipeline)
- S3 tự động bắn sự kiện \`ObjectCreated\` (không tin thông báo từ Client) vào SQS/RabbitMQ.
- Worker tải đầu file kiểm tra **Magic Bytes** đúng định dạng MP4/MOV, quét mã độc, dùng FFmpeg chuyển mã sang **HLS nhiều độ phân giải (1080p/720p/480p)** + trích ảnh thumbnail, đẩy sang Bucket phân phối rồi cập nhật DB \`status = READY\`.

### 4. Tối ưu chi phí lưu trữ & băng thông
- **Dọn mảnh rác ẩn**: Bật S3 Lifecycle Rule \`AbortIncompleteMultipartUpload\` sau **1 ngày** và tự xóa file gốc trong \`raw/\` sau khi chuyển mã HLS thành công 7 ngày.
- **Giảm phí Egress**: Lưu trữ video phân phối trên **Cloudflare R2** (0đ phí băng thông tải ra) kết hợp CDN cache các đoạn \`.ts\`/\`.m4s\` ở biên gần học viên Việt Nam.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao khi thiết kế S3 Multipart Upload, chúng ta thường chọn kích thước mỗi mảnh (chunk) khoảng 5–10 MB chứ không cắt nhỏ 100 KB (cho dễ retry) hoặc quá lớn 200 MB?',
      expectedPoints: 'Có 3 ràng buộc kỹ thuật: (1) **Giới hạn chuẩn S3**: S3 bắt buộc mỗi mảnh (trừ mảnh cuối) phải đạt **tối thiểu 5 MB**, và tổng số mảnh tối đa là **10.000 mảnh**; (2) Nếu mảnh quá nhỏ, chi phí overhead số lượng HTTP request/TLS và phí API `PUT` của S3 tăng vọt; (3) Nếu mảnh quá lớn (200 MB), khi rớt mạng 4G phải gửi lại cả 200 MB rất chậm và ngốn RAM trình duyệt khi đọc mảng byte. Mức **5–10 MB/mảnh** là điểm cân bằng vàng giữa tốc độ tải song song và chi phí retry!',
    },
    {
      role: 'Security Lead',
      question: 'Nếu Bucket chứa ảnh đại diện người dùng bị cấu hình sai cho phép upload file `.svg` hoặc `.html` rồi mở trực tiếp trên cùng tên miền với ứng dụng chính (`app.vn/uploads/avatar.svg`), lỗ hổng nghiêm trọng nào sẽ xảy ra và bạn chặn triệt để thế nào?',
      expectedPoints: 'Sẽ xảy ra lỗ hổng **Stored XSS (Cross-Site Scripting)** cực kỳ nguy hiểm! File `.svg` thực chất là XML có thể nhúng trực tiếp thẻ `<script>...</script>`. Khi nạn nhân mở link ảnh trên cùng origin `app.vn`, mã JavaScript độc hại chạy với toàn quyền của `app.vn` để đánh cắp phiên hoặc thực hiện thao tác thay nạn nhân! Cách chặn triệt để 3 lớp: (1) Phục vụ toàn bộ file người dùng (UGC) trên một **domain tách biệt hoàn toàn** (ví dụ `cdn-user-content.net` khác origin với `app.vn`); (2) Bắt buộc Worker kiểm tra Magic Bytes và **tái mã hóa (re-encode)** ảnh sang WebP/JPEG thuần (loại bỏ hoàn toàn SVG/HTML); (3) Trả header `Content-Disposition: attachment` và `X-Content-Type-Options: nosniff` cho các file tài liệu tải về.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Sáng thứ Hai bạn nhận cảnh báo chi phí lưu trữ S3 tăng gấp 4 lần trong 1 tháng qua, nhưng khi mở S3 Console kiểm tra dung lượng các thư mục thì tổng file chỉ tăng 10%. Bạn chẩn đoán và xử lý sự cố này theo các bước nào?',
      expectedPoints: 'Dấu hiệu kinh điển của **mảnh Multipart Upload bỏ dở (Incomplete Multipart Uploads)** hoặc **nhiều phiên bản cũ (S3 Versioning)** ẩn khỏi giao diện liệt kê chuẩn! Các bước xử lý ngay: (1) Dùng AWS CLI `aws s3api list-multipart-uploads` và S3 Storage Lens để đo chính xác dung lượng mảnh upload dở dang bị ẩn; (2) Bật ngay **S3 Lifecycle Rule `AbortIncompleteMultipartUpload` sau 1 ngày** để AWS tự động dọn sạch toàn bộ mảnh rác cũ và ngăn tái diễn; (3) Kiểm tra thêm S3 Versioning (bật `NoncurrentVersionExpiration`) và thêm rule tự xóa thư mục tạm `tmp/` sau 24 giờ, đồng thời đặt AWS Budget Alert cảnh báo bất thường mỗi tuần.',
    },
  ],
};
