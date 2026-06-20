set -e

cd /home/internship.interviewaxis.com

mkdir -p /root/internship-backups
backup="/root/internship-backups/resume-share-live-$(date +%Y%m%d-%H%M%S).tar"

mapfile -t archive_files < <(tar -tf /root/resume-share-live-20260606.tar)
existing_files=()

for file in "${archive_files[@]}"; do
  if [ -e "$file" ]; then
    existing_files+=("$file")
  fi
done

if [ ${#existing_files[@]} -gt 0 ]; then
  tar -cf "$backup" "${existing_files[@]}"
  echo "Backup: $backup"
fi

tar -xf /root/resume-share-live-20260606.tar -C /home/internship.interviewaxis.com

docker compose -f docker-compose.prod.yml build api web
docker compose -f docker-compose.prod.yml up -d postgres redis
docker compose -f docker-compose.prod.yml run --rm api npx prisma db push --accept-data-loss
docker compose -f docker-compose.prod.yml run --rm api node -e "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const createCode = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join(''); (async () => { const resumes = await prisma.resume.findMany({ where: { shareCode: null }, select: { id: true } }); for (const resume of resumes) { let code = ''; for (let attempt = 0; attempt < 20; attempt += 1) { const candidate = createCode(); const existing = await prisma.resume.findUnique({ where: { shareCode: candidate }, select: { id: true } }); if (!existing) { code = candidate; break; } } if (!code) throw new Error('Unable to generate unique share code'); await prisma.resume.update({ where: { id: resume.id }, data: { shareCode: code } }); console.log('Updated resume', resume.id, code); } await prisma.\$disconnect(); })().catch(async (error) => { console.error(error); await prisma.\$disconnect(); process.exit(1); });"
docker compose -f docker-compose.prod.yml up -d api web
docker compose -f docker-compose.prod.yml ps
