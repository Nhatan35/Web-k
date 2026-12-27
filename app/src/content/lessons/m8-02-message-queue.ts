import type { Lesson } from '../../types';

export const m8_02_message_queue: Lesson = {
  slug: 'm8-02-message-queue',
  module: 8,
  order: 2,
  code: '8.2',
  simulator: 'queue-dlq',
  title: 'Message Queue — hàng đợi bất đồng bộ',
  subtitle: 'Gửi email xác nhận đơn hàng, tạo PDF, nén video mà không bắt khách chờ: hiểu từ gốc Producer, Broker, Consumer, cơ chế ACK/NACK, Visibility Timeout, Dead-Letter Queue (DLQ), At-least-once Delivery và Consumer Idempotency.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Thiết kế và vận hành được luồng xử lý bất đồng bộ bằng Message Queue (RabbitMQ, AWS SQS, BullMQ) để API phản hồi dưới 50 ms, hấp thụ tải Flash Sale gấp 20–50× và không bao giờ mất đơn hay gửi trùng email khi Worker gặp sự cố.',
    applications: [
      {
        situation: 'API Đặt hàng trên Shopee/Tiki mất 4–6 giây vì đồng bộ gọi SMTP gửi email, tạo hóa đơn PDF và đẩy sang đối tác giao hàng',
        howYouUseIt: 'Tách các tác vụ chậm ra khỏi HTTP request: `Order API` chỉ lưu DB rồi đẩy job vào Queue trong ~2 ms và trả `201/202` ngay cho khách, còn các Worker phía sau tự rút việc xử lý nền.',
      },
      {
        situation: 'Một đơn hàng có email sai định dạng gây crash Worker lặp đi lặp lại làm tắc nghẽn toàn bộ hàng đợi gửi thông báo',
        howYouUseIt: 'Cấu hình Retry với Exponential Backoff (tối đa 3 lần) kèm **Dead-Letter Queue (DLQ)** để cô lập "tin nhắn độc" (Poison Pill) ra riêng, giữ cho hàng nghìn đơn sạch tiếp tục chạy mượt.',
      },
      {
        situation: 'Khách hàng phàn nàn nhận 2 email xác nhận hoặc bị cộng điểm thưởng 2 lần mỗi khi hệ thống bị giật mạng',
        howYouUseIt: 'Áp dụng bảng Deduplication (`processed_jobs` khóa `UNIQUE` theo `message_id`) để viết **Idempotent Consumer**, biến cơ chế `At-least-once` của Queue thành hiệu ứng xử lý chính xác 1 lần.',
      },
    ],
    usedBy: ['Backend Developer', 'System Architect', 'DevOps / SRE', 'QA / Performance Engineer'],
  },
  outcomes: [
    'Hiểu trọn vẹn kiến trúc `Producer → Message Broker (Queue) → Consumer Worker` và 3 lợi ích vàng: giảm độ trễ (Latency), tách rời dịch vụ (Decoupling) và dàn phẳng tải đỉnh (Load Leveling / Peak Shaving)',
    'Giải thích tường tận cơ chế xác nhận thủ công (`Manual ACK` / `NACK`), `Visibility Timeout` và `Prefetch Count` giúp không mất việc khi Worker crash và không làm tràn RAM',
    'Thiết kế chuỗi `Retry + Exponential Backoff → Dead-Letter Queue (DLQ)` để cô lập Poison Pill và xây quy trình giám sát/Replay an toàn',
    'Phân biệt 3 cấp độ giao tin (`At-most-once`, `At-least-once`, `Exactly-once`) và viết được **Idempotent Consumer** chống xử lý trùng bằng khóa `UNIQUE` trong Database',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Khách đặt hàng', sublabel: 'Cần phản hồi < 100 ms', x: 115, y: 225 },
    { id: 'producer', kind: 'server', label: 'Order API (Producer)', sublabel: 'Lưu DB + Đẩy job vào Queue', x: 345, y: 225 },
    { id: 'broker', kind: 'queue', label: 'Message Queue (Broker)', sublabel: 'RabbitMQ / SQS / BullMQ', x: 585, y: 225 },
    { id: 'w1', kind: 'server', label: 'Email Worker #1', sublabel: 'Rút job → Xử lý → ACK', x: 855, y: 105 },
    { id: 'w2', kind: 'server', label: 'Email Worker #2', sublabel: 'Chạy song song / Dự phòng', x: 855, y: 240 },
    { id: 'dlq', kind: 'db', label: 'Dead-Letter Queue', sublabel: 'Cách ly job lỗi sau 3 lần thử', x: 585, y: 370 },
    { id: 'dedup', kind: 'db', label: 'Dedup DB (UNIQUE)', sublabel: 'Lưu message_id đã xử lý', x: 855, y: 375 },
  ],
  edges: [
    { from: 'client', to: 'producer', label: 'POST /orders' },
    { from: 'producer', to: 'broker', label: 'Enqueue Job (~2 ms)' },
    { from: 'broker', to: 'w1', label: 'Consume + ACK' },
    { from: 'broker', to: 'w2', label: 'Consume + ACK' },
    { from: 'broker', to: 'dlq', label: 'Lỗi quá 3 lần → DLQ', dashed: true },
    { from: 'w2', to: 'dedup', label: 'Check message_id', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Bắt khách đứng chờ 4 giây chỉ để đợi tạo PDF và gửi Email!',
      shortTitle: 'Bắt khách chờ',
      phase: 'problem',
      body: 'Khi khách bấm nút **Đặt hàng**, nếu `Order API` làm tuần tự mọi việc trong cùng 1 HTTP Request — lưu DB (25 ms) → tạo hóa đơn PDF (1.500 ms) → gọi máy chủ SMTP gửi email (2.500 ms) — khách phải nhìn vòng quay chờ suốt **4 giây**. Tệ hơn, nếu SMTP đang bảo trì hoặc bị chậm, **toàn bộ tính năng bán hàng sập theo**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Sai lầm phổ biến của người mới',
          text: 'Nhét mọi tác vụ phụ (gửi email, bắn SMS, xuất PDF, ghi log CRM) vào thẳng trong hàm xử lý HTTP request. Chỉ cần 1 dịch vụ bên thứ 3 chậm đi là kéo chết cả API chính!',
        },
      ],
      visibleNodes: ['client', 'producer', 'w1'],
      highlight: ['producer', 'w1'],
      packets: [
        { from: 'client', to: 'producer', type: 'request', label: 'POST /orders' },
        { from: 'producer', to: 'w1', type: 'error', label: 'Chờ tạo PDF + gửi Email (4.000 ms!)' },
        { from: 'producer', to: 'client', type: 'error', label: 'Quay tròn 4 giây hoặc 500!' },
      ],
      metrics: { 'Độ trễ phản hồi': '~4.000 ms (rất chậm)', 'Độ phụ thuộc': 'SMTP chết = Ngừng bán hàng!' },
    },
    {
      title: 'Giải pháp: Producer thả việc vào Message Queue rồi trả OK ngay trong 30 ms!',
      shortTitle: 'Đẩy vào Queue',
      phase: 'setup',
      body: 'Ta đặt một **Message Broker** (như RabbitMQ, AWS SQS hay Redis BullMQ) đứng giữa. `Order API` đóng vai **Producer**: sau khi lưu đơn hàng `#901` vào DB, nó chỉ thả một gói tin nhỏ `{ messageId, orderId: 901, email }` vào hàng đợi tốn đúng **~2 ms**, rồi trả ngay `201 Created` cho khách hàng!',
      callouts: [
        {
          kind: 'key',
          title: '3 lợi ích vàng ngay lập tức',
          text: 'Giảm độ trễ từ 4.000 ms xuống 30 ms (nhanh gấp 130×), tách rời `Order API` khỏi SMTP (Decoupling), và giúp Queue làm "bộ đệm giảm xóc" khi Flash Sale đổ vào 50.000 đơn/phút.',
        },
      ],
      visibleNodes: ['client', 'producer', 'broker'],
      highlight: ['producer', 'broker'],
      packets: [
        { from: 'client', to: 'producer', type: 'request', label: 'POST /orders' },
        { from: 'producer', to: 'broker', type: 'event', label: 'Enqueue job #901 (~2 ms)' },
        { from: 'producer', to: 'client', type: 'response', label: '201 Created (Chỉ mất 30 ms!)' },
      ],
      metrics: { 'Phản hồi khách': '4.000 ms → 30 ms', 'Lưu trữ bền vững': 'Ghi xuống đĩa (Durable Queue)' },
    },
    {
      title: 'Consumer Workers rút việc song song & cơ chế xác nhận thủ công (Manual ACK)',
      shortTitle: 'Worker & ACK',
      phase: 'solution',
      body: 'Ở hậu trường, nhiều tiến trình **Consumer Worker** (`#1`, `#2`) chạy độc lập theo mô hình **Competing Consumers**: mỗi tin nhắn chỉ giao cho **1 Worker** để chia tải song song. Quan trọng nhất: Broker **KHÔNG xóa** tin nhắn khi vừa giao, mà chỉ xóa khi Worker làm xong và gửi lại tín hiệu **`ACK`** (Acknowledgment).',
      visibleNodes: ['broker', 'w1', 'w2'],
      highlight: ['w1', 'w2'],
      packets: [
        { from: 'broker', to: 'w1', type: 'request', label: 'Job #901 (In-flight)' },
        { from: 'w1', to: 'broker', type: 'response', label: 'Manual ACK #901 → Xóa!' },
        { from: 'broker', to: 'w2', type: 'request', label: 'Job #902 (Xử lý song song)' },
      ],
      metrics: { 'Mô hình chia việc': 'Competing Consumers (1 job → 1 Worker)', 'Mở rộng': 'Hàng dài thì bật thêm Worker' },
    },
    {
      title: 'Điều gì xảy ra nếu Worker #1 bị sập nguồn ngay giữa lúc đang tạo PDF?',
      shortTitle: 'Worker bị sập',
      phase: 'problem',
      body: 'Giả sử Worker `#1` vừa nhận Job `#903` và mới chạy được 50% thì máy chủ hết RAM (OOM) hoặc mất điện đột ngột. Vì Worker `#1` chưa kịp gửi **`ACK`**, tin nhắn `#903` vẫn còn nằm an toàn trong Broker — tuyệt đối không bị bốc hơi mất tích như chạy `setTimeout` hay goroutine trong RAM!',
      visibleNodes: ['broker', 'w1', 'w2'],
      highlight: ['w1', 'broker'],
      packets: [
        { from: 'broker', to: 'w1', type: 'request', label: 'Job #903 đang chạy...' },
        { from: 'w1', to: 'broker', type: 'lost', label: 'Worker #1 CRASH! Không có ACK' },
      ],
      metrics: { 'Trạng thái Job #903': 'Chưa ACK → Vẫn còn trong Broker', 'Mất đơn hàng?': '0% mất dữ liệu' },
    },
    {
      title: 'Visibility Timeout: Đồng hồ đếm ngược tự động giao lại việc cho Worker khỏe!',
      shortTitle: 'Visibility',
      phase: 'solution',
      body: 'Khi Broker giao Job `#903` cho Worker `#1`, nó tạm ẩn tin nhắn đó khỏi các Worker khác trong một khoảng thời gian gọi là **Visibility Timeout** (VD: 60 giây). Nếu hết 60 giây (hoặc kết nối TCP tới `#1` đứt hẳn) mà vẫn chưa nhận được `ACK`, Broker tự động đưa `#903` hiện trở lại và giao cho **Worker `#2`** làm tiếp!',
      callouts: [
        {
          kind: 'good',
          title: 'Quy tắc vàng đặt Visibility Timeout',
          text: 'Luôn đặt `Visibility Timeout ≥ 2 ×` thời gian xử lý tối đa của job (VD: job tốn 20s → đặt 60s), hoặc dùng cơ chế gia hạn Heartbeat nếu job dài như nén video!',
        },
      ],
      visibleNodes: ['broker', 'w1', 'w2'],
      highlight: ['broker', 'w2'],
      packets: [
        { from: 'broker', to: 'w2', type: 'request', label: 'Hết Timeout → Giao lại #903 cho Worker #2' },
        { from: 'w2', to: 'broker', type: 'response', label: 'Worker #2 làm xong → ACK #903!' },
      ],
      metrics: { 'Cơ chế phục hồi': 'Auto Redelivery sau Visibility Timeout', 'Độ tin cậy': 'Tự chữa lành (Self-healing)' },
    },
    {
      title: 'Bẫy Poison Pill: Khi 1 tin nhắn lỗi lặp vô hạn làm tắc nghẽn cả hàng đợi!',
      shortTitle: 'Poison Pill',
      phase: 'problem',
      body: 'Hãy tưởng tượng Job `#905` chứa địa chỉ email bị hỏng cú pháp (`"an@@gmail"`) hoặc JSON bị lỗi khiến code Worker văng Exception ngay lập tức và trả `NACK`. Nếu Queue cứ ngay lập tức đẩy `#905` lại đầu hàng đợi mãi mãi, nó biến thành **"viên thuốc độc" (Poison Pill)** ngốn 100% CPU Worker và chặn toàn bộ các đơn hàng sạch phía sau!',
      visibleNodes: ['broker', 'w1', 'w2'],
      highlight: ['broker', 'w1'],
      packets: [
        { from: 'broker', to: 'w1', type: 'error', label: 'Job #905 (Lỗi JSON → NACK!)' },
        { from: 'w1', to: 'broker', type: 'error', label: 'Trả lại Queue → Lặp vô hạn!' },
      ],
      metrics: { 'Triệu chứng': 'CPU Worker 100% nhưng không xong việc', 'Tên gọi': 'Poison Pill Message' },
    },
    {
      title: 'Chiếc lồng cách ly Dead-Letter Queue (DLQ) + Retry Exponential Backoff',
      shortTitle: 'Hàng đợi DLQ',
      phase: 'solution',
      body: 'Cách xử lý chuẩn mực gồm 2 bước: (1) Thử lại với thời gian giãn cách tăng dần (**Exponential Backoff**: chờ 5s → 30s → 5 phút) phòng trường hợp SMTP chỉ chập chờn tạm thời; (2) Sau `maxRetries = 3` lần vẫn thất bại, Broker tự động đẩy `#905` sang **Dead-Letter Queue (DLQ)** và bắn cảnh báo cho kỹ sư kiểm tra & Replay sau, nhường đường cho hàng nghìn đơn sạch chạy tiếp!',
      callouts: [
        {
          kind: 'changed',
          title: 'Đừng bao giờ bỏ quên DLQ!',
          text: 'DLQ không phải "thùng rác" mà là "phòng cấp cứu": luôn gắn Alert khi `DLQ depth > 0` và làm sẵn nút/script **Redrive (Replay)** đẩy job về lại Queue chính sau khi đã sửa lỗi.',
        },
      ],
      visibleNodes: ['broker', 'w1', 'w2', 'dlq'],
      highlight: ['dlq'],
      packets: [
        { from: 'broker', to: 'w1', type: 'error', label: 'Job #905 lỗi 3/3 lần (Backoff)' },
        { from: 'broker', to: 'dlq', type: 'event', label: 'Cô lập #905 sang DLQ + Bắn Alert!' },
        { from: 'broker', to: 'w2', type: 'response', label: 'Job #906 sạch chạy bình thường' },
      ],
      metrics: { 'Số lần thử tối đa': 'maxRetries = 3 (Backoff 5s→30s→5m)', 'Tác dụng DLQ': 'Cách ly lỗi + Lưu lại để Replay' },
    },
    {
      title: 'At-least-once Delivery & Bắt buộc viết Consumer Idempotent!',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'Tình huống cực hay gặp: Worker `#1` đã **gửi email `#901` xong xuôi**, nhưng mạng bị giật đúng 1 ms trước khi gói `ACK` kịp tới Broker! Broker tưởng `#1` chết nên giao lại `#901` cho Worker `#2` — đó là bản chất của **At-least-once Delivery**. Do đó Worker `#2` BẮT BUỘC tra bảng **Dedup DB (`processed_messages`)**: thấy `message_id` đã tồn tại thì bỏ qua không gửi email lần 2 và trả `ACK` ngay!',
      callouts: [
        {
          kind: 'key',
          title: 'Công thức vàng của Hệ Phân Tán',
          text: '`At-least-once Delivery` (Broker đảm bảo không mất tin) + `Idempotent Consumer` (Code đảm bảo không làm trùng) = Hiệu ứng **Exactly-once Processing** trong thực tế!',
        },
      ],
      visibleNodes: ['broker', 'w1', 'w2', 'dedup'],
      highlight: ['w2', 'dedup'],
      packets: [
        { from: 'w1', to: 'broker', type: 'lost', label: 'Đã gửi mail nhưng rớt gói ACK!' },
        { from: 'broker', to: 'w2', type: 'request', label: 'Giao lại Job #901 (lần 2)' },
        { from: 'w2', to: 'dedup', type: 'dns', label: 'Tra message_id #901 → Đã làm rồi!' },
        { from: 'w2', to: 'broker', type: 'response', label: 'Bỏ qua gửi trùng & trả ACK!' },
      ],
      metrics: { 'Giao tin của Queue': 'At-least-once (Có thể giao ≥ 2 lần)', 'Bảo vệ': 'Deduplication UNIQUE(message_id)' },
    },
    {
      title: 'Tổng kết: Message Queue là "bộ giảm xóc" sống còn của mọi Backend hiện đại',
      shortTitle: 'Tổng kết MQ',
      phase: 'recap',
      body: 'Bất cứ tác vụ nào chậm, nặng CPU/I/O hoặc gọi sang bên thứ 3 (Email, SMS, PDF, nén ảnh/video, xuất Excel, đồng bộ thanh toán/kho vận) đều nên đi qua **Message Queue**: khách nhận phản hồi tức thì, tải đỉnh Flash Sale được dàn phẳng êm ái (**Peak Shaving**), Poison Pill bị cách ly vào **DLQ**, và **Idempotent Consumer** bảo vệ dữ liệu tuyệt đối an toàn!',
      visibleNodes: ['client', 'producer', 'broker', 'w1', 'w2', 'dlq', 'dedup'],
      highlight: ['broker', 'dlq', 'dedup'],
      packets: [
        { from: 'producer', to: 'broker', type: 'event', label: 'Đệm tải Flash Sale mượt mà' },
        { from: 'broker', to: 'w1', type: 'response', label: 'Manual ACK an toàn' },
        { from: 'w2', to: 'dedup', type: 'response', label: 'Idempotent 100%' },
      ],
      metrics: { '3 giá trị cốt lõi': 'Nhanh · Tách rời · Giảm xóc', 'Bộ ba an toàn': 'ACK + DLQ + Idempotency' },
    },
  ],
  theory: {
    intro:
      'Trong hệ thống phần mềm thực tế, không phải công việc nào cũng cần làm xong ngay trước mắt người dùng. **Message Queue (Hàng đợi thông điệp)** đứng giữa người tạo việc (**Producer**) và đội ngũ làm việc (**Consumer Workers**), biến những cú sốc traffic gấp hàng chục lần thành dòng chảy đều đặn, giúp API luôn phản hồi trong vài chục mili-giây và bảo vệ hệ thống trước lỗi dây chuyền.',
    beginnerAnalogy: {
      headline: 'Message Queue giống hệt "thanh kẹp phiếu order" giữa quầy thu ngân và gian bếp quán trà sữa giờ cao điểm!',
      story:
        '- **Không có hàng đợi (Đồng bộ — Synchronous)**: Thu ngân nhận tiền của bạn xong tự bỏ quầy chạy vào bếp pha ly trà sữa trân châu mất 4 phút mới quay lại tính tiền cho người thứ 2 → cả hàng 50 khách ngoài cửa chờ lâu quá bỏ sang quán đối thủ hết!\n- **Có hàng đợi (Message Queue)**: Thu ngân (**Producer**) chỉ thu tiền trong 10 giây, in phiếu kẹp lên thanh nhôm (**Message Broker / Queue**) rồi lập tức đón khách tiếp theo!\n- Đằng sau quầy, 3 nhân viên pha chế (**Consumer Workers**) cứ lần lượt rút từng phiếu xuống làm song song. Pha xong ly nào mới vứt phiếu đó vào giỏ đã hoàn tất (**`Manual ACK`**). Nếu nhân viên #1 bỗng bị đau bụng phải nghỉ giữa chừng mà chưa bỏ phiếu vào giỏ xong, quá 5 phút (**Visibility Timeout**) quản lý sẽ tự động chuyển phiếu đó cho nhân viên #2 pha tiếp để không khách nào bị mất ly!\n- Còn nếu có 1 phiếu ghi nhầm tên món không tồn tại trong thực đơn, pha thử 3 lần đều hỏng (**Poison Pill**) thì kẹp riêng sang góc bảng đỏ (**Dead-Letter Queue — DLQ**) để quản lý gọi xác nhận lại với khách, không làm tắc cả 40 ly trà sữa phía sau!\n- Trước khi pha mỗi ly, nhân viên luôn liếc sổ ghi mã hóa đơn đã pha (**Dedup DB — Idempotency**) để dù phiếu có lỡ in nhầm 2 bản cũng tuyệt đối không pha dư 2 ly!',
      mapping: [
        { realLife: 'Quầy thu ngân thu tiền & in phiếu trong 10 giây', techConcept: 'Producer (Order API)', meaning: 'Đẩy tin nhắn nhẹ vào hàng đợi (~2 ms) rồi trả `201/202` ngay cho khách hàng.' },
        { realLife: 'Thanh kẹp phiếu order bằng nhôm bền chắc', techConcept: 'Durable Message Queue (RabbitMQ / SQS / BullMQ)', meaning: 'Lưu trữ bền vững danh sách công việc trên đĩa để không mất khi mất điện.' },
        { realLife: '3 nhân viên pha chế rút phiếu làm song song, xong mới vứt phiếu', techConcept: 'Competing Consumers + Manual ACK', meaning: 'Chia tải song song, dễ scale ngang; Broker chỉ xóa tin sau khi nhận xác nhận xong.' },
        { realLife: 'Góc bảng đỏ kẹp riêng phiếu ghi sai tên món', techConcept: 'Dead-Letter Queue (DLQ)', meaning: 'Cách ly Poison Pill sau `maxRetries` lần thử để không chặn hàng đợi chính.' },
        { realLife: 'Sổ đánh dấu mã hóa đơn đã pha xong để tránh làm 2 ly', techConcept: 'Idempotent Consumer (Deduplication Table)', meaning: 'Chống xử lý trùng khi Broker giao lặp tin nhắn theo chuẩn `At-least-once`.' },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao phải dùng Message Queue? 3 bài toán gốc rễ của kiến trúc bất đồng bộ',
        paragraphs: [
          'Nhiều người mới nghĩ Message Queue chỉ dùng để "gửi email cho đỡ chậm", nhưng dưới góc độ Thiết kế Hệ thống (System Design), nó giải quyết đồng thời 3 bài toán sống còn mà HTTP đồng bộ không bao giờ xử lý tốt được:',
          '**Thứ nhất — Giảm độ trễ trải nghiệm (Latency Reduction)**: Mắt người cảm nhận độ trễ trên 1 giây là chậm chạp. Khi tách các tác vụ I/O nặng (PDF, SMTP, nén ảnh, gọi API đối tác) sang nền, API chính chỉ còn việc ghi Database + Enqueue, giữ độ trễ ổn định ở mức 20–50 ms.',
          '**Thứ hai — Tách rời lỏng lẻo (Temporal & Fault Decoupling)**: Nếu `Order API` gọi trực tiếp `Invoice Service` qua HTTP, cả hai phải cùng sống tại cùng 1 thời điểm. Khi có Queue đứng giữa, dù `Invoice Service` bảo trì hay sập hẳn 30 phút, `Order API` vẫn nhận đơn bán hàng bình thường — khi `Invoice Service` bật lại, nó tự động hút hết tồn đọng trong Queue ra xử lý bù không sót 1 đơn nào!',
          '**Thứ ba — Dàn phẳng tải đỉnh (Load Leveling / Peak Shaving)**: Vào 00:00 Flash Sale, lượng đơn đổ vào có thể nhảy từ 50 req/s lên 5.000 req/s (gấp 100×). Nếu bạn mua đủ máy chủ Database và đối tác để chịu đỉnh 5.000 req/s thì 23 tiếng còn lại trong ngày lãng phí 99% tiền hạ tầng! Queue đóng vai bể chứa hấp thụ toàn bộ đỉnh sóng đó và xả đều đặn 300 job/s cho Worker phía sau xử lý êm ru.',
        ],
      },
      {
        heading: '2. 3 cấp độ đảm bảo giao tin nhắn (Delivery Semantics) trong hệ phân tán',
        paragraphs: [
          'Một câu hỏi phỏng vấn Backend kinh điển: *"Message Queue đảm bảo giao tin nhắn mấy lần?"*. Do định lý mạng thực tế (gói tin TCP/ACK có thể bị rớt bất cứ lúc nào), không tồn tại phép màu tự động nào làm mọi thứ hoàn hảo mà không đánh đổi. Hiểu rõ bảng so sánh dưới đây giúp bạn không bao giờ viết code gây gửi đúp email hay trừ tiền 2 lần:',
        ],
        table: {
          headers: ['Cấp độ giao tin', 'Cách hoạt động cốt lõi', 'Rủi ro tiềm ẩn', 'Khi nào nên dùng?'],
          rows: [
            ['**At-most-once** *(Tối đa 1 lần)*', 'Broker xóa tin ngay khi vừa đẩy đi (`Auto-ACK`), không chờ Worker xử lý xong', 'Có thể **mất tin nhắn** vĩnh viễn nếu Worker crash giữa chừng', 'Log ít quan trọng, dữ liệu cảm biến IoT/GPS cập nhật liên tục mỗi giây'],
            ['**At-least-once** *(Ít nhất 1 lần — Chuẩn mặc định)*', 'Broker chỉ xóa khi nhận `Manual ACK`; nếu rớt mạng hoặc hết `Visibility Timeout` sẽ giao lại', 'Không bao giờ mất tin, nhưng **có thể giao trùng ≥ 2 lần** nếu mất gói `ACK`', '**95% hệ thống thực tế**: đơn hàng, email, xuất hóa đơn, thanh toán — **kết hợp Idempotent Consumer!**'],
            ['**Exactly-once** *(Chính xác 1 lần)*', 'Chỉ đạt hiệu ứng tương đương ở tầng ứng dụng bằng công thức: `At-least-once` + **Idempotent Consumer** (hoặc giao dịch hẹp trong nội bộ 1 hệ thống như Kafka Transactions)', 'Rất đắt đỏ về hiệu năng và bất khả thi khi có tác vụ gọi ra ngoài (SMTP, VNPay, SMS)', 'Nghiệp vụ tài chính cốt lõi (bắt buộc triển khai bằng khóa chống trùng ở đích!)'],
          ],
        },
      },
      {
        heading: '3. Cơ chế bên trong Broker: ACK/NACK, Visibility Timeout, Prefetch & Backpressure',
        paragraphs: [
          'Để vận hành RabbitMQ, AWS SQS hay BullMQ ổn định trên Production mà không gặp sự cố treo Worker hay hết RAM, bạn cần nắm vững 4 thông số điều khiển dòng chảy:',
          '**Manual ACK & NACK**: Tuyệt đối tắt chế độ `autoAck: true` cho nghiệp vụ quan trọng. Khi Worker làm xong mới gọi `channel.ack(msg)`. Nếu gặp lỗi tạm thời (DB bận, mạng chập chờn), đừng gọi `nack(requeue=true)` ngay lập tức vì sẽ tạo vòng lặp nóng đốt 100% CPU — hãy đẩy vào **Delay/Retry Queue** có độ trễ tăng dần (Exponential Backoff + Jitter).',
          '**Prefetch Count (QoS) & Backpressure**: Trong RabbitMQ, nếu bạn quên cấu hình `channel.prefetch(10)`, Broker sẽ mặc định đổ ào ạt hàng chục nghìn tin nhắn vào bộ đệm RAM của Worker đầu tiên (gây chết OOM và bỏ đói các Worker mới bật thêm!). Đặt `prefetch` vừa phải (VD: 5–20 tùy độ nặng của job) giúp chia việc công bằng (**Fair Dispatch**) và tạo áp suất ngược (**Backpressure**) bảo vệ Worker.',
        ],
        code: {
          language: 'text',
          caption: 'Vòng đời đầy đủ của một tin nhắn từ Queue chính → Retry Backoff → DLQ',
          content: `Producer (Order API)
   │  Publish (persistent=true, messageId="msg_901")
   ▼
[ Main Queue: queue.order.email ]  (durable=true, prefetch=10)
   │
   ├──► Worker nhận job (bắt đầu đếm Visibility Timeout = 60s)
   │       ├─ Thành công ──► Gửi Manual ACK ──► Broker xóa khỏi Queue
   │       ├─ Worker crash ─► Hết 60s không thấy ACK ──► Giao lại Worker khác
   │       └─ Lỗi xử lý ───► Kiểm tra retryCount:
   │                           ├─ < 3 lần ──► Retry Queue (Delay: 5s → 30s → 300s)
   │                           └─ = 3 lần ──► [ Dead-Letter Queue: dlq.order.email ]
   │                                                  └─► Bắn Alert Slack/PagerDuty
   │                                                  └─► Fix bug → Replay về Main Queue`,
        },
      },
      {
        heading: '4. Viết Consumer Idempotent chuẩn mực chống xử lý trùng khi At-least-once',
        paragraphs: [
          'Vì mọi hàng đợi tin cậy đều chạy `At-least-once`, bạn PHẢI coi việc nhận trùng tin nhắn là chuyện bình thường chắc chắn sẽ xảy ra trên Production. Bí quyết chuẩn nhất là tạo một bảng `processed_messages` có khóa chính (`PRIMARY KEY` hoặc `UNIQUE`) trên `message_id` trong PostgreSQL/MySQL để nguyên tử hóa việc kiểm tra trùng ngay cả khi 2 Worker cùng nhận 1 job ở đúng cùng 1 mili-giây:',
        ],
        code: {
          language: 'typescript',
          caption: 'emailWorker.ts — Chống gửi đúp email nguyên tử bằng ràng buộc UNIQUE trong DB',
          content: `async function handleOrderEmailJob(msg: { messageId: string; orderId: string; email: string }) {
  // 1. Chèn nguyên tử messageId vào bảng Deduplication (chống Race Condition giữa 2 Worker)
  const inserted = await db.query(
    'INSERT INTO processed_messages (message_id, processed_at) VALUES (?, NOW()) ON CONFLICT DO NOTHING RETURNING message_id',
    [msg.messageId]
  );

  if (inserted.rowCount === 0) {
    // Tin nhắn đã được xử lý trước đó (do giao lặp At-least-once) -> Bỏ qua & ACK an toàn!
    console.log('Skip duplicate message: ' + msg.messageId);
    return 'ACK';
  }

  try {
    // 2. Thực thi tác vụ thật (gửi email kèm Idempotency-Key nếu provider hỗ trợ)
    await smtpClient.sendOrderConfirmation(msg.email, msg.orderId);
    return 'ACK';
  } catch (err) {
    // 3. Nếu gửi SMTP lỗi thật, xóa dấu vết để lần Retry sau được phép thử lại
    await db.query('DELETE FROM processed_messages WHERE message_id = ?', [msg.messageId]);
    throw err;
  }
}`,
        },
      },
      {
        heading: '5. Chiến lược chia làn hàng đợi (Bulkhead / Priority Queues) & Giám sát vận hành',
        paragraphs: [
          'Một lỗi kiến trúc cực kỳ phổ biến khi hệ thống bắt đầu lớn là dùng chung một hàng đợi duy nhất cho mọi loại công việc. Nếu bạn nhét cả **Email OTP đăng nhập (SLA < 5 giây)** lẫn chiến dịch **500.000 Email quảng cáo cuối tuần** vào chung 1 Queue, khách hàng đăng nhập sẽ bị xếp sau 500.000 thư rác (Head-of-Line Blocking) và chờ 30 phút không thấy mã OTP!',
          'Giải pháp chuẩn Senior là áp dụng mẫu **Bulkhead (Vách ngăn tàu thủy)**: tách thành các Queue vật lý độc lập với cụm Worker riêng theo độ ưu tiên (`queue:critical-otp`, `queue:transactional-order`, `queue:bulk-marketing`).',
          'Kèm theo đó, luôn theo dõi 3 chỉ số sống còn trên Dashboard Grafana: **(1) Queue Depth** (số tin tồn đọng), **(2) Oldest Message Age** (tuổi của tin nhắn lâu nhất chưa được xử lý — quan trọng hơn cả Queue Depth!), và **(3) DLQ Depth** (cảnh báo ngay khi `> 0`).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Quên bật Persistence (Lưu xuống đĩa) cho Queue & Message',
        scenario: 'Triển khai RabbitMQ hoặc Redis BullMQ với cấu hình mặc định chỉ giữ tin nhắn trên RAM (`durable: false`, Redis không bật AOF). Một đêm máy chủ khởi động lại đột ngột do cập nhật bảo mật.',
        impact: 'Toàn bộ 15.000 job xuất hóa đơn điện tử và đồng bộ giao hàng đang chờ trong hàng đợi bốc hơi sạch không để lại dấu vết!',
        mitigation: 'Luôn khai báo `durable: true` cho Queue và `persistent: true` (`deliveryMode: 2`) cho từng tin nhắn (dùng RabbitMQ Quorum Queues nhân bản đa nút), bật Redis AOF (`appendfsync everysec`), hoặc dùng dịch vụ quản lý đa vùng như AWS SQS.',
      },
      {
        title: 'Visibility Timeout ngắn hơn thời gian chạy thực tế của Worker',
        scenario: 'Job nén video 4K hoặc xuất file Excel 1 triệu dòng tốn 90 giây, nhưng kỹ sư để mặc định `Visibility Timeout = 30s` trên SQS.',
        impact: 'Đúng giây thứ 31, khi Worker `#1` vẫn đang chạy ngon lành, Broker tưởng `#1` chết nên giao đúng job đó cho Worker `#2`, rồi giây thứ 61 giao tiếp cho `#3` → 3 máy cùng cày 1 video tốn 3× CPU, ghi đè file S3 lẫn nhau và gửi 3 email thông báo!',
        mitigation: 'Đặt `Visibility Timeout ≥ 2–3 ×` thời gian chạy p99 của job, và với job dài không cố định thời lượng thì cài vòng lặp **Heartbeat (`ChangeMessageVisibility`)** gia hạn khóa mỗi 20 giây khi Worker còn sống.',
      },
      {
        title: 'Bão Retry tức thời (Retry Storm) đánh sập đối tác bên thứ 3',
        scenario: 'Cổng gửi SMS bị chậm trong 20 giây; 10.000 job đồng loạt nhận lỗi rồi gọi `NACK` đẩy lại đầu hàng đợi chạy thử lại ngay lập tức không có độ trễ.',
        impact: '10.000 job biến thành 300.000 request/phút giội bom vào cổng SMS khiến cổng SMS sập hẳn và kéo sập luôn cụm Worker vì cạn kiệt connection pool.',
        mitigation: 'Luôn cấu hình **Exponential Backoff + Random Jitter** (VD: 5s → 30s → 3 phút ± 20% ngẫu nhiên) và kết hợp **Circuit Breaker** tạm dừng hút tin từ Queue khi đối tác đang sập.',
      },
      {
        title: 'Bẫy Payload khổng lồ (Oversized Message) làm nghẽn Broker',
        scenario: 'Developer nhét nguyên file ảnh 15 MB mã hóa Base64 vào thẳng nội dung JSON tin nhắn gửi vào RabbitMQ/SQS.',
        impact: 'SQS báo lỗi vượt giới hạn `256 KB`; RabbitMQ bị tràn RAM, chậm ghi đĩa nặng nề và tắc băng thông mạng nội bộ toàn cụm.',
        mitigation: 'Áp dụng **Claim-Check Pattern**: upload file lớn lên Object Storage (S3 / MinIO / GCS) trước, rồi chỉ gửi đường dẫn siêu nhẹ `{ fileUrl: "s3://bucket/video-901.mp4" }` (~150 byte) qua Message Queue!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý tin nhắn rơi vào Dead-Letter Queue (DLQ)',
        junior: 'Cấu hình DLQ cho đủ checklist rồi... quên luôn không ai nhìn tới — 6 tháng sau kế toán đối soát mới phát hiện 12.000 hóa đơn lỗi nằm im trong DLQ!',
        senior: 'Gắn **Alert báo động ngay khi `DLQ depth > 0`**, lưu kèm metadata lỗi (`errorCode`, `stackTrace`, `failedAt`) và xây dựng sẵn công cụ **Redrive / Replay** (có Rate Limit) để sau khi vá bug có thể đẩy tin từ DLQ về lại Queue chính xử lý bù sạch sẽ.',
      },
      {
        topic: 'Phân tách hàng đợi ưu tiên (Bulkhead Isolation)',
        junior: 'Dồn hết mọi tác vụ (OTP đăng nhập, xác nhận đơn hàng, gửi 500.000 email bản tin marketing) vào chung 1 Queue duy nhất cho tiện cấu hình.',
        senior: 'Tách riêng từng Queue vật lý kèm nhóm Worker độc lập theo SLA (`queue:otp-p0`, `queue:order-p1`, `queue:marketing-p3`) để chiến dịch quảng cáo không bao giờ làm kẹt mã OTP đăng nhập của khách.',
      },
      {
        topic: 'Chiến lược Auto-Scaling cụm Worker',
        junior: 'Cấu hình Auto-Scale Worker theo % CPU máy chủ — trong khi Worker chờ I/O mạng (gọi SMTP/API) nên CPU chỉ 15% dù hàng đợi đã tồn 100.000 tin!',
        senior: 'Dùng **KEDA** (Kubernetes Event-driven Autoscaling) hoặc CloudWatch Alarm để Auto-Scale số lượng Worker trực tiếp theo **`Queue Depth` và `Oldest Message Age`**!',
      },
      {
        topic: 'Bảo toàn tin nhắn khi ghi DB + đẩy Queue (Dual-Write)',
        junior: 'Viết nối tiếp `await db.insert(order); await queue.publish(job);` và cầu nguyện mạng không đứt giữa hai dòng code đó.',
        senior: 'Nhận diện ngay rủi ro **Dual-Write** và áp dụng **Transactional Outbox Pattern** cho các nghiệp vụ không được phép mất job (đơn hàng, thanh toán, xuất kho).',
      },
    ],
    myths: [
      {
        myth: 'Message Queue luôn đảm bảo 100% thứ tự FIFO (tin #1 xong hoàn toàn rồi mới tới tin #2).',
        truth:
          'Ngay cả khi Queue đẩy ra đúng thứ tự, chỉ cần có **≥ 2 Consumer Worker chạy song song** (Competing Consumers), Worker `#2` hoàn toàn có thể làm xong tin `#2` trước khi Worker `#1` làm xong tin `#1`! Nếu thực sự cần thứ tự nghiêm ngặt theo từng đối tượng (VD: từng đơn hàng), phải dùng **FIFO Queue kèm Message Group ID** (AWS SQS FIFO) hoặc **Partition Key** (Apache Kafka).',
      },
      {
        myth: 'Dùng Message Queue là sẽ không bao giờ xử lý trùng tin nhắn vì mỗi tin chỉ lấy ra 1 lần.',
        truth:
          'SAI! Hầu hết hàng đợi tin cậy đều chạy theo cơ chế **At-least-once Delivery**: chỉ cần gói `ACK` bị rớt mạng hoặc Worker chạy quá `Visibility Timeout` là cùng 1 tin nhắn sẽ được giao lại lần thứ 2. Trách nhiệm chống xử lý trùng LUÔN nằm ở **Idempotent Consumer**!',
      },
      {
        myth: 'Chỉ cần dùng `Promise` chạy ngầm không `await` (fire-and-forget) trong Node.js/Express là giống Message Queue rồi, khỏi cần cài RabbitMQ/Redis cho rườm rà!',
        truth:
          'Fire-and-forget trong RAM sẽ **mất sạch 100% công việc** ngay khi bạn deploy code mới, restart container hay gặp lỗi OOM! Nó cũng không có Retry, không có DLQ, không có Backpressure và không chia tải được sang nhiều máy Worker độc lập.',
      },
      {
        myth: 'RabbitMQ hay SQS chỉ dành cho hệ thống Microservices lớn, Monolith không cần dùng.',
        truth:
          'Hoàn toàn ngược lại! Một ứng dụng **Modular Monolith** nhỏ dùng chung 1 cụm Redis BullMQ hoặc SQS để tách việc gửi email, tạo PDF, resize ảnh là bước nâng cấp dễ làm nhất và mang lại hiệu quả tốc độ + độ bền lớn nhất ngay từ những ngày đầu startup!',
      },
    ],
    references: [
      { label: 'RabbitMQ Docs — Work Queues, Manual ACK & Prefetch QoS', url: 'https://www.rabbitmq.com/tutorials/tutorial-two-javascript' },
      { label: 'AWS SQS Docs — Dead-Letter Queues & Visibility Timeout', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html' },
      { label: 'Enterprise Integration Patterns — Claim-Check & Competing Consumers', url: 'https://www.enterpriseintegrationpatterns.com/patterns/messaging/CompetingConsumers.html' },
      { label: 'BullMQ Official Guide — Retries, Backoff & Rate Limiting', url: 'https://docs.bullmq.io/guide/retrying-failing-jobs' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki / Lazada (Flash Sale 11.11)',
      tag: 'Peak Shaving & Load Leveling',
      title: 'Hấp thụ 50.000 đơn hàng/phút mà không đánh sập hệ thống xuất hóa đơn & đối tác kho vận',
      story:
        'Đúng 00:00 ngày siêu sale 11.11, số đơn hàng tăng vọt gấp 30–50 lần chỉ trong 2 phút đầu, nhưng hệ thống kế toán xuất hóa đơn điện tử và API tạo vận đơn của các hãng giao hàng (GHN, GHTK, Viettel Post) chỉ chịu được tốc độ ổn định. Nhờ lớp **Message Queue** đứng làm bể đệm giảm xóc ở giữa, API Đặt hàng nhận đơn mượt mà trong ~35 ms, còn các cụm Worker phía sau rút dần job theo đúng ngưỡng Rate Limit của từng đối tác — vừa không mất 1 đơn nào, vừa không tự DDoS đối tác.',
      takeaway: 'Message Queue biến lưu lượng hình mũi nhọn chết người (Traffic Spike) thành dòng chảy phẳng êm ái cho toàn bộ hạ tầng phía sau.',
    },
    {
      app: 'YouTube / TikTok / Canva (Media Processing Pipeline)',
      tag: 'Claim-Check Pattern & Long-running Jobs',
      title: 'Tải lên video 4K nặng 500 MB trong vài giây rồi chuyển mã ngầm qua hàng loạt Worker GPU',
      story:
        'Khi bạn tải một video lên TikTok hay YouTube, ứng dụng không bao giờ bắt bạn mở màn hình chờ 10 phút để máy chủ nén video sang 360p, 720p, 1080p và tạo ảnh thumbnail. Video gốc được đẩy thẳng lên Object Storage (S3/GCS), sau đó API chỉ bắn một tin nhắn nhẹ vài trăm byte chứa đường dẫn file (**Claim-Check Pattern**) vào hàng đợi `queue:video-transcode`. Hàng trăm GPU Worker kéo việc về xử lý song song kèm gia hạn Visibility Timeout định kỳ, xong độ phân giải nào cập nhật trạng thái ngay độ phân giải đó.',
      takeaway: 'Không bao giờ nhét file nặng vào Queue — hãy kết hợp Object Storage + Claim-Check Pattern + Heartbeat gia hạn Visibility Timeout.',
    },
    {
      app: 'VNPay / MoMo / Ngân hàng số (Webhook & Thông báo giao dịch)',
      tag: 'Priority Bulkhead + Retry Backoff + DLQ',
      title: 'Bảo đảm thông báo biến động số dư & Webhook đối tác tới trong 2 giây ngay cả khi chạy chiến dịch khuyến mãi',
      story:
        'Các ví điện tử và ngân hàng tại Việt Nam tách tuyệt đối hàng đợi `queue:otp-and-balance` (ưu tiên tối cao, cụm Worker riêng luôn dư công suất) khỏi `queue:promo-push` (gửi hàng triệu thông báo khuyến mãi). Khi đẩy Webhook báo thanh toán thành công sang server của các shop đối tác, nếu server shop đang chập chờn, Worker sẽ tự động retry theo lịch giãn cách (`10s → 1 phút → 5 phút → 30 phút`) kèm `Idempotency-Key` trong header trước khi đưa vào DLQ cảnh báo đội vận hành.',
      takeaway: 'Tách làn ưu tiên (Bulkhead) kết hợp Retry Exponential Backoff giúp hệ thống tài chính giữ SLA ổn định trước cả tải nội bộ lẫn lỗi từ đối tác bên ngoài.',
    },
  ],
  lab: {
    folderPath: 'labs/m8-02-message-queue',
    summary: 'Thực hành tương tác trực tiếp với **Simulator Queue & DLQ** ở góc trên bên phải và chạy trọn bộ chu trình `Producer → Queue → Visibility Timeout → Retry Backoff → DLQ → Idempotent Consumer` ngay trên PowerShell Windows bằng Node.js (không cần cài Docker hay RabbitMQ nặng máy).',
    tools: ['Windows PowerShell', 'Node.js 18+', 'Simulator Queue & DLQ'],
    steps: [
      {
        title: 'Kiểm tra môi trường Node.js trên Windows PowerShell',
        instruction: 'Mở Windows Terminal / PowerShell để chắc chắn máy bạn đã sẵn sàng chạy các bài mô phỏng hàng đợi bằng Node.js.',
        command: 'node -v',
        expectedOutput: 'v20.11.1',
        tip: 'Bạn cũng có thể nhấn nút "Chạy thử ngay" ngay trên web để xem kết quả tức thì trong Terminal mô phỏng!',
      },
      {
        title: 'Mô phỏng Retry 3 lần rồi cách ly Poison Pill sang Dead-Letter Queue (DLQ)',
        instruction: 'Chạy đoạn script Node.js sau để quan sát Job `#1` và `#3` hợp lệ được `ACK` nhanh chóng, còn Job `#2` (Poison Pill lỗi dữ liệu) thử lại 3 lần thất bại sẽ bị cô lập sang `DLQ` thay vì làm tắc hàng đợi chính.',
        command: 'node -e "const q=[{id:1,ok:true,r:0},{id:2,ok:false,r:0},{id:3,ok:true,r:0}],dlq=[];while(q.length){const m=q.shift();if(m.ok){console.log(\'ACK\',m.id);}else if(++m.r<3){console.log(\'RETRY\',m.id,\'lan\',m.r);q.push(m);}else{console.log(\'MOVE TO DLQ\',m.id);dlq.push(m);}}console.log(\'DLQ:\',JSON.stringify(dlq));"',
        expectedOutput: 'ACK 1\nRETRY 2 lan 1\nACK 3\nRETRY 2 lan 2\nMOVE TO DLQ 2\nDLQ: [{"id":2,"ok":false,"r":3}]',
        tip: 'Quan sát kỹ: Job #3 vẫn được xử lý xong ngay sau lần retry 1 của Job #2, tuyệt đối không bị chết kẹt!',
      },
      {
        title: 'Mô phỏng Visibility Timeout cứu đơn hàng khi Worker #1 bị crash giữa chừng',
        instruction: 'Giả lập Worker `#1` nhận Job `#903` nhưng bị sập nguồn không gửi `ACK`; sau khi hết `Visibility Timeout`, Broker tự động giao lại cho Worker `#2` hoàn thành.',
        command: 'node -e "const job={id:903,acked:false};console.log(\'W1 nhan job\',job.id,\'-> CRASH! (khong ACK)\');if(!job.acked){console.log(\'Het Visibility Timeout -> Giao lai cho W2\');job.acked=true;console.log(\'W2 xong -> ACK\',job.id);}"',
        expectedOutput: 'W1 nhan job 903 -> CRASH! (khong ACK)\nHet Visibility Timeout -> Giao lai cho W2\nW2 xong -> ACK 903',
      },
      {
        title: 'Kiểm chứng Idempotent Consumer chống gửi trùng email khi At-least-once',
        instruction: 'Giả lập Broker giao nhầm `msg_901` hai lần liên tiếp do rớt gói `ACK`. Bảng Deduplication (`Set` / khóa `UNIQUE` trong DB) đảm bảo email chỉ được gửi đúng 1 lần duy nhất.',
        command: 'node -e "const seen=new Set();for(const id of [\'msg_901\',\'msg_901\',\'msg_902\']){if(seen.has(id)){console.log(\'SKIP DUP + ACK:\',id);continue;}seen.add(id);console.log(\'SEND EMAIL + ACK:\',id);}"',
        expectedOutput: 'SEND EMAIL + ACK: msg_901\nSKIP DUP + ACK: msg_901\nSEND EMAIL + ACK: msg_902',
      },
      {
        title: 'Tính lịch giãn cách Exponential Backoff + Jitter chống bão Retry',
        instruction: 'Quan sát thời gian chờ tăng theo hàm mũ (5s → 10s → 20s → 40s) kết hợp độ lệch ngẫu nhiên (Jitter) giúp hàng nghìn job lỗi không đồng loạt giội lại vào cùng 1 giây.',
        command: 'node -e "for(let i=0;i<4;i++){const base=5*Math.pow(2,i);const jitter=Math.round(base*0.2);console.log(\'Lan thu\',i+1,\': cho ~\'+base+\'s (+/- \'+jitter+\'s)\');}"',
        expectedOutput: 'Lan thu 1 : cho ~5s (+/- 1s)\nLan thu 2 : cho ~10s (+/- 2s)\nLan thu 3 : cho ~20s (+/- 4s)\nLan thu 4 : cho ~40s (+/- 8s)',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Retry trong hàng đợi, ta không nên thử lại ngay lập tức 3 lần trong vòng 10 mili-giây mà phải dùng **Exponential Backoff + Jitter**?',
      'Điều gì xảy ra nếu hệ thống đã `INSERT` đơn hàng vào PostgreSQL thành công nhưng đúng tích tắc sau RabbitMQ bị mất mạng khiến việc đẩy job gửi email thất bại?',
      'Vì sao khi giám sát sức khỏe hàng đợi trên Production, chỉ số **Oldest Message Age** (tuổi tin nhắn cũ nhất) thường phát hiện sự cố sớm và chính xác hơn chỉ nhìn **Queue Depth**?',
      'Nếu bạn có một job nén video 4K mất tối đa 3 phút, bạn sẽ đặt `Visibility Timeout` bao nhiêu giây và làm gì nếu thỉnh thoảng có video dài 10 phút?',
    ],
  },
  quiz: [
    {
      id: 'm8-02-q1',
      kind: 'single',
      prompt: 'Lợi ích trực tiếp nhất khi đẩy tác vụ tạo hóa đơn PDF và gửi email xác nhận đơn hàng vào **Message Queue** là gì?',
      options: [
        'Thay thế hoàn toàn Database quan hệ bằng hàng đợi bền vững để lưu trữ lâu dài toàn bộ lịch sử đơn hàng',
        'Đảm bảo 100% thứ tự FIFO tuyệt đối kể cả khi chạy song song nhiều Worker ở tốc độ xử lý khác nhau',
        'Giảm thời gian phản hồi cho khách, tách luồng đặt hàng khỏi lỗi SMTP và dàn phẳng tải đỉnh',
        'Tự động mã hóa đầu cuối toàn bộ tệp hóa đơn PDF và đính kèm chữ ký số DKIM ngay tại tầng Broker',
      ],
      correctIndex: 2,
      explanation: 'Producer chỉ mất ~2 ms để đẩy tin nhắn nhẹ vào Queue rồi trả kết quả ngay cho khách; các Worker chạy nền sẽ xử lý công việc chậm theo đúng tốc độ chịu tải mà không kéo sập luồng đặt hàng.',
    },
    {
      id: 'm8-02-q2',
      kind: 'single',
      prompt: 'Cơ chế **Manual `ACK` (Acknowledgment)** kết hợp **Visibility Timeout** trong Message Queue giúp đảm bảo điều gì?',
      options: [
        'Chỉ xóa tin khi Consumer gửi `ACK`; nếu Worker crash giữa chừng, hết timeout tin sẽ được giao lại',
        'Đảm bảo tuyệt đối mô hình Exactly-once nên Consumer không bao giờ nhận trùng một tin nhắn quá một lần duy nhất',
        'Tự động xóa tin nhắn ngay khi Worker vừa kéo ra khỏi hàng đợi để giải phóng tối đa bộ nhớ RAM cho Broker',
        'Tự động xác thực cú pháp JSON của tin nhắn và sửa các trường bị thiếu trước khi chuyển cho Consumer',
      ],
      correctIndex: 0,
      explanation: 'Nhờ Manual ACK + Visibility Timeout, nếu tiến trình Worker bị tắt đột ngột hay mất điện giữa lúc đang xử lý, công việc không bị thất lạc mà tự động được giao lại cho Worker khỏe.',
    },
    {
      id: 'm8-02-q3',
      kind: 'incident',
      context: 'Một hệ thống thương mại điện tử chạy chung 1 hàng đợi email duy nhất cho cả "Gửi mã OTP đăng nhập" lẫn "Gửi 300.000 email khuyến mãi cuối tuần". Đúng 9:00 sáng khi team Marketing bấm chạy chiến dịch, hàng nghìn khách hàng báo không thể đăng nhập vì phải chờ 25 phút mã OTP mới tới hộp thư!',
      prompt: 'Giải pháp kiến trúc hàng đợi nào xử lý triệt để sự cố này?',
      options: [
        'Chuyển toàn bộ Worker từ chế độ `Manual-ACK` sang `Auto-ACK` để rút ngắn thời gian xác nhận từng email',
        'Tăng `prefetch` của nhóm Worker lên không giới hạn (`0`) để mỗi tiến trình kéo nhanh toàn bộ hàng đợi',
        'Giảm `Visibility Timeout` xuống 5 giây để các mã OTP bị chờ lâu sớm được đẩy ngược lên đầu',
        'Tách thành các hàng đợi riêng theo độ ưu tiên kèm cụm Worker độc lập (Bulkhead Isolation)',
      ],
      correctIndex: 3,
      explanation: 'Tách biệt hàng đợi theo độ nhạy thời gian (Bulkhead / Priority Isolation) đảm bảo hàng trăm nghìn email marketing không bao giờ gây tắc nghẽn đầu hàng (Head-of-Line Blocking) cho luồng OTP sống còn.',
    },
    {
      id: 'm8-02-q4',
      kind: 'incident',
      context: 'Đội vận hành phát hiện các Worker nén video 4K (mỗi video nén mất ~75 giây) đang chạy CPU 100%, hóa đơn AWS tăng gấp 3 và mỗi video bị nén đi nén lại đúng 3 lần liên tiếp trên 3 Worker khác nhau rồi đẩy vào DLQ! Kiểm tra cấu hình SQS thấy `Visibility Timeout` đang để mặc định là `30 giây`.',
      prompt: 'Nguyên nhân gốc rễ và cách khắc phục chuẩn xác nhất là gì?',
      options: [
        'Số lượng Worker đang mở quá nhiều gây tranh chấp khóa hàng đợi → giảm số Worker xuống 1 và tăng `maxRetries` lên 10',
        '`Visibility Timeout` (30s) ngắn hơn thời gian xử lý (75s) → tăng timeout ≥ 180s hoặc gia hạn Heartbeat',
        'Kích thước video 4K vượt giới hạn payload 256 KB của SQS nên Broker tự nhân bản thành 3 phần rời rạc rồi báo lỗi',
        'Thiếu chế độ FIFO trên hàng đợi SQS khiến 3 Worker đồng thời lấy nhầm cùng một bản sao ngay từ giây đầu',
      ],
      correctIndex: 1,
      explanation: 'Khi thời gian xử lý thực tế vượt quá Visibility Timeout, tin nhắn hiện trở lại trên Queue trong lúc Worker #1 vẫn đang chạy, gây xử lý trùng song song và tốn gấp 3 tài nguyên!',
    },
    {
      id: 'm8-02-q5',
      kind: 'single',
      prompt: 'Vai trò cốt lõi của **Dead-Letter Queue (DLQ)** là gì?',
      options: [
        'Lưu trữ vĩnh viễn toàn bộ các tin nhắn đã xử lý thành công nhằm phục vụ đối soát kế toán và phân tích dữ liệu BI',
        'Tự động lưu trữ các tệp đính kèm nặng vượt quá 256 KB (như ảnh và video) thay cho dịch vụ Object Storage S3',
        'Cô lập tin nhắn lỗi sau khi hết số lần Retry để không kẹt hàng đợi chính, phục vụ điều tra và Replay',
        'Đóng vai trò bộ đệm ưu tiên cao giúp các tin nhắn khẩn cấp như mã OTP đi vòng qua hàng đợi thông thường',
      ],
      correctIndex: 2,
      explanation: 'Không có DLQ, chỉ một tin nhắn hỏng định dạng sẽ lặp đi lặp lại vô tận làm ngốn hết tài nguyên Worker hoặc chặn tắc cả hàng đợi chính.',
    },
    {
      id: 'm8-02-q6',
      kind: 'single',
      prompt: 'Vì sao khi dùng Message Queue theo chuẩn **At-least-once Delivery**, kỹ sư BẮT BUỘC phải viết Consumer có tính **Idempotent**?',
      options: [
        'Chế độ At-least-once mặc định nhân bản sẵn mỗi tin nhắn gửi đồng thời tới toàn bộ Worker đang chạy để tăng độ dự phòng',
        'Gói `ACK` có thể rớt mạng hoặc quá timeout khiến tin bị giao lặp → cần kiểm tra `message_id` chống xử lý đúp',
        'Broker thường bỏ sót tin nhắn khi quá tải nên Consumer cần tự gọi lại hàm xử lý nhiều lần để đảm bảo đủ dữ liệu',
        'Consumer Idempotent giúp bỏ qua hoàn toàn nhu cầu dùng `Manual-ACK` và `Visibility Timeout` trên hệ thống',
      ],
      correctIndex: 1,
      explanation: 'At-least-once đảm bảo không mất tin nhưng chấp nhận xác suất giao trùng; Consumer Idempotent (lũy đẳng) đảm bảo dù tin nhắn tới 1 lần hay 5 lần thì kết quả cuối cùng vẫn chính xác như chạy đúng 1 lần.',
    },
  ],
  interview: [
    {
      question: 'Sự khác nhau cốt lõi giữa **Point-to-Point Message Queue** (Competing Consumers) và mô hình **Pub/Sub** (Publish/Subscribe) là gì?',
      answer:
        'Trong **Point-to-Point Queue**, mỗi tin nhắn chỉ được xử lý bởi **DUY NHẤT 1 Consumer** trong nhóm Worker (chia tải song song để tăng năng lực xử lý, ví dụ 5 Worker cùng chia nhau gửi 10.000 email). Còn trong **Pub/Sub**, một sự kiện phát ra được nhân bản gửi tới **TẤT CẢ các Subscriber** khác nhau đang lắng nghe (ví dụ 1 sự kiện `OrderPaid` cùng lúc đi tới cả dịch vụ Email, dịch vụ Kho vận và dịch vụ Phân tích BI).',
    },
    {
      question: 'Tại sao cần kiểm soát **Prefetch Count** (QoS) trong RabbitMQ, và điều gì xảy ra nếu để không giới hạn?',
      answer:
        'Nếu không đặt `prefetch` (mặc định bằng 0 = không giới hạn), RabbitMQ sẽ đổ ào ạt hàng chục nghìn tin nhắn chưa ACK vào bộ nhớ RAM của Worker đầu tiên: gây tràn RAM (OOM crash) và khiến các Worker mới Auto-Scale bật lên phải ngồi chơi vì toàn bộ hàng đợi đã bị Worker đầu tiên "ôm" hết! Đặt `prefetch` hợp lý (VD: `10–50`) tạo **Backpressure** bảo vệ RAM và đảm bảo **Fair Dispatch** (chia đều việc theo năng lực thực tế của từng Worker).',
    },
    {
      question: 'Nếu có yêu cầu gửi một file PDF 20 MB qua AWS SQS / RabbitMQ, bạn thiết kế thế nào cho chuẩn Senior?',
      answer:
        'Tuyệt đối không nhét file 20 MB trực tiếp vào payload tin nhắn (SQS giới hạn 256 KB, còn RabbitMQ sẽ bị nghẽn RAM và I/O đĩa nặng nề). Ta áp dụng **Claim-Check Pattern**: Producer tải file lên Object Storage (S3/MinIO/GCS) trước, lấy key/URL rồi chỉ gửi một tin nhắn JSON siêu nhẹ (`{ jobId, s3Key, sha256 }`) qua Queue; Consumer nhận tin nhắn xong tự kéo file từ S3 về xử lý và đặt vòng đời Lifecycle tự xóa file tạm sau 7 ngày.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc hàng đợi bất đồng bộ cho tính năng "Xuất báo cáo Excel 1 triệu dòng & Gửi link tải"',
    brief: `Quản trị viên bấm nút "Xuất báo cáo doanh thu năm" (tốn ~45–60 giây truy vấn & tạo file Excel 80 MB). Nếu xử lý đồng bộ trong HTTP Request sẽ bị Nginx cắt \`504 Gateway Timeout\` và làm treo thread server.
Hãy thiết kế kiến trúc dùng Message Queue gồm 4 phần:
1) Luồng API bất đồng bộ (HTTP Status Code trả về ngay + cơ chế Frontend theo dõi tiến độ & tải file)
2) Cấu hình Worker bền vững (Persistence, Prefetch, Visibility Timeout, Retry Backoff & DLQ)
3) Cách xử lý file kết quả 80 MB chuẩn **Claim-Check Pattern** (không đẩy file qua Queue)
4) Cơ chế đảm bảo **Idempotency** nếu job bị giao lặp 2 lần.`,
    rubric: [
      '30% Luồng API chuẩn: trả ngay `202 Accepted` kèm `jobId`, lưu trạng thái `PENDING → PROCESSING → DONE/FAILED` trong DB để Frontend poll/SSE',
      '25% Cấu hình Worker & DLQ an toàn: `durable/persistent`, `prefetch` thấp (1–2 vì job nặng RAM), `Visibility Timeout ≥ 180s` (hoặc Heartbeat), Retry 3 lần với Exponential Backoff + Alert DLQ',
      '25% Áp dụng đúng Claim-Check Pattern: xuất file 80 MB stream trực tiếp lên S3/Object Storage theo khóa cố định và trả Pre-signed URL ngắn hạn (15 phút)',
      '20% Cơ chế Idempotency chặt chẽ: kiểm tra trạng thái nguyên tử theo `jobId`, ghi đè đúng 1 object key trên S3 và chỉ gửi email thông báo 1 lần duy nhất',
    ],
    sampleSolution: `### 1. Luồng API bất đồng bộ (Phản hồi trong ~25 ms)
- Admin gọi \`POST /api/reports/revenue\` kèm bộ lọc năm.
- API tạo bản ghi \`export_jobs(id="job_881", user_id, status="PENDING")\` trong PostgreSQL, đẩy tin nhắn nhẹ \`{ messageId, jobId: "job_881" }\` vào \`queue:heavy-exports\` (khai báo \`durable: true, persistent: true\`) và trả ngay **\`202 Accepted\`** kèm \`{ jobId: "job_881", pollUrl: "/api/reports/job_881" }\`.
- Frontend hiển thị thanh trạng thái "Đang tạo báo cáo..." và poll \`GET /api/reports/job_881\` mỗi 3 giây (hoặc nghe SSE) cho tới khi \`status === "DONE"\`.

### 2. Cấu hình Worker, Visibility Timeout & DLQ
- Vì mỗi job tạo Excel 1 triệu dòng tốn nhiều RAM và chạy ~45–60s: đặt \`prefetch = 1\` để mỗi Worker chỉ xử lý 1 báo cáo nặng tại một thời điểm (chống OOM).
- Đặt \`Visibility Timeout = 180s\` (gấp 3× thời gian chạy trung bình) kết hợp gia hạn Heartbeat mỗi 30s nếu dữ liệu năm đó đặc biệt lớn.
- Cấu hình \`maxRetries = 3\` với **Exponential Backoff** (\`15s → 60s → 300s\`). Sau 3 lần vẫn lỗi (VD: query sai tham số) → chuyển sang \`dlq:heavy-exports\`, cập nhật \`status = "FAILED"\` để báo quản trị viên và bắn Alert Slack cho kỹ sư.

### 3. Claim-Check Pattern cho file 80 MB
- Worker đọc DB theo lô (streaming cursor) ghi thẳng sang S3 tại khóa cố định \`s3://reports-bucket/exports/job_881.xlsx\` (tuyệt đối không nhét file vào Queue hay DB).
- Khi Admin bấm tải, API kiểm tra quyền sở hữu \`user_id\` rồi cấp **Pre-signed URL** có hạn 15 phút để trình duyệt tải trực tiếp từ S3 (không qua băng thông Backend).

### 4. Đảm bảo Idempotency khi At-least-once
- Đầu job kiểm tra trạng thái trong DB: nếu \`status === "DONE"\` thì bỏ qua và trả \`ACK\` ngay lập tức.
- Ghi file lên S3 luôn dùng chung khóa \`exports/{jobId}.xlsx\` (ghi đè an toàn, không sinh file rác).
- Chuyển trạng thái nguyên tử bằng SQL \`UPDATE export_jobs SET status = 'DONE' WHERE id = :jobId AND status != 'DONE' RETURNING id\` — chỉ khi câu lệnh cập nhật đúng 1 dòng mới tiến hành gửi email thông báo hoàn tất (chắc chắn 100% không gửi 2 email!).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu có bài toán: sau khi `INSERT` đơn hàng vào PostgreSQL thành công thì đẩy job vào RabbitMQ, nhưng đúng tích tắc gọi RabbitMQ thì mạng chập chờn — làm sao tránh thảm họa "có đơn hàng trong DB nhưng vĩnh viễn mất job trong Queue"?',
      expectedPoints: 'Nhận diện đúng đây là **Dual-Write Problem** kinh điển (không có giao dịch ACID chung giữa PostgreSQL và RabbitMQ). Cách giải chuẩn mực nhất là **Transactional Outbox Pattern**: ghi cả Đơn hàng lẫn Bản ghi sự kiện vào bảng `outbox_events` trong **cùng 1 ACID Transaction của PostgreSQL**, rồi một tiến trình Outbox Relay (hoặc CDC Debezium đọc WAL) đẩy bền bỉ sang RabbitMQ cho tới khi thành công, kết hợp Idempotent Consumer ở đầu nhận.',
    },
    {
      role: 'Security Lead',
      question: 'Một thực tập sinh đề xuất nhét toàn bộ dữ liệu khách hàng (CCCD, số thẻ, mật khẩu reset token) dạng rõ (plaintext) vào tin nhắn trong RabbitMQ/SQS và lưu giữ trong DLQ 14 ngày để tiện debug. Bạn đánh giá rủi ro bảo mật gì và yêu cầu sửa ra sao?',
      expectedPoints: 'Chỉ ra 3 rủi ro nghiêm trọng: (1) Lộ dữ liệu nhạy cảm PII/PCI-DSS trên tầng Broker và trong DLQ (nhiều kỹ sư vận hành có quyền xem DLQ hoặc log lỗi); (2) Rò rỉ trên đường truyền nếu không bật TLS in-transit và KMS encryption at-rest; (3) Lộ token bảo mật nếu bị đọc lại. Cách khắc phục: áp dụng **Data Minimization** (chỉ gửi `orderId`/`userId` hoặc dữ liệu không nhạy cảm qua Queue), bắt buộc bật **TLS + Encryption at-rest**, áp dụng **Least Privilege ACL** phân quyền riêng cho Producer/Consumer/DLQ và che mờ (masking) PII trước khi ghi log.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Lúc 2 giờ sáng PagerDuty gọi bạn dậy: `Queue Depth` của `queue:email` đang tăng dựng đứng từ 100 lên 250.000 tin nhắn mà không hề giảm. Bạn chẩn đoán và xử lý theo thứ tự nào?',
      expectedPoints: 'Kiểm tra hệ thống theo đúng 3 tầng từ đầu nguồn tới cuối nguồn: (1) **Phía Producer**: có bug vòng lặp vô hạn, cron chạy nhầm hay một chiến dịch bulk marketing vừa đổ nhầm vào Queue chính không? (nếu có → cắt/throttle Producer ngay); (2) **Phía Consumer**: Worker có bị crash OOM liên tục, thiếu số lượng (cần scale ngang Worker), hay cấu hình `prefetch` quá thấp/quá cao không?; (3) **Phía Downstream**: nhà cung cấp SMTP/API bên thứ 3 có đang chậm hoặc dính `429 Rate Limit` làm thời gian mỗi job tăng từ 0.2s lên 10s không? (nếu có → bật Circuit Breaker hoặc chuyển sang nhà cung cấp SMTP dự phòng).',
    },
  ],
};
