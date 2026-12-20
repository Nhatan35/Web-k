import type { Lesson } from '../../types';

export const m11_04_video_stream: Lesson = {
  slug: 'm11-04-video-stream',
  module: 11,
  order: 4,
  code: '11.4',
  title: 'Case Study: Xem Video Streaming (kiểu YouTube)',
  subtitle: 'Kiến trúc hoàn chỉnh từ lúc tác giả bấm Upload đến lúc hàng triệu người xem mượt mà không giật: Presigned URL lên S3, Message Queue + Transcoding đa phân giải, đóng gói HLS/DASH (.m3u8 + .ts), CDN Edge và Adaptive Bitrate (ABR).',
  minutes: 22,
  level: 'advanced',
  outcomes: [
    'Thiết kế luồng **Upload Video dung lượng lớn (2 GB)** không làm nghẽn Backend bằng **Presigned URL + Multipart Upload** thẳng lên Object Storage (S3)',
    'Hiểu quy trình xử lý bất đồng bộ qua **Message Queue + Transcoding Workers** (FFmpeg) để chuyển mã video sang nhiều độ phân giải (360p, 720p, 1080p) và codec hiện đại (H.264/AV1)',
    'Giải thích chính xác cách giao thức **HLS (`.m3u8` + các đoạn nhỏ `.ts`/`.m4s` 2–6 giây)** cho phép tua video tức thì và cache hiệu quả trên **CDN Edge**',
    'Hiểu cơ chế **Adaptive Bitrate Streaming (ABR)**: trình phát tự động nâng/hạ chất lượng 1080p ↔ 360p theo tốc độ mạng thực tế mà không đứng hình',
  ],
  nodes: [
    { id: 'creator', kind: 'browser', label: 'Tác giả Upload', sublabel: 'Video gốc 4K (2 GB)', x: 115, y: 120 },
    { id: 'api', kind: 'server', label: 'Upload API', sublabel: 'Cấp Presigned URL', x: 350, y: 120 },
    { id: 's3', kind: 'db', label: 'Object Storage (S3)', sublabel: 'Bản gốc + Các chunk HLS', x: 600, y: 120 },
    { id: 'queue', kind: 'queue', label: 'Transcode Queue', sublabel: 'Kafka / SQS Jobs', x: 850, y: 120 },
    { id: 'worker', kind: 'docker', label: 'FFmpeg Workers', sublabel: '360p • 720p • 1080p (.ts)', x: 850, y: 345 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Edge (VN)', sublabel: 'Cache .m3u8 & .ts gần user', x: 480, y: 345 },
    { id: 'viewer', kind: 'phone', label: 'Người xem (4G/Wi-Fi)', sublabel: 'ABR Player (tự đổi 1080p↔360p)', x: 140, y: 345 },
  ],
  edges: [
    { from: 'creator', to: 'api', label: '1. Xin Presigned URL' },
    { from: 'creator', to: 's3', label: '2. Upload thẳng (Multipart)', dashed: true },
    { from: 's3', to: 'queue', label: '3. Sự kiện File Uploaded' },
    { from: 'queue', to: 'worker', label: '4. Chuyển mã song song' },
    { from: 'worker', to: 's3', label: '5. Lưu .m3u8 & chunks .ts' },
    { from: 's3', to: 'cdn', label: 'Cache khi có người xem' },
    { from: 'viewer', to: 'cdn', label: '6. Tải HLS Adaptive Bitrate' },
  ],
  steps: [
    {
      title: 'Bước 1: Upload video 2 GB KHÔNG đi qua Backend — dùng Presigned URL + Multipart!',
      shortTitle: 'Presigned S3',
      phase: 'solution',
      body: 'Nếu 1.000 tác giả cùng tải file 2 GB đi qua Web Server, băng thông và RAM Backend sẽ sập ngay! Thay vào đó, Backend chỉ kiểm tra quyền và cấp **S3 Presigned URL** (có hạn 15 phút) → trình duyệt cắt file thành từng mảnh 10 MB (**Multipart Upload**, rớt mạng upload tiếp từ mảnh lỗi!) đẩy **THẲNG lên S3**!',
      visibleNodes: ['creator', 'api', 's3'],
      highlight: ['creator', 's3'],
      packets: [
        { from: 'creator', to: 'api', type: 'request', label: 'POST /videos/init (2 GB)' },
        { from: 'api', to: 'creator', type: 'response', label: 'Trả Presigned URLs (15 phút)' },
        { from: 'creator', to: 's3', type: 'event', label: 'PUT thẳng 200 mảnh × 10 MB lên S3!' },
      ],
      metrics: { 'Tải băng thông Backend': '0 MB!', 'Rớt mạng ở 85%': 'Chỉ upload lại đúng mảnh lỗi' },
    },
    {
      title: 'Bước 2: Đẩy Job vào Message Queue → Cụm FFmpeg Workers chuyển mã song song!',
      shortTitle: 'Transcoding',
      phase: 'solution',
      body: 'Vừa nhận đủ file gốc, S3 tự bắn sự kiện vào **Message Queue** (SQS/Kafka). Cụm **Transcoding Workers** (tự động co giãn GPU/CPU) chia video thành từng đoạn nhỏ để chuyển mã song song sang nhiều phiên bản: **360p (800 kbps), 720p (2.5 Mbps), 1080p (5 Mbps)** — giúp video 1 tiếng chỉ mất 3 phút xử lý thay vì 2 tiếng!',
      visibleNodes: ['s3', 'queue', 'worker'],
      highlight: ['queue', 'worker'],
      packets: [
        { from: 's3', to: 'queue', type: 'event', label: 'Event: raw/vid_77.mp4 ready' },
        { from: 'queue', to: 'worker', type: 'request', label: 'Giao job cắt & transcode đa phân giải' },
        { from: 'worker', to: 's3', type: 'response', label: 'Ghi master.m3u8 + hàng trăm chunk .ts/.m4s' },
      ],
      metrics: { 'Bất đồng bộ': 'User đóng tab vẫn xử lý xong', 'Đầu ra': '360p • 720p • 1080p' },
    },
    {
      title: 'Bước 3: Đóng gói HLS / DASH — Chia video thành hàng trăm mảnh 4 giây!',
      shortTitle: 'HLS (.m3u8)',
      phase: 'solution',
      body: 'Ta KHÔNG phát nguyên 1 file `.mp4` nặng 2 GB! Worker cắt mỗi độ phân giải thành hàng trăm file nhỏ dài **2–6 giây** (`seg_001.ts`, `seg_002.ts`, ...) kèm 1 file mục lục chữ thuần **`master.m3u8`**. Nhờ vậy mọi phân đoạn đều là **file tĩnh HTTP bình thường** — cache cực đỉnh trên mọi CDN!',
      visibleNodes: ['s3', 'cdn', 'viewer'],
      highlight: ['s3', 'cdn'],
      packets: [
        { from: 'viewer', to: 'cdn', type: 'request', label: 'GET /vid_77/master.m3u8 (1 KB)' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'Danh sách 360p / 720p / 1080p' },
      ],
      metrics: { 'Độ dài mỗi mảnh': '2 – 6 giây', 'Tua tới phút 45': 'Tải ngay seg_675.ts (< 200ms!)' },
    },
    {
      title: 'Bước 4: CDN Edge đặt ngay tại Hà Nội / TP.HCM phục vụ hàng triệu người xem!',
      shortTitle: 'CDN Edge',
      phase: 'solution',
      body: 'Khi 1 triệu người Việt Nam cùng xem 1 MV mới ra mắt, chỉ **người đầu tiên** khiến CDN Edge kéo các đoạn `.ts` từ S3 về. 999.999 người còn lại tải trực tiếp từ **CDN Edge ngay tại nhà mạng Viettel/VNPT/FPT** cách nhà họ 10ms → S3 hầu như không tốn tải, video bấm là chạy ngay!',
      visibleNodes: ['s3', 'cdn', 'viewer'],
      highlight: ['cdn'],
      packets: [
        { from: 'viewer', to: 'cdn', type: 'request', label: 'GET /1080p/seg_001.ts' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'Cache HIT tại VN (RTT ~10ms!)' },
      ],
      metrics: { 'Tỷ lệ Cache HIT': '> 98%', 'Giảm tải Origin S3': '~99%' },
    },
    {
      title: 'Bước 5: Adaptive Bitrate (ABR) — Tự động hạ xuống 360p khi vào thang máy, tăng lại 1080p khi ra ngoài!',
      shortTitle: 'ABR linh hoạt',
      phase: 'solution',
      body: 'Đang xem `1080p/seg_004.ts` bằng Wi-Fi ngon lành, bạn bước ra đường chuyển sang 4G yếu! Trình phát video trên máy bạn đo thấy tốc độ tải tụt xuống 1 Mbps → ở đúng mảnh tiếp theo **`seg_005.ts`**, Player tự chuyển sang tải **`360p/seg_005.ts`**! Video **KHÔNG HỀ ĐỨNG HÌNH xoay vòng**, chỉ hơi mờ đi vài giây rồi nét lại ngay khi sóng khỏe!',
      visibleNodes: ['cdn', 'viewer'],
      highlight: ['viewer', 'cdn'],
      packets: [
        { from: 'viewer', to: 'cdn', type: 'request', label: 'Wi-Fi mạnh → GET /1080p/seg_004.ts' },
        { from: 'viewer', to: 'cdn', type: 'event', label: '4G yếu! ABR tự hạ → GET /360p/seg_005.ts' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'Phát liên tục 0 giây giật (No Buffering!)' },
      ],
      metrics: { 'Quyết định chuyển mức': 'Ngay trên Player (Client)', 'Trải nghiệm': 'Mượt liên tục mọi điều kiện mạng' },
    },
    {
      title: 'Tóm tắt: Kiến trúc Video = Tách Upload + Xử lý bất đồng bộ + Phát qua CDN/ABR',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chìa khóa của YouTube/Netflix/TikTok: (1) **Presigned URL + Multipart** đẩy thẳng lên S3, (2) **Queue + FFmpeg Workers** chuyển mã song song ra nhiều độ phân giải, (3) **HLS/DASH** cắt mảnh 4 giây, và (4) **CDN Edge + ABR** mang nội dung đến sát từng người xem!',
      visibleNodes: ['creator', 'api', 's3', 'queue', 'worker', 'cdn', 'viewer'],
      highlight: ['s3', 'worker', 'cdn', 'viewer'],
      packets: [
        { from: 'creator', to: 's3', type: 'event', label: 'Upload trực tiếp' },
        { from: 'cdn', to: 'viewer', type: 'response', label: 'Phát HLS ABR siêu mượt' },
      ],
      metrics: { 'Chi phí lớn nhất': 'Băng thông Egress CDN (80%+)' },
    },
  ],
  theory: {
    intro:
      'Video chiếm hơn **65% tổng lưu lượng Internet toàn cầu**. Khác với API JSON chỉ vài KB, bài toán Video Streaming xoay quanh 2 cực thách thức: **đầu vào dung lượng khổng lồ** (upload & transcode tốn CPU) và **đầu ra băng thông khủng khiếp** (hàng triệu người xem đồng thời trên đủ loại mạng từ Wi-Fi cáp quang đến 3G chập chờn).',
    beginnerAnalogy: {
      headline: 'HLS & Adaptive Bitrate giống hệt "ăn buffet sushi từng miếng nhỏ" thay vì bê nguyên 1 con cá ngừ 50 kg!',
      story:
        '- Nếu nhà hàng mang nguyên cả 1 con cá ngừ khổng lồ (1 file `.mp4` 2 GB) ra bàn, bạn phải chờ họ khiêng mất nửa tiếng mới được ăn miếng đầu tiên — và lỡ bạn chỉ muốn ăn phần đuôi (tua tới phút 45) thì quá khổ!\n- **HLS/DASH** thái sẵn video thành từng **đĩa sushi nhỏ dài 4 giây** (`.ts`/`.m4s`), đặt kèm **tờ thực đơn (`master.m3u8`)** ghi rõ 3 hạng: Đĩa nhỏ (360p), Đĩa vừa (720p), Đĩa cao cấp (1080p).\n- **Adaptive Bitrate (ABR)** giống như việc bạn tự chọn đĩa tiếp theo theo sức ăn hiện tại: lúc mạng khỏe (bụng đói) lấy đĩa 1080p; lúc mạng nghẽn (băng chuyền chạy chậm) tự lấy đĩa 360p để **bữa ăn diễn ra liên tục không bao giờ bị gián đoạn**!',
      mapping: [
        { realLife: 'Chở hàng thẳng tới kho bãi bằng giấy thông hành có hạn', techConcept: 'S3 Presigned URL + Multipart Upload', meaning: 'Upload trực tiếp lên Object Storage, không qua Backend, hỗ trợ nối lại khi rớt mạng.' },
        { realLife: 'Bếp công nghiệp thái sẵn 3 cỡ đĩa nhỏ/vừa/lớn', techConcept: 'Transcoding Pipeline (Queue + FFmpeg)', meaning: 'Chuyển mã bất đồng bộ sang nhiều độ phân giải (360p/720p/1080p) và định dạng.' },
        { realLife: 'Tờ thực đơn liệt kê các cỡ đĩa & danh sách từng đĩa', techConcept: 'HLS Manifest (`master.m3u8`) + Segments (`.ts`/`.m4s`)', meaning: 'Tập tin mục lục điều phối trình phát tải từng đoạn video 2–6 giây qua HTTP.' },
        { realLife: 'Quầy thức ăn đặt ngay cạnh bàn khách', techConcept: 'CDN Edge Caching', meaning: 'Lưu sẵn các đoạn video hot tại PoP trong nước để giảm độ trễ và tiết kiệm băng thông gốc.' },
      ],
    },
    sections: [
      {
        heading: 'Cấu trúc thực tế của 1 file Manifest HLS (`master.m3u8` & `720p.m3u8`)',
        paragraphs: [
          'Điều kỳ diệu của HLS (Apple) và MPEG-DASH là chúng chạy 100% trên giao thức **HTTP/HTTPS tiêu chuẩn** — không cần server streaming chuyên dụng đắt đỏ như RTMP cũ:',
        ],
        code: {
          language: 'text',
          caption: 'File master.m3u8 khai báo các mức chất lượng để Player tự động chọn (ABR)',
          content: `# ===== master.m3u8 (Mục lục tổng) =====
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360
360p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720
720p/playlist.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080
1080p/playlist.m3u8

# ===== 720p/playlist.m3u8 (Danh sách từng đoạn 4 giây) =====
#EXTM3U
#EXT-X-TARGETDURATION:4
#EXTINF:4.0,
seg_0001.m4s
#EXTINF:4.0,
seg_0002.m4s
#EXTINF:4.0,
seg_0003.m4s
#EXT-X-ENDLIST`,
        },
      },
      {
        heading: 'So sánh HLS, MPEG-DASH và WebRTC (Chọn đúng công nghệ theo độ trễ)',
        paragraphs: [
          'Không phải mọi video đều dùng cùng 1 giao thức — hãy chọn theo mức độ trễ chấp nhận được:',
        ],
        table: {
          headers: ['Giao thức', 'Độ trễ (Latency)', 'Khả năng mở rộng', 'Ứng dụng phù hợp nhất'],
          rows: [
            ['**HLS / MPEG-DASH** (Chuẩn)', '6 – 20 giây (Live) / tức thì (VOD)', '**Hàng chục triệu người** (nhờ HTTP CDN Edge)', 'Xem video theo yêu cầu (YouTube, Netflix), khóa học online, phát sóng bóng đá đông người.'],
            ['**LL-HLS / LL-DASH** (Low-Latency)', '2 – 4 giây', 'Hàng triệu người (CDN hỗ trợ chunked HTTP)', 'Livestream bán hàng (Shopee Live / TikTok Live) cần tương tác bình luận nhanh.'],
            ['**WebRTC**', '< 500 ms (tức thời!)', 'Khó mở rộng lớn (tốn media server SFU)', 'Gọi video 1-1 / họp Zoom / lớp học tương tác 2 chiều.'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Chi phí Transcoding khổng lồ với hàng triệu video "0 lượt xem"!',
        scenario: 'Mỗi ngày có 100.000 video mới tải lên, nhưng 80% video chỉ có dưới 10 lượt xem. Hệ thống mặc định chuyển mã tất cả sang tận 6 độ phân giải (144p → 4K) với 2 codec AV1 + H.264!',
        impact: 'Đốt hàng trăm nghìn USD tiền GPU/CPU chuyển mã cho những bản 4K AV1 không bao giờ có ai bấm xem!',
        mitigation: 'Áp dụng **Popularity-based Transcoding**: mọi video mới chỉ transcode nhanh 2 bản cơ bản H.264 (`360p` + `720p`) để phát được ngay; chỉ khi video vượt mốc 1.000 lượt xem mới tự động đẩy vào hàng đợi chuyển mã tiếp sang `1080p/4K` và codec nén siêu nhẹ **AV1 / VP9** (giảm 30–50% hóa đơn băng thông CDN)!',
      },
      {
        title: 'Bản quyền & Chống tải lậu video khóa học (Signed Cookies + DRM)',
        scenario: 'Nền tảng bán khóa học trả phí đặt các file `.m3u8` và `.ts` công khai trên CDN — chỉ cần 1 học viên mở DevTools copy link `.m3u8` gửi lên mạng là cả nghìn người xem chùa và tải sạch toàn bộ khóa học bằng `ffmpeg`!',
        impact: 'Thất thoát doanh thu bản quyền nghiêm trọng và bị cộng đồng chia sẻ làm đốt hóa đơn băng thông CDN!',
        mitigation: 'Bảo vệ cấp 1 bằng **CDN Signed Cookies / Signed URLs** (hết hạn sau 1–2 giờ, kiểm tra quyền ngay tại CDN Edge — không phải ký từng file `.ts` một); bảo vệ cấp cao cho phim bản quyền bằng **DRM** (Widevine / FairPlay) mã hóa nội dung từng đoạn `.m4s`!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách tăng tốc độ chuyển mã (Transcode) một bộ phim dài 2 tiếng',
        junior: 'Giao nguyên file 2 tiếng cho 1 con server FFmpeg chạy tuần tự từ đầu đến cuối → chờ 4 tiếng mới xử lý xong!',
        senior: 'Áp dụng **DAG / Split-and-Stitch Parallel Transcoding**: cắt nhanh video theo từng nhóm khung hình (GOP — mỗi đoạn 1–2 phút) phân phát cho **60 Worker chạy song song cùng lúc**, sau đó ghép danh sách `.m3u8` lại → phim 2 tiếng xử lý xong chỉ trong **3 phút**!',
      },
    ],
    myths: [
      {
        myth: 'Càng đặt kích thước mỗi phân đoạn `.ts` siêu ngắn (0.5 giây) thì xem video càng mượt hơn.',
        truth: 'Sai! Đoạn quá ngắn làm tăng vọt số lượng HTTP request, giảm hiệu quả nén video (vì mỗi đoạn bắt buộc phải bắt đầu bằng 1 khung hình gốc I-frame rất nặng) và dễ gây giật nếu mạng dao động. Trong VOD chuẩn, độ dài tối ưu là **4–6 giây/đoạn** (cân bằng giữa nén gọn, tốc độ khởi chạy nhanh và khả năng đổi độ phân giải linh hoạt).',
      },
    ],
    references: [
      { label: 'RFC 8216 — HTTP Live Streaming (HLS)', url: 'https://datatracker.ietf.org/doc/html/rfc8216' },
      { label: 'Netflix TechBlog — High Quality Video Encoding at Scale', url: 'https://netflixtechblog.com/' },
    ],
  },
  realWorld: [
    {
      app: 'YouTube / Netflix Open Connect / FPT Play',
      tag: 'CDN Edge & AV1',
      title: 'Tại sao hàng triệu người Việt Nam cùng xem chung kết bóng đá trên FPT Play / YouTube mà không sập cáp quang quốc tế?',
      story:
        'Bởi vì YouTube (Google Global Cache) và Netflix (Open Connect) đặt sẵn **hàng loạt máy chủ CDN Edge vật lý nằm ngay bên trong trung tâm dữ liệu của các nhà mạng Việt Nam (Viettel, VNPT, FPT)**! Khi có trận đấu hay MV triệu view, lưu lượng video 1080p chạy hoàn toàn trong mạng nội địa Việt Nam mà không cần đi qua tuyến cáp quang biển quốc tế — vừa giảm độ trễ xuống ~10ms, vừa tiết kiệm hàng trăm tỷ đồng băng thông quốc tế mỗi năm!',
      takeaway: 'Với Video Streaming, **CDN đặt sát người dùng (ISP-embedded Edge)** là thành phần quyết định sống còn cả về chất lượng lẫn chi phí.',
    },
  ],
  lab: {
    summary: 'Soi trực tiếp các file `.m3u8` và phân đoạn `.ts`/`.m4s` đang tải trên 1 trình phát video web bằng Chrome DevTools, và ước lượng hóa đơn băng thông cho một nền tảng video.',
    tools: ['Chrome DevTools (Network Tab)', 'Node.js'],
    steps: [
      {
        title: 'Quan sát Adaptive Bitrate (ABR) trực tiếp trên trình phát Video thật',
        instruction: 'Mở một video trên YouTube/FPT Play → mở F12 → Tab Network → lọc theo `videoplayback` hoặc `m3u8` / `ts` → thử chỉnh tốc độ mạng trong DevTools xuống **Slow 4G** và xem Player tự động chuyển sang tải các đoạn video dung lượng nhỏ hơn ngay lập tức!',
      },
      {
        title: 'Napkin Math băng thông & chi phí CDN cho nền tảng 100.000 người xem cùng lúc',
        instruction: 'Chạy đoạn script Node.js sau để cảm nhận sự khủng khiếp của băng thông Video 1080p so với API JSON.',
        command: 'node -e "const viewers=100000, bitrateMbps=4; const totalGbps=viewers*bitrateMbps/1000; const tbPerHour=totalGbps*3600/8/1000; console.log(\'Bang thong dong thoi:\',totalGbps,\'Gbps | Luu luong 1 gio:\',tbPerHour,\'TB/gio!\');"',
        expectedOutput: 'Bang thong dong thoi: 400 Gbps | Luu luong 1 gio: 180 TB/gio! (Khẳng định tuyệt đối phải có CDN Edge & tối ưu codec!).',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng `Signed Cookies` thay vì `Signed URL` cho HLS, hệ thống dễ bảo vệ hơn và thân thiện với Cache CDN hơn?',
      'Nếu một đoạn video có độ phân giải 1080p đang tải dở thì người dùng tua tới phút thứ 30, trình phát HLS sẽ làm gì với file `playlist.m3u8`?',
    ],
  },
  quiz: [
    {
      id: 'm11-04-q1',
      kind: 'single',
      prompt: 'Tại sao các nền tảng Video dùng **S3 Presigned URL + Multipart Upload** thay vì nhận nguyên file video 2 GB qua API Backend rồi mới đẩy lên S3?',
      options: [
        'Vì S3 không hỗ trợ kết nối từ Backend',
        'Để tránh làm tắc nghẽn băng thông/RAM của Backend Server, đồng thời Multipart cho phép tải song song nhiều mảnh và tiếp tục từ đúng mảnh bị lỗi nếu rớt mạng',
        'Vì Presigned URL tự động nén video 4K thành 10 KB',
        'Để bỏ qua bước xác thực người dùng',
      ],
      correctIndex: 1,
      explanation: 'Presigned URL tách luồng dữ liệu nặng (2 GB) đi thẳng từ trình duyệt lên Object Storage, trong khi Backend vẫn giữ toàn quyền kiểm tra xác thực và hạn mức trước khi cấp URL.',
    },
    {
      id: 'm11-04-q2',
      kind: 'single',
      prompt: 'Cơ chế **Adaptive Bitrate Streaming (ABR)** trong HLS/DASH hoạt động như thế nào?',
      options: [
        'Server bắt người xem tải xong hết cả bộ phim 2 GB mới cho phát',
        'Trình phát (Player) liên tục đo băng thông & mức bộ đệm thực tế; ở mỗi phân đoạn kế tiếp (2–6 giây), nó tự động chọn tải phiên bản độ phân giải phù hợp (360p/720p/1080p) từ danh sách `master.m3u8`',
        'CDN tự cắt bỏ âm thanh khi mạng yếu',
        'Người dùng bắt buộc phải tải lại trang web mỗi khi đổi chất lượng',
      ],
      correctIndex: 1,
      explanation: 'Mọi quyết định đổi mức bitrate diễn ra ngay trên Client Player giữa các ranh giới segment, đảm bảo phát mượt không giật khi tốc độ mạng thay đổi.',
    },
    {
      id: 'm11-04-q3',
      kind: 'incident',
      context: 'Một startup giáo dục online vừa ra mắt khóa học video đầu tiên bằng cách đặt thẳng file `.mp4` 1.5 GB trên 1 VPS đặt tại Singapore. Khi có 500 học viên ở Việt Nam cùng bấm xem vào lúc 20h tối, VPS nghẽn 100% card mạng, video xoay tròn liên tục và hóa đơn băng thông tăng vọt!',
      prompt: 'Kiến trúc chuẩn cần chuyển đổi sang là gì?',
      options: [
        'Mua thêm 50 VPS giống hệt nhau tại Singapore để chứa nguyên file `.mp4` 1.5 GB',
        'Chuyển mã video sang chuẩn **HLS** (nhiều độ phân giải 360p/720p/1080p, cắt mảnh 4–6 giây), lưu trên Object Storage (S3/R2) và phát qua **CDN có Edge tại Việt Nam** (bảo vệ bằng Signed Cookies)',
        'Nén file `.mp4` bằng Gzip trên Nginx',
        'Bắt học viên chuyển sang dùng giao thức WebSocket để tải từng byte',
      ],
      correctIndex: 1,
      explanation: 'HLS đa phân giải + Object Storage + CDN Edge tại Việt Nam vừa loại bỏ hoàn toàn nghẽn server gốc, vừa giảm chi phí băng thông và cho trải nghiệm mượt ở mọi tốc độ mạng.',
    },
    {
      id: 'm11-04-q4',
      kind: 'single',
      prompt: 'Vì sao mỗi phân đoạn video HLS (`.ts` / `.m4s`) được ví là "bạn thân hoàn hảo" của hệ thống **CDN Edge**?',
      options: [
        'Vì chúng là các file tĩnh bất biến (immutable) kích thước nhỏ vài trăm KB–vài MB truyền qua HTTP chuẩn, có thể đặt `Cache-Control: max-age=31536000, immutable` để đạt tỷ lệ Cache HIT > 98%',
        'Vì file `.ts` tự chạy mã JavaScript trên CDN',
        'Vì CDN chỉ hỗ trợ định dạng `.ts` mà không hỗ trợ ảnh',
        'Vì các file `.ts` không tốn dung lượng ổ đĩa',
      ],
      correctIndex: 0,
      explanation: 'Các đoạn video sau khi transcode xong không bao giờ thay đổi nội dung nên CDN có thể cache vĩnh viễn và phục vụ hàng triệu người xem từ 1 bản sao duy nhất.',
    },
    {
      id: 'm11-04-q5',
      kind: 'single',
      prompt: 'Trong 3 giao thức dưới đây, giao thức nào phù hợp nhất cho **cuộc gọi video 2 chiều (Zoom / Google Meet)** yêu cầu độ trễ dưới 500 mili-giây?',
      options: ['HLS chuẩn (độ trễ 10–20 giây)', 'WebRTC (chạy trên UDP/RTP)', 'FTP', 'Long Polling HTTP'],
      correctIndex: 1,
      explanation: 'HLS/DASH được tối ưu cho khả năng mở rộng triệu người xem qua HTTP CDN nhưng có độ trễ vài giây; tương tác 2 chiều dưới 500ms cần **WebRTC**.',
    },
  ],
  interview: [
    {
      question: 'Với một video Livestream đang diễn ra trực tiếp bằng HLS, tại sao file danh sách phát `playlist.m3u8` KHÔNG ĐƯỢC đặt `Cache-Control: max-age=31536000, immutable`, trong khi các file phân đoạn `seg_105.ts` thì LẠI NÊN đặt cache dài?',
      answer:
        'Trong **Live HLS**, file `playlist.m3u8` liên tục được cập nhật mới sau mỗi 2–4 giây để bổ sung tên phân đoạn vừa quay xong (Sliding Window Playlist, không có thẻ `#EXT-X-ENDLIST`). Nếu cache `playlist.m3u8` quá lâu, người xem sẽ không thấy các giây tiếp theo và bị đứng hình! Vì vậy: đặt **`Cache-Control: max-age=1`** (hoặc `no-cache`) cho `playlist.m3u8` của Live, còn bản thân từng mảnh `seg_105.ts` đã quay xong là bất biến nên đặt **`Cache-Control: public, max-age=86400, immutable`**!',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc nền tảng Video khóa học trả phí (10.000 học viên xem giờ cao điểm)',
    brief: `Bạn thiết kế hệ thống cho một nền tảng EdTech Việt Nam nơi giảng viên tải lên bài giảng 1080p (500 MB – 2 GB) và tối đa **10.000 học viên** xem cùng lúc vào buổi tối.
Hãy trình bày:
1) Luồng Upload (Presigned URL + Multipart) và luồng Transcoding bất đồng bộ (Queue + Workers + cắt mảnh HLS 4 giây, 3 mức 360p/720p/1080p).
2) Chiến lược Caching trên CDN Edge cho file \`.m3u8\` và \`.m4s\` + ước lượng băng thông đỉnh (Gbps) khi trung bình mỗi học viên xem 720p (2.5 Mbps).
3) Biện pháp chống chia sẻ link xem chùa (Signed Cookies trên CDN) và tối ưu chi phí lưu trữ/băng thông.`,
    rubric: [
      '30% Luồng Upload trực tiếp S3 (Presigned URL + Multipart) & xử lý bất đồng bộ qua Queue + FFmpeg Workers',
      '35% Cấu hình Cache-Control chính xác (immutable dài hạn cho VOD `.m4s`) và tính đúng băng thông đỉnh: 10.000 × 2.5 Mbps = 25 Gbps',
      '35% Thiết kế bảo vệ chống xem chùa bằng CDN Signed Cookies (ngắn hạn, xác thực tại Edge) và đề xuất tối ưu chi phí (R2/S3 + codec nén tốt / chuyển mã theo nhu cầu)',
    ],
    sampleSolution: `- **1) Upload & Transcode:** Giảng viên xin Presigned URL → đẩy Multipart (10 MB/mảnh) thẳng lên S3/Cloudflare R2 → kích hoạt sự kiện vào SQS/Kafka → cụm Worker FFmpeg cắt song song tạo HLS (\`master.m3u8\` + phân đoạn \`.m4s\` dài 4 giây ở 360p/720p/1080p) → cập nhật trạng thái bài học \`READY\`.\n- **2) Phân phối CDN & Napkin Math:** Băng thông đỉnh = 10.000 × 2.5 Mbps = **25 Gbps** → bắt buộc phát qua CDN có PoP tại Việt Nam với \`Cache-Control: public, max-age=31536000, immutable\` cho mọi mảnh \`.m4s\` và \`.m3u8\` VOD.\n- **3) Chống xem chùa:** Khi học viên đã mua khóa học bấm Xem, Backend cấp **CDN Signed Cookie** (hiệu lực 2 giờ, giới hạn đường dẫn \`/course-12/*\`, cờ \`HttpOnly; Secure\`) để CDN Edge tự xác thực mỗi request tải \`.m4s\` ở độ trễ 0ms — ai copy link gửi ra ngoài không có Cookie hợp lệ sẽ bị CDN chặn \`403 Forbidden\` ngay tại biên!`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một tác giả vừa tải lên 1 video 4K dài 40 phút nhưng 10 giây sau người ta bấm xem ngay, làm sao YouTube cho phép xem ở mức 360p rất nhanh trong khi bản 1080p/4K phải vài phút sau mới xuất hiện?',
      expectedPoints: 'YouTube áp dụng **Priority Transcoding Pipeline (Chuyển mã ưu tiên nhiều làn)**: ngay khi upload xong, hàng đợi ưu tiên cao nhất lập tức xử lý bản **360p nhẹ nhất** trước (chỉ tốn vài chục giây) để video phát công khai được ngay! Sau đó các hàng đợi ưu tiên thấp hơn mới tiếp tục chạy nền chuyển mã `720p`, `1080p`, `4K` và cập nhật dần vào `master.m3u8` mà không gián đoạn người xem.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao trong các hệ thống Video lớn, chi phí lớn nhất thường là **Data Egress (Băng thông đầu ra)** chứ không phải chi phí CPU hay lưu trữ ổ đĩa?',
      expectedPoints: 'Một file video 1 GB lưu trên S3 chỉ tốn **~$0.02/tháng**, nhưng nếu có 100.000 người xem thì băng thông đầu ra lên tới **100 TB** (có thể tốn từ vài nghìn tới gần chục nghìn USD mỗi tháng!). Vì vậy các kỹ sư Video tối ưu cực gắt mọi phần trăm bitrate: áp dụng nén **Per-Title Encoding** (video slide bài giảng tĩnh chỉ cần 400 kbps cho 1080p thay vì 5 Mbps!), dùng codec hiện đại (VP9/AV1) và chọn CDN/Storage có phí egress thấp (như Cloudflare R2 / Multi-CDN).',
    },
  ],
};
