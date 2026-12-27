import type { Lesson } from '../../types';

export const m5_06_choose_realtime: Lesson = {
  slug: 'm5-06-choose-realtime',
  module: 5,
  order: 6,
  code: '5.6',
  title: 'Chọn công nghệ Real-time nào?',
  subtitle: 'Tổng kết toàn bộ Module 5 với Cây quyết định 5 nhánh & Ma trận 8 tình huống thực chiến tại Việt Nam (Grab, Zalo, ChatGPT, Vietcombank, Google Meet, SJC...) để không bao giờ chọn thừa hay chọn sai.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'realtime-compare',
  practicalGoal: {
    goal: 'Sau bài học này, bạn có khả năng ra quyết định kiến trúc Real-time sắc bén trong mọi dự án và buổi phỏng vấn System Design: chọn đúng công nghệ tối giản nhất giữa Polling, Long-polling, SSE, WebSocket, WebRTC và Push Notification, đồng thời bảo vệ lựa chọn của mình bằng số liệu chi phí và vận hành.',
    applications: [
      {
        situation: 'PM yêu cầu làm tính năng "tự động cập nhật giá vàng / tồn kho Flash Sale" và team đề xuất dựng cụm WebSocket + Redis phức tạp',
        howYouUseIt: 'Áp dụng cây quyết định chỉ ra dữ liệu chung cho mọi user và chấp nhận trễ 5–30 giây → đề xuất Short Polling + ETag qua CDN Edge Cache để cắt giảm 95% chi phí máy chủ.',
      },
      {
        situation: 'Cần xây dựng tính năng AI Chatbot trả lời từng chữ kèm màn hình thanh toán chờ xác nhận mã VietQR trên Web',
        howYouUseIt: 'Chọn SSE (text/event-stream) qua HTTP/2 cho AI streaming 1 chiều và Long-polling/SSE có fallback Polling cho VietQR thay vì gánh hạ tầng WebSocket cồng kềnh.',
      },
      {
        situation: 'Thiết kế kiến trúc cho một Siêu ứng dụng (như Grab/Zalo) có đồng thời Chat, Gọi Video, Đẩy thông báo khóa màn hình và Bảng tin',
        howYouUseIt: 'Phối hợp đúng từng giao thức theo thế mạnh: WebSocket cho Chat/Dispatch 2 chiều, WebRTC cho Video Call, FCM/APNs khi khóa máy và REST/CDN cho tin tức.',
      },
    ],
    usedBy: ['Tech Lead / Architect', 'Backend Developer', 'Frontend / Mobile Developer', 'Product / SRE Engineer'],
  },
  outcomes: [
    'Áp dụng thành thạo Cây quyết định 5 nhánh để chọn chuẩn xác giữa Short Polling, Long-polling, SSE, WebSocket, WebRTC và Push Notification (FCM/APNs)',
    'Phân tích rạch ròi trade-off về độ trễ, số chiều dữ liệu, khả năng cache trên CDN, vượt tường lửa doanh nghiệp và chi phí vận hành của từng giao thức',
    'Biết cách phối hợp nhiều cơ chế Real-time trong cùng một Siêu ứng dụng (Hybrid Architecture) và khi nào nên tái sử dụng kênh kết nối có sẵn',
    'Tránh hoàn toàn 2 sai lầm phổ biến nhất: Under-engineering (dùng Polling 1s làm sập DB) và Over-engineering (lạm dụng WebSocket cho dữ liệu cập nhật chậm)',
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
      title: 'Vấn đề khởi đầu: "Làm real-time nhé!" — Cái bẫy chọn thừa và chọn thiếu',
      shortTitle: 'Bẫy chọn sai',
      phase: 'problem',
      body: 'Khi nghe yêu cầu "cập nhật thời gian thực", người mới thường rơi vào 1 trong 2 thái cực: hoặc dùng **Short Polling 1 giây/lần** làm nổ tung Database vì 99% request trả về rỗng, hoặc cài ngay **WebSocket + Redis** cho cả bảng giá vàng 10 phút mới đổi 1 lần! Ta cần một cây quyết định kỷ luật gồm 5 câu hỏi liên tiếp.',
      callouts: [
        {
          kind: 'myth',
          title: 'Công nghệ phức tạp hơn KHÔNG đồng nghĩa với "xịn" hơn',
          text: 'Trong kiến trúc hệ thống, lựa chọn xuất sắc nhất luôn là **giải pháp đơn giản nhất đáp ứng trọn vẹn bài toán** với chi phí vận hành và tỷ lệ lỗi thấp nhất.',
        },
      ],
      visibleNodes: ['app', 'poll', 'sse', 'ws', 'rtc', 'backend'],
      highlight: ['app'],
      packets: [
        { from: 'app', to: 'poll', type: 'lost', label: 'Polling 1s → Sập DB?' },
        { from: 'app', to: 'ws', type: 'error', label: 'WebSocket cho giá vàng → Phí tiền?' },
      ],
      metrics: { 'Sai lầm 1': 'Under-engineering', 'Sai lầm 2': 'Over-engineering' },
    },
    {
      title: 'Câu hỏi 1: Người dùng có đang KHÓA MÀN HÌNH hoặc TẮT APP trên điện thoại không?',
      shortTitle: '1. Khóa máy?',
      phase: 'setup',
      body: 'Trước khi bàn tới WebSocket hay SSE, hãy nhớ một quy luật cứng của di động: hệ điều hành iOS và Android sẽ **chủ động ngắt mọi kết nối nền** sau vài chục giây kể từ khi người dùng khóa màn hình để bảo vệ pin! Để báo *"Vietcombank +5.000.000đ"* hay *"Tài xế Grab đã tới"* lúc khóa máy, bạn BẮT BUỘC phải dùng **Push Notification (APNs / FCM)**.',
      callouts: [
        {
          kind: 'key',
          title: 'Combo tiêu chuẩn của mọi ứng dụng di động',
          text: 'Đang mở App (Foreground) → dùng WebSocket/SSE cho mượt và chính xác. Đã khóa máy (Background) → Server chuyển sang bắn **FCM / APNs** để đánh thức!',
        },
      ],
      visibleNodes: ['app', 'ws', 'backend'],
      highlight: ['app', 'backend'],
      packets: [
        { from: 'backend', to: 'app', type: 'event', label: 'APNs / FCM: +5.000.000đ VCB' },
      ],
      metrics: { 'App khóa màn hình': 'Bắt buộc FCM / APNs', 'Giới hạn Payload': '≤ 4 KB (Best-Effort)' },
    },
    {
      title: 'Câu hỏi 2: Có cần truyền Video / Âm thanh trực tiếp độ trễ cực thấp không?',
      shortTitle: '2. Gọi Video?',
      phase: 'solution',
      body: 'Nếu bài toán là **gọi thoại, gọi video hoặc chia sẻ màn hình trực tiếp** (Google Meet, Zalo Call, khám bệnh từ xa), không cần đắn đo — hãy chọn ngay **WebRTC** (chạy UDP/SRTP trực tiếp P2P cho 1-1 hoặc qua SFU cho họp nhóm). Dùng WebSocket/TCP cho video sẽ gặp Head-of-Line Blocking làm đứng hình dây chuyền ngay khi rớt 1 gói tin.',
      visibleNodes: ['app', 'rtc', 'backend'],
      highlight: ['rtc'],
      packets: [
        { from: 'app', to: 'rtc', type: 'event', label: 'Video 720p + Audio Opus (UDP)' },
        { from: 'rtc', to: 'backend', type: 'request', label: 'Signaling SDP / ICE' },
      ],
      metrics: { 'Độ trễ mục tiêu': '< 100 ms', 'Hạ tầng đi kèm': 'Signaling + STUN/TURN (+ SFU)' },
    },
    {
      title: 'Câu hỏi 3: Dữ liệu có thực sự cần nhanh dưới vài giây — hay cập nhật chậm là đủ?',
      shortTitle: '3. Cập nhật?',
      phase: 'solution',
      body: 'Đừng dựng kết nối stateful tốn kém nếu trễ 15–60 giây vẫn hoàn toàn chấp nhận được (như bảng giá vàng SJC, thống kê doanh thu, tường thuật bóng đá 1 phút 1 dòng cho 400.000 độc giả)! Khi nhiều người xem **cùng 1 dữ liệu đổi chậm**, **Short Polling + `ETag` + CDN Cache** là nhà vô địch tuyệt đối về giá rẻ và sức chịu tải.',
      callouts: [
        {
          kind: 'good',
          title: 'Siêu năng lực mà WebSocket không có: CDN Edge Cache!',
          text: '400.000 người gọi Short Polling 15 giây/lần đi qua Cloudflare Cache `max-age=10` chỉ tạo ra đúng **1 request mỗi 10 giây** chạm tới Server gốc của bạn!',
        },
      ],
      visibleNodes: ['app', 'poll', 'backend'],
      highlight: ['poll'],
      packets: [
        { from: 'app', to: 'poll', type: 'request', label: 'GET /gold-price (mỗi 60s + ETag)' },
        { from: 'poll', to: 'app', type: 'response', label: '304 Not Modified từ CDN Edge' },
      ],
      metrics: { 'Tải Server gốc': '≈ 0% nhờ CDN Cache', 'Độ phức tạp': 'Thấp nhất' },
    },
    {
      title: 'Câu hỏi 4: Sự kiện hiếm, vòng đời ngắn (như chờ quét mã VietQR) → Long-polling?',
      shortTitle: '4. Long-poll',
      phase: 'setup',
      body: 'Xét màn hình chờ thanh toán **VietQR**: chỉ mở khoảng 2–5 phút và chỉ có duy nhất **1 sự kiện** là `PAID` rồi đóng trang luôn. Trong tình huống vòng đời ngắn, cực ít sự kiện và cần tương thích 100% mọi mạng proxy cổ điển, **Long-polling** (hoặc SSE có fallback Polling) cực kỳ gọn nhẹ mà không cần duy trì cụm WebSocket.',
      visibleNodes: ['app', 'poll', 'backend'],
      highlight: ['poll', 'backend'],
      packets: [
        { from: 'app', to: 'poll', type: 'request', label: 'GET /qr/wait (giữ tối đa 25s)' },
        { from: 'backend', to: 'poll', type: 'event', label: 'Khách vừa chuyển khoản!' },
        { from: 'poll', to: 'app', type: 'response', label: '200 OK { status: PAID }' },
      ],
      metrics: { 'Số sự kiện': 'Rất ít (1–3 lần)', 'Qua Firewall': '100% (HTTP chuẩn)' },
    },
    {
      title: 'Câu hỏi 5: Dữ liệu thời gian thực chảy chủ yếu 1 chiều (Server → Client)?',
      shortTitle: '5. Một chiều?',
      phase: 'solution',
      body: 'Nếu cần đẩy dữ liệu liên tục dưới 1 giây nhưng chủ yếu chỉ chảy **1 chiều từ Server xuống trình duyệt** (ChatGPT gõ từng từ, bảng giá chứng khoán chỉ xem, thông báo chuông web, log build CI/CD), hãy chọn **SSE (Server-Sent Events)**! SSE chạy thuần HTTP/2, tự reconnect với `Last-Event-ID` và đi xuyên qua hầu hết proxy doanh nghiệp.',
      visibleNodes: ['app', 'sse', 'backend'],
      highlight: ['sse'],
      packets: [
        { from: 'backend', to: 'sse', type: 'event', label: 'Token AI / Giá cổ phiếu mới' },
        { from: 'sse', to: 'app', type: 'event', label: 'text/event-stream (1 chiều HTTP/2)' },
      ],
      metrics: { 'Ưu thế lớn nhất': 'Thuần HTTP/2 + Tự Reconnect', 'Ứng dụng': 'ChatGPT, Bảng giá, Log' },
    },
    {
      title: 'Câu hỏi 6: Cần giao tiếp 2 chiều dồn dập hoặc gửi dữ liệu nhị phân (Binary)?',
      shortTitle: '6. Hai chiều?',
      phase: 'solution',
      body: 'Khi cả hai đầu Client và Server đều liên tục bắn dữ liệu qua lại tần suất cao (Chat nhóm Zalo kèm trạng thái đang gõ, tài xế Grab vừa đẩy GPS vừa nhận nổ cuốc, Figma kéo thả nhiều người, game online), hoặc cần nén nhị phân (Protobuf/MessagePack) để giảm băng thông tối đa, **WebSocket** (+ Redis Pub/Sub khi scale nhiều node) là lựa chọn chuẩn xác nhất!',
      visibleNodes: ['app', 'ws', 'backend'],
      highlight: ['ws'],
      packets: [
        { from: 'app', to: 'ws', type: 'event', label: 'Lên: Tin chat / Tọa độ GPS' },
        { from: 'ws', to: 'app', type: 'event', label: 'Xuống: Tin mới / Nổ cuốc xe' },
      ],
      metrics: { 'Overhead mỗi gói': '2–14 byte / frame', 'Hỗ trợ': 'Full-Duplex Text + Binary' },
    },
    {
      title: 'Tư duy thực chiến: Một Siêu Ứng Dụng luôn phối hợp NHIỀU công nghệ cùng lúc!',
      shortTitle: 'Siêu ứng dụng',
      phase: 'solution',
      body: 'Ngoài đời thực, không ai ép cả một Siêu ứng dụng chạy duy nhất 1 giao thức! Ngay trên chính **Zalo** hay **Grab**: **WebSocket** lo chat và điều phối 2 chiều, **WebRTC** lo gọi thoại/video miễn phí, **SSE/HTTP** lo trợ lý AI và tải bảng tin qua CDN, còn **FCM/APNs** đánh thức điện thoại khi khách đã khóa màn hình.',
      callouts: [
        {
          kind: 'changed',
          title: 'Ngoại lệ thông minh của Senior: Tận dụng kết nối đang mở sẵn!',
          text: 'Nếu app của bạn ĐÃ mở sẵn 1 kênh WebSocket ổn định cho Chat, đừng mở thêm kênh SSE thứ 2 chỉ để bắn thông báo chuông — hãy ghép chung vào WebSocket sẵn có để tiết kiệm pin và RAM!',
        },
      ],
      visibleNodes: ['app', 'poll', 'sse', 'ws', 'rtc', 'backend'],
      highlight: ['app', 'sse', 'ws', 'rtc'],
      packets: [
        { from: 'app', to: 'ws', type: 'event', label: 'WS: Chat & Điều phối' },
        { from: 'app', to: 'rtc', type: 'event', label: 'WebRTC: Gọi Video' },
        { from: 'sse', to: 'app', type: 'event', label: 'SSE: Trợ lý AI' },
      ],
      metrics: { 'Kiến trúc chuẩn': 'Hybrid Real-time', 'Tiết kiệm': 'Tận dụng socket sẵn có' },
    },
    {
      title: 'Tóm tắt Module 5: Bản đồ làm chủ hoàn toàn Giao tiếp Thời gian thực',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Bạn đã đi trọn hành trình từ Short Polling, Long-polling, SSE, WebSocket, WebRTC cho tới xử lý mạng di động chập chờn. Hãy luôn bắt đầu bằng 4 câu hỏi: **Khóa màn hình? Video/Audio? Trễ cho phép & CDN? 1 chiều hay 2 chiều?** — kết hợp tư duy **Offline-First** (Outbox + Backoff + Idempotency) là bạn đủ sức thiết kế mọi hệ thống Real-time!',
      visibleNodes: ['app', 'poll', 'sse', 'ws', 'rtc', 'backend'],
      packets: [
        { from: 'app', to: 'poll', type: 'request', label: 'Chậm → Polling+CDN' },
        { from: 'sse', to: 'app', type: 'event', label: '1 chiều → SSE' },
        { from: 'app', to: 'ws', type: 'event', label: '2 chiều → WebSocket' },
        { from: 'app', to: 'rtc', type: 'event', label: 'Media → WebRTC' },
      ],
      metrics: { 'Nguyên tắc vàng': 'Đơn giản nhất mà đủ mạnh', 'Hoàn thành': 'Trọn bộ Module 05' },
    },
  ],
  theory: {
    intro:
      'Mỗi giao thức Real-time trong Module 5 đều ra đời để giải quyết một bài toán kỹ thuật cụ thể với những đánh đổi rõ ràng về độ trễ, băng thông, khả năng đi qua tường lửa và chi phí hạ tầng. Chọn sai công nghệ dẫn tới một trong hai thảm họa quen thuộc: **Under-engineering** (dùng Short Polling 1 giây cho app chat gây sập Database) hoặc **Over-engineering** (dựng cụm WebSocket + Redis phức tạp cho một bảng tỷ giá 10 phút mới đổi một lần).',
    beginnerAnalogy: {
      headline: 'Chọn công nghệ Real-time giống chọn "Phương tiện di chuyển" đúng với quãng đường!',
      story:
        '- **Short Polling** giống đi bộ sang sạp báo đầu ngõ mỗi sáng mua tờ báo mới — cực đơn giản, gần như miễn phí, nhưng đừng bắt người giao cơm nóng đi bộ kiểu đó mỗi giây!\n- **Long-polling** giống đặt món ở quán quen rồi ngồi chờ đúng lúc bếp nấu xong thì bê ra liền một lần rồi về.\n- **SSE** giống đăng ký đài phát thanh giao tin thẳng vào loa nhà bạn ngay khi có thông báo mới (**1 chiều** từ tòa soạn xuống).\n- **WebSocket** giống bộ đàm 2 chiều mở thông suốt giữa hai tài xế chạy cùng đoàn (**2 chiều** nói qua nói lại tức thì).\n- **WebRTC** giống đứng gọi mặt đối mặt trực tiếp không qua tổng đài (**Peer-to-Peer**, truyền hình ảnh/giọng nói siêu nhanh).\n- **Push Notification (FCM/APNs)** giống chuông cửa reo to đánh thức bạn dậy khi bạn đang ngủ say và tắt đèn (khóa màn hình điện thoại)!',
      mapping: [
        { realLife: 'Thỉnh thoảng đi bộ sang sạp báo hỏi tin mới', techConcept: 'Short Polling + `ETag` + CDN', meaning: 'Rẻ nhất, stateless hoàn toàn, tận dụng được CDN Cache cho dữ liệu đổi chậm (≥ 15–60s).' },
        { realLife: 'Đài phát thanh phát tin 1 chiều liên tục tới người nghe', techConcept: 'SSE (`text/event-stream`)', meaning: 'Thuần HTTP/2, tự reconnect với `Last-Event-ID`, chuẩn mực cho AI streaming, bảng giá, log.' },
        { realLife: 'Bộ đàm 2 chiều mở liên tục không cần bấm gọi lại', techConcept: 'WebSocket (`wss://`)', meaning: 'Full-duplex 2 chiều siêu nhẹ (2–14 byte/frame), gửi Binary, chuẩn cho Chat, Game, Co-editing.' },
        { realLife: 'Nói chuyện mặt đối mặt trực tiếp không qua trung gian', techConcept: 'WebRTC (UDP/SRTP)', meaning: 'Độ trễ cực thấp < 100 ms, bỏ qua gói vỡ, chuẩn cho Audio/Video Call & chia sẻ màn hình.' },
        { realLife: 'Chuông cửa reo đánh thức khi đang tắt đèn đi ngủ', techConcept: 'Mobile Push (APNs / FCM)', meaning: 'Kênh duy nhất đánh thức điện thoại khi người dùng đã tắt app hoặc khóa màn hình.' },
      ],
    },
    sections: [
      {
        heading: '1. Hai thái cực chết người: Under-engineering vs Over-engineering',
        paragraphs: [
          'Rất nhiều kỹ sư trẻ mặc định đánh đồng cụm từ "Real-time" với việc cài ngay `socket.io` hoặc dựng cụm WebSocket. Thực tế vận hành chứng minh việc giữ **stateful persistent connections** (hàng trăm nghìn kết nối TCP mở liên tục) đắt đỏ và phức tạp hơn HTTP stateless rất nhiều: bạn phải lo cấu hình Sticky Session, giới hạn File Descriptors của Linux, triển khai cụm Redis Pub/Sub/Kafka để đồng bộ giữa các máy chủ, xây cơ chế Heartbeat dọn kết nối ma và xử lý bão tái kết nối mỗi khi deploy code mới.',
          'Ngược lại, nếu một hệ thống chat 50.000 người dùng lại dùng Short Polling mỗi 1 giây, Database sẽ phải hứng 50.000 truy vấn mỗi giây mà 98% trong số đó trả về mảng rỗng!',
          'Chìa khóa của kỹ sư Senior là **định lượng rõ 4 thông số** trước khi viết dòng code đầu tiên: (1) Độ trễ tối đa chấp nhận được; (2) Tỷ lệ dữ liệu dùng chung (có cache được trên CDN không); (3) Số chiều trao đổi & loại dữ liệu (Text vs Binary vs Audio/Video); và (4) Trạng thái thiết bị (Web, Mobile mở hay khóa màn hình).',
        ],
      },
      {
        heading: '2. Cây quyết định 5 nhánh bỏ túi chuẩn System Design',
        paragraphs: [
          'Mỗi khi nhận một yêu cầu tính năng mới hoặc bước vào vòng phỏng vấn System Design, hãy đi tuần tự từ trên xuống dưới theo 5 nhánh sau để loại trừ nhanh và chọn ra công nghệ tối ưu nhất:',
        ],
        code: {
          language: 'text',
          caption: 'Cây quyết định chọn công nghệ Real-time chuẩn Senior Engineer',
          content: `[Bắt đầu] Tính năng cần đẩy dữ liệu mới tới người dùng?
  ├─ (1) Người dùng đang khóa màn hình / tắt App trên iOS & Android?
  │       └─▶ BẮT BUỘC dùng Push Notification (APNs / FCM) để đánh thức!
  │           (Lưu ý: chỉ báo tóm tắt <= 4 KB; khi mở app thì sync từ API/WS)
  │
  ├─ (2) Cần truyền Audio / Video / Chia sẻ màn hình trực tiếp (< 150 ms)?
  │       └─▶ Dùng WebRTC (P2P cho 1-1, SFU + Simulcast cho nhóm > 4 người)
  │
  ├─ (3) Chấp nhận trễ >= 15-60 giây HOẶC hàng trăm nghìn user xem chung 1 dữ liệu?
  │       └─▶ Dùng Short Polling + ETag + CDN Edge Cache (Rẻ & Scale vô hạn!)
  │
  ├─ (4) Cần tức thì (< 1 giây) nhưng chỉ 1-2 sự kiện hiếm (vd: chờ quét VietQR)?
  │       └─▶ Dùng Long-polling hoặc SSE (có fallback Polling qua mạng ngân hàng)
  │
  └─ (5) Cần truyền liên tục tức thì (< 1 giây):
          ├─ Chủ yếu 1 chiều (Server -> Client) & dạng Text/JSON?
          │     └─▶ Dùng SSE (HTTP/2) — đơn giản, tự reconnect, qua mọi proxy!
          └─ 2 chiều dồn dập (Chat, GPS, Game) HOẶC cần gói Binary/Protobuf?
                └─▶ Dùng WebSocket (+ Redis Pub/Sub + Heartbeat + Outbox)`,
        },
      },
      {
        heading: '3. Ma trận quyết định 8 tình huống thực chiến tại Việt Nam',
        paragraphs: [
          'Hãy đối chiếu 8 bài toán quen thuộc hằng ngày của người Việt để kiểm chứng cách áp dụng Cây quyết định ở trên vào thực tế sản xuất:',
        ],
        table: {
          headers: ['Tình huống thực tế', 'Công nghệ tối ưu', 'Lý do kiến trúc cốt lõi'],
          rows: [
            ['1. Chat Zalo / Messenger (gõ phím, đã xem, gửi tin 2 chiều)', 'WebSocket + FCM/APNs khi tắt app', 'Giao tiếp 2 chiều tần suất cao < 100 ms; kèm SQLite Outbox chống mất tin dưới hầm'],
            ['2. ChatGPT / Trợ lý AI gõ từng chữ trả lời', 'SSE (`fetch` POST + `ReadableStream`)', 'Client chỉ gửi 1 prompt rồi nhận text 1 chiều; chạy thuần HTTP/2 rất nhẹ và dễ qua proxy'],
            ['3. Tài xế Grab đẩy GPS lên & nhận lệnh nổ cuốc xe', 'WebSocket (hoặc MQTT) + FCM dự phòng', 'Tài xế gửi và nhận liên tục 2 chiều trên 4G; cần frame nhỏ gọn tiết kiệm pin và dung lượng'],
            ['4. Gọi video Google Meet / Zalo Call / Khám bệnh từ xa', 'WebRTC (P2P 1-1, SFU cho phòng đông)', 'Chạy UDP bỏ qua gói vỡ tránh đứng hình, mã hóa bắt buộc DTLS-SRTP, có TURN TLS 443 dự phòng'],
            ['5. Thông báo biến động số dư Vietcombank / MoMo', 'Push Notification (APNs/FCM) + SSE Web', '99% thời gian khách đang khóa điện thoại; trên Internet Banking web chỉ cần đẩy 1 chiều'],
            ['6. Bảng giá vàng SJC / Tỷ giá ngoại tệ / Báo trực tiếp bóng đá', 'Short Polling (15–60s) + CDN Cache + `ETag`', 'Dữ liệu giống hệt nhau cho hàng trăm nghìn người xem → CDN hấp thụ 99,99% tải với giá gần 0đ'],
            ['7. Bảng giá chứng khoán SSI / Crypto nhảy 10 lần/giây', 'SSE (chỉ xem) hoặc WebSocket Binary (đặt lệnh)', 'Tần suất đẩy cực cao cần overhead nhỏ nhất; dùng Binary/Protobuf khi cần tối ưu băng thông tối đa'],
            ['8. Màn hình chờ quét mã thanh toán VietQR (tối đa 10 phút)', 'Long-polling hoặc SSE (+ fallback Polling)', 'Vòng đời ngắn, chỉ có đúng 1 sự kiện `PAID`, cần ổn định 100% qua tường lửa ngân hàng'],
          ],
        },
      },
      {
        heading: '4. So sánh nhanh Chi phí vận hành, Khả năng Scale & Nguyên tắc tái sử dụng kênh',
        paragraphs: [
          'Ngoài tính năng kỹ thuật, một quyết định kiến trúc tốt phải tính đến **chi phí vận hành lâu dài (TCO)** cho đội ngũ DevOps/SRE. Bảng dưới đây tổng hợp bức tranh toàn cảnh 5 công nghệ để bạn dễ dàng bảo vệ phương án trước Tech Lead hoặc CTO:',
        ],
        table: {
          headers: ['Công nghệ', 'Tận dụng CDN Cache?', 'Độ khó Scale nhiều Server', 'Vượt Firewall công ty', 'Tình huống dễ bị lạm dụng'],
          rows: [
            ['Short Polling', 'Có (Xuất sắc)', 'Rất dễ (Stateless 100%)', 'Tuyệt đối (HTTP chuẩn)', 'Dùng chu kỳ 1s cho chat làm nổ Database'],
            ['Long-polling', 'Không (từng user riêng)', 'Trung bình (giữ nhiều request chờ)', 'Tuyệt đối (HTTP chuẩn)', 'Dùng cho dữ liệu bắn 10 lần/giây gây tạo request liên tục'],
            ['SSE (HTTP/2)', 'Không (trừ Edge fan-out)', 'Dễ–Trung bình (cần tắt proxy buffering)', 'Rất tốt (HTTP/2 chuẩn)', 'Cố nhồi luồng 2 chiều tần suất cao hoặc gửi Binary thô'],
            ['WebSocket', 'Không', 'Khó (Sticky Session + Redis Pub/Sub + Heartbeat)', 'Tốt (nhưng 1 số proxy cũ chặn Upgrade)', 'Dùng cho bảng tin/giá vàng cập nhật vài phút/lần'],
            ['WebRTC', 'Không (P2P / SFU Edge)', 'Khó nhất (Signaling + STUN + TURN + SFU)', 'Cần TURN over TLS cổng 443', 'Dùng cho thông báo text đơn giản thay vì SSE/WS'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy Over-engineering: Mở 500.000 WebSocket cho trang báo điện tử chỉ để báo bài mới',
        scenario: 'Một trang báo lớn có 500.000 độc giả online cùng lúc. Nhóm dev mở 500.000 kết nối WebSocket chỉ để đẩy thông báo "Vừa có bàn thắng phút 75" (10 phút mới có 1 sự kiện và mọi độc giả đều nhận đúng 1 câu chữ y hệt nhau).',
        impact: 'Phải thuê cụm 15 máy chủ WebSocket + Redis đắt đỏ chỉ để nuôi 500.000 kết nối TCP rảnh rỗi; mỗi lần deploy bản vá làm 500.000 máy cùng rớt và tạo bão tái kết nối.',
        mitigation: 'Dùng **Short Polling 15 giây đi qua CDN** (`Cache-Control: public, max-age=10` + `ETag`). Toàn bộ 500.000 độc giả nhận phản hồi trực tiếp từ CDN Edge tại Việt Nam, Server gốc gần như rảnh rỗi 0% CPU!',
      },
      {
        title: 'Lạm dụng Push Notification (FCM/APNs) làm kênh truyền dữ liệu chính khi đang mở App',
        scenario: 'Để đỡ phải viết WebSocket, lập trình viên gửi toàn bộ nội dung tin nhắn chat và cập nhật đơn hàng qua FCM ngay cả khi người dùng đang mở ứng dụng trên màn hình.',
        impact: 'FCM/APNs là dịch vụ **Best-Effort** (có thể bị hệ điều hành gom trễ 10–60 giây để tiết kiệm pin, có thể rớt gói im lặng, giới hạn payload 4 KB và không hoạt động trên một số dòng Android nội địa không có Google Play Services).',
        mitigation: 'Chỉ coi Push Notification là **chiếc chuông đánh thức** khi app đang ở chế độ nền hoặc khóa máy. Khi app ở Foreground (hoặc vừa được đánh thức dậy), luôn đồng bộ dữ liệu chính xác trực tiếp từ Backend qua WebSocket/HTTP.',
      },
      {
        title: 'Flash Sale 12:00 trưa: 300.000 người xem đồng hồ đếm ngược & số lượng tồn kho còn lại',
        scenario: 'Sàn thương mại điện tử muốn hiển thị số lượng sản phẩm còn lại nhảy theo từng giây cho 300.000 khách đang canh săn mã giảm giá.',
        impact: 'Nếu mở 300.000 WebSocket và mỗi lần có 1 người mua lại fan-out cập nhật tới 300.000 máy (500 đơn/giây × 300.000 = 150 triệu bản tin/giây!), hệ thống sẽ nổ tung ngay giây đầu tiên!',
        mitigation: 'Đồng hồ đếm ngược chạy cục bộ bằng đồng hồ trình duyệt (chỉ đồng bộ lệch giờ 1 lần lúc tải trang), còn số lượng tồn kho hiển thị cập nhật bằng **Short Polling 3–5 giây qua CDN Cache** (tính gần đúng là hoàn toàn đủ cho UI; chỉ kiểm tra tồn kho chính xác tuyệt đối lúc khách bấm Đặt hàng).',
      },
      {
        title: 'Mạng ngân hàng / doanh nghiệp chặn WebSocket Upgrade mà không có cơ chế Fallback',
        scenario: 'Ứng dụng web SaaS dùng WebSocket thuần để đẩy thông báo duyệt chứng từ, nhưng khi triển khai vào một số tập đoàn dùng tường lửa proxy cũ chuyên lọc HTTP, gói `101 Switching Protocols` bị chặn đứng.',
        impact: 'Khách hàng doanh nghiệp không nhận được bất kỳ cập nhật nào mà không hiểu lý do.',
        mitigation: 'Thiết kế tầng vận chuyển có **Auto-Fallback** (ví dụ ưu tiên `wss://` cổng 443, nếu bắt tay thất bại sau 3 giây thì tự động hạ xuống **SSE** hoặc **Long-polling** qua HTTPS chuẩn).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phản xạ đầu tiên khi PM yêu cầu "Làm tính năng này cập nhật Real-time nhé!"',
        junior: 'Cài ngay `socket.io` vào dự án mà không hỏi rõ yêu cầu nghiệp vụ, độ trễ hay số lượng người dùng.',
        senior: 'Hỏi ngược lại 4 câu chốt hạ: *(1) Chấp nhận trễ tối đa bao nhiêu giây? (2) Dữ liệu riêng từng người hay chung cho tất cả (cache CDN được không)? (3) 1 chiều hay 2 chiều? (4) Có cần báo khi khóa điện thoại không?* rồi mới chốt giải pháp tối giản nhất.',
      },
      {
        topic: 'Thêm tính năng thông báo chuông 1 chiều vào app ĐÃ có sẵn kênh WebSocket cho Chat',
        junior: 'Học thuộc máy móc "1 chiều thì dùng SSE" nên mở thêm hẳn một kết nối SSE thứ hai song song với kết nối WebSocket đang chạy.',
        senior: 'Nhìn vào bối cảnh toàn hệ thống: Client ĐÃ duy trì sẵn 1 kết nối WebSocket ổn định → chỉ cần thêm 1 loại sự kiện `event: "notification"` đi chung trên socket đó để tiết kiệm 50% số kết nối TCP, RAM và pin thiết bị!',
      },
      {
        topic: 'Thiết kế kiến trúc cho một Siêu ứng dụng có nhiều tính năng thời gian thực',
        junior: 'Nhét toàn bộ mọi thứ (chat, gọi điện, tải ảnh, đồng bộ bảng tin) vào chung 1 kết nối WebSocket duy nhất.',
        senior: 'Phân tách chuẩn theo đặc tính giao thức: REST/HTTP + CDN cho nội dung tĩnh/CRUD/upload ảnh, WebSocket cho Chat/Dispatch 2 chiều, SSE cho AI/Stream 1 chiều, WebRTC cho Audio/Video Call và APNs/FCM cho Background Push.',
      },
      {
        topic: 'Lập bảng giám sát (Monitoring) trước khi golive hệ thống Real-time',
        junior: 'Chỉ theo dõi chỉ số RPS (Requests per Second) và CPU giống website CRUD thông thường.',
        senior: 'Theo dõi bộ chỉ số đặc thù của kết nối dài hạn: `Active Concurrent Connections`, `Memory per Connection`, `File Descriptors Usage`, `Message Fan-out Latency` và `Reconnect Rate` để phát hiện sớm rớt mạng diện rộng.',
      },
    ],
    myths: [
      {
        myth: 'Công nghệ càng mới và phức tạp (như WebRTC hay WebSocket) thì lúc nào cũng tốt hơn Polling và SSE.',
        truth:
          'Sai! Trong kỹ thuật hệ thống, công nghệ tốt nhất là **công nghệ đơn giản nhất thỏa mãn đủ yêu cầu với chi phí vận hành thấp nhất**. Short Polling qua CDN có thể phục vụ 10 triệu độc giả dễ hơn WebSocket gấp trăm lần khi dữ liệu đổi chậm và giống nhau cho mọi người.',
      },
      {
        myth: 'Một ứng dụng web hoặc mobile chỉ được chọn duy nhất 1 công nghệ Real-time cho toàn bộ hệ thống.',
        truth:
          'Các hệ thống lớn như Grab, Zalo, Shopee hay Facebook đều dùng **kiến trúc lai (Hybrid)** — kết hợp đồng thời WebSocket, WebRTC, SSE, Polling/CDN và Push Notification, mỗi công cụ giải quyết đúng thế mạnh của mình.',
      },
      {
        myth: 'WebSocket và SSE chạy tốt trên điện thoại ngay cả khi người dùng khóa màn hình bỏ túi suốt nhiều giờ.',
        truth:
          'Hệ điều hành iOS và Android cực kỳ nghiêm ngặt về pin nên sẽ đóng băng ứng dụng và cắt socket nền chỉ sau ~30 giây khóa màn hình. Muốn báo tin lúc khóa máy, bắt buộc phải tích hợp **APNs (Apple)** và **FCM (Google)**.',
      },
      {
        myth: 'Nếu chỉ có 1.000 người dùng xem trực tiếp thì cứ dùng Short Polling mỗi 1 giây cũng không sao.',
        truth:
          '1.000 người × 1 request/giây = 1.000 RPS liên tục 24/7 = 86,4 triệu request/ngày! Nếu mỗi request lại đi qua xác thực JWT và truy vấn Database không cache, chi phí DB sẽ đội lên cực lớn trong khi chỉ cần đổi sang SSE hoặc tăng chu kỳ Polling + Cache là giảm tải 95%.',
      },
    ],
    references: [
      { label: 'Ably Engineering — WebSockets vs SSE vs Long-Polling vs WebRTC', url: 'https://ably.com/blog/websockets-vs-sse' },
      { label: 'MDN — Choosing and Using WebSockets, SSE and WebRTC', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API' },
      { label: 'Firebase Cloud Messaging (FCM) — Kiến trúc gửi Push Notification chuẩn Mobile', url: 'https://firebase.google.com/docs/cloud-messaging/fcm-architecture' },
      { label: 'Apple Developer — APNs (Apple Push Notification service) Overview', url: 'https://developer.apple.com/documentation/usernotifications/setting_up_a_remote_notification_server' },
    ],
  },
  realWorld: [
    {
      app: 'Grab Super-App',
      tag: 'Hybrid Real-time Architecture',
      title: 'Cách Grab phối hợp nhịp nhàng 4 cơ chế Real-time trong một chuyến xe duy nhất',
      story:
        'Chỉ trong 15 phút bạn đặt một chuyến GrabBike, 4 công nghệ khác nhau đang âm thầm phối hợp: (1) Màn hình theo dõi vị trí tài xế di chuyển trên bản đồ và khung chat tài xế chạy trên **kênh 2 chiều bền bỉ (WebSocket / MQTT)** để truyền liên tục trên sóng 4G; (2) Khi bạn bấm nút gọi miễn phí cho tài xế ngay trong app, Grab mở kênh **WebRTC (VoIP)** chạy UDP độ trễ dưới 80 ms; (3) Khi bạn khóa màn hình chờ tài xế tới cổng, hệ thống bắn **FCM/APNs Push Notification** (*"Tài xế đã đến điểm đón"*); (4) Toàn bộ biên lai, lịch sử chuyến đi và danh sách mã khuyến mãi tải bằng **REST API HTTP** có cache.',
      takeaway: 'Không có viên đạn bạc nào cho mọi tính năng — kiến trúc trưởng thành luôn dùng đúng công cụ cho đúng việc.',
    },
    {
      app: 'VNExpress / Tường thuật bóng đá',
      tag: 'Polling + CDN Edge Scale',
      title: 'Cách chịu tải 400.000 độc giả xem tường thuật chung kết AFF Cup mà Server gốc gần như ngủ yên',
      story:
        'Trong trận chung kết đội tuyển Việt Nam, hơn 400.000 độc giả cùng mở trang tường thuật trực tiếp bằng chữ (mỗi phút phóng viên mới cập nhật 1–2 diễn biến mới, và toàn bộ 400.000 người đọc đúng 1 nội dung giống hệt nhau). Thay vì nuôi cụm hàng chục máy chủ WebSocket tốn hàng chục nghìn USD, trang báo chỉ cần cho trình duyệt gọi **Short Polling mỗi 15 giây** tới một file JSON tĩnh đặt sau **CDN Cache (`max-age=10`)** kèm `ETag`. 99,99% lưu lượng bị CDN hấp thụ sạch với chi phí rẻ hơn 95% so với WebSocket!',
      takeaway: 'Khi **nhiều người cùng xem 1 dữ liệu đổi chậm (One-to-Many Broadcast)**, Polling + CDN Cache luôn đánh bại WebSocket về độ đơn giản và chi phí.',
    },
    {
      app: 'ChatGPT & Vietcombank Digibank',
      tag: 'SSE vs Push Notification',
      title: 'Hai bài toán "chỉ đẩy 1 chiều" nhưng cần hai công nghệ hoàn toàn khác nhau',
      story:
        'Cả ChatGPT (gõ từng từ câu trả lời) lẫn Vietcombank (báo biến động số dư `+5.000.000đ`) đều là luồng dữ liệu **1 chiều từ Server xuống người dùng**. Tuy nhiên, người dùng ChatGPT đang mở sẵn trình duyệt chăm chú nhìn màn hình nên **SSE (`text/event-stream`)** qua HTTP/2 là hoàn hảo nhất. Ngược lại, 99% thời điểm bạn nhận tiền chuyển khoản là lúc điện thoại đang khóa màn hình trong túi quần — nên Vietcombank bắt buộc gửi qua **APNs/FCM Push Notification** (và chỉ dùng SSE/WebSocket khi khách đang mở sẵn trang web thu ngân tại quầy).',
      takeaway: 'Cùng là luồng 1 chiều, nhưng trạng thái thiết bị (**đang mở màn hình** vs **đã khóa máy**) sẽ quyết định chọn SSE hay Push Notification.',
    },
  ],
  lab: {
    summary: 'Mở **Realtime Simulator** ngay trong Tab ④ để cho 4 công nghệ (Short Polling, Long-polling, SSE, WebSocket) thi đấu trực diện trên cùng một kịch bản sự kiện, sau đó dùng Windows PowerShell (`curl.exe`) và Chrome DevTools kiểm chứng cách các ứng dụng lớn ngoài đời thật đã chọn giao thức nào.',
    tools: ['Realtime Simulator', 'Chrome DevTools (Network Tab)', 'Windows PowerShell (curl.exe)'],
    steps: [
      {
        title: 'Bước 1: Chạy thực nghiệm đối đầu 4 giao thức trên Realtime Simulator',
        instruction: 'Chuyển sang **Realtime Simulator** ở ngay bên trên, lần lượt chọn 4 chế độ **Short Polling**, **Long-polling**, **SSE** và **WebSocket** trên cùng một kịch bản phát sự kiện. Ghi lại 3 chỉ số sau 20 giây: Tổng số Request HTTP, Độ trễ nhận tin trung bình và Lượng Header lãng phí.',
        expectedOutput: 'Short Polling tạo nhiều request rỗng nhất và trễ cao nhất; Long-polling giảm request nhưng vẫn phải mở lại kết nối sau mỗi tin; SSE và WebSocket đạt độ trễ gần như tức thì với duy nhất 1 kết nối TCP.',
        tip: 'Hãy thử bật thêm sự kiện liên tiếp tần suất cao trên Simulator để thấy rõ điểm bùng phát khi Long-polling bắt đầu kém hiệu quả hơn SSE/WebSocket!',
      },
      {
        title: 'Bước 2: Kiểm chứng sức mạnh của Short Polling + ETag (304 Not Modified) bằng curl.exe',
        instruction: 'Mô phỏng một trang tin tức/bảng giá vàng dùng Polling có điều kiện (Conditional Request). Chạy lệnh `curl.exe` trên Windows PowerShell để xem máy chủ trả về `ETag` và `Cache-Control` giúp CDN/trình duyệt tiết kiệm băng thông:',
        command: 'curl.exe -sI https://example.com',
        expectedOutput: 'HTTP/1.1 200 OK\nContent-Type: text/html\nETag: "84238dfc8092e5d9c0dac8ef93371a07:1736799080.121134"\nCache-Control: max-age=86000',
        tip: 'Khi trình duyệt gửi lại kèm header `If-None-Match` khớp với `ETag` này, Server/CDN chỉ cần trả về `304 Not Modified` (0 byte body) — cực kỳ nhẹ cho bài toán Polling!',
      },
      {
        title: 'Bước 3: Kiểm chứng kết nối SSE (text/event-stream) trực tiếp trên Windows PowerShell',
        instruction: 'Dùng `curl.exe -N` (tắt buffer) kết nối tới một luồng SSE thực tế của Wikimedia (luồng các chỉnh sửa Wikipedia trên toàn cầu diễn ra theo thời gian thực) trong 3 giây để tận mắt thấy định dạng `data:` của SSE:',
        command: 'curl.exe -N --max-time 3 -H "Accept: text/event-stream" https://stream.wikimedia.org/v2/stream/recentchange',
        expectedOutput: 'event: message\nid: [{"topic":"eqiad.mediawiki.recentchange","partition":0,"offset":...}]\ndata: {"title":"Vietnam","user":"...","wiki":"viwiki"}\n',
        tip: 'Chỉ với 1 lệnh HTTP GET thuần túy, sự kiện đã chảy 1 chiều liên tục về máy bạn kèm sẵn `id:` phục vụ tự động nối lại bằng `Last-Event-ID`!',
      },
      {
        title: 'Bước 4: Thám tử giao thức — Soi tận mắt lựa chọn của ChatGPT, Zalo Web và Google Meet',
        instruction: 'Mở Chrome DevTools (**F12**) → tab **Network** khi sử dụng 3 ứng dụng quen thuộc: (1) Gửi 1 câu hỏi cho **ChatGPT** và tìm request có kiểu `eventsource` hoặc header `text/event-stream`; (2) Mở **Zalo Web** và bấm bộ lọc **WS** để thấy kết nối `101 Switching Protocols`; (3) Mở **Google Meet** rồi vào tab mới gõ `chrome://webrtc-internals` để thấy luồng UDP/ICE.',
        expectedOutput: 'ChatGPT dùng SSE (text/event-stream), Zalo Web dùng WebSocket (101 Switching Protocols), Google Meet dùng WebRTC (UDP/SRTP + SFU).',
      },
    ],
    reflectionQuestions: [
      'Với trang Flash Sale 12:00 trưa cần hiển thị số lượng tồn kho còn lại cho 300.000 người xem cùng lúc, tại sao Short Polling qua CDN (cache 3–5 giây) lại an toàn và rẻ hơn WebSocket rất nhiều?',
      'Nếu ứng dụng web của bạn ĐÃ mở sẵn 1 kết nối WebSocket ổn định cho tính năng Chat, bạn có nên dựng thêm một kênh SSE riêng chỉ để nhận thông báo chuông 1 chiều không? Vì sao?',
      'Khi nào một hệ thống WebSocket chuẩn Production nên thiết kế sẵn cơ chế tự động Fallback xuống SSE hoặc Long-polling?',
      'Vì sao các ứng dụng ngân hàng tại Việt Nam không thể chỉ dùng WebSocket hoặc SSE để báo biến động số dư cho khách hàng trên điện thoại?',
    ],
  },
  quiz: [
    {
      id: 'm5-06-q1',
      kind: 'single',
      prompt: 'Một ngân hàng muốn đẩy thông báo "Biến động số dư +10.000.000đ" tới điện thoại khách hàng ngay cả khi họ đã tắt app và khóa màn hình suốt 3 tiếng. Công nghệ nào BẮT BUỘC phải dùng?',
      options: [
        'WebSocket (`wss://`) kết hợp Ping Heartbeat mỗi 15 giây để ngăn iOS/Android đóng băng socket',
        'SSE trên HTTP/2 kèm header `Last-Event-ID` chạy trong Service Worker nền của hệ điều hành',
        'Adaptive Polling chu kỳ 60 giây chạy ngầm kết hợp `ETag` để tiết kiệm pin tối đa',
        'Mobile Push Notification (APNs cho iOS và FCM cho Android)',
      ],
      correctIndex: 3,
      explanation: 'Khi app bị đóng hoặc điện thoại khóa màn hình, hệ điều hành iOS/Android sẽ cắt mọi kết nối WebSocket/SSE nền để tiết kiệm pin; chỉ dịch vụ Push của hệ điều hành (APNs/FCM) mới đánh thức được thiết bị.',
    },
    {
      id: 'm5-06-q2',
      kind: 'single',
      prompt: 'Tính năng nào sau đây phù hợp NHẤT với Server-Sent Events (SSE) trên HTTP/2?',
      options: [
        'Streaming từng từ câu trả lời AI và đẩy log tiến trình build 1 chiều trên web',
        'Gọi video nhóm 20 người bật camera đồng thời với yêu cầu độ trễ dưới 150 mili-giây trên 4G',
        'Game hành động nhiều người chơi 60 fps trao đổi liên tục gói tọa độ nhị phân theo cả hai chiều',
        'Đẩy biến động số dư ngân hàng tới điện thoại khách hàng khi đã tắt app và khóa màn hình',
      ],
      correctIndex: 0,
      explanation: 'SSE sinh ra cho luồng văn bản 1 chiều liên tục từ Server xuống Client với độ trễ dưới 1 giây, thuần HTTP và tự động reconnect.',
    },
    {
      id: 'm5-06-q3',
      kind: 'incident',
      context: 'Một tờ báo điện tử lớn sắp tường thuật trực tiếp trận chung kết bóng đá với 400.000 độc giả cùng mở trang đọc diễn biến chữ (cập nhật trung bình 1 phút 1 dòng mới, nội dung giống hệt nhau cho mọi độc giả). Nhóm kỹ sư đề xuất thuê 40 máy chủ lớn để mở 400.000 kết nối WebSocket.',
      prompt: 'Là Tech Lead, bạn sẽ đề xuất phương án nào vừa cực kỳ đơn giản vừa cắt giảm tới 95% chi phí hạ tầng?',
      options: [
        'Dùng cụm 40 máy chủ WebSocket kèm Redis Cluster Sharded Pub/Sub để đảm bảo độ trễ dưới 20 mili-giây',
        'Dùng kiến trúc WebRTC Mesh P2P để các trình duyệt độc giả tự chuyển tiếp tin tức mới nhất cho nhau',
        'Dùng **Short Polling 15s + CDN Edge Cache (`max-age=10`) + `ETag`** để CDN gánh tải',
        'Dùng Long-polling timeout 30 giây trỏ trực tiếp về Database chính có gắn thêm Read Replica',
      ],
      correctIndex: 2,
      explanation: 'Khi 400.000 người xem chung 1 dữ liệu cập nhật chậm, CDN Edge Cache hấp thụ gần như 100% tải Polling với chi phí cực rẻ, tránh hoàn toàn cơn ác mộng quản lý 400.000 kết nối WebSocket stateful.',
    },
    {
      id: 'm5-06-q4',
      kind: 'single',
      prompt: 'Công nghệ nào là lựa chọn chuẩn xác nhất cho tính năng chat nhóm 2 chiều có hiển thị trạng thái "đang gõ...", gửi tin tức thì và hỗ trợ nén gói tin nhị phân (Protobuf)?',
      options: [
        'Server-Sent Events (SSE) trên HTTP/2 vì hỗ trợ sẵn khung nhị phân và truyền song công 2 chiều',
        'WebSocket (`wss://`) kết hợp Message Bus (Redis Pub/Sub) khi chạy nhiều node',
        'HTTP Long-polling 25 giây kết hợp `ETag` để tự động tái sử dụng hạ tầng REST API sẵn có',
        'Mobile Push Notification (FCM/APNs) để đảm bảo mọi tin nhắn đến theo đúng thứ tự tức thì',
      ],
      correctIndex: 1,
      explanation: 'WebSocket cung cấp kênh Full-Duplex 2 chiều siêu nhẹ (overhead 2–14 byte) và hỗ trợ nguyên bản cả Text lẫn Binary, tối ưu nhất cho ứng dụng Chat và điều phối 2 chiều.',
    },
    {
      id: 'm5-06-q5',
      kind: 'incident',
      context: 'Một startup làm ứng dụng chat nhóm nội bộ quyết định KHÔNG dựng WebSocket mà dùng luôn Firebase Cloud Messaging (FCM) để đẩy mọi tin nhắn chat ngay cả khi nhân viên đang mở ứng dụng trò chuyện trực tiếp. Sau 1 tuần, khách hàng khiếu nại tin nhắn thường bị trễ 15–40 giây, thỉnh thoảng bị mất hẳn tin và một số nhân viên dùng máy Android nội địa không nhận được tin nào.',
      prompt: 'Sai lầm kiến trúc cốt lõi của startup này là gì?',
      options: [
        'Do quên cấu hình TURN Server và ICE Restart nên kênh truyền của FCM bị tường lửa công ty chặn',
        'Do không bật chế độ HTTP/2 Multiplexing khiến FCM chỉ gửi được tối đa 6 tin nhắn song song',
        'Do FCM chỉ hoạt động ổn định trên mạng Wi-Fi cố định và tự động hủy gói tin khi đổi sang 4G',
        'Do lạm dụng **FCM** (kênh Best-Effort đánh thức app khóa máy) làm kênh chat chính',
      ],
      correctIndex: 3,
      explanation: 'FCM/APNs không đảm bảo thứ tự, có thể bị OS gom trễ để tiết kiệm pin và không có trên mọi thiết bị Android. Kênh chính khi mở App phải là WebSocket/HTTP có Outbox + Delta Sync; FCM chỉ dùng để báo khi khóa máy.',
    },
    {
      id: 'm5-06-q6',
      kind: 'single',
      prompt: 'Khi lựa chọn WebRTC cho tính năng gọi điện/họp trực tuyến, nhận định kiến trúc nào sau đây là ĐÚNG NHẤT?',
      options: [
        'Truyền media độ trễ thấp qua UDP + DTLS-SRTP, nhưng vẫn cần Signaling, STUN/TURN và SFU',
        'Hoạt động 100% ngang hàng không cần bất kỳ máy chủ Backend nào nên chi phí vận hành gần như bằng 0',
        'Tự động chạy trên HTTP/2 và đi xuyên qua mọi lớp CDN Edge Cache nên không bao giờ bị tường lửa chặn',
        'Chỉ phù hợp cho gọi thoại 1-1 vì WebRTC không hỗ trợ mở rộng lên phòng họp đông từ 5 người trở lên',
      ],
      correctIndex: 0,
      explanation: 'WebRTC tối ưu độ trễ media bằng UDP và bắt buộc mã hóa đầu-cuối, nhưng luôn đòi hỏi hạ tầng phụ trợ gồm Signaling + STUN + TURN (cùng SFU khi mở rộng họp nhóm > 4 người).',
    },
  ],
  interview: [
    {
      question: 'Trong buổi phỏng vấn System Design, hãy thiết kế nhanh luồng Real-time cho hệ thống theo dõi tài xế giao đồ ăn ShopeeFood (tài xế gửi tọa độ 3 giây/lần, khách mở app thấy xe chạy mượt trên bản đồ). Bạn chọn công nghệ gì cho 2 đầu?',
      answer:
        'Tách rõ 2 đầu vì hành vi hoàn toàn khác nhau: (1) **Đầu Tài xế ↔ Server:** dùng **WebSocket** (hoặc **MQTT** siêu tiết kiệm pin/băng thông trên mạng 4G) vì tài xế vừa đẩy tọa độ GPS lên liên tục vừa cần nhận lệnh nổ đơn/hủy đơn tức thì 2 chiều; (2) **Server → Khách hàng xem bản đồ:** luồng này chỉ 1 chiều từ Server xuống, có thể dùng **SSE** (hoặc tận dụng WebSocket sẵn có của app) chỉ subscribe đúng `driver_id` của đơn hàng hiện tại để giảm fan-out; (3) Kết hợp **FCM/APNs** để báo các mốc quan trọng (*"Tài xế đã lấy món"*, *"Tài xế sắp tới"*) khi khách đã khóa màn hình.',
    },
    {
      question: 'Nếu một ứng dụng thương mại điện tử tổ chức Flash Sale cho 200.000 người xem cùng lúc, làm sao bạn thiết kế màn hình hiển thị "Còn lại X sản phẩm" cập nhật liên tục mà không đánh sập hệ thống?',
      answer:
        'Tuyệt đối KHÔNG fan-out từng giao dịch qua WebSocket tới 200.000 kết nối (sẽ tạo hàng chục triệu bản tin mỗi giây!). Thay vào đó: (1) Tách biệt **dữ liệu hiển thị gần đúng (UI)** và **dữ liệu giao dịch chính xác (Checkout)**; (2) Cho UI dùng **Short Polling mỗi 3–5 giây** đi qua **CDN Edge Cache (`max-age=3`)** lấy số tồn kho tổng hợp từ Redis → 200.000 khách chỉ tạo ra đúng vài request/giây chạm Backend; (3) Chỉ khi khách bấm nút "Mua ngay", hệ thống mới gọi API giao dịch trừ kho nguyên tử (Atomic decrement trên Redis/DB) kèm `Idempotency-Key`.',
    },
    {
      question: 'Trong thực tế, khi nào bạn vẫn chọn SSE thay vì WebSocket, và khi nào bạn buộc phải nâng cấp từ SSE sang WebSocket?',
      answer:
        'Chọn **SSE** khi dữ liệu chủ yếu chảy 1 chiều từ Server xuống Client ở dạng Text/JSON (AI token streaming, bảng giá chỉ xem, tiến trình xử lý file, thông báo web) vì SSE chạy thuần HTTP/2, đi qua hầu hết proxy doanh nghiệp, tự reconnect kèm `Last-Event-ID` và cực kỳ dễ vận hành/debug bằng `curl.exe`. Chỉ nâng cấp sang **WebSocket** khi: (1) Client cũng cần gửi dữ liệu dồn dập lên Server (chat, game, vẽ cộng tác Figma, GPS liên tục); (2) Cần truyền dữ liệu **nhị phân (Binary/Protobuf)** không tốn 33% overhead mã hóa Base64; hoặc (3) Hệ thống cần kiểm soát chi tiết frame và cơ chế nén permessage-deflate.',
    },
  ],
  deliverable: {
    title: 'Lập Bảng đề xuất kiến trúc Real-time cho nền tảng Học trực tuyến (EdTech) đa tính năng',
    brief: `Một nền tảng học trực tuyến dự kiến phục vụ **50.000 học viên đồng thời** vào buổi tối với 5 tính năng sau:
A) Lớp học livestream tương tác 1 giáo viên – 30 học sinh bật camera và micro nói chuyện trực tiếp
B) Khung chat lớp học, giơ tay phát biểu & bảng trắng vẽ cộng tác 2 chiều
C) Trợ lý gia sư AI giải bài tập và stream từng chữ câu trả lời cho từng học sinh
D) Trang chủ hiển thị "Tổng số học viên đang học trên toàn hệ thống" (cập nhật mỗi 1 phút)
E) Nhắc lịch "Lớp học sắp bắt đầu sau 5 phút" tới điện thoại học sinh đang tắt màn hình.
Hãy chọn công nghệ Real-time tối ưu cho từng tính năng A, B, C, D, E, giải thích lý do và nêu 1 lưu ý vận hành quan trọng nhất cho mỗi tính năng.`,
    rubric: [
      '25% Chọn đúng **WebRTC + SFU** (có Simulcast + TURN TLS 443) cho A — giải thích được giới hạn của Mesh P2P ở 30 người',
      '20% Chọn đúng **WebSocket (`wss://`)** (+ Redis Pub/Sub + Heartbeat) cho B — tận dụng chung làm Signaling cho WebRTC và hỗ trợ 2 chiều/Binary',
      '20% Chọn đúng **SSE (`text/event-stream`)** qua `fetch` POST + `ReadableStream` trên HTTP/2 cho C — lưu ý tắt proxy buffering (`X-Accel-Buffering: no`)',
      '35% Chọn đúng **Short Polling 60s + CDN Edge Cache** cho D (tránh Over-engineering) và **APNs / FCM Push Notification** cho E (lưu ý giới hạn Best-Effort khi khóa máy)',
    ],
    sampleSolution: `A) Lớp học 30 camera tương tác (1 giáo viên – 30 học sinh):
- Công nghệ: WebRTC với kiến trúc SFU (LiveKit hoặc Mediasoup) + Simulcast (720p/360p/180p).
- Lý do: Mesh P2P sẽ sập CPU/băng thông upload ngay khi vượt quá 4–5 người. SFU chạy trên UDP giữ độ trễ < 150 ms và mỗi học sinh chỉ cần upload 1 luồng.
- Lưu ý vận hành: Bắt buộc có cụm TURN Server mở TLS cổng 443 cấp credential HMAC ngắn hạn để cứu ~20% học sinh dùng 4G hoặc mạng trường học có Firewall chặn UDP.

B) Khung chat lớp học, giơ tay & bảng trắng vẽ cộng tác 2 chiều:
- Công nghệ: WebSocket (wss://) phân phòng theo room_id, đồng bộ đa node bằng Redis Pub/Sub.
- Lý do: Giao tiếp 2 chiều dồn dập (đặc biệt tọa độ nét vẽ bảng trắng gửi liên tục), overhead thấp (2–14 byte/frame) và có thể dùng chung chính kênh WebSocket này làm Signaling cho WebRTC ở mục A!
- Lưu ý vận hành: Triển khai Heartbeat Ping/Pong 20 giây + Exponential Backoff kèm Full Jitter + client_msg_id chống trùng tin khi học sinh đổi mạng 4G.

C) Trợ lý gia sư AI gõ từng chữ giải bài tập:
- Công nghệ: SSE (text/event-stream) gọi qua fetch() POST + ReadableStream trên HTTP/2.
- Lý do: Luồng dữ liệu thuần 1 chiều từ Server xuống, dạng Text/UTF-8, tự tương thích HTTP/2 multiplexing mà không cần dựng thêm cụm WebSocket riêng.
- Lưu ý vận hành: Bắt buộc cấu hình X-Accel-Buffering: no trên Nginx/Reverse Proxy và nâng read_timeout để token AI hiện từng chữ tức thì thay vì bị kẹt gom thành 1 cục.

D) Bộ đếm "Tổng số học viên đang học toàn hệ thống" (cập nhật 1 phút/lần):
- Công nghệ: Short Polling mỗi 60 giây kết hợp CDN Edge Cache (Cache-Control: public, max-age=30) + ETag.
- Lý do: Toàn bộ 50.000 người xem chung đúng 1 con số cập nhật chậm; CDN hấp thụ > 99,9% tải với chi phí gần như bằng 0 (tránh bẫy Over-engineering dùng WebSocket).
- Lưu ý vận hành: Tính trước con số tổng vào Redis định kỳ mỗi 30 giây bằng worker nền, không chạy SELECT COUNT(*) trực tiếp vào Database chính.

E) Nhắc lịch học khi học sinh đang tắt/khóa màn hình điện thoại:
- Công nghệ: Mobile Push Notification (APNs cho iOS và FCM cho Android).
- Lý do: OS tự cắt mọi socket nền khi khóa màn hình nên chỉ APNs/FCM mới đánh thức được điện thoại.
- Lưu ý vận hành: Xử lý dọn dẹp device_token đã hết hạn/gỡ app định kỳ và giới hạn payload <= 4 KB; khi học sinh chạm vào thông báo mở app thì tự gọi API đồng bộ chi tiết lớp học.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu công ty bạn đã có sẵn một cụm WebSocket rất ổn định đang phục vụ tính năng Chat, nay PM muốn bổ sung thông báo chuông 1 chiều trên cùng trang web đó. Bạn sẽ dựng thêm một hệ thống SSE mới cho "đúng sách giáo khoa" hay tận dụng luôn kết nối WebSocket sẵn có?',
      expectedPoints: 'Tận dụng luôn **kênh WebSocket đang mở sẵn**! Dù xét riêng lẻ thì SSE rất đẹp cho thông báo 1 chiều, nhưng nếu Client ĐÃ duy trì sẵn một kết nối WebSocket thì ghép thêm một loại bản tin `type: "notification"` lên cùng socket đó giúp giảm 50% số kết nối TCP, tiết kiệm RAM/pin thiết bị và không phải vận hành thêm một đường ống thứ hai. Quyết định kiến trúc giỏi luôn xét tới ngữ cảnh thực tế của hệ thống!',
    },
    {
      role: 'Security Lead',
      question: 'Khi chuyển một tính năng từ REST API sang SSE hoặc WebSocket dài hạn, lỗ hổng bảo mật nào về Xác thực & Phân quyền (Authentication/Authorization) thường bị lập trình viên bỏ quên nhất?',
      expectedPoints: 'Có 3 rủi ro lớn: (1) **Token hết hạn hoặc tài khoản bị khóa giữa chừng** nhưng kết nối WebSocket/SSE mở từ trước vẫn sống nguyên và tiếp tục nhận dữ liệu nhạy cảm → phải kiểm tra lại quyền định kỳ hoặc bắn lệnh cưỡng chế ngắt kết nối khi thu hồi phiên; (2) **Lộ JWT trên URL Query String** (như `wss://api.vn/ws?token=eyJ...` vì `EventSource`/WebSocket không hỗ trợ custom header dễ dàng) làm lộ token vào Access Log/Proxy → nên dùng Cookie `HttpOnly; SameSite` hoặc vé dùng 1 lần (short-lived ticket sống 30 giây); (3) **Cross-Site WebSocket Hijacking (CSWSH)** → bắt buộc kiểm tra chặt header `Origin` trên Server lúc bắt tay Upgrade!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao khi vận hành hệ thống Real-time (SSE / WebSocket), việc chỉ đặt cảnh báo theo chỉ số "Requests per Second (RPS)" giống web truyền thống sẽ khiến đội vận hành bị mù hoàn toàn trước khi Server sập?',
      expectedPoints: 'Vì 200.000 người dùng giữ kết nối im lặng tạo ra RPS gần bằng 0, nhưng lại ngốn cạn sạch **File Descriptors (`ulimit -n`), RAM socket buffer và cổng mạng**! Do đó SRE bắt buộc phải giám sát thêm 5 chỉ số sống còn: `Active Concurrent Connections`, `Memory per Connection`, `File Descriptors Usage`, `Message Fan-out Latency (p99)` và `Reconnect Rate` (đột biến reconnect là dấu hiệu sớm nhất của rớt mạng nhà mạng hoặc crash node).',
    },
  ],
};
