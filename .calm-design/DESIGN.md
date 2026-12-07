# Design System: 테스트 실행 결과

> LANGUAGE=ko · VARIANCE=4 · MOTION=2 · DENSITY=6 · Mode B · 시안 단계

## 1. Visual Theme & Atmosphere
첨부 화면의 녹색과 한국어 콘텐츠를 유지하는 차분한 작업 화면이다. 성공 여부를 먼저 파악하고 필요한 테스트만 상세하게 읽는다. 목록·상세 분리형을 추천하고, 기존 읽기 흐름을 유지하는 접이식 안을 비교한다.

## 2. Color Palette & Roles
| 역할 | 밝은 테마 | 어두운 테마 |
|---|---|---|
| 배경 | #F7F8F6 | #171D1A |
| 작업 면 | #FFFFFF | #202823 |
| 본문 | #26352D | #E8EEE9 |
| 보조 | #5F6F65 | #A7B6AC |
| 구분선 | #DCE3DC | #3B4940 |
| 강조·성공 | #28614D | #91C9AB |
| 오류 | #A83838 | #F1A3A3 |
light-dark()로 호스트 테마를 따른다. 성공은 체크 아이콘과 텍스트를 병기한다.

## 3. Typography Rules
Pretendard, system-ui, sans-serif를 사용한다. 본문 14px, 보조 12px, 제목 22px. 본문 행간 1.65, word-break: keep-all, 긴 URL에 overflow-wrap: anywhere를 적용한다. 숫자와 시각은 고정폭 숫자로 정렬한다.

## 4. Component Stylings
버튼: Default 중립 테두리·주요 액션 녹색, Hover 옅은 배경, Focus 2px 링, Active 눌림 색, Disabled 투명도 감소, Loading 실행 중 문구와 비활성화.
입력: Default 상단 라벨과 테두리, Hover 테두리 강조, Focus 링, Active 편집 상태, Disabled 배경 구분, Loading 재실행 중 수정 불가.
테스트 행: Default 체크·ID·이름, Hover 옅은 면, Focus 링, Active 선택 색, Disabled 실행 중 선택 제한, Loading 상태 라벨 변경. 상태 배지는 비대화형이다.

## 5. Layout Principles
실행 상태·대상 주소·실행 시각·소요 시간·코드 버전을 상단에서 읽는다. 다섯 개의 큰 카드는 한 줄의 건수 요약으로 압축한다. 추천안은 왼쪽 목록과 오른쪽 상세, 비교안은 테스트별 접이식 목록이다. 재실행 설정은 하단에서 펼친다. 최대 너비는 1200px이다.

## 6. Depth & Elevation
불투명한 작업 면과 얇은 구분선으로 계층을 만든다. 중첩 카드와 반복 그림자, 떠 있는 버튼은 쓰지 않는다. 미리보기 바깥은 투명하게 두고 고정 헤더 없이 콘텐츠의 자연스러운 높이를 따른다.

## 7. Motion & Interaction
선택하면 상세 결과가 바뀐다. 예상 결과·단계·코드를 확인할 수 있고 재실행 설정은 펼칠 수 있다. 재실행은 시안 시뮬레이션임을 명시한다. 빈 상태·실패·실행 중도 디자인 조정으로 확인한다. opacity 전환만 사용하며 reduced-motion을 지원한다.

## 8. Responsive Behavior
680px 미만에서는 목록·상세를 세로로 배치한다. 320px에서도 폼은 한 열로 줄바꿈하고 주소는 화면 안에 들어온다. 조작 영역은 44px 이상이며 기본 button/details/input, 가시적 라벨, 포커스 표시, aria-live를 사용한다.

## 9. Anti-Patterns
첨부에 없는 실행 시간·단계 로그·코드를 실제 실행 기록처럼 표시하지 않는다. 시뮬레이션을 실제 재실행처럼 보이게 하지 않는다. 동일한 성공 문구를 모든 열에서 반복하지 않는다. 이번 단계에서는 실제 제품 화면의 소스 수정과 커밋·푸시를 수행하지 않는다.
