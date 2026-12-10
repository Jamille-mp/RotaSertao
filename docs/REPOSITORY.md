# Organização do repositório

```text
RotaSertao/
├── .github/workflows/       CI de qualidade
├── apps/
│   ├── api/                 API, domínio, Prisma e testes
│   └── web/                 React, páginas e componentes
├── docs/                    Arquitetura, setup, API e manuais
├── docker-compose.yml       PostgreSQL local
├── package.json             Workspaces e comandos globais
└── README.md                Visão geral e início rápido
```

## Git

Use commits convencionais: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.

Tags seguem versionamento semântico: `v0.1.0`, `v0.2.0`, `v1.0.0`.

Branches sugeridas:

- `main`: versão estável.
- `develop`: integração da próxima entrega.
- `feat/<assunto>`: funcionalidade isolada.
- `fix/<assunto>`: correção isolada.
