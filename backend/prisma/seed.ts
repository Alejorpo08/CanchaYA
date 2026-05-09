/**
 * Seed inicial de la base de datos CanchaYa.
 *
 * Crea:
 *  - 1 administrador (admin@canchaya.co / Admin1234*)
 *  - 1 usuario de prueba (juan@correo.co / Usuario1234*)
 *  - 4 canchas (una por cada deporte del SRS)
 *  - Horarios estándar L–D 6:00–22:00 (BR-05)
 */
import { PrismaClient, Deporte, Rol } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordAdmin = await bcrypt.hash('Admin1234*', 12);
  const passwordUser = await bcrypt.hash('Usuario1234*', 12);

  const admin = await prisma.usuario.upsert({
    where: { correo: 'admin@canchaya.co' },
    update: {},
    create: {
      nombre: 'Carlos Gómez',
      correo: 'admin@canchaya.co',
      telefono: '+57 604 311 2233',
      passwordHash: passwordAdmin,
      rol: Rol.ADMINISTRADOR,
      correoVerificado: true,
    },
  });

  const user = await prisma.usuario.upsert({
    where: { correo: 'juan@correo.co' },
    update: {},
    create: {
      nombre: 'Juan Pérez',
      correo: 'juan@correo.co',
      telefono: '+57 300 555 0001',
      passwordHash: passwordUser,
      rol: Rol.USUARIO,
      correoVerificado: true,
    },
  });

  const canchas = [
    { nombre: 'Cancha Fútbol 1', deporte: Deporte.FUTBOL, capacidad: 22, tarifa: 80000 },
    { nombre: 'Cancha Baloncesto 1', deporte: Deporte.BALONCESTO, capacidad: 10, tarifa: 50000 },
    { nombre: 'Cancha Tenis 1', deporte: Deporte.TENIS, capacidad: 4, tarifa: 60000 },
    { nombre: 'Cancha Voleibol 1', deporte: Deporte.VOLEIBOL, capacidad: 12, tarifa: 45000 },
  ];

  for (const c of canchas) {
    const cancha = await prisma.cancha.upsert({
      where: { nombre: c.nombre },
      update: {},
      create: {
        nombre: c.nombre,
        deporte: c.deporte,
        capacidad: c.capacidad,
        tarifaHora: c.tarifa,
        descripcion: `Cancha de ${c.deporte.toLowerCase()} en SportField`,
      },
    });

    // Horarios L–D, 6:00 a 22:00 (BR-05). Una franja por hora (BR-06).
    for (let dia = 0; dia < 7; dia++) {
      for (let hora = 6; hora < 22; hora++) {
        await prisma.horario.upsert({
          where: {
            canchaId_diaSemana_horaInicio: {
              canchaId: cancha.id,
              diaSemana: dia,
              horaInicio: hora,
            },
          },
          update: {},
          create: {
            canchaId: cancha.id,
            diaSemana: dia,
            horaInicio: hora,
            horaFin: hora + 1,
            tarifa: c.tarifa,
          },
        });
      }
    }
  }

  console.log('✅ Seed completado');
  console.log(`   Admin   → ${admin.correo}  (Admin1234*)`);
  console.log(`   Usuario → ${user.correo}  (Usuario1234*)`);
  console.log(`   Canchas creadas: ${canchas.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
