# DRM4 — 고등학생의 하루 일상 경험 조사

> **Daily Reconstruction Method (DRM)** 기반 하루 일과 경험 설문 도구  
> 일상재구성법을 활용하여 고등학생의 일과 중 활동과 정서를 파악합니다.

🔗 **Live Survey**: [https://edu-data.github.io/DRM4/](https://edu-data.github.io/DRM4/)

---

## 📋 개요

이 프로젝트는 Kahneman 등(2004)의 **일상재구성법(DRM)**을 기반으로, 고등학생의 하루 일과 중 경험한 **활동**, **맥락(시간·장소·동반자)**, **정서(긍정·부정·의미)**를 체계적으로 수집하는 웹 기반 설문 도구입니다.

### 주요 특징

| 기능 | 설명 |
|------|------|
| 📝 **활동 기록** | 긍정/부정 활동 각 2~5개, 시간·장소·동반자·활동내용·이유 기록 |
| 🎯 **8항목 정서 척도** | 즐거운, 행복한, 편안한, 짜증나는, 부정적인, 무기력한, 의미, 보람 (7점 리커트) |
| 🃏 **가로 페이지네이션** | 활동 카드 1개씩 표시, 이전/다음 네비게이션으로 인지 부하 감소 |
| 🎨 **정서 색상 블록** | 긍정(초록), 부정(빨강), 의미·보람(노랑) 배경으로 오입력 방지 |
| 📱 **모바일 최적화** | 터치 친화적 리커트 버튼, 반응형 레이아웃 |
| 🔒 **데이터 보호** | 중복 제출 방지, 페이지 이탈 경고, 제출 후 재제출 차단 |

---

## 🏗️ 기술 스택

- **Frontend**: Vanilla HTML/CSS/JS (프레임워크 없음)
- **Backend**: Google Apps Script (GAS)
- **Database**: Google Sheets
- **Hosting**: GitHub Pages
- **Design**: Glassmorphism 다크 테마, Noto Sans KR 폰트

---

## 📂 프로젝트 구조

```
DRM4/
├── index.html              # 메인 SPA
├── css/
│   └── style.css           # 전체 스타일시트
├── js/
│   ├── config.js           # GAS URL 설정
│   └── app.js              # 설문 로직 (v3)
├── gas/
│   └── Code.gs             # Google Apps Script 백엔드
├── docs/
│   ├── implementation_plan.md
│   └── survey_guide.html   # 조사 안내문
└── README.md
```

---

## 🚀 배포 방법

### 1. GitHub Pages (프론트엔드)
이 저장소의 Settings → Pages → Source를 `main` 브랜치로 설정하면 자동 배포됩니다.

### 2. Google Apps Script (백엔드)
1. [Google Apps Script](https://script.google.com)에서 새 프로젝트 생성
2. `gas/Code.gs` 내용을 복사·붙여넣기
3. **배포** → **새 배포** → **웹 앱** 선택
4. 배포 URL을 `js/config.js`의 `GAS_URL`에 설정

### 3. Google Sheets
- 시트 ID: `js/config.js`의 `SHEET_ID` 참조
- 시트 탭: `Responses` (응답 데이터), `Activities` (활동 데이터)

---

## 📊 데이터 구조

### Responses 탭
| 필드 | 설명 |
|------|------|
| timestamp | 제출 시각 |
| phoneNumber | 응답자 식별 |
| gender, schoolLocation, schoolType | 배경 정보 |
| careerDecision | 진로 결정 여부 |

### Activities 탭
| 필드 | 설명 |
|------|------|
| type | positive / negative |
| activityNum | 활동 순서 (1~5) |
| time, companion, location | 맥락 정보 |
| activity, reason | 서술 응답 |
| emo_joyful ~ emo_rewarding | 8개 정서 척도 (1~7) |

---

## 📝 설문 흐름

```
1. 안내문 + 핸드폰 번호 입력
   ↓
2. 긍정 활동 기록 (2~5개, 카드 1개씩 표시)
   ↓
3. 부정 활동 기록 (2~5개, 카드 1개씩 표시)
   ↓
4. 배경조사 (성별·소재지·학교유형·진로) 또는 스킵
   ↓
5. 제출 완료
```

---

## 🔖 버전 이력

| 버전 | 주요 변경 |
|------|-----------|
| **v3** (현재) | 가로 페이지네이션, 정서 색상 블록, 리커트 양 끝 라벨 |
| **v2** | 10가지 감사 수정 (beforeunload, 삭제 보호, 과목 필수, XSS 방지 등) |
| **v1** | DRM2 기반 초기 버전 (UX 개선, 접근성, 제출 안정성) |

---

## 📄 라이선스

© 2026 국가교육위원회 정책연구팀. 연구 목적으로 제작되었습니다.
