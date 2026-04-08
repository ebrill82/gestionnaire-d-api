import { db } from "./src/lib/db";
import { hashPassword } from "./src/lib/password";

async function seed() {
  console.log("Seeding admin account...");

  const hashedPassword = await hashPassword("massamba2");

  const admin = await db.user.upsert({
    where: { email: "eightytwo@apivault.ai" },
    update: {},
    create: {
      email: "eightytwo@apivault.ai",
      name: "eigthy two",
      password: hashedPassword,
      role: "SUPERADMIN",
      tokensQuota: 100000,
    },
  });

  console.log("Admin account created:", {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  await db.$disconnect();
}

seed().catch(console.error);
