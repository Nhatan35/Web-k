import type { Lesson } from '../../types';

export const AVAILABLE_SLUGS = [
  'm0-01-setup',
  'm0-02-devtools-network',
  'm0-03-js-node',
  'm0-04-git-docker',
  'm1-01-internet-packets',
  'm1-02-ip-subnet-nat',
  'm1-03-port-socket',
  'm1-04-tcp-udp',
  'm1-05-dns',
  'm1-06-request-journey',
  'm2-01-http-anatomy',
  'm2-02-methods',
  'm2-03-status-codes',
  'm2-04-headers',
  'm2-05-cookies-session',
  'm2-06-https-tls',
  'm2-07-http-versions',
  'm2-08-url-encoding',
  'm2-09-range-requests',
  'm3-01-rendering',
  'm3-02-fetch-ajax',
  'm3-03-cors',
  'm3-04-browser-cache',
  'm3-05-client-storage',
  'm3-06-csr-ssr-ssg',
  'm3-07-service-worker',
  'm4-01-rest',
  'm4-02-api-design',
  'm4-03-graphql',
  'm4-04-grpc',
  'm4-05-webhooks',
  'm4-06-data-formats',
  'm4-07-presigned-upload',
  'm5-01-polling',
  'm5-02-sse',
  'm5-03-websocket',
  'm5-04-webrtc',
  'm5-05-mobile-flaky',
  'm5-06-choose-realtime',
  'm6-01-authn-authz',
  'm6-02-jwt',
  'm6-03-oauth-oidc',
  'm6-04-mfa-passkey',
  'm6-05-rbac',
  'm7-01-proxy',
  'm7-02-lb',
  'm7-03-cdn',
  'm7-04-api-gateway',
  'm7-05-redis-cache',
  'm7-06-deploy-vps',
  'm8-01-microservices',
  'm8-02-message-queue',
  'm8-03-pubsub',
  'm8-04-email',
  'm8-05-saga',
  'm9-01-latency-math',
  'm9-02-retry-idempotency',
  'm9-03-rate-limit',
  'm9-04-payload-opt',
  'm9-05-observability',
  'm10-01-xss',
  'm10-02-csrf',
  'm10-03-sqli',
  'm10-04-sec-headers',
  'm10-05-phishing',
  'm11-01-chat',
  'm11-02-payment',
  'm11-03-ride-hailing',
  'm11-04-video-stream',
] as const;

export type AvailableSlug = (typeof AVAILABLE_SLUGS)[number];

