/**
 * 누락 화면 보완 캡처 (팝업/슬라이드/관리자 하위)
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = 'http://dev03.didim365.co:29000';
const OUT = path.resolve('docs/asis/images');
const ID = 'master@didim365.com';
const PW = '1234';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) =>
  String(s)
    .normalize('NFKC')
    .replace(/[\/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '_')
    .slice(0, 90) || 'screen';

// continue numbering from existing
const existing = fs
  .readdirSync(OUT)
  .filter((f) => /^\d+_/.test(f))
  .map((f) => parseInt(f.slice(0, 2), 10));
let n = existing.length ? Math.max(...existing) : 0;
const log = [];

async function shot(page, name, fullPage = true) {
  n += 1;
  const file = `${String(n).padStart(2, '0')}_${slug(name)}.png`;
  await page.screenshot({ path: path.join(OUT, file), fullPage });
  log.push({ file, url: page.url(), name });
  console.log('SAVED', file);
}

async function closeError(page) {
  for (let i = 0; i < 5; i++) {
    const err = page.locator('text=오류 발생').first();
    if (!(await err.isVisible().catch(() => false))) break;
    // click X in the error card
    const card = page.locator('div').filter({ hasText: '오류 발생' }).filter({ hasText: 'unexpected' }).first();
    const closeBtn = card.locator('button').first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click({ force: true }).catch(() => {});
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await sleep(400);
  }
  // also dismiss any remaining toast
  await page.evaluate(() => {
    document.querySelectorAll('div').forEach((d) => {
      if (d.textContent?.includes('오류 발생') && d.textContent?.includes('unexpected')) {
        const btn = d.querySelector('button');
        if (btn) btn.click();
      }
    });
  }).catch(() => {});
  await sleep(300);
}

async function closeOverlays(page) {
  await closeError(page);
  await page.keyboard.press('Escape').catch(() => {});
  await sleep(200);
  for (const t of ['닫기', '취소', '변경하지 않고 로그인']) {
    const b = page.getByRole('button', { name: t }).first();
    if (await b.isVisible().catch(() => false)) {
      await b.click({ force: true }).catch(() => {});
      await sleep(300);
    }
  }
}

async function login(page, admin = false) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await sleep(600);
  // clear session if redirected
  if (!page.url().includes('/login')) {
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
    await sleep(600);
  }
  await page.locator('#username').fill(ID);
  await page.locator('#password').fill(PW);
  if (admin) {
    await page.getByRole('button', { name: /관리자 콘솔 접근/ }).click();
  } else {
    await page.getByRole('button', { name: /DidimAgentBuilder 시작하기/ }).click();
  }
  await sleep(2500);
  await closeError(page);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    locale: 'ko-KR',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);

  // ---------- 1) 비밀번호 변경 슬라이드 ----------
  console.log('=== password change slide ===');
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await sleep(500);
  await page.locator('a:has-text("비밀번호를 잊으셨나요?")').click();
  await sleep(1000);
  // wait for slide content
  const pwTitle = page.getByText('비밀번호 변경').first();
  if (await pwTitle.isVisible().catch(() => false)) {
    await shot(page, 'login_password_change_slide');
  } else {
    // force open via store if link didn't work - click again
    await page.getByText('비밀번호를 잊으셨나요?').click();
    await sleep(1200);
    await shot(page, 'login_password_change_slide_attempt');
  }
  await closeOverlays(page);

  // ---------- 2) 사용자: 에이전트 정보/설정 슬라이드 ----------
  console.log('=== agent info / settings slides ===');
  await login(page, false);
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
  await sleep(1500);
  await closeError(page);

  // 필터 탭 각각
  for (const tab of ['모두 공개', '그룹 공개', '내가 제작', '초안', '전체']) {
    const t = page.locator('button, [role="tab"]').filter({ hasText: new RegExp(`^${tab}$`) }).first();
    if (await t.isVisible().catch(() => false)) {
      await t.click();
      await sleep(800);
      await closeError(page);
      await shot(page, `AGT0001M_tab_${tab}`);
    }
  }

  // 연필(설정) 버튼으로 agent-info / settings
  // 카드의 Pencil 버튼: class "setting"
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
  await sleep(1200);
  await closeError(page);

  const pencil = page.locator('button.setting').first();
  if (await pencil.isVisible().catch(() => false)) {
    await pencil.click({ force: true });
    await sleep(1500);
    await closeError(page);
    await shot(page, 'AGT0002P_agent_info_or_settings_slide');

    // 슬라이드 내부 섹션/탭
    for (const sec of [
      '도구 선택',
      '공유 및 권한',
      '스케줄 설정',
      '자동 실행 설정',
      '에이전트 테스트',
      '에이전트 배포',
      '접근 권한',
      '권한 미리보기',
      'MCP',
      'RAG',
    ]) {
      const el = page.getByText(sec).first();
      if (await el.isVisible().catch(() => false)) {
        await el.scrollIntoViewIfNeeded().catch(() => {});
        await el.click().catch(() => {});
        await sleep(700);
        await shot(page, `AGT0002P_section_${sec}`);
      }
    }

    // 모달 유발 버튼
    for (const btnName of ['입력정보 적용', '배포', '삭제', '아이콘', '그룹']) {
      const b = page.getByRole('button', { name: new RegExp(btnName) }).first();
      if (await b.isVisible().catch(() => false)) {
        await b.click().catch(() => {});
        await sleep(800);
        const modal = page.locator('[role="dialog"], .fixed').filter({ hasText: /입력중|삭제|확인|선택/ }).first();
        if (await modal.isVisible().catch(() => false) || await page.getByText('입력중인 내용이 있어요').isVisible().catch(() => false)) {
          await shot(page, `AGT0002P_modal_${btnName}`);
          await page.getByRole('button', { name: /취소|닫기|확인/ }).first().click().catch(() => {});
          await sleep(400);
        }
      }
    }
    await closeOverlays(page);
  } else {
    console.log('No pencil button; try card click');
    // 카드 본체 클릭 → agent-info-slide
    const card = page.locator('[class*="cursor-pointer"]').filter({ hasText: '올라운더 AI' }).first();
    if (await card.isVisible().catch(() => false)) {
      await card.click({ force: true });
      await sleep(1500);
      await closeError(page);
      await shot(page, 'AGT0002P_agent_info_via_card');
      await closeOverlays(page);
    }
  }

  // 채팅에서 에이전트 설정
  await page.goto(BASE + '/chat', { waitUntil: 'networkidle' });
  await sleep(1200);
  await closeError(page);
  // 사이드바에서 채팅 선택
  const hist = page.getByText('한마디로 시작된 대화').first();
  if (await hist.isVisible().catch(() => false)) {
    await hist.click();
    await sleep(1200);
    await closeError(page);
    await shot(page, 'CHT0001M_chat_with_history');
  }
  const settingsBtn = page.getByRole('button', { name: /에이전트 설정/ });
  if (await settingsBtn.isVisible().catch(() => false)) {
    await settingsBtn.click();
    await sleep(1200);
    await closeError(page);
    await shot(page, 'AGT0002P_agent_settings_from_chat');
    await closeOverlays(page);
  }

  // 새 채팅하기
  const newChat = page.getByRole('button', { name: /새 채팅하기/ });
  if (await newChat.isVisible().catch(() => false)) {
    await newChat.click();
    await sleep(1000);
    await shot(page, 'chat_new_chat');
  }

  // 프로필 메뉴
  const profile = page.locator('header button, button').filter({ has: page.locator('img, svg') }).last();
  // try user avatar top-right
  await page.locator('button').nth(-1).click().catch(() => {});
  await sleep(500);
  // better: click near top-right avatar by evaluating
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')];
    const avatar = buttons.find((b) => b.querySelector('img') || /profile|avatar|user/i.test(b.className));
    if (avatar) avatar.click();
  });
  await sleep(700);
  await shot(page, 'user_profile_menu_attempt', false);
  await page.keyboard.press('Escape').catch(() => {});

  // 알림 벨
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')];
    const bell = buttons.find((b) => b.innerHTML.includes('bell') || b.querySelector('svg') && b.getBoundingClientRect().right > window.innerWidth - 120);
    // click second-to-last header-ish
  });
  // click notification by looking for lucide bell path near top
  const bellBtns = page.locator('header button, [class*="header"] button, nav button');
  const bc = await bellBtns.count();
  for (let i = 0; i < Math.min(bc, 8); i++) {
    await bellBtns.nth(i).click().catch(() => {});
    await sleep(400);
    if (await page.getByText('읽지 않은 알림').isVisible().catch(() => false) ||
        await page.getByText('모든 알림 보기').isVisible().catch(() => false)) {
      await shot(page, 'notification_dropdown');
      break;
    }
  }

  // ---------- 3) 관리자 콘솔 전체 ----------
  console.log('=== admin screens ===');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await login(page, true);
  await closeError(page);
  await shot(page, 'MNG0001M_dashboard_clean');

  // MCP/API - click text in sidebar
  const mcpNav = page.getByText('MCP/API', { exact: true }).first();
  await mcpNav.click({ force: true });
  await sleep(1500);
  await closeError(page);
  console.log('URL after MCP click', page.url());
  await shot(page, 'MNG0002M_mcp_api');

  // 등록 등 버튼
  for (const name of ['등록', '추가', '신규', '연결 테스트']) {
    const btns = page.getByRole('button', { name: new RegExp(`^${name}|${name}`) });
    const c = await btns.count();
    for (let i = 0; i < Math.min(c, 3); i++) {
      const b = btns.nth(i);
      if (!(await b.isVisible().catch(() => false))) continue;
      await b.click({ force: true });
      await sleep(1000);
      await shot(page, `MNG0002_popup_${name}_${i}`);
      await closeOverlays(page);
      await sleep(400);
    }
  }

  // 그리드 행
  const rows = page.locator('.ag-center-cols-container .ag-row, .ag-row');
  if ((await rows.count()) > 0) {
    await rows.first().dblclick();
    await sleep(1000);
    await shot(page, 'MNG0002_row_edit_popup');
    await closeOverlays(page);
  }

  // 관리 (멤버&그룹)
  const mngNav = page.getByText('관리', { exact: true }).first();
  await mngNav.click({ force: true });
  await sleep(1500);
  await closeError(page);
  console.log('URL after 관리 click', page.url());
  await shot(page, 'MNG0003M_member_group_agent');

  // 탭들
  for (const tab of ['멤버', '그룹', '에이전트', '공통코드', '멤버/그룹/에이전트']) {
    const t = page.getByText(tab, { exact: true }).first();
    if (await t.isVisible().catch(() => false)) {
      await t.click({ force: true });
      await sleep(900);
      await closeError(page);
      await shot(page, `MNG0003_view_${tab}`);
    }
  }

  // 등록/수정 팝업들
  const addButtons = page.getByRole('button', { name: /등록|추가|생성|신규|수정/ });
  const ac = await addButtons.count();
  console.log('admin add buttons', ac);
  for (let i = 0; i < Math.min(ac, 8); i++) {
    const b = addButtons.nth(i);
    if (!(await b.isVisible().catch(() => false))) continue;
    const label = ((await b.innerText().catch(() => '')) || `btn${i}`).trim().slice(0, 20);
    await b.click({ force: true });
    await sleep(1000);
    await shot(page, `MNG0003_popup_${slug(label)}_${i}`);
    await closeOverlays(page);
    await sleep(300);
  }

  // 직접 URL로도 한 번 더
  for (const [pathName, label] of [
    ['/mcpApiManagement', 'direct_mcpApiManagement'],
    ['/agentManagement', 'direct_agentManagement'],
    ['/dashboard', 'direct_dashboard'],
  ]) {
    await page.goto(BASE + pathName, { waitUntil: 'networkidle' });
    await sleep(1500);
    await closeError(page);
    await shot(page, label);
  }

  // agentManagement 내부 팝업 코드별 시도 - 툴바 아이콘
  await page.goto(BASE + '/agentManagement', { waitUntil: 'networkidle' });
  await sleep(1500);
  await closeError(page);

  // 모든 보이는 버튼 텍스트 덤프
  const adminBtns = await page.evaluate(() =>
    [...document.querySelectorAll('button, [role="button"], a')]
      .map((el) => (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '))
      .filter((t) => t && t.length < 40)
  );
  fs.writeFileSync(path.join(OUT, '_admin_buttons.json'), JSON.stringify(adminBtns, null, 2));
  console.log('admin buttons sample', adminBtns.slice(0, 40));

  // 클릭 가능한 주요 액션
  for (const t of [...new Set(adminBtns)].filter((x) =>
    /등록|추가|수정|삭제|조회|검색|멤버|그룹|에이전트|코드|저장|취소|업로드|다운로드|엑셀/.test(x)
  ).slice(0, 20)) {
    try {
      const el = page.getByText(t, { exact: true }).first();
      if (!(await el.isVisible().catch(() => false))) continue;
      await el.click({ force: true, timeout: 3000 });
      await sleep(900);
      // if dialog/slide appeared
      const open = await page.locator('[role="dialog"]').isVisible().catch(() => false)
        || await page.getByText('저장').first().isVisible().catch(() => false)
        || await page.getByRole('button', { name: /저장|취소|닫기/ }).first().isVisible().catch(() => false);
      await shot(page, `MNG0003_action_${t}`);
      await closeOverlays(page);
    } catch {}
  }

  fs.writeFileSync(
    path.join(OUT, '_manifest_extra.json'),
    JSON.stringify({ from: existing.length ? Math.max(...existing) + 1 : 1, to: n, log }, null, 2)
  );
  console.log('DONE extra total now', n);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
