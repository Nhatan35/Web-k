import type { Lesson } from '../../types';

export const m5_06_choose_realtime: Lesson = {
  slug: 'm5-06-choose-realtime',
  module: 5,
  order: 6,
  code: '5.6',
  title: 'Chọn công nghệ Real-time nào?',
  subtitle: 'Tổng kết toàn bộ Module 5 với Cây quyết định & Ma trận 8 tình huống thực chiến tại Việt Nam (Grab, Zalo, ChatGPT, Vietcombank, Google Meet, SJC...) để không bao giờ chọn thừa hay chọn sai.',
  minutes: 16,
  level: 'intermediate',
  simulator: 'realtime-compare',
  outcomes: [
    'Áp dụng cây quyết định 4 câu hỏi để chọn đúng giữa Polling, Long-polling, SSE, WebSocket, WebRTC và Push Notification',
    'Phân tích chính xác trade-off giữa độ trễ, băng thông, khả năng đi qua tường lửa và chi phí vận hành của từng công nghệ',
    'Biết cách kết hợp nhiều công nghệ Real-time trong cùng 1 siêu ứng dụng (như Grab hay Zalo)',
    'Tránh bẫy "Over-engineering" (lạm dụng WebSocket cho mọi tính năng) khi thiết kế hệ thống',
  ],
  nodes: [
    { id: 'app', kind: 'phone', label: 'Siêu Ứng Dụng', sublabel: 'Client Web / Mobile', x: 125, y: 245 },
    { id: 'poll', kind: 'server', label: 'Polling / REST', sublabel: 'Cập nhật chậm (>15s)', x: 385, y: 110 },
    { id: 'sse', kind: 'cdn', label: 'SSE (HTTP/2)', sublabel: '1 chiều: AI, Giá, Báo', x: 615, y: 145 },
    { id: 'ws', kind: 'lb', label: 'WebSocket', sublabel: '2 chiều: Chat, Game', x: 385, y: 345 },
    { id: 'rtc', kind: 'router', label: 'WebRTC (UDP)', sublabel: 'P2P Video / Audio', x: 615, y: 380 },
    { id: 'backend', kind: 'db', label: 'Core Backend', sublabel: 'DB / Event Bus', x: 860, y: 245 },
  ],
  edges: [
    { from: 'app', to: 'poll', label: 'Chu kỳ chậm' },
    { from: 'app', to: 'sse', label: '1 chiều' },
    { from: 'app', to: 'ws', label: '2 chiều' },
    { from: 'app', to: 'rtc', label: 'Media UDP' },
    { from: 'poll', to: 'backend' },
    { from: 'sse', to: 'backend' },
    { from: 'ws', to: 'backend' },
    { from: 'rtc', to: 'backend', label: 'Signaling', dashed: true },
  ],
  steps: [
    {
      title: 'Câu hỏi 1: Dữ liệu có thực sự cần cập nhật dưới vài giây không?',
      shortTitle: '1. Độ trễ?',
      phase: 'setup',
      body: 'Đừng vội dựng WebSocket cho báo cáo doanh thu hôm nay hay danh sách bài viết mới! Nếu trễ 30–60 giây vẫn hoàn toàn ổn (như bảng giá vàng SJC cập nhật vài phút/lần), **Short Polling + HTTP Cache (`ETag` / CDN)** là lựa chọn rẻ nhất, dễ nhất và chịu tải vô hạn.',
      visibleNodes: ['app', 'poll', 'backend'],
      highlight: ['poll'],
      packets: [
        { from: 'app', to: 'poll', type: 'request', label: 'GET /gold-price (mỗi 60s + ETag)' },
        { from: 'poll', to: 'app', type: 'response', label: '304 Not Modified (Siêu nhẹ!)' },
      ],
      metrics: { 'Độ phức tạp': 'Thấp nhất', 'Chi phí vận hành': '≈ 0' },
    },
    {
      title: 'Câu hỏi 2: Có cần truyền Video / Âm thanh trực tiếp độ trễ cực thấp không?',
      shortTitle: '2. Gọi Video?',
      phase: 'solution',
      body: 'Nếu bài toán là **gọi thoại, gọi video hoặc chia sẻ màn hình** (Google Meet, Zalo Call), hãy chọn thẳng **WebRTC** (chạy UDP/SRTP trực tiếp P2P hoặc qua SFU). Dùng TCP/WebSocket cho video call sẽ bị đứng hình dây chuyền khi rớt gói tin.',
      visibleNodes: ['app', 'rtc', 'backend'],
      highlight: ['rtc'],
      packets: [
        { from: 'app', to: 'rtc', type: 'event', label: 'Video 720p + Audio Opus (UDP)' },
        { from: 'rtc', to: 'app', type: 'event', label: 'Độ trễ < 80 ms, tự bỏ gói vỡ' },
      ],
      metrics: { 'Giao thức': 'WebRTC (UDP + ICE)', 'Ứng dụng': 'Meet, Zalo Call, Discord' },
    },
    {
      title: 'Câu hỏi 3: Dữ liệu chảy 1 chiều (Server → Client) hay 2 chiều liên tục?',
      shortTitle: '3. 1 chiều?',
      phase: 'solution',
      body: 'Nếu chủ yếu chỉ có Server đẩy dữ liệu xuống (ChatGPT gõ từng chữ, thông báo biến động số dư trên web, bảng giá chứng khoán, log build CI/CD), hãy chọn **SSE (Server-Sent Events)**! Thuần HTTP/2, tự reconnect với `Last-Event-ID`, không cần quản lý hạ tầng WebSocket phức tạp.',
      visibleNodes: ['app', 'sse', 'backend'],
      highlight: ['sse'],
      packets: [
        { from: 'backend', to: 'sse', type: 'event', label: 'Token AI / Biến động giá' },
        { from: 'sse', to: 'app', type: 'event', label: '1 chiều text/event-stream' },
      ],
      metrics: { 'Ưu thế': 'Thuần HTTP, tự Reconnect', 'Ứng dụng': 'ChatGPT, Chứng khoán' },
    },
    {
      title: 'Câu hỏi 4: Cần giao tiếp 2 chiều tần suất cao & hỗ trợ Binary?',
      shortTitle: '4. 2 chiều?',
      phase: 'solution',
      body: 'Khi cả Client lẫn Server đều phải bắn dữ liệu qua lại dồn dập (Chat nhóm Zalo, vị trí tài xế Grab cập nhật liên tục hai chiều kèm nhận đơn, Figma kéo thả, Game online), **WebSocket** (kèm Message Bus như Redis Pub/Sub khi scale) là lựa chọn chuẩn xác nhất!',
      visibleNodes: ['app', 'ws', 'backend'],
      highlight: ['ws'],
      packets: [
        { from: 'app', to: 'ws', type: 'event', label: 'Tọa độ GPS / Tin chat (lên)' },
        { from: 'ws', to: 'app', type: 'event', label: 'Đơn mới / Tin nhắn (xuống)' },
      ],
      metrics: { 'Overhead': '2–14 byte / frame', 'Ứng dụng': 'Zalo Chat, Grab, Figma' },
    },
    {
      title: 'Đừng quên yếu tố thứ 5: Khi người dùng ĐÃ TẮT APP trên điện thoại!',
      shortTitle: 'Khi tắt App?',
      phase: 'problem',
      body: 'WebSocket và SSE đều **bị hệ điều hành iOS/Android đóng ngắt** sau vài chục giây khi người dùng khóa màn hình để tiết kiệm pin! Để báo *"Vietcombank +5.000.000đ"* hay *"Bạn có tin nhắn Zalo mới"* lúc máy đang khóa, bắt buộc phải dùng **Push Notification (APNs của Apple & FCM của Google)**.',
      callouts: [
        {
          kind: 'key',
          title: 'Combo thực tế của mọi App di động',
          text: 'Mở app (Foreground) → dùng WebSocket/SSE cho mượt. Khóa màn hình (Background) → Server chuyển sang bắn **FCM / APNs Push Notification**!',
        },
      ],
      visibleNodes: ['app', 'ws', 'backend'],
      highlight: ['app', 'backend'],
      packets: [
        { from: 'backend', to: 'app', type: 'event', label: 'FCM / APNs: +5.000.000đ VCB' },
      ],
      metrics: { 'iOS / Android khóa máy': 'Bắt buộc FCM / APNs' },
    },
    {
      title: 'Tóm tắt: Một siêu ứng dụng kết hợp NHIỀU công nghệ Real-time cùng lúc!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một kiến trúc sư giỏi không tôn thờ duy nhất một công nghệ. Trên chính ứng dụng Zalo: **WebSocket** chạy chat, **WebRTC** chạy gọi video, **SSE/HTTP** tải dòng thời gian, và **FCM/APNs** đánh thức điện thoại khi khóa màn hình!',
      visibleNodes: ['app', 'poll', 'sse', 'ws', 'rtc', 'backend'],
      packets: [
        { from: 'app', to: 'sse', type: 'event', label: 'SSE: 1 chiều' },
        { from: 'app', to: 'ws', type: 'event', label: 'WS: 2 chiều' },
        { from: 'app', to: 'rtc', type: 'event', label: 'WebRTC: Video' },
      ],
      metrics: { 'Nguyên tắc vàng': 'Chọn giải pháp ĐƠN GIẢN NHẤT đáp ứng đủ yêu cầu' },
    },
  ],
  theory: {
    intro:
      'Mỗi kỹ thuật Real-time sinh ra để tối ưu cho một bài toán cụ thể. Chọn sai công nghệ dẫn tới một trong hai thái cực: **Under-engineering** (dùng Short Polling cho app chat gây sập DB) hoặc **Over-engineering** (dựng cụm WebSocket + Redis phức tạp chỉ để cập nhật giá vàng 5 phút/lần).',
    beginnerAnalogy: {
      headline: 'Chọn công nghệ Real-time giống chọn "Phương tiện di chuyển" đúng mục đích!',
      story:
        '- **Short Polling** giống đi bộ sang cửa hàng đầu ngõ mua báo mỗi sáng — cực đơn giản, miễn phí, nhưng đừng dùng để giao cơm nóng mỗi giây!\n- **SSE** giống đăng ký báo/đài phát thanh giao thẳng tới cửa nhà bạn mỗi khi có tin mới (**1 chiều** từ tòa soạn xuống).\n- **WebSocket** giống bộ đàm 2 chiều mở thông suốt giữa hai tài xế chạy cùng đoàn (**2 chiều** tức thì).\n- **WebRTC** giống đứng nói chuyện mặt đối mặt trực tiếp (**Peer-to-Peer**, truyền hình ảnh/giọng nói cực nhanh không qua trung gian).\n- **Push Notification (FCM/APNs)** giống chuông cửa reo đánh thức bạn dậy khi bạn đang ngủ tắt điện thoại!',
      mapping: [
        { realLife: 'Thỉnh thoảng đi bộ hỏi thăm (không gấp)', techConcept: 'Short Polling + `ETag`', meaning: 'Rẻ, stateless, cache được ở CDN, hợp dữ liệu đổi chậm (≥ 15–60s).' },
        { realLife: 'Đài phát thanh 1 chiều tới người nghe', techConcept: 'SSE (`text/event-stream`)', meaning: 'Đơn giản trên HTTP/2, tự reconnect, chuẩn cho AI stream, bảng giá, thông báo web.' },
        { realLife: 'Bộ đàm 2 chiều mở liên tục', techConcept: 'WebSocket (`wss://`)', meaning: '2 chiều full-duplex, gửi cả Binary, chuẩn cho Chat, Game, Co-editing.' },
        { realLife: 'Gọi mặt đối mặt trực tiếp siêu nhanh', techConcept: 'WebRTC (UDP/SRTP)', meaning: 'Độ trễ cực thấp cho Audio/Video Call & chia sẻ màn hình.' },
      ],
    },
    sections: [
      {
        heading: 'Ma trận quyết định 8 tình huống thực chiến tại Việt Nam',
        paragraphs: ['Hãy đối chiếu 8 bài toán quen thuộc dưới đây để nắm chắc tư duy chọn kiến trúc của Senior Engineer:'],
        table: {
          headers: ['Tình huống đời thật', 'Công nghệ tối ưu', 'Lý do cốt lõi'],
          rows: [
            ['1. **Chat Zalo / Messenger** (gõ phím, đã xem, tin nhắn 2 chiều)', '**WebSocket** (+ FCM/APNs khi tắt app)', 'Giao tiếp 2 chiều liên tục tần suất cao, cần độ trễ < 100 ms'],
            ['2. **ChatGPT / AI Assistant** trả lời từng từ', '**SSE** (qua `fetch` POST + `ReadableStream`)', 'Client chỉ gửi 1 prompt rồi nhận luồng text 1 chiều; thuần HTTP dễ qua tường lửa'],
            ['3. **Tài xế Grab** gửi GPS lên & nhận đơn + khách xem xe chạy', '**WebSocket** (hoặc MQTT cho tài xế) + SSE/WS cho khách', 'Tài xế vừa đẩy GPS lên vừa nhận lệnh nổ cuốc xuống liên tục trên mạng 4G'],
            ['4. **Gọi video Google Meet / Zalo Call**', '**WebRTC** (P2P cho 1-1, SFU cho họp nhóm)', 'Chạy trên UDP bỏ qua gói vỡ, không bị đứng hình như TCP và giảm tải băng thông'],
            ['5. **Thông báo biến động số dư Vietcombank / MoMo**', '**Push Notification (FCM/APNs)** + **SSE** trên Web', '99% thời gian khách đang khóa màn hình điện thoại; Web thì chỉ cần nhận 1 chiều'],
            ['6. **Bảng giá vàng SJC / Tỷ giá ngoại tệ** (đổi vài phút/lần)', '**Short Polling (30–60s)** + CDN Cache + `ETag`', 'Dữ liệu thay đổi chậm, giống nhau cho mọi người → CDN chịu tải hàng triệu user với giá gần $0'],
            ['7. **Bảng giá chứng khoán SSI / Crypto** (nhảy liên tục 10 lần/giây)', '**SSE** (nếu chỉ xem) hoặc **WebSocket Binary** (nếu đặt lệnh tốc độ cao)', 'Cần đẩy số liệu liên tục với overhead tối thiểu, hỗ trợ nén binary khi tần suất cực cao'],
            ['8. **Chờ thanh toán mã VietQR** (sống tối đa 10 phút, chỉ đổi trạng thái 1 lần)', '**Long-polling** hoặc **SSE** (có fallback Polling)', 'Vòng đời ngắn, chỉ có đúng 1 sự kiện `PAID`, cần tương thích 100% mọi mạng ngân hàng'],
          ],
        },
      },
      {
        heading: 'Cây quyết định 4 bước bỏ túi (Decision Flowchart)',
        paragraphs: ['Khi bắt đầu thiết kế bất kỳ tính năng nào trong buổi phỏng vấn System Design hay dự án thực tế, chỉ cần đi tuần tự qua 4 nhánh sau:'],
        code: {
          language: 'text',
          caption: 'Cây quyết định chọn công nghệ Real-time chuẩn Senior',
          content: `[Bắt đầu] Cần truyền dữ liệu mới cho người dùng?
   ├─ (1) Người dùng đang khóa màn hình / tắt App Mobile?
   │       └─▶ Dùng Push Notification (FCM / APNs)
   ├─ (2) Cần truyền Audio / Video / Screen-share thời gian thực?
   │       └─▶ Dùng WebRTC (P2P 1-1 hoặc SFU cho nhóm đông)
   ├─ (3) Chỉ cần cập nhật chậm (≥ 15-60 giây) hoặc dữ liệu chung cho mọi user?
   │       └─▶ Dùng Short Polling + ETag + CDN Cache (Đơn giản & Rẻ nhất!)
   ├─ (4) Cần cập nhật tức thì (< 1 giây):
   │       ├─ Dữ liệu chảy chủ yếu 1 chiều (Server → Client) & dạng Text/JSON?
   │       │     └─▶ Dùng SSE (HTTP/2) — nhẹ, tự reconnect, qua mọi proxy!
   │       └─ Dữ liệu 2 chiều dồn dập HOẶC cần gói nhị phân (Binary/Protobuf)?
   │             └─▶ Dùng WebSocket (+ Sticky Session / Redis Pub/Sub khi scale)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy Over-engineering: Dùng WebSocket cho trang báo tin tức / bảng giá vàng',
        scenario: 'Một website tin tức 500.000 độc giả mở WebSocket cho từng người chỉ để báo "Có bài báo mới đăng" (mỗi 10 phút mới có 1 bài).',
        impact: 'Phải nuôi cụm 10 WebSocket Server + Redis đắt đỏ chỉ để giữ 500.000 kết nối TCP rảnh, trong khi toàn bộ độc giả nhận đúng 1 mẩu tin giống hệt nhau!',
        mitigation: 'Dùng **Short Polling 60 giây đi qua CDN** (Cloudflare Cache `max-age=30`) — 99,99% request bị chặn lại tại CDN Edge, Server gốc gần như rảnh rỗi 0% CPU!',
      },
      {
        title: 'Phụ thuộc hoàn toàn vào Push Notification (FCM/APNs) như kênh truyền chính',
        scenario: 'Lập trình viên dùng FCM để truyền toàn bộ tin nhắn chat ngay cả khi người dùng đang mở app.',
        impact: 'FCM/APNs là dịch vụ **Best-Effort** (không đảm bảo 100% đến nơi, có thể bị trễ 5–30 giây hoặc bị chặn trên các máy Android nội địa không có Google Play Services, giới hạn payload chỉ 4 KB).',
        mitigation: 'Chỉ dùng Push Notification để **đánh thức app và hiện thông báo tóm tắt** khi app ở chế độ nền; khi app mở lên phải tự đồng bộ dữ liệu chính xác từ Server qua WebSocket/HTTP.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phản xạ đầu tiên khi nghe PM nói "Làm tính năng này real-time nhé!"',
        junior: 'Cài ngay `socket.io` cho mọi dự án mà không hỏi tần suất cập nhật, số chiều dữ liệu hay ràng buộc mạng.',
        senior: 'Hỏi ngược lại 4 câu: *(1) Chấp nhận trễ tối đa mấy giây? (2) 1 chiều hay 2 chiều? (3) Có cần khi tắt app không? (4) Có bao nhiêu người cùng xem dữ liệu giống nhau (để tận dụng CDN)?* rồi mới chốt công nghệ tối giản nhất.',
      },
      {
        topic: 'Thiết kế kiến trúc cho một Siêu ứng dụng (Super-App)',
        junior: 'Cố nhét tất cả mọi thứ (chat, gọi điện, thông báo, tải ảnh) vào chung 1 kết nối WebSocket duy nhất.',
        senior: 'Phân tách đúng công cụ cho từng tác vụ: REST/HTTP cho CRUD & upload file, WebSocket cho Chat/Dispatch, SSE cho AI/Feed, WebRTC cho Call, và FCM/APNs cho Background Notification.',
      },
    ],
    myths: [
      {
        myth: 'Công nghệ càng mới và phức tạp (như WebRTC hay WebSocket) thì lúc nào cũng "xịn" hơn Polling và SSE.',
        truth:
          'Trong kỹ thuật hệ thống, công nghệ "xịn" nhất là **công nghệ đơn giản nhất giải quyết trọn vẹn bài toán với chi phí vận hành và tỷ lệ lỗi thấp nhất**. Short Polling qua CDN có thể phục vụ 10 triệu người dễ hơn WebSocket gấp trăm lần nếu bài toán chỉ cần cập nhật mỗi phút!',
      },
    ],
    references: [
      { label: 'Ably Engineering — WebSockets vs SSE vs Long-Polling vs WebRTC', url: 'https://ably.com/blog/websockets-vs-sse' },
      { label: 'MDN — Choosing the right Web real-time technology', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API' },
    ],
  },
  realWorld: [
    {
      app: 'Grab Super-App',
      tag: 'Hybrid Real-time Architecture',
      title: 'Cách Grab phối hợp 4 cơ chế Real-time trong một chuyến xe duy nhất',
      story:
        'Khi bạn đặt 1 chuyến GrabBike: (1) Màn hình theo dõi tài xế di chuyển trên bản đồ + khung chat tài xế chạy trên **kênh kết nối bền bỉ (WebSocket / MQTT)** để truyền 2 chiều tốc độ cao; (2) Nếu bạn bấm nút gọi miễn phí cho tài xế ngay trong app, Grab kích hoạt **WebRTC (VoIP)** chạy UDP; (3) Khi bạn khóa màn hình chờ tài xế tới cổng, hệ thống bắn **FCM/APNs Push Notification** (*"Tài xế đã đến điểm đón"*); (4) Lịch sử chuyến đi & hóa đơn tải bằng **REST API HTTP** có cache.',
      takeaway: 'Không có một viên đạn bạc nào cho mọi tính năng — hệ thống lớn luôn phối hợp nhịp nhàng từng giao thức đúng sở trường.',
    },
  ],
  lab: {
    summary: 'Mở **Realtime Simulator** ở Tab ④ để chạy đối đầu cả 4 chế độ (Short Polling, Long-polling, SSE, WebSocket) trên cùng một kịch bản sự kiện và tự rút ra kết luận số liệu.',
    tools: ['Realtime Simulator', 'Giấy bút / Sơ đồ hệ thống'],
    steps: [
      {
        title: 'Chạy thực nghiệm đối chiếu 4 giao thức trên Simulator',
        instruction: 'Chạy cùng một kịch bản "phát 5 sự kiện trong 20 giây" lần lượt ở 4 chế độ trên **Realtime Simulator** và ghi lại 3 chỉ số: Tổng số Request HTTP, Độ trễ trung bình, và Mức băng thông tiêu thụ.',
      },
      {
        title: 'Kiểm tra thực tế các website bạn dùng hàng ngày',
        instruction: 'Mở Chrome DevTools → tab **Network** khi truy cập ChatGPT (tìm `text/event-stream`), Zalo Web (lọc `WS`), và Google Meet (mở `chrome://webrtc-internals`) để xác nhận tận mắt sự lựa chọn công nghệ của họ.',
        expectedOutput: 'ChatGPT dùng SSE (`text/event-stream`), Zalo Web dùng WebSocket (`101`), Google Meet dùng WebRTC (UDP/ICE).',
      },
    ],
    reflectionQuestions: [
      'Với một trang bán hàng Flash Sale 12:00 trưa cần hiển thị đồng hồ đếm ngược và số lượng tồn kho còn lại cho 300.000 người xem cùng lúc, tại sao Polling qua CDN (cache 2–3 giây) lại thường thắng WebSocket?',
      'Khi nào bạn nên bổ sung thêm cơ chế Fallback (ví dụ từ WebSocket xuống Long-polling)?',
    ],
  },
  quiz: [
    {
      id: 'm5-06-q1',
      kind: 'single',
      prompt: 'Một ngân hàng muốn đẩy thông báo "Biến động số dư +10.000.000đ" tới điện thoại khách hàng ngay cả khi họ đã tắt app và khóa màn hình suốt 3 tiếng. Công nghệ nào BẮT BUỘC phải dùng?',
      options: [
        'Short Polling bằng JavaScript',
        'WebRTC P2P',
        'Mobile Push Notification (APNs cho iOS và FCM cho Android)',
        'SSE thuần túy',
      ],
      correctIndex: 2,
      explanation: 'Khi app bị đóng hoặc khóa màn hình, OS sẽ ngắt mọi socket nền; chỉ có dịch vụ Push của hệ điều hành (APNs/FCM) mới đánh thức được thiết bị.',
    },
    {
      id: 'm5-06-q2',
      kind: 'single',
      prompt: 'Tính năng nào sau đây phù hợp NHẤT với Server-Sent Events (SSE)?',
      options: [
        'Gọi video nhóm 20 người',
        'Streaming từng từ câu trả lời của trợ lý AI và bảng tiến trình chạy tác vụ 1 chiều trên web',
        'Game bắn súng hành động 60 fps gửi gói nhị phân 2 chiều',
        'Cập nhật bảng giá vàng thay đổi mỗi 15 phút một lần',
      ],
      correctIndex: 1,
      explanation: 'SSE sinh ra cho luồng văn bản 1 chiều liên tục từ Server xuống Client với độ trễ thấp và chi phí vận hành cực nhẹ.',
    },
    {
      id: 'm5-06-q3',
      kind: 'incident',
      context: 'Một tờ báo điện tử lớn sắp tường thuật trực tiếp trận chung kết bóng đá với 400.000 độc giả cùng mở trang đọc diễn biến chữ (cập nhật trung bình 1 phút 1 dòng mới, nội dung giống hệt nhau cho mọi người). Team đề xuất mở 400.000 kết nối WebSocket.',
      prompt: 'Là Tech Lead, bạn sẽ đề xuất phương án nào vừa đơn giản vừa tiết kiệm 95% chi phí hạ tầng?',
      options: [
        'Chấp thuận mở 400.000 WebSocket và thuê 40 máy chủ lớn',
        'Dùng **Short Polling mỗi 10–15 giây kết hợp CDN Edge Cache (`Cache-Control: max-age=5`) + `ETag`** vì mọi độc giả xem cùng 1 nội dung cập nhật chậm',
        'Dùng WebRTC nối 400.000 độc giả thành mạng Mesh',
        'Bắt độc giả tự bấm F5 liên tục',
      ],
      correctIndex: 1,
      explanation: 'Khi 400.000 người xem chung 1 dữ liệu cập nhật chậm, CDN Cache hấp thụ gần như 100% tải Polling với chi phí rẻ hơn rất nhiều so với duy trì 400.000 kết nối stateful WebSocket.',
    },
    {
      id: 'm5-06-q4',
      kind: 'single',
      prompt: 'Công nghệ nào là lựa chọn chuẩn xác nhất cho tính năng chat nhóm 2 chiều có hiển thị trạng thái "đang gõ...", gửi tin nhắn tức thì và hỗ trợ đóng gói dữ liệu nhị phân?',
      options: ['Short Polling', 'WebSocket (kết hợp Message Bus khi scale)', 'FTP', 'Chỉ dùng Email Webhook'],
      correctIndex: 1,
      explanation: 'WebSocket cung cấp kênh Full-Duplex 2 chiều siêu nhẹ và hỗ trợ cả Text lẫn Binary, tối ưu cho ứng dụng Chat.',
    },
    {
      id: 'm5-06-q5',
      kind: 'single',
      prompt: 'Điểm chung quan trọng nhất cần nhớ khi chọn WebRTC cho ứng dụng gọi điện/họp trực tuyến là gì?',
      options: [
        'Không cần bất kỳ máy chủ nào trên Internet',
        'Truyền media trực tiếp qua UDP để giảm độ trễ tối đa, nhưng vẫn bắt buộc cần Signaling Server, STUN và TURN Server (hoặc SFU cho phòng họp đông)',
        'Chạy hoàn toàn trên giao thức HTTP/1.1',
        'Không có mã hóa nên phải tự viết thuật toán AES',
      ],
      correctIndex: 1,
      explanation: 'WebRTC tối ưu độ trễ qua UDP và mã hóa bắt buộc DTLS-SRTP, nhưng luôn cần hạ tầng Signaling + STUN/TURN (và SFU cho nhóm đông).',
    },
  ],
  interview: [
    {
      question: 'Trong buổi phỏng vấn System Design, hãy thiết kế nhanh hệ thống theo dõi tài xế giao đồ ăn ShopeeFood (tài xế gửi tọa độ 3 giây/lần, khách mở app nhìn thấy xe di chuyển trên bản đồ). Bạn chọn công nghệ gì cho 2 đầu?',
      answer:
        'Tách 2 đầu rõ ràng vì nhu cầu khác nhau: (1) **Đầu Tài xế → Server:** dùng **WebSocket** (hoặc **MQTT** siêu tiết kiệm pin/băng thông trên 4G) vì tài xế vừa phải đẩy GPS lên liên tục vừa phải nhận lệnh nổ đơn tức thì 2 chiều; (2) **Server → Khách hàng xem bản đồ:** luồng này chỉ 1 chiều từ Server xuống, có thể dùng **SSE** (hoặc WebSocket sẵn có của app) chỉ subscribe đúng `driver_id` của đơn hàng hiện tại, kết hợp **FCM/APNs** để báo mốc quan trọng ("Tài xế đã lấy món", "Tài xế sắp tới") khi khách khóa màn hình.',
    },
  ],
  deliverable: {
    title: 'Lập Bảng đề xuất kiến trúc Real-time cho nền tảng Học trực tuyến (EdTech) đa tính năng',
    brief: `Một nền tảng học trực tuyến có 4 tính năng sau:
A) Lớp học livestream tương tác 1 giáo viên – 30 học sinh bật camera nói chuyện
B) Khung chat lớp học & giơ tay phát biểu 2 chiều
C) Trợ lý gia sư AI gõ từng chữ giải bài tập cho từng học sinh
D) Trang chủ hiển thị "Tổng số học viên đang học toàn hệ thống" (cập nhật mỗi 1 phút).
Hãy chọn công nghệ Real-time tối ưu cho từng tính năng A, B, C, D và giải thích ngắn gọn lý do + lưu ý hạ tầng.`,
    rubric: [
      '25% Chọn **WebRTC + SFU** (có TURN dự phòng) cho A — giải thích được vì sao không dùng Mesh P2P cho 30 người',
      '25% Chọn **WebSocket** (+ Redis Pub/Sub khi scale) cho B — hỗ trợ 2 chiều tức thì',
      '25% Chọn **SSE** (`fetch` POST + `ReadableStream`, tắt buffering proxy) cho C — tối ưu streaming 1 chiều',
      '25% Chọn **Short Polling 60s + CDN Cache** cho D — tránh over-engineering',
    ],
    sampleSolution: `- **A) Lớp học 30 camera:** **WebRTC với kiến trúc SFU** (LiveKit/Mediasoup) + **Simulcast** + **TURN TLS 443**. *Lý do:* Mesh P2P sẽ sập khi quá 5 người; SFU giữ độ trễ < 200 ms trên UDP.\n- **B) Chat lớp & Giơ tay:** **WebSocket (\`wss://\`)** + **Redis Pub/Sub** theo \`roomId\`. *Lý do:* Giao tiếp 2 chiều tức thì, nhẹ header, dùng chung được làm Signaling cho WebRTC.\n- **C) Gia sư AI giải bài:** **SSE (\`text/event-stream\`)** qua \`POST\` + \`ReadableStream\` trên HTTP/2 (kèm \`X-Accel-Buffering: no\`). *Lý do:* Chỉ stream chữ 1 chiều, dễ scale stateless.\n- **D) Bộ đếm học viên toàn hệ thống:** **Short Polling mỗi 60 giây** gọi API được cache trên **CDN + Redis** (\`Cache-Control: public, max-age=30\`). *Lý do:* Dữ liệu chung không cần chính xác từng mili-giây, tốn gần như 0 tài nguyên server.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu công ty bạn đã có sẵn một cụm WebSocket rất ổn định cho tính năng Chat, nay PM muốn thêm thông báo chuông 1 chiều trên cùng trang web đó. Bạn sẽ dựng thêm hệ thống SSE mới hay tận dụng luôn kết nối WebSocket sẵn có?',
      expectedPoints: 'Tận dụng luôn **kênh WebSocket đang mở sẵn**! Dù xét riêng lẻ thì SSE hợp cho thông báo 1 chiều, nhưng nếu Client ĐÃ duy trì sẵn 1 kết nối WebSocket rồi thì ghép thêm một loại event `type: "notification"` lên cùng socket đó giúp giảm nửa số kết nối TCP, tiết kiệm pin/RAM và không phải duy trì thêm một đường ống thứ 2. Quyết định kiến trúc luôn phải nhìn vào bối cảnh thực tế của hệ thống!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao khi theo dõi các hệ thống Real-time (SSE / WebSocket), chỉ số "Requests per Second (RPS)" không còn đủ để cảnh báo sập Server nữa?',
      expectedPoints: 'Vì 100.000 người dùng giữ kết nối im lặng tạo ra RPS gần bằng 0, nhưng lại tiêu thụ sạch **File Descriptors, RAM socket buffer và cổng mạng (ephemeral ports)**! Do đó SRE bắt buộc phải giám sát thêm: `Active Concurrent Connections`, `Memory per Connection`, `File Descriptors Usage`, `Message Fan-out Latency` và `Reconnect Rate` (đột biến reconnect báo hiệu rớt mạng hoặc crash node).',
    },
  ],
};
