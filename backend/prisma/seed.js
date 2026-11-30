/* eslint-disable @typescript-eslint/no-var-requires */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@lifeos.app';
const DEMO_PASSWORD = 'lifeos123';

const daysFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(12, 0, 0, 0);
  return date;
};

const text = (value) => ({ type: 'text', text: value });
const paragraph = (value) => ({
  type: 'paragraph',
  content: [text(value)],
});
const heading = (value, level = 1) => ({
  type: 'heading',
  attrs: { level },
  content: [text(value)],
});
const task = (value, checked = false) => ({
  type: 'taskItem',
  attrs: { checked },
  content: [paragraph(value)],
});
const taskList = (items) => ({
  type: 'taskList',
  content: items.map(([value, checked]) => task(value, checked)),
});
const doc = (...blocks) => JSON.stringify({ type: 'doc', content: blocks });

async function seedNotes(demoUserId) {
  const noteCount = await prisma.note.count({ where: { userId: demoUserId } });
  if (noteCount > 0) return;

  const pages = await prisma.page.findMany({
    where: { userId: demoUserId },
    select: { id: true, title: true },
  });
  const pageId = (title) => pages.find((page) => page.title === title)?.id ?? null;

  const notes = [
    {
      title: 'Ideias para a semana',
      content:
        'Anotar tudo o que vier à cabeça sem julgar. Depois escolher as três ideias que realmente merecem atenção.',
      color: 'yellow',
      pinned: true,
      pageId: null,
    },
    {
      title: 'Livros na fila',
      content:
        '1. Essencialismo\n2. Hábitos Atômicos\n3. A Arte de Fazer Acontecer\n\nReservar 20 minutos de leitura por dia.',
      color: 'blue',
      pinned: false,
      pageId: null,
    },
    {
      title: 'Revisão do trimestre',
      content:
        'O que funcionou? O que ficou para trás? Qual o próximo passo mais importante para o plano de 2026?',
      color: 'green',
      pinned: false,
      pageId: pageId('Plano 2026'),
    },
    {
      title: 'Rotina de treino',
      content:
        'Segunda: superior\nQuarta: inferior\nSexta: superior + cardio leve\nDomingo: caminhada longa',
      color: 'pink',
      pinned: false,
      pageId: pageId('Saúde & Hábitos'),
    },
    {
      title: 'Feedback 1:1',
      content:
        'Levar exemplos concretos de entregas, pedir feedback sobre comunicação e alinhar os próximos objetivos.',
      color: 'purple',
      pinned: false,
      pageId: pageId('Carreira'),
    },
  ];

  await prisma.note.createMany({
    data: notes.map((note) => ({ ...note, userId: demoUserId })),
  });
}


async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const demoUser = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      name: 'Caio Demo',
      email: DEMO_EMAIL,
      passwordHash,
    },
  });

  const pageCount = await prisma.page.count({ where: { userId: demoUser.id } });
  if (pageCount > 0) {
    await seedNotes(demoUser.id);
    console.log(`[seed] Usuário demo já possui ${pageCount} página(s). Nada a fazer.`);
    console.log(`[seed] Login demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    return;
  }

  await prisma.page.create({
    data: {
      title: 'Plano 2026',
      icon: '🚀',
      userId: demoUser.id,
      content: doc(
        heading('Meu plano para 2026'),
        paragraph(
          'Este é o meu painel central. Aqui eu organizo as metas do ano, reviso o progresso e mantenho o foco no que realmente importa.',
        ),
        heading('Foco do trimestre', 2),
        taskList([
          ['Finalizar o MVP do LifeOS', true],
          ['Publicar o primeiro artigo do blog', false],
          ['Fechar 3 novos clientes', false],
        ]),
        heading('Princípios', 2),
        paragraph('Menos tarefas, mais intenção. Revisar toda sexta-feira e ajustar a rota sem culpa.'),
      ),
      goals: {
        create: [
          {
            title: 'Lançar o LifeOS',
            description: 'Colocar o MVP no ar com autenticação, páginas e metas funcionando.',
            status: 'IN_PROGRESS',
            progress: 65,
            dueDate: daysFromNow(45),
            userId: demoUser.id,
          },
          {
            title: 'Ler 24 livros no ano',
            description: 'Dois livros por mês, alternando entre negócios e literatura.',
            status: 'IN_PROGRESS',
            progress: 35,
            dueDate: daysFromNow(120),
            userId: demoUser.id,
          },
          {
            title: 'Planejar a viagem de fim de ano',
            description: 'Escolher destino, reservar hospedagem e montar o roteiro.',
            status: 'PENDING',
            progress: 10,
            dueDate: daysFromNow(75),
            userId: demoUser.id,
          },
        ],
      },
    },
  });

  await prisma.page.create({
    data: {
      title: 'Saúde & Hábitos',
      icon: '🌱',
      userId: demoUser.id,
      content: doc(
        heading('Corpo e mente em equilíbrio'),
        paragraph(
          'A base de tudo. Sono, treino e alimentação não são extras — são o sistema operacional do dia.',
        ),
        heading('Rotina semanal', 2),
        taskList([
          ['Treinar 4 vezes na semana', false],
          ['Dormir antes das 23h', true],
          ['Caminhar 20 minutos todos os dias', false],
        ]),
        heading('Check-in mensal', 2),
        paragraph('No último domingo do mês, medir energia, sono e consistência nos treinos.'),
      ),
      goals: {
        create: [
          {
            title: 'Treinar 4x por semana',
            description: 'Musculação + cardio leve, com pelo menos um dia de descanso ativo.',
            status: 'IN_PROGRESS',
            progress: 50,
            dueDate: daysFromNow(30),
            userId: demoUser.id,
          },
          {
            title: 'Correr 10 km sem parar',
            description: 'Seguir o plano de progressão de 8 semanas.',
            status: 'PENDING',
            progress: 20,
            dueDate: daysFromNow(60),
            userId: demoUser.id,
          },
        ],
      },
    },
  });

  await prisma.page.create({
    data: {
      title: 'Carreira',
      icon: '💼',
      userId: demoUser.id,
      content: doc(
        heading('Crescimento profissional'),
        paragraph(
          'Registro de conquistas, aprendizados e próximos passos. Revisar antes de cada 1:1.',
        ),
        heading('Conquistas recentes', 2),
        taskList([
          ['Concluir certificação de arquitetura', true],
          ['Mentorar um desenvolvedor júnior', true],
          ['Apresentar um tech talk', false],
        ]),
      ),
      goals: {
        create: [
          {
            title: 'Concluir certificação de arquitetura',
            description: 'Estudo concluído e prova aprovada.',
            status: 'DONE',
            progress: 100,
            dueDate: daysFromNow(-5),
            userId: demoUser.id,
          },
          {
            title: 'Liderar um projeto estratégico',
            description: 'Assumir a frente técnica de um projeto com impacto direto no produto.',
            status: 'IN_PROGRESS',
            progress: 40,
            dueDate: daysFromNow(90),
            userId: demoUser.id,
          },
        ],
      },
    },
  });

  await seedNotes(demoUser.id);

  console.log('[seed] LifeOS pronto!');
  console.log(`[seed] Login demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error('[seed] Falha ao popular o banco:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
