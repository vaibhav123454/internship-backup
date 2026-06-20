set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/candidate-resume-ats-link-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" apps/web/src/app/\(dashboard\)/candidate/resume/page.tsx
tar -xf /root/candidate-resume-ats-link.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build web
docker compose -f docker-compose.prod.yml ps web
echo "BACKUP:$backup"
