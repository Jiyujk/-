import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import path from "path";

const adapter = new PrismaBetterSqlite3({ url: path.join(process.cwd(), "dev.db") });
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  const adminEmail = "admin@ddangkong.wiki";
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log("관리자 계정이 이미 존재합니다.");
    return;
  }

  const hashed = await bcrypt.hash("admin1234", 12);
  const admin = await prisma.user.create({
    data: {
      username: "관리자",
      email: adminEmail,
      password: hashed,
      role: "ADMIN",
    },
  });

  await prisma.document.create({
    data: {
      slug: "땅콩위키",
      title: "땅콩위키",
      type: "WIKI",
      creatorId: admin.id,
      creatorIp: "127.0.0.1",
      revisions: {
        create: {
          content: `# 땅콩위키에 오신 것을 환영합니다!

땅콩위키는 **누구나 자유롭게 편집**할 수 있는 한국어 위키입니다.

## 주요 기능
- 마크다운 기반 문서 작성
- [[위키링크]] 지원
- 실시간 미리보기
- 인물 정보 등록
- 편집 역사 추적
- 비로그인 사용자 IP 추적

## 시작하기
1. 상단 **새 문서** 버튼을 클릭하거나
2. 검색창에 없는 문서명을 입력하여 새 문서를 만들 수 있습니다.

뻘문서를 작성하면 IP가 차단될 수 있으니 주의하세요!`,
          summary: "위키 메인 문서 초기화",
          authorIp: "127.0.0.1",
          authorId: admin.id,
          revNum: 1,
        },
      },
    },
  });

  console.log("✅ 관리자 계정 생성 완료:", adminEmail, "/ 비밀번호: admin1234");
  console.log("✅ 메인 문서 생성 완료");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
