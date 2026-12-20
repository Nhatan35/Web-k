import type { Lesson } from '../../types';

export const m2_09_range_requests: Lesson = {
  slug: 'm2-09-range-requests',
  module: 2,
  order: 9,
  code: '2.9',
  title: 'Tải file lớn: Range Request & Tải tiếp',
  subtitle: 'Bí mật giúp YouTube tua thẳng tới phút thứ 30 mà không tải lại từ đầu, và trình duyệt tải tiếp file 4 GB bị đứt mạng giữa chừng.',
  minutes: 13,
  level: 'intermediate',
  outcomes: [
    'Hiểu cơ chế Range Request (`Range: bytes=start-end`) và phản hồi `206 Partial Content`',
    'Biết vai trò của `Accept-Ranges`, `Content-Range`, `Content-Disposition` và `If-Range`',
    'Hiểu `Transfer-Encoding: chunked` cho dữ liệu streaming không biết trước dung lượng',
    'Tự chạy được HTTP Server hỗ trợ tải từng đoạn (Range) bằng Node.js',
  ],
  nodes: [
    { id: 'player', kind: 'browser', label: 'Trình phát Video', sublabel: 'Tua tới phút 30', x: 170, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'Media Server / CDN', sublabel: 'video.mp4 (100 MB)', x: 830, y: 230 },
  ],
  edges: [{ from: 'player', to: 'cdn', label: 'Range: bytes=...' }],
  steps: [
    {
      title: 'Vấn đề: Tua video tới phút 30 chẳng lẽ phải chờ tải hết 29 phút đầu?',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Nếu `GET /video.mp4` luôn trả về nguyên cục `200 OK` (100 MB từ byte 0), thì mỗi lần bạn bấm tua video hoặc đang tải file 4 GB tới 90% bị rớt Wi-Fi, bạn sẽ phải **tải lại từ đầu 0%**!',
      visibleNodes: ['player', 'cdn'],
      highlight: ['player'],
      packets: [{ from: 'cdn', to: 'player', type: 'error', label: '200 OK (100 MB từ đầu — rớt ở 90%!)' }],
      metrics: { 'Tải lại khi rớt': 'Phải tải từ 0%', 'Tua video': 'Không thể!' },
    },
    {
      title: 'Bước 1: Server quảng bá hỗ trợ cắt đoạn qua `Accept-Ranges: bytes`',
      shortTitle: 'Accept-Ranges',
      phase: 'setup',
      body: 'Khi trình duyệt gửi `HEAD /video.mp4` (hoặc request đầu), Server báo `Accept-Ranges: bytes` và `Content-Length: 104857600` (100 MB) — nghĩa là *"Cứ hỏi bất kỳ khoảng byte nào bạn muốn!"*',
      visibleNodes: ['player', 'cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: 'HEAD /video.mp4' },
        { from: 'cdn', to: 'player', type: 'response', label: 'Accept-Ranges: bytes (100 MB)' },
      ],
      metrics: { 'Hỗ trợ cắt khúc': 'Accept-Ranges: bytes' },
    },
    {
      title: 'Bước 2: Client xin đúng 1 khúc giữa bằng header `Range`',
      shortTitle: 'Xin Range',
      phase: 'solution',
      body: 'Bạn kéo thanh tua tới phút 30 → trình phát gửi ngay header `Range: bytes=50000000-51000000` (chỉ xin đúng 1 MB từ vị trí 50 MB!).',
      visibleNodes: ['player', 'cdn'],
      highlight: ['player'],
      packets: [{ from: 'player', to: 'cdn', type: 'request', label: 'Range: bytes=50MB-51MB' }],
      metrics: { 'Dung lượng xin': 'Chỉ 1 MB / 100 MB' },
    },
    {
      title: 'Bước 3: Server trả mã `206 Partial Content` + `Content-Range`!',
      shortTitle: '206 Partial',
      phase: 'solution',
      body: 'Server mở file ở đúng vị trí byte `50.000.000`, đọc đúng 1 MB và trả về mã **`206 Partial Content`** kèm `Content-Range: bytes 50000000-51000000/104857600`. Video phát ngay lập tức!',
      visibleNodes: ['player', 'cdn'],
      highlight: ['cdn'],
      packets: [{ from: 'cdn', to: 'player', type: 'response', label: '206 Partial Content (1 MB ✓)' }],
      metrics: { 'Status': '206 Partial Content', 'Băng thông tiết kiệm': '99%' },
    },
    {
      title: 'Tải tiếp khi đứt mạng & Tải đa luồng (như IDM)',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Công cụ tải nhanh (như IDM) cũng dùng đúng cơ chế này: mở **8 request `Range` song song** tải 8 mảnh của file rồi ghép lại! Chúc mừng bạn đã hoàn tất trọn vẹn **Module 2: HTTP (9/9 bài)**!',
      visibleNodes: ['player', 'cdn'],
      packets: [
        { from: 'player', to: 'cdn', type: 'request', label: 'Range: 0-25MB & 25-50MB...' },
        { from: 'cdn', to: 'player', type: 'response', label: '206 Partial Content (Song song!)' },
      ],
      metrics: { 'Module 2': '9 / 9 bài ✓' },
    },
  ],
  theory: {
    intro:
      'Range Request (RFC 9110 Section 14) là một trong những tính năng ít được người mới để ý nhưng lại vận hành toàn bộ trải nghiệm xem phim, nghe nhạc, đọc PDF trực tuyến và tải file cỡ lớn trên Internet.',
    beginnerAnalogy: {
      headline: 'Range Request giống như photo đúng "trang 50 đến trang 55" thay vì photo cả cuốn từ điển 1.000 trang!',
      story:
        '- Bình thường (`200 OK`), bạn mượn 1 cuốn sách là thư viện bắt bạn ôm trọn cả cuốn 1.000 trang về nhà.\n- Với **Range Request (`206 Partial Content`)**, bạn chỉ cần nhắn *"Gửi giúp tôi từ trang 500 đến trang 510 thôi!"* (`Range: bytes=...`).\n- Thậm chí khi bạn đang chép dở đến trang 900 thì mất điện, lúc có điện lại bạn chỉ cần xin tiếp *"Từ trang 901 đến hết nhé"* (`Range: bytes=901-`) — không mất công tải lại từ đầu!\n- Còn nếu lỡ trong lúc mất điện cuốn sách đó vừa được tái bản phiên bản mới? Ta gửi kèm tem phiên bản cũ (`If-Range: "etag-cu"`) — nếu sách đã đổi mới, thư viện sẽ gửi lại trọn cuốn mới (`200 OK`) để file ghép lại không bị hỏng!',
      mapping: [
        { realLife: 'Thư viện treo biển "Có nhận photo lẻ từng trang"', techConcept: '`Accept-Ranges: bytes`', meaning: 'Server thông báo cho Client biết mình hỗ trợ tải từng đoạn.' },
        { realLife: 'Đề nghị "Gửi trang 500 đến 510"', techConcept: '`Range: bytes=500-510`', meaning: 'Request header chỉ định khoảng byte cần lấy.' },
        { realLife: 'Gửi đúng 11 trang lẻ (ghi rõ 500–510 trên tổng 1000)', techConcept: '`206 Partial Content` + `Content-Range`', meaning: 'Response chuẩn khi trả về một phần của file.' },
        { realLife: 'Kiểm tra "chỉ gửi phần tiếp nếu file chưa bị sửa mới"', techConcept: '`If-Range` + `ETag`', meaning: 'Chống ghép nhầm nửa đầu file cũ với nửa sau file mới (gây lỗi hỏng file!).' },
      ],
    },
    sections: [
      {
        heading: 'Còn `Content-Disposition` và `Transfer-Encoding: chunked` dùng khi nào?',
        paragraphs: [
          '- **`Content-Disposition: attachment; filename="hoa-don.pdf"`:** Ép trình duyệt **hiện hộp thoại tải file về máy** thay vì cố mở trực tiếp trên tab (`inline`).',
          '- **`Transfer-Encoding: chunked`:** Dùng khi dữ liệu được sinh ra theo thời gian thực (ví dụ báo cáo CSV xuất trực tiếp từ Database hoặc câu trả lời streaming của AI) nên Server **chưa biết trước tổng `Content-Length`** — Server cứ gửi từng khúc nhỏ ngay khi có dữ liệu.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Hỏng file (Corrupted Download) khi file trên server bị cập nhật giữa lúc tải tiếp',
        scenario: 'Khách tải xong 50% file `app.zip` (v1), rớt mạng; đúng lúc đó admin cập nhật `app.zip` (v2) đè lên cùng URL; khách nối mạng tải tiếp 50% cuối.',
        impact: '50% đầu của v1 ghép với 50% sau của v2 tạo ra file zip hỏng hoàn toàn không giải nén được!',
        mitigation: 'Luôn gửi kèm `If-Range: "<etag>"` (hoặc `Last-Modified`). Nếu file đã đổi trên server, server tự trả `200 OK` tải lại trọn vẹn file mới.',
      },
      {
        title: 'Yêu cầu khoảng byte vượt quá kích thước file → `416 Range Not Satisfiable`',
        scenario: 'File chỉ có 1.000 bytes nhưng client đòi `Range: bytes=5000-6000`.',
        impact: 'Nếu server không kiểm tra biên, đọc file sẽ văng lỗi 500 hoặc trả dữ liệu rác.',
        mitigation: 'Kiểm tra `start >= fileSize` và trả chuẩn `416 Range Not Satisfiable` kèm `Content-Range: bytes */<fileSize>`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phục vụ file video 500 MB trong Node.js',
        junior: 'Dùng `fs.readFileSync("video.mp4")` đọc nguyên 500 MB vào RAM rồi gửi `200 OK` → 4 người xem cùng lúc là server hết RAM sập ngay!',
        senior: 'Dùng **Stream (`fs.createReadStream(path, { start, end })`)** kết hợp **HTTP Range `206`** (và trên production đẩy thẳng file ra Object Storage + CDN).',
      },
    ],
    myths: [
      {
        myth: 'YouTube chỉ dùng một file MP4 khổng lồ với Range Request để phát video.',
        truth:
          'Range Request dùng cho video MP4 đơn giản và tải file lớn; còn YouTube/Netflix dùng **HLS / DASH** — cắt video thành hàng nghìn đoạn 2–6 giây ở nhiều độ phân giải (360p, 720p, 1080p) để tự động đổi chất lượng theo tốc độ mạng (sẽ học ở bài 11.4!).',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 14 — Range Requests', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-range-requests' },
      { label: 'MDN — HTTP range requests', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Range_requests' },
    ],
  },
  realWorld: [
    {
      app: 'Internet Download Manager (IDM) & Tải game Steam',
      tag: '206 song song',
      title: 'Vì sao IDM thường tải nhanh hơn trình duyệt mặc định?',
      story:
        'IDM kiểm tra `Accept-Ranges: bytes`, chia file 2 GB thành 8 đoạn rồi mở 8 request `Range` tải song song 8 mảnh cùng lúc, sau đó ghép lại ở ổ cứng. Khi mạng đứt, nó chỉ xin lại đúng phần byte còn thiếu!',
      takeaway: 'Tất cả phần mềm hỗ trợ Resume Download đều đứng trên vai HTTP `Range` + `206 Partial Content`.',
    },
  ],
  lab: {
    summary: 'Thử gọi `curl.exe -r 0-99` trong Terminal để nhận phản hồi `206 Partial Content`, và xem cách viết server hỗ trợ Range bằng stream trong `labs/m2-09-range-download`.',
    tools: ['Terminal', 'curl.exe', 'Node.js'],
    folderPath: 'labs/m2-09-range-download',
    steps: [
      {
        title: 'Gửi Range Request xin đúng 100 bytes đầu tiên',
        instruction: 'Chạy lệnh `curl.exe -r 0-99` trong Terminal phía trên và quan sát mã `206 Partial Content` cùng header `Content-Range`.',
        command: 'curl.exe -r 0-99 https://cdn.shop.vn/video.mp4',
        expectedOutput: '< HTTP/1.1 206 Partial Content\n< Content-Range: bytes 0-99/10485760',
      },
      {
        title: 'Chạy kiểm tra tự động Lab 2.9 trên máy thật',
        instruction: 'Mở PowerShell thật tại `C:\\Projects\\web-communication-course\\labs` và chạy `node m2-09-range-download\\solution\\verify.mjs`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong `Range: bytes=0-99`, tổng số byte trả về (`Content-Length`) lại là **100** chứ không phải 99?',
      'Header `If-Range` giúp giải quyết nguy cơ gì khi tải tiếp file bị ngắt giữa chừng?',
    ],
  },
  quiz: [
    {
      id: 'm2-09-q1',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP chuẩn khi Server trả về một đoạn dữ liệu theo yêu cầu `Range` là gì?',
      options: ['200 OK', '204 No Content', '206 Partial Content', '304 Not Modified'],
      correctIndex: 2,
      explanation: '`206 Partial Content` báo phản hồi chỉ chứa một phần (range) của tài nguyên gốc.',
    },
    {
      id: 'm2-09-q2',
      kind: 'single',
      prompt: 'Nếu Client gửi `Range: bytes=0-99`, Server cần trả về chính xác bao nhiêu byte?',
      options: ['99 bytes', '100 bytes (tính cả byte 0 và byte 99)', '101 bytes', 'Toàn bộ file'],
      correctIndex: 1,
      explanation: 'Khoảng byte trong HTTP Range là khoảng đóng `[start, end]` (inclusive), nên `end - start + 1 = 99 - 0 + 1 = 100` bytes.',
    },
    {
      id: 'm2-09-q3',
      kind: 'incident',
      context: 'Một server Node.js phục vụ tải video 200 MB dùng `fs.readFileSync()`. Chỉ có 15 người mở xem cùng lúc là server báo `JavaScript heap out of memory` rồi sập.',
      prompt: 'Cách khắc phục đúng kỹ thuật nhất là gì?',
      options: [
        'Mua thêm 128 GB RAM cho server',
        'Đổi sang đọc từng đoạn nhỏ bằng `fs.createReadStream(file, { start, end })` kết hợp HTTP Range `206` (và đẩy media lên CDN)',
        'Đổi sang dùng phương thức POST',
        'Nén file MP4 bằng Gzip',
      ],
      correctIndex: 1,
      explanation: 'Streaming từng mảnh nhỏ chỉ tốn vài chục KB RAM cho mỗi người xem thay vì nạp nguyên 200 MB vào bộ nhớ.',
    },
    {
      id: 'm2-09-q4',
      kind: 'single',
      prompt: 'Header nào yêu cầu trình duyệt tải file xuống ổ cứng với tên cụ thể thay vì cố hiển thị trong tab?',
      options: [
        'Content-Disposition: attachment; filename="report.pdf"',
        'Accept-Encoding: br',
        'Host: download.vn',
        'User-Agent: IDM',
      ],
      correctIndex: 0,
      explanation: '`Content-Disposition: attachment` buộc trình duyệt tải xuống làm tệp đính kèm.',
    },
    {
      id: 'm2-09-q5',
      kind: 'single',
      prompt: 'Khi Client đòi `Range: bytes=5000-6000` cho một file chỉ dài 1.000 bytes, Server nên trả mã nào?',
      options: ['200 OK', '416 Range Not Satisfiable', '401 Unauthorized', '502 Bad Gateway'],
      correctIndex: 1,
      explanation: '`416 Range Not Satisfiable` thông báo khoảng byte yêu cầu nằm ngoài phạm vi kích thước file.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt nhanh `HTTP Range Requests (206)` và `Transfer-Encoding: chunked`.',
      answer:
        '`Range Requests` là **Client chủ động xin 1 đoạn cụ thể** của file tĩnh đã biết kích thước (ví dụ tua video, resume download). Còn `Transfer-Encoding: chunked` là **Server chủ động gửi nhỏ giọt từng khúc** khi dữ liệu đang được tạo dần và chưa biết trước tổng dung lượng.',
    },
  ],
  deliverable: {
    title: 'Tính toán chính xác Response Headers cho 1 yêu cầu Range Request',
    brief: `Một file \`tai-lieu.pdf\` nặng đúng **1.000.000 bytes**. Client gửi \`Range: bytes=1000-1999\`.
Hãy viết đúng 4 dòng phản hồi chuẩn từ Server:
1) Status Line
2) \`Content-Range\`
3) \`Content-Length\`
4) \`Content-Disposition\` để ép trình duyệt tải về với tên \`tai-lieu.pdf\`.`,
    rubric: [
      '30% Đúng Status Line `HTTP/1.1 206 Partial Content`',
      '30% Đúng `Content-Range: bytes 1000-1999/1000000`',
      '20% Tính chính xác `Content-Length: 1000` (1999 - 1000 + 1)',
      '20% Đúng cú pháp `Content-Disposition: attachment; filename="tai-lieu.pdf"`',
    ],
    sampleSolution: `\`\`\`http
HTTP/1.1 206 Partial Content
Accept-Ranges: bytes
Content-Range: bytes 1000-1999/1000000
Content-Length: 1000
Content-Disposition: attachment; filename="tai-lieu.pdf"
\`\`\``,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Nếu 100.000 người cùng xem 1 video MP4 trên app của bạn, tại sao bạn KHÔNG NÊN để Node.js tự phục vụ Range Request trực tiếp từ ổ cứng VPS?',
      expectedPoints: 'Phục vụ media tốn cực nhiều băng thông outbound và I/O ổ cứng. Chuẩn production là lưu file lên Object Storage (S3/Cloudflare R2) rồi phát qua CDN (Edge hỗ trợ sẵn HTTP Range & cache ngay tại Việt Nam).',
    },
  ],
};
