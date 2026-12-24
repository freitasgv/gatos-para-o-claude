<h1 align="center"><img src="imagens/capa.svg" width="100%" alt="Gatos no Claude: Pintinho, Ricardo e Cadu sentados sobre a caixa de mensagem"></h1>

Dois mods para o Claude Code (a aba "Code" do aplicativo Claude):

| Mod | O que faz |
| --- | --- |
| `medidor-de-uso` | A faixa com Pintinho, Ricardo e Cadu, acima da caixa de mensagem. Mostra quanto da conversa está ocupado e quanto falta dos limites. **Miados:** o Pintinho mia quando o Claude termina ([ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/terminei.wav)) e o Ricardo quando o Claude precisa de você ([ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/preciso.wav)). |
| `tema-midnight` | O tema de cores escuro (azul, romã e dourado). É opcional. |

Pode instalar os dois ou só um.

## Os gatos em ação

São os desenhos do próprio mod, com as animações. Cada gato cuida de um medidor e muda conforme o uso.

**Pintinho: o espaço da conversa**

| até 44% | 45 a 69% | 70 a 89% | 90% ou mais |
| :---: | :---: | :---: | :---: |
| <img src="imagens/pintinho-1.svg" width="150" alt="Pintinho brincando com o novelo"> | <img src="imagens/pintinho-2.svg" width="150" alt="Pintinho entretido com o novelo"> | <img src="imagens/pintinho-3.svg" width="150" alt="Pintinho enroscado no fio"> | <img src="imagens/pintinho-4.svg" width="150" alt="Pintinho exausto, enrolado no fio"> |
| brincando | entretido | enroscado no fio | exausto |

**Ricardo: o limite de 5 horas**

| até 29% | 30 a 69% | 70 a 89% | 90% ou mais |
| :---: | :---: | :---: | :---: |
| <img src="imagens/ricardo-1.svg" width="150" alt="Ricardo satisfeito com o pote cheio"> | <img src="imagens/ricardo-2.svg" width="150" alt="Ricardo pedindo comida"> | <img src="imagens/ricardo-3.svg" width="150" alt="Ricardo insistindo no pote quase vazio"> | <img src="imagens/ricardo-4.svg" width="150" alt="Ricardo ofendido, batendo no pote e miando"> |
| satisfeito | pedindo comida | insistindo no pote | ofendido e miando |

**Cadu: o limite da semana**

| até 44% | 45 a 69% | 70 a 89% | 90% ou mais |
| :---: | :---: | :---: | :---: |
| <img src="imagens/cadu-1.svg" width="150" alt="Cadu atento, sentado na almofada"> | <img src="imagens/cadu-2.svg" width="150" alt="Cadu descansando na almofada"> | <img src="imagens/cadu-3.svg" width="150" alt="Cadu com sono na almofada"> | <img src="imagens/cadu-4.svg" width="150" alt="Cadu dormindo na almofada"> |
| atento | descansando | com sono | dormindo |

**Os filhotes: um para cada agente**

| trabalhando | esperando | terminou | falhou |
| :---: | :---: | :---: | :---: |
| <img src="imagens/filhote-trabalhando.svg" width="120" alt="Filhote digitando no computador"> | <img src="imagens/filhote-esperando.svg" width="120" alt="Filhote esperando"> | <img src="imagens/filhote-terminou.svg" width="120" alt="Filhote feliz, tarefa terminada"> | <img src="imagens/filhote-falhou.svg" width="120" alt="Filhote aflito, tarefa com erro"> |

**Os miados**

| Quem mia | Quando | Som |
| --- | --- | --- |
| Pintinho | o Claude terminou a resposta | [ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/terminei.wav) |
| Ricardo | o Claude precisa de você, para uma pergunta ou uma permissão | [ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/preciso.wav) |

São gravações de gatos de verdade. Para desligar: `/gatos silêncio`.

## Como instalar

**No aplicativo:** clique no **+** ao lado da caixa de mensagem, depois em Plugins > Add marketplace, cole `freitasgv/gatos-para-o-claude` e escolha o mod em Add plugin.

**No terminal,** dentro do Claude Code (responda `y` para adicionar o marketplace e escolha o escopo de usuário):

```
/plugin install medidor-de-uso --marketplace freitasgv/gatos-para-o-claude
/plugin install tema-midnight --marketplace freitasgv/gatos-para-o-claude
```

### Copiando as pastas

1. Nesta página, clique em **Code > Download ZIP** e extraia o arquivo (botão direito > Extrair tudo).
2. Abra a pasta de configuração do Claude:
   - Windows: aperte Windows+R, cole `%USERPROFILE%\.claude` e dê Enter.
   - Mac: no Finder, aperte Cmd+Shift+G, cole `~/.claude` e dê Enter.
3. Se não houver uma pasta chamada `skills` ali dentro, crie uma.
4. Copie as pastas `medidor-de-uso` e `tema-midnight` para dentro de `skills`. Tem que ficar assim: `.claude > skills > medidor-de-uso > hooks`.
5. Feche o Claude por completo (no Windows, também no ícone perto do relógio) e abra de novo. Os gatos aparecem na aba Code.

O Ricardo e o Cadu só aparecem depois da primeira resposta do Claude.

## Comandos

Digite na caixa de mensagem:

| Comando | O que faz |
| --- | --- |
| `/gatos` | abre o painel dos filhotes (os agentes trabalhando) |
| `/gatos teste` | testa os avisos e os miados |
| `/gatos silêncio` | desliga os miados |
| `/gatos miar` | liga de novo |

## Se não aparecer

- Atualize o aplicativo: os mods são um recurso novo.
- Confira se não ficou uma pasta dentro da outra, tipo `medidor-de-uso > medidor-de-uso`.

## Para tirar

Se copiou as pastas, apague a do mod de dentro de `skills` e reabra o Claude. Se instalou como plugin, remova em Plugins.

## Privacidade

Os mods não gastam tokens e não enviam nada pela internet. O medidor guarda no próprio computador só as porcentagens e os horários dos limites, os avisos já dados e se os miados estão desligados. O painel mostra o nome e a atividade dos agentes, sem gravar. No Windows, o miado toca por um PowerShell oculto.

## Créditos

- Os miados são gravações da Wikimedia Commons, sob a licença CC BY-SA 3.0. Autores e mudanças estão em [CREDITOS.md](medidor-de-uso/sons/CREDITOS.md).
- `make-colors.js` e `make-colors.d.ts`, no tema, vêm com o Claude Code (skill `plugin-authoring`) e estão aqui sem alteração.
