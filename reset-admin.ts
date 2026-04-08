import { db } from "./src/lib/db";
import { hashPassword } from "./src/lib/password";

async function resetAdmin() {
  console.log("Resetting admin credentials...");

  const hashedPassword = await hashPassword("massamba2");

  const admin = await db.user.upsert({
    where: { email: "eightytwo@apivault.ai" },
    update: {
      name: "eigthy two",
      password: hashedPassword,
      role: "SUPERADMIN",
    },
    create: {
      email: "eightytwo@apivault.ai",
      name: "eigthy two",
      password: hashedPassword,
      role: "SUPERADMIN",
      tokensQuota: 100000,
    },
  });

  console.log("Admin credentials updated:", {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  await db.$disconnect();
}

resetAdmin().catch(console.error);
