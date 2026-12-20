import type { Lesson } from '../../types';

export const m4_07_presigned_upload: Lesson = {
  slug: 'm4-07-presigned-upload',
  module: 4,
  order: 7,
  code: '4.7',
  title: 'Upload file lớn & Presigned URL',
  subtitle: 'Vì sao không bao giờ đẩy video 1 GB đi qua App Server — làm chủ luồng xin Presigned URL → PUT thẳng lên S3/R2/MinIO, Multipart Upload và Resumable Upload (tus).',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân tích chính xác 3 lý do đẩy file lớn qua App Server (Proxy Upload) sẽ bóp nghẹt băng thông, RAM và gây lỗi timeout',
    'Thiết kế trọn vẹn luồng Direct-to-Storage bằng **Presigned URL** (AWS S3, Cloudflare R2, MinIO) có giới hạn kích thước, kiểu file và thời hạn ngắn',
    'Hiểu cơ chế **S3 Multipart Upload** cắt file 1 GB thành nhiều phần 10 MB tải song song và ghép lại không cần gửi lại từ đầu',
    'Biết cách dùng giao thức **Resumable Upload (tus)** để tiếp tục tải lên khi người dùng mất Wi-Fi/4G giữa chừng',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt / App', sublabel: 'Video 1 GB', x: 130, y: 230 },
    { id: 'api', kind: 'server', label: 'App Server (API)', sublabel: 'Auth + Ký URL nhẹ', x: 470, y: 115 },
    { id: 's3', kind: 'cdn', label: 'Object Storage', sublabel: 'S3 / R2 / MinIO', x: 520, y: 345 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'fileKey + status', x: 840, y: 115 },
    { id: 'worker', kind: 'queue', label: 'Queue / Worker', sublabel: 'Nén video, quét virus', x: 840, y: 345 },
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
      title: 'Vấn đề: Đẩy video 1 GB đi qua App Server — công thức làm sập cả hệ thống!',
      shortTitle: 'Sập App Server',
      phase: 'problem',
      body: 'Nếu 100 người dùng cùng upload video 1 GB đi qua App Server (Node.js/Java) rồi App Server mới đẩy tiếp lên S3: băng thông mạng bị nhân đôi (100 GB vào + 100 GB ra), RAM/Disk đệm tràn ngập, Load Balancer (NGINX/Cloudflare) cắt kết nối vì **Timeout 60–100 giây** → mọi API khác cũng chết lây!',
      callouts: [
        { kind: 'key', title: 'Chi phí ẩn cực đắt', text: 'Proxy file lớn qua App Server khiến bạn phải trả tiền gấp đôi cho băng thông và scale hàng chục máy chủ chỉ để làm "ống dẫn nước" trung gian.' },
      ],
      visibleNodes: ['client', 'api', 's3'],
      highlight: ['api'],
      packets: [
        { from: 'client', to: 'api', type: 'error', label: 'POST 1 GB video → Nghẽn RAM & CPU!' },
        { from: 'api', to: 's3', type: 'lost', label: '504 Gateway Timeout sau 60s!' },
      ],
      metrics: { 'Tải qua App Server': '100 GB (Quá tải!)', 'Rủi ro 504 Timeout': 'Rất cao' },
    },
    {
      title: 'Bước 1: Client gửi metadata nhẹ (1 KB) lên App Server xin "Vé tạm" Presigned URL',
      shortTitle: 'Xin Vé ký sẵn',
      phase: 'solution',
      body: 'Client KHÔNG gửi file lên App Server! Nó chỉ gửi `POST /v1/uploads/presign { filename, contentType, sizeBytes }`. App Server kiểm tra đăng nhập, kiểm tra định mức dung lượng, ghi 1 dòng `PENDING` vào DB rồi dùng khóa bí mật AWS/R2 **ký cục bộ (0 ms gọi mạng!)** một đường dẫn **Presigned URL** chỉ sống 5 phút!',
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'POST /uploads/presign (500 bytes)' },
        { from: 'api', to: 'db', type: 'event', label: 'INSERT upload (PENDING)' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK { uploadUrl (TTL 5p), fileKey }' },
      ],
      metrics: { 'Dữ liệu qua API': 'Chỉ 1 KB!', 'CPU ký URL': '< 1 ms (HMAC cục bộ)' },
    },
    {
      title: 'Bước 2: Client `PUT` thẳng file lên Object Storage (S3 / R2 / MinIO)!',
      shortTitle: 'PUT thẳng S3',
      phase: 'solution',
      body: 'Trình duyệt dùng ngay `uploadUrl` có chữ ký tạm để bắn HTTP `PUT` trực tiếp tới hạ tầng Object Storage siêu khỏe (AWS S3, Cloudflare R2, MinIO). App Server hoàn toàn rảnh tay phục vụ hàng chục nghìn request API bình thường khác!',
      visibleNodes: ['client', 'api', 's3', 'db'],
      highlight: ['client', 's3'],
      packets: [
        { from: 'client', to: 's3', type: 'request', label: 'PUT https://s3.../video.mp4?X-Amz-Signature=...' },
        { from: 's3', to: 'client', type: 'response', label: '200 OK + ETag: "9b2cf..."' },
      ],
      metrics: { 'Tải qua App Server': '0 byte file!', 'Băng thông S3': 'Gần như vô hạn' },
    },
    {
      title: 'Nâng cấp cho file siêu lớn (> 100 MB): Multipart Upload tải song song từng mảnh!',
      shortTitle: 'Cắt mảnh song',
      phase: 'solution',
      body: 'Nếu video nặng 2 GB mà rớt mạng ở 95%, tải lại 1 cục từ đầu sẽ là cực hình! Với **S3 Multipart Upload**, trình duyệt cắt video thành 200 mảnh (mỗi mảnh 10 MB), xin Presigned URL cho từng mảnh, tải **4–6 mảnh song song** (nhanh gấp 4×). Mảnh #188 rớt mạng → chỉ gửi lại đúng 10 MB của mảnh #188!',
      visibleNodes: ['client', 'api', 's3'],
      highlight: ['client', 's3'],
      packets: [
        { from: 'client', to: 's3', type: 'request', label: 'PUT Part 1 (10MB) + Part 2 + Part 3 song song' },
        { from: 's3', to: 'client', type: 'response', label: 'Trả ETag từng mảnh' },
        { from: 'client', to: 'api', type: 'request', label: 'CompleteMultipartUpload(danh sách ETag)' },
      ],
      metrics: { 'Tốc độ upload': 'Tăng 3–5× (song song)', 'Rớt mạng ở 95%': 'Chỉ gửi lại 1 mảnh 10 MB' },
    },
    {
      title: 'Bước 3: Xác nhận an toàn bằng S3 Event Notification → Quét virus & nén video!',
      shortTitle: 'S3 Event nền',
      phase: 'solution',
      body: 'Đừng chỉ tin Client báo *"Em upload xong rồi"* (nhỡ Client nói dối hoặc gửi file lỗi!). Khi S3 nhận đủ file, S3 tự bắn sự kiện (`ObjectCreated`) vào Queue để Worker kiểm tra lại kích thước thật, Magic Bytes, quét mã độc, tạo ảnh thu nhỏ (thumbnail) rồi mới đổi trạng thái DB sang `READY`!',
      visibleNodes: ['client', 'api', 's3', 'db', 'worker'],
      highlight: ['s3', 'worker', 'db'],
      packets: [
        { from: 's3', to: 'worker', type: 'event', label: 'S3 Event: ObjectCreated (video.mp4)' },
        { from: 'worker', to: 'db', type: 'event', label: 'Verify + Transcode → status = READY' },
      ],
      metrics: { 'Tin cậy': 'Xác thực từ phía S3', 'Định dạng an toàn': 'Kiểm tra Magic Bytes' },
    },
    {
      title: 'Tổng kết: App Server chỉ cấp phép & giữ khóa — Storage lo băng thông!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Nhờ kiến trúc **Presigned URL + Multipart / Resumable (tus)**, ngay cả một App Server nhỏ 2 GB RAM cũng có thể phục vụ hàng chục nghìn người dùng upload video 4K cùng lúc mà không hề giật lag.',
      visibleNodes: ['client', 'api', 's3', 'db', 'worker'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Control Plane (nhẹ)' },
        { from: 'client', to: 's3', type: 'request', label: 'Data Plane (nặng)' },
        { from: 's3', to: 'worker', type: 'event', label: 'Async Pipeline' },
      ],
      metrics: { 'Kiến trúc': 'Tách Control Plane & Data Plane' },
    },
  ],
  theory: {
    intro:
      'Một trong những nguyên tắc kiến trúc quan trọng nhất khi xây hệ thống chịu tải cao là **tách biệt Control Plane (điều khiển, xác thực nhẹ) và Data Plane (luồng dữ liệu nặng)**. Presigned URL chính là hiện thân hoàn hảo của nguyên tắc này.',
    beginnerAnalogy: {
      headline: 'Proxy Upload là "Bắt giám đốc tự bê bao gạo 50 kg vào kho", còn Presigned URL là "Giám đốc ký giấy thông hành có hạn 5 phút"!',
      story:
        '- **Cách cũ (Đẩy file qua App Server)**: Khách chở 100 bao gạo (video 1 GB) tới trước cửa văn phòng. Anh lễ tân (`App Server`) phải tự tay vác từng bao gạo đi qua sảnh văn phòng rồi chở sang kho lớn (`S3`). Văn phòng tắc cứng, không ai vào giao dịch được nữa!\n- **Cách Presigned URL**: Khách chỉ đưa tờ phiếu kê khai nhẹ tênh cho lễ tân kiểm tra giấy tờ. Lễ tân kiểm tra xong liền **ký một tờ Giấy Thông Hành (`Presigned URL`)** ghi rõ: *"Chỉ cho phép biển số xe này đổ tối đa 1 bao gạo vào ô kệ #99 trong vòng 5 phút!"*. Khách lái thẳng xe tải vào cổng kho lớn (`S3/R2`) đổ hàng cực nhanh!\n- **Còn Multipart / Resumable Upload (tus)**: Thay vì vác 1 cục đá nặng 1 tấn đi cầu thang (trượt chân một cái là lăn xuống đất vác lại từ đầu), bạn chia thành **100 viên gạch nhỏ** — nhiều người cùng khiêng song song, lỡ rớt 1 viên chỉ nhặt lại đúng viên đó!',
      mapping: [
        { realLife: 'Lễ tân văn phòng chỉ kiểm tra thẻ và ký giấy thông hành', techConcept: 'App Server sinh Presigned URL', meaning: 'Chỉ xử lý xác thực/phân quyền nhẹ (< 1 KB), không tốn băng thông truyền file.' },
        { realLife: 'Giấy thông hành ghi rõ ô kệ, trọng lượng tối đa và hạn 5 phút', techConcept: 'Presigned URL / Presigned POST Policy', meaning: 'URL có chữ ký AWS SigV4 cho phép upload tạm mà KHÔNG lộ khóa bí mật AWS.' },
        { realLife: 'Kho bãi công nghiệp sức chứa không giới hạn', techConcept: 'Object Storage (AWS S3, Cloudflare R2, MinIO)', meaning: 'Chịu tải băng thông hàng trăm Gbps, lưu trữ bền bỉ 99.999999999%.' },
        { realLife: 'Chia 1 kiện 1 tấn thành 100 thùng nhỏ khiêng song song', techConcept: 'Multipart Upload / Giao thức `tus`', meaning: 'Tăng tốc độ tải lên và phục hồi (resume) ngay vị trí rớt mạng.' },
      ],
    },
    sections: [
      {
        heading: '1. So sánh 3 kỹ thuật Upload file trên Web/Mobile',
        paragraphs: [
          'Chọn đúng kỹ thuật theo kích thước file và điều kiện mạng của người dùng:',
        ],
        table: {
          headers: ['Kỹ thuật', 'Kích thước phù hợp', 'Tải lên App Server', 'Tiếp tục khi rớt mạng (Resume)?', 'Ví dụ thực tế'],
          rows: [
            ['`multipart/form-data` qua App Server', 'Nhỏ (≤ 5–10 MB)', 'Cao (đi qua RAM/mạng API)', 'Không', 'Ảnh đại diện nhỏ, form đơn giản'],
            ['Presigned URL (Single PUT)', 'Trung bình (5 MB – 100 MB)', '**0 byte file**', 'Không (phải gửi lại nếu đứt)', 'Tài liệu PDF, ảnh chất lượng cao'],
            ['S3 Multipart Upload / `tus` Protocol', 'Lớn (> 100 MB tới vài TB)', '**0 byte file** (hoặc server tus chuyên dụng)', '**Có** (chỉ gửi lại mảnh lỗi / offset còn thiếu)', 'YouTube, Google Drive, TikTok, Vimeo'],
          ],
        },
      },
      {
        heading: '2. Cách ký Presigned URL an toàn & Giao thức mở `tus` (Resumable Upload)',
        paragraphs: [
          'Điều kỳ diệu của Presigned URL là App Server **không cần gọi mạng sang S3** khi tạo URL — nó chỉ chạy thuật toán ký mật mã **AWS Signature Version 4 (HMAC-SHA256)** ngay trên CPU trong chưa tới 1 mili-giây:',
        ],
        code: {
          language: 'typescript',
          caption: 'Sinh Presigned PUT URL có khóa chặt Content-Type và thời hạn 300 giây (AWS SDK v3)',
          content: `import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const command = new PutObjectCommand({
  Bucket: 'my-app-uploads-private',
  Key: 'uploads/' + userId + '/' + crypto.randomUUID() + '.mp4', // KHÔNG dùng tên gốc user gửi!
  ContentType: 'video/mp4',                              // Khóa chặt MIME type
  ContentLength: requestedSizeBytes,                     // Khóa chính xác dung lượng (hoặc dùng Presigned POST Policy)
});

// Ký cục bộ bằng AccessKey/SecretKey trên server — TTL chỉ 5 phút (300s)
const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });`,
        },
        bullets: [
          '**Giao thức `tus` (`https://tus.io`)**: Chuẩn mở dựa trên HTTP `PATCH` + header `Upload-Offset`. Khi mất mạng 4G trên thang máy, app gửi `HEAD /files/abc` hỏi server *"Mày đã nhận tới byte nào rồi?"*, server trả `Upload-Offset: 52428800` → app gửi tiếp đúng từ byte thứ 52.428.800!',
          '**Cấu hình CORS trên Bucket S3/R2**: Vì trình duyệt gửi `PUT` từ `https://app.shop.vn` sang tên miền khác `https://bucket.s3.amazonaws.com`, bạn **bắt buộc** khai báo quy tắc CORS cho phép method `PUT`, origin của app và expose header `ETag` (rất hay bị quên khi làm Multipart Upload!).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Người dùng lách Presigned PUT URL để upload file 50 GB làm cháy ví AWS!',
        scenario: 'Backend ký Presigned PUT URL mà KHÔNG ràng buộc `ContentLength` (hoặc không dùng `Presigned POST` có điều kiện `["content-length-range", 1, 104857600]`).',
        impact: 'Kẻ xấu cầm URL hợp lệ 5 phút đó đẩy một file rác nặng 50 GB lên Bucket của bạn, gây tăng vọt hóa đơn lưu trữ và băng thông!',
        mitigation: 'Dùng **Presigned POST Policy** có điều kiện `content-length-range` (hoặc khóa chặt `ContentLength` trong Presigned PUT) + cấu hình **S3 Lifecycle Rule** tự động xóa các file `PENDING` hoặc Multipart Upload bỏ dở (AbortIncompleteMultipartUpload) sau 24 giờ!',
      },
      {
        title: 'Quên dọn dẹp các mảnh Multipart Upload bỏ dở (Orphaned Parts)',
        scenario: 'Người dùng tải được 80% video 2 GB (1.6 GB đã nằm trên S3) rồi đóng trình duyệt bỏ đi không bấm Complete.',
        impact: '1.6 GB mảnh rác ẩn đó **không hiện trong danh sách file bình thường của S3**, nhưng AWS vẫn **tính tiền lưu trữ đều đặn mỗi tháng**! Nhiều công ty bất ngờ vì hàng chục TB mảnh rác ẩn!',
        mitigation: 'Luôn bật quy tắc **S3 Bucket Lifecycle: `AbortIncompleteMultipartUpload` sau 1–3 ngày** ngay khi tạo Bucket!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đặt tên file (`Key`) khi lưu lên S3/R2',
        junior: 'Lấy nguyên tên file người dùng gửi lên (`uploads/${req.body.filename}`) → hai người cùng tải `avatar.jpg` ghi đè nhau, hoặc kẻ xấu gửi `../../public/index.html` (Path Traversal)!',
        senior: 'Luôn sinh `Key` bằng **UUID v4/v7 ngẫu nhiên** (`uploads/2026/10/0192a3f4-...`), lưu tên hiển thị gốc của người dùng vào cột `original_filename` trong Database.',
      },
      {
        topic: 'Cho phép tải xuống / xem lại file riêng tư (như ảnh CCCD, hợp đồng)',
        junior: 'Mở Public toàn bộ Bucket S3 để hiển thị ảnh cho dễ → bất kỳ ai đoán được link hoặc quét Google đều xem trộm được CCCD của toàn bộ khách hàng!',
        senior: 'Giữ Bucket **Private 100%** (Block All Public Access). Khi người dùng có quyền muốn xem hợp đồng, App Server kiểm tra phân quyền rồi ký một **Presigned GET URL** (hoặc CloudFront Signed URL) chỉ có hiệu lực 60 giây!',
      },
    ],
    myths: [
      {
        myth: 'Dùng Presigned URL nghĩa là phải gửi AWS Secret Key xuống trình duyệt để trình duyệt tự upload lên S3.',
        truth:
          'TUYỆT ĐỐI KHÔNG! AWS Secret Key nằm 100% an toàn trên Backend. Backend chỉ dùng khóa đó tính ra **1 chuỗi chữ ký ngắn hạn gắn vào 1 URL duy nhất** (`X-Amz-Signature`) — kẻ xấu có URL đó cũng không thể truy cập file khác hay suy ngược ra Secret Key.',
      },
    ],
    references: [
      { label: 'AWS S3 Docs — Uploading Objects Using Presigned URLs', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html' },
      { label: 'AWS S3 Docs — Uploading and Copying Objects Using Multipart Upload', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html' },
      { label: 'tus.io — Open Protocol for Resumable File Uploads', url: 'https://tus.io/protocols/resumable-upload' },
    ],
  },
  realWorld: [
    {
      app: 'YouTube, TikTok & Google Drive',
      tag: 'Resumable & Chunked Upload',
      title: 'Đang tải video 4K lên YouTube thì mất Wi-Fi — mở lại vẫn tiếp tục từ 78%!',
      story:
        'YouTube và Google Drive sử dụng cơ chế **Resumable Chunked Upload** (tương đồng với giao thức `tus`): trước khi đẩy byte video nào, trình duyệt mở một phiên upload và nhận URL phiên duy nhất. Video được cắt thành từng khối nhiều MB đẩy thẳng lên cụm máy chủ lưu trữ chuyên biệt (Data Plane), liên tục kiểm tra byte offset để tự động nối lại mỗi khi mạng 4G/Wi-Fi bị gián đoạn.',
      takeaway: 'File càng lớn và mạng di động càng chập chờn, chia mảnh (Chunking) và nối tiếp (Resumable) càng mang lại trải nghiệm sống còn.',
    },
    {
      app: 'Cloudflare R2 + Hệ thống EdTech Việt Nam',
      tag: 'Tiết kiệm chi phí băng thông',
      title: 'Học viên nộp video bài tập trực tiếp lên R2 bằng Presigned URL',
      story:
        'Nhiều nền tảng học trực tuyến tại Việt Nam cho phép học viên nộp hàng chục nghìn video thuyết trình mỗi tuần bằng **Presigned URL lên Cloudflare R2** (tương thích 100% API của AWS S3 nhưng **miễn phí băng thông tải ra — 0đ Egress Fee**). App Server chỉ tốn 1 máy chủ nhỏ để cấp phát URL ký sẵn, giúp giảm 80% chi phí hạ tầng so với đẩy qua server cũ.',
      takeaway: 'Học chuẩn S3 Presigned URL một lần, bạn dùng được cho cả AWS S3, Cloudflare R2, Google Cloud Storage và MinIO tự host!',
    },
  ],
  lab: {
    summary: 'Thực hành luồng Presigned URL chuẩn bằng MinIO cục bộ (Docker) hoặc thử ký URL bằng AWS SDK v3 trong Node.js và dùng `curl -T` upload thẳng không qua App Server.',
    tools: ['Terminal', 'Docker (MinIO)', 'curl'],
    steps: [
      {
        title: 'Khởi chạy Object Storage tương thích S3 ngay trên máy với MinIO',
        instruction: 'Chạy MinIO bằng Docker để có một hệ thống giống hệt AWS S3 ngay trên `localhost:9000` (Console ở `localhost:9001`).',
        command: 'docker run -p 9000:9000 -p 9001:9001 -e MINIO_ROOT_USER=admin -e MINIO_ROOT_PASSWORD=password123 quay.io/minio/minio server /data --console-address ":9001"',
        expectedOutput: 'MinIO Object Storage Server khởi chạy tại http://127.0.0.1:9000 và Console http://127.0.0.1:9001',
      },
      {
        title: 'Upload thẳng file bằng `curl -T` vào một Presigned URL',
        instruction: 'Sau khi sinh một `presignedUrl` từ code Node.js (`getSignedUrl`), dùng `curl` gửi `PUT` trực tiếp lên MinIO/S3 kèm đúng header `Content-Type` đã ký.',
        command: 'curl.exe -i -X PUT -H "Content-Type: video/mp4" --upload-file demo.mp4 "<PRESIGNED_URL_CUA_BAN>"',
        expectedOutput: 'HTTP/1.1 200 OK ... ETag: "d41d8cd98f00b204e9800998ecf8427e"',
        tip: 'Thử đổi sai `Content-Type` sang `image/png` rồi gửi lại — bạn sẽ thấy MinIO/S3 lập tức từ chối bằng mã `403 SignatureDoesNotMatch`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi làm S3 Multipart Upload từ trình duyệt, nếu quên thêm `ETag` vào `ExposeHeaders` trong cấu hình CORS của Bucket thì bước `CompleteMultipartUpload` sẽ thất bại?',
      'Vì sao không nên chỉ dựa vào yêu cầu `POST /uploads/complete` từ Client để tin chắc rằng file đã được tải lên đầy đủ và an toàn?',
    ],
  },
  quiz: [
    {
      id: 'm4-07-q1',
      kind: 'single',
      prompt: 'Lợi ích kiến trúc lớn nhất của việc dùng **Presigned URL** thay vì đẩy file video 1 GB đi qua App Server là gì?',
      options: [
        'Tự động nén video 1 GB xuống còn 1 MB ngay trên đường truyền',
        'Tách luồng dữ liệu nặng (Data Plane) đi thẳng từ Client lên Object Storage (S3/R2), giải phóng hoàn toàn RAM, băng thông và kết nối của App Server',
        'Không cần xác thực đăng nhập người dùng nữa',
        'Cho phép mọi người dùng trên Internet tự do xóa file trong Bucket',
      ],
      correctIndex: 1,
      explanation: 'App Server chỉ làm nhiệm vụ xác thực và ký 1 URL ngắn hạn (vài trăm byte); toàn bộ 1 GB dữ liệu đi thẳng giữa Client và hạ tầng S3/R2/MinIO.',
    },
    {
      id: 'm4-07-q2',
      kind: 'single',
      prompt: 'Trong cơ chế **S3 Multipart Upload**, điều gì xảy ra nếu 1 mảnh 10 MB bị lỗi mạng khi đã tải được 85% của file 1 GB?',
      options: [
        'Phải tải lại toàn bộ 1 GB từ đầu',
        'Chỉ cần tải lại duy nhất mảnh 10 MB bị lỗi đó mà không mất các mảnh đã thành công trước đó',
        'S3 tự động bỏ qua mảnh lỗi và ghép video bị thiếu đoạn',
        'Trình duyệt bắt buộc phải khởi động lại máy tính',
      ],
      correctIndex: 1,
      explanation: 'Multipart Upload chia file lớn thành nhiều mảnh đánh số độc lập (`PartNumber`), cho phép tải song song và chỉ retry đúng mảnh gặp sự cố mạng.',
    },
    {
      id: 'm4-07-q3',
      kind: 'incident',
      context: 'Hóa đơn AWS S3 tháng này tăng vọt 3.000 USD dù giao diện quản lý Bucket chỉ hiển thị tổng cộng 200 GB file hợp lệ. Đội vận hành kiểm tra thấy tính năng upload video lớn bằng S3 Multipart Upload mới ra mắt 2 tháng trước và rất nhiều người dùng đóng tab giữa chừng.',
      prompt: 'Nguyên nhân có khả năng cao nhất và cách khắc phục triệt để là gì?',
      options: [
        'Do AWS tính sai tiền',
        'Do hàng nghìn mảnh **Multipart Upload bỏ dở (incomplete parts)** vẫn nằm ẩn trên S3 và bị tính phí → cần bật S3 Lifecycle Rule `AbortIncompleteMultipartUpload` tự động dọn sau 1–3 ngày',
        'Do người dùng xem video quá nhiều lần',
        'Do quên cài chứng chỉ SSL cho trang web',
      ],
      correctIndex: 1,
      explanation: 'Các mảnh của Multipart Upload chưa gọi `Complete` hay `Abort` sẽ tồn tại ẩn mãi mãi và bị tính phí lưu trữ đầy đủ. Bật Lifecycle Rule `AbortIncompleteMultipartUpload` là tiêu chuẩn bắt buộc.',
    },
    {
      id: 'm4-07-q4',
      kind: 'single',
      prompt: 'Để tạo ra một **Presigned URL**, App Server cần thực hiện thao tác nào sau đây?',
      options: [
        'Gọi một API nặng sang AWS S3 để tải trước file trống lên',
        'Gửi AWS Secret Key xuống JavaScript trình duyệt để trình duyệt tự ký',
        'Dùng khóa bí mật trên Backend để ký cục bộ bằng thuật toán mật mã (AWS SigV4) trong < 1 ms mà không cần gọi mạng sang S3',
        'Chuyển Bucket S3 sang chế độ Public trong 5 phút',
      ],
      correctIndex: 2,
      explanation: 'Presigned URL được tính toán hoàn toàn cục bộ bằng HMAC-SHA256 (SigV4) trên CPU của App Server, không tốn round-trip mạng sang S3 và không lộ Secret Key.',
    },
    {
      id: 'm4-07-q5',
      kind: 'single',
      prompt: 'Giao thức mở **`tus` (tus.io)** giải quyết bài toán nổi bật nào trong upload file lớn?',
      options: [
        'Thay thế DNS bằng Blockchain',
        'Chuẩn hóa **Resumable Upload** qua HTTP (`HEAD` hỏi `Upload-Offset` + `PATCH` gửi tiếp đúng từ byte bị ngắt) khi mạng di động chập chờn',
        'Chuyển đổi file Word sang ảnh PNG trên trình duyệt',
        'Tự động dịch phụ đề video sang tiếng Việt',
      ],
      correctIndex: 1,
      explanation: '`tus` là giao thức mở chuẩn hóa việc tạm dừng và tải tiếp (resumable) ở mức từng byte offset qua HTTP, được dùng rộng rãi bởi Cloudflare Stream, Vimeo và Supabase Storage.',
    },
  ],
  interview: [
    {
      question: 'Trong luồng Presigned URL, làm thế nào ngăn chặn người dùng sửa đổi `Content-Type` hoặc upload file 10 GB vượt quá hạn mức 50 MB đã quy định?',
      answer:
        'Có 2 cách chuẩn: (1) Với **Presigned POST**, khai báo chính sách `Conditions` gồm `["content-length-range", 1, 52428800]` và `["starts-with", "$Content-Type", "image/"]` — S3 sẽ từ chối ngay ở tầng lưu trữ nếu vi phạm. (2) Với **Presigned PUT**, ký buộc chính xác `ContentLength` và `ContentType` vào chữ ký SigV4 (nếu client gửi khác đi 1 byte sẽ bị `403 SignatureDoesNotMatch`), kết hợp Worker kiểm tra Magic Bytes thật qua S3 Event Notification sau khi upload xong.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc Upload Video khóa học (tối đa 2 GB) cho nền tảng EdTech',
    brief: `Giảng viên cần tải lên video bài giảng nặng tối đa 2 GB từ mạng Wi-Fi gia đình không ổn định. Hãy vẽ/mô tả kiến trúc trọn gói gồm:
1) Các bước gọi API (Control Plane vs Data Plane) dùng **S3 Multipart Upload + Presigned URL**.
2) Cấu hình bảo mật bắt buộc (Bucket Private, đặt tên Key UUID, CORS \`ExposeHeaders: ["ETag"]\`, giới hạn kích thước & TTL).
3) Xử lý hậu kỳ (S3 Event → Queue → Worker chuyển mã HLS + quét kiểm tra file) và chính sách dọn rác chi phí (\`AbortIncompleteMultipartUpload\`).`,
    rubric: [
      '40% Mô tả đúng đủ vòng đời Multipart Upload (`Initiate` → xin Presigned URL từng part → PUT song song + lưu `ETag` → `Complete`)',
      '30% Chỉ rõ ít nhất 3 lớp bảo mật (Private Bucket, UUID Key, ràng buộc size/Content-Type, CORS expose `ETag`)',
      '30% Có luồng xử lý hậu kỳ bất đồng bộ qua S3 Event + Queue và bật Lifecycle Rule dọn mảnh bỏ dở',
    ],
    sampleSolution: `- **1) Vòng đời Multipart Upload:**
  1. \`POST /v1/videos/uploads\` (metadata tên, size ≤ 2 GB, \`video/mp4\`) → App Server kiểm tra quyền giảng viên, tạo \`uploadId\` với S3 (\`CreateMultipartUpload\`), lưu DB \`PENDING\` với \`key = videos/{uuid}.mp4\`.
  2. Client cắt file thành các mảnh 10 MB, gọi \`POST /v1/videos/uploads/{id}/part-urls\` nhận danh sách Presigned PUT URL (TTL 10 phút).
  3. Client tải song song 4 mảnh/lúc thẳng lên S3/R2, gom cặp \`(PartNumber, ETag)\` từ response header (nếu mảnh nào rớt mạng chỉ retry đúng mảnh đó).
  4. Client gửi \`POST /v1/videos/uploads/{id}/complete\` kèm danh sách \`ETag\` → App Server gọi \`CompleteMultipartUpload\`.
- **2) Bảo mật & CORS:** Bucket Private 100%; xem lại video bằng CloudFront/R2 Signed URL; CORS trên Bucket cho phép \`PUT\` từ domain app và bắt buộc \`ExposeHeaders: ["ETag"]\`.
- **3) Hậu kỳ & Tối ưu chi phí:** S3 bắn sự kiện \`ObjectCreated\` vào SQS → Worker xác thực Magic Bytes video, chuyển mã sang HLS nhiều độ phân giải (1080p/720p) rồi đổi DB sang \`READY\`. Bật Lifecycle Rule \`AbortIncompleteMultipartUpload\` sau **1 ngày** để không bao giờ bị tính tiền mảnh rác ẩn.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu Bucket chứa ảnh đại diện của người dùng bị cấu hình sai cho phép tải lên file `.html` hoặc `.svg` rồi mở trực tiếp trên cùng tên miền với ứng dụng chính (`app.vn/uploads/avatar.svg`), lỗ hổng nguy hiểm gì sẽ xảy ra?',
      expectedPoints: '**Stored XSS (Cross-Site Scripting)**! File `.svg` là XML có thể nhúng thẻ `<script>...</script>`. Nếu mở trực tiếp trên cùng origin `app.vn`, mã độc sẽ chạy dưới quyền của `app.vn` và chiếm đoạt phiên người dùng! Cách phòng chống: (1) Phục vụ nội dung do người dùng tải lên (UGC) trên một **domain tách biệt hoàn toàn** (như `googleusercontent.com` tách khỏi `google.com`), (2) Ép header `Content-Disposition: attachment` hoặc chuyển đổi lại ảnh sang WebP/JPEG thuần ở Worker.',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao chúng ta không cần viết endpoint `POST /uploads/presign` gọi sang S3 để xin URL cho Single PUT, nhưng với **Multipart Upload** thì bước `CreateMultipartUpload` lại BẮT BUỘC phải gọi mạng sang S3?',
      expectedPoints: 'Với Single PUT, URL ký sẵn chỉ là kết quả toán học (HMAC SigV4) từ tên Bucket + Key + Secret nên tính hoàn toàn cục bộ (0 ms mạng). Còn với Multipart Upload, S3 cần cấp phát một **UploadId duy nhất ở phía S3** để gom các mảnh lại với nhau trước khi có thể ký URL cho từng mảnh (`?partNumber=1&uploadId=...`), nên bước khởi tạo `CreateMultipartUpload` bắt buộc có 1 lần gọi mạng sang S3.',
    },
  ],
};
