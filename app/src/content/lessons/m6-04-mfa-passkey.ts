import type { Lesson } from '../../types';

export const m6_04_mfa_passkey: Lesson = {
  slug: 'm6-04-mfa-passkey',
  module: 6,
  order: 4,
  code: '6.4',
  title: 'MFA, OTP & Passkey (WebAuthn)',
  subtitle: 'Nắm vững 3 yếu tố xác thực, so sánh SMS OTP vs TOTP (Google Authenticator) vs Smart OTP ngân hàng, và hiểu kỳ tích Passkey/WebAuthn chống Phishing 100% nhờ khóa bất đối xứng gắn chặt tên miền.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Thiết kế và kiểm toán luồng xác thực đa yếu tố (MFA) an toàn cho Web/Mobile — biết chính xác khi nào dùng TOTP, Smart OTP gắn giao dịch hay Passkey (WebAuthn), đồng thời bịt sạch lỗ hổng Phishing, MFA Fatigue và mất điện thoại khóa tài khoản.',
    applications: [
      {
        situation: 'Triển khai tính năng Bảo mật 2 lớp (2FA) cho trang quản trị (Admin Portal) hoặc ứng dụng tài chính tại Việt Nam',
        howYouUseIt: 'Biết thiết kế bảng lưu `totp_secret` mã hóa AES-GCM, chống dùng lại mã trong cửa sổ 90 giây bằng Redis, đặt Rate Limit theo tài khoản và phát 8–10 mã khôi phục dùng 1 lần (Recovery Codes).',
      },
      {
        situation: 'Cắt giảm chi phí hàng tỷ đồng/năm tiền cước SMS OTP và chống nạn trang web giả mạo ngân hàng/ví điện tử',
        howYouUseIt: 'Lập lộ trình chuyển đổi người dùng từ SMS OTP sang **Passkey (WebAuthn)** cho đăng nhập 1 chạm chống Phishing 100% và **Smart OTP gắn giao dịch (Dynamic Linking)** cho chuyển khoản giá trị cao.',
      },
      {
        situation: 'Đọc log sự cố hoặc đánh giá bảo mật (Pentest / Security Review) hệ thống xác thực',
        howYouUseIt: 'Phát hiện ngay lỗi thiếu kiểm tra `origin`/`rpId` trên WebAuthn, lỗi chỉ giới hạn Rate Limit theo IP (dễ bị botnet vét cạn mã 6 số), hoặc quy trình Push MFA không có Number Matching dễ dính tấn công MFA Fatigue.',
      },
    ],
    usedBy: ['Backend Developer', 'Security Engineer', 'Frontend / Mobile Developer', 'Product Manager (Fintech)'],
  },
  outcomes: [
    'Phân biệt chính xác 3 yếu tố xác thực (Knowledge — thứ bạn biết, Possession — thứ bạn có, Inherence — chính bản thân bạn) và nhận ra bẫy "2 bước nhưng chỉ 1 yếu tố"',
    'Giải thích trọn vẹn thuật toán TOTP (RFC 6238 — chạy offline đổi mỗi 30 giây), điểm yếu chí mạng của SMS OTP và cơ chế Dynamic Linking của Smart OTP ngân hàng Việt Nam',
    'Mô tả chi tiết luồng đăng ký (Registration) và đăng nhập (Assertion) của Passkey / WebAuthn (FIDO2), hiểu vì sao nó miễn nhiễm 100% trước trang web lừa đảo Phishing (AiTM)',
    'Thiết kế quy trình khôi phục tài khoản (Account Recovery), chống Replay, chống Brute-force OTP và chống tấn công MFA Fatigue chuẩn Production',
  ],
  nodes: [
    { id: 'user', kind: 'phone', label: 'Thiết bị của An', sublabel: 'FaceID / Secure Enclave', x: 130, y: 230 },
    { id: 'telco', kind: 'isp', label: 'Nhà mạng / SMS', sublabel: 'Kênh GSM dễ SIM Swap', x: 380, y: 370 },
    { id: 'attacker', kind: 'attacker', label: 'Web Phishing giả', sublabel: 'vcb-digibank-vn.xyz', x: 470, y: 100 },
    { id: 'server', kind: 'server', label: 'Ngân hàng thật', sublabel: 'vcbdigibank.vn', x: 640, y: 240 },
    { id: 'db', kind: 'db', label: 'Auth Store / Redis', sublabel: 'Public Key & Challenge', x: 860, y: 240 },
  ],
  edges: [
    { from: 'user', to: 'attacker', label: 'Dụ nhập OTP / Pass', dashed: true },
    { from: 'attacker', to: 'server', label: 'Chuyển tiếp (AiTM)', dashed: true },
    { from: 'server', to: 'telco', label: 'Gửi SMS OTP', dashed: true },
    { from: 'telco', to: 'user', label: 'Tin nhắn SMS', dashed: true },
    { from: 'user', to: 'server', label: 'WebAuthn (Origin thật)' },
    { from: 'server', to: 'db', label: 'Lưu Public Key / Challenge' },
  ],
  steps: [
    {
      title: 'Khởi nguồn vấn đề: Mật khẩu đơn lẻ đã thất bại hoàn toàn!',
      shortTitle: 'Chỉ mật khẩu',
      phase: 'problem',
      body: 'Hàng tỷ cặp `email + mật khẩu` đã rò rỉ từ các trang web kém bảo mật suốt nhiều năm. Vì người dùng hay đặt trùng mật khẩu ở nhiều nơi, kẻ xấu chỉ cần chạy tool tự động thử danh sách mật khẩu cũ (**Credential Stuffing**) là chiếm ngay tài khoản ngân hàng hoặc email của An.',
      visibleNodes: ['user', 'attacker', 'server'],
      highlight: ['attacker'],
      packets: [
        { from: 'attacker', to: 'server', type: 'error', label: 'Thử mật khẩu lộ từ web khác → 200 OK!' },
      ],
      metrics: { 'Yếu tố xác thực': '1 (Chỉ mật khẩu)', 'Mức an toàn': 'Rất thấp (NIST AAL1)' },
    },
    {
      title: 'Nguyên lý MFA: Bắt buộc kết hợp ít nhất 2 nhóm yếu tố KHÁC loại',
      shortTitle: '3 yếu tố MFA',
      phase: 'setup',
      body: 'Xác thực đa yếu tố (**MFA — Multi-Factor Authentication**) buộc người đăng nhập chứng minh bằng ít nhất **2 trong 3 nhóm khác nhau**: (1) **Knowledge** (thứ bạn biết — mật khẩu/PIN), (2) **Possession** (thứ bạn cầm — điện thoại/khóa cứng), (3) **Inherence** (chính bạn — vân tay/FaceID).',
      callouts: [
        {
          kind: 'key',
          title: '2 bước hỏi ≠ 2 yếu tố!',
          text: 'Hỏi "Mật khẩu" kèm "Câu hỏi bí mật (Tên thú cưng)" chỉ là **2 lần hỏi cùng 1 yếu tố Knowledge**, KHÔNG phải MFA! Nếu hacker đánh cắp mật khẩu kèm dữ liệu cá nhân, cả hai đều sụp đổ cùng lúc.',
        },
      ],
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server'],
      packets: [
        { from: 'user', to: 'server', type: 'request', label: 'Yếu tố 1: Mật khẩu (Knowledge)' },
        { from: 'user', to: 'server', type: 'request', label: 'Yếu tố 2: Thiết bị / Sinh trắc học' },
      ],
      metrics: { 'Yếu tố yêu cầu': '≥ 2 nhóm khác nhau', 'Chuẩn NIST': 'AAL2 / AAL3' },
    },
    {
      title: 'Thế hệ 1 — SMS OTP: Tiện lợi nhưng đầy tử huyệt trên kênh viễn thông',
      shortTitle: 'Điểm yếu SMS',
      phase: 'problem',
      body: 'Khi An đăng nhập, ngân hàng nhờ nhà mạng gửi tin nhắn chứa mã 6 số. Dù tốt hơn chỉ dùng mật khẩu, SMS đi qua hạ tầng mạng viễn thông không mã hóa đầu-cuối: hacker có thể lừa nhà mạng cấp lại SIM (**SIM Swap**), dựng **trạm phát sóng giả (Fake BTS)** hoặc cài app Android độc hại đọc trộm SMS!',
      visibleNodes: ['user', 'telco', 'attacker', 'server'],
      highlight: ['telco', 'attacker'],
      packets: [
        { from: 'server', to: 'telco', type: 'request', label: 'Gửi SMS OTP: 482910' },
        { from: 'telco', to: 'attacker', type: 'error', label: 'SIM Swap / App độc hại đọc trộm SMS!' },
      ],
      metrics: { 'Chi phí vận hành': 'Cao (~300–800đ/SMS)', 'Chống SIM Swap': 'KHÔNG' },
    },
    {
      title: 'Thế hệ 2 — TOTP (Google Authenticator): Mã 6 số chạy OFFLINE hoàn toàn',
      shortTitle: 'TOTP Offline',
      phase: 'setup',
      body: 'Để thoát khỏi nhà mạng, chuẩn **TOTP (RFC 6238)** ra đời. Lúc bật 2FA, Server và điện thoại cùng chia sẻ 1 khóa bí mật (`Secret Seed`) qua mã QR. Cứ mỗi 30 giây, cả hai bên tự tính `HMAC-SHA1(Secret, floor(UnixTime / 30))` → ra đúng 6 chữ số khớp nhau ngay cả khi điện thoại bật Chế độ Máy bay!',
      callouts: [
        {
          kind: 'good',
          title: 'Miễn cước SMS & Chống SIM Swap 100%',
          text: 'Vì mã 6 số được sinh trực tiếp bên trong ứng dụng trên điện thoại mà không đi qua sóng nhà mạng, kẻ chiếm SIM hoàn toàn bất lực.',
        },
      ],
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'db'],
      packets: [
        { from: 'server', to: 'user', type: 'event', label: 'Quét QR chia sẻ Secret Seed (1 lần duy nhất)' },
        { from: 'user', to: 'server', type: 'request', label: 'Gửi TOTP 6 số (đổi mỗi 30 giây)' },
        { from: 'server', to: 'db', type: 'request', label: 'Đối chiếu Seed + lưu mã đã dùng vào Redis' },
      ],
      metrics: { 'Cước SMS': '0 đồng', 'Hoạt động': 'Offline 100%' },
    },
    {
      title: 'Tử huyệt chung của SMS OTP & TOTP: Bẫy Phishing trung gian (AiTM)!',
      shortTitle: 'Bẫy AiTM Proxy',
      phase: 'problem',
      body: 'Kẻ lừa đảo dựng trang web giả `vcb-digibank-vn.xyz` giống hệt 100% ngân hàng thật. Nạn nhân lỡ nhập mật khẩu + mã **6 số SMS OTP hoặc TOTP** vào trang giả → máy chủ Proxy của hacker (**Adversary-in-the-Middle**) chuyển tiếp ngay sang ngân hàng thật trong chưa tới 1 giây và cướp luôn Session Cookie!',
      callouts: [
        {
          kind: 'myth',
          title: 'TOTP KHÔNG chống được Phishing Proxy!',
          text: 'Dù TOTP chạy offline rất mạnh, mã 6 số vẫn chỉ là 1 chuỗi chữ số vô tri: nếu con người bị mắt lừa và gõ 6 số đó vào trang web giả, hacker vẫn dùng lại kịp trong cửa sổ 30 giây!',
        },
      ],
      visibleNodes: ['user', 'attacker', 'server'],
      highlight: ['attacker'],
      packets: [
        { from: 'user', to: 'attacker', type: 'error', label: 'Gõ Pass + TOTP 482910 vào web giả' },
        { from: 'attacker', to: 'server', type: 'error', label: 'Chuyển tiếp ngay lập tức → Cướp Session!' },
      ],
      metrics: { 'TOTP chống SIM Swap': 'CÓ', 'TOTP chống Phishing': 'KHÔNG' },
    },
    {
      title: 'Bước tiến Ngân hàng VN — Smart OTP gắn giao dịch (Dynamic Linking)',
      shortTitle: 'Smart OTP VN',
      phase: 'solution',
      body: 'Để bảo vệ giao dịch chuyển tiền, các ngân hàng Việt Nam (Vietcombank, Techcombank, MB...) dùng **Smart OTP tích hợp trong App**. Khác với OTP thường, mã Smart OTP được tính toán gắn chặt vào **đúng số tiền + số tài khoản người nhận** (**Dynamic Linking**): đổi dù chỉ 1 chữ số người nhận, mã OTP sẽ vô hiệu!',
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server'],
      packets: [
        { from: 'server', to: 'user', type: 'request', label: 'Tóm tắt GD: Chuyển 15tr → STK 001122' },
        { from: 'user', to: 'server', type: 'response', label: 'Mã Smart OTP ký gắn đúng giao dịch trên' },
      ],
      metrics: { 'Ràng buộc': 'Số tiền + TK nhận', 'Pháp lý VN': 'Chuẩn NHNN (QĐ 2345)' },
    },
    {
      title: 'Đột phá tối thượng: Passkey (WebAuthn) — Đăng ký cặp khóa trên chip phần cứng',
      shortTitle: 'Tạo Passkey',
      phase: 'solution',
      body: 'Khi An bật **Passkey** trên `vcbdigibank.vn`, chip bảo mật (Secure Enclave / TPM / Titan M) trên máy tự tạo 1 cặp khóa mật mã bất đối xứng: **Private Key** nằm chết trong chip (không bao giờ rời thiết bị), còn **Public Key** gửi lên lưu trong Database ngân hàng, **gắn cứng với đúng tên miền `vcbdigibank.vn`**.',
      callouts: [
        {
          kind: 'changed',
          title: 'Lộ sạch Database ngân hàng cũng KHÔNG mất tài khoản!',
          text: 'Database WebAuthn chỉ chứa **Public Key** công khai — không có mật khẩu hay Private Key để hacker bẻ khóa ngoại tuyến!',
        },
      ],
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server', 'db'],
      packets: [
        { from: 'server', to: 'user', type: 'request', label: 'Challenge ngẫu nhiên + rpId: vcbdigibank.vn' },
        { from: 'user', to: 'server', type: 'response', label: 'Trả Public Key (Private Key giữ kín trên máy)' },
        { from: 'server', to: 'db', type: 'event', label: 'Lưu (credentialId, publicKey, signCount)' },
      ],
      metrics: { 'Private Key': '100% cục bộ / E2EE', 'Lưu trên Server': 'Chỉ Public Key' },
    },
    {
      title: 'Đăng nhập Passkey trên trang THẬT: Quét FaceID → Ký chuỗi Challenge 1 lần',
      shortTitle: 'Ký Challenge',
      phase: 'solution',
      body: 'Lần sau truy cập `vcbdigibank.vn`, Server tạo 1 chuỗi **Challenge ngẫu nhiên dùng 1 lần** (lưu Redis sống 120 giây để chống phát lại Replay). An chạm Vân tay/FaceID để mở khóa Private Key trên máy → chip ký số lên `(Challenge + Origin: vcbdigibank.vn)` → Server xác minh bằng Public Key → vào ngay trong 1 giây!',
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server'],
      packets: [
        { from: 'server', to: 'user', type: 'request', label: 'Challenge: 9f8a2c... (TTL 120s)' },
        { from: 'user', to: 'server', type: 'response', label: 'Chữ ký số(Challenge + vcbdigibank.vn)' },
        { from: 'server', to: 'user', type: 'response', label: '200 OK (Khớp Public Key!)' },
      ],
      metrics: { 'Sinh trắc học gửi mạng?': 'KHÔNG (chỉ mở chip)', 'Thời gian': '~1 giây (1 chạm)' },
    },
    {
      title: 'Kỳ tích chống Phishing 100%: Trình duyệt TỪ CHỐI ký trên trang giả mạo!',
      shortTitle: 'Chống Phishing',
      phase: 'solution',
      body: 'Dù An bị lừa bấm vào trang giả y hệt 100% có tên miền `vcb-digibank-vn.xyz`, trình duyệt và hệ điều hành tự đối chiếu Origin bằng mật mã: **`vcb-digibank-vn.xyz ≠ vcbdigibank.vn`** → **KHÔNG TÌM THẤY PASSKEY KHỚP** và chặn đứng ngay lập tức! Con người có thể bị lừa mắt, nhưng WebAuthn thì KHÔNG BAO GIỜ!',
      callouts: [
        {
          kind: 'good',
          title: 'Phishing-Resistant MFA chuẩn NIST AAL3',
          text: 'Chính cơ chế ràng buộc tên miền (`Origin-bound Cryptography`) khiến Apple, Google, Microsoft và các ngân hàng toàn cầu chọn Passkey để khai tử mật khẩu và SMS OTP.',
        },
      ],
      visibleNodes: ['user', 'attacker', 'server'],
      highlight: ['user', 'attacker'],
      packets: [
        { from: 'attacker', to: 'user', type: 'request', label: 'Đòi ký Passkey cho vcb-digibank-vn.xyz' },
        { from: 'user', to: 'attacker', type: 'error', label: 'Sai Origin! Từ chối ký 100%!' },
      ],
      metrics: { 'Chống AiTM Phishing': '100% (Origin-bound)', 'Cần nhớ mật khẩu': '0 ký tự' },
    },
    {
      title: 'Tổng kết: Thang bậc bảo mật xác thực & Chiến lược khôi phục an toàn',
      shortTitle: 'Thang bảo mật',
      phase: 'recap',
      body: 'Thang bậc an toàn tăng dần: Mật khẩu đơn < Mật khẩu + **SMS OTP** < Mật khẩu + **TOTP** < **Smart OTP** (gắn giao dịch) < **Passkey / WebAuthn** (chống Phishing 100%). Đừng bao giờ quên cung cấp **8–10 Recovery Codes** và cho đăng ký nhiều thiết bị để người dùng không bị khóa ngoài khi rơi máy!',
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server', 'db'],
      packets: [
        { from: 'user', to: 'server', type: 'response', label: 'Passkey + Recovery Codes = Chuẩn vàng 2026' },
      ],
      metrics: { 'Mạnh nhất': 'Passkey (FIDO2 / WebAuthn)', 'Bắt buộc kèm': 'Recovery Codes / Multi-device' },
    },
  ],
  theory: {
    intro:
      'Mật khẩu đơn lẻ đã thất bại trước hàng tỷ bản ghi rò rỉ dữ liệu và các chiến dịch Phishing tự động hóa tinh vi. Xác thực đa yếu tố (**MFA — Multi-Factor Authentication**) và thế hệ khóa mật mã **Passkey (WebAuthn / FIDO2)** là tuyến phòng thủ quyết định để bảo vệ danh tính người dùng trên Internet hiện đại.',
    beginnerAnalogy: {
      headline: 'SMS OTP giống "nhờ bưu tá đọc to mã két sắt", còn Passkey giống "chiếc chìa khóa đúc bằng chip chỉ tra vừa duy nhất ổ khóa đúng địa chỉ ngôi nhà thật"!',
      story:
        '- **3 yếu tố xác thực (MFA):** Giống mở hầm vàng ngân hàng đòi hỏi ít nhất 2 trong 3 thứ thuộc loại khác nhau: (1) **Thứ bạn biết** (mật khẩu), (2) **Thứ bạn cầm trên tay** (điện thoại/khóa cứng), (3) **Chính cơ thể bạn** (vân tay/khuôn mặt). Nếu bảo vệ hỏi bạn 2 câu mật khẩu liên tiếp thì vẫn chỉ là 1 yếu tố!\n- **SMS OTP & TOTP:** Bạn nhìn 6 chữ số rồi đọc to để mở cửa. Nếu kẻ gian xây một ngôi nhà giả sơn y hệt ngân hàng thật và dụ bạn đọc 6 số đó ra, chúng chỉ việc nhấc bộ đàm đọc lại 6 số ấy cho đồng bọn đang đứng trước ngân hàng thật mở cửa trong tích tắc!\n- **Smart OTP (Dynamic Linking):** Trước khi cấp mã mở cửa, thiết bị in hẳn tờ giấy *"Chuyển 15 triệu cho Nguyễn Văn B"* và mã 6 số chỉ có hiệu lực cho đúng tờ giấy đó — kẻ gian sửa thành tên mình là mã hết tác dụng ngay!\n- **Passkey (WebAuthn):** Chiếc chìa khóa thông minh tự đọc **biển số nhà gốc (Tên miền HTTPS)** trước khi rút khỏi túi. Đứng trước ngôi nhà giả `vcb-digibank-vn.xyz`, chìa khóa nhận ra sai biển số nhà và **đóng băng hoàn toàn** — kể cả lúc bạn đang buồn ngủ hay mất cảnh giác nhất!',
      mapping: [
        { realLife: 'Thứ bạn biết / Thứ bạn cầm / Chính cơ thể bạn', techConcept: '3 yếu tố MFA (Knowledge / Possession / Inherence)', meaning: 'MFA thật sự bắt buộc kết hợp ít nhất 2 nhóm yếu tố KHÁC loại nhau.' },
        { realLife: 'Bưu tá gửi mẩu giấy 6 số qua đường bưu điện công cộng', techConcept: 'SMS OTP', meaning: 'Dễ bị chặn đường, giả mạo trạm sóng (Fake BTS) hoặc chiếm đoạt SIM (SIM Swap).' },
        { realLife: 'Đồng hồ bí mật tự nhảy 6 số mỗi 30 giây dù tắt sạch mạng', techConcept: 'TOTP (RFC 6238 — Google/Microsoft Auth)', meaning: 'Miễn phí, chống SIM Swap, nhưng vẫn thất thủ trước trang web Phishing chuyển tiếp (AiTM).' },
        { realLife: 'Mã niêm phong gắn chặt số tiền & số tài khoản người nhận', techConcept: 'Smart OTP / Dynamic Linking', meaning: 'Chống sửa đổi nội dung giao dịch giữa chừng — tiêu chuẩn bắt buộc ngân hàng Việt Nam.' },
        { realLife: 'Chìa khóa chip tự đối chiếu đúng số nhà gốc mới chịu tra ổ', techConcept: 'Passkey / WebAuthn (FIDO2)', meaning: 'Khóa bất đối xứng gắn cứng Origin — chống Phishing 100% và an toàn cả khi lộ DB.' },
      ],
    },
    sections: [
      {
        heading: '1. Ba yếu tố xác thực & Thang bậc đảm bảo NIST SP 800-63B',
        paragraphs: [
          'Tại sao không chỉ tăng độ dài mật khẩu lên 30 ký tự thay vì làm MFA? Bởi vì dù mật khẩu dài tới đâu, nó vẫn chỉ thuộc đúng một yếu tố **Knowledge (Thứ bạn biết)** — chỉ cần dính Keylogger, lộ Database hoặc nhập nhầm vào trang giả là mất trắng. MFA tạo ra phòng thủ chiều sâu bằng cách đòi hỏi kẻ tấn công phải đồng thời chiếm đoạt hai loại bằng chứng độc lập về bản chất vật lý.',
          'Tiêu chuẩn định danh số **NIST SP 800-63B** phân chia mức độ tin cậy xác thực thành 3 cấp (**AAL — Authenticator Assurance Level**): **AAL1** (chỉ 1 yếu tố như mật khẩu đơn), **AAL2** (2 yếu tố khác loại như Mật khẩu + TOTP/Smart OTP), và **AAL3** (bắt buộc sử dụng khóa mật mã phần cứng chống Phishing như **WebAuthn / FIDO2 Security Key**). Mọi ứng dụng tài chính, cổng quản trị Cloud hay dữ liệu y tế hiện đại đều hướng tới tối thiểu AAL2 và khuyến nghị AAL3 cho quản trị viên.',
        ],
        bullets: [
          '**Knowledge (Thứ bạn biết):** Mật khẩu, mã PIN, hình vẽ mở khóa — dễ chia sẻ, dễ bị lừa đọc ra.',
          '**Possession (Thứ bạn sở hữu):** Điện thoại chứa ứng dụng OTP/Passkey, thẻ cứng YubiKey, chứng chỉ số trên máy — hacker từ xa khó chiếm vật lý.',
          '**Inherence (Chính bản thân bạn):** Vân tay (TouchID), khuôn mặt 3D (FaceID), mống mắt — gắn liền cơ thể nhưng cần lưu cục bộ trên chip bảo mật, không truyền thô qua mạng.',
        ],
      },
      {
        heading: '2. So sánh 5 phương thức xác thực mạnh phổ biến tại Việt Nam & Toàn cầu',
        paragraphs: [
          'Không phải mọi loại MFA đều an toàn như nhau. Khi thiết kế kiến trúc xác thực cho sản phẩm, kỹ sư cần cân bằng giữa **chi phí vận hành**, **trải nghiệm người dùng (UX)** và **khả năng chống lại mô hình tấn công thực tế** (SIM Swap, Fake BTS, AiTM Phishing, MFA Fatigue):',
        ],
        table: {
          headers: ['Phương thức', 'Chống lộ mật khẩu?', 'Chống SIM Swap?', 'Chống Phishing (AiTM)?', 'Đánh giá triển khai thực tế'],
          rows: [
            ['**SMS OTP**', 'Có', '**KHÔNG** (dễ SIM Swap / Fake BTS / Malware)', '**KHÔNG**', 'Tốn 300–800đ/SMS; chỉ nên dùng làm kênh dự phòng có giới hạn'],
            ['**TOTP App** (Google/MS Auth)', 'Có', '**CÓ** (chạy offline trên máy)', '**KHÔNG** (vẫn bị dụ gõ vào web giả)', 'Miễn phí, chuẩn RFC 6238, rất phù hợp làm phương án dự phòng tốt'],
            ['**Push MFA + Number Matching**', 'Có', '**CÓ**', '**Trung bình** (chống MFA Fatigue nhưng vẫn bị dụ nhập số)', 'Trải nghiệm mượt; BẮT BUỘC có Number Matching, cấm nút Approve đơn giản'],
            ['**Smart OTP Ngân hàng**', 'Có', '**CÓ** (gắn định danh thiết bị + PIN)', '**Cao** (Dynamic Linking gắn đúng số tiền & STK)', 'Chuẩn bắt buộc ngân hàng VN theo QĐ 2345 cho giao dịch giá trị cao'],
            ['**Passkey (WebAuthn / FIDO2)**', '**CÓ (Không cần mật khẩu!)**', '**CÓ**', '**CÓ — 100% (Origin-bound Crypto)**', 'Đăng nhập 1 chạm FaceID/Vân tay, lộ DB vẫn an toàn, hỗ trợ đa thiết bị'],
          ],
        },
      },
      {
        heading: '3. Giải phẫu thuật toán TOTP (RFC 6238): Vì sao chạy offline mà vẫn khớp?',
        paragraphs: [
          'Điều kỳ diệu của Google Authenticator hay Authy là bạn có thể bật Chế độ Máy bay trên độ cao 10.000 mét mà mã 6 chữ số sinh ra vẫn khớp chính xác với máy chủ ở mặt đất. Không hề có phép màu kết nối ngầm nào: bí mật nằm ở việc cả điện thoại và máy chủ cùng sở hữu chung một khóa bí mật `Secret Seed` (trao đổi 1 lần duy nhất lúc quét mã QR theo định dạng `otpauth://totp/...`) và cùng dựa vào **đồng hồ Unix Timestamp** chia thành từng lát cắt 30 giây.',
          'Khi triển khai ở Backend, sai lầm kinh điển là quên cơ chế **chống phát lại (Anti-Replay)** và quên **giới hạn số lần thử theo tài khoản**. Vì 6 chữ số chỉ có `10⁶ = 1.000.000` tổ hợp, nếu Server cho phép thử thoải mái hoặc cho dùng lại cùng một mã TOTP nhiều lần trong cửa sổ 30 giây, hacker có thể vét cạn hoặc tái sử dụng mã bị nghe lén.',
        ],
        code: {
          language: 'text',
          caption: 'Thuật toán TOTP chuẩn RFC 6238 và 4 quy tắc bắt buộc ở Backend',
          content: `1) Trao đổi 1 lần qua QR: otpauth://totp/MyBank:an@mail.vn?secret=JBSWY3DPEHPK3PXP&issuer=MyBank
2) Tính bước thời gian hiện tại (mỗi cửa sổ = 30 giây):
   T = Math.floor(UnixTimeSeconds / 30)
3) Tính HMAC-SHA1(SecretKey, BigEndian64(T)) → Dynamic Truncation lấy 4 byte (31 bit) → mod 10⁶:
   OTP_6_SO = (DynamicTruncate(HMAC_SHA1(K, T)) & 0x7fffffff) % 1_000_000

--- 4 QUY TẮC BẮT BUỘC Ở BACKEND ---
[1] Chấp nhận sai lệch đồng hồ ±1 bước (T-1, T, T+1) để bù máy khách chạy lệch vài giây.
[2] Lưu khóa Redis "totp_used:{userId}:{matchedStep}" với TTL 90s → mỗi mã CHỈ DÙNG ĐÚNG 1 LẦN!
[3] Mã hóa cột totp_secret trong Database bằng AES-256-GCM (khóa giữ trong KMS/Vault).
[4] Rate Limit theo userId (sai tối đa 5 lần → khóa tạm 15 phút), KHÔNG chỉ Rate Limit theo IP!`,
        },
      },
      {
        heading: '4. Kiến trúc mật mã Passkey / WebAuthn (FIDO2) & Cơ chế khóa tên miền',
        paragraphs: [
          'Khác hoàn toàn với mật khẩu hay TOTP (hai bên cùng giữ chung 1 bí mật — **Symmetric Shared Secret**), **Passkey (WebAuthn)** ứng dụng **mật mã khóa bất đối xứng (Asymmetric Cryptography — thường là đường cong Elliptic ECDSA P-256 hoặc Ed25519)**. Điện thoại giữ **Private Key** nằm sâu trong phần cứng bảo mật (Apple Secure Enclave, Android StrongBox, Windows TPM) và chỉ gửi **Public Key** lên Server lúc đăng ký.',
          'Điểm ăn tiền tuyệt đối biến Passkey thành "khắc tinh của Phishing" nằm ở **trình duyệt và hệ điều hành (Platform Authenticator)**: khi trang web gọi API `navigator.credentials.get()`, trình duyệt tự trích xuất trường `origin` thực sự trên thanh địa chỉ (ví dụ `https://vcb-digibank-vn.xyz`) và hash thành `rpIdHash` rồi đóng gói vào `clientDataJSON` trước khi đưa cho chip ký.',
          'Nếu tên miền không khớp với `rpId` đã đăng ký (`vcbdigibank.vn`), hệ điều hành **không tìm thấy khóa để ký**; và kể cả nếu kẻ tấn công cố sửa gói tin, chữ ký mật mã gửi lên Server thật sẽ sai `origin` ngay lập tức!',
        ],
        code: {
          language: 'typescript',
          caption: 'Luồng WebAuthn Authentication chuẩn phía Trình duyệt & Kiểm tra bắt buộc phía Server',
          content: `// 1) PHÍA TRÌNH DUYỆT (Frontend) — Gọi WebAuthn API chuẩn W3C
const options = await fetch('/api/auth/passkey/login-options', { method: 'POST' }).then(r => r.json());
// Trình duyệt tự kiểm tra Origin hiện tại khớp với options.rpId trước khi gọi FaceID/Windows Hello!
const assertion = await navigator.credentials.get({
  publicKey: {
    challenge: base64UrlToBuffer(options.challenge), // Chuỗi ngẫu nhiên 32 byte từ Redis (TTL 120s)
    rpId: 'vcbdigibank.vn',                          // Ràng buộc cứng tên miền gốc
    userVerification: 'required',                    // Bắt buộc mở khóa bằng FaceID/Vân tay/PIN máy
  },
});

// 2) PHÍA SERVER (Backend) — 6 bước xác minh KHÔNG ĐƯỢC BỎ SÓT (dùng @simplewebauthn/server)
// [a] Lấy challenge từ Redis theo phiên đăng nhập, xác nhận khớp clientDataJSON.challenge → XÓA NGAY (chống Replay)
// [b] Kiểm tra clientDataJSON.type === 'webauthn.get'
// [c] Kiểm tra clientDataJSON.origin === 'https://vcbdigibank.vn' (Chặn Phishing!)
// [d] Kiểm tra authenticatorData.rpIdHash === SHA256('vcbdigibank.vn')
// [e] Kiểm tra cờ UP (User Present) và UV (User Verified = true)
// [f] Xác minh chữ ký ECDSA bằng Public Key lưu trong DB + kiểm tra signCount tăng dần (phát hiện khóa bị nhân bản)`,
        },
      },
      {
        heading: '5. Đồng bộ Passkey (Synced vs Device-bound) & Bài toán Khôi phục Tài khoản',
        paragraphs: [
          'Nỗi sợ lớn nhất cản trở người dùng phổ thông sử dụng khóa cứng FIDO2 trước đây là: *"Nếu tôi làm rơi điện thoại xuống sông thì có mất vĩnh viễn tài khoản ngân hàng không?"*.',
          'Thế hệ **Synced Passkeys** (được Apple iCloud Keychain, Google Password Manager, 1Password hỗ trợ) giải quyết triệt để vấn đề này bằng cách mã hóa đầu-cuối (**E2EE**) bản sao Private Key bằng khóa khôi phục thiết bị của người dùng để đồng bộ mượt mà giữa iPhone, iPad và MacBook mà chính Apple hay Google cũng không giải mã được.',
          'Tuy nhiên, hệ thống Production chuẩn mực vẫn bắt buộc phải có **kiến trúc Khôi phục Tài khoản (Account Recovery)** vững chắc — bởi kẻ tấn công luôn tấn công vào **mắt xích yếu nhất**: nếu đăng nhập chính dùng Passkey siêu bảo mật nhưng nút *"Quên thiết bị?"* lại cho tắt MFA chỉ bằng 1 mã SMS hay 1 cuộc gọi tổng đài lỏng lẻo, toàn bộ công sức bảo mật sẽ đổ sông đổ bể!',
          'Thiết kế chuẩn gồm: cấp **8–10 Backup Recovery Codes dùng 1 lần** (lưu dạng băm trong DB), cho đăng ký nhiều Passkey dự phòng, và với ứng dụng tài chính phải đối chiếu **eKYC đọc chip NFC CCCD + Liveness khuôn mặt** kèm thời gian đóng băng giao dịch lớn (24h cooling-off).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'MFA Fatigue Attack (Tấn công "dội bom" thông báo duyệt đăng nhập)',
        scenario: 'Hệ thống nội bộ dùng Push Notification kiểu cũ chỉ có 2 nút bấm đơn giản "Chấp nhận / Từ chối". Hacker đã có mật khẩu của nhân viên nên chạy script gửi liên tiếp 50 yêu cầu đăng nhập lúc 2 giờ sáng.',
        impact: 'Nạn nhân ngái ngủ bấm nhầm "Chấp nhận" cho điện thoại ngừng kêu chuông → hacker chiếm trọn quyền truy cập VPN/hệ thống nội bộ (vụ tấn công Uber năm 2022 xảy ra đúng kịch bản này!).',
        mitigation: 'Bắt buộc áp dụng **Number Matching** (màn hình đăng nhập hiện 2 chữ số ngẫu nhiên, người dùng phải gõ đúng 2 số đó vào app trên điện thoại), kèm hiển thị vị trí địa lý/thiết bị đăng nhập, đặt Rate Limit cho Push và ưu tiên nâng cấp sang **Passkey (WebAuthn)**.',
      },
      {
        title: 'Downgrade Attack — Hacker ép hạ cấp từ Passkey về SMS OTP yếu hơn!',
        scenario: 'Ứng dụng đã hỗ trợ Passkey rất tốt, nhưng trên màn hình đăng nhập vẫn luôn hiển thị nút *"Thử cách khác → Gửi mã SMS OTP"* cho mọi tài khoản, kể cả tài khoản Admin đã bật Passkey.',
        impact: 'Trang web Phishing chỉ việc giả vờ báo "Thiết bị không hỗ trợ Passkey, vui lòng nhập SMS OTP" để dụ nạn nhân hạ cấp xuống phương thức yếu và chiếm tài khoản thành công!',
        mitigation: 'Khi người dùng đã kích hoạt Passkey hoặc khóa cứng FIDO2 cho tài khoản nhạy cảm (đặc biệt là Admin/Kế toán), **vô hiệu hóa phương án fallback sang SMS OTP**; chỉ cho dự phòng bằng Passkey thứ 2 hoặc Backup Recovery Code.',
      },
      {
        title: 'Lệch đồng hồ (Clock Drift) & Tấn công phát lại (Replay Attack) trên TOTP',
        scenario: 'Đồng hồ điện thoại người dùng chạy lệch 25 giây so với giờ chuẩn NTP khiến mã TOTP luôn báo sai; ngược lại, lập trình viên mở cửa sổ chấp nhận quá rộng (±5 bước = 5 phút) và không lưu mã đã dùng.',
        impact: 'Mở cửa sổ quá rộng làm tăng xác suất đoán trúng mã gấp 11 lần và cho phép hacker nghe lén rồi dùng lại mã TOTP cũ tới 5 phút sau!',
        mitigation: 'Chỉ mở cửa sổ tối đa **±1 bước (`T-1, T, T+1`)**, lưu `(userId, matchedStep)` vào Redis với TTL 90 giây để chặn hoàn toàn việc tái sử dụng cùng 1 mã, đồng thời nhắc người dùng bật chế độ "Đặt giờ tự động" trên điện thoại.',
      },
      {
        title: 'In-App WebView (Zalo/Facebook Browser) không hỗ trợ hoặc cô lập Passkey',
        scenario: 'Người dùng bấm link đăng nhập mở trong trình duyệt nhúng (In-App WebView) của Zalo hoặc Messenger thay vì Chrome/Safari chính chủ.',
        impact: 'API `navigator.credentials` bị vô hiệu hóa hoặc không truy cập được kho Passkey hệ thống, khiến người dùng tưởng tính năng đăng nhập bị lỗi và bỏ ngang.',
        mitigation: 'Kiểm tra khả năng hỗ trợ bằng `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()`, phát hiện WebView để hướng dẫn mở bằng trình duyệt mặc định (Chrome/Safari) hoặc sử dụng luồng **Cross-Device Passkey (quét mã QR qua chuẩn CTAP2 Hybrid/Bluetooth)**.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Triển khai lưu trữ và xác minh mã TOTP 6 số ở Backend',
        junior: 'Lưu `totp_secret` dạng chữ rõ (plaintext) trong DB, so sánh chuỗi đơn giản `code === generateTotp(secret)` không lưu mã đã dùng, chỉ đặt Rate Limit chung theo IP.',
        senior: 'Mã hóa `totp_secret` bằng AES-256-GCM với khóa trong KMS, dùng so sánh thời gian hằng số (`crypto.timingSafeEqual`), lưu `(userId, timeStep)` đã dùng vào Redis TTL 90s để mỗi mã dùng đúng 1 lần, và đặt Rate Limit **theo chính `userId`** (sai 5 lần khóa 15 phút).',
      },
      {
        topic: 'Xác thực WebAuthn / Passkey phía Server',
        junior: 'Tin tưởng kết quả trả về từ Frontend gửi lên `userId` sau khi gọi `navigator.credentials.get()`, hoặc quên kiểm tra `challenge`, `origin` và `rpIdHash`.',
        senior: 'Dùng thư viện chuẩn được kiểm toán (như `@simplewebauthn/server` / `webauthn4j`), sinh `challenge` 32 byte ngẫu nhiên lưu Redis sống 120s dùng 1 lần rồi xóa ngay, xác minh đủ chữ ký ECDSA/Ed25519, `origin`, `rpIdHash`, cờ `UV` và kiểm tra tăng dần `signCount`.',
      },
      {
        topic: 'Thiết kế trải nghiệm Khôi phục tài khoản khi khách mất máy',
        junior: 'Không làm mã khôi phục; khi khách mất điện thoại thì nhân viên CSKH tự tắt 2FA trên trang Admin sau khi hỏi ngày sinh và số CMND.',
        senior: 'Bắt buộc phát bộ **8–10 Recovery Codes dùng 1 lần** (lưu dạng băm Argon2id/SHA-256) lúc bật MFA, khuyến khích đăng ký ≥ 2 thiết bị/Synced Passkey; nếu mất hết phải qua quy trình eKYC chặt (NFC CCCD + Liveness) kèm thời gian chờ 24h mới cho rút tiền.',
      },
      {
        topic: 'Xử lý bảo vệ giao dịch tài chính giá trị cao',
        junior: 'Chỉ yêu cầu nhập 1 mã SMS OTP chung chung không gắn thông tin giao dịch ("Mã OTP của bạn là 123456").',
        senior: 'Áp dụng **Dynamic Linking (Smart OTP / WebAuthn SPC)**: mã xác nhận được tạo từ hàm mật mã gắn chặt với `(số_tiền, số_tài_khoản_nhận, mã_giao_dịch, nonce)` và hiển thị rõ chi tiết giao dịch ngay trên thiết bị tin cậy.',
      },
    ],
    myths: [
      {
        myth: 'Dùng Passkey với FaceID/Vân tay nghĩa là khuôn mặt hay dấu vân tay của tôi bị gửi lên lưu trên máy chủ của Google hay Ngân hàng!',
        truth: 'SAI HOÀN TOÀN! Dữ liệu sinh trắc học (FaceID / Vân tay) **KHÔNG BAO GIỜ RỜI KHỎI CHIP BẢO MẬT TRÊN ĐIỆN THOẠI CỦA BẠN**! Sinh trắc học chỉ làm đúng 1 việc cục bộ là mở khóa chiếc **Private Key** nằm trong chip để ký lên chuỗi `challenge` ngẫu nhiên rồi gửi **chữ ký số** lên Server.',
      },
      {
        myth: 'Bật Google Authenticator (TOTP) là đã miễn nhiễm 100% trước các trang web lừa đảo Phishing!',
        truth: 'SAI! TOTP chỉ chống được **SIM Swap** và **lộ mật khẩu thông thường**. Với các công cụ **AiTM Phishing Proxy** (như Evilginx2), trang giả chỉ cần đứng giữa nhận mật khẩu + 6 số TOTP do nạn nhân tự gõ rồi chuyển tiếp sang trang thật trong 1 giây là cướp gọn phiên đăng nhập! Chỉ **Passkey / FIDO2 (WebAuthn)** mới chống Phishing 100%.',
      },
      {
        myth: 'Hỏi Mật khẩu kèm Câu hỏi bảo mật (Tên trường tiểu học) hoặc mã PIN tĩnh cũng là MFA 2 lớp!',
        truth: 'KHÔNG! Cả mật khẩu, mã PIN lẫn câu hỏi bảo mật đều thuộc cùng 1 yếu tố **Knowledge (Thứ bạn biết)**. MFA thật sự phải kết hợp ít nhất 2 nhóm yếu tố KHÁC NHAU (ví dụ Knowledge + Possession).',
      },
      {
        myth: 'Passkey chỉ dùng được trên iPhone, nếu bị mất điện thoại là mất luôn tài khoản vĩnh viễn!',
        truth: 'SAI! Passkey là chuẩn mở W3C/FIDO2 hoạt động trên **Windows Hello, Android, macOS, iOS, Linux và cả khóa cứng YubiKey**. Ngoài ra **Synced Passkeys** tự động đồng bộ có mã hóa đầu-cuối (E2EE) qua iCloud Keychain / Google Password Manager / trình quản lý mật khẩu, kết hợp Cross-Device QR nên bạn vẫn đăng nhập được trên máy tính lạ bằng điện thoại!',
      },
    ],
    references: [
      { label: 'W3C — Web Authentication (WebAuthn) Level 2 Specification', url: 'https://www.w3.org/TR/webauthn-2/' },
      { label: 'IETF RFC 6238 — TOTP: Time-Based One-Time Password Algorithm', url: 'https://datatracker.ietf.org/doc/html/rfc6238' },
      { label: 'OWASP Cheat Sheet — Multifactor Authentication', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html' },
      { label: 'NIST SP 800-63B — Digital Identity Guidelines (AAL1 / AAL2 / AAL3)', url: 'https://pages.nist.gov/800-63-3/sp800-63b.html' },
    ],
  },
  realWorld: [
    {
      app: 'Vietcombank / Techcombank / MB Bank (Smart OTP & Sinh trắc học QĐ 2345)',
      tag: 'Banking Security VN',
      title: 'Vì sao ngân hàng Việt Nam chuyển mạnh sang Smart OTP & đối chiếu CCCD gắn chip cho giao dịch > 10 triệu?',
      story:
        'Trước làn sóng trạm phát sóng giả (Fake BTS / IMSI Catcher) phát tán tin nhắn giả mạo thương hiệu ngân hàng và mã độc Android chiếm quyền đọc SMS, Ngân hàng Nhà nước Việt Nam đã ban hành **Quyết định 2345/QĐ-NHNN** (áp dụng từ 01/07/2024) và **Thông tư 18/2024/TT-NHNN**. Các ngân hàng lớn chuyển giao dịch giá trị cao sang **Smart OTP tích hợp trong App** (gắn định danh thiết bị + mã PIN riêng + gắn chặt mã giao dịch **Dynamic Linking**) và bắt buộc xác thực **sinh trắc học khuôn mặt đối chiếu trực tiếp dữ liệu gốc trong chip NFC Căn cước công dân** đối với giao dịch chuyển tiền trên **10 triệu đồng/lần** hoặc tổng trên **20 triệu đồng/ngày**. Nhờ vậy, kể cả khi kẻ gian chiếm được tài khoản hay lừa cài mã độc đọc SMS, chúng vẫn bị chặn đứng trước ngưỡng chuyển tiền lớn.',
      takeaway: 'An toàn tài chính hiện đại dịch chuyển dứt khoát từ kênh viễn thông dễ bị chặn đọc (SMS) sang **mật mã gắn thiết bị, gắn nội dung giao dịch và định danh sinh trắc học gốc**.',
    },
    {
      app: 'Apple, Google, Microsoft & Shopify (Passkey FIDO2)',
      tag: 'Phishing-Resistant Auth',
      title: 'Cuộc cách mạng khai tử mật khẩu: Đăng nhập nhanh gấp đôi, giảm 100% nạn Phishing tài khoản',
      story:
        'Từ năm 2023–2025, Google đã bật **Passkey làm phương thức đăng nhập mặc định** cho hàng tỷ tài khoản cá nhân; các nền tảng lớn như GitHub, Shopee, PayPal, eBay, TikTok và Shopify đồng loạt triển khai WebAuthn. Thống kê thực tế từ Google và FIDO Alliance cho thấy người dùng đăng nhập bằng Passkey nhanh hơn **~50%–70%** so với gõ mật khẩu kèm OTP, tỷ lệ đăng nhập thành công cao hơn hẳn (không còn cảnh quên mật khẩu hay chờ SMS nghẽn mạng), và quan trọng nhất: **chưa từng ghi nhận ca tấn công Phishing tên miền giả nào vượt qua được lớp kiểm tra Origin mật mã của FIDO2**.',
      takeaway: 'Passkey là trường hợp hiếm hoi trong bảo mật khi **an toàn hơn hẳn** lại đồng thời mang đến **trải nghiệm người dùng (UX) sướng hơn hẳn**!',
    },
    {
      app: 'Sự cố bảo mật Uber (2022) & Twilio (2022)',
      tag: 'Postmortem Incident',
      title: 'Hai bài học đắt giá khiến Thung lũng Silicon đồng loạt chuyển sang FIDO2 Security Keys',
      story:
        'Năm 2022, một kẻ tấn công đã mua mật khẩu của một nhà thầu Uber trên chợ đen rồi **dội bom thông báo Push MFA liên tục suốt hơn 1 giờ** kèm tin nhắn WhatsApp giả danh bộ phận IT thuyết phục nạn nhân bấm "Accept" cho hết báo lỗi — kết quả là toàn bộ mạng nội bộ Uber bị xâm nhập (**MFA Fatigue Attack**). Cùng năm đó, Twilio cũng bị tấn công qua tin nhắn **Smishing** (SMS lừa đảo dẫn tới trang web giả có tên miền giống hệt trang nội bộ) để đánh cắp mật khẩu + mã OTP nhân viên. Sau hai cú sốc này, hàng loạt tập đoàn công nghệ (Cloudflare, Google, Uber, GitHub) bắt buộc toàn bộ kỹ sư sử dụng **khóa cứng FIDO2 / Passkey** chống Phishing và tắt hoàn toàn Push MFA không có Number Matching.',
      takeaway: 'Bất kỳ cơ chế MFA nào dựa vào sự tỉnh táo của mắt người (nhìn tên miền web, đọc tin nhắn SMS, bấm nút Approve) đều sẽ thất thủ trước kỹ nghệ lừa đảo tâm lý!',
    },
  ],
  lab: {
    summary: 'Tự tay viết thuật toán tạo mã TOTP 6 số chuẩn RFC 6238 bằng Node.js (không cần cài thư viện ngoài), mô phỏng kiểm tra cửa sổ chống Replay Attack và trải nghiệm trực tiếp luồng đăng ký/đăng nhập Passkey chuẩn WebAuthn ngay trên trình duyệt Windows.',
    tools: ['Windows PowerShell', 'Node.js (v18+)', 'Trình duyệt Chrome / Edge có DevTools'],
    steps: [
      {
        title: 'Tự tính mã TOTP 6 số (giống hệt Google Authenticator) bằng Node.js',
        instruction: 'Mở **PowerShell** trên Windows và chạy lệnh dưới đây để xem thuật toán `HMAC-SHA1` biến đổi `Secret Key` + mốc đồng hồ chia 30 giây thành dãy 6 chữ số khớp chuẩn RFC 6238:',
        command: 'node -e "const c=require(\'crypto\'); const secret=Buffer.from(\'12345678901234567890\'); const step=Math.floor(Date.now()/1000/30); const buf=Buffer.alloc(8); buf.writeBigInt64BE(BigInt(step)); const hmac=c.createHmac(\'sha1\',secret).update(buf).digest(); const off=hmac[hmac.length-1]&0xf; const code=(((hmac[off]&0x7f)<<24)|(hmac[off+1]<<16)|(hmac[off+2]<<8)|hmac[off+3])%1000000; console.log({step, totp: String(code).padStart(6,\'0\'), expiresInSec: 30-(Math.floor(Date.now()/1000)%30)})"',
        expectedOutput: '{ step: 59876543, totp: \'482910\', expiresInSec: 17 }',
        tip: 'Chờ hết số giây `expiresInSec` rồi chạy lại lệnh: bạn sẽ thấy `step` tăng thêm 1 và mã `totp` tự động nhảy sang 6 chữ số mới hoàn toàn offline!',
      },
      {
        title: 'Mô phỏng kiểm tra cửa sổ ±1 bước & Chống Replay Attack trên Server',
        instruction: 'Chạy tiếp đoạn Node.js sau để kiểm chứng Server chấp nhận mã đúng ở bước hiện tại nhưng lập tức **TỪ CHỐI** khi kẻ tấn công gửi phát lại (Replay) chính mã đó lần thứ 2:',
        command: 'node -e "const c=require(\'crypto\'); const used=new Set(); const gen=(s)=>{const b=Buffer.alloc(8);b.writeBigInt64BE(BigInt(s));const h=c.createHmac(\'sha1\',\'secret-key-demo\').update(b).digest();const o=h[h.length-1]&0xf;return String((((h[o]&0x7f)<<24)|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3])%1000000).padStart(6,\'0\');}; const verify=(uid,code)=>{const now=Math.floor(Date.now()/1000/30); for(const s of [now-1,now,now+1]){if(gen(s)===code){const k=uid+\':\'+s; if(used.has(k)) return \'403 REPLAY_BLOCKED\'; used.add(k); return \'200 OK (step \'+s+\')\';}} return \'401 INVALID_OTP\';}; const cur=gen(Math.floor(Date.now()/1000/30)); console.log(\'Lan 1:\', verify(\'u1\', cur)); console.log(\'Lan 2 (Replay):\', verify(\'u1\', cur));"',
        expectedOutput: 'Lan 1: 200 OK (step 59876543)\nLan 2 (Replay): 403 REPLAY_BLOCKED',
        tip: 'Trong hệ thống thực tế, `Set` trong RAM này được thay bằng Redis (`SET totp_used:u1:step 1 NX EX 90`) để dùng chung giữa nhiều máy chủ Backend.',
      },
      {
        title: 'Sinh bộ 8 Backup Recovery Codes dùng 1 lần & lưu dạng Hash SHA-256',
        instruction: 'Mô phỏng bước sinh 8 mã khôi phục khi người dùng bật MFA (chỉ hiển thị bản gốc 1 lần cho người dùng in/lưu, còn Database chỉ lưu bản băm SHA-256):',
        command: 'node -e "const c=require(\'crypto\'); const codes=Array.from({length:8},()=>c.randomBytes(4).toString(\'hex\').toUpperCase().replace(/(.{4})/,\'$1-\')); const hashed=codes.map(x=>c.createHash(\'sha256\').update(x).digest(\'hex\').slice(0,16)+\'...\'); console.log(\'Show once to user:\', codes); console.log(\'Save hashes to DB:\', hashed);"',
        expectedOutput: 'Show once to user: [ \'A3F9-1C82\', \'7B20-9E4D\', ... ]\nSave hashes to DB: [ \'e3b0c44298fc1c14...\', ... ]',
      },
      {
        title: 'Trải nghiệm thực tế Passkey trên webauthn.io & kiểm tra trong Chrome DevTools',
        instruction: 'Mở Chrome/Edge, truy cập `https://webauthn.io`, nhập tên bất kỳ rồi nhấn **Register** (xác nhận bằng Windows Hello / PIN máy / điện thoại qua mã QR). Sau đó nhấn `F12` mở DevTools → tab **Console** và chạy lệnh dưới đây để kiểm tra trình duyệt có hỗ trợ Platform Passkey hay không, rồi thử nhấn **Authenticate** để đăng nhập 1 chạm:',
        command: 'PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(ok => console.log("Ho tro Passkey/Windows Hello:", ok))',
        expectedOutput: 'Ho tro Passkey/Windows Hello: true',
        tip: 'Bạn cũng có thể mở DevTools → nhấn `Ctrl+Shift+P` → gõ `Show WebAuthn` để bật **Virtual Authenticator** (mô phỏng chip bảo mật ảo ngay trên máy không có cảm biến vân tay!).',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi triển khai WebAuthn, Server BẮT BUỘC phải sinh một chuỗi `challenge` ngẫu nhiên mới ở MỖI lần đăng nhập và xóa ngay sau khi xác minh thành công?',
      'Nếu một người dùng nhận SMS OTP trên chính chiếc điện thoại họ đang cài app ngân hàng và lỡ cài nhầm ứng dụng Android độc hại có quyền đọc SMS, SMS OTP có còn là yếu tố độc lập an toàn không?',
      'Tại sao khi triển khai `POST /api/verify-otp` cho mã 6 chữ số, việc chỉ đặt Rate Limit theo địa chỉ IP (ví dụ 20 lần/phút/IP) vẫn để lọt tấn công vét cạn?',
      'Khi thiết kế ứng dụng hỗ trợ Passkey, vì sao bạn nên cân nhắc kỹ trước khi đặt nút "Gửi SMS OTP dự phòng" ngay trên màn hình đăng nhập chính?',
    ],
  },
  quiz: [
    {
      id: 'm6-04-q1',
      kind: 'single',
      prompt: 'Yêu cầu người dùng nhập "Mật khẩu" KÈM "Câu hỏi bí mật (Tên thú cưng đầu tiên)" có được tính là Xác thực đa yếu tố (MFA) thật sự không?',
      options: [
        'Có, miễn là hai bước xác thực được tách thành hai màn hình riêng biệt và truyền qua kênh HTTPS',
        'Có, vì câu trả lời bí mật được băm riêng bằng Argon2id nên đóng vai trò như một yếu tố độc lập',
        'Không, vì cả hai đều thuộc yếu tố **Knowledge**; MFA cần ≥ 2 nhóm yếu tố khác nhau',
        'Có, miễn là hệ thống có giới hạn số lần nhập sai câu hỏi bí mật tối đa 5 lần mỗi phiên',
      ],
      correctIndex: 2,
      explanation: 'MFA đòi hỏi ≥ 2 nhóm yếu tố khác bản chất trong 3 nhóm: Knowledge (biết), Possession (sở hữu), Inherence (sinh trắc học). Hai bí mật cần ghi nhớ chỉ là 2-step Knowledge, không phải MFA.',
    },
    {
      id: 'm6-04-q2',
      kind: 'single',
      prompt: 'Tại sao Passkey (WebAuthn / FIDO2) lại có khả năng chống tấn công trang web giả mạo (Phishing) hiệu quả 100% so với SMS OTP và TOTP?',
      options: [
        'Khóa mật mã bị ràng buộc với **đúng tên miền (`Origin`/`rpId`)**, từ chối ký ở web giả',
        'Vì giao thức WebAuthn tự động quét chứng chỉ TLS và chặn toàn bộ các trang web giả dùng Let\'s Encrypt',
        'Vì Passkey tạo ra mã xác thực một lần dài 32 ký tự thay vì 6 chữ số nên kẻ tấn công không kịp sao chép',
        'Vì trình duyệt gửi mẫu sinh trắc học đã mã hóa về Server để AI đối chiếu danh tính người đăng nhập',
      ],
      correctIndex: 0,
      explanation: 'Tính chất Origin-bound của WebAuthn biến trình duyệt thành người gác cổng mật mã chính xác tuyệt đối; trang giả hoàn toàn có thể có HTTPS (ổ khóa xanh) nhưng không bao giờ có đúng tên miền thật!',
    },
    {
      id: 'm6-04-q3',
      kind: 'incident',
      context: 'Một nhân viên tài chính nhận được SMS thông báo tài khoản sắp bị khóa kèm đường link `company-portal-vn.xyz`. Anh bấm vào, gõ mật khẩu và nhập luôn 6 chữ số đang hiện trên app Google Authenticator (TOTP). Chỉ 2 giây sau, kẻ tấn công đã đăng nhập thành công vào trang thật của công ty!',
      prompt: 'Vì sao Google Authenticator (TOTP) vẫn thất bại trong sự cố này và giải pháp nâng cấp triệt để là gì?',
      options: [
        'Vì đồng hồ trên máy nhân viên bị lệch 15 giây so với Server nên cửa sổ ±1 bước bị lợi dụng Replay',
        'Vì khóa bí mật `totp_secret` của ứng dụng Google Authenticator mặc định không được mã hóa khi đồng bộ',
        'Vì công ty không chuyển về SMS OTP có gắn thương hiệu (Brandname) để nhà mạng kiểm duyệt link',
        'Vì TOTP vẫn bị lừa nhập vào **AiTM Phishing Proxy** → cần nâng cấp lên **Passkey / FIDO2**',
      ],
      correctIndex: 3,
      explanation: 'TOTP chống được SIM Swap và lộ mật khẩu thông thường, nhưng KHÔNG chống được Real-time Phishing Proxy (AiTM). Chỉ có cơ chế Origin-bound như WebAuthn/FIDO2 mới chặn đứng được AiTM Phishing.',
    },
    {
      id: 'm6-04-q4',
      kind: 'incident',
      context: 'Lúc 2 giờ sáng, hệ thống VPN nội bộ ghi nhận một kỹ sư bị gửi liên tục 45 thông báo Push MFA dạng nút bấm "Chấp nhận / Từ chối". Đến lần thứ 46, kỹ sư đang ngái ngủ bấm nhầm "Chấp nhận" và kẻ tấn công lập tức truy cập vào mạng sản xuất!',
      prompt: 'Đây là dạng tấn công gì và biện pháp khắc phục ngay lập tức hiệu quả nhất là gì?',
      options: [
        'Tấn công **Replay Attack** → cần giảm thời gian sống của thông báo Push MFA xuống còn 10 giây mỗi lần',
        'Tấn công **MFA Fatigue** → bật **Number Matching**, Rate Limit Push và chuyển sang **Passkey**',
        'Tấn công **SIM Swap** → cần khóa toàn bộ kênh gửi thông báo qua 4G và chỉ cho phép nhận Push qua Wi-Fi',
        'Tấn công **Credential Stuffing** → chỉ cần bắt kỹ sư đổi mật khẩu VPN định kỳ mỗi 30 ngày',
      ],
      correctIndex: 1,
      explanation: 'MFA Fatigue lợi dụng sự mệt mỏi của con người với nút "Approve" đơn giản (điển hình là vụ hack Uber 2022). Number Matching buộc người dùng phải thực sự nhìn thấy màn hình đăng nhập, và Passkey loại bỏ hoàn toàn kịch bản này.',
    },
    {
      id: 'm6-04-q5',
      kind: 'single',
      prompt: 'Khi người dùng quét FaceID / Vân tay để đăng nhập bằng Passkey (WebAuthn), dữ liệu nào thực sự được truyền qua mạng Internet lên máy chủ?',
      options: [
        'Bản băm mật mã của mẫu khuôn mặt hoặc dấu vân tay đã nén để Server đối chiếu với bản lưu lúc đăng ký',
        'Khóa bí mật (`Private Key`) đã được mã hóa AES-256 để Backend tự giải mã và xác minh quyền sở hữu',
        'Chỉ **chữ ký số** tạo bằng Private Key cục bộ ký lên chuỗi `challenge` của Server',
        'Mã OTP 6 chữ số tự sinh từ chip Secure Enclave kết hợp với mã định danh phần cứng của điện thoại',
      ],
      correctIndex: 2,
      explanation: 'Sinh trắc học chỉ mở khóa Private Key nằm gọn trong chip bảo mật trên máy khách; qua mạng chỉ truyền chữ ký số và Server xác minh bằng Public Key đã lưu.',
    },
    {
      id: 'm6-04-q6',
      kind: 'single',
      prompt: 'Vì sao khi triển khai endpoint xác minh mã OTP 6 chữ số (`POST /api/verify-otp`), đặt Rate Limit theo từng tài khoản (ví dụ tối đa 5 lần sai/mã) lại quan trọng hơn việc chỉ Rate Limit theo địa chỉ IP?',
      options: [
        'OTP 6 số chỉ có `10⁶` tổ hợp — botnet dùng nhiều IP dễ vét cạn nếu không khóa theo `userId`',
        'Vì các kết nối HTTPS chạy trên HTTP/3 (QUIC) tự động ẩn hoàn toàn địa chỉ IP thật của thiết bị khách',
        'Vì thuật toán đếm Rate Limit theo `userId` không cần dùng Redis nên tránh được lỗi nghẽn cổ chai RAM',
        'Vì mã TOTP không có giới hạn thời gian hết hạn nên một địa chỉ IP cố định có thể thử trong nhiều tuần',
      ],
      correctIndex: 0,
      explanation: 'Tấn công phân tán (Distributed Brute-force) dễ dàng vượt qua giới hạn theo IP bằng hàng nghìn proxy/botnet. Khóa chặt số lần thử sai trên chính `userId` hoặc vô hiệu hóa mã OTP sau 3–5 lần sai sẽ dập tắt hoàn toàn khả năng vét cạn.',
    },
  ],
  interview: [
    {
      question: 'Nếu cơ sở dữ liệu xác thực của công ty bạn (đang dùng 100% Passkey / WebAuthn) bị hacker đánh cắp sạch sẽ, hacker có thể dùng dữ liệu đó để đăng nhập vào tài khoản người dùng không?',
      answer:
        'KHÔNG THỂ! Trong Database WebAuthn, Server **chỉ lưu `Public Key`** (cùng `credentialId`, `userId`, `signCount`). Không có bất kỳ mật khẩu hay `Private Key` nào nằm trên Server để hacker bẻ khóa ngoại tuyến (khác hẳn mật khẩu dù đã băm Argon2id vẫn có nguy cơ bị dò những mật khẩu yếu). Thậm chí ngay cả khi lộ toàn bộ bảng Database, tài khoản người dùng vẫn an toàn tuyệt đối vì `Private Key` nằm kín trong chip phần cứng thiết bị khách!',
    },
    {
      question: 'Tại sao TOTP (Google Authenticator) vẫn hoạt động chính xác khi bật Chế độ Máy bay, và ở phía Backend bạn cần lưu ý những lỗ hổng bảo mật nào khi triển khai TOTP?',
      answer:
        'TOTP chạy offline được vì cả hai bên cùng giữ 1 khóa bí mật (`Secret Seed`) chia sẻ qua mã QR lúc cài đặt, rồi độc lập tính `HMAC-SHA1(Secret, floor(UnixTime / 30))` cho ra cùng 6 chữ số. Ở phía Backend có **4 chốt chặn bắt buộc**: (1) Mã hóa `Secret Seed` trong DB bằng KMS/AES-GCM (vì nếu lộ DB là hacker tự sinh được OTP giống hệt nạn nhân!); (2) Chỉ mở cửa sổ bù lệch đồng hồ tối đa ±1 bước (`T-1, T, T+1`); (3) Lưu `(userId, timeStep)` đã dùng vào Redis TTL 90s để **chống Replay** dùng lại mã; (4) Rate Limit chặt **theo `userId`** (tối đa 5 lần sai) để chống botnet vét cạn 1 triệu tổ hợp.',
    },
    {
      question: 'Phân biệt giữa "Xác thực đăng nhập bằng Passkey" và "Xác thực giao dịch bằng Smart OTP (Dynamic Linking)". Vì sao ngân hàng vẫn cần bước xác thực riêng cho giao dịch chuyển tiền lớn dù đã đăng nhập bằng FaceID?',
      answer:
        'Đăng nhập bằng Passkey chỉ chứng minh *ai là người mở phiên làm việc lúc đầu*. Trong quá trình giao dịch, nếu thiết bị dính mã độc hoặc phiên bị can thiệp giữa chừng (**Man-in-the-Browser / Session Hijacking**), kẻ gian có thể âm thầm sửa số tài khoản nhận tiền hay số tiền chuyển. **Dynamic Linking** (Smart OTP ngân hàng hoặc chuẩn WebAuthn Secure Payment Confirmation — SPC) buộc khóa mật mã ký trực tiếp lên **tóm tắt nội dung giao dịch** `(số_tiền, tài_khoản_nhận, mã_giao_dịch)` sau khi hiển thị rõ cho người dùng duyệt — đảm bảo kẻ tấn công không thể tráo đổi nội dung chuyển khoản sau khi đã ký.',
    },
  ],
  deliverable: {
    title: 'Thiết kế lộ trình nâng cấp bảo mật xác thực cho Ví điện tử từ SMS OTP lên Passkey + Smart OTP',
    brief: 'Ví điện tử của bạn có 2 triệu người dùng, hiện chỉ dùng "SĐT + Mật khẩu + SMS OTP", đang tốn 3 tỷ đồng/năm tiền cước SMS và thường xuyên bị khách kêu mất tiền do trang web Phishing giả mạo. Hãy viết tài liệu kiến trúc đề xuất nâng cấp gồm: (1) Kiến trúc đăng nhập mới bằng Passkey (WebAuthn) cho cả Mobile App & Web kèm lộ trình xử lý thiết bị đời cũ; (2) Cơ chế ký xác nhận giao dịch giá trị lớn (Dynamic Linking) tuân thủ chuẩn ngân hàng Việt Nam; (3) Quy trình khôi phục tài khoản khi khách mất điện thoại mà không tạo lỗ hổng Downgrade Attack; (4) Kế hoạch giám sát và ứng phó sự cố.',
    rubric: [
      '30% Thiết kế đúng luồng Passkey (WebAuthn) với Challenge ngẫu nhiên 1 lần lưu Redis + xác minh đủ `origin`, `rpIdHash`, `UV`, `signCount` + phương án dự phòng an toàn (TOTP/Smart OTP) cho máy cũ',
      '25% Tách rõ bước Đăng nhập (Passkey) và bước Duyệt giao dịch lớn (Dynamic Linking gắn số tiền + STK nhận + eKYC sinh trắc học đối chiếu CCCD gắn chip cho giao dịch > 10 triệu)',
      '25% Quy trình khôi phục chặt chẽ khi mất máy (Synced Passkeys, 8–10 Backup Recovery Codes lưu hash, eKYC NFC CCCD + Liveness + 24h cooling-off, chặn Downgrade Attack về SMS)',
      '20% Có chỉ số vận hành & cảnh báo bảo mật (tỷ lệ giảm cước SMS, cảnh báo bất thường `signCount`, Rate Limit OTP theo `userId`, kế hoạch Rollout từng nhóm người dùng)',
    ],
    sampleSolution: '1) Kiến trúc Đăng nhập Passkey + Progressive Rollout:\n- Triển khai WebAuthn/FIDO2 qua thư viện chuẩn (`@simplewebauthn/server` ở Backend; AuthenticationServices trên iOS, Credential Manager trên Android). Server tạo `challenge` 32 byte lưu Redis TTL 120s dùng 1 lần rồi xóa ngay; lưu `(credential_id, public_key, sign_count, transports)` trong DB; xác minh chặt `origin`, `rpIdHash`, cờ `UV`.\n- Lộ trình Rollout: Giai đoạn 1 bật cho nhân viên nội bộ & 10% khách hàng mới; tự động mời bật Passkey ngay sau lần đăng nhập thành công trên thiết bị hỗ trợ. Thiết bị đời cũ chưa có Passkey chuyển sang Smart OTP/TOTP trong App → cắt giảm ~80% cước SMS và chặn Phishing web giả.\n\n2) Xác nhận giao dịch lớn (Dynamic Linking + QĐ 2345):\n- Mỗi lệnh chuyển tiền tạo chuỗi băm giao dịch `(tx_id, amount, to_account, nonce)`. App hiển thị rõ tên người nhận + số tiền và yêu cầu ký bằng Smart OTP gắn giao dịch (khóa riêng trong Secure Enclave/Keystore + PIN giao dịch).\n- Giao dịch > 10 triệu VNĐ/lần hoặc tổng > 20 triệu VNĐ/ngày bắt buộc bổ sung xác thực khuôn mặt sống (Liveness Detection) đối chiếu dữ liệu gốc từ chip NFC CCCD đã lưu lúc eKYC.\n\n3) Khôi phục khi mất máy & Chặn Downgrade Attack:\n- Hỗ trợ Synced Passkeys (iCloud/Google Password Manager) và cho đăng ký tối đa 3 thiết bị tin cậy kèm 8 Recovery Codes dùng 1 lần (lưu SHA-256 trong DB).\n- Tắt hoàn toàn nút fallback sang SMS OTP đối với tài khoản đã bật Passkey/Smart OTP. Nếu khách mất sạch thiết bị: bắt buộc làm lại eKYC quét NFC CCCD + so khớp khuôn mặt sống và áp dụng chính sách đóng băng hạn mức rút tiền lớn trong 24 giờ (cooling-off) kèm email/push cảnh báo.\n\n4) Vận hành & Cảnh báo (Observability):\n- Rate Limit endpoint OTP theo `user_id` (sai 5 lần khóa 15 phút), lưu Redis chống Replay 90s.\n- Bật cảnh báo SOC ngay khi phát hiện WebAuthn `signCount` không tăng (nghi vấn khóa bị nhân bản) hoặc tăng đột biến tỷ lệ xác thực thất bại trên cùng 1 tài khoản.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trong endpoint xác minh mã OTP 6 chữ số (`POST /verify-otp`), tại sao việc đặt Rate Limit theo từng tài khoản lại quan trọng hơn việc chỉ đặt Rate Limit theo địa chỉ IP? Và cần thêm cơ chế gì để chống Replay Attack?',
      expectedPoints: 'Mã OTP 6 số chỉ có đúng `10⁶ = 1.000.000` tổ hợp. Nếu chỉ Rate Limit theo IP, kẻ tấn công dùng mạng botnet 10.000 IP (mỗi IP thử 50 lần) sẽ vét cạn trúng mã trong vài giây! Vì vậy BẮT BUỘC giới hạn theo chính `user_id` / mã OTP (sai tối đa 3–5 lần là hủy mã ngay và khóa giãn cách). Để chống Replay Attack trên TOTP, cần lưu `(user_id, matched_time_step)` vào Redis với TTL 90 giây bằng lệnh nguyên tử (`SET NX EX`) để mỗi mã chỉ được xác minh thành công ĐÚNG 1 LẦN.',
    },
    {
      role: 'Security Lead',
      question: 'Nhiều chuyên gia lo ngại **Synced Passkeys** (Apple iCloud / Google tự đồng bộ Private Key của Passkey lên Cloud để dùng chung giữa iPhone và MacBook) sẽ kém an toàn hơn khóa cứng YubiKey. Bạn giải quyết bài toán cân bằng này ra sao trong hệ thống doanh nghiệp?',
      expectedPoints: 'Synced Passkeys được mã hóa đầu-cuối (E2EE) bằng khóa khôi phục thiết bị (Apple/Google không đọc được), giúp giải quyết triệt để nỗi lo "mất máy mất nick" để 99% người dùng phổ thông chịu dùng Passkey — an toàn vượt trội so với mật khẩu + SMS! Còn đối với nhóm **tài khoản siêu đặc quyền** (Root Admin AWS, kỹ sư deploy Production, Giám đốc tài chính duyệt lệnh lớn), hệ thống áp dụng phân tầng chính sách WebAuthn (**Attestation / AAGUID Policy**) bắt buộc dùng **Device-bound Passkey hoặc khóa cứng FIDO2 (YubiKey)** không cho đồng bộ lên Cloud.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Lúc cao điểm Flash Sale 0h00 (hoặc sáng ngày trả lương ngân hàng), lượng yêu cầu đăng nhập tăng gấp 20 lần khiến cổng gửi SMS của nhà mạng bị nghẽn và Redis lưu `challenge` WebAuthn chạm ngưỡng bộ nhớ. Bạn thiết kế hệ thống xác thực thế nào để không sập toàn bộ trải nghiệm đăng nhập?',
      expectedPoints: 'Thứ nhất, chuyển lưu lượng chính sang **Passkey và TOTP/Smart OTP** giúp 90%+ người dùng không phụ thuộc nhà mạng SMS (loại bỏ hoàn toàn cổ chai bên thứ 3 và độ trễ 10–60 giây của SMS). Thứ hai, với SMS dự phòng bắt buộc dùng **Multi-vendor Failover** (tự động chuyển nhà cung cấp SMS B khi tỷ lệ giao thành công của nhà cung cấp A giảm dưới ngưỡng) kèm Circuit Breaker. Thứ ba, tách riêng **Redis Cluster cho Auth Challenge** với TTL ngắn (120s), kích thước payload nhỏ (< 200 byte/challenge) và chính sách `maxmemory` + giám sát độ trễ P99 để tránh OOM khi bị bot flood yêu cầu tạo Challenge (áp dụng Rate Limit/CAPTCHA ngay tại endpoint `/login-options`).',
    },
  ],
};
