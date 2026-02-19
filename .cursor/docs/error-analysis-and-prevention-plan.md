# 오류 원인 분석 및 예방 계획

## 1. 현재 발생한 오류

### 1.1 `TypeError: Cannot read properties of null (reading 'length')`

**위치**: `app/books/[bookId]/page.tsx` 98~99행

**원인**:
```typescript
const { data: pages = [] } = await supabaseAdmin.from("pages").select(...)
// ...
{ pages.length === 0 ? (  // pages가 null이면 .length 접근 시 오류
```

JavaScript/TypeScript에서 destructuring의 기본값은 **속성이 `undefined`일 때만** 적용됨.
Supabase가 `{ data: null }`을 반환하면 `pages`에 `null`이 할당되고, `= []` 기본값은 적용되지 않음.

**해결**:
```typescript
const { data: rawPages } = await supabaseAdmin...
const pages = rawPages ?? [];
```

또는 사용 시점에:
```typescript
{(pages ?? []).length === 0 ? (
```

---

### 1.2 Supabase 연결 오류

**로그에서 확인된 오류**:
- `getaddrinfo ENOTFOUND vkvxpjmflsqixpolivbz.supabase.co` (DNS 조회 실패)
- `521: Web server is down` (Supabase 호스트 다운)
- `StorageApiError: Internal Server Error` (Storage 업로드 500)

**원인**: 네트워크 불안정, Supabase 프로젝트 일시 중단, 로컬 DNS/방화벽 이슈

**해결**:
- Supabase 대시보드에서 프로젝트 상태 확인
- 네트워크/VPN 환경 점검
- Storage 오류 시 사용자에게 명확한 에러 메시지 표시 (현재 500 반환)

---

### 1.3 OAuth State cookie was missing (Kakao/네이버 로그인)

**원인**: 다른 origin(예: `192.168.0.35`)에서 로그인 시도 시, 로그인 시작과 콜백이 서로 다른 origin에서 일어나면 state cookie가 공유되지 않음.

**해결**: 로그인은 가능한 한 `localhost` 또는 동일 origin에서 진행. NextAuth `allowedOrigins` 또는 `NEXTAUTH_URL`을 실제 접속 URL에 맞게 설정.

---

## 2. 이전 기능 구현 시 발생 가능한 오류 및 대비

### 2.1 DB 마이그레이션 미적용

**상황**: `page_number_end` 컬럼이 없음

**발생 오류**:
- `insert` 시 `column "page_number_end" does not exist`
- `select` 시 동일
- PATCH에서 `page_number_end` update 시 실패

**대비**:
1. 마이그레이션 실행 확인용 헬퍼 또는 진입 시점 검사
2. INSERT/UPDATE 시 `page_number_end`가 없으면 fallback: 해당 컬럼 제외하고 시도 (동적 스키마 대응)
3. **권장**: 앱 배포 전 `supabase db push` 또는 마이그레이션 실행을 배포 체크리스트에 포함

**마이그레이션**:
```sql
ALTER TABLE public.pages ADD COLUMN IF NOT EXISTS page_number_end INTEGER NULL;
```

---

### 2.2 Supabase 쿼리 결과 null/undefined

**상황**: 에러 발생 시 `data`가 `null`, 빈 결과 시 `[]`

**대비**:
- 모든 Supabase `select` 결과에 대해 `const items = data ?? []` 패턴 적용
- `maybeSingle()` 결과는 `null` 가능하므로 `if (!item) return/redirect` 등으로 null 체크

**적용 위치**:
- `page.tsx`: pages, book, userRow
- 기타 `from().select()` 사용처

---

### 2.3 OCR/외부 API 실패

**상황**: Google Vision, OCR.space 타임아웃 또는 4xx/5xx

**현재 대비**: `runOcrWithFallback`, try/catch로 text만 반환
**추가 권장**: 실패 시 로그 레벨 구분 (warn/error), 필요 시 상세 원인 로깅

---

### 2.4 Storage 업로드 실패

**상황**: `page-images` 버킷 권한, 용량, 일시적 500 오류

**현재**: 500 시 "이미지를 업로드하는 중 오류가 발생했습니다" 반환
**추가 권장**: Storage 에러 메시지 파싱 후, RLS/권한 오류와 5xx를 구분해 사용자 메시지 차별화

---

### 2.5 페이지 삭제 시 Storage 정리 누락

**상황**: DB rows만 삭제, Storage 파일은 그대로 남음

**현재**: DB 삭제만 구현 (계획에 명시됨)
**추가 권장**: DELETE 시 `image_url`에서 path 추출 후 Storage `remove` 호출. 실패해도 DB 삭제는 유지(로그만 기록).

---

### 2.6 Module not found (PageList)

**상황**: 빌드/캐시 이슈로 일시적으로 모듈 인식 실패

**대비**: `pnpm build` 또는 `next build` 재실행, `.next` 삭제 후 재빌드

---

## 3. 구현 순서 (오류 예방)

1. **즉시**: `page.tsx`에서 `pages` null 방어 (`pages ?? []`)
2. **마이그레이션**: `page_number_end` 컬럼 추가
3. **일관성**: 다른 Supabase select 결과에도 `?? []` / null 체크 적용
4. **선택**: Storage 삭제 연동, Supabase/Storage 에러 메시지 개선

---

## 4. 체크리스트 (기능 배포 전)

- [ ] `supabase db push` 또는 마이그레이션 수동 실행
- [ ] `.env` / `.env.local`에 Supabase URL, anon key, service role key 확인
- [ ] Storage 버킷 `page-images` 존재 및 권한 확인
- [ ] `pnpm build` 성공 여부 확인
- [ ] 책 상세 페이지(`/books/[bookId]`)에서 페이지 없을 때/있을 때 모두 정상 표시 확인

---

## 5. 이미지 업로드 실패 시 배포/설정 체크리스트

업로드 팝업("업로드할 수 없다" 등) 발생 시 확인할 항목:

### 5.1 환경 변수
- [ ] `.env`: `NEXT_PUBLIC_SUPABASE_URL` 설정됨
- [ ] `.env`: `SUPABASE_SERVICE_ROLE_KEY` 설정됨
- [ ] Supabase 대시보드 > Project Settings > API의 URL, service_role key와 `.env` 일치

### 5.2 Supabase Storage
- [ ] Storage > `page-images` 버킷 존재
- [ ] 버킷 설정: Public, 5MB 제한, image/jpeg, image/png, image/webp

### 5.3 DB 마이그레이션
- [ ] `page_number_end` 컬럼 추가 마이그레이션 적용
- [ ] `supabase db push` 또는 SQL Editor에서 마이그레이션 실행

### 5.4 NextAuth
- [ ] `provider`, `provider_user_id`가 세션에 설정됨 (auth 콜백 확인)
- [ ] `NEXTAUTH_URL`이 실제 접속 URL과 일치

### 5.5 즉시 확인 (디버깅)
1. **브라우저 F12 > Network**: `POST /api/books/.../pages` 요청의 Status, Response body의 `error` 필드
2. **터미널**: `[Upload]`로 시작하는 로그 (세션, Storage, DB 실패 지점)
3. **Supabase 대시보드**: 프로젝트 상태, Storage 버킷 존재 여부
