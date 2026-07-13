/**
 * AgentBuilder AS-IS 화면 캡처
 * 저장: docs/asis/images/
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = 'http://dev03.didim365.co:29000';
const OUT = path.resolve('docs/asis/images');
const ID = 'master@didim365.com';
const PW = '1234';

fs.mkdirSync(OUT, { recursive: true });
// 이전 캡처/디버그 정리 (png + debug json만)
for (const f of fs.readdirSync(OUT)) {
  if (f.startsWith('_') || f.endsWith('.png') || f.endsWith('.html')) {
    fs.unlinkSync(path.join(OUT, f));
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) =>
  String(s)
    .normalize('NFKC')
    .replace(/[\/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 90) || 'screen';

let n = 0;
const log = [];
async function shot(page, name, { fullPage = true } = {}) {
  n += 1;
  const file = `${String(n).padStart(2, '0')}_${slug(name)}.png`;
  await page.screenshot({ path: path.join(OUT, file), fullPage });
  log.push({ file, url: page.url(), name });
  console.log('SAVED', file, page.url());
  return file;
}

async function dismissError(page) {
  // 서버 오류 토스트/모달 닫기
  const selectors = [
    'button:has-text("확인")',
    'button:has-text("닫기")',
    'button:has-text("복사")',
    '[aria-label="Close"]',
    'button:has-text("×")',
  ];
  for (const s of selectors) {
    const el = page.locator(s).first();
    if (await el.isVisible().catch(() => false)) {
      await el.click({ force: true }).catch(() => {});
      await sleep(200);
    }
  }
  // 오류 배너 자체 클릭으로 닫히는 경우
  const err = page.getByText('오류 발생').first();
  if (await err.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape').catch(() => {});
    await sleep(200);
    // X 아이콘 near error
    await page.locator('body').click({ position: { x: 20, y: 20 } }).catch(() => {});
  }
}

async function closeSlideOrModal(page) {
  await page.keyboard.press('Escape').catch(() => {});
  await sleep(300);
  for (const s of [
    'button:has-text("취소")',
    'button:has-text("닫기")',
    'button:has-text("변경하지 않고 로그인")',
    '[aria-label="Close"]',
    'button:has-text("×")',
  ]) {
    const el = page.locator(s).first();
    if (await el.isVisible().catch(() => false)) {
      await el.click({ force: true }).catch(() => {});
      await sleep(300);
    }
  }
}

async function loginUser(page) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle', timeout: 60000 });
  await sleep(800);
  await shot(page, 'login');

  // 비밀번호 찾기 슬라이드
  const forgot = page.getByText('비밀번호를 잊으셨나요?');
  if (await forgot.isVisible().catch(() => false)) {
    await forgot.click();
    await sleep(800);
    await shot(page, 'login_forgot_password_slide', { fullPage: false });
    await closeSlideOrModal(page);
  }

  await page.locator('#username').fill(ID);
  await page.locator('#password').fill(PW);
  await shot(page, 'login_filled');
  await page.getByRole('button', { name: /DidimAgentBuilder 시작하기/ }).click();
  await page.waitForURL(/\/(agent|chat|dashboard)/, { timeout: 30000 }).catch(() => {});
  await sleep(2000);
  await dismissError(page);
  await shot(page, 'agent_list_home');
}

async function openAdminConsole(page) {
  // 로그아웃아웃 후 관리자 콘솔로 들어가거나, 사이드바/유저메뉴에서 접근
  // 로그인 화면의 관리자 콘솔 접근 사용
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await sleep(500);
  // 이미 세션이 있으면 agent로 리다이렉트될 수 있음 → 세션 클리어
  if (!page.url().includes('/login')) {
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
    await sleep(500);
  }
  await page.locator('#username').fill(ID);
  await page.locator('#password').fill(PW);
  await page.getByRole('button', { name: /관리자 콘솔 접근/ }).click();
  await sleep(2500);
  await dismissError(page);
  await shot(page, 'admin_dashboard_or_landing');
}

async function captureAgentList(page) {
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
  await sleep(1500);
  await dismissError(page);
  await shot(page, 'AGT0001M_agent_list');

  // 필터 탭
  for (const tab of ['전체', '모두 공개', '그룹 공개', '내가 제작', '초안']) {
    const t = page.getByRole('button', { name: tab }).first();
    if (await t.isVisible().catch(() => false)) {
      await t.click();
      await sleep(700);
      await shot(page, `AGT0001M_filter_${tab}`);
    }
  }

  // 정렬
  const sort = page.getByRole('button', { name: /등록순|이름순|최신/ }).first();
  if (await sort.isVisible().catch(() => false)) {
    await sort.click();
    await sleep(500);
    await shot(page, 'AGT0001M_sort_dropdown', { fullPage: false });
    await page.keyboard.press('Escape').catch(() => {});
  }

  // 알림 패널 (헤더 벨)
  const notiBtn = page.locator('button, [role="button"]').filter({ hasText: /^$/ }).first();
  // 사이드바에 알림 텍스트가 보임
  const notiTitle = page.getByText('알림').first();
  if (await notiTitle.isVisible().catch(() => false)) {
    await shot(page, 'notification_panel_sidebar', { fullPage: false });
  }
  const allNoti = page.getByRole('button', { name: /모든 알림 보기/ });
  if (await allNoti.isVisible().catch(() => false)) {
    await allNoti.click();
    await sleep(1200);
    await shot(page, 'NTF0001M_notifications');
  } else {
    await page.goto(BASE + '/notifications', { waitUntil: 'networkidle' });
    await sleep(1000);
    await shot(page, 'NTF0001M_notifications');
  }

  // 에이전트 만들기 슬라이드
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
  await sleep(1000);
  await dismissError(page);
  const createBtn = page.getByRole('button', { name: /에이전트 만들기/ });
  if (await createBtn.isVisible().catch(() => false)) {
    await createBtn.click();
    await sleep(1200);
    await shot(page, 'AGT0001P_agent_create_slide');

    // 아이콘 선택 등 내부 버튼
    const iconBtn = page.getByLabel('아이콘 선택').or(page.getByText('아이콘 선택'));
    if (await iconBtn.first().isVisible().catch(() => false)) {
      await iconBtn.first().click();
      await sleep(800);
      await shot(page, 'AGT0001P_icon_select', { fullPage: false });
      await closeSlideOrModal(page);
    }
    await closeSlideOrModal(page);
  }

  // 에이전트 카드 클릭 → 상세/빌더
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
  await sleep(1200);
  await dismissError(page);
  // 카드 제목들
  const cardNames = [
    '테스트 에이전트',
    '올라운더 AI',
    '이메일 자동발송',
    '사내 문서 도우미',
  ];
  for (const name of cardNames) {
    const card = page.getByText(name, { exact: true }).first();
    if (!(await card.isVisible().catch(() => false))) continue;
    await card.click();
    await sleep(1500);
    await dismissError(page);
    await shot(page, `agent_open_${name}`);

    // 빌더/상세 내부 탭·섹션 캡처
    const sections = [
      '도구 선택',
      '공유 및 권한',
      '스케줄 설정',
      '에이전트 테스트',
      '에이전트 배포',
      '자동 실행 설정',
      '접근 권한 설정',
      '권한 미리보기',
    ];
    for (const sec of sections) {
      const el = page.getByText(sec, { exact: false }).first();
      if (await el.isVisible().catch(() => false)) {
        await el.click().catch(() => {});
        await sleep(700);
        await shot(page, `agent_${name}_${sec}`);
      }
    }

    // 저장/닫기 후 목록으로
    await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
    await sleep(800);
    await dismissError(page);
    break; // 첫 카드만 깊게, 나머지는 열기만
  }

  // 다른 카드 간단히 열기
  for (const name of cardNames.slice(1, 3)) {
    const card = page.getByText(name, { exact: true }).first();
    if (!(await card.isVisible().catch(() => false))) continue;
    await card.click();
    await sleep(1200);
    await shot(page, `agent_open_${name}`);
    await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
    await sleep(600);
  }
}

async function captureChat(page) {
  await page.goto(BASE + '/chat', { waitUntil: 'networkidle' });
  await sleep(1500);
  await dismissError(page);
  await shot(page, 'CHT0001M_chat');

  // 최근 채팅 항목 클릭
  const recent = page.getByText('최근 채팅').first();
  if (await recent.isVisible().catch(() => false)) {
    // 사이드바 첫 채팅 항목
    const items = page.locator('aside, [class*="sidebar"], [class*="side"]').getByText(/일|전|대화|인사|테스트/).first();
    // broader: click first history-like row under 최근 채팅
  }

  // 사이드바에서 채팅 이력 클릭 시도
  const histCandidates = [
    '한마디로 시작된 대화',
    '대화 시작을 알리는 인사',
    '서로에게 건넨 첫 인사',
  ];
  for (const h of histCandidates) {
    const el = page.getByText(h).first();
    if (await el.isVisible().catch(() => false)) {
      await el.click();
      await sleep(1200);
      await shot(page, `chat_history_${h}`);
      break;
    }
  }

  // 홈/에이전트 아이콘
  const home = page.getByLabel('홈으로');
  if (await home.isVisible().catch(() => false)) {
    await home.click();
    await sleep(1000);
    await shot(page, 'nav_home');
  }

  // PDF 저장 등 액션이 보이면
  const pdf = page.getByLabel('메시지를 PDF로 저장');
  if (await pdf.isVisible().catch(() => false)) {
    await shot(page, 'chat_pdf_action_visible', { fullPage: false });
  }

  // 사이드바 접기
  const toggle = page.getByLabel('사이드바 접기/펼치기');
  if (await toggle.isVisible().catch(() => false)) {
    await toggle.click();
    await sleep(600);
    await shot(page, 'sidebar_collapsed');
    await toggle.click();
    await sleep(400);
  }
}

async function captureAdmin(page) {
  await openAdminConsole(page);

  const adminRoutes = [
    ['dashboard', 'MNG0001M_dashboard'],
    ['mcpApiManagement', 'MNG0002M_mcp_api_management'],
    ['agentManagement', 'MNG0003M_agent_management'],
  ];

  // 사이드/하단 네비 aria-label로 이동
  for (const [routeKey, name] of adminRoutes) {
    const labelMap = {
      dashboard: '대시보드',
      mcpApiManagement: 'API 관리',
      agentManagement: '멤버&그룹 관리',
    };
    const label = labelMap[routeKey];
    let nav = page.getByLabel(label);
    if (!(await nav.first().isVisible().catch(() => false))) {
      await page.goto(`${BASE}/${routeKey === 'dashboard' ? 'dashboard' : routeKey}`, {
        waitUntil: 'networkidle',
      });
    } else {
      await nav.first().click();
    }
    await sleep(1500);
    await dismissError(page);
    await shot(page, name);

    // 탭/버튼 캡처
    if (routeKey === 'mcpApiManagement') {
      for (const t of ['등록', '수정', '삭제', '연결 테스트', 'MCP/API', '검색']) {
        const b = page.getByRole('button', { name: new RegExp(t) }).first();
        if (await b.isVisible().catch(() => false)) {
          await b.click();
          await sleep(900);
          await shot(page, `MNG0002_${t}_popup_or_view`);
          await closeSlideOrModal(page);
          await sleep(400);
        }
      }
      // 그리드 행 더블클릭/클릭
      const row = page.locator('.ag-row, tr, [role="row"]').nth(1);
      if (await row.isVisible().catch(() => false)) {
        await row.click();
        await sleep(500);
        await row.dblclick().catch(() => {});
        await sleep(900);
        await shot(page, 'MNG0002_row_detail');
        await closeSlideOrModal(page);
      }
    }

    if (routeKey === 'agentManagement') {
      for (const t of [
        '멤버',
        '그룹',
        '에이전트',
        '등록',
        '수정',
        '삭제',
        '공통코드',
        '사용자명',
        '그룹명',
      ]) {
        const el = page.getByText(t, { exact: true }).first();
        if (await el.isVisible().catch(() => false)) {
          await el.click().catch(() => {});
          await sleep(700);
          await shot(page, `MNG0003_tab_or_action_${t}`);
          // 등록 버튼이면 팝업
          if (['등록', '수정', '삭제'].includes(t)) {
            await closeSlideOrModal(page);
          }
        }
      }
      const addBtns = page.getByRole('button', { name: /등록|추가|생성|신규/ });
      const count = await addBtns.count();
      for (let i = 0; i < Math.min(count, 5); i++) {
        const b = addBtns.nth(i);
        if (!(await b.isVisible().catch(() => false))) continue;
        await b.click();
        await sleep(900);
        await shot(page, `MNG0003_popup_add_${i}`);
        await closeSlideOrModal(page);
        await sleep(300);
      }
    }

    if (routeKey === 'dashboard') {
      // 차트/위젯 영역
      await sleep(500);
    }
  }
}

async function captureUserMenuAndExtras(page) {
  // 사용자 세션으로 복귀
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await page.locator('#username').fill(ID);
  await page.locator('#password').fill(PW);
  await page.getByRole('button', { name: /DidimAgentBuilder 시작하기/ }).click();
  await sleep(2000);
  await dismissError(page);

  // 헤더/프로필 근처 클릭 가능한 요소
  const autoBtn = page.getByRole('button', { name: /^자동$/ });
  if (await autoBtn.isVisible().catch(() => false)) {
    await autoBtn.click();
    await sleep(600);
    await shot(page, 'header_auto_menu', { fullPage: false });
    await page.keyboard.press('Escape').catch(() => {});
  }

  // 에이전트 카드 컨텍스트 메뉴 (⋯)
  const more = page.locator('button').filter({ hasText: /^…$|^更多$|더보기|⋮|⋯/ }).first();
  // lucide more icons - try clicking last icon buttons on a card
  const iconBtns = page.locator('[class*="card"] button, [class*="Card"] button');
  const ic = await iconBtns.count();
  if (ic > 0) {
    await iconBtns.nth(Math.min(ic - 1, 3)).click().catch(() => {});
    await sleep(600);
    await shot(page, 'agent_card_context_menu', { fullPage: false });
    await page.keyboard.press('Escape').catch(() => {});
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    locale: 'ko-KR',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);

  console.log('=== USER LOGIN & AGENT ===');
  await loginUser(page);
  await captureAgentList(page);

  console.log('=== CHAT ===');
  await captureChat(page);

  console.log('=== ADMIN ===');
  await captureAdmin(page);

  console.log('=== EXTRAS ===');
  await captureUserMenuAndExtras(page);

  fs.writeFileSync(path.join(OUT, '_manifest.json'), JSON.stringify({ total: n, log }, null, 2));
  console.log('DONE total=', n);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
