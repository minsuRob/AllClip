# AllClip

엔터프라이즈급 **클립보드 공유 서비스**. 하나의 코드베이스로 iOS · Android · Web · 데스크톱(Electron, mac/windows 자동 업데이트)을 커버합니다.

- **LAN 모드** — 같은 망의 기기들이 mDNS로 서로를 발견하고 완전 P2P로 클립보드를 직접 교환 (서버 없이 동작).
- **클라우드 모드** — 로그인 계정의 클립보드를 저장하고 본인의 모든 기기에 실시간 동기화.
- **E2E 암호화** — 텍스트·링크·이미지·파일 모두 종단간 암호화. 서버는 평문을 볼 수 없습니다.

## 모노레포 구조

```
apps/
  mobile/    Expo 56 앱 (iOS · Android · Web)
  desktop/   Electron 셸 (mac · windows, 자동 업데이트)
  api/       NestJS 백엔드 (자체 인증 · 실시간 동기화 · LAN 시그널링)
packages/
  core/          공유 도메인 타입 · DTO · zod 스키마
  crypto/        E2E 암호화 (libsodium)
  sync-protocol/ LAN/클라우드 동기화 와이어 프로토콜
  api-client/    타입드 API 클라이언트
infra/
  prisma/        DB 스키마 · 마이그레이션 (Supabase Postgres)
  docker-compose.yml
```

## 기술 스택

| 영역 | 선택 |
| --- | --- |
| 모노레포 | pnpm + Turborepo |
| 프론트엔드 | Expo SDK 56 (RN 0.85 / React 19), react-native-web |
| 데스크톱 | Electron + electron-builder + electron-updater |
| 백엔드 | NestJS (자체 JWT 인증) |
| DB | Supabase (관리형 Postgres) + Prisma |
| 객체 저장소 | Supabase Storage (암호문 blob) |
| 이메일 | Resend |
| 암호화 | libsodium (XChaCha20-Poly1305, Argon2id) |

## 시작하기

```bash
pnpm install         # 워크스페이스 전체 설치
pnpm mobile          # Expo 개발 서버 (iOS/Android/Web)
pnpm api             # NestJS 개발 서버
pnpm dev             # 전체 dev 태스크 (turbo)
```

> Expo SDK 56 변경점이 많습니다. 패키지 작업 전 https://docs.expo.dev/versions/v56.0.0/ 의 정확한 버전 문서를 확인하세요.
