# AgentBuilder AS-IS 화면 캡처

- **대상**: http://dev03.didim365.co:29000/
- **일시**: 2026-07-13
- **저장 위치**: `docs/asis/images/`
- **총 장수**: 74장 (PNG)

일부 API 호출 시 서버 오류 토스트(`오류 발생`)가 노출된 캡처가 포함되어 있습니다.

## 화면 구성 요약

| 영역 | 주요 경로/컴포넌트 | 대표 이미지 |
|------|-------------------|-------------|
| 로그인 | `/login` | `01_login.png` |
| 에이전트 목록 | `/agent` (AGT0001M) | `05_AGT0001M_agent_list.png` |
| 에이전트 만들기 | 슬라이드 AGT0001P | `09_AGT0001P_agent_create_slide.png` |
| 에이전트 설정 | 슬라이드 AGT0002P | `28_AGT0002P_agent_info_or_settings_slide.png` |
| 채팅 | `/chat` (CHT0001M) | `14_CHT0001M_chat.png` |
| 알림 | `/notifications` (NTF0001M) | `08_NTF0001M_notifications.png` |
| 관리자 대시보드 | `/dashboard` (MNG0001M) | `43_MNG0001M_dashboard_clean.png` |
| MCP/API 관리 | `/mcpApiManagement` (MNG0002M) | `44_MNG0002M_mcp_api.png`, `58_MNG0002_API_tab.png` |
| 멤버/그룹/에이전트 관리 | `/agentManagement` (MNG0003M) | `63`~`72` |

## 파일 목록 (번호순)

분류 상세는 `_index.json` 참고.

### 로그인
- `01_login.png` ~ `03_login_filled.png`
- `22_login_password_change_slide_attempt.png`, `57_login_forgot_retry.png`

### 사용자 — 에이전트/채팅
- 목록·필터: `04`~`07`, `23`~`27`
- 생성/설정 슬라이드·섹션: `09`~`11`, `28`~`39`
- 채팅·사이드바·알림: `08`, `12`~`16`, `40`~`42`, `74`

### 관리자 콘솔
- 대시보드: `17`~`18`, `43`, `51`
- MCP/API (+행 메뉴/수정): `44`~`45`, `49`, `58`~`62`
- 멤버/그룹/에이전트/공통코드 (+추가·수정 팝업): `46`~`48`, `50`, `52`~`56`, `63`~`73`

## 재캡처

```bash
node scripts/capture-asis.mjs
node scripts/capture-asis-extra.mjs
```
