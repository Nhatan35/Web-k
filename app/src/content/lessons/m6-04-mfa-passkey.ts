import type { Lesson } from '../../types';

export const m6_04_mfa_passkey: Lesson = {
  slug: 'm6-04-mfa-passkey',
  module: 6,
  order: 4,
  code: '6.4',
  title: 'MFA, OTP & Passkey (WebAuthn)',
  subtitle: 'Nắm vững 3 yếu tố xác thực, so sánh SMS OTP vs TOTP (Google Authenticator) vs Smart OTP ngân hàng, và hiểu kỳ tích Passkey/WebAuthn chống Phishing 100% nhờ khóa bất đối xứng gắn chặt tên miền.',
  minutes: 17,
  level: 'intermediate',
  outcomes: [
    'Phân biệt 3 yếu tố xác thực (Knowledge — thứ bạn biết, Possession — thứ bạn có, Inherence — chính bản thân bạn)',
    'Hiểu cách hoạt động của TOTP (RFC 6238 — 6 chữ số xoay mỗi 30 giây ngay cả khi offline) và điểm yếu chí mạng của SMS OTP',
    'Giải thích vì sao Smart OTP ngân hàng gắn chặt với từng giao dịch (Dynamic Linking) an toàn hơn SMS OTP thông thường',
    'Mô tả chính xác luồng đăng ký & đăng nhập bằng Passkey / WebAuthn (FIDO2) và lý do nó miễn nhiễm 100% trước trang web lừa đảo Phishing',
  ],
  nodes: [
    { id: 'user', kind: 'phone', label: 'Thiết bị của An', sublabel: 'FaceID / Secure Enclave', x: 130, y: 230 },
    { id: 'attacker', kind: 'attacker', label: 'Web Phishing giả', sublabel: 'vcb-digibank-vn.xyz', x: 465, y: 95 },
    { id: 'server', kind: 'server', label: 'Ngân hàng thật', sublabel: 'vcbdigibank.vn', x: 465, y: 345 },
    { id: 'db', kind: 'db', label: 'Auth Store', sublabel: 'Public Key / TOTP Seed', x: 840, y: 230 },
  ],
  edges: [
    { from: 'user', to: 'attacker', label: 'Dụ nhập OTP / Pass', dashed: true },
    { from: 'attacker', to: 'server', label: 'Chuyển tiếp (AiTM)', dashed: true },
    { from: 'user', to: 'server', label: 'WebAuthn (Origin thật)' },
    { from: 'server', to: 'db', label: 'Lưu Public Key' },
  ],
  steps: [
    {
      title: 'Vấn đề: Chỉ dùng mật khẩu rất dễ bị lộ — nhưng ngay cả SMS OTP vẫn bị Phishing lừa được!',
      shortTitle: 'Bẫy Phishing',
      phase: 'problem',
      body: 'Kẻ lừa đảo dựng trang web giả `vcb-digibank-vn.xyz` y hệt ngân hàng thật. Nạn nhân lỡ nhập mật khẩu + mã **SMS OTP / TOTP 6 số** vào trang giả → trang giả lập tức chuyển tiếp mã đó sang ngân hàng thật (tấn công **Adversary-in-the-Middle**) và rút sạch tiền trong 30 giây!',
      visibleNodes: ['user', 'attacker', 'server'],
      highlight: ['attacker'],
      packets: [
        { from: 'user', to: 'attacker', type: 'error', label: 'Nhập Pass + SMS OTP 482910' },
        { from: 'attacker', to: 'server', type: 'error', label: 'Chuyển tiếp ngay lập tức → Chiếm phiên!' },
      ],
      metrics: { 'SMS OTP': 'Dễ bị Phishing & SIM Swap', 'TOTP 6 số': 'Vẫn bị lừa nhập trang giả' },
    },
    {
      title: 'TOTP (Google Authenticator): Mã 6 số chạy OFFLINE không phụ thuộc nhà mạng',
      shortTitle: 'TOTP Offline',
      phase: 'setup',
      body: 'Khi quét mã QR bật 2FA, Server và điện thoại cùng chia sẻ 1 khóa bí mật (`Secret Seed`). Cứ mỗi 30 giây, cả hai bên độc lập tính `HMAC-SHA1(Secret, floor(Time / 30))` → ra cùng 1 dãy **6 chữ số** khớp nhau hoàn toàn mà không cần sóng di động hay tốn cước SMS!',
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'db'],
      packets: [
        { from: 'server', to: 'user', type: 'event', label: 'Mã QR chứa Secret Seed (chỉ 1 lần)' },
        { from: 'user', to: 'server', type: 'request', label: 'Gửi 6 số TOTP (đổi mỗi 30s)' },
      ],
      metrics: { 'Chống SIM Swap': '100% (không qua SMS)', 'Hoạt động': 'Offline hoàn toàn' },
    },
    {
      title: 'Đột phá: Passkey (WebAuthn / FIDO2) — Đăng ký cặp khóa bất đối xứng trên phần cứng!',
      shortTitle: 'Tạo Passkey',
      phase: 'solution',
      body: 'Khi bật Passkey cho `vcbdigibank.vn`, chip bảo mật (Secure Enclave / TPM) trên điện thoại tự sinh 1 cặp **Private Key** (nằm chết trong máy, không bao giờ gửi đi!) và **Public Key** (gửi lên lưu trong DB ngân hàng), **gắn cứng chặt với đúng tên miền `vcbdigibank.vn`**!',
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server', 'db'],
      packets: [
        { from: 'server', to: 'user', type: 'request', label: 'Challenge ngẫu nhiên (cho vcbdigibank.vn)' },
        { from: 'user', to: 'server', type: 'response', label: 'Gửi Public Key (Private Key giữ kín trên máy!)' },
        { from: 'server', to: 'db', type: 'event', label: 'Lưu Public Key của An' },
      ],
      metrics: { 'Private Key': 'Không bao giờ rời thiết bị', 'Lộ DB ngân hàng?': 'Hacker chỉ lấy được Public Key vô dụng!' },
    },
    {
      title: 'Đăng nhập Passkey trên trang THẬT: Quét FaceID / Vân tay → Ký Challenge!',
      shortTitle: 'Ký Challenge',
      phase: 'solution',
      body: 'Lần sau đăng nhập `vcbdigibank.vn`, Server gửi 1 chuỗi **Challenge ngẫu nhiên mới** (chống phát lại). An chạm Vân tay/FaceID để mở khóa Private Key trên máy → chip ký lên `(Challenge + Origin: vcbdigibank.vn)` → Server dùng Public Key kiểm tra khớp → vào ngay trong 1 giây!',
      visibleNodes: ['user', 'server', 'db'],
      highlight: ['user', 'server'],
      packets: [
        { from: 'server', to: 'user', type: 'request', label: 'Challenge: 9f8a2c... (dùng 1 lần)' },
        { from: 'user', to: 'server', type: 'response', label: 'Chữ ký số(Challenge + vcbdigibank.vn)' },
        { from: 'server', to: 'user', type: 'response', label: '200 OK (Khớp Public Key!)' },
      ],
      metrics: { 'Không cần gõ': '0 mật khẩu, 0 mã 6 số', 'Trải nghiệm': '1 chạm FaceID / TouchID' },
    },
    {
      title: 'Kỳ tích chống Phishing 100%: Trình duyệt TỪ CHỐI ký trên trang giả mạo!',
      shortTitle: 'Chống Phishing',
      phase: 'solution',
      body: 'Dù An bị lừa bấm vào trang giả giống hệt 100% mang tên `vcb-digibank-vn.xyz`, trình duyệt và hệ điều hành tự đối chiếu tên miền (Origin): **`vcb-digibank-vn.xyz !== vcbdigibank.vn`** → **KHÔNG TÌM THẤY PASSKEY KHỚP** và từ chối ký! Con người có thể bị lừa mắt, nhưng mật mã WebAuthn thì KHÔNG BAO GIỜ!',
      callouts: [
        {
          kind: 'good',
          title: 'Phishing-Resistant MFA thực thụ',
          text: 'Đây là lý do Google, Apple, Microsoft và các ngân hàng toàn cầu đang chuyển dịch mạnh sang **Passkey (WebAuthn)** để khai tử mật khẩu và SMS OTP!',
        },
      ],
      visibleNodes: ['user', 'attacker', 'server'],
      highlight: ['user', 'attacker'],
      packets: [
        { from: 'attacker', to: 'user', type: 'request', label: 'Yêu cầu Passkey từ vcb-digibank-vn.xyz' },
        { from: 'user', to: 'attacker', type: 'error', label: 'Sai Origin! Từ chối ký 100%!' },
      ],
      metrics: { 'Chống Phishing': '100% (Origin-bound)', 'Lộ mật khẩu': 'Không có mật khẩu để lộ!' },
    },
    {
      title: 'Tóm tắt: Thang bậc bảo mật xác thực từ thấp đến tối thượng',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Mật khẩu đơn < Mật khẩu + **SMS OTP** < Mật khẩu + **TOTP** (Google Authenticator) < **Smart OTP** (ký gắn giao dịch) < **Passkey / WebAuthn** (chống Phishing 100%, không lo lộ DB). Luôn cung cấp **Recovery Codes** khi triển khai MFA!',
      visibleNodes: ['user', 'server', 'db'],
      packets: [
        { from: 'user', to: 'server', type: 'response', label: 'Passkey / WebAuthn — Chuẩn tương lai' },
      ],
      metrics: { 'Chuẩn mạnh nhất': 'FIDO2 / WebAuthn (Passkey)' },
    },
  ],
  theory: {
    intro:
      'Mật khẩu đơn lẻ đã thất bại trước nạn rò rỉ dữ liệu hàng loạt và lừa đảo Phishing tinh vi. Xác thực đa yếu tố (**MFA — Multi-Factor Authentication**) và thế hệ mới **Passkey (WebAuthn)** đang thiết lập chuẩn mực bảo vệ danh tính hiện đại.',
    beginnerAnalogy: {
      headline: 'SMS OTP giống "Nhờ bưu tá đưa mã mở két", còn Passkey giống "Chiếc chìa khóa đúc bằng chip chỉ tra vừa duy nhất ổ khóa đúng ngôi nhà thật"!',
      story:
        '- **3 yếu tố xác thực (MFA):** Giống mở két sắt ngân hàng đòi hỏi ít nhất 2 trong 3 thứ khác loại: (1) **Thứ bạn biết** (mã số mật khẩu), (2) **Thứ bạn đang cầm** (điện thoại/khóa cứng), (3) **Chính cơ thể bạn** (vân tay/khuôn mặt). Nếu chỉ hỏi 2 mật khẩu thì vẫn chỉ là 1 yếu tố!\n- **SMS OTP & TOTP:** Bạn đọc to dãy 6 số để mở cửa. Nếu kẻ gian xây một ngôi nhà giả giống hệt ngân hàng rồi lừa bạn đọc 6 số đó ra, chúng vẫn cầm 6 số ấy chạy sang ngân hàng thật mở cửa được!\n- **Passkey (WebAuthn):** Điện thoại của bạn tự kiểm tra **số nhà gốc (Tên miền HTTPS)** bằng mật mã trước khi rút chìa khóa ra. Đứng trước ngôi nhà giả `vcb-digibank-vn.xyz`, chiếc chìa khóa nhận ra sai số nhà lập tức **đóng băng không chịu tra vào ổ** — dù bạn có đang vội hay mất cảnh giác cỡ nào cũng không thể bị lừa mất tài khoản!',
      mapping: [
        { realLife: 'Thứ bạn biết / Thứ bạn cầm / Cơ thể bạn', techConcept: '3 yếu tố MFA (Knowledge / Possession / Inherence)', meaning: 'MFA thật sự phải kết hợp ít nhất 2 nhóm yếu tố KHÁC NHAU.' },
        { realLife: 'Đồng hồ bí mật tự nhảy 6 số mỗi 30 giây không cần mạng', techConcept: 'TOTP (RFC 6238 — Google Authenticator)', meaning: 'An toàn hơn SMS (chống SIM Swap), nhưng vẫn bị lừa bởi trang Phishing chuyển tiếp.' },
        { realLife: 'Mã ký gắn chặt với đúng số tiền & số tài khoản nhận', techConcept: 'Smart OTP / Transaction Signing', meaning: 'Ngăn hacker sửa số tài khoản nhận tiền giữa chừng (chuẩn ngân hàng Việt Nam).' },
        { realLife: 'Chìa khóa chip tự kiểm tra đúng tên miền thật mới mở', techConcept: 'Passkey / WebAuthn (FIDO2)', meaning: 'Khóa bất đối xứng gắn cứng Origin — chống Phishing 100% và miễn nhiễm lộ DB!' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 4 phương thức xác thực mạnh phổ biến tại Việt Nam',
        paragraphs: ['Hiểu rõ ưu, nhược điểm của từng phương thức giúp bạn thiết kế bảo mật vừa an toàn vừa phù hợp người dùng:'],
        table: {
          headers: ['Phương thức', 'Chống lộ mật khẩu?', 'Chống SIM Swap?', 'Chống Phishing (Web giả)?', 'Ghi chú thực tế'],
          rows: [
            ['**SMS OTP**', 'Có', '**KHÔNG** (dễ bị chiếm SIM / sóng BTS giả / lộ SMS)', '**KHÔNG**', 'Tốn cước tin nhắn; chỉ nên giữ làm phương án phụ hoặc bước chuyển tiếp'],
            ['**TOTP App** (Google/Microsoft Auth)', 'Có', '**CÓ** (chạy offline trên máy)', '**KHÔNG** (nạn nhân vẫn có thể gõ 6 số vào web giả)', 'Miễn phí, phổ biến, dễ triển khai bằng chuẩn RFC 6238'],
            ['**Smart OTP Ngân hàng**', 'Có', '**CÓ** (gắn định danh thiết bị)', '**Khá cao** (gắn với chi tiết giao dịch trên App thật)', 'Bắt buộc theo Thông tư NHNN Việt Nam cho giao dịch giá trị cao'],
            ['**Passkey (WebAuthn / FIDO2)**', '**CÓ (Không dùng mật khẩu!)**', '**CÓ**', '**CÓ — 100% (Origin-bound Crypto)**', 'Trải nghiệm 1 chạm FaceID/Vân tay, đồng bộ qua iCloud/Google Password Manager'],
          ],
        },
      },
      {
        heading: 'Cơ chế thuật toán TOTP (RFC 6238) chỉ trong 4 dòng logic',
        paragraphs: [
          'Nhiều người ngạc nhiên không hiểu tại sao ứng dụng Google Authenticator bật Chế độ Máy bay (tắt sạch Wi-Fi/4G) mà vẫn tạo ra đúng 6 số trùng khớp với Server Google. Bí mật nằm ở **đồng hồ Unix Timestamp đồng bộ** và hàm băm `HMAC-SHA1`:',
        ],
        code: {
          language: 'text',
          caption: 'Cách TOTP tính 6 chữ số độc lập ở cả điện thoại và Server',
          content: `1) Cả Server và Điện thoại giữ chung 1 Secret Key K (trao đổi 1 lần duy nhất qua mã QR).
2) Tính bước thời gian hiện tại (mỗi bước = 30 giây):
   T = Math.floor(UnixTimeSeconds / 30)
3) Tính HMAC-SHA1(K, T) → cắt lấy 4 byte (Dynamic Truncation) → lấy phần dư modulo 10⁶:
   OTP_6_SO = Truncate(HMAC_SHA1(K, T)) % 1_000_000

* Lưu ý triển khai Server: Luôn chấp nhận cửa sổ sai lệch ±1 bước (T-1, T, T+1) để bù đồng hồ
  điện thoại chạy lệch vài giây, và LƯU LẠI mã đã dùng trong 90s để chống dùng lại (Replay)!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'MFA Fatigue Attack (Tấn công "dội bom" thông báo duyệt đăng nhập)',
        scenario: 'Hệ thống dùng kiểu Push Notification bấm "Chấp nhận / Từ chối" đơn giản (không cần nhập số đối chiếu). Hacker đã có mật khẩu của nhân viên nên bắn liên tiếp 50 thông báo duyệt đăng nhập vào lúc 2 giờ sáng.',
        impact: 'Nạn nhân đang ngái ngủ bấm nhầm nút "Chấp nhận" cho đỡ kêu chuông → hacker vào thẳng hệ thống nội bộ (vụ hack Uber năm 2022 nổi tiếng xảy ra đúng theo kịch bản này!).',
        mitigation: 'Áp dụng **Number Matching** (hiển thị 2 chữ số trên màn hình đăng nhập, bắt người dùng nhập đúng 2 số đó vào app trên điện thoại), giới hạn tần suất gửi Push, hoặc chuyển thẳng sang **Passkey (WebAuthn)**.',
      },
      {
        title: 'Mất điện thoại / Hỏng máy khi bật MFA — Người dùng bị khóa ngoài vĩnh viễn!',
        scenario: 'Hệ thống bật TOTP hoặc Passkey gắn cứng 1 thiết bị nhưng quên cung cấp mã khôi phục (Backup Recovery Codes) hay cơ chế đăng ký thiết bị dự phòng.',
        impact: 'Khách làm rơi điện thoại → mất sạch quyền truy cập tài khoản, tạo ra cơn ác mộng cho bộ phận CSKH (và kẻ lừa đảo thường lợi dụng quy trình "xin gỡ 2FA qua tổng đài" để chiếm tài khoản!).',
        mitigation: 'Khi bật MFA, bắt buộc phát bộ **8–10 Backup Recovery Codes dùng 1 lần** (lưu dạng băm Argon2id/SHA-256 trong DB), cho phép đăng ký nhiều Passkey (điện thoại + laptop + khóa cứng YubiKey) và hỗ trợ Synced Passkeys.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Triển khai xác thực mã TOTP 6 số ở Backend',
        junior: 'Lưu `totp_secret` dạng chữ rõ không mã hóa, không kiểm tra dùng lại mã (cho phép 1 mã 6 số dùng đi dùng lại nhiều lần trong 30 giây) và không Rate Limit endpoint `/verify-otp`.',
        senior: 'Mã hóa `totp_secret` trong DB bằng KMS/AES-GCM, lưu `(user_id, time_step)` đã dùng vào Redis để mỗi mã **chỉ dùng được ĐÚNG 1 LẦN**, và đặt Rate Limit chặt (tối đa 5 lần sai → khóa 15 phút vì mã 6 số chỉ có 1 triệu tổ hợp!).',
      },
      {
        topic: 'Xác thực WebAuthn / Passkey phía Server',
        junior: 'Chỉ kiểm tra trình duyệt trả về có chữ ký là cho đăng nhập mà quên kiểm tra `challenge` khớp phiên vừa phát và quên kiểm tra `origin` / `rpId`.',
        senior: 'Dùng thư viện chuẩn (như `@simplewebauthn/server`), tạo `challenge` ngẫu nhiên sống 2 phút dùng 1 lần trong Redis, xác minh đủ `signature`, `origin`, `rpIdHash`, cờ `UV` (User Verified) và tăng `signCount` để phát hiện khóa bị nhân bản.',
      },
    ],
    myths: [
      {
        myth: 'Dùng Passkey với FaceID/Vân tay nghĩa là khuôn mặt hay dấu vân tay của tôi bị gửi lên lưu trên máy chủ của Google/Ngân hàng!',
        truth:
          'SAI HOÀN TOÀN! Dữ liệu sinh trắc học (FaceID / Vân tay) **KHÔNG BAO GIỜ RỜI KHỎI CHIP BẢO MẬT TRÊN ĐIỆN THOẠI CỦA BẠN**! Sinh trắc học chỉ có tác dụng duy nhất là mở khóa chiếc **Private Key** nằm cục bộ trong điện thoại để ký lên chuỗi Challenge gửi lên Server.',
      },
    ],
    references: [
      { label: 'W3C — Web Authentication (WebAuthn) Specification', url: 'https://www.w3.org/TR/webauthn-2/' },
      { label: 'RFC 6238 — TOTP: Time-Based One-Time Password Algorithm', url: 'https://datatracker.ietf.org/doc/html/rfc6238' },
      { label: 'OWASP Cheat Sheet — Multifactor Authentication', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html' },
    ],
  },
  realWorld: [
    {
      app: 'Vietcombank / Techcombank / MB Bank (Smart OTP & Sinh trắc học QĐ 2345)',
      tag: 'Banking Security VN',
      title: 'Vì sao ngân hàng Việt Nam bỏ dần SMS OTP cho giao dịch lớn để chuyển sang Smart OTP & Căn cước gắn chip?',
      story:
        'Trước làn sóng trạm phát sóng giả (IMSI Catcher / Fake BTS) gửi tin nhắn mạo danh thương hiệu ngân hàng và lừa đảo chiếm đoạt SIM, các ngân hàng Việt Nam đã chuyển sang **Smart OTP tích hợp ngay trong App** (mã hóa gắn chặt với định danh thiết bị + mã PIN riêng + gắn trực tiếp với mã giao dịch cụ thể) và bổ sung xác thực sinh trắc học khuôn mặt đối chiếu dữ liệu CCCD gắn chip cho giao dịch trên 10 triệu đồng. Nhờ đó, dù kẻ gian có đánh cắp được SIM hay dựng web giả, chúng vẫn không thể sinh mã Smart OTP hợp lệ cho một giao dịch chuyển tiền sang tài khoản lạ.',
      takeaway: 'An toàn tài chính hiện đại dịch chuyển mạnh từ kênh viễn thông dễ bị nghe lén (SMS) sang **mật mã gắn thiết bị và gắn nội dung giao dịch**.',
    },
  ],
  lab: {
    summary: 'Tự tay viết thuật toán tạo mã TOTP 6 số chuẩn RFC 6238 chỉ bằng vài dòng Node.js (không cần cài thư viện ngoài) và trải nghiệm thực tế luồng đăng ký Passkey chuẩn WebAuthn.',
    tools: ['Terminal', 'Node.js', 'Trình duyệt hỗ trợ WebAuthn (Chrome/Edge/Safari)'],
    steps: [
      {
        title: 'Tự tính mã TOTP 6 số (giống hệt Google Authenticator) bằng Node.js',
        instruction: 'Chạy lệnh dưới đây để xem HMAC-SHA1 biến đổi Secret Key + đồng hồ hiện tại thành mã 6 số đổi sau mỗi 30 giây:',
        command: 'node -e "const c=require(\'crypto\'); const secret=Buffer.from(\'12345678901234567890\'); const step=Math.floor(Date.now()/1000/30); const buf=Buffer.alloc(8); buf.writeBigInt64BE(BigInt(step)); const hmac=c.createHmac(\'sha1\',secret).update(buf).digest(); const off=hmac[hmac.length-1]&0xf; const code=(((hmac[off]&0x7f)<<24)|(hmac[off+1]<<16)|(hmac[off+2]<<8)|hmac[off+3])%1000000; console.log({step, totp: String(code).padStart(6,\'0\'), expiresInSec: 30-(Math.floor(Date.now()/1000)%30)})"',
        expectedOutput: '{ step: 57..., totp: "482910", expiresInSec: 17 }',
        tip: 'Chạy lại lệnh sau 30 giây để thấy `step` tăng thêm 1 và mã `totp` nhảy sang 6 số mới!',
      },
      {
        title: 'Trải nghiệm thực tế Passkey trên trang chuẩn `webauthn.io`',
        instruction: 'Mở trình duyệt truy cập `https://webauthn.io`, nhập 1 tên bất kỳ rồi bấm **Register** (dùng Windows Hello / TouchID / FaceID), sau đó bấm **Authenticate** và mở Chrome DevTools → tab **Application → WebAuthn** để quan sát Public Key và Challenge trao đổi.',
        expectedOutput: 'Đăng nhập thành công 1 chạm không cần gõ bất kỳ mật khẩu nào!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi triển khai WebAuthn, Server PHẢI sinh một chuỗi `challenge` ngẫu nhiên mới ở MỖI lần đăng nhập thay vì dùng một chuỗi cố định?',
      'Nếu một người dùng bật SMS OTP trên đúng chiếc điện thoại họ đang đăng nhập ngân hàng và cài nhầm app Android độc hại có quyền đọc SMS, SMS OTP có còn bảo vệ được họ không?',
    ],
  },
  quiz: [
    {
      id: 'm6-04-q1',
      kind: 'single',
      prompt: 'Yêu cầu người dùng nhập "Mật khẩu" KÈM "Câu hỏi bí mật (Tên thú cưng đầu tiên)" có được tính là Xác thực đa yếu tố (MFA) thật sự không?',
      options: [
        'Có, vì có tới 2 bước hỏi',
        'KHÔNG! Cả hai đều thuộc cùng 1 yếu tố **"Thứ bạn biết" (Knowledge)**; MFA thật sự phải kết hợp ít nhất 2 yếu tố KHÁC loại (ví dụ: Mật khẩu + Điện thoại/Passkey)',
        'Có, nếu câu hỏi bí mật dài hơn 10 ký tự',
        'Có, nếu gửi qua HTTPS',
      ],
      correctIndex: 1,
      explanation: 'MFA đòi hỏi ≥ 2 nhóm yếu tố khác nhau trong 3 nhóm: Knowledge (biết), Possession (sở hữu), Inherence (sinh trắc học).',
    },
    {
      id: 'm6-04-q2',
      kind: 'single',
      prompt: 'Tại sao Passkey (WebAuthn / FIDO2) lại có khả năng chống tấn công trang web giả mạo (Phishing) hiệu quả gần như 100% so với SMS OTP và TOTP?',
      options: [
        'Vì Passkey dùng mã 12 chữ số thay vì 6 chữ số',
        'Vì trình duyệt và thiết bị tự động ràng buộc khóa mật mã với **đúng tên miền thật (`Origin`)** — trên tên miền giả mạo, thiết bị sẽ không bao giờ chịu ký xác thực',
        'Vì Passkey gửi khuôn mặt người dùng lên Server để AI đối chiếu tên miền',
        'Vì trang Phishing không dùng được HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Tính chất Origin-bound của WebAuthn biến trình duyệt thành người gác cổng mật mã chính xác tuyệt đối, không bị đánh lừa bởi giao diện hay tên miền na ná.',
    },
    {
      id: 'm6-04-q3',
      kind: 'incident',
      context: 'Một nhân viên công ty nhận được tin nhắn SMS báo tài khoản sắp bị khóa kèm đường link `company-login-vn.com`. Anh ấy bấm vào, nhập mật khẩu và nhập luôn 6 chữ số đang hiện trên app Google Authenticator (TOTP). Ngay lập tức hacker chiếm được phiên đăng nhập trên trang thật của công ty!',
      prompt: 'Vì sao Google Authenticator (TOTP) vẫn thất bại trong tình huống này và giải pháp nâng cấp triệt để là gì?',
      options: [
        'Vì đồng hồ Google Authenticator bị chạy sai giờ',
        'Vì TOTP là mã 6 số tĩnh mà nạn nhân có thể bị lừa gõ vào trang trung gian (AiTM Phishing) → cần nâng cấp lên **Passkey / FIDO2 Security Key (WebAuthn)** chống Phishing theo tên miền',
        'Vì cần chuyển ngược về SMS OTP sẽ an toàn hơn',
        'Vì quên đổi mật khẩu mỗi 30 ngày',
      ],
      correctIndex: 1,
      explanation: 'TOTP chống được SIM Swap và lộ mật khẩu thông thường, nhưng KHÔNG chống được Real-time Phishing Proxy (AiTM); chỉ có WebAuthn/FIDO2 mới chặn đứng được AiTM Phishing.',
    },
    {
      id: 'm6-04-q4',
      kind: 'single',
      prompt: 'Khi người dùng quét FaceID / Vân tay để đăng nhập bằng Passkey (WebAuthn), điều gì thực sự được gửi qua mạng lên máy chủ?',
      options: [
        'Ảnh chụp khuôn mặt hoặc mẫu dấu vân tay của người dùng',
        'Khóa bí mật (Private Key) của thiết bị',
        'Chỉ **chữ ký số** tạo ra từ việc dùng Private Key ký lên chuỗi `challenge` ngẫu nhiên của Server (dữ liệu sinh trắc học không bao giờ rời khỏi máy)',
        'Mật khẩu gốc được mã hóa Base64',
      ],
      correctIndex: 2,
      explanation: 'Sinh trắc học chỉ mở khóa Private Key cục bộ trên chip bảo mật; qua mạng chỉ truyền duy nhất chữ ký số xác minh với Public Key trên Server.',
    },
    {
      id: 'm6-04-q5',
      kind: 'single',
      prompt: 'Tại sao ứng dụng TOTP (Google Authenticator) vẫn tạo ra đúng mã 6 chữ số khớp với Server ngay cả khi điện thoại bật Chế độ Máy bay (không có Internet)?',
      options: [
        'Vì điện thoại tự kết nối vệ tinh ngầm',
        'Vì cả điện thoại lẫn Server cùng tính hàm `HMAC` từ chung 1 khóa bí mật (`Secret Seed`) đã trao đổi lúc quét QR và cùng một mốc thời gian hiện tại (chia bước 30 giây)',
        'Vì điện thoại tải sẵn trước 1 tỷ mã OTP khi cài app',
        'Vì Server chấp nhận mọi dãy 6 số khi điện thoại mất mạng',
      ],
      correctIndex: 1,
      explanation: 'TOTP (Time-based One-Time Password) là thuật toán xác định thuần toán học dựa trên `(Secret Key, UnixTime / 30)` nên hoạt động hoàn toàn offline.',
    },
  ],
  interview: [
    {
      question: 'Nếu cơ sở dữ liệu xác thực của công ty bạn (đang dùng 100% Passkey / WebAuthn) bị hacker đánh cắp sạch sẽ, hacker có thể dùng dữ liệu đó để đăng nhập vào tài khoản người dùng không?',
      answer:
        'KHÔNG THỂ! Trong Database WebAuthn, Server **chỉ lưu `Public Key`** (cùng `credentialId` và `signCount`). Không có bất kỳ mật khẩu hay `Private Key` nào trên Server để hacker bẻ khóa ngoại tuyến (khác hẳn mật khẩu dù đã băm Argon2id vẫn có thể bị dò mật khẩu yếu). Thậm chí ngay cả khi lộ toàn bộ DB, tài khoản người dùng vẫn an toàn tuyệt đối vì Private Key nằm gọn trong chip phần cứng của thiết bị khách!',
    },
  ],
  deliverable: {
    title: 'Thiết kế lộ trình nâng cấp bảo mật xác thực cho Ví điện tử từ SMS OTP lên Passkey + Smart OTP',
    brief: `Ví điện tử của bạn hiện chỉ dùng "SĐT + Mật khẩu + SMS OTP", đang tốn 3 tỷ đồng/năm tiền cước SMS và thường xuyên bị khách kêu mất tiền do Phishing web giả. Hãy đề xuất phương án nâng cấp gồm:
1) Kiến trúc đăng nhập mới bằng Passkey (WebAuthn) cho cả Mobile App & Web (xử lý ra sao với máy đời cũ chưa hỗ trợ?)
2) Cơ chế ký xác nhận giao dịch chuyển tiền lớn (Dynamic Linking)
3) Quy trình khôi phục an toàn khi khách làm mất điện thoại.`,
    rubric: [
      '35% Thiết kế đúng luồng Passkey (WebAuthn) với Challenge ngẫu nhiên + kiểm tra `origin`/`rpId`, kèm phương án fallback an toàn (TOTP / Smart OTP) cho thiết bị cũ',
      '35% Tách rõ bước Đăng nhập (Passkey) và bước Duyệt giao dịch giá trị cao (Smart OTP gắn mã giao dịch/số tiền + Sinh trắc học đối chiếu KYC)',
      '30% Có phương án khôi phục tài khoản chặt chẽ (Recovery Codes, đồng bộ Passkey đa thiết bị, định danh eKYC CCCD gắn chip khi mất toàn bộ thiết bị — không tin chỉ riêng SMS)',
    ],
    sampleSolution: `- **1) Đăng nhập Passkey + Progressive Rollout:** Hỗ trợ Passkey (WebAuthn/FIDO2) làm phương thức chính (Server phát \`challenge\` sống 120s qua Redis, lưu \`public_key\` + \`credential_id\`, kiểm tra nghiêm \`origin\` & \`rpId\`). Với thiết bị cũ không có Passkey, khuyến khích kích hoạt **App Smart OTP / TOTP** thay vì gửi SMS mặc định → cắt giảm ~80% cước SMS và chặn đứng Phishing web giả.\n- **2) Xác nhận giao dịch lớn (Dynamic Linking):** Mỗi giao dịch chuyển tiền ≥ 10 triệu sinh một chuỗi tóm tắt giao dịch \`(amount, to_account, nonce)\`; App hiển thị rõ người nhận + số tiền và yêu cầu ký bằng khóa thiết bị (Smart OTP / WebAuthn SPC) + xác thực khuôn mặt eKYC.\n- **3) Khôi phục khi mất máy:** Khuyến khích người dùng đồng bộ Passkey (iCloud Keychain / Google Password Manager) hoặc lưu bộ 8 **Recovery Codes** in giấy; trường hợp mất toàn bộ thiết bị, bắt buộc xác minh eKYC đọc chip NFC CCCD + so khớp khuôn mặt sống (Liveness check) và áp dụng thời gian chờ đóng băng rút tiền lớn (cooling-off period 24h) để chống kẻ gian lừa đảo chiếm tài khoản.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nhiều người lo ngại tính năng **Synced Passkeys** (Apple iCloud / Google tự đồng bộ Private Key của Passkey lên Cloud để dùng chung giữa iPhone và MacBook) sẽ kém an toàn hơn khóa cứng YubiKey. Quan điểm cân bằng của bạn là gì?',
      expectedPoints: 'Synced Passkeys được mã hóa đầu-cuối (E2EE) bằng khóa khôi phục thiết bị của người dùng (Apple/Google không đọc được), giải quyết trọn vẹn nỗi lo "mất điện thoại là mất luôn tài khoản" giúp 99% người dùng phổ thông thực sự chịu dùng Passkey (tốt hơn mật khẩu + SMS gấp nhiều lần!). Còn với **tài khoản siêu đặc quyền** (Root Admin AWS, Giám đốc tài chính ký lệnh trăm tỷ), ta vẫn có thể cấu hình chính sách WebAuthn yêu cầu **Device-bound Passkey / Khóa cứng FIDO2 (YubiKey)** không đồng bộ lên Cloud.',
    },
    {
      role: 'Tech Lead',
      question: 'Trong endpoint xác minh mã OTP 6 chữ số (`POST /verify-otp`), tại sao việc giới hạn số lần nhập sai theo từng tài khoản lại quan trọng hơn chỉ giới hạn theo địa chỉ IP?',
      expectedPoints: 'Mã OTP 6 số chỉ có đúng `10⁶ = 1.000.000` tổ hợp! Nếu chỉ Rate Limit theo IP, kẻ tấn công dùng mạng botnet 10.000 địa chỉ IP (mỗi IP thử 50 lần) sẽ đoán trúng mã 6 số chỉ trong vài giây! Do đó BẮT BUỘC đặt giới hạn **trên chính tài khoản / mã OTP đó** (ví dụ: nhập sai tối đa **3–5 lần** là lập tức hủy mã OTP hiện tại và bắt phát mã mới sau thời gian giãn cách).',
    },
  ],
};
