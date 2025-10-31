import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  const patient1 = await prisma.patient.upsert({
    where: { email: 'john.doe@example.com' },
    update: {},
    create: {
      name: 'John Doe',
      dateOfBirth: new Date('1990-05-15'),
      email: 'john.doe@example.com',
      phone: '+1 (555) 123-4567',
      address: '123 Main St, New York, NY 10001',
    },
  });

  const patient2 = await prisma.patient.upsert({
    where: { email: 'jane.smith@example.com' },
    update: {},
    create: {
      name: 'Jane Smith',
      dateOfBirth: new Date('1985-08-22'),
      email: 'jane.smith@example.com',
      phone: '+1 (555) 987-6543',
      address: '456 Oak Ave, Los Angeles, CA 90001',
    },
  });

  const patient3 = await prisma.patient.upsert({
    where: { email: 'robert.johnson@example.com' },
    update: {},
    create: {
      name: 'Robert Johnson',
      dateOfBirth: new Date('1978-12-10'),
      email: 'robert.johnson@example.com',
      phone: '+1 (555) 456-7890',
      address: '789 Pine Rd, Chicago, IL 60601',
    },
  });

  console.log('✅ Seed completed successfully!');
  console.log('Patients:', { patient1, patient2, patient3 });
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

