import crypto from 'node:crypto';

export function sign(secret, timestamp, body) {
  // TODO 1: HMAC-SHA256(secret, `${timestamp}.${body}`) -> hex; trả chuỗi `t=<timestamp>,v1=<hex>`
  throw new Error('TODO 1');
}

export function verifyWebhook({ secret, header, body, now = Math.floor(Date.now() / 1000), toleranceSec = 300 }) {
  // TODO 2: tách header thành t và v1; thiếu/sai định dạng -> { ok:false, reason:'malformed' }
  // TODO 3: |now - t| > toleranceSec -> { ok:false, reason:'stale' } (chống replay)
  // TODO 4: tính lại chữ ký, so sánh bằng crypto.timingSafeEqual (kiểm tra độ dài trước!)
  //         sai -> { ok:false, reason:'bad-signature' }; đúng -> { ok:true }
  throw new Error('TODO 2-4');
}
