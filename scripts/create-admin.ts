import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Role } from "../src/generated/prisma/enums";
import * as readline from "node:readline/promises";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const email = (await rl.question("Admin email: ")).trim().toLowerCase();
    const password = await rl.question("Admin password: ");

    if (!email || password.length < 12) {
      throw new Error("Enter a valid email and a password of at least 12 characters.");
    }

    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      if (existing.role === Role.ADMIN) {
        console.log("This admin account already exists.");
      } else {
        throw new Error("This email belongs to a STUDENT. Choose another email.");
      }
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: Role.ADMIN,
      },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    console.log("Admin created successfully:", admin);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Admin setup failed:", error);
  process.exitCode = 1;
});