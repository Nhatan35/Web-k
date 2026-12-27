import type { Lesson } from '../../types';

export const m11_04_video_stream: Lesson = {
  slug: 'm11-04-video-stream',
  module: 11,
  order: 4,
  code: '11.4',
  title: 'Case Study: Xem Video Streaming (kiểu YouTube / TikTok / Netflix)',
  subtitle:
    'Kiến trúc hoàn chỉnh từ lúc tác giả bấm Upload video 4K (2 GB) đến lúc hàng triệu người xem mượt mà không giật: S3 Presigned URL + Multipart Upload, Queue + Parallel FFmpeg Transcoding, đóng gói HLS/DASH (.m3u8 + .m4s), HTTP Range 206, CDN Edge đặt tại nhà mạng, Adaptive Bitrate (ABR) và chống tải lậu bằng Signed Cookies.',
  minutes: 28,
  level: 'advanced',
  simulator: 'range-abr',
  practicalGoal: {
    goal: 'Tự thiết kế và tối ưu chi phí cho một nền tảng Upload & Phát Video quy mô lớn (EdTech khóa học online, mạng xã hội video ngắn, livestream bán hàng) — không nghẽn Backend khi upload file 2 GB, xem mượt trên cả Wi-Fi lẫn 4G yếu, giảm 95% chi phí băng thông gốc nhờ CDN Edge và khóa chặt link chống tải lậu.',
    applications: [
      {
        situation: 'Xây dựng nền tảng bán khóa học online (EdTech) hoặc đào tạo nội bộ có hàng nghìn học viên xem video cùng lúc vào buổi tối',
        howYouUseIt:
          'Chuyển mã video sang chuẩn **HLS đa phân giải (360p/720p/1080p)** lưu trên S3/Cloudflare R2, phân phối qua CDN có PoP tại Việt Nam với `Cache-Control: immutable` và khóa quyền xem bằng **CDN Signed Cookies** để chống chia sẻ link xem chùa.',
      },
      {
        situation: 'Cho phép người dùng tải lên video độ phân giải cao (500 MB – 5 GB) trên mạng 4G chập chờn mà không làm sập API Server',
        howYouUseIt:
          'Cấp **S3 Presigned URL** kết hợp **Multipart Upload** (cắt mảnh 10 MB đẩy song song thẳng lên Object Storage, rớt mạng nối lại từ đúng mảnh lỗi) rồi đẩy sự kiện sang Queue + Worker FFmpeg xử lý nền.',
      },
      {
        situation: 'Tối ưu hóa đơn băng thông Egress CDN và chi phí GPU/CPU chuyển mã đang chiếm 80% ngân sách vận hành hệ thống Video',
        howYouUseIt:
          'Áp dụng **Popularity-based Transcoding** (chỉ chuyển mã 4K/AV1 cho video nhiều lượt xem), **Per-Title Encoding** (slide bài giảng tĩnh dùng bitrate thấp) và chọn phân tách Storage phí Egress thấp (Cloudflare R2 / Multi-CDN).',
      },
    ],
    usedBy: ['Backend / Media Engineer', 'Frontend Player Engineer', 'DevOps / Cloud Architect', 'Tech Lead / CTO EdTech'],
  },
  outcomes: [
    'Thiết kế luồng **Upload Video dung lượng lớn (2 GB)** không đi qua Backend bằng **S3 Presigned URL + Multipart Upload** hỗ trợ nối lại khi rớt mạng',
    'Hiểu rõ dây chuyền xử lý bất đồng bộ **Message Queue + Split-and-Stitch Parallel FFmpeg Workers** chuyển mã đa độ phân giải (`360p/720p/1080p`) và đa codec (`H.264/VP9/AV1`)',
    'Giải thích tường tận giao thức **HLS/MPEG-DASH** (`master.m3u8` + phân đoạn `.m4s`/`.ts` 4 giây), cơ chế tua nhanh (**HTTP `206 Partial Content`**) và lý do chúng đạt tỷ lệ **Cache HIT > 98%** trên CDN Edge',
    'Làm chủ cơ chế **Adaptive Bitrate Streaming (ABR)** ở Client Player, phân biệt **VOD vs Live HLS caching**, và bảo vệ bản quyền bằng **CDN Signed Cookies + DRM**',
  ],
  nodes: [
    { id: 'creator', kind: 'browser', label: 'Tác giả Upload', sublabel: 'Video gốc 4K (2 GB)', x: 120, y: 115 },
    { id: 'api', kind: 'server', label: 'Upload & Auth API', sublabel: 'Cấp Presigned / Cookie', x: 360, y: 115 },
    { id: 's3', kind: 'db', label: 'Object Storage (S3)', sublabel: 'Bản gốc + Chunk HLS', x: 610, y: 115 },
    { id: 'queue', kind: 'queue', label: 'Transcode Queue', sublabel: 'SQS / Kafka Jobs', x: 855, y: 115 },
    { id: 'worker', kind: 'docker', label: 'FFmpeg Workers', sublabel: '360p • 720p • 1080p', x: 855, y: 355 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Edge (VN)', sublabel: 'Cache .m3u8 & .m4s', x: 485, y: 355 },
    { id: 'viewer', kind: 'phone', label: 'Người xem (4G/Wi-Fi)', sublabel: 'ABR Player mượt mà', x: 145, y: 355 },
  ],
  edges: [
    { from: 'creator', to: 'api', label: '1. Xin Presigned URL' },
    { from: 'creator', to: 's3', label: '2. Multipart thẳng S3', dashed: true },
    { from: 's3', to: 'queue', label: '3. Event File Uploaded' },
    { from: 'queue', to: 'worker', label: '4. Transcode song song' },
    { from: 'worker', to: 's3', label: '5. Ghi .m3u8 & .m4s' },
    { from: 's3', to: 'cdn', label: 'Origin Pull (1 lần)' },
    { from: 'viewer', to: 'cdn', label: '6. Tải HLS + ABR' },
  ],
  steps: [
    {
      title: 'Bước 1: Thảm họa khi Upload & Phát nguyên file `.mp4` 2 GB đi qua Web Server!',
      shortTitle: 'Bẫy File MP4',
      phase: 'problem',
      body: 'Nếu 1.000 giảng viên cùng tải file bài giảng 2 GB đi qua API Node.js/Java của bạn, toàn bộ RAM và đường truyền Backend sẽ nghẽn sập ngay lập tức! Ở chiều xem, nếu phát nguyên 1 file `.mp4` 2 GB cho cả người dùng Wi-Fi cáp quang lẫn người đi xe buýt sóng 4G yếu, người dùng 4G sẽ bị **xoay vòng đứng hình liên tục** và tốn sạch dung lượng data ngay cả khi chỉ xem thử 30 giây đầu!',
      callouts: [
        {
          kind: 'myth',
          title: 'Video khác hoàn toàn API JSON thông thường',
          text: 'Một API JSON chỉ nặng 5 KB, còn 1 video 1080p dài 1 tiếng nặng tới **2.000.000 KB** (gấp 400.000 lần!). Mọi kiến trúc cho file nặng đi qua Application Server đều sẽ chết yểu ngay khi có vài trăm người dùng.',
        },
      ],
      visibleNodes: ['creator', 'api', 'viewer'],
      highlight: ['api'],
      packets: [
        { from: 'creator', to: 'api', type: 'error', label: 'Upload 2 GB trực tiếp qua Backend → Hết RAM & Nghẽn!' },
        { from: 'api', to: 'viewer', type: 'error', label: 'Phát 1 file MP4 khổng lồ → 4G xoay vòng đứng hình!' },
      ],
      metrics: { 'Tải qua Backend': 'Quá tải tức thì', 'Trải nghiệm 4G': 'Giật & đốt data' },
    },
    {
      title: 'Bước 2: Upload thẳng lên Object Storage (S3/R2) bằng Presigned URL + Multipart Upload!',
      shortTitle: 'Presigned S3',
      phase: 'solution',
      body: 'Giải pháp chuẩn: Backend **KHÔNG chạm vào 1 byte video nào**! Trình duyệt gọi `POST /videos/init`, Backend kiểm tra đăng nhập, kiểm tra dung lượng cho phép rồi ký cấp các **S3 Presigned URL** (chỉ có hiệu lực 15 phút cho đúng file đó). Trình duyệt cắt file 2 GB thành **200 mảnh × 10 MB** (**Multipart Upload**) đẩy song song **THẲNG lên S3** — rớt mạng ở 85% chỉ cần tải lại đúng mảnh bị đứt!',
      callouts: [
        {
          kind: 'good',
          title: 'Tách Control Plane khỏi Data Plane',
          text: 'API Server chỉ xử lý vài trăm byte JSON xác thực (Control Plane), còn 2 GB dữ liệu nặng (Data Plane) đi trực tiếp vào hạ tầng Object Storage siêu băng thông!',
        },
      ],
      visibleNodes: ['creator', 'api', 's3'],
      highlight: ['creator', 's3'],
      packets: [
        { from: 'creator', to: 'api', type: 'request', label: 'POST /videos/init (2 GB, 200 parts)' },
        { from: 'api', to: 'creator', type: 'response', label: 'Trả 200 Presigned URLs (hạn 15 phút)' },
        { from: 'creator', to: 's3', type: 'event', label: 'PUT song song 200 mảnh × 10 MB thẳng S3!' },
      ],
      metrics: { 'Băng thông qua Backend': '0 MB!', 'Rớt mạng ở 85%': 'Chỉ upload lại đúng mảnh lỗi' },
    },
    {
      title: 'Bước 3: Message Queue + Cụm FFmpeg Workers chuyển mã song song (Split-and-Stitch DAG)!',
      shortTitle: 'Transcode DAG',
      phase: 'solution',
      body: 'Ngay khi mảnh cuối cùng lên S3, S3 bắn sự kiện vào **Message Queue (SQS/Kafka)** và tác giả có thể đóng tab ngay. Thay vì giao 1 bộ phim dài 1 tiếng cho 1 server FFmpeg chạy tuần tự mất 2 tiếng, hệ thống cắt nhanh video theo nhóm khung hình (GOP) thành 30 đoạn nhỏ giao cho **30 FFmpeg Workers chạy song song** — chuyển mã ra đủ **360p (800 kbps), 720p (2.5 Mbps), 1080p (5 Mbps)** xong trong vỏn vẹn **3 phút**!',
      visibleNodes: ['s3', 'queue', 'worker'],
      highlight: ['queue', 'worker'],
      packets: [
        { from: 's3', to: 'queue', type: 'event', label: 'Event: raw/vid_77.mp4 uploaded' },
        { from: 'queue', to: 'worker', type: 'request', label: 'Chia 30 GOP jobs → Transcode song song' },
        { from: 'worker', to: 's3', type: 'response', label: 'Ghi master.m3u8 + hàng trăm chunk .m4s' },
      ],
      metrics: { 'Chuyển mã phim 1h': '2 giờ → còn ~3 phút', 'Làn ưu tiên': '360p xong trước để xem ngay!' },
    },
    {
      title: 'Bước 4: Đóng gói chuẩn HLS / MPEG-DASH — Thái video thành hàng trăm mảnh 4 giây!',
      shortTitle: 'Đóng gói HLS',
      phase: 'solution',
      body: 'Worker KHÔNG lưu ra 1 file `.mp4` khổng lồ duy nhất mà đóng gói theo chuẩn **HLS** (hoặc **MPEG-DASH**): mỗi mức chất lượng được thái thành hàng trăm file tĩnh ngắn **4 giây** (`seg_0001.m4s`, `seg_0002.m4s`...), đi kèm 1 file mục lục chữ thuần **`master.m3u8`** (chỉ nặng ~1 KB). Toàn bộ video giờ đây trở thành các **file tĩnh HTTP bình thường** — chạy xuyên qua mọi tường lửa và cache siêu đỉnh trên CDN!',
      visibleNodes: ['worker', 's3', 'cdn'],
      highlight: ['s3', 'cdn'],
      packets: [
        { from: 'worker', to: 's3', type: 'event', label: 'master.m3u8 + 360p/720p/1080p/*.m4s' },
      ],
      metrics: { 'Độ dài mỗi mảnh': '4 – 6 giây (VOD chuẩn)', 'Kích thước master.m3u8': '≈ 1 KB' },
    },
    {
      title: 'Bước 5: Tua video tức thì tới phút 45:00 nhờ cấu trúc phân đoạn & HTTP Range `206`!',
      shortTitle: 'HTTP Range',
      phase: 'setup',
      body: 'Nhờ danh sách thời lượng từng mảnh trong `playlist.m3u8` (hoặc bảng mục lục `moov atom` kết hợp header `Range: bytes=...` trả mã **`206 Partial Content`** với video tiến trình), khi bạn kéo thanh tua thẳng tới phút **45:00** (giây 2.700), Player chia nhanh `2700 / 4 = 675` rồi gọi thẳng `GET /720p/seg_0675.m4s`! Bạn xem ngay cảnh phút 45 trong **< 200ms** mà không phải tải 44 phút đầu tiên!',
      visibleNodes: ['cdn', 'viewer'],
      highlight: ['viewer', 'cdn'],
      packets: [
        { from: 'viewer', to: 'cdn', type: 'request', label: 'Tua 45:00 → GET /720p/seg_0675.m4s' },
        { from: 'cdn', to: 'viewer', type: 'response', label: '200 OK / 206 Partial Content (< 200ms!)' },
      ],
      metrics: { 'Thời gian tua 45:00': '< 200 ms', 'Tiết kiệm dữ liệu': 'Bỏ qua 44 phút đầu' },
    },
    {
      title: 'Bước 6: CDN Edge đặt ngay tại Viettel / VNPT / FPT — 1 triệu người xem, S3 chỉ tải 1 lần!',
      shortTitle: 'CDN Edge VN',
      phase: 'solution',
      body: 'Khi 1 triệu người Việt Nam cùng bấm xem một MV mới ra mắt, chỉ **người xem đầu tiên** khiến CDN Edge kéo các đoạn `.m4s` từ S3 (Origin) về. Vì mọi đoạn video VOD sau khi transcode là **bất biến (`Cache-Control: public, max-age=31536000, immutable`)**, 999.999 người còn lại tải trực tiếp từ máy chủ **CDN Edge đặt ngay trong trung tâm dữ liệu nhà mạng Việt Nam** với độ trễ chỉ ~10ms — giảm **> 98% tải về S3** và không tốn cáp quang biển quốc tế!',
      callouts: [
        {
          kind: 'key',
          title: 'Khác biệt sống còn giữa VOD và Live HLS khi đặt Cache-Control',
          text: 'Với **VOD** (phim quay sẵn), cả `.m3u8` và `.m4s` đều cache `immutable` 1 năm. Nhưng với **Livestream HLS**, `playlist.m3u8` đổi mới mỗi 2–4 giây nên chỉ được cache `max-age=1` — chỉ có các đoạn `.m4s` đã quay xong mới cache dài!',
        },
      ],
      visibleNodes: ['s3', 'cdn', 'viewer'],
      highlight: ['cdn'],
      packets: [
        { from: 's3', to: 'cdn', type: 'event', label: 'Origin Pull duy nhất lần đầu (Cache MISS)' },
        { from: 'viewer', to: 'cdn', type: 'request', label: '999.999 người xem → GET /1080p/seg_0001.m4s' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'Cache HIT ngay tại VN (RTT ~10ms!)' },
      ],
      metrics: { 'Tỷ lệ Cache HIT': '> 98%', 'Giảm tải Origin S3': '~99%' },
    },
    {
      title: 'Bước 7: Adaptive Bitrate (ABR) — Vào thang máy tự hạ 360p, ra ngoài tự tăng lại 1080p!',
      shortTitle: 'ABR linh hoạt',
      phase: 'solution',
      body: 'Bạn đang xem `1080p/seg_0004.m4s` trên Wi-Fi văn phòng cực nét rồi bước vào thang máy chuyển sang 4G yếu! Trình phát video trên điện thoại (**Client Player** như HLS.js / ExoPlayer) liên tục đo tốc độ tải và lượng bộ đệm (buffer). Thấy mạng tụt xuống 1 Mbps, ở đúng ranh giới mảnh tiếp theo **`seg_0005.m4s`**, Player tự động đổi sang tải **`360p/seg_0005.m4s`**! Hình ảnh chỉ hơi mờ đi 4 giây rồi nét lại ngay khi ra khỏi thang máy — **0 giây đứng hình xoay vòng**!',
      callouts: [
        {
          kind: 'changed',
          title: 'Quyết định đổi chất lượng nằm 100% ở Client Player (không phải Server!)',
          text: 'Nhờ đẩy trí thông minh ABR xuống thiết bị người xem, CDN và Origin Server hoàn toàn stateless — chỉ cần phục vụ file tĩnh siêu nhanh ở quy mô hàng chục triệu người!',
        },
      ],
      visibleNodes: ['cdn', 'viewer'],
      highlight: ['viewer', 'cdn'],
      packets: [
        { from: 'viewer', to: 'cdn', type: 'request', label: 'Wi-Fi 50 Mbps → GET /1080p/seg_0004.m4s' },
        { from: 'viewer', to: 'cdn', type: 'event', label: '4G yếu 1 Mbps → ABR hạ GET /360p/seg_0005.m4s' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'Phát liền mạch 0 giây giật (No Buffering!)' },
      ],
      metrics: { 'Chuyển mức chất lượng': 'Giữa mỗi đoạn 4s', 'Mất kết nối khung hình': '0 giây' },
    },
    {
      title: 'Bước 8: Khóa chặt bản quyền khóa học & phim bằng CDN Signed Cookies + DRM!',
      shortTitle: 'Signed Cookie',
      phase: 'solution',
      body: 'Nếu để link `.m3u8` công khai, chỉ cần 1 học viên copy link là cả nghìn người tải lậu khóa học bằng `ffmpeg`! Thay vì ký từng URL cho hàng trăm mảnh `.m4s` (làm hỏng CDN Cache), Backend cấp **CDN Signed Cookie** (hạn 2 giờ, khóa đúng thư mục `/course-12/*`). **CDN Edge** xác thực chữ ký ngay tại biên (0ms về Origin) và chặn **`403 Forbidden`** mọi link lậu!',
      callouts: [
        {
          kind: 'good',
          title: 'Bảo mật phim bom tấn (Netflix / VieON)',
          text: 'Với nội dung bản quyền cao cấp, hệ thống mã hóa thêm từng đoạn `.m4s` bằng **DRM (Widevine / FairPlay)** để chống cả quay màn hình lẫn giải mã file offline.',
        },
      ],
      visibleNodes: ['api', 'cdn', 'viewer'],
      highlight: ['api', 'cdn'],
      packets: [
        { from: 'viewer', to: 'api', type: 'request', label: 'Xin quyền xem Khóa học #12' },
        { from: 'api', to: 'viewer', type: 'response', label: 'Set-Cookie: CloudFront-Signature=... (hạn 2h)' },
        { from: 'viewer', to: 'cdn', type: 'request', label: 'GET /course-12/720p/seg_0001.m4s + Cookie → 200 OK' },
      ],
      metrics: { 'Xác thực tại Edge': '0ms về Origin', 'Chống link lậu': '403 Forbidden ngay tại CDN' },
    },
    {
      title: 'Bước 9: Tóm tắt — Công thức vàng của mọi nền tảng Video hàng triệu người xem',
      shortTitle: 'Tóm tắt Video',
      phase: 'recap',
      body: 'Bí quyết vận hành YouTube, TikTok và Netflix: **(1) Upload trực tiếp** bằng S3 Presigned URL + Multipart; **(2) Transcode song song bất đồng bộ** qua Queue + FFmpeg Workers (chỉ chuyển mã 4K/AV1 cho video nhiều view); **(3) Đóng gói HLS/DASH** cắt mảnh 4 giây; **(4) Phát siêu tốc** qua CDN Edge nội địa + **ABR** mượt mà trên mọi mạng và bảo vệ bản quyền bằng **Signed Cookies / DRM**!',
      visibleNodes: ['creator', 'api', 's3', 'queue', 'worker', 'cdn', 'viewer'],
      highlight: ['s3', 'worker', 'cdn', 'viewer'],
      packets: [
        { from: 'creator', to: 's3', type: 'event', label: 'Upload thẳng 0 MB qua Backend' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'HLS ABR + Signed Cookie (< 10ms)' },
      ],
      metrics: { 'Chi phí chiếm 80%+': 'Băng thông Egress CDN', 'Tối ưu sống còn': 'AV1 / Per-Title / Multi-CDN' },
    },
  ],
  theory: {
    intro:
      'Video chiếm hơn **65% tổng lưu lượng Internet toàn cầu**. Khác hoàn toàn với hệ thống web CRUD gửi nhận vài KB JSON, kiến trúc Video Streaming xoay quanh 2 bài toán khổng lồ ở hai đầu: **đầu vào dung lượng lớn & ngốn CPU** (Upload 2 GB + Transcoding đa phân giải) và **đầu ra băng thông hàng trăm Gbps** (hàng triệu người xem đồng thời trên đủ loại điều kiện mạng từ cáp quang tới 4G thang máy).',
    beginnerAnalogy: {
      headline: 'HLS & Adaptive Bitrate giống hệt "Băng chuyền buffet sushi chia đĩa nhỏ" thay vì bê nguyên 1 con cá ngừ 50 kg ra bàn!',
      story:
        '- Nếu nhà hàng bê nguyên **1 con cá ngừ 50 kg** (1 file `.mp4` 2 GB) ra bàn, bạn phải đợi họ khiêng nửa tiếng mới được ăn miếng đầu tiên — và nếu bạn chỉ muốn ăn đúng miếng thịt ở phần đuôi (tua tới phút 45:00) thì quá bất tiện!\n- Để nhập cá vào kho mà không tắc cửa chính nhà hàng, xe chở hàng cầm **giấy thông hành có hạn 15 phút (`S3 Presigned URL`)** đi thẳng vào cửa kho sau, chia cá thành nhiều thùng nhỏ (**Multipart Upload**).\n- Bếp công nghiệp (**Transcoding Workers**) thái sẵn cá thành hàng trăm **đĩa sushi nhỏ ăn trong 4 giây** (`.m4s`/`.ts`) ở 3 hạng: Đĩa nhỏ (360p), Đĩa vừa (720p), Đĩa cao cấp (1080p) và in ra **tờ thực đơn (`master.m3u8`)**.\n- Các đĩa sushi được đặt sẵn tại **quầy phục vụ ngay sát từng khu bàn (`CDN Edge`)** để khách lấy ăn ngay trong 10 mili-giây không cần chạy về bếp tổng.\n- Còn **Adaptive Bitrate (ABR)** là việc chính thực khách tự chọn đĩa tiếp theo: lúc băng chuyền chạy nhanh (Wi-Fi khỏe) lấy đĩa 1080p; lúc băng chuyền chậm (vào thang máy 4G yếu) lập tức lấy đĩa 360p để **bữa ăn luôn liền mạch không bao giờ bị đói hay gián đoạn**!',
      mapping: [
        {
          realLife: 'Xe tải cầm giấy thông hành 15 phút chở từng thùng nhỏ thẳng vào kho',
          techConcept: 'S3 Presigned URL + Multipart Upload',
          meaning: 'Đẩy file 2 GB thẳng lên Object Storage không qua Backend, rớt mạng upload tiếp từ mảnh lỗi.',
        },
        {
          realLife: '30 đầu bếp cùng thái song song 3 hạng đĩa nhỏ / vừa / cao cấp',
          techConcept: 'Queue + Parallel FFmpeg Transcoding (Split-and-Stitch)',
          meaning: 'Chuyển mã bất đồng bộ nhanh gấp hàng chục lần sang 360p/720p/1080p và codec AV1/H.264.',
        },
        {
          realLife: 'Tờ thực đơn liệt kê các hạng đĩa & mã số từng đĩa 4 giây',
          techConcept: 'HLS Manifest (`master.m3u8`) + Segments (`.m4s`/`.ts`)',
          meaning: 'Tách video thành các file tĩnh HTTP nhỏ cho phép tua tức thì và chuyển chất lượng mượt mà.',
        },
        {
          realLife: 'Quầy thức ăn đặt ngay sát bàn khách, không cần chạy về bếp tổng',
          techConcept: 'CDN Edge Caching (`Cache-Control: immutable`)',
          meaning: 'Phục vụ hàng triệu người xem từ PoP ngay tại nhà mạng nội địa, giảm 98%+ tải Origin.',
        },
        {
          realLife: 'Vòng tay vé buffet có hạn 2 giờ kiểm tra ngay tại quầy',
          techConcept: 'CDN Signed Cookies + DRM',
          meaning: 'Xác thực quyền xem ngay tại CDN Edge trong 0ms mà vẫn giữ nguyên 100% hiệu quả Cache.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu thực tế file Manifest HLS (`master.m3u8` & `720p/playlist.m3u8`)',
        paragraphs: [
          'Điều làm nên cuộc cách mạng của **HLS (HTTP Live Streaming — RFC 8216)** và **MPEG-DASH** là chúng chạy hoàn toàn trên giao thức **HTTP/HTTPS tiêu chuẩn** — không cần các máy chủ streaming chuyên dụng đắt đỏ và hay bị tường lửa doanh nghiệp chặn như giao thức RTMP thời xưa. Mọi trình phát hiện đại (Safari hỗ trợ HLS gốc; Chrome/Edge/Firefox dùng thư viện `hls.js`) đều khởi đầu bằng việc tải file `master.m3u8` chỉ nặng khoảng 1 KB để biết các mức chất lượng hiện có:',
        ],
        code: {
          language: 'text',
          caption: 'Cấu trúc thực tế của master.m3u8 và playlist.m3u8 (VOD với phân đoạn fMP4 .m4s dài 4 giây)',
          content: `# ===== 1. master.m3u8 (Thuc don tong — Player doc de chay thuat toan ABR) =====
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360,CODECS="avc1.4d401e,mp4a.40.2"
360p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720,CODECS="avc1.4d401f,mp4a.40.2"
720p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080,CODECS="avc1.640028,mp4a.40.2"
1080p/playlist.m3u8

# ===== 2. 720p/playlist.m3u8 (Danh sach cac doan video 4 giay bat bien) =====
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-TARGETDURATION:4
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-MAP:URI="init.mp4"
#EXTINF:4.000,
seg_0001.m4s
#EXTINF:4.000,
seg_0002.m4s
#EXTINF:4.000,
seg_0003.m4s
#EXT-X-ENDLIST`,
        },
      },
      {
        heading: '2. Chọn đúng giao thức Video theo Độ trễ (HLS vs LL-HLS vs WebRTC)',
        paragraphs: [
          'Không phải mọi sản phẩm có hình ảnh chuyển động đều dùng chung một giao thức! Câu hỏi phỏng vấn System Design kinh điển là: *"Khi nào dùng HLS, khi nào dùng LL-HLS và khi nào bắt buộc dùng WebRTC?"*. Câu trả lời nằm ở sự đánh đổi cốt lõi giữa **Độ trễ (Latency)** và **Khả năng mở rộng hàng triệu người xem (Scale)**:',
        ],
        table: {
          headers: ['Giao thức', 'Độ trễ đầu–cuối', 'Khả năng mở rộng', 'Ứng dụng phù hợp nhất'],
          rows: [
            [
              '**HLS / MPEG-DASH** (Chuẩn)',
              'Tức thì (VOD) / **6 – 20 giây** (Live)',
              '**Hàng chục triệu người** (100% HTTP CDN Edge chuẩn)',
              'Xem video theo yêu cầu (YouTube, Netflix, khóa học EdTech), phát sóng truyền hình / bóng đá cực đông người.',
            ],
            [
              '**LL-HLS / LL-DASH** (Low-Latency)',
              '**2 – 4 giây** (chia segment thành partial chunks 0.3s)',
              'Hàng triệu người (CDN hỗ trợ HTTP/2 & HTTP/3 chunked)',
              'Livestream bán hàng chốt đơn (Shopee Live, TikTok Live), đấu giá online cần bình luận phản hồi nhanh.',
            ],
            [
              '**WebRTC** (UDP / RTP / SRTP)',
              '**< 500 ms** (Tức thời 2 chiều!)',
              'Khó mở rộng lớn (tốn máy chủ trung gian Media SFU và băng thông đắt)',
              'Gọi video 1-1, họp trực tuyến (Zoom / Google Meet), lớp học tương tác hai chiều trực tiếp.',
            ],
          ],
        },
      },
      {
        heading: '3. Chiến lược Cache-Control chuẩn cho VOD vs Live HLS & Bảo mật CDN Signed Cookies',
        paragraphs: [
          'Một lỗi cấu hình HTTP Header duy nhất có thể khiến toàn bộ buổi livestream bị đóng băng hoặc làm hóa đơn S3 tăng gấp 100 lần! Hãy nắm chắc sự khác biệt giữa **VOD** và **Livestream**, cũng như lý do vì sao **Signed Cookies** vượt trội hơn hẳn **Signed URLs** cho HLS:',
        ],
        table: {
          headers: ['Loại tệp / Chế độ', 'Header `Cache-Control` khuyến nghị', 'Lý do kỹ thuật'],
          rows: [
            ['**VOD — Segment (`.m4s` / `.ts`)**', '`public, max-age=31536000, immutable`', 'Nội dung bất biến vĩnh viễn → CDN Edge giữ cache cực lâu, đạt tỷ lệ Cache HIT > 98%!'],
            ['**VOD — Playlist (`.m3u8`)**', '`public, max-age=3600` (hoặc `immutable` nếu gắn version URL)', 'Video đã quay xong không đổi danh sách đoạn; nếu thêm mức 4K mới thì tăng version thư mục `/v2/master.m3u8`.'],
            ['**Live HLS — Segment (`.m4s`)**', '`public, max-age=86400, immutable`', 'Mỗi đoạn 2–4 giây đã quay xong là cố định → hàng triệu người xem đều dùng chung 1 bản sao trên CDN Edge!'],
            ['**Live HLS — Playlist (`playlist.m3u8`)**', '`public, max-age=1, stale-while-revalidate=1`', 'Playlist trượt (Sliding Window) cập nhật liên tục mỗi 2 giây để thêm đoạn mới! Cache quá lâu sẽ làm người xem đứng hình!'],
          ],
        },
      },
      {
        heading: '4. Cấu hình bảo vệ khóa học trả phí bằng Signed Cookies & FFmpeg HLS Command',
        paragraphs: [
          'Nếu bạn dùng **Signed URL** (`seg_0001.m4s?Expires=...&Signature=abc`), hai vấn đề nghiêm trọng sẽ lập tức xảy ra: (1) Bạn phải ký lại động toàn bộ file `playlist.m3u8` chứa 900 link cho từng học viên khác nhau; (2) Mỗi học viên có một chuỗi `?Signature=...` khác nhau khiến CDN coi đó là **900 URL khác nhau** → vỡ sạch Cache (Cache Miss 100% nếu không cấu hình bỏ query string khỏi Cache Key)!',
          'Với **CDN Signed Cookie**, URL của mọi học viên đều y hệt nhau (`/course-12/720p/seg_0001.m4s`) → **100% dùng chung 1 bản Cache trên CDN Edge**, còn quyền truy cập được kiểm tra bằng chữ ký mã hóa nằm trong HTTP Cookie (`HttpOnly; Secure`) ngay tại máy chủ CDN với độ trễ 0ms!',
        ],
        code: {
          language: 'bash',
          caption: 'Lệnh FFmpeg đóng gói HLS (fMP4 .m4s 4 giây) & Thiết lập Signed Cookie ở Backend',
          content: `# 1. Lenh FFmpeg tao phan doan HLS fMP4 (.m4s) dai 4 giay, dat keyframe (I-frame) dung moi 4s:
ffmpeg -i raw_lecture.mp4 \\
  -c:v libx264 -preset fast -g 120 -keyint_min 120 -sc_threshold 0 \\
  -b:v 2800k -maxrate 3000k -bufsize 6000k -vf "scale=1280:720" \\
  -c:a aac -b:a 128k \\
  -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_type fmp4 \\
  -hls_segment_filename "720p/seg_%04d.m4s" 720p/playlist.m3u8

# 2. Backend cap CDN Signed Cookie cho hoc vien da mua khoa hoc #12 (hieu luc 2 gio):
Set-Cookie: CloudFront-Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9jZG4uZWR0ZWNoLnZuL2NvdXJzZS0xMi8qIn1dfQ__; Path=/course-12/; Domain=.edtech.vn; HttpOnly; Secure; SameSite=None
Set-Cookie: CloudFront-Signature=K9xP2...; Path=/course-12/; Domain=.edtech.vn; HttpOnly; Secure; SameSite=None`,
        },
      },
      {
        heading: '5. Kinh tế học Video Streaming — Vì sao 80% hóa đơn là Data Egress và 3 đòn bẩy tối ưu',
        paragraphs: [
          'Nhiều startup sốc nặng khi nhận hóa đơn đám mây tháng đầu tiên: lưu trữ 1.000 GB video trên S3 chỉ tốn **~23 USD/tháng**, nhưng khi 50.000 học viên xem hết khóa học đó, tổng lưu lượng băng thông đầu ra (**Data Egress**) vọt lên **500 TB** — với giá 0.08 USD/GB trên CDN thương mại đắt đỏ, hóa đơn tháng đó lên tới **40.000 USD (~1 tỷ đồng)**!',
          'Để sống sót và có lãi khi làm nền tảng Video, các kiến trúc sư áp dụng đồng thời 3 đòn bẩy:',
        ],
        bullets: [
          '**Đòn bẩy 1 — Codec hiện đại & Per-Title Encoding (Giảm 30–60% bitrate ở cùng độ nét)**: Video bài giảng quay màn hình slide tĩnh hoặc code gần như không chuyển động nhiều — thay vì ép cứng 5 Mbps cho 1080p như phim hành động, Netflix và YouTube dùng **Per-Title Encoding** chỉ tốn ~500–800 kbps cho 1080p slide mà nét căng, kết hợp codec **VP9 / AV1** cho video nhiều lượt xem!',
          '**Đòn bẩy 2 — Popularity-based & Priority Transcoding**: 80% video mới tải lên có rất ít lượt xem. Hãy chỉ chuyển mã nhanh bản nhẹ H.264 (`360p` + `720p`) để phát được ngay sau vài chục giây; chỉ khi video vượt mốc 1.000 lượt xem mới đẩy vào hàng đợi chuyển mã `1080p/4K` và codec `AV1` tốn CPU!',
          '**Đòn bẩy 3 — Hạ tầng Egress rẻ & Multi-CDN nội địa**: Lưu trữ trên **Cloudflare R2** (phí Egress từ Origin ra ngoài = 0 USD!) hoặc kết hợp nhiều nhà cung cấp CDN có sẵn PoP đặt trong Viettel/VNPT/FPT để vừa giảm độ trễ xuống ~10ms, vừa giảm mạnh giá mỗi TB băng thông!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Chi phí Transcoding bùng nổ với hàng triệu video "0 lượt xem"!',
        scenario: 'Một mạng xã hội video nhận 100.000 video mới tải lên mỗi ngày, nhưng 85% trong số đó chỉ có dưới 10 lượt xem. Pipeline mặc định chuyển mã tất cả sang 6 độ phân giải (144p → 4K) với cả 3 codec H.264 + VP9 + AV1!',
        impact: 'Đốt hàng trăm nghìn USD tiền GPU/CPU chuyển mã mỗi tháng cho những bản 4K AV1 không bao giờ có ai bấm xem!',
        mitigation: 'Áp dụng **Popularity-based Transcoding**: mọi video mới chỉ chuyển mã nhanh 2 bản H.264 nhẹ (`360p` + `720p`) ở hàng đợi ưu tiên cao để xem được ngay; chỉ khi hệ thống đếm thấy video vượt ngưỡng (ví dụ > 1.000 view hoặc từ Creator nổi tiếng) mới tự động sinh bản `1080p/4K` và `AV1`!',
      },
      {
        title: 'Học viên tải lậu toàn bộ khóa học trả phí bằng 1 dòng lệnh `ffmpeg`!',
        scenario: 'Startup EdTech đặt file `.m3u8` và `.m4s` công khai trên CDN mà không kiểm tra quyền truy cập tại biên. Một người mua khóa học mở F12 copy link `master.m3u8` đăng lên nhóm kín.',
        impact: 'Hàng nghìn người chạy `ffmpeg -i https://.../master.m3u8 -c copy bai_giang.mp4` tải sạch khóa học về máy và làm bùng nổ hóa đơn băng thông CDN của công ty!',
        mitigation: 'Kết hợp 3 lớp phòng thủ: (1) **CDN Signed Cookies** hết hạn ngắn (1–2 giờ) khóa quyền tại CDN Edge; (2) **HLS AES-128 / DRM (Widevine/FairPlay)** mã hóa nội dung từng đoạn `.m4s` và chỉ cấp khóa giải mã qua License Server có xác thực phiên; (3) **Dynamic Watermark** (in mờ email/SĐT học viên chạy nhẹ trên khung hình) để răn đe quay màn hình!',
      },
      {
        title: 'Không đặt Keyframe (`I-frame`) thẳng hàng giữa các độ phân giải gây khựng hình khi ABR chuyển mức!',
        scenario: 'Worker FFmpeg chuyển mã bản 360p có I-frame ở giây `4.0`, nhưng bản 1080p lại tự động chèn scene-cut I-frame lệch ở giây `3.6` và `7.8`!',
        impact: 'Khi trình phát ABR chuyển từ `1080p/seg_0004.m4s` sang `360p/seg_0005.m4s`, khung hình bị lặp hoặc nhảy cóc 0.4 giây khiến âm thanh và hình ảnh bị khựng rõ rệt!',
        mitigation: 'Cố định khoảng cách Keyframe (**Closed GOP alignment**, ví dụ `-g 120 -keyint_min 120 -sc_threshold 0` với video 30fps để đúng mỗi 4.000 giây tất cả các mức 360p/720p/1080p đều bắt đầu bằng 1 `I-frame` độc lập)!',
      },
      {
        title: 'Bão Origin Pull (Cache Stampede) khi một trận chung kết bóng đá Livestream có 500.000 người cùng tải `seg_105.m4s`!',
        scenario: 'Vừa đúng giây thứ 420 của trận đấu, phân đoạn mới `seg_105.m4s` xuất hiện trong `playlist.m3u8`. Trong vòng 50 mili-giây, 500.000 người xem cùng gửi `GET /seg_105.m4s` tới CDN Edge khi file chưa nằm trong Cache!',
        impact: 'Nếu CDN Edge đẩy hàng chục nghìn Cache Miss cùng lúc về máy chủ Origin (S3 / Packager), Origin sẽ nghẽn băng thông và sập toàn bộ buổi phát sóng!',
        mitigation: 'Bật tính năng **Request Collapsing (Origin Shield / Collapsed Forwarding)** trên CDN: khi 50.000 request cùng hỏi 1 file chưa có trong cache tại cùng mili-giây, CDN Edge gộp tất cả lại và **chỉ gửi ĐÚNG 1 request duy nhất** về Origin, chờ nhận xong rồi phát đồng loạt cho cả 50.000 người!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách xử lý Upload file video 2 GB từ trình duyệt người dùng',
        junior: 'Dùng `multer` nhận nguyên file 2 GB qua Express/Spring Boot Backend lưu tạm ra ổ đĩa `/tmp` rồi mới tải tiếp lên S3 → nghẽn RAM, đầy đĩa và rớt mạng ở 90% phải tải lại từ 0%!',
        senior: 'Backend chỉ kiểm tra quyền và ký cấp **S3 Presigned URLs**; trình duyệt cắt mảnh 10 MB dùng **Multipart Upload** đẩy song song thẳng lên S3, hỗ trợ tạm dừng và nối lại đúng mảnh lỗi!',
      },
      {
        topic: 'Cách rút ngắn thời gian chuyển mã (Transcode) một bài giảng 2 tiếng',
        junior: 'Chạy 1 tiến trình FFmpeg đơn lẻ xử lý tuần tự từ giây 0 đến giây 7.200 → mất 3–4 tiếng mới xem được!',
        senior: 'Dùng **Split-and-Stitch Parallel Transcoding**: cắt nhanh theo GOP thành hàng chục đoạn giao cho 60 Worker chạy song song (ưu tiên làn **360p** xong trước trong 30 giây để phát ngay) → hoàn tất toàn bộ chỉ trong **3 phút**!',
      },
      {
        topic: 'Cách cấp quyền truy cập bảo mật cho các phân đoạn HLS (`.m4s`) trên CDN',
        junior: 'Gắn `?token=user123` vào từng URL `.m4s` hoặc định tuyến mọi request tải video đi qua Backend để kiểm tra JWT → phá vỡ CDN Cache và làm sập Backend!',
        senior: 'Dùng **CDN Signed Cookies** (hiệu lực ngắn, phạm vi theo đường dẫn khóa học) để CDN Edge tự xác thực ở độ trễ 0ms trong khi URL `.m4s` giữ nguyên sạch sẽ cho tỷ lệ **Cache HIT > 98%**!',
      },
      {
        topic: 'Cách tối ưu chi phí vận hành khi lượng người xem tăng gấp 10 lần',
        junior: 'Chỉ mua thêm gói lưu trữ S3 lớn hơn và giữ nguyên bitrate cố định 8 Mbps cho mọi loại video.',
        senior: 'Nhận ra **80%+ chi phí là Data Egress** → tối ưu **Per-Title Encoding** (slide bài giảng chỉ ~600 kbps), áp dụng **AV1/VP9** cho video hot, chuyển Origin sang **Cloudflare R2 (0 USD Egress)** và dùng CDN có PoP ngay trong ISP Việt Nam!',
      },
    ],
    myths: [
      {
        myth: 'Càng cắt mỗi phân đoạn HLS (`.m4s`) siêu ngắn (0.5 giây) thì video xem càng mượt và càng nhanh!',
        truth: 'Sai! Mỗi phân đoạn bắt buộc phải bắt đầu bằng 1 khung hình đầy đủ **I-frame** (rất nặng so với P/B-frame). Cắt quá nhỏ làm giảm hiệu quả nén (tăng 20–40% dung lượng băng thông!), nhân lên hàng nghìn HTTP request và làm Player dễ cạn buffer khi mạng hơi dao động. Với VOD chuẩn, độ dài tối ưu là **4–6 giây/đoạn**!',
      },
      {
        myth: 'Đặt nén `Gzip` / `Brotli` trên Nginx/CDN cho các file video `.mp4` hoặc `.m4s` sẽ giúp giảm một nửa băng thông!',
        truth: 'Hoàn toàn vô ích và còn làm tốn CPU server! Video H.264/VP9/AV1 đã được nén nhị phân ở mức cực đại rồi — nén Gzip thêm không giảm được byte nào (thậm chí làm phình kích thước!). Chỉ nên bật Gzip/Brotli cho file mục lục chữ thuần **`.m3u8`** và phụ đề **`.vtt`**!',
      },
      {
        myth: 'Khi dùng Adaptive Bitrate (ABR), máy chủ CDN sẽ tự đo mạng người dùng rồi quyết định gửi bản 360p hay 1080p.',
        truth: 'Ngược lại! Chính **Client Player** trên điện thoại/trình duyệt người xem mới là bên đo tốc độ tải thực tế và mức bộ đệm (buffer) rồi tự quyết định URL mảnh kế tiếp cần gọi (`360p/seg_0005.m4s` hay `1080p/seg_0005.m4s`). CDN hoàn toàn stateless chỉ phục vụ file tĩnh!',
      },
      {
        myth: 'Dùng HLS hay DASH thì có thể làm ứng dụng gọi video 2 chiều giống Zoom với độ trễ dưới 0.3 giây.',
        truth: 'Không! Bản chất của HLS/DASH là đóng gói theo từng đoạn file HTTP (kể cả LL-HLS độ trễ vẫn ở mức 2–4 giây) — quá trễ cho hội thoại 2 chiều! Gọi video 2 chiều độ trễ < 500ms bắt buộc phải dùng **WebRTC** chạy trên UDP/RTP.',
      },
    ],
    references: [
      { label: 'RFC 8216 — HTTP Live Streaming (HLS Specification)', url: 'https://datatracker.ietf.org/doc/html/rfc8216' },
      { label: 'Netflix TechBlog — Per-Title Encode Optimization', url: 'https://netflixtechblog.com/per-title-encode-optimization-7e99442b62a2' },
      { label: 'MDN Web Docs — HTTP Range Requests (206 Partial Content)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests' },
      { label: 'AWS CloudFront — Serving Private Content with Signed Cookies', url: 'https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-signed-cookies.html' },
    ],
  },
  realWorld: [
    {
      app: 'YouTube (Google Global Cache) & Netflix Open Connect tại Việt Nam',
      tag: 'ISP-Embedded CDN Edge',
      title: 'Tại sao hàng triệu người Việt Nam cùng xem chung kết bóng đá và MV triệu view mà không sập cáp quang biển?',
      story:
        'Google (YouTube) và Netflix không gửi từng gói video từ Singapore hay Mỹ đi qua tuyến cáp quang biển vốn dễ đứt mỗi năm! Thay vào đó, họ đặt miễn phí hàng loạt tủ máy chủ **CDN Edge vật lý (Google Global Cache / Netflix Open Connect Appliances)** nằm **ngay bên trong trung tâm dữ liệu của Viettel, VNPT, FPT tại Hà Nội, Đà Nẵng và TP.HCM**. Vào ban đêm thấp điểm, các bộ phim hot được đẩy sẵn vào ổ đĩa các tủ máy chủ này. Ban ngày khi triệu người xem cùng lúc, 95%+ lưu lượng video 1080p/4K chỉ chạy vòng trong mạng nội địa Việt Nam với RTT ~10ms, vừa mượt tuyệt đối vừa tiết kiệm hàng trăm tỷ đồng băng thông quốc tế!',
      takeaway: 'Với hệ thống Video quy mô lớn, đưa dữ liệu đến càng sát nhà mạng người dùng (ISP-embedded Edge) là yếu tố sống còn cho cả trải nghiệm lẫn bài toán tài chính.',
    },
    {
      app: 'TikTok (Short-Form Video Feed)',
      tag: 'Pre-fetching & First-Frame < 200ms',
      title: 'Bí mật khiến bạn lướt TikTok hàng trăm video liên tục mà video nào cũng phát tức thì trong 0.1 giây!',
      story:
        'Khác với YouTube nơi người xem chọn video trước khi bấm, trên TikTok người dùng lướt ngón tay liên tục — nếu mỗi video mới phải đợi 1.5 giây tải `master.m3u8` rồi tải đoạn đầu tiên, người dùng sẽ thoát app ngay! TikTok giải quyết bằng 3 kỹ thuật đỉnh cao: (1) **Aggressive Pre-fetching**: trong lúc bạn đang xem video #1, App âm thầm tải sẵn **1–2 giây đầu tiên** (đủ khung hình I-frame đầu + âm thanh) của video #2, #3, #4 vào bộ nhớ đệm; (2) **HTTP/3 (QUIC 0-RTT)** giúp không bị khựng khi chuyển đổi Wi-Fi ↔ 4G; (3) **Smart Bitrate Selection** chọn độ phân giải theo kích thước màn hình điện thoại và điều kiện mạng ngay từ khung hình đầu tiên!',
      takeaway: 'Cảm giác "mượt tức thì" của TikTok đến từ việc tải trước thông minh vài trăm KB đầu tiên của các video kế tiếp trong danh sách.',
    },
    {
      app: 'FPT Play / VieON / EdTech Việt Nam',
      tag: 'LL-HLS & Request Collapsing',
      title: 'Xử lý đột biến 1 triệu người cùng bấm vào xem trận đấu bóng đá Việt Nam trong đúng 30 giây trước giờ bóng lăn',
      story:
        'Khác với VOD tăng tải đều đặn, sự kiện Livestream thể thao có đặc trưng **"Thundering Herd" (Đàn voi giẫm đạp)**: đúng 19h29 trước tiếng còi khai cuộc, hàng trăm nghìn người cùng mở app cùng lúc và tải chung một file `playlist.m3u8` + `seg_0001.m4s`. Các nền tảng truyền hình OTT hàng đầu Việt Nam kết hợp **Multi-CDN** (tự động chia tải giữa nhiều nhà cung cấp CDN nội địa), bật **Origin Shield / Request Collapsing** để 100.000 Cache Miss gộp lại chỉ còn 1 request về Origin Packager, và dùng **LL-HLS** kéo độ trễ xuống còn 3–4 giây để người xem trên app không bị nghe hàng xóm xem TV hô "Vào!" trước tận 20 giây!',
      takeaway: 'Với Livestream triệu người xem, Request Collapsing tại CDN Shield và chiến lược Multi-CDN là tấm khiên bắt buộc để Origin không bị đè bẹp.',
    },
  ],
  lab: {
    summary:
      'Thực hành trực tiếp trên Windows PowerShell & Chrome DevTools: kiểm chứng giao thức **HTTP Range `206 Partial Content`** bằng `curl.exe`, tự tính **Napkin Math băng thông & hóa đơn Egress CDN**, mô phỏng thuật toán **Adaptive Bitrate (ABR)** chuyển mức 1080p ↔ 360p và soi luồng phân đoạn video thực tế trên DevTools.',
    tools: ['Windows PowerShell', 'curl.exe', 'Node.js', 'Chrome DevTools (Network Tab)'],
    steps: [
      {
        title: 'Bước 1: Dùng `curl.exe` thử gửi HTTP Range Request để nhận mã `206 Partial Content`',
        instruction:
          'Chạy lệnh `curl.exe` sau trên PowerShell để yêu cầu server chỉ trả đúng **200 byte đầu tiên (`Range: bytes=0-199`)** của một tài nguyên (nguyên lý cốt lõi để tua video và tải từng phần!).',
        command:
          'curl.exe -s -i -H "Range: bytes=0-199" https://httpbin.org/range/1024',
        expectedOutput:
          'HTTP/1.1 206 Partial Content\nContent-Range: bytes 0-199/1024\nContent-Length: 200\nAccept-Ranges: bytes',
        tip: 'Chú ý mã trạng thái `206 Partial Content` và header `Content-Range: bytes 0-199/1024` — trình phát video dùng đúng cơ chế này để nhảy thẳng tới byte ở phút 45:00!',
      },
      {
        title: 'Bước 2: Napkin Math băng thông & hóa đơn Data Egress cho 100.000 người xem cùng lúc',
        instruction:
          'Chạy đoạn script Node.js sau để cảm nhận sự khủng khiếp của băng thông Video 1080p (4 Mbps) và tác động tiết kiệm khổng lồ khi dùng Per-Title Encoding / AV1 (giảm 40% bitrate).',
        command:
          'node -e "const viewers=100000, mbpsH264=4, mbpsAV1=2.4; const gbps1=viewers*mbpsH264/1000, gbps2=viewers*mbpsAV1/1000; const tb1=gbps1*3600/8/1000, tb2=gbps2*3600/8/1000; console.log(\'H.264 (4 Mbps):\',gbps1,\'Gbps |\',tb1,\'TB/gio\'); console.log(\'AV1 (2.4 Mbps):\',gbps2,\'Gbps |\',tb2,\'TB/gio | Giam duoc:\',(tb1-tb2),\'TB moi gio!\');"',
        expectedOutput:
          'H.264 (4 Mbps): 400 Gbps | 180 TB/gio\nAV1 (2.4 Mbps): 240 Gbps | 108 TB/gio | Giam duoc: 72 TB moi gio!',
        tip: 'Chỉ giảm từ 4 Mbps xuống 2.4 Mbps đã tiết kiệm tới 72 TB băng thông MỖI GIỜ — tương đương hàng nghìn USD mỗi buổi phát sóng!',
      },
      {
        title: 'Bước 3: Mô phỏng bộ não Adaptive Bitrate (ABR) tự chuyển 1080p ↔ 720p ↔ 360p theo sóng mạng',
        instruction:
          'Chạy script mô phỏng một người xem đi từ văn phòng Wi-Fi vào thang máy (4G tụt xuống 1.1 Mbps) rồi bước ra ngoài. Quan sát Player chọn mức bitrate an toàn (biên an toàn 80% băng thông đo được) ở từng mảnh 4 giây!',
        command:
          'node -e "const levels=[{name:\'1080p\',mbps:5.5},{name:\'720p\',mbps:2.8},{name:\'360p\',mbps:0.8}]; const samples=[12.0, 6.2, 1.1, 0.9, 3.8, 15.0]; samples.forEach((bw,i)=>{const safe=bw*0.8; const pick=levels.find(l=>l.mbps<=safe)||levels[levels.length-1]; console.log(\'Doan seg_000\'+(i+1)+\': Mang \'+bw+\' Mbps -> ABR chon \'+pick.name);});"',
        expectedOutput:
          'Doan seg_0001: Mang 12 Mbps -> ABR chon 1080p\nDoan seg_0002: Mang 6.2 Mbps -> ABR chon 720p\nDoan seg_0003: Mang 1.1 Mbps -> ABR chon 360p\nDoan seg_0004: Mang 0.9 Mbps -> ABR chon 360p\nDoan seg_0005: Mang 3.8 Mbps -> ABR chon 720p\nDoan seg_0006: Mang 15 Mbps -> ABR chon 1080p',
        tip: 'Biên an toàn `0.8` (chỉ dùng tối đa 80% băng thông đo được) giúp trình phát luôn giữ đủ buffer dự phòng, tránh bị giật ngay cả khi sóng chập chờn đột ngột.',
      },
      {
        title: 'Bước 4: Tính chỉ số phân đoạn HLS cần nhảy tới khi người xem tua tới bất kỳ mốc thời gian nào',
        instruction:
          'Chạy script tính chính xác tên file `.m4s` cần tải khi người dùng tua tới phút `45:00` trên một video chia mảnh 4 giây.',
        command:
          'node -e "const seekSec=45*60, segLen=4; const segIndex=Math.floor(seekSec/segLen)+1; console.log(\'Tua toi 45:00 (\'+seekSec+\'s) -> Player tai ngay: 720p/seg_\'+String(segIndex).padStart(4,\'0\')+\'.m4s\');"',
        expectedOutput:
          'Tua toi 45:00 (2700s) -> Player tai ngay: 720p/seg_0676.m4s',
        tip: 'Với video dài 1 tiếng (900 mảnh), thao tác tìm mảnh chỉ mất O(1) trên bộ nhớ trình duyệt rồi gửi đúng 1 HTTP GET tới CDN Edge!',
      },
      {
        title: 'Bước 5: Soi trực tiếp luồng ABR & phân đoạn video thật trên Chrome DevTools',
        instruction:
          'Mở một video trên YouTube hoặc FPT Play bằng Chrome → nhấn **F12** → tab **Network** → gõ lọc `videoplayback` (hoặc `m3u8` / `ts` / `m4s`). Sau đó chọn ô **No throttling** chuyển xuống **Fast 3G / Slow 4G** → quan sát trong danh sách Network các phân đoạn video tiếp theo lập tức giảm mạnh kích thước (KB) mà video vẫn phát đều không bị đứng hình!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi bảo vệ video HLS trả phí, dùng **CDN Signed Cookies** lại tốt hơn hẳn **Signed URLs** cả về độ gọn của mã nguồn lẫn tỷ lệ Cache HIT trên CDN?',
      'Vì sao trong **Live HLS**, file `playlist.m3u8` chỉ được đặt `Cache-Control: max-age=1`, trong khi từng phân đoạn `seg_105.m4s` lại nên đặt `Cache-Control: public, max-age=86400, immutable`?',
      'Tại sao cắt đoạn HLS quá nhỏ (0.5 giây) lại làm tăng mạnh dung lượng băng thông so với cắt 4 giây?',
      'Khi bạn tải lên YouTube một video 4K dài 30 phút, vì sao chỉ 1 phút sau mọi người đã xem được bản 360p nhưng phải đợi thêm 10 phút sau mới thấy tùy chọn 4K xuất hiện?',
    ],
  },
  quiz: [
    {
      id: 'm11-04-q1',
      kind: 'single',
      prompt:
        'Tại sao các nền tảng Video dùng **S3 Presigned URL + Multipart Upload** thay vì gửi nguyên file video 2 GB qua API Backend rồi Backend mới đẩy lên S3?',
      options: [
        'Object Storage như S3/R2 không hỗ trợ nhận luồng dữ liệu từ Backend nội bộ mà chỉ chấp nhận kết nối trực tiếp từ trình duyệt',
        'Tách Data Plane nặng khỏi Backend (0 MB qua API Server) và Multipart cho phép upload song song, resume đúng mảnh lỗi',
        'Presigned URL tự động nén video 4K dung lượng 2 GB ngay trong quá trình truyền tải xuống còn vài megabyte trước khi lưu vào S3',
        'Bỏ qua hoàn toàn bước kiểm tra xác thực JWT và kiểm duyệt định dạng tệp phía Backend để rút ngắn độ trễ khởi tạo quá trình tải lên',
      ],
      correctIndex: 1,
      explanation:
        'Backend vẫn toàn quyền kiểm tra xác thực, dung lượng và định dạng trước khi ký cấp Presigned URL có hạn ngắn, còn 2 GB dữ liệu nặng đi thẳng từ trình duyệt lên S3/R2.',
    },
    {
      id: 'm11-04-q2',
      kind: 'single',
      prompt: 'Cơ chế **Adaptive Bitrate Streaming (ABR)** trong HLS/MPEG-DASH hoạt động như thế nào?',
      options: [
        'Máy chủ CDN tự đo độ trễ ping của từng người xem rồi chuyển mã trực tiếp luồng video sang `360p` hoặc `1080p` ngay tại nút Edge',
        'Client Player đo mạng & buffer thực tế rồi ở mỗi mảnh kế tiếp tự chọn tải `360p`/`720p`/`1080p` từ `master.m3u8`',
        'Trình duyệt buộc phải tải trước toàn bộ tệp `.mp4` ở mức thấp nhất rồi mới nâng dần độ nét bằng cách tải lại trang phát video',
        'Khi sóng 4G yếu, trình phát tạm tắt hẳn luồng âm thanh và hạ tốc độ khung hình xuống 5fps nhưng vẫn giữ nguyên tệp nguồn `1080p`',
      ],
      correctIndex: 1,
      explanation:
        'Toàn bộ quyết định chọn mức bitrate nằm ở Client Player tại ranh giới các phân đoạn (nơi có Keyframe I-frame thẳng hàng), giúp chuyển mức mượt mà không gián đoạn.',
    },
    {
      id: 'm11-04-q3',
      kind: 'incident',
      context:
        'Một startup EdTech tại Việt Nam ra mắt khóa học lập trình bằng cách đặt thẳng file `.mp4` 1.5 GB trên 1 VPS đặt tại Singapore. Lúc 20h00 tối có 500 học viên cùng bấm xem: card mạng VPS lập tức chạm trần 100%, học viên xoay vòng liên tục không tua được và hóa đơn băng thông quốc tế tăng vọt!',
      prompt: 'Kiến trúc chuẩn nào giải quyết triệt để cả tốc độ, trải nghiệm 4G lẫn chi phí?',
      options: [
        'Mua thêm 20 VPS tại Singapore sau Load Balancer và bật nén `Gzip` mức cao nhất trên Nginx cho toàn bộ tệp `.mp4` 1.5 GB',
        'Transcode sang HLS đa phân giải (đoạn 4s), lưu Object Storage (S3/R2) và phát qua CDN có PoP tại VN + Signed Cookies',
        'Chuyển luồng phát `.mp4` từ giao thức HTTP sang WebSocket để đẩy từng gói byte nhị phân trực tiếp từ VPS Singapore về trình duyệt',
        'Giữ nguyên tệp `.mp4` trên VPS Singapore nhưng tăng băng thông cổng mạng và tắt hoàn toàn tính năng tua nhanh `Range 206`',
      ],
      correctIndex: 1,
      explanation:
        'HLS đa phân giải + Object Storage + CDN Edge nội địa đạt tỷ lệ Cache HIT > 98%, cho phép ABR mượt trên mọi mạng, tua tức thì và loại bỏ hoàn toàn nghẽn VPS gốc.',
    },
    {
      id: 'm11-04-q4',
      kind: 'incident',
      context:
        'Đội vận hành vừa triển khai một buổi Livestream bán hàng bằng **Live HLS**. Để tiết kiệm băng thông Origin, một lập trình viên đã cấu hình nhầm `Cache-Control: public, max-age=86400, immutable` cho TẤT CẢ mọi file trong thư mục livestream (bao gồm cả `playlist.m3u8` lẫn các file `.m4s`)! Hậu quả: sau 12 giây xem bình thường, 100% người xem bị **đứng hình mãi mãi ở đúng giây thứ 12**!',
      prompt: 'Nguyên nhân gốc rễ và cấu hình `Cache-Control` chính xác cho Live HLS là gì?',
      options: [
        '`playlist.m3u8` Live đổi liên tục nên cache 24h làm đóng băng danh sách — cần `max-age=1` cho `.m3u8`, chỉ `immutable` cho `.m4s`',
        'Các phân đoạn `.m4s` trong Live HLS không được phép lưu trên bộ nhớ đệm CDN Edge nên phải đặt `Cache-Control: no-store` cho cả thư mục',
        'Vì Live HLS không tương thích với cờ `immutable` trên kết nối HTTPS nên trình duyệt tự động đóng kết nối sau đúng 3 phân đoạn đầu tiên',
        'Do quên bật nén Gzip/Brotli cho các phân đoạn nhị phân `.m4s` nên bộ đệm trình phát bị đầy ở giây thứ 12 và dừng tải đoạn tiếp theo',
      ],
      correctIndex: 0,
      explanation:
        'Trong Live HLS, `playlist.m3u8` là cửa sổ trượt (Sliding Window) cập nhật liên tục; cache dài file mục lục sẽ "đóng băng" thời gian của người xem, trong khi từng đoạn `.m4s` đã quay xong thì bất biến và nên cache dài!',
    },
    {
      id: 'm11-04-q5',
      kind: 'single',
      prompt: 'Tại sao khi bảo vệ video HLS trả phí trên CDN, dùng **Signed Cookies** lại vượt trội hơn việc gắn chuỗi ký **Signed URL (`?sig=...`)** riêng cho từng người vào mỗi file `.m4s`?',
      options: [
        'Signed Cookies tự động mã hóa phần cứng từng khung hình video theo chuẩn Widevine DRM giúp người mua hợp pháp cũng không thể quay màn hình',
        'URL các mảnh `.m4s` giữ nguyên giống nhau cho mọi học viên (Cache HIT > 98%) và không phải ký động hàng trăm link `.m3u8`',
        'Các trình duyệt di động iOS/Android không cho phép truyền tham số query string `?sig=...` trong các yêu cầu tải tệp video HLS `.m4s`',
        'Signed Cookies có thời hạn vĩnh viễn không cần làm mới nên giúp học viên tải toàn bộ khóa học về xem ngoại tuyến dễ dàng hơn',
      ],
      correctIndex: 1,
      explanation:
        'Gắn query string ký riêng cho từng người dễ làm vỡ Cache CDN và buộc server phải sửa động mọi file `.m3u8`; Signed Cookies cho phép 1 file cache chung phục vụ hàng trăm nghìn học viên hợp lệ với xác thực 0ms tại CDN Edge.',
    },
    {
      id: 'm11-04-q6',
      kind: 'single',
      prompt: 'Trong 3 giao thức dưới đây, giao thức nào phù hợp nhất cho **cuộc gọi video 2 chiều tương tác trực tiếp (Zoom / Google Meet)** yêu cầu độ trễ dưới 500 mili-giây?',
      options: [
        'HLS chuẩn (độ trễ Live 6–20 giây)',
        'WebRTC (chạy trên UDP/RTP/SRTP)',
        'MPEG-DASH (phân đoạn HTTP thích ứng)',
        'HTTP Long Polling (kết nối TCP giữ mở)',
      ],
      correctIndex: 1,
      explanation:
        'HLS/DASH tối ưu cho mở rộng hàng chục triệu người xem qua CDN HTTP nhưng luôn có độ trễ nhiều giây; giao tiếp video 2 chiều < 500ms cần **WebRTC**.',
    },
  ],
  interview: [
    {
      question:
        'Với một video Livestream đang diễn ra trực tiếp bằng HLS, tại sao file danh sách phát `playlist.m3u8` KHÔNG ĐƯỢC đặt `Cache-Control: max-age=31536000, immutable`, trong khi các phân đoạn `seg_105.m4s` thì LẠI NÊN đặt cache dài?',
      answer:
        'Trong **Live HLS**, `playlist.m3u8` là một Sliding Window Playlist (không có thẻ `#EXT-X-ENDLIST`) được cập nhật liên tục sau mỗi 2–4 giây để bổ sung tên phân đoạn vừa quay xong. Nếu CDN cache `playlist.m3u8` quá lâu, hàng trăm nghìn người xem sẽ liên tục nhận lại danh sách cũ và bị đứng hình! Vì vậy: đặt **`Cache-Control: public, max-age=1, stale-while-revalidate=1`** cho `playlist.m3u8` của Live (đồng thời bật **Request Collapsing** để 100.000 yêu cầu mỗi giây gộp thành 1 lần gọi Origin), còn từng đoạn `seg_105.m4s` đã quay xong là dữ liệu bất biến nên đặt **`Cache-Control: public, max-age=86400, immutable`**!',
    },
    {
      question:
        'Tại sao trong các hệ thống Video lớn (YouTube, Netflix, EdTech), chi phí lớn nhất thường là **Data Egress (Băng thông đầu ra)** chứ không phải chi phí lưu trữ ổ đĩa, và bạn sẽ tối ưu chi phí đó bằng những đòn bẩy kỹ thuật nào?',
      answer:
        'Làm phép tính nhanh: lưu 1 GB video trên S3 chỉ tốn **~0.02 USD/tháng**, nhưng nếu có 100.000 người xem hết 1 GB đó thì lượng Data Egress là **100 TB** — có thể tốn từ 2.000 USD đến 8.000 USD/tháng! Bốn đòn bẩy tối ưu chuẩn Principal: (1) **Per-Title Encoding**: phân tích độ phức tạp khung hình (video slide bài giảng/hoạt hình chỉ cần 500–800 kbps cho 1080p thay vì 5 Mbps cố định); (2) **Codec thế hệ mới (VP9 / AV1)** cho top 20% video nhiều lượt xem nhất (giảm 30–50% dung lượng băng thông ở cùng độ nét); (3) **Origin Storage phí Egress = 0 USD** (như Cloudflare R2) kết hợp **Multi-CDN nội địa** có PoP tại Viettel/VNPT/FPT; (4) **ABR Cap hợp lý** (không tự động phát 4K trên màn hình điện thoại nhỏ 6 inch!).',
    },
    {
      question:
        'Khi tác giả tải lên một video 4K dài 45 phút, làm thế nào YouTube cho phép người xem mở được ngay bản 360p chỉ sau 1–2 phút trong khi bản 1080p/4K phải 10 phút sau mới xuất hiện, mà không làm ngắt kết nối những người đang xem?',
      answer:
        'YouTube kết hợp 2 kỹ thuật: (1) **Split-and-Stitch Parallel Transcoding** — tách nhanh video gốc theo ranh giới GOP thành nhiều đoạn ngắn 1–2 phút để hàng chục FFmpeg Worker xử lý song song thay vì chạy tuần tự 1 máy; (2) **Multi-Priority Queue (Làn ưu tiên)** — job chuyển mã bản **360p H.264** nhẹ nhất được đẩy vào hàng đợi ưu tiên cao nhất để hoàn tất trong vài chục giây và xuất bản ngay file `master.m3u8` đầu tiên (chỉ có 360p). Khi các job nền hoàn tất xong `720p`, `1080p`, `4K` (hoặc `AV1`), hệ thống chỉ cần cập nhật bổ sung các dòng `#EXT-X-STREAM-INF` mới vào `master.m3u8` — người xem mới lập tức có tùy chọn 1080p/4K mà người đang xem 360p không hề bị gián đoạn!',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc nền tảng Video khóa học trả phí EdTech (10.000 học viên xem giờ cao điểm)',
    brief: `Bạn thiết kế hệ thống cho một nền tảng EdTech tại Việt Nam nơi giảng viên tải lên bài giảng quay màn hình + webcam 1080p (500 MB – 2 GB) và tối đa **10.000 học viên** xem cùng lúc vào buổi tối lúc 20h00.
Hãy trình bày thiết kế trọn vẹn 4 phần:
1) Luồng Upload không qua Backend (**S3/R2 Presigned URL + Multipart 10 MB**) và dây chuyền Transcoding bất đồng bộ (**Queue + Parallel FFmpeg Workers** tạo HLS \`360p / 720p / 1080p\` cắt mảnh 4 giây, Keyframe thẳng hàng).
2) Napkin Math băng thông đỉnh (Gbps) & lưu lượng mỗi giờ (TB/giờ) khi trung bình mỗi học viên xem 720p (2.5 Mbps), kèm cấu hình \`Cache-Control\` chuẩn cho VOD \`.m3u8\` và \`.m4s\` trên CDN Edge tại Việt Nam.
3) Giải pháp chống tải lậu & chia sẻ link xem chùa bằng **CDN Signed Cookies** (giải thích vì sao chọn Signed Cookies thay vì Signed URLs) kết hợp lớp răn đe Dynamic Watermark.
4) Kế hoạch tối ưu **50% hóa đơn băng thông Egress** bằng Per-Title Encoding (đặc thù bài giảng slide/code) và lựa chọn Origin Storage / CDN.`,
    rubric: [
      '25% Luồng Upload trực tiếp Object Storage (Presigned URL + Multipart) & Parallel FFmpeg Transcoding (Closed GOP 4s, Priority 360p)',
      '25% Tính đúng Napkin Math (10.000 × 2.5 Mbps = 25 Gbps ≈ 11.25 TB/giờ) và cấu hình `Cache-Control: immutable` chuẩn cho VOD',
      '25% Thiết kế bảo mật chống xem chùa bằng CDN Signed Cookies (xác thực 0ms tại Edge, giữ nguyên Cache HIT > 98%) + Dynamic Watermark',
      '25% Đề xuất tối ưu chi phí thuyết phục (Per-Title Encoding cho slide/code tĩnh giảm bitrate mạnh + Cloudflare R2 0 USD Egress + PoP tại VN)',
    ],
    sampleSolution: `### 1) Upload trực tiếp & Parallel Transcoding Pipeline
- **Upload (0 MB qua Backend):** Giảng viên gọi \`POST /lectures/init\` → Backend xác thực quyền giảng viên và trả bộ **Presigned URLs** (hạn 15 phút) cho **Multipart Upload** (mảnh 10 MB). Trình duyệt đẩy song song 4–6 mảnh thẳng lên **Cloudflare R2 / AWS S3**, rớt mạng nối lại từ đúng mảnh lỗi.
- **Transcode bất đồng bộ:** Sự kiện Upload hoàn tất đẩy job vào **SQS/Kafka**. Cụm **FFmpeg Workers** cắt theo GOP xử lý song song: ưu tiên xuất bản nhanh \`360p\` trước, sau đó hoàn thiện \`720p\` và \`1080p\` dưới dạng **HLS fMP4 (\`.m4s\`) dài 4 giây** với Closed GOP (\`-g 120 -sc_threshold 0\`) thẳng hàng để ABR chuyển mức không khựng hình.

### 2) Napkin Math & Cấu hình CDN Edge tại Việt Nam
- **Băng thông đỉnh:** \`10.000 học viên × 2.5 Mbps = 25.000 Mbps = 25 Gbps\`.
- **Lưu lượng mỗi giờ:** \`25 Gbps × 3600 giây / 8 / 1000 = 11.25 TB/giờ\`!
- **Caching:** Phát qua CDN có PoP tại Hà Nội & TP.HCM (Viettel/VNPT/FPT). Đặt \`Cache-Control: public, max-age=31536000, immutable\` cho toàn bộ \`.m4s\` và \`master.m3u8\` có gắn version đường dẫn (\`/v1/\`) → đạt tỷ lệ **Cache HIT > 98%**, RTT chỉ ~10ms.

### 3) Bảo vệ bản quyền bằng CDN Signed Cookies
- Khi học viên đã mua khóa #12 bấm Xem, Backend cấp **CDN Signed Cookie** (\`HttpOnly; Secure; SameSite=None\`, hiệu lực 2 giờ, giới hạn đường dẫn \`/course-12/*\`).
- **Tại sao hơn Signed URL?** URL các đoạn \`.m4s\` giữ sạch giống hệt nhau với mọi học viên → **không làm vỡ CDN Cache** và không cần ký lại động 900 link trong \`playlist.m3u8\`. Ai copy link gửi ra ngoài không có Cookie hợp lệ bị CDN Edge chặn \`403 Forbidden\` ở độ trễ 0ms!
- Bổ sung **HLS AES-128 / DRM** (nếu ngân sách cho phép) và **Dynamic Watermark** (hiện mờ email/ID học viên di chuyển ngẫu nhiên) để chống quay màn hình.

### 4) Cắt giảm > 50% chi phí Egress hàng tháng
- **Per-Title Encoding đặc thù EdTech:** Bài giảng lập trình / slide ít chuyển động không cần bitrate 2.5–5 Mbps! Cấu hình CRF thông minh kéo bitrate 720p/1080p bài giảng xuống còn **~700–1.000 kbps** mà chữ code vẫn sắc nét 100% → cắt ngay **~60% băng thông** (từ 11.25 TB/giờ xuống còn ~4.5 TB/giờ!).
- **Hạ tầng Storage + CDN:** Lưu Origin trên **Cloudflare R2** (phí Egress từ Origin = 0 USD) kết hợp CDN nội địa giá tốt để loại bỏ hoàn toàn phí kéo Origin đắt đỏ.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu một học viên đang xem bài giảng ở `1080p` bị tụt mạng vào thang máy rồi chuyển xuống `360p`, tại sao đôi khi trên một số hệ thống tự làm (tự chạy lệnh FFmpeg mặc định) hình ảnh lại bị khựng hoặc lệch tiếng 0.5 giây ngay đúng lúc chuyển mức?',
      expectedPoints:
        'Nguyên nhân là **lệch vị trí Keyframe (I-frame misalignment)** giữa các độ phân giải! Khi dùng cài đặt FFmpeg mặc định, bộ mã hóa tự chèn I-frame tại các điểm chuyển cảnh (Scene-Cut Detection) khác nhau giữa bản 360p và 1080p, làm độ dài từng đoạn `.m4s` không khớp chính xác. Giải pháp bắt buộc: khóa cứng **Closed GOP alignment** (`-g`, `-keyint_min`, `-sc_threshold 0` đồng nhất trên mọi mức chất lượng) để mọi phân đoạn `seg_0005.m4s` ở 360p/720p/1080p đều bắt đầu ở chính xác cùng 1 mốc thời gian và bằng 1 I-frame độc lập!',
    },
    {
      role: 'Security Lead',
      question:
        'Kẻ xấu mua hợp pháp 1 tài khoản khóa học, mở DevTools lấy trọn bộ **Signed Cookie** rồi truyền Cookie đó vào lệnh `ffmpeg -headers "Cookie: ..."` để tải toàn bộ video về máy bán lậu! Signed Cookie không ngăn được người đã mua tài khoản thật — bạn có biện pháp nào nâng cấp phòng thủ?',
      expectedPoints:
        'Chính xác! Signed Cookie chặn tuyệt đối việc phát tán link công khai xem chùa, nhưng không chặn được **người mua hợp pháp tự tải về máy**. Để nâng cấp phòng thủ theo cấp độ: (1) **Mã hóa DRM phần cứng (Widevine / FairPlay / PlayReady)** — trình giải mã nằm trong vùng bảo mật (TEE/CDM) của trình duyệt và hệ điều hành, lệnh `ffmpeg` tải file `.m4s` về cũng chỉ là dữ liệu rác mã hóa không xem được; (2) **Rate Limiting & Anomaly Detection tại CDN Edge**: người xem thật tải tuần tự ~1 đoạn mỗi 4 giây, còn tool cào tải 900 đoạn trong 10 giây → tự động chặn IP/thu hồi phiên ngay; (3) **Forensic / Dynamic Watermark** in mờ thông tin định danh tài khoản để truy vết nguồn rò rỉ nếu quay màn hình!',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Trong một sự kiện Livestream bóng đá trực tiếp có 500.000 người xem, cứ đúng mỗi 4 giây khi đoạn mới `seg_N.m4s` ra lò là hàng trăm nghìn người cùng gửi yêu cầu tải trong vòng 100 mili-giây. Làm sao đảm bảo Origin Packager không bị đánh sập bởi Cache Stampede?',
      expectedPoints:
        'Triển khai 3 tầng bảo vệ tại biên: (1) **Origin Shield + Request Collapsing (Collapsed Forwarding)** trên CDN: 500.000 yêu cầu Cache Miss cùng hỏi `seg_N.m4s` tại các PoP chỉ gộp thành vài chục request về Shield và **ĐÚNG 1 request duy nhất** về Origin Packager; (2) **Multi-CDN + Active Health Check**: phân tải qua 2–3 nhà cung cấp CDN nội địa (Viettel/VNPT/FPT/Cloudflare) để nếu 1 CDN nghẽn thì DNS/Player tự chuyển sang CDN còn lại mà không đứt buổi phát sóng; (3) **Pre-warm / Push Mode (nếu dùng LL-HLS)**: Origin chủ động đẩy phân đoạn mới lên tầng Shield trước khi công bố vào `playlist.m3u8`!',
    },
  ],
};
