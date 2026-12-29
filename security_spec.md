# Security Specification — Minha Rotina+

## 1. Data Invariants
- Todos os documentos pessoais (perfil, medicações, histórico, agenda, tarefas, hábitos, água, finanças e anotações) residem sob `/users/{userId}/...` e pertencem exclusivamente ao `userId` autenticado e verificado.
- Nenhum usuário pode ler, listar, criar, atualizar ou excluir dados de outro usuário.
- Campos `uid`, `ownerId` e `createdAt` são imutáveis após a criação.
- Timestamps `createdAt` e `updatedAt` devem coincidir com `request.time`.
- Campos de texto possuem limites explícitos de `.size()` compatíveis com `firebase-blueprint.json`.
- Arrays em `Medication` (`scheduleTimes`, `weekDays`, `specificDates`) têm tamanho estritamente limitado.
- O assistente de IA roda apenas no servidor (`/api/assistant/chat`), sem expor `GEMINI_API_KEY` ao navegador, e não realiza prescrição ou alteração de dosagens.

## 2. Dirty Dozen Adversarial Payloads
1. Usuário B tenta `get` em `/users/userA`. (Negado: `isOwner(userId)` falha).
2. Usuário B tenta `list` em `/users/userA/medications`. (Negado: `isOwner(userId)` falha).
3. Usuário não autenticado tenta `create` em `/users/userA/tasks/t1`. (Negado: `isSignedIn()` falha).
4. Usuário A com `email_verified: false` tenta `create` em `/users/userA/events/e1`. (Negado: `isVerified()` falha).
5. Usuário A tenta criar medicação com `ownerId: "userB"`. (Negado: `data.ownerId == request.auth.uid` falha).
6. Usuário A tenta injetar campo fantasma `{ isAdmin: true }` no `create` de `/users/userA`. (Negado: `hasOnly(...)` falha).
7. Usuário A tenta fazer *shadow update* `{ role: "admin" }` em `/users/userA`. (Negado: `affectedKeys().hasOnly(...)` falha).
8. Usuário A tenta forjar `createdAt` com data passada em `create`. (Negado: `data.createdAt == request.time` falha).
9. Usuário A tenta alterar `ownerId` em `update` de tarefa. (Negado: `incoming().ownerId == existing().ownerId` falha).
10. Usuário A tenta enviar string de 200KB em `notes` de medicação. (Negado: `.size() <= 500` falha).
11. Usuário A tenta usar ID malformado `bad/id$$$` no documento. (Negado: `isValidId()` falha).
12. Usuário A tenta enviar `amount: -500` ou tipo string em `finance`. (Negado: `data.amount is number && data.amount > 0` falha).
