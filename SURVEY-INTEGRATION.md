# ARGO 설문조사 서버 연동

이 문서는 웹 구현이 사용하는 연동 규격입니다. 웹에는 설문 문항을 먼저 공개합니다. 실제 게임 서버와 클라이언트 연동을 검증한 뒤 `index.html`의 `surveySubmissionsEnabled`를 켜서 제출과 결과 조회를 활성화합니다.

## 설문 제출과 게임 보상

게임에서 해당 플레이어 또는 게스트 설치에 연결된 서버 발급 제출 티켓을 받은 뒤 `https://ss-pworld.vercel.app/#survey?ticket=<URL-encoded-ticket>`를 엽니다. 게스트는 웹 가입이나 Google 연동 없이 참여합니다. 웹 메뉴에서 직접 열면 브라우저에 저장한 게스트 식별자로 제출하며, 게임 보상과는 연결되지 않습니다.

`POST /survey/responses`는 JSON으로 `{surveyId, ticket, answers}` 또는 `{surveyId, guestId, answers}`를 받습니다. `surveyId`는 `argo-feedback-v1`입니다. 서버는 티켓의 서명 또는 서버 발급 기록, 용도, 만료 시간, 참가자 연결을 확인합니다. 응답 저장과 참가자 중복 방지를 한 트랜잭션으로 처리하고, 새 제출은 `{"status":"submitted"}`, 재요청은 `{"status":"already_submitted"}`로 응답합니다. 브라우저 게스트 식별자는 게임 보상 자격의 증명으로 사용하지 않습니다.

객관식 키와 값은 다음과 같습니다.

| 키 | 허용 값 |
| --- | --- |
| `interest`, `progress`, `recommend`, `understanding` | 문자열 `1`부터 `5` |
| `source` | `sns`, `game_ad`, `friend`, `store`, `review`, `other` |
| `play_time` | `1_2`, `2_4`, `4_6`, `6_plus` |
| `similar` | `yes`, `no` |

`source_other`는 `source`가 `other`일 때 필수이며 최대 300자입니다. `similar_title`, `favorite`, `suggestion`은 선택이며 각 최대 2,000자입니다.

게임은 기존 플레이어 또는 게스트 세션으로 제출 완료와 보상 수령 상태를 조회합니다. 보상 수령 요청에서는 서버가 해당 참가자의 완료 여부를 확인하고 한 번만 지급합니다. 게스트가 Google 계정과 연동되면 진행 데이터와 설문 참가·수령 식별자가 연결된 계정으로 이어져야 합니다.

## 개발자 조회

`GET /admin/survey/results?surveyId=argo-feedback-v1&from=YYYY-MM-DD&to=YYYY-MM-DD&timeZone=Asia%2FSeoul`은 기존 관리 API와 동일하게 Google ID 토큰과 개발자 ID를 검증합니다. 선택 기간은 양 끝 날짜를 포함합니다.

응답은 `{total, counts, comments}`입니다. `total`은 누적 제출 수, `counts`는 해당 설문 전체 객관식의 `{질문키: {선택값: 건수}}`, `comments`는 조회 기간에 속하는 `{질문키: [{text, at}]}`입니다. `at`은 UTC 기준 밀리초 타임스탬프입니다. 자유 입력에 해당하는 `source_other` 응답도 포함합니다. 개인 연락처나 계정 식별자는 반환하지 않습니다.

Worker는 웹 출처 `https://ss-pworld.vercel.app`에 대해 CORS를 허용합니다. 관리 요청의 사전 요청에는 `Authorization`, `X-Dev-Id`, `Content-Type`을 허용하고 credentials 설정을 기존 관리 API와 일치시킵니다.