const LOADERS: Record<AvailableSlug, () => Promise<Lesson>> = {
  'm0-01-setup': () => import('./m0-01-setup').then((m) => m.m0_01_setup),
  'm0-02-devtools-network': () =>
    import('./m0-02-devtools-network').then((m) => m.m0_02_devtools_network),
  'm0-03-js-node': () => import('./m0-03-js-node').then((m) => m.m0_03_js_node),
  'm0-04-git-docker': () => import('./m0-04-git-docker').then((m) => m.m0_04_git_docker),
  'm1-01-internet-packets': () =>
    import('./m1-01-internet-packets').then((m) => m.m1_01_internet_packets),
  'm1-02-ip-subnet-nat': () =>
    import('./m1-02-ip-subnet-nat').then((m) => m.m1_02_ip_subnet_nat),
  'm1-03-port-socket': () =>
    import('./m1-03-port-socket').then((m) => m.m1_03_port_socket),
  'm1-04-tcp-udp': () => import('./m1-04-tcp-udp').then((m) => m.m1_04_tcp_udp),
  'm1-05-dns': () => import('./m1-05-dns').then((m) => m.m1_05_dns),
  'm1-06-request-journey': () =>
    import('./m1-06-request-journey').then((m) => m.m1_06_request_journey),
  'm2-01-http-anatomy': () =>
    import('./m2-01-http-anatomy').then((m) => m.m2_01_http_anatomy),
  'm2-02-methods': () => import('./m2-02-methods').then((m) => m.m2_02_methods),
  'm2-03-status-codes': () =>
    import('./m2-03-status-codes').then((m) => m.m2_03_status_codes),
  'm2-04-headers': () => import('./m2-04-headers').then((m) => m.m2_04_headers),
  'm2-05-cookies-session': () =>
    import('./m2-05-cookies-session').then((m) => m.m2_05_cookies_session),
  'm2-06-https-tls': () => import('./m2-06-https-tls').then((m) => m.m2_06_https_tls),
  'm2-07-http-versions': () =>
    import('./m2-07-http-versions').then((m) => m.m2_07_http_versions),
  'm2-08-url-encoding': () =>
    import('./m2-08-url-encoding').then((m) => m.m2_08_url_encoding),
  'm2-09-range-requests': () =>
    import('./m2-09-range-requests').then((m) => m.m2_09_range_requests),
  'm3-01-rendering': () => import('./m3-01-rendering').then((m) => m.m3_01_rendering),
  'm3-02-fetch-ajax': () => import('./m3-02-fetch-ajax').then((m) => m.m3_02_fetch_ajax),
  'm3-03-cors': () => import('./m3-03-cors').then((m) => m.m3_03_cors),
  'm3-04-browser-cache': () =>
    import('./m3-04-browser-cache').then((m) => m.m3_04_browser_cache),
  'm3-05-client-storage': () =>
    import('./m3-05-client-storage').then((m) => m.m3_05_client_storage),
  'm3-06-csr-ssr-ssg': () => import('./m3-06-csr-ssr-ssg').then((m) => m.m3_06_csr_ssr_ssg),
  'm3-07-service-worker': () =>
    import('./m3-07-service-worker').then((m) => m.m3_07_service_worker),
  'm4-01-rest': () => import('./m4-01-rest').then((m) => m.m4_01_rest),
  'm4-02-api-design': () => import('./m4-02-api-design').then((m) => m.m4_02_api_design),
  'm4-03-graphql': () => import('./m4-03-graphql').then((m) => m.m4_03_graphql),
  'm4-04-grpc': () => import('./m4-04-grpc').then((m) => m.m4_04_grpc),
  'm4-05-webhooks': () => import('./m4-05-webhooks').then((m) => m.m4_05_webhooks),
  'm4-06-data-formats': () =>
    import('./m4-06-data-formats').then((m) => m.m4_06_data_formats),
  'm4-07-presigned-upload': () =>
    import('./m4-07-presigned-upload').then((m) => m.m4_07_presigned_upload),
  'm5-01-polling': () => import('./m5-01-polling').then((m) => m.m5_01_polling),
  'm5-02-sse': () => import('./m5-02-sse').then((m) => m.m5_02_sse),
  'm5-03-websocket': () => import('./m5-03-websocket').then((m) => m.m5_03_websocket),
  'm5-04-webrtc': () => import('./m5-04-webrtc').then((m) => m.m5_04_webrtc),
  'm5-05-mobile-flaky': () =>
    import('./m5-05-mobile-flaky').then((m) => m.m5_05_mobile_flaky),
  'm5-06-choose-realtime': () =>
    import('./m5-06-choose-realtime').then((m) => m.m5_06_choose_realtime),
  'm6-01-authn-authz': () => import('./m6-01-authn-authz').then((m) => m.m6_01_authn_authz),
  'm6-02-jwt': () => import('./m6-02-jwt').then((m) => m.m6_02_jwt),
  'm6-03-oauth-oidc': () => import('./m6-03-oauth-oidc').then((m) => m.m6_03_oauth_oidc),
  'm6-04-mfa-passkey': () => import('./m6-04-mfa-passkey').then((m) => m.m6_04_mfa_passkey),
  'm6-05-rbac': () => import('./m6-05-rbac').then((m) => m.m6_05_rbac),
  'm7-01-proxy': () => import('./m7-01-proxy').then((m) => m.m7_01_proxy),
  'm7-02-lb': () => import('./m7-02-lb').then((m) => m.m7_02_lb),
  'm7-03-cdn': () => import('./m7-03-cdn').then((m) => m.m7_03_cdn),
  'm7-04-api-gateway': () => import('./m7-04-api-gateway').then((m) => m.m7_04_api_gateway),
  'm7-05-redis-cache': () => import('./m7-05-redis-cache').then((m) => m.m7_05_redis_cache),
  'm7-06-deploy-vps': () => import('./m7-06-deploy-vps').then((m) => m.m7_06_deploy_vps),
  'm8-01-microservices': () =>
    import('./m8-01-microservices').then((m) => m.m8_01_microservices),
  'm8-02-message-queue': () =>
    import('./m8-02-message-queue').then((m) => m.m8_02_message_queue),
  'm8-03-pubsub': () => import('./m8-03-pubsub').then((m) => m.m8_03_pubsub),
  'm8-04-email': () => import('./m8-04-email').then((m) => m.m8_04_email),
  'm8-05-saga': () => import('./m8-05-saga').then((m) => m.m8_05_saga),
  'm9-01-latency-math': () =>
    import('./m9-01-latency-math').then((m) => m.m9_01_latency_math),
  'm9-02-retry-idempotency': () =>
    import('./m9-02-retry-idempotency').then((m) => m.m9_02_retry_idempotency),
  'm9-03-rate-limit': () => import('./m9-03-rate-limit').then((m) => m.m9_03_rate_limit),
  'm9-04-payload-opt': () => import('./m9-04-payload-opt').then((m) => m.m9_04_payload_opt),
  'm9-05-observability': () =>
    import('./m9-05-observability').then((m) => m.m9_05_observability),
  'm10-01-xss': () => import('./m10-01-xss').then((m) => m.m10_01_xss),
  'm10-02-csrf': () => import('./m10-02-csrf').then((m) => m.m10_02_csrf),
  'm10-03-sqli': () => import('./m10-03-sqli').then((m) => m.m10_03_sqli),
  'm10-04-sec-headers': () =>
    import('./m10-04-sec-headers').then((m) => m.m10_04_sec_headers),
  'm10-05-phishing': () => import('./m10-05-phishing').then((m) => m.m10_05_phishing),
  'm11-01-chat': () => import('./m11-01-chat').then((m) => m.m11_01_chat),
  'm11-02-payment': () => import('./m11-02-payment').then((m) => m.m11_02_payment),
  'm11-03-ride-hailing': () =>
    import('./m11-03-ride-hailing').then((m) => m.m11_03_ride_hailing),
  'm11-04-video-stream': () =>
    import('./m11-04-video-stream').then((m) => m.m11_04_video_stream),
};

const cache = new Map<string, Lesson>();

export function isAvailableSlug(slug: string): slug is AvailableSlug {
  return slug in LOADERS;
}

export async function loadLesson(slug: string): Promise<Lesson> {
  const safeSlug: AvailableSlug = isAvailableSlug(slug) ? slug : AVAILABLE_SLUGS[0];
  const hit = cache.get(safeSlug);
  if (hit) return hit;
  const loaded = await LOADERS[safeSlug]();
  cache.set(safeSlug, loaded);
  return loaded;
}
