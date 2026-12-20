import type { Lesson } from '../../types';

export const m8_02_message_queue: Lesson = {
  slug: 'm8-02-message-queue',
  module: 8,
  order: 2,
  code: '8.2',
  simulator: 'queue-dlq',
  title: 'Message Queue — hàng đợi bất đồng bộ',
  subtitle: 'Gửi email xác nhận đơn hàng, tạo PDF, nén video mà không bắt khách chờ: hiểu Producer, Broker, Consumer, cơ chế ACK, Dead-Letter Queue (DLQ), At-least-once Delivery và Consumer Idempotency.',
  minutes: 17,
  level: 'intermediate',
  outcomes: [
    'Hiểu trọn vẹn kiến trúc Producer → Message Broker (Queue) → Consumer Worker và 3 lợi ích lớn: giảm độ trễ, tách rời (Decoupling), hấp thụ tải đỉnh (Load Leveling)',
    'Giải thích cơ chế xác nhận tin nhắn (`ACK` / `NACK`), Visibility Timeout và đảm bảo không mất đơn khi Worker crash giữa chừng',
    'Thiết kế Dead-Letter Queue (DLQ) để cô lập "tin nhắn độc" (Poison Pill) không làm kẹt vòng lặp vô hạn',
    'Hiểu vì sao hàng đợi thực tế thường là At-least-once Delivery và cách viết Consumer **Idempotent** chống xử lý trùng 2 lần',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Khách đặt hàng', sublabel: 'Chờ phản hồi nhanh!', x: 110, y: 225 },
    { id: 'producer', kind: 'server', label: 'Order API (Producer)', sublabel: 'Lưu DB + Đẩy job vào Queue', x: 335, y: 225 },
    { id: 'broker', kind: 'queue', label: 'Message Queue (Broker)', sublabel: 'RabbitMQ / SQS / BullMQ', x: 590, y: 225 },
    { id: 'w1', kind: 'server', label: 'Email Worker #1', sublabel: 'Gửi mail → Gửi ACK', x: 855, y: 115 },
    { id: 'w2', kind: 'server', label: 'Email Worker #2', sublabel: 'Scale ngang khi đông', x: 855, y: 245 },
    { id: 'dlq', kind: 'db', label: 'Dead-Letter Queue', sublabel: 'Nhốt job lỗi sau 3 lần thử', x: 590, y: 370 },
  ],
  edges: [
    { from: 'client', to: 'producer', label: 'POST /orders' },
    { from: 'producer', to: 'broker', label: 'Publish Job (~2 ms)' },
    { from: 'broker', to: 'w1', label: 'Consume + ACK' },
    { from: 'broker', to: 'w2', label: 'Consume + ACK' },
    { from: 'broker', to: 'dlq', label: 'Lỗi quá 3 lần → DLQ', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Khách bấm "Đặt hàng" phải chờ quay tròn 4 giây chỉ để đợi tạo PDF & gửi Email!',
      shortTitle: 'Bắt khách chờ',
      phase: 'problem',
      body: 'Nếu `Order API` gọi trực tiếp máy chủ SMTP gửi email xác nhận (mất 2.5 giây) và tạo file hóa đơn PDF (mất 1.5 giây) trước khi trả lời trình duyệt: khách phải chờ 4 giây sốt ruột, và tệ hơn — nếu SMTP đang bảo trì, **khách không đặt được đơn hàng**!',
      visibleNodes: ['client', 'producer', 'w1'],
      highlight: ['producer', 'w1'],
      packets: [
        { from: 'client', to: 'producer', type: 'request', label: 'POST /orders' },
        { from: 'producer', to: 'w1', type: 'error', label: 'Chờ gửi Email + PDF (4.000 ms!)' },
        { from: 'producer', to: 'client', type: 'error', label: 'Chậm rì hoặc lỗi 500!' },
      ],
      metrics: { 'Thời gian phản hồi': '~4.000 ms (quá chậm)', 'Phụ thuộc SMTP': 'SMTP chết = Không bán được hàng!' },
    },
    {
      title: 'Giải pháp: Producer đẩy tin nhắn vào Message Queue và trả OK ngay trong 30 ms!',
      shortTitle: 'Đẩy vào Queue',
      phase: 'solution',
      body: '`Order API` (**Producer**) lưu đơn hàng xong chỉ cần thả một tin nhắn nhẹ `{ orderId: 901, email: "an@..." }` vào **Message Broker** (RabbitMQ, AWS SQS, Redis BullMQ) mất **~2 ms**, rồi trả ngay `201 Created — Đặt hàng thành công!` cho khách.',
      visibleNodes: ['client', 'producer', 'broker'],
      highlight: ['producer', 'broker'],
      packets: [
        { from: 'client', to: 'producer', type: 'request', label: 'POST /orders' },
        { from: 'producer', to: 'broker', type: 'event', label: 'Enqueue job #901 (~2 ms)' },
        { from: 'producer', to: 'client', type: 'response', label: '201 Created (Chỉ mất 30 ms!)' },
      ],
      metrics: { 'Phản hồi khách': '4.000 ms → 30 ms (nhanh 130×)', 'Khả năng chịu sốc': 'Queue đệm 100.000 đơn dễ dàng' },
    },
    {
      title: 'Consumer Workers lấy việc chạy ngầm & cơ chế xác nhận ACK',
      shortTitle: 'Worker & ACK',
      phase: 'solution',
      body: 'Các **Consumer Worker** (#1, #2) chạy nền kéo từng job từ Queue để tạo PDF và gửi email. Quan trọng: Broker **CHỈ xóa tin nhắn khỏi hàng đợi sau khi Worker xử lý xong và gửi lại tín hiệu `ACK`** (Acknowledgment).',
      visibleNodes: ['broker', 'w1', 'w2'],
      highlight: ['w1', 'w2'],
      packets: [
        { from: 'broker', to: 'w1', type: 'request', label: 'Job #901 (In-flight)' },
        { from: 'w1', to: 'broker', type: 'response', label: 'ACK #901 → Xóa khỏi Queue' },
        { from: 'broker', to: 'w2', type: 'request', label: 'Job #902 (Xử lý song song)' },
      ],
      metrics: { 'Nếu Worker #1 crash': 'Không có ACK → giao lại Worker #2!', 'Mở rộng': 'Thêm Worker khi Queue dài' },
    },
    {
      title: 'Bẫy Poison Pill & Chiếc lồng cách ly Dead-Letter Queue (DLQ)',
      shortTitle: 'Hàng đợi DLQ',
      phase: 'solution',
      body: 'Nếu có 1 job bị lỗi dữ liệu (VD: địa chỉ email sai cú pháp khiến code văng exception mỗi lần chạy — gọi là **Poison Pill**), Worker trả `NACK` và Queue cứ giao đi giao lại vô tận làm kẹt nghẽn! Giải pháp: sau `maxRetries = 3` lần thất bại, Broker đẩy job đó sang **Dead-Letter Queue (DLQ)** để kỹ sư kiểm tra sau, không làm tắc các đơn hàng sạch!',
      visibleNodes: ['broker', 'w1', 'dlq'],
      highlight: ['dlq'],
      packets: [
        { from: 'broker', to: 'w1', type: 'error', label: 'Job #905 lỗi 3/3 lần (NACK)' },
        { from: 'broker', to: 'dlq', type: 'event', label: 'Chuyển #905 sang DLQ cách ly!' },
      ],
      metrics: { 'Poison Pill': 'Không kẹt vòng lặp vô hạn', 'DLQ': 'Lưu lại để debug & chạy lại (Replay)' },
    },
    {
      title: 'At-least-once Delivery & Bắt buộc viết Consumer Idempotent!',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'Giả sử Worker #1 đã **gửi email xong** nhưng mất mạng đúng 1 ms trước khi kịp gửi `ACK` về Broker! Broker tưởng Worker chết nên giao lại Job #901 cho Worker #2 → **At-least-once Delivery** (một tin nhắn CÓ THỂ bị giao ≥ 2 lần!). Vì thế Consumer PHẢI **Idempotent** (kiểm tra bảng `processed_jobs(job_id)` trước khi làm để tuyệt đối không gửi 2 email hay cộng tiền 2 lần!).',
      visibleNodes: ['broker', 'w1', 'w2'],
      highlight: ['w1', 'w2'],
      packets: [
        { from: 'w1', to: 'broker', type: 'lost', label: 'Gửi xong nhưng rớt gói ACK!' },
        { from: 'broker', to: 'w2', type: 'request', label: 'Giao lại Job #901 (lần 2)' },
        { from: 'w2', to: 'broker', type: 'response', label: 'Thấy #901 đã làm → Bỏ qua & ACK!' },
      ],
      metrics: { 'Đảm bảo giao hàng': 'At-least-once (phổ biến nhất)', 'Chống xử lý đúp': 'Deduplication / Idempotency' },
    },
    {
      title: 'Tổng kết: Message Queue là "bộ giảm xóc" không thể thiếu của mọi Backend lớn',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Dùng **Message Queue** cho mọi tác vụ chậm, nặng CPU/I/O hoặc phụ thuộc bên thứ 3 (Email, SMS, tạo PDF, nén ảnh/video, xuất Excel, đồng bộ CRM): khách nhận phản hồi tức thì, tải đỉnh Flash Sale được dàn phẳng (**Peak Shaving**), và không bao giờ mất việc khi Worker khởi động lại!',
      visibleNodes: ['client', 'producer', 'broker', 'w1', 'w2', 'dlq'],
      highlight: ['broker', 'dlq'],
      packets: [
        { from: 'producer', to: 'broker', type: 'event', label: 'Đệm tải mượt mà' },
        { from: 'broker', to: 'w1', type: 'response', label: 'ACK an toàn' },
        { from: 'broker', to: 'w2', type: 'response', label: 'Idempotent 100%' },
      ],
      metrics: { '3 giá trị vàng': 'Nhanh · Tách rời · Giảm xóc' },
    },
  ],
  theory: {
    intro:
      'Trong hệ thống thực tế, không phải công việc nào cũng cần xử lý xong ngay lập tức trước mặt người dùng. **Message Queue (Hàng đợi thông điệp)** tách rời người tạo việc (**Producer**) khỏi người làm việc (**Consumer**), giúp hệ thống phản hồi siêu nhanh và chịu được những cơn sóng traffic tăng gấp 20 lần đột ngột.',
    beginnerAnalogy: {
      headline: 'Message Queue giống hệt "giá kẹp phiếu order" giữa quầy thu ngân và gian bếp quán trà sữa!',
      story:
        '- **Không có hàng đợi**: Thu ngân nhận tiền của bạn xong tự bỏ quầy chạy vào bếp pha ly trà sữa trân châu mất 5 phút mới quay lại tính tiền cho người thứ 2 → cả hàng 50 khách ngoài cửa bỏ về hết!\n- **Có hàng đợi (Message Queue)**: Thu ngân (**Producer**) chỉ thu tiền trong 10 giây, in phiếu dán lên thanh kẹp (**Message Broker / Queue**) rồi lập tức đón khách tiếp theo!\n- Đằng sau quầy, 3 nhân viên pha chế (**Consumer Workers**) cứ lần lượt rút từng phiếu xuống làm. Pha xong ly nào mới vứt phiếu đó vào thùng đã xong (**`ACK`**). Nếu 1 nhân viên bỗng bị mệt nghỉ giữa chừng chưa vứt phiếu, phiếu đó tự động được giao cho người khác làm tiếp để không sót đơn!\n- Còn nếu có 1 phiếu ghi nhầm tên món không có trong thực đơn, làm 3 lần đều báo lỗi (**Poison Pill**) thì kẹp riêng sang góc bảng đỏ (**Dead-Letter Queue**) để quản lý gọi điện xác nhận lại với khách, không làm tắc cả 40 ly phía sau!',
      mapping: [
        { realLife: 'Quầy thu ngân nhận đơn & in phiếu thật nhanh', techConcept: 'Producer (Order API)', meaning: 'Đẩy tin nhắn vào hàng đợi rồi trả phản hồi `201/202` ngay cho khách.' },
        { realLife: 'Thanh kẹp phiếu order chờ pha chế', techConcept: 'Message Broker / Queue (RabbitMQ, SQS)', meaning: 'Lưu trữ bền vững danh sách công việc đang chờ xử lý.' },
        { realLife: 'Các nhân viên pha chế rút phiếu làm song song', techConcept: 'Consumer Workers (Competing Consumers)', meaning: 'Nhiều tiến trình chạy nền xử lý song song, dễ scale ngang khi hàng dài.' },
        { realLife: 'Góc bảng đỏ kẹp riêng các phiếu bị lỗi sai món', techConcept: 'Dead-Letter Queue (DLQ)', meaning: 'Cô lập tin nhắn lỗi sau nhiều lần retry để tránh chặn hàng đợi chính.' },
      ],
    },
    sections: [
      {
        heading: '3 cấp độ đảm bảo giao tin nhắn (Delivery Semantics) trong hệ phân tán',
        paragraphs: [
          'Một câu hỏi phỏng vấn Backend kinh điển: *"Message Queue đảm bảo giao tin nhắn mấy lần?"*. Hiểu rõ 3 mức độ sau giúp bạn không bao giờ viết code gây lỗi gửi đúp email hay trừ tiền 2 lần:',
        ],
        table: {
          headers: ['Cấp độ', 'Cách hoạt động', 'Rủi ro', 'Khi nào dùng?'],
          rows: [
            ['**At-most-once** *(Tối đa 1 lần)*', 'Broker xóa tin ngay khi vừa đẩy ra (`Auto-ACK`), không chờ Worker xong', 'Có thể **mất tin nhắn** nếu Worker crash giữa chừng', 'Log không quan trọng, chỉ số cảm biến IoT bắn mỗi giây'],
            ['**At-least-once** *(Ít nhất 1 lần — Chuẩn phổ biến nhất)*', 'Broker chỉ xóa khi nhận `ACK`; nếu hết Visibility Timeout chưa thấy `ACK` sẽ giao lại', 'Không mất tin, nhưng **có thể giao trùng ≥ 2 lần** nếu rớt gói `ACK`', '**Đa số hệ thống thực tế**: đơn hàng, email, thanh toán — **kết hợp Consumer Idempotent!**'],
            ['**Exactly-once** *(Chính xác 1 lần)*', 'Chỉ có thể đạt được hiệu ứng tương đương bằng: `At-least-once` + **Idempotent Consumer** (hoặc giao dịch phức tạp trong phạm vi hẹp của 1 hệ thống như Kafka Transactions)', 'Rất tốn hiệu năng & khó tuyệt đối khi gọi ra ngoài (VD: gửi SMTP/API bên thứ 3)', 'Nghiệp vụ tài chính cốt lõi (luôn thực hiện bằng Deduplication ID ở đích!)'],
          ],
        },
      },
      {
        heading: 'Viết Consumer Idempotent chuẩn mực (Chống xử lý trùng khi At-least-once)',
        paragraphs: [
          'Bí quyết để biến `At-least-once` thành **"Xử lý chính xác 1 lần"** là lưu lại `message_id` (với ràng buộc `UNIQUE`) trong Database trước hoặc trong cùng transaction xử lý:',
        ],
        code: {
          language: 'typescript',
          caption: 'emailWorker.ts — Đảm bảo không bao giờ gửi 2 email cho cùng 1 đơn hàng',
          content: `async function handleOrderEmailJob(msg: { messageId: string; orderId: string; email: string }) {
  // 1. Thử chèn messageId vào bảng Deduplication (khóa UNIQUE chống trùng đồng thời)
  const inserted = await db.query(
    \`INSERT INTO processed_messages (message_id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING message_id\`,
    [msg.messageId]
  );

  if (inserted.rowCount === 0) {
    // Tin nhắn này đã từng được xử lý trước đó (do giao lặp At-least-once) → Bỏ qua an toàn!
    console.log(\`Skip duplicate message \${msg.messageId}\`);
    return 'ACK';
  }

  // 2. Thực thi nghiệp vụ gửi email thật
  await smtpClient.sendOrderConfirmation(msg.email, msg.orderId);
  return 'ACK';
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Quên bật Persistence (Lưu xuống đĩa) cho Queue & Message',
        scenario: 'Triển khai RabbitMQ với cấu hình mặc định `durable: false` (chỉ giữ tin nhắn trên RAM). Một đêm máy chủ mất điện đột ngột.',
        impact: 'Toàn bộ 15.000 job xuất hóa đơn và gửi email xác nhận đang nằm trong hàng đợi bốc hơi sạch không dấu vết!',
        mitigation: 'Luôn khai báo hàng đợi bền vững (`durable: true`) và đánh dấu tin nhắn lưu đĩa (`persistent: true` / `deliveryMode: 2`), hoặc dùng dịch vụ quản lý có sao chép đa vùng như AWS SQS / RabbitMQ Quorum Queues.',
      },
      {
        title: 'Visibility Timeout quá ngắn hơn thời gian thực thi của Worker!',
        scenario: 'Job nén video 4K cần 90 giây mới chạy xong, nhưng bạn đặt `Visibility Timeout` của SQS mặc định là 30 giây.',
        impact: 'Đúng giây thứ 31, khi Worker #1 vẫn đang hì hục nén video, Queue tưởng #1 đã chết nên giao tiếp đúng video đó cho Worker #2, rồi giây thứ 61 giao tiếp cho Worker #3 → 3 máy nén cùng 1 file tốn 3× CPU và ghi đè file lẫn nhau!',
        mitigation: 'Đặt `Visibility Timeout ≥ 2 ×` thời gian chạy tối đa của job, hoặc cài cơ chế **Heartbeat / Extend Visibility** gia hạn thời gian giữ khóa trong khi Worker còn sống.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý tin nhắn rơi vào Dead-Letter Queue (DLQ)',
        junior: 'Cấu hình DLQ cho có rồi... vứt đó quên luôn không ai giám sát — 6 tháng sau mới phát hiện 12.000 đơn hàng lỗi nằm im trong DLQ!',
        senior: 'Gắn **Alert báo động ngay khi `DLQ depth > 0`**, lưu kèm nguyên nhân lỗi (`errorStack`, `failedAt`) và xây dựng sẵn công cụ **Replay (Redrive)** để sau khi vá bug code có thể đẩy toàn bộ tin nhắn từ DLQ về lại hàng đợi chính xử lý bù sạch sẽ.',
      },
      {
        topic: 'Phân tách hàng đợi ưu tiên (Priority / Bulkhead Queues)',
        junior: 'Nhét cả job gửi **Email OTP đăng nhập (cần trong 2 giây)** lẫn job gửi **500.000 Email quảng cáo bản tin cuối tuần** vào chung 1 Queue duy nhất!',
        senior: 'Tách riêng các Queue độc lập theo độ nhạy thời gian (`queue:critical-otp`, `queue:transactional-order`, `queue:bulk-marketing`) với nhóm Worker riêng biệt để chiến dịch marketing không bao giờ làm kẹt mã OTP đăng nhập của khách!',
      },
    ],
    myths: [
      {
        myth: 'Message Queue luôn đảm bảo 100% thứ tự FIFO (vào trước ra trước, xử lý xong cái 1 mới tới cái 2).',
        truth:
          'Ngay cả khi Queue đẩy ra theo thứ tự, khi có **nhiều Consumer Worker chạy song song** (Competing Consumers), Worker #2 có thể xử lý xong tin #2 nhanh hơn Worker #1 xử lý tin #1! Nếu thực sự cần thứ tự nghiêm ngặt theo từng đối tượng (VD: từng đơn hàng), phải dùng **FIFO Queue có Message Group ID** hoặc **Partition Key** (như trong Kafka).',
      },
    ],
    references: [
      { label: 'RabbitMQ Docs — Work Queues & Message Acknowledgments', url: 'https://www.rabbitmq.com/tutorials/tutorial-two-javascript' },
      { label: 'AWS SQS Docs — Dead-Letter Queues & Visibility Timeout', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki / VNPay',
      tag: 'Giảm xóc Flash Sale & Xử lý hậu kỳ',
      title: 'Hấp thụ 50.000 đơn hàng/phút mà không đánh sập hệ thống xuất hóa đơn & kho vận',
      story:
        'Đúng 00:00 ngày sale lớn, số đơn hàng tăng vọt gấp 30 lần trong vài phút, nhưng hệ thống kế toán xuất hóa đơn điện tử và đối tác giao hàng (GHN, GHTK) chỉ chịu được tốc độ ổn định. Nhờ lớp Message Queue đứng đệm giữa, API Đặt hàng nhận đơn mượt mà trong vài chục mili-giây, còn các Worker phía sau cứ rút dần job ra xử lý đều đặn theo đúng công suất chịu tải của đối tác (Load Leveling) mà không mất một đơn hàng nào.',
      takeaway: 'Message Queue biến lưu lượng hình mũi nhọn chết người (Traffic Spike) thành dòng chảy phẳng êm ái cho toàn bộ hạ tầng phía sau.',
    },
  ],
  lab: {
    folderPath: 'labs/m8-02-message-queue',
    summary: 'Thực hành mô phỏng đầy đủ chu trình `Producer → Queue → Consumer + ACK + Retry → DLQ` ngay trong Terminal bằng Node.js (không cần cài phần mềm nặng).',
    tools: ['Node.js', 'Terminal'],
    steps: [
      {
        title: 'Mô phỏng Retry 3 lần rồi đẩy Poison Pill vào Dead-Letter Queue (DLQ)',
        instruction: 'Chạy đoạn script Node.js sau để xem tin nhắn tốt được `ACK`, còn tin nhắn độc (Poison Pill) thử lại 3 lần thất bại rồi chuyển sang `DLQ` để không làm tắc hàng đợi.',
        command: 'node -e "const q=[{id:1,ok:true,r:0},{id:2,ok:false,r:0},{id:3,ok:true,r:0}],dlq=[];while(q.length){const m=q.shift();if(m.ok){console.log(\'ACK\',m.id);}else if(++m.r<3){console.log(\'RETRY\',m.id,\'lan\',m.r);q.push(m);}else{console.log(\'MOVE TO DLQ\',m.id);dlq.push(m);}}console.log(\'DLQ:\',dlq);"',
        expectedOutput: 'ACK 1\nRETRY 2 lan 1\nACK 3\nRETRY 2 lan 2\nMOVE TO DLQ 2\nDLQ: [ { id: 2, ok: false, r: 3 } ]',
        tip: 'Chú ý Job #3 vẫn được xử lý xong ngon lành mà không bị kẹt chết sau Job #2!',
      },
      {
        title: 'Thử nghiệm Deduplication Set chống giao lặp At-least-once',
        instruction: 'Giả lập Broker giao nhầm Job `#901` hai lần liên tiếp và kiểm chứng Worker chỉ gửi email đúng 1 lần duy nhất.',
        command: 'node -e "const seen=new Set();for(const id of [901,901,902]){if(seen.has(id)){console.log(\'SKIP DUP\',id);continue;}seen.add(id);console.log(\'SEND EMAIL\',id);}"',
        expectedOutput: 'SEND EMAIL 901\nSKIP DUP 901\nSEND EMAIL 902',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Retry trong hàng đợi, ta không nên thử lại ngay lập tức 3 lần trong vòng 10 mili-giây mà nên dùng **Exponential Backoff** (VD: chờ 5s → 30s → 5 phút)?',
      'Điều gì sẽ xảy ra nếu hệ thống đã lưu đơn hàng vào PostgreSQL thành công nhưng ngay tích tắc đó RabbitMQ bị sập khiến việc đẩy job gửi email thất bại?',
    ],
  },
  quiz: [
    {
      id: 'm8-02-q1',
      kind: 'single',
      prompt: 'Lợi ích trực tiếp nhất khi đẩy tác vụ tạo hóa đơn PDF và gửi email xác nhận đơn hàng vào **Message Queue** là gì?',
      options: [
        'Giúp file PDF có độ phân giải cao hơn',
        'Giảm mạnh thời gian phản hồi cho khách hàng (trả OK ngay trong vài chục ms) và tách rời luồng đặt hàng khỏi sự cố của máy chủ SMTP',
        'Loại bỏ hoàn toàn nhu cầu dùng Database',
        'Mã hóa toàn bộ lưu lượng mạng',
      ],
      correctIndex: 1,
      explanation: 'Producer chỉ mất ~2 ms để đưa tin nhắn vào Queue rồi phản hồi ngay cho khách; các Worker chạy nền sẽ lo việc chậm mà không làm nghẽn hay đánh sập luồng đặt hàng.',
    },
    {
      id: 'm8-02-q2',
      kind: 'single',
      prompt: 'Cơ chế **Manual `ACK` (Acknowledgment)** trong Message Queue giúp đảm bảo điều gì?',
      options: [
        'Broker chỉ xóa tin nhắn khỏi hàng đợi sau khi Consumer xử lý xong và xác nhận thành công — nếu Consumer crash giữa chừng, tin nhắn sẽ được giao lại cho Consumer khác',
        'Tin nhắn sẽ tự động bị xóa ngay trước khi Consumer đọc',
        'Consumer không bao giờ nhận trùng tin nhắn',
        'Tự động sửa lỗi cú pháp trong code Consumer',
      ],
      correctIndex: 0,
      explanation: 'Nhờ Manual ACK, nếu tiến trình Worker bị tắt đột ngột hay mất điện giữa lúc đang xử lý, công việc không bị thất lạc mà tự động được giao lại.',
    },
    {
      id: 'm8-02-q3',
      kind: 'incident',
      context: 'Một hệ thống chạy chung 1 hàng đợi email cho cả "Gửi mã OTP đăng nhập" lẫn "Gửi 300.000 email chúc mừng sinh nhật / khuyến mãi". Vào lúc 9:00 sáng khi chiến dịch khuyến mãi bắt đầu, hàng nghìn người dùng báo không thể đăng nhập vì phải chờ 25 phút mã OTP mới tới hộp thư!',
      prompt: 'Cách thiết kế hàng đợi nào giải quyết triệt để sự cố này?',
      options: [
        'Tăng kích thước ổ cứng máy chủ Database',
        'Tách thành các hàng đợi riêng biệt theo mức độ ưu tiên (`queue:otp-critical` vs `queue:bulk-marketing`) với cụm Worker độc lập',
        'Tắt cơ chế ACK để gửi nhanh hơn',
        'Xóa toàn bộ Dead-Letter Queue',
      ],
      correctIndex: 1,
      explanation: 'Tách biệt hàng đợi theo độ nhạy thời gian (Bulkhead/Priority Queueing) đảm bảo hàng trăm nghìn job bulk không bao giờ chặn nghẽn (Head-of-Line Blocking) luồng OTP sống còn.',
    },
    {
      id: 'm8-02-q4',
      kind: 'single',
      prompt: 'Vai trò của **Dead-Letter Queue (DLQ)** là gì?',
      options: [
        'Lưu trữ các email quảng cáo đã gửi thành công',
        'Cô lập các tin nhắn lỗi (Poison Pill) đã thử lại quá số lần quy định để tránh chặn tắc hàng đợi chính và giúp kỹ sư điều tra/chạy lại sau',
        'Nén dữ liệu trước khi gửi qua Internet',
        'Thay thế cho Redis Cache',
      ],
      correctIndex: 1,
      explanation: 'Không có DLQ, một tin nhắn hỏng định dạng sẽ lặp vô tận làm tốn 100% tài nguyên Worker hoặc kẹt cả hàng đợi.',
    },
    {
      id: 'm8-02-q5',
      kind: 'single',
      prompt: 'Vì sao khi sử dụng Message Queue có đảm bảo **At-least-once Delivery**, các kỹ sư BẮT BUỘC phải viết Consumer có tính **Idempotent**?',
      options: [
        'Vì Queue luôn xóa mất 50% tin nhắn',
        'Vì trong trường hợp rớt mạng lúc gửi `ACK` hoặc hết Visibility Timeout, cùng 1 tin nhắn có thể bị giao lặp ≥ 2 lần — Consumer phải tự nhận biết để không gửi đúp email hay cộng tiền 2 lần',
        'Vì chuẩn TCP yêu cầu Consumer phải chạy 2 lần',
        'Vì Idempotent giúp bỏ qua hoàn toàn việc dùng mật khẩu',
      ],
      correctIndex: 1,
      explanation: 'At-least-once đảm bảo không mất tin nhưng chấp nhận khả năng gửi trùng; tính lũy đẳng (Idempotency) ở phía Consumer đảm bảo xử lý 1 lần hay 5 lần đều cho kết quả cuối giống hệt nhau.',
    },
  ],
  interview: [
    {
      question: 'Sự khác nhau giữa **Point-to-Point Message Queue** (Competing Consumers) và mô hình **Pub/Sub** (Publish/Subscribe) là gì?',
      answer:
        'Trong **Point-to-Point Queue**, mỗi tin nhắn chỉ được xử lý bởi **DUY NHẤT 1 Consumer** trong nhóm Worker (chia việc song song để tăng năng lực xử lý). Còn trong **Pub/Sub**, một sự kiện phát ra được nhân bản gửi tới **TẤT CẢ các Subscriber** khác nhau đang lắng nghe (ví dụ sự kiện `OrderCreated` cùng lúc đi tới cả dịch vụ Email, dịch vụ Tích điểm và dịch vụ Phân tích dữ liệu).',
    },
    {
      question: 'Tại sao cần kiểm soát **Prefetch Count** (số tin nhắn tối đa 1 Consumer được phép nhận trước khi ACK) trong RabbitMQ?',
      answer:
        'Nếu không đặt `prefetch` (mặc định không giới hạn), RabbitMQ sẽ đổ ào ạt hàng chục nghìn tin nhắn vào RAM của Worker đầu tiên (gây hết RAM OOM và làm các Worker mới khởi động thêm ngồi chơi vì không còn tin để lấy). Đặt `prefetch` vừa phải (VD: `10–50`) giúp chia việc công bằng (Fair Dispatch) và tạo **Backpressure** an toàn.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc hàng đợi bất đồng bộ cho tính năng "Xuất báo cáo Excel 1 triệu dòng & Gửi link tải"',
    brief: `Quản trị viên bấm nút "Xuất báo cáo doanh thu năm" (tốn ~45 giây truy vấn & tạo file Excel 80 MB). Nếu xử lý đồng bộ trong HTTP Request sẽ bị Nginx cắt \`504 Gateway Timeout\`.
Hãy thiết kế kiến trúc dùng Message Queue gồm:
1) Luồng API bất đồng bộ (HTTP Status Code trả về ngay + cách Frontend kiểm tra tiến độ)
2) Thiết kế Worker (Visibility Timeout, Retry Backoff, DLQ)
3) Cách đảm bảo Idempotency nếu job bị giao lặp 2 lần.`,
    rubric: [
      '35% Trả đúng `202 Accepted` kèm `jobId`, lưu trạng thái `PENDING → PROCESSING → DONE/FAILED` để Frontend polling/SSE và tải file từ S3/Object Storage',
      '35% Thiết lập hợp lý `Visibility Timeout` (≥ 120–180s), `maxRetries = 3` kèm Backoff và `DLQ` có cảnh báo',
      '30% Cơ chế Idempotency rõ ràng (khóa theo `jobId` và ghi file ghi đè cùng object key `reports/{jobId}.xlsx` trên S3, tránh gửi 2 email)',
    ],
    sampleSolution: `- **1) Luồng API:** \`POST /api/reports\` tạo bản ghi \`export_jobs(id, status="PENDING")\` trong DB, đẩy \`{ jobId }\` vào Queue \`queue:heavy-exports\` và trả ngay **\`202 Accepted\`** kèm \`{ jobId }\` trong 25 ms. Frontend poll \`GET /api/reports/:jobId\` (hoặc nhận qua SSE/WebSocket) để lấy Pre-signed URL tải từ S3 khi xong.\n- **2) Cấu hình Worker & DLQ:** Vì job chạy tối đa ~45–60s, đặt \`Visibility Timeout = 180s\` (hoặc tự gia hạn heartbeat mỗi 30s). Nếu lỗi tạm thời (DB timeout), retry tối đa 3 lần với backoff \`10s → 60s → 300s\`. Sau 3 lần vẫn lỗi → chuyển sang \`dlq:heavy-exports\`, cập nhật DB \`status="FAILED"\` để báo người dùng và bắn alert cho kỹ sư.\n- **3) Idempotency:** Đầu job kiểm tra nếu \`status === "DONE"\` thì bỏ qua và \`ACK\` ngay; lưu file cố định theo khóa \`s3://bucket/reports/{jobId}.xlsx\` và chỉ gửi email thông báo khi chuyển trạng thái nguyên tử từ \`PROCESSING → DONE\`.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Bạn phát hiện độ dài hàng đợi (`Queue Depth`) của `queue:email` đang tăng dựng đứng từ 100 lên 200.000 tin nhắn mà không giảm. Bạn chẩn đoán theo thứ tự nào?',
      expectedPoints: 'Kiểm tra 3 nguyên nhân theo thứ tự: (1) **Phía Producer**: có bug vòng lặp vô hạn hay chiến dịch bất thường bắn spam tin nhắn không?; (2) **Phía Consumer**: Worker có bị chết/treo, thiếu số lượng (cần Auto-Scale theo Queue Depth), hay bị nghẽn bởi `prefetch` quá thấp?; (3) **Phía Downstream**: nhà cung cấp SMTP/API bên thứ 3 có đang chậm hoặc Rate Limit khiến mỗi job mất 10s thay vì 0.2s không?',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu có bài toán: sau khi `INSERT` đơn hàng vào PostgreSQL thành công thì đẩy job vào RabbitMQ, nhưng đúng lúc gọi RabbitMQ thì mạng chập chờn — làm sao tránh trường hợp "có đơn hàng trong DB nhưng vĩnh viễn mất job trong Queue"?',
      expectedPoints: 'Đây chính là bài toán **Dual-Write Problem** kinh điển! Cách giải chuẩn mực nhất là **Transactional Outbox Pattern** (sẽ học sâu ở Bài 8.3): ghi cả Đơn hàng lẫn Tin nhắn chờ gửi vào cùng 1 bảng `outbox` trong **cùng 1 ACID Transaction của PostgreSQL**, rồi một tiến trình nền (hoặc CDC Debezium) đọc từ `outbox` đẩy bền bỉ sang Queue cho tới khi thành công!',
    },
  ],
};
