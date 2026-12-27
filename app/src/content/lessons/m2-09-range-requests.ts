import type { Lesson } from '../../types';

export const m2_09_range_requests: Lesson = {
  slug: 'm2-09-range-requests',
  module: 2,
  order: 9,
  code: '2.9',
  title: 'Tải file lớn: Range Request & Tải tiếp',
  subtitle:
    'Bí mật giúp trình phát video tua thẳng tới phút thứ 30 mà không tải lại từ đầu, trình duyệt nối tiếp file 4 GB bị đứt mạng giữa chừng, và cách IDM tải song song 8 luồng với mã 206 Partial Content.',
  minutes: 19,
  level: 'intermediate',
  simulator: 'range-abr',
  practicalGoal: {
    goal: 'Nắm trọn cơ chế HTTP Range Request (206 Partial Content), tải tiếp an toàn bằng If-Range và truyền file bằng Stream để xây dựng tính năng phát media, tải tệp lớn ổn định mà không làm sập RAM server.',
    applications: [
      {
        situation: 'Xây dựng API phát video/âm thanh hoặc tải tệp báo cáo, PDF, file cài đặt nặng hàng trăm MB',
        howYouUseIt:
          'Xử lý chuẩn header `Range`, trả đúng `206 Partial Content`, `Content-Range`, `Content-Length` và đọc file bằng `fs.createReadStream(path, { start, end })` thay vì nạp cả file vào RAM.',
      },
      {
        situation: 'Debug lỗi thẻ <video> trên Safari/iOS không phát được hoặc không tua được thanh thời gian',
        howYouUseIt:
          'Dùng `curl.exe -r 0-99 -I` kiểm tra server/proxy có trả về `Accept-Ranges: bytes` và `206 Partial Content` hay không (Safari bắt buộc `206` mới cho phát video!).',
      },
      {
        situation: 'Tải các file dung lượng lớn (ISO, backup database, bộ cài) qua mạng chập chờn từ Windows PowerShell',
        howYouUseIt:
          'Dùng `curl.exe -C - -O <url>` để tự động nối tiếp đúng vị trí byte bị đứt mạng mà không tốn băng thông tải lại từ 0%.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'DevOps / SRE', 'Mobile Developer'],
  },
  outcomes: [
    'Giải thích chính xác luồng Range Request (`Accept-Ranges`, `Range: bytes=start-end`) và phản hồi `206 Partial Content` kèm `Content-Range`',
    'Tính chính xác số byte trong khoảng đóng `[start, end]`, xử lý lỗi biên `416 Range Not Satisfiable` và bảo vệ chống hỏng file bằng `If-Range` + `ETag`',
    'Phân biệt rõ ràng `HTTP Range Requests (206)`, `Transfer-Encoding: chunked` và header `Content-Disposition: attachment`',
    'Tự kiểm chứng `206 Partial Content` bằng `curl.exe -r` trên Windows và xây dựng/chạy server hỗ trợ Range Streaming bằng Node.js',
  ],
  nodes: [
    { id: 'player', kind: 'browser', label: 'Trình phát / IDM', sublabel: 'Tua phút 30 · Resume', x: 155, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'Media Server / CDN', sublabel: '206 Partial · If-Range', x: 500, y: 230 },
    { id: 'disk', kind: 'db', label: 'Ổ cứng / S3 Storage', sublabel: 'video.mp4 (100 MB)', x: 845, y: 230 },
  ],
  edges: [
    { from: 'player', to: 'cdn', label: 'Range: bytes=...' },
    { from: 'cdn', to: 'disk', label: 'Seek đúng vị trí byte' },
  ],
  steps: [
    {
      title: 'Vấn đề: Tua video tới phút 30 hay rớt Wi-Fi ở 90% chẳng lẽ phải tải lại từ đầu?',
      shortTitle: '1. Vấn đề 200',
      phase: 'problem',
      body: 'Với một yêu cầu `GET /video.mp4` thông thường, server luôn trả về `200 OK` kèm **trọn vẹn 100 MB từ byte 0 đến byte cuối**. Nếu bạn muốn nhảy thẳng tới phút thứ 30 của bài giảng, hoặc đang tải file game 4 GB tới 90% thì Wi-Fi chập chờn mất kết nối, bạn sẽ bị bắt tải lại hoàn toàn từ 0% — cực kỳ lãng phí thời gian và băng thông 4G!',
      visibleNodes: ['player', 'cdn', 'disk'],
      highlight: ['player'],
      packets: [{ from: 'cdn', to: 'player', type: 'error', label: '200 OK (Gửi lại từ byte 0 — rớt ở 90%!)' }],
      metrics: { 'Tải lại khi rớt': 'Phải tải từ 0% ✕', 'Tua video': 'Không thể nhảy cóc ✕' },
    },
    {
      title: 'Bước 1: Server thông báo mình hỗ trợ cắt khúc bằng `Accept-Ranges: bytes`',
      shortTitle: '2. Accept-Rng',
      phase: 'setup',
      body: 'Trước khi xin từng đoạn, Client gửi `HEAD /video.mp4` (hoặc nhìn phản hồi đầu tiên). Nếu Server trả về hai header **`Accept-Ranges: bytes`** và **`Content-Length: 104857600`** (100 MB), điều đó có nghĩa: *"File này tổng cộng 104.857.600 bytes, bạn cứ thoải mái hỏi bất kỳ đoạn byte nào bạn muốn!"*',
      callouts: [
        {
          kind: 'key',
          title: 'Nếu server trả `Accept-Ranges: none`',
          text: 'Nghĩa là server không hỗ trợ tải từng đoạn (thường gặp với dữ liệu tạo động theo thời gian thực) — lúc đó nút Tạm dừng/Tải tiếp trong trình duyệt sẽ bị vô hiệu hóa!',
        },
      ],
      visibleNodes: ['player', 'cdn'],
      highlight: ['cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: 'HEAD /video.mp4' },
        { from: 'cdn', to: 'player', type: 'response', label: 'Accept-Ranges: bytes (100 MB)' },
      ],
      metrics: { 'Khả năng cắt đoạn': 'Accept-Ranges: bytes', 'Tổng kích thước': '104.857.600 bytes' },
    },
    {
      title: 'Bước 2: Người dùng kéo thanh tua → Client gửi header `Range: bytes=start-end`',
      shortTitle: '3. Xin Range',
      phase: 'solution',
      body: 'Bạn bấm tua thẳng tới giữa video (phút thứ 30). Trình phát ước lượng vị trí tương ứng khoảng 50 MB và gửi ngay `GET /video.mp4` kèm header **`Range: bytes=50000000-50999999`** — chỉ xin đúng 1.000.000 bytes (1 MB) từ vị trí byte thứ 50 triệu!',
      callouts: [
        {
          kind: 'changed',
          title: 'Cẩn thận quy tắc khoảng đóng [start, end]!',
          text: 'Trong HTTP Range, byte được đánh số từ `0` và bao gồm cả 2 đầu mút! Do đó `bytes=0-99` có tổng cộng **`99 - 0 + 1 = 100` bytes**, không phải 99 bytes!',
        },
      ],
      visibleNodes: ['player', 'cdn'],
      highlight: ['player'],
      packets: [{ from: 'player', to: 'cdn', type: 'request', label: 'GET + Range: bytes=50000000-50999999' }],
      metrics: { 'Dung lượng xin': 'Chỉ 1 MB / 100 MB', 'Băng thông tiết kiệm': '99%' },
    },
    {
      title: 'Bước 3: Server nhảy thẳng tới byte 50 triệu trên ổ cứng và trả `206 Partial Content`!',
      shortTitle: '4. 206 Partial',
      phase: 'solution',
      body: 'Media Server **không đọc 50 MB đầu**, mà ra lệnh ổ cứng/S3 nhảy thẳng (`seek`) tới byte `50.000.000`, đọc đúng 1 MB bằng **Stream** rồi trả mã **`206 Partial Content`** kèm `Content-Range: bytes 50000000-50999999/104857600` và `Content-Length: 1000000`. Video phát ngay lập tức trong tích tắc!',
      callouts: [
        {
          kind: 'good',
          title: 'Tiết kiệm cả RAM lẫn ổ cứng!',
          text: 'Nhờ dùng Stream đọc từng khúc 64 KB đẩy thẳng ra mạng (`fs.createReadStream(path, { start, end })`), server phục vụ hàng nghìn người tua video cùng lúc mà RAM vẫn phẳng lì!',
        },
      ],
      visibleNodes: ['player', 'cdn', 'disk'],
      highlight: ['cdn', 'disk'],
      packets: [
        { from: 'cdn', to: 'disk', type: 'request', label: 'Seek(50.000.000) đọc 1 MB' },
        { from: 'cdn', to: 'player', type: 'response', label: '206 Partial Content (1 MB ✓)' },
      ],
      metrics: { 'Mã phản hồi': '206 Partial Content', 'Content-Length': '1.000.000 bytes' },
    },
    {
      title: 'Ứng dụng 2: Tải tiếp (Resume Download) khi mạng bị ngắt ở 90%',
      shortTitle: '5. Tải tiếp',
      phase: 'solution',
      body: 'Khi bạn đang tải file `setup.iso` 100 MB tới byte `90.000.000` thì rớt Wi-Fi, Chrome lưu giữ 90 MB đã tải vào file tạm `.crdownload`. Khi có mạng lại, bạn bấm **Tiếp tục (Resume)** → Chrome gửi **`Range: bytes=90000000-`** (bỏ trống số `end` nghĩa là *"từ byte 90 triệu cho đến hết file!"*) — chỉ cần tải nốt 10 MB cuối là xong!',
      visibleNodes: ['player', 'cdn', 'disk'],
      highlight: ['player', 'cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: 'Range: bytes=90000000- (tới hết!)' },
        { from: 'cdn', to: 'player', type: 'response', label: '206 Partial (10 MB cuối ✓)' },
      ],
      metrics: { 'Cú pháp tải tiếp': 'bytes=90000000-', 'Tải lại 90 MB cũ?': 'Không cần ✓' },
    },
    {
      title: 'Cạm bẫy nguy hiểm: File trên Server vừa bị cập nhật đè bản mới lúc bạn mất mạng!',
      shortTitle: '6. If-Range',
      phase: 'problem',
      body: 'Hãy tưởng tượng: bạn tải xong 50% đầu của file `app.zip` (bản v1) rồi mất mạng. Đúng lúc đó admin tải đè `app.zip` (bản v2) lên cùng đường link! Nếu bạn ghép 50% đầu của v1 với 50% cuối của v2, file zip sẽ **hỏng hoàn toàn không giải nén được**! Để chống thảm họa này, Client gửi kèm header **`If-Range: "etag-v1"`**: nếu file chưa đổi thì server trả `206` phần còn lại; nếu file đã đổi sang v2 thì server tự động trả **`200 OK`** gửi lại nguyên vẹn bản mới!',
      callouts: [
        {
          kind: 'key',
          title: 'If-Range = Bảo hiểm chống hỏng file',
          text: 'Luôn kết hợp `Range` với `If-Range: "<ETag>"` (hoặc `Last-Modified`) để đảm bảo hai nửa file ghép lại luôn thuộc đúng cùng một phiên bản!',
        },
      ],
      visibleNodes: ['player', 'cdn'],
      highlight: ['cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: 'Range: bytes=50MB- + If-Range: "v1"' },
        { from: 'cdn', to: 'player', type: 'event', label: 'File đã lên v2 → Trả 200 OK tải mới!' },
      ],
      metrics: { 'Khớp ETag': '206 Partial Content', 'Khác ETag': '200 OK (Tải lại từ đầu)' },
    },
    {
      title: 'Kiểm tra biên: Nếu Client xin khoảng byte vượt quá kích thước file → `416`!',
      shortTitle: '7. Lỗi 416',
      phase: 'problem',
      body: 'Điều gì xảy ra nếu file `tailieu.pdf` chỉ dài đúng `1.000` bytes (từ byte 0 đến 999), nhưng một client lỗi lại đòi `Range: bytes=5000-6000`? Thay vì đọc tràn bộ nhớ hoặc văng lỗi `500`, Server chuẩn RFC 9110 phải trả về mã **`416 Range Not Satisfiable`** kèm header `Content-Range: bytes */1000` để báo cho Client biết kích thước thực của file!',
      visibleNodes: ['player', 'cdn'],
      highlight: ['cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: 'Range: bytes=5000-6000 (Quá cỡ!)' },
        { from: 'cdn', to: 'player', type: 'error', label: '416 Range Not Satisfiable (*/1000)' },
      ],
      metrics: { 'Mã lỗi biên': '416 Range Not Satisfiable', 'Header kèm theo': 'Content-Range: bytes */1000' },
    },
    {
      title: 'Ứng dụng 3: Tải đa luồng siêu tốc kiểu IDM (Internet Download Manager)',
      shortTitle: '8. Đa luồng',
      phase: 'solution',
      body: 'Vì sao IDM thường kéo băng thông nhanh hơn trình duyệt khi tải từ server giới hạn tốc độ mỗi kết nối? IDM hỏi trước dung lượng file (ví dụ 800 MB), chia thành **8 đoạn 100 MB** rồi mở **8 kết nối gửi `Range` tải song song 8 mảnh cùng lúc** (`0-99MB`, `100-199MB`, ..., `700-799MB`), xong hết mới ghép lại thành 1 file hoàn chỉnh trên ổ cứng!',
      callouts: [
        {
          kind: 'good',
          title: 'Tất cả phần mềm tăng tốc tải đều dựa trên HTTP 206',
          text: 'Từ IDM, trình tải game Steam, cho tới tính năng cập nhật phần mềm Windows Update và iOS OTA đều đứng trên vai giao thức Range Request!',
        },
      ],
      visibleNodes: ['player', 'cdn', 'disk'],
      highlight: ['player', 'cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: '8 luồng Range song song (0-99MB, 100-199MB...)' },
        { from: 'cdn', to: 'player', type: 'response', label: '8 luồng 206 Partial cùng lúc ⚡' },
      ],
      metrics: { 'Số luồng IDM': '8–16 luồng song song', 'Ghép file': 'Trên ổ cứng Client' },
    },
    {
      title: 'Hoàn tất Module 02: Bạn đã làm chủ trọn vẹn giao thức HTTP (9/9 bài)!',
      shortTitle: '9. Xong M2!',
      phase: 'recap',
      body: 'Chúc mừng bạn đã đi hết toàn bộ **9 bài của Module 02 — HTTP**: từ Request/Response, Methods, Status Codes, Headers, Cookie/Session, HTTPS/TLS 1.3, HTTP/1.1→2→3, URL/Percent-Encoding cho tới Range Requests `206`! Nền tảng Web Communication của bạn giờ đã cực kỳ vững chắc để bước sang Module 03.',
      callouts: [
        {
          kind: 'myth',
          title: 'Range Request vs YouTube HLS/DASH',
          text: 'File MP4 đơn giản dùng trực tiếp Range `206`; còn YouTube/Netflix tiến xa hơn bằng **HLS/DASH** — cắt video sẵn thành hàng nghìn file nhỏ 2–6 giây ở nhiều độ phân giải (360p → 4K) để tự đổi chất lượng theo tốc độ mạng!',
        },
      ],
      visibleNodes: ['player', 'cdn', 'disk'],
      highlight: ['player', 'cdn', 'disk'],
      packets: [{ from: 'cdn', to: 'player', type: 'response', label: 'Chúc mừng hoàn thành Module 02 (9/9) ✓' }],
      metrics: { 'Tiến độ Module 2': '9 / 9 bài ✓', 'Bước tiếp theo': 'Lab 2.9 Node.js Range' },
    },
  ],
  theory: {
    intro:
      '**HTTP Range Requests (RFC 9110 Section 14)** là một trong những viên ngọc thầm lặng của giao thức HTTP: ít được người mới học để ý khi mới làm CRUD API, nhưng lại là xương sống vận hành toàn bộ trải nghiệm xem phim, nghe nhạc, đọc tài liệu PDF hàng trăm trang trực tuyến và tải xuống các tệp tin hàng chục GB trên Internet.',
    beginnerAnalogy: {
      headline: 'Range Request giống như photo đúng "trang 500 đến trang 510" thay vì bắt bạn ôm cả cuốn từ điển 1.000 trang!',
      story:
        '- Bình thường (`200 OK`), hễ bạn hỏi mượn một cuốn từ điển dày 1.000 trang là thủ thư bắt bạn khuân trọn cả 1.000 trang về nhà.\n- Với **Range Request (`206 Partial Content`)**, thư viện treo sẵn biển *"Có nhận gửi lẻ từng trang"* (`Accept-Ranges: bytes`). Khi bạn chỉ cần tra mục ở giữa cuốn sách, bạn nhắn: *"Gửi giúp tôi đúng trang 500 đến trang 510 thôi!"* (`Range: bytes=500-510`).\n- Nếu bạn đang chép tay tới trang 900 thì mất điện, lúc có điện lại bạn chỉ cần xin tiếp *"Từ trang 901 đến hết cuốn nhé"* (`Range: bytes=901-`) — không phải làm lại từ trang 1!\n- Còn nếu trong lúc bạn mất điện, thư viện vừa thay cuốn từ điển đó bằng bản tái bản mới? Bạn kẹp kèm mã số phiên bản cũ (`If-Range: "ban-in-2025"`). Thủ thư soi thấy đã sang bản 2026 liền gửi thẳng cho bạn trọn cuốn bản mới (`200 OK`) để hai nửa trang sách ghép lại không bị lệch chương mục!',
      mapping: [
        {
          realLife: 'Biển báo thư viện "Có hỗ trợ gửi lẻ từng trang"',
          techConcept: '`Accept-Ranges: bytes`',
          meaning: 'Response header báo cho Client biết tài nguyên này hỗ trợ yêu cầu theo khoảng byte.',
        },
        {
          realLife: 'Phiếu xin "Gửi đúng trang 500 đến 510"',
          techConcept: '`Range: bytes=500-510`',
          meaning: 'Request header do Client gửi để chỉ định chính xác đoạn byte cần tải.',
        },
        {
          realLife: 'Gói tài liệu ghi rõ "11 trang (từ 500–510 trên tổng 1.000)"',
          techConcept: '`206 Partial Content` + `Content-Range`',
          meaning: 'Phản hồi chuẩn chứa đúng mảnh dữ liệu yêu cầu cùng kích thước tổng của file gốc.',
        },
        {
          realLife: 'Điều kiện "Chỉ gửi tiếp nếu sách chưa bị tái bản mới"',
          techConcept: '`If-Range` + `ETag` / `Last-Modified`',
          meaning: 'Ngăn chặn thảm họa ghép nửa đầu bản cũ với nửa sau bản mới gây hỏng file (Corrupted Download).',
        },
        {
          realLife: 'Lời từ chối "Cuốn sách chỉ có 1.000 trang, không có trang 5000!"',
          techConcept: '`416 Range Not Satisfiable`',
          meaning: 'Mã lỗi chuẩn khi khoảng byte Client xin vượt quá dung lượng thực của file.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Bộ công cụ HTTP Range Requests chuẩn RFC 9110',
        paragraphs: [
          'Để Client (trình duyệt, thẻ `<video>`, IDM, `curl.exe`) và Server phối hợp nhịp nhàng khi cắt đoạn một tệp tin, hai bên giao tiếp qua đúng 6 thành phần chuẩn sau:',
        ],
        table: {
          headers: ['Header / Status', 'Chiều truyền', 'Ví dụ chuẩn', 'Ý nghĩa kỹ thuật'],
          rows: [
            ['`Accept-Ranges`', 'Server → Client', '`Accept-Ranges: bytes`', 'Quảng bá hỗ trợ cắt đoạn theo đơn vị byte (hoặc `none` nếu không hỗ trợ)'],
            ['`Range`', 'Client → Server', '`Range: bytes=0-1023`', 'Chỉ định đoạn byte cần tải (khoảng đóng, đánh số từ `0`)'],
            ['`If-Range`', 'Client → Server', '`If-Range: "etag-v1"`', 'Chỉ trả `206` nếu file chưa thay đổi; nếu đã đổi thì tự trả `200 OK` full file'],
            ['`206 Partial Content`', 'Server → Client', '`HTTP/1.1 206 Partial Content`', 'Mã trạng thái xác nhận body chỉ chứa đúng đoạn byte được yêu cầu'],
            ['`Content-Range`', 'Server → Client', '`bytes 0-1023/1048576`', 'Báo rõ đang trả đoạn nào trên tổng kích thước bao nhiêu bytes'],
            ['`416 Range Not Satisfiable`', 'Server → Client', '`Content-Range: bytes */1000`', 'Báo khoảng yêu cầu vượt ngoài kích thước file hợp lệ'],
          ],
        },
      },
      {
        heading: '2. Toán học khoảng đóng `[start, end]` và 3 cú pháp `Range` phổ biến nhất',
        paragraphs: [
          'Sai lầm số 1 khi lập trình viên tự viết Range Server là nhầm lẫn công thức tính `Content-Length` (bị lệch 1 byte — lỗi *off-by-one*). Hãy nhớ chắc chắn: byte đầu tiên của file có chỉ số **`0`**, byte cuối cùng có chỉ số **`fileSize - 1`**, và khoảng `start-end` là **khoảng đóng** (tính cả 2 đầu mút):',
        ],
        bullets: [
          '**Khoảng cố định (`Range: bytes=0-99`):** Lấy từ byte `0` đến hết byte `99`. Tổng số byte gửi về là **`Content-Length = end - start + 1 = 99 - 0 + 1 = 100` bytes**!',
          '**Tải tiếp đến cuối file (`Range: bytes=500000-`):** Bỏ trống `end`, server tự hiểu `end = fileSize - 1` (rất hay dùng khi Resume Download).',
          '**Lấy N byte cuối cùng (`Range: bytes=-1024`):** Dấu gạch nối đứng trước nghĩa là lấy **1.024 byte cuối cùng** của file (ví dụ đọc phần bảng mục lục/metadata nằm ở đuôi file MP4 hoặc file ZIP mà không cần tải phần đầu!).',
        ],
        code: {
          language: 'http',
          caption: 'Trao đổi gói tin HTTP Range 206 thực tế khi tua video (File tổng 10.485.760 bytes)',
          content: `# 1. Client gửi yêu cầu xin đúng 1 MB đầu tiên (từ byte 0 đến 1.048.575)
GET /courses/bai-2-9.mp4 HTTP/1.1
Host: cdn.shop.vn
Range: bytes=0-1048575
If-Range: "v1-9f8e7d6c"

# 2. Server xác nhận ETag khớp và trả 206 Partial Content (đúng 1.048.576 bytes)
HTTP/1.1 206 Partial Content
Accept-Ranges: bytes
ETag: "v1-9f8e7d6c"
Content-Type: video/mp4
Content-Range: bytes 0-1048575/10485760
Content-Length: 1048576

<1.048.576 bytes dữ liệu nhị phân của đoạn video...>`,
        },
      },
      {
        heading: '3. Phân biệt `Range Requests (206)` · `Transfer-Encoding: chunked` · `Content-Disposition`',
        paragraphs: [
          'Ba cơ chế này đều liên quan đến việc truyền tải tệp và dữ liệu lớn qua HTTP, nên trong phỏng vấn rất hay bị hỏi so sánh trực diện:',
        ],
        bullets: [
          '**`HTTP Range Requests (206)`:** **Client chủ động xin 1 đoạn cụ thể** của một tài nguyên **đã biết trước tổng kích thước** (`Content-Length`). Dùng cho tua video, đọc PDF lớn, tải tiếp (Resume) và tải song song kiểu IDM.',
          '**`Transfer-Encoding: chunked` (trong HTTP/1.1; HTTP/2 & HTTP/3 hỗ trợ streaming tự nhiên qua `DATA` frames):** **Server chủ động nhỏ giọt từng khúc dữ liệu** ngay khi sinh ra, dùng khi **chưa biết trước tổng kích thước** (ví dụ: xuất file CSV 1 triệu dòng trực tiếp từ Database, hay câu trả lời từng chữ của ChatGPT/AI). Khi dùng `chunked`, Server không gửi header `Content-Length` mà kết thúc bằng một chunk độ dài `0`.',
          '**`Content-Disposition`:** Điều khiển hành vi hiển thị của trình duyệt khi nhận file. Mặc định là `inline` (cố mở ảnh/PDF ngay trên tab trình duyệt); còn đặt **`Content-Disposition: attachment; filename="hoa-don-2026.pdf"`** sẽ ép trình duyệt bật hộp thoại tải file xuống ổ cứng với đúng tên mong muốn! (Với tên file tiếng Việt có dấu, dùng thêm chuẩn RFC 5987: `filename*=UTF-8\'\'hoa-don-thang-12.pdf`).',
        ],
      },
      {
        heading: '4. Cách viết Backend Node.js phục vụ Range Streaming chuẩn Production (không sập RAM)',
        paragraphs: [
          'Lỗi kinh điển của lập trình viên mới là gọi `fs.readFileSync("video.mp4")` rồi cắt buffer `.subarray(start, end + 1)`. Với file 500 MB, chỉ cần 4 người dùng bấm xem cùng lúc là tiến trình Node.js ngốn trọn 2 GB RAM và chết ngay với lỗi `JavaScript heap out of memory`!',
          'Giải pháp chuẩn kỹ thuật là kết hợp **`fs.stat()`** (chỉ đọc kích thước metadata trên ổ cứng — tốn 0 MB RAM) với **`fs.createReadStream(filePath, { start, end })`** để đọc và đẩy từng mảnh nhỏ (64 KB) trực tiếp ra socket HTTP:',
        ],
        code: {
          language: 'javascript',
          caption: 'Đoạn xử lý HTTP Range chuẩn bằng Stream trong Node.js (tốn chỉ vài chục KB RAM mỗi người xem!)',
          content: `import fs from 'node:fs';

function handleRangeRequest(req, res, filePath) {
  const { size: fileSize } = fs.statSync(filePath);
  const range = req.headers.range;

  if (!range) {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
    });
    return fs.createReadStream(filePath).pipe(res);
  }

  const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
  const start = Number.parseInt(startStr, 10);
  const end = endStr ? Math.min(Number.parseInt(endStr, 10), fileSize - 1) : fileSize - 1;

  if (Number.isNaN(start) || start >= fileSize || start > end) {
    res.writeHead(416, { 'Content-Range': 'bytes */' + fileSize });
    return res.end();
  }

  res.writeHead(206, {
    'Content-Range': 'bytes ' + start + '-' + end + '/' + fileSize,
    'Accept-Ranges': 'bytes',
    'Content-Length': end - start + 1,
    'Content-Type': 'video/mp4',
  });
  fs.createReadStream(filePath, { start, end }).pipe(res);
}`,
        },
      },
      {
        heading: '5. Kiến trúc thực tế quy mô lớn: Đẩy Media lên Object Storage + CDN',
        paragraphs: [
          'Hiểu cách viết `handleRangeRequest` bằng Node.js giúp bạn làm chủ bản chất giao thức (và cực hữu ích khi phục vụ file riêng tư cần kiểm tra quyền truy cập ở quy mô vừa). Nhưng ở hệ thống production phục vụ hàng chục nghìn người dùng xem video hay tải file đồng thời, bạn **không nên để App Server (Node.js/Java/Python) trực tiếp bơm hàng TB băng thông**.',
          'Mô hình chuẩn công nghiệp là lưu tệp tĩnh trên **Object Storage** (AWS S3, Cloudflare R2, Google Cloud Storage) và phân phối qua **CDN** (Cloudflare, CloudFront). Cả Object Storage lẫn CDN đều hỗ trợ sẵn chuẩn `HTTP Range 206`, `If-Range`, cache từng mảnh file (Range Caching) ngay tại máy chủ biên ở Việt Nam — còn Backend của bạn chỉ làm đúng 1 việc siêu nhẹ là xác thực người dùng rồi cấp **Presigned URL** (hoặc Signed Cookie) có hạn dùng ngắn!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Hỏng file hoàn toàn (Corrupted Download) khi file trên Server bị thay mới giữa lúc tải tiếp',
        scenario:
          'Người dùng tải xong 50% đầu của `installer.zip` (v1) thì mất mạng; đúng lúc đó team dev đẩy `installer.zip` (v2) đè lên cùng đường dẫn URL; khách có mạng lại bấm Resume tải 50% sau.',
        impact:
          '50% đầu của v1 ghép với 50% cuối của v2 tạo ra một file rác sai checksum hoàn toàn, mở ra báo lỗi hỏng tệp (Corrupt Archive)!',
        mitigation:
          'Server phải luôn trả kèm `ETag` ổn định và hỗ trợ header `If-Range`. Tốt hơn nữa, với các bản phát hành phần mềm/asset tĩnh, hãy gắn phiên bản vào tên file (`installer-v2.1.0.zip`) để URL bất biến (Immutable)!',
      },
      {
        title: 'Bật nén Gzip/Brotli lên file hỗ trợ Range làm lệch vị trí byte và vỡ video!',
        scenario:
          'Cấu hình Nginx/Express nén Gzip bừa bãi cho cả endpoint tải file hỗ trợ `Range`.',
        impact:
          'Vị trí byte trước khi nén và sau khi nén Gzip khác nhau hoàn toàn! Khi Client xin `bytes=1000-1999`, server lại cắt trên file gốc rồi mới nén (hoặc ngược lại) làm sai lệch `Content-Length` và làm trình phát video/PDF bị lỗi.',
        mitigation:
          'Không bao giờ nén Gzip/Brotli các định dạng media đã nén sẵn (`MP4`, `MP3`, `JPG`, `ZIP`, `PDF`). Với file văn bản hỗ trợ Range, gửi `Content-Encoding: identity` (không nén) hoặc tắt Range khi nén động.',
      },
      {
        title: 'Trình duyệt Safari trên iPhone/macOS TỪ CHỐI phát thẻ `<video>` nếu server chỉ trả `200 OK`!',
        scenario:
          'Backend trả về file MP4 bằng `200 OK` bình thường (không hỗ trợ `Range`). Dev test trên Chrome máy tính thấy vẫn chạy được, nhưng khi bàn giao cho khách hàng dùng iPhone Safari thì màn hình video đen xì!',
        impact:
          'Safari/iOS luôn gửi trước một yêu cầu thăm dò `Range: bytes=0-1` (chỉ xin 2 byte đầu!). Nếu Server phớt lờ và trả `200 OK` thay vì `206 Partial Content`, Safari lập tức hủy không chịu phát video.',
        mitigation:
          'Mọi endpoint phát audio/video đều BẮT BUỘC hỗ trợ đầy đủ `Accept-Ranges: bytes` và `206 Partial Content` (và kiểm tra ngay bằng `curl.exe -r 0-1 -I <url>`!).',
      },
      {
        title: 'Yêu cầu khoảng byte vượt biên gây lỗi `500 Internal Server Error` hoặc đọc vô hạn',
        scenario:
          'Client gửi `Range: bytes=99999999-100000000` cho file chỉ dài `1.000` bytes, hoặc gửi chuỗi độc hại như `Range: bytes=0-1, 0-2, 0-3...` (tấn công Multipart Range DoS — từng gọi là Apache Killer CVE-2011-3192).',
        impact:
          'Server tự viết thiếu kiểm tra biên sẽ ném exception văng `500` hoặc bị cạn kiệt CPU/RAM nếu cố gắng xử lý hàng nghìn khoảng byte chồng chéo trong cùng 1 request.',
        mitigation:
          'Luôn kiểm tra `start < 0 || start >= fileSize || start > end` để trả chuẩn `416 Range Not Satisfiable` kèm `Content-Range: bytes */<size>`, và giới hạn chỉ hỗ trợ single-range (hoặc tối đa vài range nhỏ).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phục vụ tải hoặc phát file video 500 MB trong Node.js / Java',
        junior:
          'Dùng `fs.readFileSync("video.mp4")` đọc nguyên 500 MB vào RAM rồi gửi `200 OK` → vài người xem cùng lúc là server tràn RAM chết ngay và iPhone Safari không phát được!',
        senior:
          'Dùng **Stream (`fs.createReadStream(path, { start, end })`)** kết hợp **HTTP Range `206`** (và trên production lưu lên S3/R2 + phát qua CDN kèm Presigned URL).',
      },
      {
        topic: 'Tính toán `Content-Length` cho `Range: bytes=0-99`',
        junior: 'Lấy `end - start = 99 - 0 = 99` → thiếu mất 1 byte cuối khiến trình duyệt chờ treo hoặc báo lỗi kết nối bị cắt sớm!',
        senior: 'Nhớ chắc công thức khoảng đóng: **`Content-Length = end - start + 1 = 100`**, và `Content-Range: bytes 0-99/<fileSize>`.',
      },
      {
        topic: 'Tải file nặng 2 GB qua mạng chập chờn khi vận hành server',
        junior: 'Tải lại từ đầu nhiều lần mỗi khi mạng đứt giữa chừng, tốn cả tiếng đồng hồ.',
        senior: 'Dùng `curl.exe -C - -O <url>` để tự động kích hoạt HTTP Range Resume nối tiếp chính xác từ byte bị đứt!',
      },
      {
        topic: 'Thiết kế tính năng xuất file Excel/CSV 500.000 dòng từ Database',
        junior: 'Gom hết 500.000 dòng vào 1 mảng khổng lồ trong RAM rồi mới gửi `200 OK` (khiến server hết RAM và khách đợi 45 giây bị timeout!).',
        senior:
          'Dùng **Streaming (`Transfer-Encoding: chunked` / HTTP/2 stream)** kết hợp `Content-Disposition: attachment` để vừa truy vấn cursor DB vừa đẩy từng khúc về cho trình duyệt tải ngay lập tức ở giây thứ 1!',
      },
    ],
    myths: [
      {
        myth: 'YouTube và Netflix chỉ đặt một file MP4 khổng lồ lên server rồi dùng Range Request để phát video.',
        truth:
          'Range Request dùng rất tốt cho video MP4 đơn giản, podcast và tải file lớn; còn YouTube/Netflix dùng giao thức **Adaptive Bitrate Streaming (HLS / MPEG-DASH)** — cắt sẵn video thành hàng nghìn đoạn 2–6 giây ở nhiều mức chất lượng (360p, 720p, 1080p, 4K) để tự động hạ/tăng nét theo tốc độ mạng thực tế!',
      },
      {
        myth: 'Trong `Range: bytes=0-99`, tổng số byte server trả về là 99 bytes.',
        truth:
          'Sai! Khoảng byte trong HTTP Range là khoảng đóng `[start, end]` đánh chỉ số từ `0`. Đếm từ 0 đến 99 có đúng **100 bytes** (`end - start + 1`).',
      },
      {
        myth: 'Nếu Server không hỗ trợ Range Request thì khi Client gửi header `Range`, Server sẽ tự báo lỗi `400 Bad Request`.',
        truth:
          'Không! Theo RFC 9110, nếu Server không hỗ trợ Range, nó được phép **bỏ qua header `Range`** và trả về toàn bộ file với mã **`200 OK`** bình thường (nên Client luôn kiểm tra status là `206` hay `200` trước khi ghép file!).',
      },
      {
        myth: 'Trình duyệt chỉ dùng Range Request cho video và tải file zip.',
        truth:
          'Trình duyệt còn dùng Range Request cho **trình xem PDF trực tuyến (Linearized / Fast Web View PDF)**: khi bạn mở cuốn sách PDF 500 trang nặng 100 MB trên Chrome, Chrome chỉ tải trang 1 và nhảy tới trang 350 ngay lập tức bằng các request `206 Partial Content` mà không cần chờ tải xong 99 MB ở giữa!',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 14 — HTTP Range Requests', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-range-requests' },
      { label: 'MDN — HTTP range requests (206 & 416)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Range_requests' },
      { label: 'MDN — Content-Disposition Header', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Disposition' },
      { label: 'Node.js Docs — fs.createReadStream(path, { start, end })', url: 'https://nodejs.org/api/fs.html#fscreatereadstreampath-options' },
    ],
  },
  realWorld: [
    {
      app: 'Internet Download Manager (IDM) & Trình tải game Steam (80 GB)',
      tag: '206 đa luồng & Resume',
      title: 'Vì sao IDM tải nhanh gấp nhiều lần trình duyệt và Steam tắt máy hôm nay mai tải tiếp được?',
      story:
        'Khi bạn dán link tải bộ cài 4 GB vào IDM, bước đầu tiên IDM gửi `HEAD` kiểm tra `Accept-Ranges: bytes` và `Content-Length`. Ngay khi thấy server hỗ trợ, IDM chia 4 GB thành **8 mảnh 500 MB** rồi mở 8 luồng `Range` tải song song 8 mảnh cùng lúc (vượt qua giới hạn băng thông từng kết nối TCP của nhiều server tải file). Nếu mất điện ở 73%, Steam và IDM chỉ cần gửi `Range: bytes=<vị-trí-đã-lưu>-` kèm `If-Range` để nối tiếp ngay lập tức!',
      takeaway: 'Mọi công cụ tải nhanh, cập nhật game và tải lại sau đứt mạng đều đứng trên nền tảng HTTP `Range` + `206 Partial Content`.',
    },
    {
      app: 'Phát video trên Safari iPhone / iPad (iOS)',
      tag: 'Bài học Production đắt giá',
      title: 'Lỗi "trên máy Windows chạy ngon, lên iPhone sếp màn hình đen xì" chỉ vì thiếu 206!',
      story:
        'Rất nhiều đội dev web tại Việt Nam khi xây hệ thống học trực tuyến (LMS) tự viết API trả video MP4 qua `res.sendFile` hoặc proxy trung gian bị tắt mất `Accept-Ranges`. Test trên Chrome Windows thấy video vẫn chạy bình thường (vì Chrome chấp nhận fallback `200 OK`), nhưng ngay ngày ra mắt, toàn bộ học viên dùng **iPhone/iPad Safari** không bấm phát được video! Nguyên nhân: iOS AVPlayer luôn gửi thử `Range: bytes=0-1` trước — nếu server không trả đúng `206 Partial Content` + `Content-Range`, iOS lập tức từ chối phát!',
      takeaway: 'Luôn kiểm tra `curl.exe -r 0-1 -I <video-url>` đảm bảo trả về `206 Partial Content` trước khi phát hành tính năng audio/video!',
    },
    {
      app: 'Đọc sách PDF 500 trang trực tuyến trên Chrome / Google Drive',
      tag: 'Fast Web View PDF',
      title: 'Mở tài liệu PDF 100 MB và nhảy thẳng sang trang 420 trong chưa đầy 1 giây',
      story:
        'Với các tệp PDF chuẩn hóa ("Linearized PDF"), phần bảng chỉ mục trang nằm ngay đầu file. Khi bạn mở link PDF trên Chrome, trình duyệt chỉ tải vài trăm KB đầu tiên để hiện trang 1 ngay lập tức. Lúc bạn cuộn vọt xuống trang 420, Chrome tra chỉ mục xem trang 420 nằm ở khoảng byte nào rồi bắn ngay một yêu cầu `Range: bytes=78400000-78650000` lấy đúng 250 KB của trang đó bằng mã `206`!',
      takeaway: 'HTTP Range Request không chỉ dành cho video mà còn tăng tốc ngoạn mục trải nghiệm đọc tài liệu nặng trên web.',
    },
  ],
  lab: {
    summary:
      'Tự tay gửi Range Request bằng `curl.exe -r 0-99` để soi phản hồi `206 Partial Content` và thử lỗi biên `416` trên Windows PowerShell, sau đó chạy bộ kiểm tra tự động của **Lab 2.9 (`labs/m2-09-range-download`)** để trải nghiệm Node.js Range Streaming Server thực thụ!',
    tools: ['Windows PowerShell', 'curl.exe', 'Node.js'],
    folderPath: 'labs/m2-09-range-download',
    steps: [
      {
        title: 'Bước 1: Kiểm tra Server có hỗ trợ cắt đoạn (Accept-Ranges: bytes) bằng HEAD',
        instruction:
          'Mở Windows PowerShell và chạy `curl.exe -I` (gửi phương thức `HEAD`) tới một tài nguyên tĩnh để kiểm tra header `accept-ranges` và tổng dung lượng `content-length`.',
        command: 'curl.exe -s -I https://example.com',
        expectedOutput: `HTTP/2 200
accept-ranges: bytes
content-type: text/html; charset=UTF-8
etag: "84238dfc8092e5d9c0dac8ef93371a07:1736799080.121134"
content-length: 1256`,
        tip: 'Thấy dòng `accept-ranges: bytes` là biết ngay server này hỗ trợ Range Request!',
      },
      {
        title: 'Bước 2: Gửi Range Request xin đúng 100 bytes đầu tiên (0-99) để nhận mã 206',
        instruction:
          'Dùng cờ `-r 0-99` của `curl.exe` (tự động gắn header `Range: bytes=0-99`) và quan sát mã phản hồi `206 Partial Content`, `content-range` và `content-length: 100`.',
        command: 'curl.exe -v -r 0-99 https://example.com',
        expectedOutput: `> GET / HTTP/2
> Host: example.com
> Range: bytes=0-99
< HTTP/2 206
< content-range: bytes 0-99/1256
< content-length: 100
<!doctype html>
<html>
<head>
    <title>Example Domain</title>`,
        tip: 'Kiểm chứng toán học: `0-99` trả về đúng `content-length: 100` (vì `99 - 0 + 1 = 100`)!',
      },
      {
        title: 'Bước 3: Thử cố tình xin vượt quá dung lượng file để thấy mã lỗi 416',
        instruction:
          'Trang `example.com` chỉ dài khoảng ~1.256 bytes. Hãy thử xin từ byte `999999` trở đi để tận mắt thấy server trả mã `416 Range Not Satisfiable` kèm `content-range: bytes */1256`.',
        command: 'curl.exe -s -I -r 999999-1000099 https://example.com',
        expectedOutput: `HTTP/2 416
content-range: bytes */1256`,
        tip: 'Server chuẩn RFC 9110 trả `416` kèm `bytes */<tổng-size>` thay vì văng lỗi `500`!',
      },
      {
        title: 'Bước 4: Thử lệnh tải tiếp tự động (Resume Download) của curl.exe -C -',
        instruction:
          'Khi tải file lớn bị ngắt giữa chừng trên Windows, cờ `-C -` bảo `curl.exe` tự đo kích thước file đang tải dở trên ổ cứng và gửi đúng header `Range: bytes=<size>-` để tải nối tiếp phần còn lại.',
        command: 'curl.exe -v -C - -o demo-index.html https://example.com',
        expectedOutput: `* Resuming transfer from byte position 100
> GET / HTTP/2
> Range: bytes=100-
< HTTP/2 206
< content-range: bytes 100-1255/1256
< content-length: 1156`,
        tip: 'Bạn có thể xóa file tạm bằng lệnh `Remove-Item demo-index.html` sau khi thử nghiệm xong.',
      },
      {
        title: 'Bước 5: Chạy kiểm tra tự động Lab 2.9 (Node.js Range Streaming Server) trên máy thật',
        instruction:
          'Mở Windows PowerShell tại thư mục `C:\\Projects\\web-communication-course\\labs` và chạy script kiểm thử tự động của bài Lab 2.9 để xác minh đủ 3 kịch bản: tải thường `200`, tải từng đoạn `206` và lỗi biên `416`.',
        command: 'node m2-09-range-download\\solution\\verify.mjs',
        expectedOutput: `PASS: 200 OK full download with Accept-Ranges: bytes
PASS: 206 Partial Content for Range: bytes=0-99 (Content-Length: 100)
PASS: 416 Range Not Satisfiable for out-of-bounds range
All Lab 2.9 checks passed!`,
        tip: 'Mở xem mã nguồn trong `labs/m2-09-range-download` để thấy cách dùng `fs.createReadStream(path, { start, end })` thực tế!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong `Range: bytes=0-99`, tổng số byte trả về (`Content-Length`) lại là **100** chứ không phải 99?',
      'Header `If-Range` kết hợp với `ETag` giải quyết chính xác nguy cơ nào khi người dùng bấm Resume tải tiếp một file bị ngắt giữa chừng?',
      'Tại sao khi viết Node.js server phục vụ video MP4, dùng `fs.readFileSync()` là thảm họa trên production so với `fs.createReadStream(path, { start, end })`?',
      'Sự khác biệt bản chất giữa `HTTP Range Requests (206)` và `Transfer-Encoding: chunked` là gì — khi nào dùng cái nào?',
    ],
  },
  quiz: [
    {
      id: 'm2-09-q1',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP chuẩn khi Server trả về một đoạn dữ liệu theo yêu cầu `Range` là gì?',
      options: ['304 Not Modified', '204 No Content', '206 Partial Content', '416 Range Not Satisfiable'],
      correctIndex: 2,
      explanation:
        '`206 Partial Content` xác nhận phản hồi chỉ chứa một khoảng byte cụ thể của tài nguyên gốc (đi kèm header `Content-Range`).',
    },
    {
      id: 'm2-09-q2',
      kind: 'single',
      prompt: 'Nếu Client gửi `Range: bytes=0-99` cho một file 10 MB, Server cần trả về chính xác bao nhiêu byte trong `Content-Length`?',
      options: [
        '99 bytes đầu tiên của tệp',
        '100 bytes đầu tiên',
        '101 bytes do cộng thêm byte kết thúc',
        'Toàn bộ 10 MB của tệp gốc',
      ],
      correctIndex: 1,
      explanation:
        'Khoảng byte trong HTTP Range đánh chỉ số từ `0` và là khoảng đóng `[start, end]` (inclusive), nên `Content-Length = end - start + 1 = 99 - 0 + 1 = 100` bytes.',
    },
    {
      id: 'm2-09-q3',
      kind: 'incident',
      context:
        'Một server Node.js phục vụ phát video bài giảng 200 MB dùng `fs.readFileSync()` để đọc file rồi gửi ra HTTP. Chỉ cần 15 học viên mở xem cùng lúc là server lập tức văng lỗi `JavaScript heap out of memory` rồi sập!',
      prompt: 'Cách khắc phục đúng kỹ thuật nhất ở cả ngắn hạn lẫn production là gì?',
      options: [
        'Tăng giới hạn bộ nhớ V8 qua `--max-old-space-size` và nâng cấp thêm 128 GB RAM cho máy chủ Node.js',
        'Đọc từng đoạn qua `fs.createReadStream` kèm HTTP Range `206`, và trên production đẩy qua CDN',
        'Bật nén `Content-Encoding: gzip` trực tiếp lên tệp video MP4 trước khi đọc để giảm dung lượng RAM',
        'Chuyển phương thức tải video từ `GET` sang `POST` kèm `Transfer-Encoding: chunked` trong Body',
      ],
      correctIndex: 1,
      explanation:
        'Streaming từng khúc nhỏ bằng `fs.createReadStream` chỉ tốn vài chục KB RAM cho mỗi người xem thay vì nạp nguyên 200 MB vào bộ nhớ; trên production đẩy file sang S3/R2 + CDN giúp giải phóng hoàn toàn App Server.',
    },
    {
      id: 'm2-09-q4',
      kind: 'single',
      prompt: 'Header nào yêu cầu trình duyệt bật hộp thoại tải file xuống ổ cứng với tên cụ thể thay vì cố hiển thị trực tiếp trong tab?',
      options: [
        'Content-Disposition: attachment; filename="report.pdf"',
        'Content-Type: application/octet-stream; filename="report.pdf"',
        'Content-Transfer-Encoding: binary; download="report.pdf"',
        'X-Download-Options: attachment; target-name="report.pdf"',
      ],
      correctIndex: 0,
      explanation:
        '`Content-Disposition: attachment; filename="..."` hướng dẫn trình duyệt lưu phản hồi thành tệp tải xuống thay vì mở trực tiếp (`inline`).',
    },
    {
      id: 'm2-09-q5',
      kind: 'single',
      prompt: 'Khi Client đòi `Range: bytes=5000-6000` cho một file chỉ dài đúng `1.000` bytes, Server chuẩn RFC 9110 phải trả mã nào?',
      options: ['415 Unsupported Media Type', '416 Range Not Satisfiable', '500 Internal Server Error', '413 Content Too Large'],
      correctIndex: 1,
      explanation:
        '`416 Range Not Satisfiable` (kèm `Content-Range: bytes */1000`) thông báo khoảng byte yêu cầu nằm ngoài kích thước thực của file.',
    },
    {
      id: 'm2-09-q6',
      kind: 'incident',
      context:
        'Khách hàng tải được 50% bộ cài `app-setup.zip` thì mất mạng; đúng lúc đó kỹ sư phát hành bản mới ghi đè lên đúng URL `app-setup.zip`. Khi khách có mạng lại và bấm tải tiếp (Resume), tải xong 100% nhưng file giải nén báo lỗi hỏng toàn tập!',
      prompt: 'Cơ chế HTTP chuẩn nào ngăn chặn triệt để lỗi ghép nhầm 2 phiên bản file này?',
      options: [
        'Gửi kèm header `If-None-Match` để server trả về mã `304 Not Modified` và bỏ qua phần dữ liệu thay đổi',
        'Gửi `If-Range` kèm `ETag` để server tự trả `200 OK` tải lại toàn bộ nếu tệp đã đổi phiên bản',
        'Đổi giá trị header `Accept-Ranges: bytes` sang `Accept-Ranges: strict` để khóa phiên bản trong lúc tải',
        'Tăng giá trị `Content-Length` lên gấp đôi dung lượng gốc để bộ giải nén tự phát hiện phần byte bị sai',
      ],
      correctIndex: 1,
      explanation:
        '`If-Range` là điều kiện an toàn dành riêng cho Range Request: chỉ trả `206` khi ETag/Last-Modified khớp 100%, còn nếu file đã thay đổi sẽ tự động gửi lại trọn vẹn bản mới với mã `200 OK` để tránh hỏng file.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt chính xác `HTTP Range Requests (206)` và `Transfer-Encoding: chunked` — mỗi cơ chế dùng cho bài toán nào?',
      answer:
        '`Range Requests (206)` là cơ chế **Client chủ động xin một đoạn byte cụ thể** của tệp tĩnh **đã biết trước tổng kích thước** (`Content-Length`) — dùng để tua video, đọc PDF lớn, tải tiếp sau đứt mạng (Resume) và tải đa luồng kiểu IDM. Ngược lại, `Transfer-Encoding: chunked` là cơ chế **Server chủ động đẩy nhỏ giọt từng khúc** khi dữ liệu được sinh ra theo thời gian thực và **chưa biết trước tổng dung lượng** (ví dụ: xuất CSV hàng triệu dòng từ DB, phản hồi streaming của AI).',
    },
    {
      question: 'Tại sao video MP4 trên website của bạn chạy tốt trên Chrome máy tính nhưng lại màn hình đen không phát được trên Safari iPhone/iOS?',
      answer:
        'Safari trên iOS/macOS bắt buộc máy chủ phát media phải hỗ trợ **HTTP Range Requests**: trước khi tải video, Safari gửi một yêu cầu thăm dò `Range: bytes=0-1` (xin đúng 2 byte đầu). Nếu máy chủ phớt lờ header `Range` và trả về `200 OK` toàn bộ file thay vì `206 Partial Content` kèm `Content-Range: bytes 0-1/<total>`, Safari sẽ hủy không phát video. Khắc phục bằng cách đảm bảo server/CDN hỗ trợ đầy đủ `Accept-Ranges: bytes` và `206`.',
    },
    {
      question: 'Khi nào bạn nên dùng `Range: bytes=-1024` (suffix range) trong thực tế kỹ thuật?',
      answer:
        'Cú pháp `Range: bytes=-N` yêu cầu lấy **N byte cuối cùng** của tệp mà không cần biết trước kích thước tổng. Trong thực tế nó rất hữu ích để đọc metadata/bảng mục lục nằm ở cuối tệp (như cấu trúc Central Directory của file `.zip`, atom `moov` ở đuôi file `.mp4`, hoặc đọc 4 KB dòng log mới nhất ở cuối một file log nhiều GB) chỉ trong đúng 1 HTTP request siêu nhẹ!',
    },
  ],
  deliverable: {
    title: 'Tính toán chính xác bộ Response Headers cho một yêu cầu HTTP Range Request',
    brief:
      'Một tệp tài liệu `tai-lieu.pdf` trên server nặng chính xác **1.000.000 bytes** và có `ETag: "pdf-v3"`. Client gửi yêu cầu kèm hai header: `Range: bytes=1000-1999` và `If-Range: "pdf-v3"`. Hãy viết chính xác 5 dòng phản hồi chuẩn từ Server:\n1) Status Line\n2) Header quảng bá hỗ trợ cắt đoạn\n3) Header `Content-Range`\n4) Header `Content-Length` (ghi rõ công thức tính)\n5) Header `Content-Disposition` để ép trình duyệt tải về ổ cứng với tên `tai-lieu.pdf`.',
    rubric: [
      '25% Đúng Status Line `HTTP/1.1 206 Partial Content` (vì `If-Range` khớp `ETag`)',
      '25% Đúng `Content-Range: bytes 1000-1999/1000000` và `Accept-Ranges: bytes`',
      '25% Tính chính xác `Content-Length: 1000` (giải thích đúng `1999 - 1000 + 1 = 1000`)',
      '25% Đúng cú pháp `Content-Disposition: attachment; filename="tai-lieu.pdf"`',
    ],
    sampleSolution:
      '- **1) Status Line:** `HTTP/1.1 206 Partial Content` *(do `If-Range: "pdf-v3"` khớp hoàn toàn với phiên bản `ETag` hiện tại trên server; nếu file đã đổi sang `"pdf-v4"`, server phải bỏ qua `Range` và trả `HTTP/1.1 200 OK` cùng toàn bộ `1.000.000` bytes mới để tránh ghép hỏng file!).*\n- **2) Quảng bá hỗ trợ cắt đoạn:** `Accept-Ranges: bytes`\n- **3) Khoảng byte trả về:** `Content-Range: bytes 1000-1999/1000000`\n- **4) Độ dài đoạn dữ liệu:** `Content-Length: 1000` *(công thức khoảng đóng `[start, end]`: `1999 - 1000 + 1 = 1000` bytes; tuyệt đối không bật nén Gzip lên phản hồi `206` để tránh lệch tọa độ byte!)*\n- **5) Ép tải về máy & giữ tên chuẩn:** `Content-Disposition: attachment; filename="tai-lieu.pdf"` kết hợp `ETag: "pdf-v3"` và `X-Content-Type-Options: nosniff`.\n- **6) Lưu ý triển khai Server:** Đọc đúng khoảng byte bằng `fs.createReadStream("tai-lieu.pdf", { start: 1000, end: 1999 })` (tốn vài chục KB RAM), tuyệt đối không dùng `fs.readFileSync()` gây OOM; nếu client gửi vượt biên (`start >= 1000000`), trả `HTTP/1.1 416 Range Not Satisfiable` kèm `Content-Range: bytes */1000000`.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu hệ thống cần tính năng cho phép quản trị viên xuất báo cáo 500.000 đơn hàng ra file CSV ngay khi bấm nút, bạn chọn `Range Request (206)` hay `Streaming (chunked)` kết hợp `Content-Disposition`, và thiết kế ra sao để server không bị Out-of-Memory?',
      expectedPoints:
        'Phải dùng **Streaming (`Transfer-Encoding: chunked` trên HTTP/1.1 hoặc HTTP/2 stream)** kết hợp `Content-Disposition: attachment; filename="orders.csv"`, KHÔNG dùng `Range Request` vì lúc bắt đầu xuất ta chưa hề biết trước tổng `Content-Length`! Backend dùng database cursor/stream đọc từng lô 1.000 dòng, chuyển sang CSV rồi pipe thẳng ra HTTP Response — RAM luôn giữ ở mức vài MB và trình duyệt bắt đầu tải xuống ngay ở giây đầu tiên. Nếu báo cáo quá lớn (> 2 phút), chuyển sang chạy Async Background Job sinh file lên S3 rồi gửi link tải (lúc đó tải từ S3 mới dùng được `Range 206`!).',
    },
    {
      role: 'Security Lead',
      question:
        'Khi một endpoint phục vụ tải file có hỗ trợ `Range` hoặc đặt tên file động vào `Content-Disposition: attachment; filename="<userInput>"`, hai rủi ro bảo mật nào có thể phát sinh và cách phòng tránh là gì?',
      expectedPoints:
        '(1) **Multipart Range DoS (như lỗ hổng Apache Killer):** Kẻ tấn công gửi hàng trăm khoảng byte chồng chéo trong 1 header `Range: bytes=0-1,0-2,...` làm cạn kiệt CPU/băng thông → khắc phục bằng cách chỉ hỗ trợ single-range hoặc giới hạn nghiêm ngặt số khoảng tối đa và kích thước. (2) **Header Injection / Filename Spoofing trong `Content-Disposition`:** Nếu lấy thẳng tên file người dùng nhập không làm sạch ký tự xuống dòng `\\r\\n` hay dấu ngoặc kép `"`, kẻ xấu có thể chèn header giả hoặc lừa đuôi file thực thi → luôn lọc bỏ ký tự điều khiển, loại bỏ ký tự đặc biệt và chuẩn hóa tên file (RFC 5987) trước khi đưa vào header.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Nếu 100.000 người cùng xem một video khóa học MP4 trên ứng dụng của bạn, tại sao bạn KHÔNG NÊN để Node.js tự phục vụ Range Request trực tiếp từ ổ cứng VPS, và kiến trúc đúng chuẩn production là gì?',
      expectedPoints:
        'Phục vụ media cho 100.000 người tiêu thụ cực lớn băng thông outbound (hàng trăm Gbps) và I/O ổ cứng, làm nghẽn hoàn toàn VPS và đội chi phí băng thông lên rất cao. Chuẩn production là lưu file lên **Object Storage** (AWS S3 / Cloudflare R2) và phát qua **CDN** (Cloudflare / CloudFront) có hỗ trợ **Range Caching** ngay tại các PoP ở Việt Nam — Origin chỉ bị gọi đúng 1 lần cho mỗi đoạn file, còn 99,9% lưu lượng được CDN gánh trọn với độ trễ cực thấp!',
    },
  ],
};
