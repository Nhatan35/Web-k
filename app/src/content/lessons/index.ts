import type { Lesson } from '../../types';
import { m0_01_setup } from './m0-01-setup';
import { m0_02_devtools_network } from './m0-02-devtools-network';
import { m0_03_js_node } from './m0-03-js-node';
import { m0_04_git_docker } from './m0-04-git-docker';
import { m1_01_internet_packets } from './m1-01-internet-packets';
import { m1_02_ip_subnet_nat } from './m1-02-ip-subnet-nat';
import { m1_03_port_socket } from './m1-03-port-socket';
import { m1_04_tcp_udp } from './m1-04-tcp-udp';
import { m1_05_dns } from './m1-05-dns';
import { m1_06_request_journey } from './m1-06-request-journey';
import { m2_01_http_anatomy } from './m2-01-http-anatomy';
import { m2_02_methods } from './m2-02-methods';
import { m2_03_status_codes } from './m2-03-status-codes';
import { m2_04_headers } from './m2-04-headers';
import { m2_05_cookies_session } from './m2-05-cookies-session';
import { m2_06_https_tls } from './m2-06-https-tls';
import { m2_07_http_versions } from './m2-07-http-versions';
import { m2_08_url_encoding } from './m2-08-url-encoding';
import { m2_09_range_requests } from './m2-09-range-requests';
import { m3_01_rendering } from './m3-01-rendering';
import { m3_02_fetch_ajax } from './m3-02-fetch-ajax';
import { m3_03_cors } from './m3-03-cors';
import { m3_04_browser_cache } from './m3-04-browser-cache';
import { m3_05_client_storage } from './m3-05-client-storage';
import { m3_06_csr_ssr_ssg } from './m3-06-csr-ssr-ssg';
import { m3_07_service_worker } from './m3-07-service-worker';
import { m4_01_rest } from './m4-01-rest';
import { m4_02_api_design } from './m4-02-api-design';
import { m4_03_graphql } from './m4-03-graphql';
import { m4_04_grpc } from './m4-04-grpc';
import { m4_05_webhooks } from './m4-05-webhooks';
import { m4_06_data_formats } from './m4-06-data-formats';
import { m4_07_presigned_upload } from './m4-07-presigned-upload';
import { m5_01_polling } from './m5-01-polling';
import { m5_02_sse } from './m5-02-sse';
import { m5_03_websocket } from './m5-03-websocket';
import { m5_04_webrtc } from './m5-04-webrtc';
import { m5_05_mobile_flaky } from './m5-05-mobile-flaky';
import { m5_06_choose_realtime } from './m5-06-choose-realtime';
import { m6_01_authn_authz } from './m6-01-authn-authz';
import { m6_02_jwt } from './m6-02-jwt';
import { m6_03_oauth_oidc } from './m6-03-oauth-oidc';
import { m6_04_mfa_passkey } from './m6-04-mfa-passkey';
import { m6_05_rbac } from './m6-05-rbac';
import { m7_01_proxy } from './m7-01-proxy';
import { m7_02_lb } from './m7-02-lb';
import { m7_03_cdn } from './m7-03-cdn';
import { m7_04_api_gateway } from './m7-04-api-gateway';
import { m7_05_redis_cache } from './m7-05-redis-cache';
import { m7_06_deploy_vps } from './m7-06-deploy-vps';
import { m8_01_microservices } from './m8-01-microservices';
import { m8_02_message_queue } from './m8-02-message-queue';
import { m8_03_pubsub } from './m8-03-pubsub';
import { m8_04_email } from './m8-04-email';
import { m8_05_saga } from './m8-05-saga';
import { m9_01_latency_math } from './m9-01-latency-math';
import { m9_02_retry_idempotency } from './m9-02-retry-idempotency';
import { m9_03_rate_limit } from './m9-03-rate-limit';
import { m9_04_payload_opt } from './m9-04-payload-opt';
import { m9_05_observability } from './m9-05-observability';
import { m10_01_xss } from './m10-01-xss';
import { m10_02_csrf } from './m10-02-csrf';
import { m10_03_sqli } from './m10-03-sqli';
import { m10_04_sec_headers } from './m10-04-sec-headers';
import { m10_05_phishing } from './m10-05-phishing';
import { m11_01_chat } from './m11-01-chat';
import { m11_02_payment } from './m11-02-payment';
import { m11_03_ride_hailing } from './m11-03-ride-hailing';
import { m11_04_video_stream } from './m11-04-video-stream';

export const LESSONS: Lesson[] = [
  m0_01_setup,
  m0_02_devtools_network,
  m0_03_js_node,
  m0_04_git_docker,
  m1_01_internet_packets,
  m1_02_ip_subnet_nat,
  m1_03_port_socket,
  m1_04_tcp_udp,
  m1_05_dns,
  m1_06_request_journey,
  m2_01_http_anatomy,
  m2_02_methods,
  m2_03_status_codes,
  m2_04_headers,
  m2_05_cookies_session,
  m2_06_https_tls,
  m2_07_http_versions,
  m2_08_url_encoding,
  m2_09_range_requests,
  m3_01_rendering,
  m3_02_fetch_ajax,
  m3_03_cors,
  m3_04_browser_cache,
  m3_05_client_storage,
  m3_06_csr_ssr_ssg,
  m3_07_service_worker,
  m4_01_rest,
  m4_02_api_design,
  m4_03_graphql,
  m4_04_grpc,
  m4_05_webhooks,
  m4_06_data_formats,
  m4_07_presigned_upload,
  m5_01_polling,
  m5_02_sse,
  m5_03_websocket,
  m5_04_webrtc,
  m5_05_mobile_flaky,
  m5_06_choose_realtime,
  m6_01_authn_authz,
  m6_02_jwt,
  m6_03_oauth_oidc,
  m6_04_mfa_passkey,
  m6_05_rbac,
  m7_01_proxy,
  m7_02_lb,
  m7_03_cdn,
  m7_04_api_gateway,
  m7_05_redis_cache,
  m7_06_deploy_vps,
  m8_01_microservices,
  m8_02_message_queue,
  m8_03_pubsub,
  m8_04_email,
  m8_05_saga,
  m9_01_latency_math,
  m9_02_retry_idempotency,
  m9_03_rate_limit,
  m9_04_payload_opt,
  m9_05_observability,
  m10_01_xss,
  m10_02_csrf,
  m10_03_sqli,
  m10_04_sec_headers,
  m10_05_phishing,
  m11_01_chat,
  m11_02_payment,
  m11_03_ride_hailing,
  m11_04_video_stream,
];

export const LESSON_BY_SLUG: Record<string, Lesson> = Object.fromEntries(
  LESSONS.map((l) => [l.slug, l])
);
