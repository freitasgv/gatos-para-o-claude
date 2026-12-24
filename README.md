<h1 align="center"><img src="imagens/capa.svg" width="100%" alt="Gatos no Claude: Pintinho, Ricardo e Cadu sentados sobre a caixa de mensagem"></h1>

Um mod para o Claude Code (a aba "Code" do aplicativo Claude). Pintinho, Ricardo e Cadu ficam em uma faixa acima da caixa de mensagem e cuidam de tudo isto:

| Função | O que faz | Como usar |
| --- | --- | --- |
| **[Pintinho](#os-gatos-em-ação)** | mostra quanto da conversa está ocupado e em quanto tempo ela esfria | fica na faixa |
| **[Ricardo](#os-gatos-em-ação)** | mostra quanto falta do limite de 5 horas e quando ele renova | fica na faixa |
| **[Cadu](#os-gatos-em-ação)** | mostra quanto falta do limite da semana e quando ele renova | fica na faixa |
| **[Filhotes](#os-gatos-em-ação)** | um para cada agente, com o que ele está fazendo | aparecem sozinhos |
| **Avisos** | avisa quando faltam 10% ou menos de um limite e quando um limite apertado renova | sozinho; `/gatos teste` para testar |
| **[Miados](#os-miados)** | o Pintinho mia quando o Claude termina ([ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/terminei.wav)) e o Ricardo quando o Claude precisa de você ([ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/preciso.wav)) | `/gatos silêncio`, `/gatos volume 40` |
| **[Pspsps](#pspsps-o-painel-lateral)** | painel lateral com a porcentagem da tarefa, os passos e as outras conversas abertas | abre sozinho, ou `pspsps` |
| **[Ao vivo](#pspsps-o-painel-lateral)** | mostra o código enquanto o Claude escreve e os arquivos que ele mudou | dentro do Pspsps |
| **[Permissões](#pspsps-o-painel-lateral)** | uma patinha para cada permissão: direto, conferida ou barrada | dentro do Pspsps |
| **[A mimir](#a-mimir-continuar-em-uma-conversa-nova)** | guarda em um bilhete onde você parou, para continuar em uma conversa nova | `a mimir` |
| **[Pintinho na porta](#pintinho-na-porta-conversa-grande-que-esfriou)** | pergunta antes de mandar mensagem em uma conversa grande que esfriou | sozinho |
| **[Caixa de areia](#caixa-de-areia-liberar-espaço-sem-perder-detalhes)** | tira da conversa só o que você marcar, sem resumir o resto | `areia` |
| **[Ração](#ração-quando-o-claude-está-demorando)** | pede ao Claude para dividir a tarefa entre vários agentes | `ração`, ou o botão no Pspsps |
| **[Ajudantes](#ajudantes-mais-simples-para-gastar-menos)** | passa as partes simples para modelos mais baratos | ligado; `/gatos ajudantes` desliga |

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

## O que mais eles fazem

### Pspsps: o painel lateral

<img src="imagens/pspsps-andando.svg" width="380" alt="Pintinho andando até o pote de ração, com a barra em 60%"> <img src="imagens/pspsps-chegou.svg" width="380" alt="Pintinho sentado, feliz, ao lado do pote: tarefa terminada">

O Pintinho anda até o pote conforme a tarefa avança. O painel mostra a porcentagem, os passos, o que o Claude está fazendo agora, os agentes, as permissões (uma patinha para cada) e as suas outras conversas abertas, começando pelas que esperam por você.

Enquanto o Claude escreve um arquivo ou um comando, as últimas linhas aparecem ao vivo. Embaixo fica a lista de arquivos da tarefa, e o botão "Ver" mostra a última mudança em verde e vermelho. Arquivos mudados por um comando não entram na lista.

Ele abre sozinho em toda conversa. Se você fechar, ele volta no seu próximo pedido, pelo botão "Pspsps" na faixa ou escrevendo `pspsps`. A porcentagem conta os passos da lista do Claude: se ele não fizer uma lista, o painel mostra só a ação do momento.

### A mimir: continuar em uma conversa nova

<img src="imagens/mimir.svg" width="150" alt="Pintinho cochilando">

Conversa longa gasta mais a cada mensagem. O "A mimir" guarda em um bilhete curto onde você parou, e uma conversa nova começa dali sem reler a antiga.

- **Guardar:** clique em "A mimir" na faixa ou escreva só `a mimir` e envie.
- **Acordar:** abra uma conversa nova e mande a primeira mensagem. O Pintinho pergunta se quer levar o bilhete junto. Sem resposta em 1 minuto, a mensagem segue sem ele, e o bilhete continua guardado.

O básico é grátis: último pedido, passos, arquivos mexidos e a pasta. Com a conversa ainda quentinha, dá para pedir também um resumo do Claude, que gasta uma resposta curta. Acordar gasta uns 350 tokens.

### Pintinho na porta: conversa grande que esfriou

<img src="imagens/porta.svg" width="150" alt="Pintinho com o novelo e um floco de neve: a conversa esfriou">

Depois de um tempo parada (em geral 1 hora), a conversa esfria, e a próxima mensagem faz o Claude reler tudo. Se ela tiver uns 180 mil tokens ou mais, o Pintinho segura a mensagem e pergunta: "Mandar assim mesmo", "A mimir" ou "Cancelar". Nos dois últimos, o texto volta para a caixa de mensagem. Sem resposta em 1 minuto, a mensagem segue.

### Caixa de areia: liberar espaço sem perder detalhes

<img src="imagens/areia.svg" width="180" alt="Cadu enterrando papéis na caixa de areia">

O `/compact` resume tudo. A caixa de areia tira só as saídas de ferramentas que você marcar: erros antigos, buscas, versões velhas de um arquivo. As suas mensagens e as respostas do Claude nunca saem. O que sai fica guardado em um arquivo, e o Claude pode reler se precisar. Das imagens não fica cópia. Limpar não gasta tokens, mas a mensagem seguinte relê a conversa uma vez: a melhor hora é quando ela esfriou.

### Ração: quando o Claude está demorando

<img src="imagens/racao.svg" width="150" alt="Ricardo feliz, com ração caindo no pote">

A ração pede ao Claude para dividir o trabalho entre vários agentes ao mesmo tempo. Termina mais rápido quando dá para dividir, mas gasta mais tokens. No meio de uma tarefa, escreva só `ração` e envie, ou clique em "Dar ração", que aparece no Pspsps depois de 2 minutos. Cada porção libera mais agentes: até 3, depois 6, depois 10.

### Ajudantes mais simples: para gastar menos

**Vem ligado.** O mod acrescenta às instruções do Claude um pedido para passar as partes simples e volumosas (procurar em muitos arquivos, tirar dados de textos longos) para ajudantes de modelos mais baratos, Haiku ou Sonnet. As decisões e o texto final ficam com o modelo que você escolheu, e cada ajudante aparece como um filhote. É um pedido, não uma regra: às vezes o Claude pode esquecer ou exagerar.

Para desligar ou ligar nas próximas conversas: `/gatos ajudantes`.

## Os miados

| Quem mia | Quando | Som |
| --- | --- | --- |
| Pintinho | o Claude terminou a resposta | [ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/terminei.wav) |
| Ricardo | o Claude precisa de você, para uma pergunta ou uma permissão | [ouvir](https://raw.githubusercontent.com/freitasgv/gatos-para-o-claude/main/medidor-de-uso/sons/preciso.wav) |

São gravações de gatos de verdade. Para mudar o volume: `/gatos volume 40`, de 0 a 100. Para desligar: `/gatos silêncio`.

## Como instalar

**No aplicativo:** clique no **+** ao lado da caixa de mensagem, depois em Plugins > Add marketplace, cole `freitasgv/gatos-para-o-claude` e escolha `medidor-de-uso` em Add plugin.

**No terminal,** dentro do Claude Code (responda `y` para adicionar o marketplace e escolha o escopo de usuário):

```
/plugin install medidor-de-uso --marketplace freitasgv/gatos-para-o-claude
```

### Copiando a pasta

1. Nesta página, clique em **Code > Download ZIP** e extraia o arquivo (botão direito > Extrair tudo).
2. Abra a pasta de configuração do Claude:
   - Windows: aperte Windows+R, cole `%USERPROFILE%\.claude` e dê Enter.
   - Mac: no Finder, aperte Cmd+Shift+G, cole `~/.claude` e dê Enter.
3. Se não houver uma pasta chamada `skills` ali dentro, crie uma.
4. Copie a pasta `medidor-de-uso` para dentro de `skills`. Tem que ficar assim: `.claude > skills > medidor-de-uso > hooks`.
5. Feche o Claude por completo (no Windows, também no ícone perto do relógio) e abra de novo. Os gatos aparecem na aba Code.

O Ricardo e o Cadu só aparecem depois da primeira resposta do Claude.

## Como atualizar

Se instalou como plugin, rode no terminal e reabra o Claude:

```
claude plugin marketplace update gatos-para-o-claude
claude plugin update medidor-de-uso@gatos-para-o-claude
```

Se copiou a pasta, baixe o ZIP de novo e substitua a que está em `skills`.

## Comandos

Digite na caixa de mensagem:

| Comando | O que faz |
| --- | --- |
| `/pspsps` ou `/gatos` | abre o painel com o andamento das tarefas |
| `/areia` | abre a caixa de areia |
| `/mimir` | guarda em um bilhete onde você parou |
| `/mimir ver` | mostra os bilhetes guardados |
| `/racao` | guarda ração para a próxima tarefa |
| `/racao <tarefa>` | já começa a tarefa com ração |
| `/gatos teste` | testa os avisos e os miados |
| `/gatos silêncio` | desliga os miados |
| `/gatos miar` | liga de novo |
| `/gatos volume 40` | muda o volume dos miados, de 0 a 100 (também no Pspsps) |
| `/gatos ajudantes` | desliga ou liga os ajudantes mais simples |

O aplicativo segura comandos com barra até a tarefa acabar. No meio dela, escreva sem a barra: `pspsps`, `areia`, `ração` ou `a mimir`.

## Se não aparecer

- Atualize o aplicativo: os mods são um recurso novo.
- Confira se não ficou uma pasta dentro da outra, tipo `medidor-de-uso > medidor-de-uso`.

## Para tirar

Se copiou a pasta, apague a `medidor-de-uso` de dentro de `skills` e reabra o Claude. Se instalou como plugin, remova-o em Plugins.

## O que gasta tokens

A faixa e o painel não gastam: rodam no próprio computador. Gastam:

- as instruções dos ajudantes, umas 400 palavras no começo de cada conversa;
- a ração, que chama mais agentes;
- o "A mimir", só ao pedir o resumo do Claude ou ao acordar um bilhete.

## Privacidade

O mod não tem servidor, não coleta dados e não abre conexão própria com a internet. O que vai para o Claude, dentro da sua própria conversa, são os itens da lista acima.

Fica guardado só no seu computador:

| O quê | Por quanto tempo |
| --- | --- |
| **Bilhetes do "A mimir":** último pedido, passos, pasta, arquivos mexidos e o resumo, se você pediu | os 10 últimos, por até 30 dias; dá para ler e apagar em "Ver" |
| **Resumo de cada conversa para o Pspsps:** nome da pasta, primeira linha do pedido, passos e ação do momento | sai da lista depois de 12 horas |
| **Caixa de areia:** o texto das saídas que você tirou, sem filtro, em arquivos junto do histórico da conversa | o mod não apaga |
| **Medidores e preferências:** porcentagens e horários dos limites, tamanho da conversa e quando ela esfria, avisos já dados, volume, silêncio e ajudantes | até 60 dias as anotações de cada conversa; o resto, até mudar |

O bilhete tira as senhas e chaves que reconhece, mas pode deixar passar alguma: dê uma olhada se a conversa tinha uma. No Windows, o miado toca por um PowerShell oculto.

## Créditos

Os miados são gravações da Wikimedia Commons, sob a licença CC BY-SA 3.0. Autores e mudanças estão em [CREDITOS.md](medidor-de-uso/sons/CREDITOS.md).
