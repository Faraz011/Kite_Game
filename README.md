# Patang Pench

**A kite-fighting game for Makar Sankranti. Cross strings with a rival in real time, and cut theirs before they cut yours.**

[**Play it now**](https://main.d2pliqd66gctku.amplifyapp.com) in a browser, on a computer or a phone. No install and no account.

![The title screen: your own hands on the string, above the rooftops of an old city](prototypes/patang-pench/evidence/iteration-18-title.jpg)

Every January, rooftops across India fill with people flying kites on sharp string, trying to cut each other down. Patang Pench puts you on one of those rooftops, with the string in your own hands. Fly alone against three rivals, or against a real person anywhere through a serverless match server on AWS.

Built for **Winter Hacks** by WeMakeDevs and AWS Builder Center.

## Contents

- [The game](#the-game)
- [Tech stack](#tech-stack)
- [How it uses AWS](#how-it-uses-aws)
- [How two browsers share one sky](#how-two-browsers-share-one-sky)
- [Run it yourself](#run-it-yourself)
- [What is in this repository](#what-is-in-this-repository)
- [Credits and licences](#credits-and-licences)

## The game

Two strings saw against each other, and **the faster string cuts**. You can pull it in or let it run out, so there is more than one way to win. The first to two cuts takes the match.

| Move | Touch or mouse | Keys |
|---|---|---|
| **Khench**: pull, and the kite flies where its nose points | Drag down | `W` |
| **Dheel**: let the line run, and the kite drops back on the wind | Drag up | `S` |
| **Turn** the nose | Drag sideways | `A` `D` |
| **Thumka**: a quick jerk | Tap or click | `Space` |

| Choose a match | Cross strings | Bo-kaata! |
|---|---|---|
| ![The menu with Solo and Online 1 vs 1](prototypes/patang-pench/evidence/iteration-18-menu.jpg) | ![Two strings sawing in a fight](prototypes/patang-pench/evidence/iteration-15-pench.jpg) | ![The night sky after winning two cuts to none](prototypes/patang-pench/evidence/iteration-20-end.jpg) |

- **Solo:** three rivals, Chintu, Bunty and Ustad, each with a habit of their own.
- **Online 1 vs 1:** get the next player who is waiting, or fly with a friend by link or 4-letter code.
- **Six kites and four manjhas (threads):** each is good at something and pays for it somewhere else.
- **Stickers:** eight kite-paper pictures you can send in an online match, such as "Aaja!" and "Shabash!". There is no chat box to misuse.
- **Lost kites:** a stranger's kite, with their name on it, drifts past for you to catch.
- **Live sky:** "Riya cut Aman. Kai po che!" appears as it happens.
- **Streak board:** the best win streaks, checked from both sides of each match.

## Tech stack

| Part | Built with |
|---|---|
| **Game** | Plain JavaScript, HTML and CSS, with no framework and no build step |
| **3D graphics** | three.js 0.186 on WebGL, with a flat Canvas 2D view for computers that cannot draw 3D |
| **Sound** | Web Audio. The music, crowd and wind are all made in code |
| **3D models** | Blender, with the models written as Python scripts |
| **Online play** | WebSockets and our own rollback netcode |
| **Match server** | Node.js 22 on AWS Lambda, behind an API Gateway WebSocket API |
| **Data** | Amazon DynamoDB, with DynamoDB Streams and an index for streaks |
| **Monitoring** | Amazon CloudWatch logs, metric filters, dashboard and alarm |
| **Infrastructure as code** | AWS CloudFormation |
| **Hosting and releases** | AWS Amplify Hosting, published from GitHub on every push to `main` |

## How it uses AWS

The game is hosted on AWS Amplify. Online play runs on API Gateway, Lambda and DynamoDB, with CloudWatch watching it. The whole match server is one CloudFormation template: [`online/template.yaml`](prototypes/patang-pench/online/template.yaml).

```mermaid
flowchart TB
  GH["GitHub, main branch"] -->|push| AMP["AWS Amplify Hosting"]
  AMP -->|game files over HTTPS| P["Players, each in a browser"]
  P <-->|WebSocket| API
  subgraph Stack["Match server: one CloudFormation stack"]
    API["API Gateway, WebSocket API"] <-->|moves in, moves out| FN["Match Lambda"]
    FN <-->|"pairing, lost kites, results"| DB[("DynamoDB, with a streak index")]
    DB -->|DynamoDB Streams| SKY["Live sky Lambda"]
    SKY -->|news for every player| API
    FN -->|one line for each event| LOG["CloudWatch Logs"]
    LOG -->|metric filters| DASH["CloudWatch dashboard"]
  end
```

| Service | What it does here | Why it fits |
|---|---|---|
| **AWS Amplify Hosting** | Serves the game over HTTPS and publishes every push to `main` | A merge is a release. [`amplify.yml`](amplify.yml) only copies files, because the game has no build step |
| **API Gateway (WebSocket API)** | Keeps a live two-way connection to each player | The server can speak first, to say "your rival is here" or "they left", without the game asking again and again |
| **AWS Lambda** | One function pairs players and passes their moves on. A second one announces each cut to the live sky | They run only when there is work, so no server sits idle between matches |
| **Amazon DynamoDB** | Remembers who is waiting, who flies against whom, which kites are lost, and every result | Conditional writes keep pairing and catching fair when many players act at the same moment |
| **DynamoDB Streams** | Hands each new result to the live sky function | The news goes out on its own, and a match never waits for it |
| **DynamoDB index** | Keeps win streaks in order, longest first | The board is one short query, however many players there are |
| **AWS IAM** | Limits what each function may do | Each can reach only the table, connections and log it needs |
| **Amazon CloudWatch** | Counts matches, and graphs speed and errors on a private dashboard | The owner sees trouble without adding tracking to the game |
| **AWS CloudFormation** | Creates all of the match server from one file | It can be rebuilt, reviewed and updated like any other code |

### A match, from start to finish

```mermaid
sequenceDiagram
  participant A as Player 1
  participant S as API Gateway and Lambda
  participant D as DynamoDB
  participant B as Player 2
  A->>S: quick match
  S->>D: is anyone waiting?
  D-->>S: nobody
  S->>D: write "Player 1 waits", only if the place is free
  S-->>A: wait
  B->>S: quick match
  S->>D: delete the waiting row and return it
  D-->>S: Player 1
  S-->>A: start, you are the host
  S-->>B: start
  loop up to 10 messages a second from each player
    A->>S: my last moves
    S->>B: passed on
    B->>S: my last moves
    S->>A: passed on
  end
  B--xS: connection closes
  S->>D: delete Player 2's rows
  S-->>A: your rival left
```

### Design choices worth a look

**Nobody is paired twice.** To take a waiting player, the function deletes their row with `ReturnValues: ALL_OLD`. DynamoDB gives that row to exactly one caller, so if two players reach for the same opponent, one gets the match and the other tries again. Waiting places and friend codes are written with `attribute_not_exists`, so no one can overwrite them.

**A lost kite has one catcher.** When a string is cut, the kite is saved with its owner's name. Catching it uses the same trick as pairing: the row is claimed in one atomic step, so if two players grab the same kite, only one gets it.

**The live sky never slows a fight.** The match function only saves the result. DynamoDB Streams passes it to a second Lambda, which tells the other players through API Gateway. If that part is slow or fails, the match goes on.

**A streak needs two witnesses.** Both browsers report how a match ended, and a win counts only when the two reports agree. A DynamoDB index keeps the streaks sorted, so the board never reads the whole table.

**The busy path avoids the database.** In a fight, each message needs to know one thing: who the other player is. A warm copy of the function keeps that in memory, so it reads DynamoDB once for a player and then only passes messages on.

**Old data removes itself.** Waiting places, codes and connections carry a DynamoDB time to live of two hours, and lost kites drift away the same way. Logs are deleted after seven days.

**It needs very few permissions.** Each function may use only the DynamoDB actions it needs on one table, `execute-api:ManageConnections` on this API, and its own log group. There are no wildcard actions.

**There is a ceiling on use.** The API is limited to 400 messages a second, enough for about 20 fights at once. This also limits what a stranger could cost us. Raising it is one line in the template.

**Monitoring adds no extra calls.** The function writes one structured log line when a match starts, ends or is left. CloudWatch metric filters turn those lines into numbers. The dashboard shows matches by kind, messages a minute, median and 95th percentile response time, and errors, and an alarm turns red if the function fails. Only people signed in to the AWS account can open it.

![The CloudWatch dashboard: matches started, finished and left, server health, matches by kind and messages a minute](prototypes/patang-pench/evidence/aws-dashboard.jpg)

Each number comes from lines like these in CloudWatch Logs:

![CloudWatch Logs filtered to the lines written when a match starts](prototypes/patang-pench/evidence/aws-logs.jpg)

**Solo play needs no server.** You can play a whole match against the three rivals with no connection at all.

## How two browsers share one sky

A kite fight is decided in moments, but messages take time to cross the internet. Waiting for each one would make the string feel dead in your hands. So the game uses **rollback**, a method known from online fighting games:

1. **Both browsers run the same rules.** The simulation moves in fixed steps, 30 a second, from the same seed. Only hand movements are sent, not pictures or positions of every point on the string.
2. **Your hand acts almost at once.** It waits two steps, about 0.07 seconds, and never waits for the network.
3. **The other hand is guessed.** Until the real move arrives, the game assumes your rival keeps doing what they were doing.
4. **Wrong guesses are repaired.** When the truth arrives, the game replays the last moments with it, and the kite glides to its true place instead of jumping.
5. **One player has the last word.** The host decides every cut, so both players always see the same winner. The host also sends a checkpoint once a second, which puts right any small difference.

Each message repeats the moves the other side has not confirmed yet, so a late or lost message repairs itself. Only players with the same version of the rules are paired.

**One honest limit:** the rules run in the players' browsers, so a changed copy of the game could cheat. That is fine for a friendly match. The streak board asks both players for the result, so one changed copy cannot claim a win by itself. A ranked mode would need to run the rules on the server.

## Run it yourself

**Solo.** You need this repository and Python, or any other simple web server:

```bash
git clone https://github.com/Faraz011/Kite_Game.git
cd Kite_Game
python -m http.server 8000 --directory prototypes/patang-pench
```

Open http://localhost:8000.

**Online, without AWS.** In a second terminal, start the local match server (Node.js 22 or newer, nothing to install):

```bash
node prototypes/patang-pench/online/local.cjs
```

Then open the game in two windows and choose **Online 1 vs 1** in both. This runs the same Lambda code, read straight out of the CloudFormation template, with a small stand-in for DynamoDB and API Gateway. It can also imitate a bad connection. On macOS or Linux:

```bash
LAG=80 JITTER=40 DROP=0.01 node prototypes/patang-pench/online/local.cjs
```

**Your own match server on AWS.** With the AWS CLI set up for your account:

```bash
aws cloudformation deploy \
  --template-file prototypes/patang-pench/online/template.yaml \
  --stack-name patang-pench-online \
  --capabilities CAPABILITY_IAM
```

Put the stack's `Address` output into `LIVE` at the top of [`net.js`](prototypes/patang-pench/net.js). To remove everything again, delete the stack.

**Your own copy of the site.** Connect your fork to AWS Amplify Hosting. It finds `amplify.yml` by itself.

## What is in this repository

The live game is plain JavaScript with [three.js](https://threejs.org), all in [`prototypes/patang-pench`](prototypes/patang-pench):

| File | What it holds |
|---|---|
| [`sim.js`](prototypes/patang-pench/sim.js) | The rules: wind, kites, string, strain and cutting. It draws nothing and reads no clock |
| [`config.js`](prototypes/patang-pench/config.js) | The game's tuning values, and every kite and thread |
| [`net.js`](prototypes/patang-pench/net.js) | Rollback and the connection to the match server |
| [`online.js`](prototypes/patang-pench/online.js) | Finding an opponent, friend codes, rounds and rematches |
| [`online/template.yaml`](prototypes/patang-pench/online/template.yaml) | The whole AWS match server |
| [`online/local.cjs`](prototypes/patang-pench/online/local.cjs) | The same server on your own computer |
| [`view3d.js`](prototypes/patang-pench/view3d.js) | The 3D city, kites, string and hands |
| [`sound.js`](prototypes/patang-pench/sound.js) | Music, crowd and wind, made in the browser with Web Audio |
| [`index.html`](prototypes/patang-pench/index.html) | The page, the controls and the screens |

The design documents are in [`design`](design). The `src` folder is a starter for a later version, and the live game does not use it.

## Credits and licences

| What | From | Licence |
|---|---|---|
| three.js | [threejs.org](https://threejs.org) | MIT |
| Baloo 2, the lettering | [Ek Type](https://github.com/google/fonts/tree/main/ofl/baloo2) | SIL Open Font License 1.1 |
| Photographed skies and surfaces | [Poly Haven](https://polyhaven.com) | CC0 |
| Kites, people, hands and buildings | Modelled for this game in Blender | Made for this project |

The source of every asset file is listed in [`provenance.yaml`](prototypes/patang-pench/assets/provenance.yaml).
