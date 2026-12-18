import 'dotenv/config'; // Ensure environment variables are loaded
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client'; // Or your generated path
import * as bcrypt from 'bcrypt';

// Create adapter, passing in the database connection string
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// Pass in the adapter when creating PrismaClient
const prisma = new PrismaClient({ adapter });


async function main() {
  console.log('Starting seeding...');

  // 1. Hash the default password
  const defaultPassword = 'Password123!';
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  // Helper function to create user & employee
  const createTeamMember = async (data: any) => {
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash: passwordHash,
        role: data.role,
        employee:
          data.role === 'admin' && data.isCeo
            ? undefined
            : {
                create: {
                  fullName: data.name,
                  roleTitle: data.title,
                  department: data.department,
                  email: data.email,
                  isIntern: data.isIntern || false,
                  college: data.college || null,
                  internshipStart: data.internshipStart || null,
                  internshipEnd: data.internshipEnd || null,
                },
              },
      },
      include: { employee: true },
    });
    return user;
  };

  // 2. Create the CEO (No profile)
  await createTeamMember({
    email: 'naresh@mavionaerospace.com',
    name: 'Naresh Vasamsetti',
    role: 'admin',
    title: 'CEO',
    department: 'Administration',
    isCeo: true,
  });
  console.log('Created CEO');

  // 3. Create other Admins & Employees
  const md = await createTeamMember({
    email: 'sriganesh@mavionaerospace.com',
    name: 'Sri Ganesh Chappa',
    role: 'admin',
    title: 'Managing Director',
    department: 'Administration',
  });
  const hr = await createTeamMember({
    email: 'tanishq@mavionaerospace.com',
    name: 'Tulasi Tanishq Chappa',
    role: 'admin',
    title: 'HR',
    department: 'Human Resource and Administration',
  });

  const ops = await createTeamMember({
    email: 'sivashankar17257@gmail.com',
    name: 'Siva Shankar Veduraparthi',
    role: 'employee',
    title: 'Operations Manager',
    department: 'Administration',
  });
  const uavEng = await createTeamMember({
    email: 'krishnateja@mavionaerospace.com',
    name: 'Krishna Teja Kuntla',
    role: 'employee',
    title: 'UAV System Engineer',
    department: 'System Engineering',
  });
  const pilot = await createTeamMember({
    email: 'phanindra1998v@gmail.com',
    name: 'Durga Phanindra Veduraparthi',
    role: 'employee',
    title: 'UAV Pilot',
    department: 'System Engineering',
  });

  const fullstack = await createTeamMember({
    email: 'triveni@mavionaerospace.com',
    name: 'Triveni Talluri',
    role: 'employee',
    title: 'Full Stack Developer',
    department: 'Software Development',
  });
  const aiml = await createTeamMember({
    email: 'harsha@mavionaerospace.com',
    name: 'Harsha Vardhan Molleti',
    role: 'employee',
    title: 'AI/ML Engineer',
    department: 'Software Development',
  });

  const accounts = await createTeamMember({
    email: 'accounts@mavionaerospace.com',
    name: 'Radha Krishna Darlanka',
    role:  'employee',
    title: 'Accounts Manager',
    department: 'Finance and Inventory',
  });

  const clientAcq = await createTeamMember({
    email: 'vissu.gubbala5984@gmail.com',
    name: 'Viswanath Gubbala',
    role: 'employee',
    title: 'Client Acquisition & Relationship Manager',
    department: 'Business',
  });

  // 4. Create Interns and link Mentors
  // UAV Intern
  const uavIntern = await createTeamMember({
    email: 'sneha@mavionaerospace.com',
    name: 'Sneha Sree Heerekar',
    role: 'intern',
    title: 'UAV Systems Engineer',
    department: 'System Engineering',
    isIntern: true,
  });
  await prisma.employee.update({
    where: { id: uavIntern.employee!.id },
    data: { mentorId: uavEng.employee!.id },
  });

  // BD Intern 1
  const bd1 = await createTeamMember({
    email: 'akhilgudalla@gmail.com',
    name: 'Akhil Gudalla',
    role: 'intern',
    title: 'Business Development Intern',
    department: 'Business',
    isIntern: true,
  });
  await prisma.employee.update({
    where: { id: bd1.employee!.id },
    data: { mentorId: clientAcq.employee!.id },
  });

  // BD Intern 2
  const bd2 = await createTeamMember({
    email: 'roopaakshara989@gmail.com',
    name: 'Akshara N',
    role: 'intern',
    title: 'Business Development Intern',
    department: 'Business',
    isIntern: true,
  });
  await prisma.employee.update({
    where: { id: bd2.employee!.id },
    data: { mentorId: clientAcq.employee!.id },
  });

  // CAD Intern
  const cad = await createTeamMember({
    email: 'adrain@mavionaerospace.com',
    name: 'Adrian Tafadzwa Nkomo',
    role: 'intern',
    title: 'CAD Designer',
    department: 'Design and Engineering',
    isIntern: true,
  });
  await prisma.employee.update({
    where: { id: cad.employee!.id },
    data: { mentorId: ops.employee!.id },
  });

  console.log('Created all 14 team members successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
