import type { Lesson } from '../../types';

export const m1_04_tcp_udp: Lesson = {
  slug: 'm1-04-tcp-udp',
  module: 1,
  order: 4,
  code: '1.4',
  title: 'TCP vs UDP',
  subtitle: 'Vì sao chuyển khoản ngân hàng bắt buộc dùng TCP, còn gọi video Zalo hay game online lại thích UDP?',
  minutes: 16,
  level: 'intermediate',
  simulator: 'tcp-handshake',
  outcomes: [
    'Giải thích từng bước bắt tay 3 bước của TCP (SYN → SYN-ACK → ACK)',
    'Hiểu cách TCP đảm bảo đủ và đúng thứ tự nhờ Sequence Number, ACK và Retransmit',
    'Hiểu Head-of-Line Blocking và lý do UDP nhanh, nhẹ hơn TCP',
    'Chọn đúng TCP hoặc UDP cho từng loại ứng dụng đời thực',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client', sublabel: 'Máy của bạn', x: 180, y: 230 },
    { id: 'net', kind: 'router', label: 'Mạng Internet', sublabel: 'Có thể mất/lộn gói', x: 500, y: 230 },
    { id: 'server', kind: 'server', label: 'Server', sublabel: 'Ngân hàng / Zalo', x: 820, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'net', label: 'Wi-Fi / ISP' },
    { from: 'net', to: 'server', label: 'Cáp quang' },
  ],
  steps: [
    {
      title: 'Vấn đề: Tầng IP không hề hứa gói tin sẽ tới nơi!',
      shortTitle: 'IP không tin cậy',
      phase: 'problem',
      body: 'Tầng Internet (IP) làm việc theo kiểu "gửi đi là xong" (best-effort). Trên đường đi qua hàng chục router, gói tin có thể **bị rớt**, **đến sai thứ tự** hoặc **bị trùng lặp**.',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['net'],
      packets: [
        { from: 'client', to: 'net', type: 'request', label: 'Gói #1' },
        { from: 'net', to: 'server', type: 'lost', label: 'Gói #1 bị rớt!' },
      ],
      metrics: { 'Tầng IP đảm bảo': 'Không', 'Hậu quả': 'Hỏng file / mất tiền' },
    },
    {
      title: 'TCP bước 1: Bắt tay 3 bước — SYN',
      shortTitle: '1. SYN',
      phase: 'setup',
      body: 'Trước khi gửi bất kỳ byte dữ liệu nào, `TCP` thiết lập kết nối bằng **3-way handshake**. Đầu tiên Client gửi gói `SYN` kèm số thứ tự ban đầu (`seq=100`): "Chào Server, tôi muốn nói chuyện, ta đếm từ 100 nhé!"',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'net', type: 'syn', label: 'SYN (seq=100)' },
        { from: 'net', to: 'server', type: 'syn', label: 'SYN (seq=100)' },
      ],
      metrics: { 'Pha': 'Bắt tay (1/3)', 'Độ trễ': '+0.5 RTT' },
    },
    {
      title: 'TCP bước 2: Server đồng ý — SYN-ACK',
      shortTitle: '2. SYN-ACK',
      phase: 'setup',
      body: 'Server trả lời bằng `SYN-ACK`: xác nhận đã nghe thấy (`ack=101`) và gửi kèm số thứ tự của riêng nó (`seq=300`).',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'server', to: 'net', type: 'syn', label: 'SYN-ACK (ack=101, seq=300)' },
        { from: 'net', to: 'client', type: 'syn', label: 'SYN-ACK' },
      ],
      metrics: { 'Pha': 'Bắt tay (2/3)', 'Độ trễ': '1.0 RTT' },
    },
    {
      title: 'TCP bước 3: Client chốt — ACK (Kết nối mở!)',
      shortTitle: '3. ACK',
      phase: 'solution',
      body: 'Client gửi `ACK (ack=301)` xác nhận. Từ lúc này hai bên có một kênh song công tin cậy (ESTABLISHED). Lưu ý: mất trọn **1 RTT** trước khi gửi được byte dữ liệu đầu tiên.',
      visibleNodes: ['client', 'net', 'server'],
      packets: [
        { from: 'client', to: 'net', type: 'syn', label: 'ACK (ack=301)' },
        { from: 'net', to: 'server', type: 'syn', label: 'ESTABLISHED!' },
      ],
      metrics: { 'Trạng thái': 'ESTABLISHED', 'Chi phí mở': '1 RTT' },
    },
    {
      title: 'Khi mất gói, TCP tự phát hiện và gửi lại!',
      shortTitle: 'Tự gửi lại',
      phase: 'solution',
      body: 'Mỗi gói dữ liệu gửi đi đều phải nhận về `ACK`. Nếu gói #2 bị rớt và hết thời gian chờ (timeout), TCP tự động **gửi lại gói #2** mà ứng dụng web phía trên không cần bận tâm.',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['net'],
      packets: [
        { from: 'client', to: 'net', type: 'lost', label: 'Gói #2 rớt' },
        { from: 'client', to: 'server', type: 'request', label: 'Gửi lại #2' },
        { from: 'server', to: 'client', type: 'response', label: 'ACK #2 ✓' },
      ],
      metrics: { 'Độ tin cậy': '100% đủ & đúng thứ tự' },
      callouts: [
        {
          kind: 'good',
          text: 'TCP còn có **Flow Control** (không gửi nhanh hơn sức nhận của bên kia) và **Congestion Control** (tự giảm tốc khi mạng nghẽn).',
        },
      ],
    },
    {
      title: 'Mặt trái của TCP: Head-of-Line Blocking',
      shortTitle: 'Điểm yếu TCP',
      phase: 'problem',
      body: 'Vì TCP bắt buộc giao dữ liệu đúng thứ tự, nếu gói #2 bị rớt thì dù gói #3, #4 đã tới nơi vẫn phải **xếp hàng chờ** gói #2 được gửi lại. Với cuộc gọi video, điều này làm hình bị đứng khựng lại!',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'server', type: 'lost', label: 'Khung hình #2 rớt' },
        { from: 'client', to: 'server', type: 'event', label: '#3, #4 bị chặn chờ #2' },
      ],
      metrics: { 'Hiện tượng': 'Head-of-Line Blocking', 'Ảnh hưởng': 'Lag/đứng hình video' },
    },
    {
      title: 'UDP: Bỏ bắt tay, bỏ chờ — ưu tiên tốc độ tối đa',
      shortTitle: 'UDP siêu nhẹ',
      phase: 'solution',
      body: '`UDP` không bắt tay 3 bước, không `ACK`, không gửi lại khi mất gói. Header của UDP chỉ có **8 byte** (so với tối thiểu 20 byte của TCP). Mất 1 khung hình video? Kệ nó, hiển thị ngay khung hình tiếp theo!',
      visibleNodes: ['client', 'net', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'event', label: 'UDP Frame #1' },
        { from: 'client', to: 'server', type: 'lost', label: 'Frame #2 rớt (bỏ qua)' },
        { from: 'client', to: 'server', type: 'event', label: 'UDP Frame #3 (chạy tiếp!)' },
      ],
      metrics: { 'Header UDP': '8 bytes', 'Chi phí mở': '0 RTT' },
    },
    {
      title: 'Tóm tắt: Chọn TCP hay UDP?',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Cần **chính xác tuyệt đối** (Web HTTP/1.1–2, tải file, chuyển khoản, email) → chọn `TCP`. Cần **độ trễ cực thấp** (gọi video Zalo/Meet, game FPS, `DNS`, và cả HTTP/3 QUIC) → chọn `UDP`.',
      visibleNodes: ['client', 'net', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'TCP: Tin cậy' },
        { from: 'server', to: 'client', type: 'event', label: 'UDP: Tốc độ' },
      ],
      metrics: { 'TCP': 'Tin cậy, có thứ tự', 'UDP': 'Nhanh, nhẹ' },
    },
  ],
  theory: {
    intro:
      'Tầng Giao vận (Transport Layer) có hai cách truyền dữ liệu nổi tiếng nhất là `TCP` và `UDP`. Thay vì cố học thuộc các chữ viết tắt như `SYN`, `ACK`, `Head-of-Line Blocking`, hãy đọc câu chuyện so sánh giữa **gửi bưu phẩm bảo đảm** và **bình luận trực tiếp bóng đá** dưới đây!',
    beginnerAnalogy: {
      headline: 'TCP là "gửi bưu phẩm bảo đảm có ký nhận", còn UDP là "bình luận viên bóng đá trực tiếp"!',
      story:
        '1) **TCP (Bưu phẩm bảo đảm):** Trước khi gửi 10 thùng hàng quan trọng (như hồ sơ hợp đồng), bạn gọi điện thoại xác nhận đúng **3 câu** (Bắt tay 3 bước):\n   - Bạn: *"Alo, bên anh có nghe rõ tôi không?"* (`SYN`)\n   - Bên kia: *"Nghe rõ! Còn bên anh có nghe rõ tôi không?"* (`SYN-ACK`)\n   - Bạn: *"Nghe rõ rồi, tôi bắt đầu gửi thùng #1 nhé!"* (`ACK`)\n   Mỗi thùng tới nơi, bên kia đều phải ký giấy báo nhận (`ACK`). Nếu thùng #2 bị rớt trên đường, bên kia **khoan mở thùng #3, #4** mà đứng chờ bạn gửi lại thùng #2 xong xuôi mới mở tiếp theo đúng thứ tự (`Head-of-Line Blocking`). Rất chắc chắn, nhưng hơi chậm khi gặp sự cố!\n2) **UDP (Bình luận trực tiếp bóng đá):** Bình luận viên cứ thế nói liên tục qua micro tới hàng triệu khán giả mà không gọi điện hỏi từng người xem có nghe rõ không. Nếu sóng nhà bạn bị rè mất 1 giây câu *"Cầu thủ A chuyền bóng..."*, bình luận viên KHÔNG BAO GIỜ dừng trận đấu lại để đọc lại câu cũ — ông ấy nói tiếp ngay *"VÀO RỒI!!!"* để bạn không bị trễ nhịp!',
      mapping: [
        {
          realLife: '3 câu "Alo nghe rõ không?" trước khi nói chuyện chính',
          techConcept: 'TCP 3-Way Handshake (`SYN` → `SYN-ACK` → `ACK`)',
          meaning: 'Đảm bảo cả hai phía đều sẵn sàng gửi và nhận trước khi truyền dữ liệu thật.',
        },
        {
          realLife: 'Giấy ký nhận "Đã nhận đủ thùng số 2"',
          techConcept: '`ACK` (Acknowledgment)',
          meaning: 'Tín hiệu báo cho bên gửi biết gói tin đã tới an toàn; quá giờ không thấy ký nhận thì tự gửi lại.',
        },
        {
          realLife: 'Chưa nhận được tập 2 truyện tranh nên cất tập 3, 4 chưa đọc',
          techConcept: 'Head-of-Line Blocking',
          meaning: 'Điểm yếu cố hữu của TCP: 1 gói đến trước bị rớt sẽ chặn đứng mọi gói đến sau nó.',
        },
        {
          realLife: 'Bình luận bóng đá trực tiếp — lỡ 1 câu thì bỏ qua nghe câu mới',
          techConcept: '`UDP`',
          meaning: 'Siêu nhanh, không bắt tay, không chờ gửi lại — lý tưởng cho gọi video Zalo/Meet, game online và DNS.',
        },
      ],
    },
    sections: [
      {
        heading: 'Giải thích chậm: Flow Control và Congestion Control của TCP là gì?',
        paragraphs: [
          'Ngoài việc gửi lại khi mất gói, `TCP` còn có hai "phản xạ thông minh" cực kỳ giống đời thường:',
          '- **Flow Control (Kiểm soát luồng — nhìn sức ăn của người nhận):** Giống như bạn đang đút cháo cho em bé — em bé chưa nuốt xong (bộ đệm RAM của điện thoại đang đầy) thì bạn phải đút chậm lại, không thể đổ cả bát vào một lúc. Trong mỗi gói `ACK`, bên nhận báo luôn *"tôi còn chỗ trống bao nhiêu KB"* (`Window Size`).',
          '- **Congestion Control (Kiểm soát tắc nghẽn — nhìn tình trạng đường cao tốc):** Giống như lái xe lúc mới ra đường — ban đầu bạn chạy chậm để dò đường (`Slow Start`), thấy đường thoáng thì tăng tốc dần; nhưng hễ thấy xe phía trước phanh gấp (mất gói tin), bạn lập tức giảm tốc xuống một nửa để tránh làm đường cao tốc tắc cứng hoàn toàn!',
        ],
      },
      {
        heading: 'So sánh trực diện TCP và UDP',
        paragraphs: ['Bảng dưới đây tóm tắt các khác biệt kỹ thuật quan trọng nhất:'],
        table: {
          headers: ['Tiêu chí', 'TCP', 'UDP'],
          rows: [
            ['Kết nối', 'Hướng kết nối (bắt tay 3 bước SYN/SYN-ACK/ACK)', 'Không kết nối (gửi thẳng)'],
            ['Độ tin cậy', 'Đảm bảo đủ, đúng thứ tự, tự gửi lại khi mất', 'Không đảm bảo (best-effort)'],
            ['Kích thước Header', '20–60 bytes', 'Đúng 8 bytes'],
            ['Kiểm soát luồng & tắc nghẽn', 'Có (Flow Control & Congestion Control)', 'Không (ứng dụng tự làm nếu cần)'],
            ['Đóng kết nối', '4 bước FIN / ACK', 'Không cần đóng'],
            ['Ứng dụng tiêu biểu', 'HTTP/1.1, HTTP/2, HTTPS, SSH, SMTP, Database', 'Gọi video/thoại (WebRTC), Game online, DNS, HTTP/3 (QUIC)'],
          ],
        },
      },
      {
        heading: 'Tại sao HTTP/3 lại chuyển từ TCP sang UDP (QUIC)?',
        paragraphs: [
          'Nghe có vẻ mâu thuẫn vì web cần dữ liệu chính xác 100%! Bí quyết nằm ở giao thức **QUIC** (chạy trên UDP): Google và IETF tự xây lại cơ chế tin cậy + mã hóa TLS 1.3 ngay trên UDP, nhưng tách thành nhiều luồng độc lập để **loại bỏ Head-of-Line Blocking** của TCP. Bạn sẽ học kỹ hơn ở bài 2.7.',
        ],
      },
      {
        heading: 'Sơ đồ bắt tay 3 bước, Slow Start và đóng kết nối 4 bước (FIN)',
        paragraphs: [
          'Ngoài bắt tay 3 bước, một cơ chế cực kỳ quan trọng của TCP là **Slow Start** (khởi đầu chậm): kết nối mới mở KHÔNG gửi ngay tối đa băng thông mà bắt đầu với cửa sổ nhỏ (thường ~10 gói ≈ 14 KB) rồi tăng gấp đôi sau mỗi `RTT` cho tới khi chạm ngưỡng nghẽn. Đó là lý do các kết nối TCP ngắn (mở-đóng liên tục) chạy chậm hơn nhiều so với kết nối tái sử dụng!',
        ],
        code: {
          language: 'text',
          caption: 'Vòng đời đầy đủ một kết nối TCP (mở 3 bước → truyền → đóng 4 bước)',
          content: `Client                                       Server
  | ---- SYN (seq=100) --------------------> |  [SYN_RCVD]
  | <--- SYN-ACK (seq=300, ack=101) -------- |
  | ---- ACK (ack=301) --------------------> |  [ESTABLISHED] (Tốn 1 RTT)
  | <=== Truyền dữ liệu + ACK liên tục ====> |
  | ---- FIN ------------------------------> |  Client xong chiều gửi
  | <--- ACK ------------------------------- |
  | <--- FIN ------------------------------- |  Server xong chiều gửi
  | ---- ACK ------------------------------> |  Client vào TIME_WAIT (30-120s)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Tấn công SYN Flood (Làm tràn hàng đợi nửa mở)',
        scenario: 'Kẻ tấn công gửi hàng chục nghìn gói `SYN` với IP nguồn giả mạo rồi **không bao giờ gửi gói `ACK` thứ 3**.',
        impact: 'Hàng đợi `SYN_RCVD` của Server đầy nghẹt, khiến khách hàng thật không thể bắt tay TCP để vào web.',
        mitigation: 'Bật `SYN Cookies` trên nhân Linux và đặt lớp bảo vệ DDoS (Cloudflare/WAF) phía trước server.',
      },
      {
        title: 'Kết nối "chết im lặng" (Half-Open TCP Connection)',
        scenario: 'Điện thoại khách đang giữ kết nối TCP rồi đột ngột hết pin hoặc đi vào thang máy mất sóng — không kịp gửi gói `FIN` hay `RST`.',
        impact: 'Server vẫn tưởng kết nối đang sống mãi mãi, giữ RAM và File Descriptor vô ích cho tới khi rò rỉ bộ nhớ.',
        mitigation: 'Bắt buộc đặt **Idle Timeout** và cơ chế **Heartbeat / TCP Keepalive** ở tầng ứng dụng (đặc biệt cho WebSocket và Database pool).',
      },
      {
        title: 'TCP Reset (RST) đột ngột giữa giao dịch thanh toán',
        scenario: 'Client gửi lệnh "Chuyển tiền", Server đã trừ tiền xong nhưng gói phản hồi bị đứt kết nối (RST) do NAT timeout hoặc đổi mạng.',
        impact: 'Client tưởng lỗi nên tự bấm "Gửi lại" → trừ tiền 2 lần nếu backend không có cơ chế chống trùng!',
        mitigation: 'TCP chỉ đảm bảo tầng gói tin, KHÔNG đảm bảo nghiệp vụ "chỉ thực hiện đúng 1 lần". Giao dịch tài chính bắt buộc dùng **Idempotency Key** (học ở bài 9.2).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tin tưởng tuyệt đối vào TCP',
        junior: 'Nghĩ "đã dùng TCP rồi thì dữ liệu chắc chắn tới nơi, không cần viết timeout hay idempotency ở code".',
        senior: 'Biết TCP vẫn có thể rớt kết nối giữa chừng hoặc treo vô hạn nếu không đặt socket timeout; luôn thiết kế retry + idempotency ở tầng ứng dụng.',
      },
      {
        topic: 'Chọn giao thức cho tính năng mới',
        junior: 'Mặc định dùng TCP cho mọi thứ vì "nghe nói UDP hay mất gói".',
        senior: 'Đánh giá đúng trade-off: dữ liệu cần **chính xác** (tài chính, API) → TCP; dữ liệu cần **tươi mới & độ trễ thấp** (âm thanh, video, tọa độ game) → UDP.',
      },
    ],
    myths: [
      {
        myth: 'UDP là giao thức "kém chất lượng" hoặc "lỗi thời" nên ít dùng.',
        truth:
          'Hoàn toàn sai! Toàn bộ hệ thống `DNS` mặc định dùng UDP, gọi video Google Meet/Zalo dùng UDP, và chuẩn web mới nhất **HTTP/3 (QUIC)** cũng xây dựng trên nền UDP.',
      },
    ],
    references: [
      { label: 'RFC 9293 — Transmission Control Protocol (TCP)', url: 'https://datatracker.ietf.org/doc/html/rfc9293' },
      { label: 'RFC 768 — User Datagram Protocol (UDP)', url: 'https://datatracker.ietf.org/doc/html/rfc768' },
    ],
  },
  realWorld: [
    {
      app: 'Gọi video Zalo / Google Meet',
      tag: 'UDP thực tế',
      title: 'Vì sao mạng yếu thì tiếng bị rè 0,5 giây rồi nói tiếp, thay vì đứng im 5 giây?',
      story:
        'Trong cuộc gọi thời gian thực, một gói âm thanh từ 2 giây trước đã trở nên vô nghĩa. Nếu dùng `TCP`, máy sẽ dừng cuộc gọi để đòi gửi lại gói âm thanh cũ đó khiến cuộc trò chuyện bị trễ dồn cục. Dùng `UDP`, app bỏ qua gói bị mất để giữ nhịp trò chuyện mượt nhất có thể.',
      takeaway: 'Độ trễ thấp quan trọng hơn tính toàn vẹn tuyệt đối trong truyền thông thời gian thực.',
    },
    {
      app: 'App Ngân hàng (Vietcombank, Techcombank)',
      tag: 'TCP bắt buộc',
      title: 'Chuyển khoản không được phép rớt dù chỉ 1 chữ số',
      story:
        'Khi bạn chuyển `5.000.000 đ`, chỉ cần rớt 1 byte hay sai thứ tự gói tin là dữ liệu hỏng hoàn toàn. Giao dịch web/API ngân hàng luôn chạy qua HTTPS trên nền `TCP` (hoặc QUIC tin cậy) để đảm bảo từng byte tới đích nguyên vẹn 100%.',
      takeaway: 'Dữ liệu tài chính và tài liệu luôn cần cơ chế truyền tin cậy.',
    },
  ],
  lab: {
    summary: 'So sánh trực tiếp code server TCP (`net`) và UDP (`dgram`) bằng Node.js, đồng thời bắt gói bắt tay 3 bước trong Wireshark.',
    tools: ['Node.js', 'PowerShell', 'Wireshark'],
    folderPath: 'labs/m1-04-tcp-vs-udp',
    steps: [
      {
        title: 'Chạy thử mô phỏng TCP vs UDP ngay phía trên',
        instruction: 'Thử tick vào "Giả lập rớt gói DATA giữa đường" và chạy cả hai chế độ TCP và UDP để so sánh sự khác biệt về thời gian và kết quả.',
      },
      {
        title: 'Chạy UDP Server & Client bằng Node.js',
        instruction: 'Mở PowerShell 1 chạy `udp-server.mjs`, sau đó mở PowerShell 2 chạy `udp-client.mjs`. Chú ý: kể cả khi bạn tắt server, UDP client vẫn gửi gói tin đi mà không báo lỗi kết nối!',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-04-tcp-vs-udp\\solution\\udp-server.mjs',
        expectedOutput: 'UDP Server đang lắng nghe tại 127.0.0.1:41234',
      },
      {
        title: 'Bắt gói TCP 3-way handshake bằng Wireshark',
        instruction: 'Mở Wireshark → chọn card Wi-Fi đang dùng → gõ bộ lọc `tcp.flags.syn == 1` ở thanh Filter → mở một trang web bất kỳ. Bạn sẽ thấy cặp gói `[SYN]` và `[SYN, ACK]` hiện ra ngay lập tức!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi tắt UDP server đi, UDP client chạy vẫn không báo lỗi `ECONNREFUSED` như TCP client?',
      'Nếu một game bắn súng (FPS) dùng TCP, người chơi sẽ gặp trải nghiệm khó chịu gì khi mạng chập chờn?',
    ],
  },
  quiz: [
    {
      id: 'm1-04-q1',
      kind: 'single',
      prompt: 'Thứ tự đúng của quá trình bắt tay 3 bước (3-way handshake) trong `TCP` là gì?',
      options: [
        'ACK → SYN → FIN',
        'SYN → SYN-ACK → ACK',
        'HELLO → OK → BYE',
        'SYN → ACK → SYN-ACK',
      ],
      correctIndex: 1,
      explanation: 'Client gửi `SYN`, Server đáp `SYN-ACK`, và Client chốt bằng `ACK`.',
    },
    {
      id: 'm1-04-q2',
      kind: 'single',
      prompt: 'Ứng dụng nào dưới đây phù hợp nhất với `UDP`?',
      options: [
        'Tải file cài đặt Windows 5 GB',
        'Gửi lệnh chuyển khoản ngân hàng',
        'Gọi video trực tiếp độ trễ thấp',
        'Gửi email hợp đồng',
      ],
      correctIndex: 2,
      explanation: 'Gọi video ưu tiên độ trễ thấp, chấp nhận mất một vài khung hình hơn là bị đứng hình để chờ gửi lại.',
    },
    {
      id: 'm1-04-q3',
      kind: 'single',
      prompt: 'Hiện tượng "Head-of-Line Blocking" trong `TCP` nghĩa là gì?',
      options: [
        'Router chặn toàn bộ mạng nhà bạn',
        'Khi một gói tin đến trước bị mất, các gói đến sau dù đã tới nơi vẫn phải chờ gói bị mất được gửi lại',
        'Server không cho quá 1 người đăng nhập',
        'Trình duyệt chặn quảng cáo ở đầu trang',
      ],
      correctIndex: 1,
      explanation: 'Vì TCP đảm bảo thứ tự nghiêm ngặt, dữ liệu phía sau bị giữ lại trong bộ đệm chờ gói bị thiếu.',
    },
    {
      id: 'm1-04-q4',
      kind: 'incident',
      context: 'Một nhóm làm game đua xe online dùng TCP cho việc gửi tọa độ xe 30 lần/giây. Khi người chơi chạy 4G yếu, xe của họ đứng im 2 giây rồi bỗng dưng dịch chuyển vọt một đoạn dài.',
      prompt: 'Nguyên nhân cốt lõi và hướng khắc phục là gì?',
      options: [
        'Do màn hình người chơi có tần số quét thấp',
        'Do TCP dừng lại để gửi lại các gói tọa độ cũ bị rớt (Head-of-Line Blocking) → nên chuyển sang UDP để luôn nhận tọa độ mới nhất',
        'Do server thiếu ổ cứng SSD',
        'Do tên miền game quá dài',
      ],
      correctIndex: 1,
      explanation: 'Trong game thời gian thực, tọa độ cũ từ 1 giây trước không còn giá trị. Chuyển sang UDP giúp bỏ qua gói cũ và cập nhật vị trí mới nhất ngay lập tức.',
    },
    {
      id: 'm1-04-q5',
      kind: 'single',
      prompt: 'Kích thước phần tiêu đề (header) chuẩn của một gói `UDP` là bao nhiêu?',
      options: ['8 bytes', '20 bytes', '64 bytes', '1500 bytes'],
      correctIndex: 0,
      explanation: 'Header UDP chỉ gồm 4 trường 2-byte (Source Port, Dest Port, Length, Checksum) = đúng 8 bytes.',
    },
  ],
  interview: [
    {
      question: 'Tại sao TCP cần bắt tay 3 bước chứ không phải 2 bước?',
      answer:
        'Bắt tay 3 bước giúp **cả hai phía** đều xác nhận được cả chiều gửi lẫn chiều nhận của mình đều thông suốt, đồng thời đồng bộ số thứ tự (ISN) hai chiều. Nếu chỉ 2 bước, Server không biết Client có nhận được `SYN-ACK` của mình không (dễ bị kẹt kết nối ma từ gói cũ).',
    },
  ],
  deliverable: {
    title: 'Bảng quyết định chọn giao thức TCP hay UDP cho 4 tính năng của Super-App',
    brief: `Bạn là kỹ sư hệ thống cho một Super-App (giống Zalo + Grab). Hãy chọn **TCP** hay **UDP** cho 4 tính năng sau và giải thích rõ *tại sao* (gắn với Head-of-Line Blocking, mất gói, độ trễ, và cách xử lý ngoại lệ nếu có):
1) Nhắn tin văn bản 1-1
2) Gọi video HD giữa 2 người
3) Gửi tọa độ GPS tài xế mỗi 2 giây
4) Thanh toán hóa đơn điện nước`,
    rubric: [
      '30% Chọn đúng giao thức cho từng tính năng và nêu rõ đánh đổi (Tin cậy vs Độ trễ)',
      '25% Phân tích được hậu quả nếu chọn ngược lại (ví dụ video dùng TCP bị đứng hình do Head-of-Line Blocking)',
      '25% Xử lý ngoại lệ tầng ứng dụng (ví dụ nhắn tin TCP vẫn cần mã tin nhắn chống trùng; thanh toán cần Idempotency Key)',
      '20% Trình bày súc tích, logic',
    ],
    sampleSolution: `1) Nhắn tin văn bản 1-1 → **TCP** (qua WebSocket/TLS). Tin nhắn phải đủ từng chữ và đúng thứ tự. *Ngoại lệ:* Khi mất sóng giữa chừng, cần gắn \`client_message_id\` để gửi lại không bị lặp tin.
2) Gọi video HD → **UDP** (qua WebRTC). Ưu tiên độ trễ thấp (< 150ms); mất 1 khung hình bỏ qua ngay thay vì đứng hình chờ gửi lại như TCP.
3) Tọa độ GPS mỗi 2 giây → **UDP** (hoặc HTTP/3 QUIC) nếu cần siêu nhẹ/tần suất rất cao, nhưng thực tế nhiều app vẫn dùng **TCP/HTTPS** khi tần suất 2–5s vì dễ đi qua firewall/proxy doanh nghiệp và 2s đủ chậm để chấp nhận RTT. *Điểm cộng nếu nêu được cả 2 góc nhìn trade-off!*
4) Thanh toán hóa đơn → **Bắt buộc TCP (HTTPS)**. Sai lệch 1 byte là lỗi tài chính nghiêm trọng; kết hợp Idempotency Key để chống trừ tiền 2 lần khi rớt kết nối giữa chừng.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu TCP đã đảm bảo "không mất gói, không trùng lặp", tại sao thanh toán ngân hàng qua HTTPS/TCP vẫn có thể bị trừ tiền 2 lần?',
      expectedPoints: 'TCP chỉ đảm bảo trong phạm vi **một kết nối duy nhất còn sống**. Nếu kết nối bị đứt ngay sau khi ngân hàng đã trừ tiền nhưng trước khi điện thoại nhận được phản hồi, người dùng (hoặc app) mở một kết nối TCP mới để gửi lại → ngân hàng nhận 2 yêu cầu giống nhau!',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao các cuộc tấn công DDoS khuếch đại (Amplification Attack) lại thường lợi dụng giao thức UDP (như DNS, NTP) thay vì TCP?',
      expectedPoints: 'Vì UDP không cần bắt tay 3 bước, kẻ tấn công dễ dàng giả mạo IP nguồn (IP Spoofing) thành IP của nạn nhân rồi gửi gói hỏi nhỏ (60 bytes) khiến server trả về gói đáp lớn (3.000 bytes) dội thẳng vào nạn nhân. TCP chống trò này tự nhiên vì kẻ tấn công không nhận được SYN-ACK để hoàn tất bắt tay.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao tải 1 file 10 KB trên kết nối TCP mới lại chậm hơn rất nhiều so với tải trên kết nối đang mở sẵn?',
      expectedPoints: 'Kết nối mới phải tốn 1 RTT bắt tay TCP (+ 1 RTT cho TLS) trước khi gửi dữ liệu, và chịu TCP Slow Start (cửa sổ gửi ban đầu nhỏ). Kết nối mở sẵn bỏ qua toàn bộ chi phí bắt tay và đã có cửa sổ tắc nghẽn (cwnd) mở rộng sẵn.',
    },
  ],
};
