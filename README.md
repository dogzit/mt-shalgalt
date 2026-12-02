# МТ шалгалт ба үнэлгээ — 3-р сургууль

Next.js 16 апп. Хоёр HTML файлыг нэгтгэсэн:

- `index_zasvarlasan-v2_4.html` — сурагчийн шалгалт (6–12-р анги, улирал, А/Б вариант, 5 төрлийн даалгавар, таймер) ба багшийн самбар
- `3 (4).html` — багшийн «Асуулт бүрийн нэгдсэн матриц»

Өгөгдөл Neon Postgres-д хадгалагдана (`mt_` угтвартай хүснэгтүүд). Эхний хүсэлтээр хүснэгтүүд үүсч, анхны 77 асуулт сан руу ордог.

## Ажиллуулах

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # дүгнэлт, матриц, нөхөх хариултын тест
```

`.env.local` (git-д орохгүй):

| Нэр | Тайлбар |
| --- | --- |
| `DATABASE_URL` | Neon холболтын мөр |
| `TEACHER_PIN` | Багшийн анхны нууц үг (Тохиргоо хэсгээс солиход өгөгдлийн санд хадгалагдана) |
| `AUTH_SECRET` | Нэвтрэлтийн күүки гарын үсэглэх нууц (32+ тэмдэгт) |

## Бүтэц

- `app/page.tsx` — сурагчийн хэсэг; `app/teacher/page.tsx` — багшийн самбар
- `app/api/public/*` — шалгалтын жагсаалт, асуулт (хариултгүй), илгээх (серверт дүгнэнэ)
- `app/api/teacher/*` — багшийн өгөгдөл, асуулт, шалгалт, дүн, тохиргоо (нэвтрэх шаардлагатай)
- `lib/grading.ts` — дүгнэлт; `lib/fill-match.ts` — нөхөх хариултын уян хатан шалгалт
- `lib/matrix.ts` — асуулт бүрийн матриц
- `lib/server/*` — өгөгдлийн сан, нэвтрэлт

## Vercel-д байршуулах

```bash
vercel link
vercel env add DATABASE_URL production
vercel env add TEACHER_PIN production
vercel env add AUTH_SECRET production
vercel deploy --prod
```
# mt-shalgalt
