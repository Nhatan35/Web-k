import type { Lesson } from '../../types';

export const m1_04_tcp_udp: Lesson = {
  slug: 'm1-04-tcp-udp',
  module: 1,
  order: 4,
  code: '1.4',
  title: 'TCP vs UDP',
  subtitle: 'Vì sao chuyển khoản ngân hàng bắt buộc dùng TCP với bắt tay 3 bước, còn gọi video Zalo hay game online lại chọn UDP siêu nhẹ?',
  minutes: 20,
  level: 'intermediate',
  simulator: 'tcp-handshake',
  practicalGoal: {
    goal: 'Giúp bạn hiểu sâu cơ chế vận hành của TCP (bắt tay 3 bước, ACK, Retransmit, Flow/Congestion Control, Head-of-Line Blocking) và UDP để chọn đúng giao thức cho từng tính năng thật, đọc hiểu gói tin Wireshark và giải thích lý do HTTP/3 chuyển sang UDP.',
    applications: [
      {
        situation: 'Thiết kế kiến trúc cho ứng dụng Chat, Gọi video, Game online hoặc Thanh toán',
        howYouUseIt: 'Chọn đúng đánh đổi: cần chính xác tuyệt đối 100% từng byte (thanh toán, API, tải file) → `TCP`; cần độ trễ cực thấp và dữ liệu tươi mới (gọi video, game FPS, DNS) → `UDP`.',
      },
      {
        situation: 'Gỡ lỗi giao dịch thanh toán bị trừ tiền 2 lần hoặc kết nối bị treo vô hạn',
        howYouUseIt: 'Hiểu TCP KHÔNG đảm bảo nghiệp vụ "chạy đúng 1 lần" khi rớt mạng giữa chừng — biết cách đặt Socket Timeout, Heartbeat và Idempotency Key ở tầng ứng dụng.',
      },
      {
        situation: 'Chẩn đoán web hoặc API mở kết nối chậm trên mạng 4G bằng Wireshark',
        howYouUseIt: 'Lọc `tcp.flags.syn == 1` trong Wireshark để đo đúng thời gian 1 RTT bắt tay TCP và phát hiện gói gửi lại (`TCP Retransmission`) khi đường truyền chập chờn.',
      },
    ],
    usedBy: ['Backend Developer', 'Mobile / Game Dev', 'DevOps / SRE', 'Network Engineer'],
  },
  outcomes: [
    'Giải thích chính xác từng bước bắt tay 3 bước TCP (`SYN` → `SYN-ACK` → `ACK`) và vì sao không thể chỉ dùng 2 bước',
    'Hiểu cách `TCP` đảm bảo đủ & đúng thứ tự nhờ Sequence Number, `ACK`, Retransmit, Flow Control và Congestion Control',
    'Giải thích hiện tượng Head-of-Line Blocking, lý do `UDP` nhanh gọn hơn và cách `HTTP/3 (QUIC)` lấy ưu điểm của cả hai',
    'Tự chạy TCP & UDP Server bằng Node.js và dùng Wireshark bắt tận mắt gói bắt tay 3 bước trên máy Windows',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client', sublabel: 'Máy của bạn', x: 180, y: 230 },
    { id: 'net', kind: 'router', label: 'Mạng Internet', sublabel: 'Có thể mất / lộn gói', x: 500, y: 230 },
    { id: 'server', kind: 'server', label: 'Server', sublabel: 'Ngân hàng / Zalo', x: 820, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'net', label: 'Wi-Fi / ISP' },
    { from: 'net', to: 'server', label: 'Cáp quang' },
  ],
  steps: [
    {
      title: 'Bước 1: Vấn đề cốt lõi — Tầng IP không hề hứa gói tin sẽ tới nơi!',
      shortTitle: 'IP rớt gói',
      phase: 'problem',
      body: 'Ở bài 1.1–1.2, tầng Internet (`IP`) chỉ làm đúng một việc: dán địa chỉ rồi đẩy gói tin đi theo kiểu "cố gắng hết sức" (**best-effort**). Trên hành trình qua 15 Router, gói tin hoàn toàn có thể **bị rớt**, **đến sai thứ tự** hoặc **bị nhân đôi**. Nếu gửi lệnh chuyển tiền mà rớt 1 gói tin thì hậu quả sẽ cực kỳ thảm khốc!',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['net'],
      packets: [
        { from: 'client', to: 'net', type: 'request', label: 'Gói #1: Chuyển 5tr' },
        { from: 'net', to: 'server', type: 'lost', label: 'Gói #1 bị rớt giữa đường!' },
      ],
      metrics: { 'Tầng IP đảm bảo': 'Không (best-effort)', 'Nhu cầu': 'Cần tầng Giao vận lo' },
    },
    {
      title: 'Bước 2: TCP bước 1 — Bắt tay 3 bước mở đầu bằng gói `SYN`',
      shortTitle: '1. Gửi SYN',
      phase: 'setup',
      body: 'Để xây kênh truyền tin cậy trên nền IP hay rớt gói, **`TCP`** luôn thiết lập kết nối trước bằng **Bắt tay 3 bước (3-Way Handshake)**. Đầu tiên, Client gửi gói **`SYN`** kèm số thứ tự khởi điểm (`seq=100`): *"Alo Server, tôi muốn mở kênh nói chuyện, chiều gửi của tôi sẽ đếm từ byte 100 nhé!"*',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'net', type: 'syn', label: 'SYN (seq=100)' },
        { from: 'net', to: 'server', type: 'syn', label: 'SYN (seq=100)' },
      ],
      metrics: { 'Bắt tay TCP': 'Bước 1 / 3', 'Chi phí thời gian': '+0,5 RTT' },
    },
    {
      title: 'Bước 3: TCP bước 2 — Server đồng ý và phản hồi `SYN-ACK`',
      shortTitle: '2. SYN-ACK',
      phase: 'setup',
      body: 'Server nhận được `SYN` và trả lời bằng gói **`SYN-ACK`**: vừa xác nhận đã nghe rõ phía Client (`ack=101`, tức *"tôi sẵn sàng nhận byte 101"*), vừa gửi số thứ tự khởi điểm của riêng Server (`seq=300`) để kiểm tra xem chiều từ Server về Client có thông suốt không.',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'server', to: 'net', type: 'syn', label: 'SYN-ACK (ack=101, seq=300)' },
        { from: 'net', to: 'client', type: 'syn', label: 'SYN-ACK tới Client' },
      ],
      metrics: { 'Bắt tay TCP': 'Bước 2 / 3', 'Chi phí tích lũy': '1,0 RTT' },
    },
    {
      title: 'Bước 4: TCP bước 3 — Client chốt `ACK` → Kết nối `ESTABLISHED`!',
      shortTitle: '3. Chốt ACK',
      phase: 'solution',
      body: 'Client gửi gói **`ACK (ack=301)`** xác nhận đã nghe rõ Server. Lúc này cả hai bên đều chắc chắn cả hai chiều gửi–nhận đều thông suốt và chuyển sang trạng thái **`ESTABLISHED`**. Đánh đổi đầu tiên của TCP: bạn mất trọn **1 vòng `RTT`** trước khi gửi được byte dữ liệu web đầu tiên!',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'client', to: 'net', type: 'syn', label: 'ACK (ack=301)' },
        { from: 'net', to: 'server', type: 'syn', label: 'ESTABLISHED ✓' },
      ],
      metrics: { 'Trạng thái': 'ESTABLISHED', 'Chi phí mở kênh': 'Tốn 1 RTT' },
      callouts: [
        {
          kind: 'key',
          text: 'Tại sao phải 3 bước chứ không phải 2 bước? Nhờ gói `ACK` thứ 3, Server mới biết chắc chiều về của nó tới được Client — tránh tình trạng bị treo kết nối ma từ gói tin lạc cũ!',
        },
      ],
    },
    {
      title: 'Bước 5: Gói tin bị rớt? TCP tự phát hiện và gửi lại (Retransmit)!',
      shortTitle: 'Tự gửi lại',
      phase: 'solution',
      body: 'Mọi gói dữ liệu TCP gửi đi đều mang số thứ tự (`seq`) và phải nhận về giấy ký nhận **`ACK`**. Nếu gói #2 bị rớt trên đường cáp quang, đồng hồ đếm ngược hết giờ (Timeout) hoặc bên nhận gửi 3 `ACK` trùng lặp báo thiếu — TCP lập tức **tự gửi lại đúng gói #2** mà code web của bạn hoàn toàn không cần bận tâm!',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['net'],
      packets: [
        { from: 'client', to: 'net', type: 'lost', label: 'Gói #2 bị rớt!' },
        { from: 'client', to: 'server', type: 'request', label: 'TCP tự gửi lại #2' },
        { from: 'server', to: 'client', type: 'response', label: 'ACK #2 ✓' },
      ],
      metrics: { 'Độ tin cậy': '100% đủ & đúng thứ tự', 'Tầng ứng dụng': 'Thấy dòng byte liền mạch' },
    },
    {
      title: 'Bước 6: Flow Control & Congestion Control — Phản xạ thông minh của TCP',
      shortTitle: 'Flow & Nghẽn',
      phase: 'solution',
      body: 'TCP không chỉ gửi lại gói mất mà còn tự điều chỉnh tốc độ cực khéo: **Flow Control** nhìn dung lượng RAM còn trống của người nhận (`Window Size`) để không gửi quá nhanh làm tràn bộ đệm; còn **Congestion Control** bắt đầu chậm (**Slow Start**), tăng tốc dần khi mạng thoáng và lập tức giảm tốc một nửa khi thấy mất gói để tránh làm sập đường cao tốc Internet.',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['client', 'net'],
      packets: [
        { from: 'server', to: 'client', type: 'event', label: 'Window Size: Còn 64 KB' },
        { from: 'client', to: 'server', type: 'request', label: 'Điều chỉnh tốc độ vừa sức' },
      ],
      metrics: { 'Flow Control': 'Bảo vệ bên nhận', 'Congestion Control': 'Bảo vệ mạng chung' },
      callouts: [
        {
          kind: 'good',
          text: 'Vì cơ chế **Slow Start** (khởi đầu chậm), một kết nối TCP mới mở chạy chậm hơn rất nhiều so với kết nối tái sử dụng đã "chạy nóng máy" sẵn!',
        },
      ],
    },
    {
      title: 'Bước 7: Mặt trái của TCP — Hiện tượng "Chặn đầu hàng" (Head-of-Line Blocking)',
      shortTitle: 'Chặn đầu hàng',
      phase: 'problem',
      body: 'Chính sự kỹ tính của TCP lại tạo ra điểm yếu chí mạng cho gọi video và game online! Vì TCP bắt buộc giao dữ liệu đúng thứ tự tuyệt đối, nếu **khung hình #2 bị rớt** thì dù khung hình **#3 và #4 đã tới nơi**, TCP vẫn nhốt #3 và #4 trong bộ đệm đứng chờ gửi lại #2 xong mới chịu đưa lên màn hình — làm cuộc gọi bị đứng hình khựng lại khó chịu!',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'net', type: 'lost', label: 'Frame #2 bị rớt' },
        { from: 'client', to: 'server', type: 'error', label: 'Frame #3, #4 bị kẹt chờ #2!' },
      ],
      metrics: { 'Hiện tượng': 'Head-of-Line Blocking', 'Hậu quả': 'Đứng hình / Lag dồn cục' },
      callouts: [
        {
          kind: 'changed',
          text: 'Trong gọi video Zalo hay game bắn súng, dữ liệu từ 1 giây trước đã **hết hạn sử dụng** — dừng cả trận đấu lại để chờ gửi lại khung hình cũ là điều tối kỵ!',
        },
      ],
    },
    {
      title: 'Bước 8: UDP xuất hiện — Bỏ bắt tay, bỏ chờ, tốc độ tối đa!',
      shortTitle: 'UDP siêu nhẹ',
      phase: 'solution',
      body: '**`UDP`** (User Datagram Protocol) đi theo triết lý ngược hẳn: **không bắt tay 3 bước (0 RTT)**, không `ACK`, không gửi lại gói mất, không sắp thứ tự, phần đầu gói tin chỉ gọn đúng **8 bytes** (so với 20–60 bytes của TCP). Nếu khung hình video #2 bị rớt trên sóng 4G? Kệ nó! Màn hình phát ngay khung hình #3 giúp cuộc trò chuyện luôn trôi chảy theo thời gian thực!',
      visibleNodes: ['client', 'net', 'server'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'event', label: 'UDP #1 (Chạy luôn!)' },
        { from: 'client', to: 'net', type: 'lost', label: 'UDP #2 rớt (bỏ qua)' },
        { from: 'client', to: 'server', type: 'event', label: 'UDP #3 (Phát ngay!)' },
      ],
      metrics: { 'Header UDP': 'Đúng 8 bytes', 'Chi phí mở': '0 RTT (bắn thẳng)' },
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng nghĩ UDP "kém"',
          text: 'UDP không hề lỗi thời! Toàn bộ `DNS`, gọi video Zalo/Meet/Zoom, game online, và cả chuẩn web mới nhất **HTTP/3 (QUIC)** đều chạy trên nền `UDP`!',
        },
      ],
    },
    {
      title: 'Bước 9: Tóm tắt quy tắc chọn TCP hay UDP trong thiết kế hệ thống',
      shortTitle: 'Chọn TCP/UDP',
      phase: 'recap',
      body: 'Đứng trước một tính năng mới, chỉ cần hỏi 1 câu: *"Mất 1 gói tin có làm hỏng kết quả không?"*. Nếu **CÓ** (chuyển khoản ngân hàng, web HTTP/1.1–2, tải file, email, SSH) → chọn **`TCP`**. Nếu **KHÔNG, độ trễ thấp quan trọng hơn** (gọi video/thoại WebRTC, game online, tra cứu `DNS`, hoặc tự xây đa luồng như `QUIC`) → chọn **`UDP`**.',
      visibleNodes: ['client', 'net', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'TCP: Chính xác 100%' },
        { from: 'server', to: 'client', type: 'event', label: 'UDP: Siêu nhanh, 0 RTT' },
      ],
      metrics: { 'TCP': 'Tin cậy · Có thứ tự', 'UDP': 'Nhẹ 8B · Độ trễ thấp' },
    },
  ],
  theory: {
    intro:
      'Tầng Giao vận (Transport Layer) có hai người khổng lồ là `TCP` và `UDP`. Thay vì cố học thuộc lòng những chữ viết tắt khô khan như `SYN`, `ACK`, `Flow Control` hay `Head-of-Line Blocking`, hãy đọc câu chuyện so sánh giữa **gửi bưu phẩm bảo đảm** và **bình luận trực tiếp bóng đá** ngay dưới đây!',
    beginnerAnalogy: {
      headline: 'TCP là "gửi bưu phẩm bảo đảm có ký nhận", còn UDP là "bình luận viên bóng đá trực tiếp"!',
      story:
        '1. **TCP (Gửi bưu phẩm bảo đảm):** Trước khi chuyển 10 thùng hồ sơ hợp đồng quan trọng, bạn gọi điện thoại chốt đúng **3 câu** (Bắt tay 3 bước):\n   - Bạn: *"Alo, bên anh có nghe rõ tôi nói không?"* (`SYN`)\n   - Bên kia: *"Nghe rõ! Còn bên anh có nghe rõ tôi nói không?"* (`SYN-ACK`)\n   - Bạn: *"Nghe rõ rồi, tôi bắt đầu giao thùng #1 nhé!"* (`ACK`)\n   Mỗi thùng tới nơi, người nhận đều phải ký giấy báo nhận (`ACK`). Nếu thùng #2 bị rớt giữa đường, bên kia **khoan mở thùng #3 và #4** mà đứng chờ bạn giao lại thùng #2 xong mới mở tiếp đúng thứ tự (**Head-of-Line Blocking**). Chắc chắn tuyệt đối 100%, nhưng hơi chậm khi mạng chập chờn!\n2. **UDP (Bình luận trực tiếp bóng đá):** Bình luận viên nói liên tục qua micro tới hàng triệu khán giả mà không gọi điện hỏi từng nhà xem có nghe rõ không. Nếu sóng nhà bạn bị rè mất 1 giây câu *"Cầu thủ A chuyền bóng..."*, bình luận viên KHÔNG BAO GIỜ dừng trận đấu để đọc lại câu cũ — ông ấy hét tiếp ngay *"VÀO RỒI!!!"* để bạn không bao giờ bị trễ nhịp!',
      mapping: [
        {
          realLife: '3 câu "Alo nghe rõ nhau không?" trước khi làm việc chính',
          techConcept: 'TCP 3-Way Handshake (`SYN` → `SYN-ACK` → `ACK`)',
          meaning: 'Xác nhận cả hai chiều gửi–nhận đều thông suốt và đồng bộ số thứ tự ban đầu (`ISN`).',
        },
        {
          realLife: 'Giấy ký nhận "Đã nhận đủ thùng số 2"',
          techConcept: '`ACK` (Acknowledgment) & Retransmit',
          meaning: 'Báo cho bên gửi biết dữ liệu đã tới an toàn; quá giờ không thấy ký nhận thì tự động gửi lại.',
        },
        {
          realLife: 'Chưa nhận được tập 2 truyện tranh nên cất tập 3, 4 chưa đọc',
          techConcept: 'Head-of-Line Blocking',
          meaning: 'Điểm yếu cố hữu của TCP: 1 gói đi trước bị rớt sẽ chặn đứng mọi gói đến sau dù chúng đã tới đích.',
        },
        {
          realLife: 'Đút cháo chậm khi bé chưa nuốt vs Giảm ga khi đường cao tốc kẹt xe',
          techConcept: 'Flow Control vs Congestion Control',
          meaning: 'Flow Control bảo vệ bộ đệm bên nhận; Congestion Control bảo vệ mạng Internet chung khỏi tắc nghẽn.',
        },
        {
          realLife: 'Bình luận bóng đá trực tiếp — lỡ 1 câu thì bỏ qua nghe câu mới',
          techConcept: '`UDP` (Header 8 bytes, 0 RTT)',
          meaning: 'Siêu nhanh, không bắt tay, không chờ gửi lại — tối ưu cho gọi video Zalo/Meet, game FPS, DNS và QUIC.',
        },
      ],
    },
    sections: [
      {
        heading: '1. So sánh trực diện TCP và UDP trên 7 tiêu chí kỹ thuật cốt lõi',
        paragraphs: [
          'Cả TCP và UDP đều nằm ở Lớp 3 (Transport) của mô hình TCP/IP và đều dùng số hiệu `Port` 16 bit để phân biệt ứng dụng. Điểm khác biệt nằm hoàn toàn ở mức độ "chăm sóc" từng gói tin:',
        ],
        table: {
          headers: ['Tiêu chí', 'TCP (Transmission Control Protocol)', 'UDP (User Datagram Protocol)'],
          rows: [
            ['Thiết lập kết nối', 'Hướng kết nối (bắt tay 3 bước `SYN` / `SYN-ACK` / `ACK`, tốn 1 RTT)', 'Không kết nối (bắn thẳng gói tin, tốn 0 RTT)'],
            ['Độ tin cậy & Thứ tự', 'Đảm bảo 100% đủ byte, đúng thứ tự, tự gửi lại khi rớt gói', 'Không đảm bảo (best-effort), có thể mất hoặc sai thứ tự'],
            ['Kích thước Header', 'Tối thiểu `20 bytes` (tối đa 60 bytes nếu có Options)', 'Cố định đúng **`8 bytes`** (Src Port, Dst Port, Length, Checksum)'],
            ['Đơn vị truyền', 'Dòng byte liên tục (Byte Stream — không giữ ranh giới thông điệp)', 'Từng gói độc lập (Datagram — gửi 1 gói nhận đúng 1 gói)'],
            ['Kiểm soát luồng & nghẽn', 'Có đầy đủ **Flow Control** (`rwnd`) & **Congestion Control** (`cwnd`)', 'Không có sẵn (ứng dụng tầng trên tự cài đặt nếu cần)'],
            ['Đóng kết nối', 'Đóng 4 bước lịch sự (`FIN` / `ACK`) hoặc ngắt đột ngột (`RST`)', 'Không có trạng thái kết nối nên không cần đóng'],
            ['Ứng dụng tiêu biểu', 'HTTP/1.1, HTTP/2, HTTPS, Database, SSH, Email (SMTP), tải file', 'Gọi video/thoại (WebRTC), Game online, `DNS`, `DHCP`, **HTTP/3 (QUIC)**'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu vòng đời TCP đầy đủ: Bắt tay 3 bước, Slow Start và Đóng 4 bước',
        paragraphs: [
          'Ngoài bắt tay 3 bước tốn 1 `RTT`, một cơ chế rất hay bị bỏ qua là **TCP Slow Start**: khi kết nối vừa chuyển sang `ESTABLISHED`, TCP KHÔNG dám xả hết 100% băng thông ngay vì chưa biết đường mạng có đang nghẽn không. Nó bắt đầu với cửa sổ nghẽn nhỏ (`cwnd`, thường ~10 gói ≈ 14 KB) rồi tăng gấp đôi sau mỗi `RTT` (10 → 20 → 40 → 80 gói). Vì vậy kết nối TCP mở mới hoàn toàn luôn khởi động chậm hơn kết nối được tái sử dụng sẵn!',
          'Khi truyền xong, hai bên đóng kết nối bằng **4 bước (`FIN` → `ACK` → `FIN` → `ACK`)** vì TCP là kênh song công hai chiều: mỗi bên phải tự thông báo riêng rằng chiều gửi của mình đã xong.',
        ],
        code: {
          language: 'text',
          caption: 'Sơ đồ vòng đời đầy đủ 1 kết nối TCP (Bắt tay 3 bước → Truyền dữ liệu → Đóng 4 bước)',
          content: `Client                                           Server
  | ---- SYN (seq=100) ------------------------> |  [SYN_RCVD]
  | <--- SYN-ACK (seq=300, ack=101) ------------ |
  | ---- ACK (ack=301) ------------------------> |  [ESTABLISHED] (Tốn 1 RTT)
  |                                              |
  | ==== DATA (Slow Start: 10 → 20 → 40 gói) ==> |
  | <=== ACK + Window Size (Flow Control) ====== |
  |                                              |
  | ---- FIN ----------------------------------> |  Client đóng chiều gửi
  | <--- ACK ----------------------------------- |  Server xác nhận (vẫn gửi nốt được)
  | <--- FIN ----------------------------------- |  Server đóng chiều gửi
  | ---- ACK ----------------------------------> |  Client vào TIME_WAIT (30–120s)`,
        },
      },
      {
        heading: '3. Hiểu sâu Flow Control vs Congestion Control — Hai chiếc phanh của TCP',
        paragraphs: [
          'Người đi phỏng vấn Senior rất hay hỏi phân biệt hai cơ chế kiểm soát tốc độ của TCP. Bạn chỉ cần nhớ đối tượng mà mỗi chiếc phanh đang bảo vệ:',
        ],
        bullets: [
          '**Flow Control (Kiểm soát luồng — đầu cuối `Client ↔ Server`):** Dùng trường **Receive Window (`rwnd`)** trong gói `ACK` để bên nhận báo cho bên gửi biết bộ đệm RAM của mình còn trống bao nhiêu byte. Mục tiêu: không để máy chủ cực mạnh "bắn ngập" một chiếc điện thoại cấu hình yếu.',
          '**Congestion Control (Kiểm soát tắc nghẽn — toàn mạng Internet):** Dùng biến nội bộ **Congestion Window (`cwnd`)** để ước lượng sức chứa của các Router dọc đường (bằng các thuật toán như CUBIC hoặc Google BBR). Khi phát hiện mất gói hoặc độ trễ tăng vọt, TCP tự giảm `cwnd` để giải cứu đường truyền chung khỏi sập tập thể (Congestion Collapse).',
          'Tại mỗi thời điểm, lượng dữ liệu tối đa chưa có ACK đang bay trên đường luôn bị chặn bởi **`min(rwnd, cwnd)`** — tức là đi chậm theo bên yếu hơn!',
        ],
      },
      {
        heading: '4. Nghịch lý thú vị: Tại sao HTTP/3 (QUIC) lại bỏ TCP để chuyển sang chạy trên UDP?',
        paragraphs: [
          'Nghe có vẻ ngược đời: website cần dữ liệu chính xác 100%, sao chuẩn web mới nhất **HTTP/3** lại chuyển từ TCP sang `UDP`? Lý do nằm ở hai nhược điểm không thể sửa trong nhân hệ điều hành của TCP:',
          'Thứ nhất, ở **HTTP/2 trên TCP**, trình duyệt ghép 10 file (HTML, CSS, JS, ảnh) vào chung 1 kết nối TCP. Nếu 1 gói tin của ảnh #1 bị rớt trên sóng 4G, **TCP Head-of-Line Blocking** chặn đứng cả 9 file còn lại! Thứ hai, nâng cấp giao thức TCP bên trong hàng tỷ Router và nhân Windows/Android cũ mất hàng chục năm.',
          'Vì vậy Google và IETF chọn **`UDP` làm tấm vải trắng**, rồi tự xây giao thức **`QUIC`** ở tầng ứng dụng phía trên UDP: gộp bắt tay kết nối + mã hóa `TLS 1.3` chỉ còn **1 RTT** (thậm chí **0 RTT** khi quay lại), tự đảm bảo gửi lại khi mất gói **độc lập cho từng luồng (Stream)** để xóa sổ hoàn toàn Head-of-Line Blocking, và hỗ trợ đổi từ Wi-Fi sang 4G mà không đứt kết nối nhờ `Connection ID`! (Học sâu ở bài 2.7).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Tấn công SYN Flood (Làm tràn hàng đợi nửa mở trên Server)',
        scenario: 'Kẻ tấn công dùng mạng botnet bắn hàng trăm nghìn gói `SYN` với địa chỉ IP nguồn giả mạo tới cổng 443 rồi **không bao giờ gửi gói `ACK` thứ 3**.',
        impact: 'Hàng đợi `SYN_RCVD` của máy chủ đầy cứng trong vài giây, khiến toàn bộ khách hàng thật không thể bắt tay TCP để mở web.',
        mitigation: 'Bật **`SYN Cookies`** trên nhân Linux (không cấp phát RAM cho tới khi nhận được `ACK` hợp lệ) và đặt lớp chống DDoS biên (Cloudflare / AWS Shield) phía trước.',
      },
      {
        title: 'Kết nối "chết im lặng" (Half-Open TCP Connection)',
        scenario: 'Điện thoại khách đang giữ kết nối TCP (chat WebSocket hoặc kết nối tới Database) rồi đột ngột hết pin hoặc đi vào hầm gửi xe mất sóng — không kịp gửi gói `FIN` hay `RST`.',
        impact: 'Server vẫn tưởng kết nối đang sống `ESTABLISHED` mãi mãi, chiếm dụng RAM và File Descriptor vô ích cho tới khi rò rỉ tài nguyên.',
        mitigation: 'Bắt buộc cấu hình **Idle Timeout** và cơ chế **Heartbeat (`Ping/Pong`)** hoặc TCP Keepalive ở tầng ứng dụng để phát hiện và dọn dẹp kết nối chết sau 30–60 giây.',
      },
      {
        title: 'Đứt kết nối TCP (`RST`) đúng giữa giao dịch chuyển tiền → Trừ tiền 2 lần!',
        scenario: 'App gửi lệnh "Thanh toán 2.000.000 đ" qua HTTPS/TCP. Server đã trừ tiền trong Database thành công, nhưng đúng lúc trả phản hồi về thì sóng 4G đứt làm kết nối nhận `RST`.',
        impact: 'App tưởng yêu cầu chưa tới nên hiện nút "Thử lại" — người dùng bấm lại (mở kết nối TCP mới) → bị trừ tiền lần thứ 2!',
        mitigation: 'TCP chỉ đảm bảo tin cậy trong phạm vi **1 kết nối còn sống**, KHÔNG đảm bảo nghiệp vụ "chạy đúng 1 lần". Mọi API tài chính bắt buộc có **Idempotency Key** (bài 9.2).',
      },
      {
        title: 'Tấn công khuếch đại UDP (UDP Amplification DDoS)',
        scenario: 'Vì UDP không có bắt tay 3 bước, kẻ tấn công giả mạo IP nguồn thành IP của nạn nhân rồi gửi gói truy vấn DNS/NTP nhỏ (60 bytes) tới hàng nghìn máy chủ mở công cộng.',
        impact: 'Hàng nghìn máy chủ đó đồng loạt trả gói đáp lớn gấp 50 lần (~3.000 bytes) dội thẳng vào băng thông nạn nhân, làm tê liệt hệ thống.',
        mitigation: 'Không mở Open DNS Resolver công cộng, bật giới hạn tốc độ phản hồi (Response Rate Limiting) và dùng nhà mạng hỗ trợ chống giả mạo IP (BCP 38).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Hiểu phạm vi đảm bảo của TCP',
        junior: 'Tin rằng "đã dùng TCP rồi thì không bao giờ mất dữ liệu hay trùng giao dịch, không cần viết timeout hay idempotency".',
        senior: 'Biết TCP vẫn có thể rớt kết nối giữa chừng hoặc treo vô hạn nếu không đặt socket timeout; luôn thiết kế Timeout + Retry có kiểm soát + Idempotency Key ở tầng ứng dụng.',
      },
      {
        topic: 'Chọn giao thức cho tính năng mới',
        junior: 'Cứ mặc định chọn TCP cho mọi thứ vì "nghe nói UDP hay làm mất gói tin lắm".',
        senior: 'Đánh giá chính xác tính chất dữ liệu: cần **toàn vẹn tuyệt đối** (API, tài chính, file) → TCP; cần **tươi mới & độ trễ thấp** (âm thanh, video, tọa độ game) → UDP.',
      },
      {
        topic: 'Tối ưu tốc độ gọi API nội bộ',
        junior: 'Mở một kết nối TCP mới cho mỗi lần gọi API để code cho đơn giản.',
        senior: 'Dùng Connection Pooling để tránh mất 1 RTT bắt tay + 1 RTT TLS và tránh phải chạy lại **TCP Slow Start** cho mỗi request nhỏ.',
      },
    ],
    myths: [
      {
        myth: 'UDP là giao thức "kém chất lượng" hoặc "cũ kỹ" nên các hệ thống hiện đại ít dùng.',
        truth:
          'Hoàn toàn sai! Toàn bộ `DNS`, gọi video Zalo/Google Meet/Zoom, game esports và cả chuẩn web tiên tiến nhất **HTTP/3 (QUIC)** đều xây dựng trên nền `UDP`.',
      },
      {
        myth: 'TCP gửi một tin nhắn 100 bytes thì bên nhận gọi `read()` một lần sẽ nhận gọn đúng 100 bytes.',
        truth:
          'Sai! TCP là **Byte Stream** (dòng byte không ranh giới): 2 tin nhắn `50B + 50B` có thể bị gộp lại thành `100B` hoặc cắt lẻ thành `30B + 70B` trên đường truyền. Ứng dụng trên TCP (như HTTP, WebSocket) phải tự quy ước dấu kết thúc (`\\r\\n\\r\\n`) hoặc ghi sẵn `Content-Length`!',
      },
      {
        myth: 'Bắt tay TCP chỉ cần 2 bước (Client hỏi, Server đáp) là đủ rồi.',
        truth:
          'Chỉ 2 bước thì Server không bao giờ biết gói `SYN-ACK` của mình có tới được Client hay không, và dễ bị tấn công/kẹt tài nguyên bởi các gói `SYN` trễ cũ từ mạng Internet.',
      },
    ],
    references: [
      { label: 'RFC 9293 — Transmission Control Protocol (TCP)', url: 'https://datatracker.ietf.org/doc/html/rfc9293' },
      { label: 'RFC 768 — User Datagram Protocol (UDP)', url: 'https://datatracker.ietf.org/doc/html/rfc768' },
      { label: 'RFC 9000 — QUIC: A UDP-Based Multiplexed and Secure Transport', url: 'https://datatracker.ietf.org/doc/html/rfc9000' },
      { label: 'Cloudflare Learning — TCP vs UDP', url: 'https://www.cloudflare.com/learning/ddos/glossary/user-datagram-protocol-udp/' },
    ],
  },
  realWorld: [
    {
      app: 'Gọi video Zalo / Google Meet / Zoom',
      tag: 'UDP thực tế',
      title: 'Vì sao mạng yếu thì tiếng chỉ bị rè 0,5 giây rồi nói tiếp, thay vì đứng im 5 giây?',
      story:
        'Trong cuộc gọi thời gian thực, một mẩu âm thanh từ 2 giây trước đã trở nên vô nghĩa. Nếu dùng `TCP`, hệ điều hành sẽ dừng luồng phát lại để chờ gửi lại gói âm thanh cũ bị rớt, khiến tiếng bị dồn cục và độ trễ kéo dài 3–5 giây không thể trò chuyện nổi. Nhờ dùng `UDP` (qua WebRTC), Zalo và Meet chấp nhận bỏ qua gói mất nhỏ và phát tiếp âm thanh mới nhất ngay lập tức — giữ độ trễ trò chuyện dưới `150 ms`.',
      takeaway: 'Trong truyền thông thời gian thực, dữ liệu tươi mới quan trọng hơn dữ liệu hoàn hảo nhưng đến muộn.',
    },
    {
      app: 'App Ngân hàng (Vietcombank, Techcombank, MoMo)',
      tag: 'TCP bắt buộc',
      title: 'Chuyển khoản 5.000.000 đ không được phép rớt hay đảo lộn dù chỉ 1 byte',
      story:
        'Khi bạn gửi lệnh chuyển khoản JSON chứa số tài khoản và số tiền, chỉ cần rớt 1 byte hay sai thứ tự gói tin là dữ liệu hỏng hoàn toàn. Mọi giao dịch API tài chính đều chạy trên `TCP` (hoặc `QUIC` có cơ chế tin cậy tương đương) bọc mã hóa `TLS`, đồng thời gắn thêm `Idempotency-Key` ở tầng ứng dụng để phòng tình huống kết nối TCP bị đứt `RST` ngay sau khi ngân hàng vừa trừ tiền.',
      takeaway: 'Dùng TCP để bảo vệ từng byte trên đường truyền, và dùng Idempotency Key để bảo vệ nghiệp vụ khi kết nối đứt.',
    },
    {
      app: 'YouTube & Meta (HTTP/3 trên nền UDP QUIC)',
      tag: 'QUIC thực chiến',
      title: 'Cắt giảm 30% tình trạng đứng hình (Rebuffering) trên mạng 4G chập chờn nhờ bỏ TCP',
      story:
        'Google và Meta ghi nhận rằng ở các thị trường dùng nhiều mạng di động 4G như Việt Nam và Ấn Độ (nơi tỷ lệ mất gói cao hơn cáp quang), **HTTP/2 chạy trên TCP** hay bị khựng toàn trang vì Head-of-Line Blocking. Khi chuyển sang **HTTP/3 chạy trên UDP (QUIC)**, thời gian chờ tải video giảm rõ rệt và người dùng bước từ Wi-Fi nhà ra ngoài chuyển sang 4G mà video vẫn chạy mượt không cần bắt tay lại từ đầu!',
      takeaway: 'Hiểu điểm yếu của TCP giải thích trực tiếp xu hướng dịch chuyển lớn nhất của Web hiện đại sang QUIC/HTTP/3.',
    },
  ],
  lab: {
    summary: 'Chơi mô phỏng **Bắt tay TCP vs UDP** phía trên (bật thử chế độ rớt gói), sau đó tự tay chạy UDP Server/Client bằng Node.js và dùng Wireshark bắt tận mắt gói `[SYN]` / `[SYN, ACK]` thật trên máy Windows.',
    tools: ['Node.js', 'PowerShell', 'Wireshark'],
    folderPath: 'labs/m1-04-tcp-vs-udp',
    steps: [
      {
        title: 'Bước 1: Thử nghiệm rớt gói trên mô phỏng TCP vs UDP ở phía trên',
        instruction: 'Ở khung mô phỏng tương tác phía trên, hãy tick chọn **"Giả lập rớt gói DATA giữa đường"** rồi chạy lần lượt 2 chế độ **TCP** và **UDP** để so sánh trực quan thời gian tổng, cơ chế `RETRANSMIT` của TCP và hành vi bỏ qua gói mất của UDP.',
      },
      {
        title: 'Bước 2: Chạy UDP Client KHI CHƯA BẬT Server — so sánh ngay với bài 1.3!',
        instruction: 'Chạy `udp-client.mjs` trước khi bật `udp-server.mjs`. Khác hẳn TCP ở bài 1.3 (`ECONNREFUSED`), UDP Client vẫn bắn gói tin đi ngọt xớt mà không hề báo lỗi kết nối vì UDP không bắt tay!',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-04-tcp-vs-udp\\solution\\udp-client.mjs',
        expectedOutput: 'Da gui goi UDP toi 127.0.0.1:41234 (khong can bat tay, khong biet server co nghe khong!)',
        tip: 'Đây là minh chứng sống cho đặc tính "connectionless" (không kết nối) của UDP!',
      },
      {
        title: 'Bước 3: Khởi động UDP Server ở cổng `41234` bằng Node.js',
        instruction: 'Mở cửa sổ PowerShell thứ 1 và chạy `udp-server.mjs` (dùng module `dgram` có sẵn trong Node.js).',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-04-tcp-vs-udp\\solution\\udp-server.mjs',
        expectedOutput: 'UDP Server đang lắng nghe tại 127.0.0.1:41234',
      },
      {
        title: 'Bước 4: Chạy lại UDP Client để nhận phản hồi tức thì',
        instruction: 'Mở cửa sổ PowerShell thứ 2 và chạy lại `udp-client.mjs` để thấy gói UDP đi thẳng tới Server và nhận câu trả lời không tốn 1 RTT bắt tay.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-04-tcp-vs-udp\\solution\\udp-client.mjs',
        expectedOutput: 'UDP Server tra loi: [UDP ECHO] Xin chao UDP! (8-byte header)',
      },
      {
        title: 'Bước 5: Bắt tận mắt gói TCP 3-Way Handshake trong Wireshark',
        instruction: 'Mở **Wireshark** → nhấp đúp card **Wi-Fi** đang dùng → gõ bộ lọc `tcp.flags.syn == 1` vào ô Display Filter rồi bấm Enter → mở PowerShell gõ `curl.exe -I https://example.com`. Bạn sẽ thấy ngay cặp gói `[SYN]` và `[SYN, ACK]` hiện ra kèm số `Seq=0` và `Win=...`!',
        command: 'curl.exe -I https://example.com',
        expectedOutput: 'HTTP/1.1 200 OK\nContent-Type: text/html; charset=UTF-8\nContent-Length: 1256',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi tắt `udp-server.mjs` đi, chạy `udp-client.mjs` vẫn không báo lỗi `ECONNREFUSED` như TCP Client ở bài 1.3?',
      'Nếu một game bắn súng (FPS) dùng TCP để gửi vị trí nhân vật 60 lần/giây, điều gì sẽ xảy ra trên màn hình người chơi khi sóng Wi-Fi mất 3% gói?',
      'Trong Wireshark khi mở kết nối mới tới `example.com`, hãy nhìn độ lệch thời gian giữa gói `[SYN]` và gói `[SYN, ACK]` — con số đó chính là chỉ số mạng nào bạn học ở bài 1.1?',
    ],
  },
  quiz: [
    {
      id: 'm1-04-q1',
      kind: 'single',
      prompt: 'Thứ tự chính xác của quá trình bắt tay 3 bước (3-Way Handshake) trong TCP là gì?',
      options: ['ACK → SYN → FIN', 'SYN → SYN-ACK → ACK', 'SYN → ACK → SYN-ACK', 'SYN-ACK → SYN → ACK'],
      correctIndex: 1,
      explanation: 'Client chủ động gửi `SYN`, Server xác nhận và đồng bộ ngược bằng `SYN-ACK`, cuối cùng Client chốt bằng `ACK` để cả hai vào trạng thái `ESTABLISHED`.',
    },
    {
      id: 'm1-04-q2',
      kind: 'single',
      prompt: 'Ứng dụng nào dưới đây phù hợp nhất với giao thức UDP?',
      options: [
        'Tải bộ cài đặt hệ điều hành Windows nặng 5 GB qua HTTP',
        'Gửi lệnh chuyển khoản ngân hàng qua API REST có bảo mật',
        'Gọi video trực tiếp độ trễ thấp (Zalo / Meet)',
        'Đồng bộ tệp hợp đồng PDF và dữ liệu kế toán về máy chủ',
      ],
      correctIndex: 2,
      explanation: 'Gọi video thời gian thực ưu tiên độ trễ thấp, chấp nhận bỏ qua 1–2 khung hình mất thay vì dừng cuộc gọi để chờ TCP gửi lại khung hình cũ.',
    },
    {
      id: 'm1-04-q3',
      kind: 'single',
      prompt: 'Hiện tượng "Head-of-Line Blocking" trong TCP mô tả điều gì?',
      options: [
        'Tường lửa chặn gói `SYN` đầu tiên khiến toàn bộ các gói dữ liệu sau không mở được',
        'Gói đi trước bị rớt khiến các gói đến sau bị giữ lại chờ gửi lại xong',
        'Cổng lắng nghe chỉ gọi `accept()` từng khách một nên các máy khách sau phải chờ',
        'Cửa sổ tắc nghẽn `cwnd` luôn giữ nhỏ ở bước đầu khiến gói dữ liệu lớn bị cắt nhỏ',
      ],
      correctIndex: 1,
      explanation: 'Do TCP cam kết giao dữ liệu đúng thứ tự tuyệt đối, một gói bị mất ở đầu hàng sẽ làm tắc nghẽn toàn bộ dữ liệu phía sau nó trong bộ đệm nhận.',
    },
    {
      id: 'm1-04-q4',
      kind: 'incident',
      context: 'Một nhóm phát triển game đua xe online dùng TCP để gửi tọa độ xe 30 lần/giây. Khi người chơi chạy 4G yếu, xe của đối thủ đứng im 2 giây rồi bỗng dưng "dịch chuyển tức thời" vọt một đoạn dài.',
      prompt: 'Nguyên nhân cốt lõi và hướng khắc phục chuẩn kỹ thuật là gì?',
      options: [
        'TCP chặn gói mới để chờ gửi lại gói cũ bị rớt → chuyển luồng tọa độ sang UDP',
        'Băng thông 4G quá nhỏ không đủ truyền 30 gói/giây → bật nén Gzip trên cùng kết nối TCP',
        'Header TCP 20 bytes quá nặng cho mạng di động → tắt kiểm tra Checksum để tăng tốc gửi',
        'Kết nối TCP bị ngắt sau mỗi gói tọa độ → bật TCP Keep-Alive để giữ phiên liên tục',
      ],
      correctIndex: 0,
      explanation: 'Trong game thời gian thực, tọa độ cũ từ 1–2 giây trước đã vô giá trị. Khi chuyển sang UDP (gắn thêm số thứ tự ở tầng ứng dụng để vứt gói quá cũ), xe luôn hiển thị vị trí mới nhất mượt mà.',
    },
    {
      id: 'm1-04-q5',
      kind: 'incident',
      context: 'Ứng dụng thanh toán của bạn chạy trên HTTPS/TCP. Khách bấm "Thanh toán 1.000.000 đ", Server đã trừ tiền trong DB thành công nhưng đúng lúc gửi kết quả về thì khách đi vào thang máy mất sóng (TCP bị đứt `RST`). App hiện "Lỗi mạng, vui lòng thử lại", khách bấm lại và bị trừ tiền lần thứ 2!',
      prompt: 'Bài học thiết kế quan trọng nhất rút ra từ sự cố này là gì?',
      options: [
        'Nên chuyển API thanh toán sang UDP/QUIC để kết nối không bao giờ bị ngắt bởi gói `RST`',
        'Cần tăng kích thước `Receive Window` của TCP để phản hồi `200 OK` về nhanh hơn trước khi mất sóng',
        'Bật cờ `TCP Keepalive` ở máy chủ để tự động hoàn tác giao dịch khi socket bị đứt',
        'TCP không đảm bảo nghiệp vụ chạy đúng 1 lần → phải dùng `Idempotency-Key`',
      ],
      correctIndex: 3,
      explanation: 'Khi kết nối TCP cũ đứt, lần bấm "Thử lại" mở một kết nối TCP hoàn toàn mới nên TCP không hề biết đó là lệnh trùng. Backend phải kiểm tra `Idempotency-Key` để đảm bảo mỗi giao dịch chỉ trừ tiền tối đa 1 lần.',
    },
    {
      id: 'm1-04-q6',
      kind: 'single',
      prompt: 'Kích thước phần tiêu đề (Header) chuẩn của một gói UDP là bao nhiêu byte?',
      options: ['8 bytes', '20 bytes', '64 bytes', '1.500 bytes'],
      correctIndex: 0,
      explanation: 'Header UDP cực gọn, chỉ gồm 4 trường 2-byte (`Source Port`, `Destination Port`, `Length`, `Checksum`) = đúng **8 bytes** (so với tối thiểu 20 bytes của TCP).',
    },
  ],
  interview: [
    {
      question: 'Tại sao TCP cần bắt tay 3 bước (3-Way Handshake) chứ không phải 2 bước hay 4 bước?',
      answer:
        'Bắt tay 3 bước là số bước tối thiểu để **cả hai phía đều xác nhận được cả chiều gửi lẫn chiều nhận của chính mình** đều thông suốt và đồng bộ số thứ tự ban đầu (`ISN`). Nếu chỉ 2 bước (`SYN` → `SYN-ACK`), Server không biết gói `SYN-ACK` có tới được Client không, và nếu có gói `SYN` trễ từ kết nối cũ lạc tới, Server sẽ mở kết nối ma chiếm tài nguyên vô ích. Còn 4 bước là dư thừa vì Server có thể gộp `ACK` và `SYN` của nó vào chung 1 gói `SYN-ACK`.',
    },
    {
      question: 'Phân biệt Flow Control và Congestion Control trong TCP. Điều gì xảy ra nếu tắt Congestion Control?',
      answer:
        '**Flow Control** là cơ chế đầu cuối (`Client ↔ Server`) dựa trên `Receive Window (rwnd)` để bên gửi không làm tràn bộ đệm RAM của bên nhận. **Congestion Control** là cơ chế bảo vệ hạ tầng mạng chung dựa trên `Congestion Window (cwnd)` (Slow Start, Congestion Avoidance) để tự giảm tốc khi mạng nghẽn. Nếu mọi máy đều tắt Congestion Control và cứ gửi tối đa khi thấy mất gói, các Router sẽ ngập trong gói gửi lại (Retransmit), dẫn tới sụp đổ tắc nghẽn toàn mạng (**Congestion Collapse** — từng xảy ra thật trên Internet năm 1986).',
    },
    {
      question: 'Giải thích vì sao HTTP/3 (QUIC) xây dựng trên UDP lại khắc phục được điểm yếu của HTTP/2 trên TCP.',
      answer:
        'HTTP/2 ghép nhiều request song song vào 1 kết nối TCP duy nhất, nên chỉ cần 1 gói TCP bị rớt sẽ kích hoạt **TCP Head-of-Line Blocking** làm treo toàn bộ các request khác trên cùng kết nối. QUIC chạy trên UDP cho phép tách mỗi request thành một luồng (Stream) độc lập: mất gói ở Stream #1 chỉ làm dừng riêng Stream #1, các Stream khác vẫn chạy mượt. Ngoài ra QUIC gộp bắt tay vận chuyển + TLS 1.3 vào 1 RTT (hoặc 0 RTT) và hỗ trợ chuyển mạng Wi-Fi ↔ 4G không đứt kết nối nhờ `Connection ID`.',
    },
  ],
  deliverable: {
    title: 'Bảng quyết định chọn TCP hay UDP cho 4 tính năng của Super-App',
    brief: `Bạn là kỹ sư hệ thống cho một Super-App (giống Zalo + Grab). Hãy chọn TCP hay UDP cho 4 tính năng sau và giải thích rõ TẠI SAO (phân tích rõ đánh đổi Tin cậy vs Độ trễ, Head-of-Line Blocking, và biện pháp bảo vệ ở tầng ứng dụng):
1) Nhắn tin văn bản 1-1
2) Gọi video HD giữa 2 người
3) Gửi tọa độ GPS tài xế mỗi 2 giây
4) Thanh toán hóa đơn điện nước`,
    rubric: [
      '30% Chọn đúng giao thức cho từng tính năng và giải thích chính xác đánh đổi (Tin cậy vs Độ trễ)',
      '25% Phân tích rõ hậu quả nếu chọn ngược lại (ví dụ gọi video dùng TCP bị đứng hình do Head-of-Line Blocking)',
      '25% Bổ sung cơ chế xử lý ngoại lệ tầng ứng dụng (client_message_id chống trùng tin, Idempotency Key chống trừ tiền 2 lần)',
      '20% Phân tích được góc nhìn thực tế (ví dụ GPS chu kỳ 2s có thể chạy UDP/QUIC hoặc HTTPS/TCP tùy môi trường Firewall)',
    ],
    sampleSolution: `1) Nhắn tin văn bản 1-1 → Chọn TCP (qua WebSocket/TLS).
- Lý do: Tin nhắn cần chính xác 100% từng ký tự và đúng thứ tự thời gian; độ trễ vài chục ms không ảnh hưởng trải nghiệm.
- Ngoại lệ tầng ứng dụng: Gắn client_message_id (UUID) để khi mất sóng gửi lại sẽ không bị nhân đôi tin nhắn; thêm Heartbeat phát hiện kết nối Half-Open.

2) Gọi video HD giữa 2 người → Chọn UDP (qua WebRTC / SRTP).
- Lý do: Cần độ trễ cực thấp (< 150 ms). Nếu dùng TCP, chỉ cần mất 1 gói trên 4G là Head-of-Line Blocking làm đứng hình toàn bộ cuộc gọi để chờ gửi lại khung hình đã cũ.
- Ngoại lệ tầng ứng dụng: Tự dùng Jitter Buffer nhỏ và thích nghi chất lượng video (ABR) khi mạng yếu.

3) Gửi tọa độ GPS tài xế mỗi 2 giây → Cân nhắc Trade-off giữa UDP (hoặc HTTP/3 QUIC) và TCP/HTTPS.
- Góc nhìn thuần kỹ thuật: Tọa độ cũ sau 2 giây sẽ bị ghi đè nên UDP rất nhẹ, tiết kiệm pin và băng thông 4G.
- Góc nhìn thực tế doanh nghiệp: Vì tần suất 2 giây khá thưa (đủ rộng cho 1 RTT TCP), nhiều Super-App vẫn dùng HTTPS/Keep-Alive (TCP) hoặc HTTP/3 để tận dụng sẵn xác thực JWT, nén dữ liệu và đi xuyên qua Firewall/Proxy dễ dàng.

4) Thanh toán hóa đơn điện nước → BẮT BUỘC TCP (HTTPS/TLS).
- Lý do: Không được phép sai lệch dù chỉ 1 byte; mọi giao dịch tài chính đặt tính toàn vẹn lên hàng đầu.
- Ngoại lệ tầng ứng dụng: Bắt buộc gắn Idempotency-Key cho mỗi lần bấm thanh toán để dù TCP bị đứt RST ngay lúc Server vừa trừ tiền, bấm thử lại cũng không bao giờ bị trừ tiền lần 2.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu TCP đã đảm bảo "không mất gói, không trùng lặp", tại sao thanh toán ngân hàng qua HTTPS/TCP vẫn có thể bị trừ tiền 2 lần?',
      expectedPoints: 'TCP chỉ đảm bảo trong phạm vi **một kết nối duy nhất còn sống**. Nếu kết nối bị đứt (`RST`/timeout) ngay sau khi ngân hàng đã trừ tiền nhưng trước khi điện thoại nhận được phản hồi `200 OK`, người dùng (hoặc cơ chế retry của app) mở một kết nối TCP mới để gửi lại yêu cầu → ngân hàng nhận 2 yêu cầu giống nhau nếu không có `Idempotency-Key`!',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao các cuộc tấn công DDoS khuếch đại (Amplification Attack) lại thường lợi dụng giao thức UDP (như DNS, NTP) thay vì TCP?',
      expectedPoints: 'Vì UDP không cần bắt tay 3 bước, kẻ tấn công dễ dàng giả mạo địa chỉ IP nguồn (IP Spoofing) thành IP của nạn nhân rồi gửi gói hỏi nhỏ (60 bytes) khiến server trả về gói đáp lớn gấp 50 lần (3.000 bytes) dội thẳng vào nạn nhân. TCP chống trò này tự nhiên vì kẻ tấn công không nhận được gói `SYN-ACK` (vốn gửi về IP nạn nhân) nên không thể hoàn tất bắt tay 3 bước.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao tải 1 phản hồi JSON 10 KB trên kết nối TCP mới lại chậm hơn rất nhiều so với tải trên kết nối đang mở sẵn?',
      expectedPoints: 'Kết nối mới phải trả chi phí **1 RTT bắt tay TCP** (+ 1 RTT bắt tay TLS nếu là HTTPS) trước khi gửi được byte dữ liệu đầu tiên, đồng thời chịu **TCP Slow Start** (cửa sổ gửi ban đầu nhỏ). Kết nối đang mở sẵn (Keep-Alive / Connection Pool) bỏ qua toàn bộ pha bắt tay và đã có cửa sổ tắc nghẽn (`cwnd`) mở rộng sẵn.',
    },
  ],
};
