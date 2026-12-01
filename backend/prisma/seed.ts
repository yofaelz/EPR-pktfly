import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma.js";

const email = (process.env.ADMIN_EMAIL ?? "admin@erp.com").toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "123456";

if (password.length < 6) {
  throw new Error("ADMIN_PASSWORD must contain at least 6 characters.");
}

try {
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { name: "Administrador", passwordHash },
    create: { name: "Administrador", email, passwordHash },
  });
  console.log(`Admin account seeded: ${email}`);
} finally {
  await prisma.$disconnect();
}
