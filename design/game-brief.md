# Game Brief: Patang Pench

## In your words
- "we are trying to make a kite game"
- "we have to be extremely specfic about the kite game , what we can add and how competetions, controls would work"
- 1. Controls: "A: one button, the nose spins on its own while released. but think about more like - pulling stringth a lever or something and add few other things"
- 2. Cutting: "Faster string saws"; "make multiple strategies not a single"
- 3. Lever scheme: "Lock these in"
- After play: "use the belender and other skills , we want it to be more visually appealing"
- After play: "we have to fix few things like the kite and the thread is touching the ground too unrealistic and we can also play something around with layout , room is very less , view is looking very small , think about this"
- After play: "it is looking very dull not much movement and other things , now game are much much realistic and very interaction , attracting , research about these things , use suitable skills and agents and make it better"
- After play: "can we try something like other layouts like 3d view some very good and high quality by making each component in render bcs the current is very dull like looking on a screen"
- 3D view: "On your terrace"
- After play: "did we generated all this in blender , the idea of being on the terrace is good , but we have to significantlhy improve the dynamics of kit , thread and other things"
- After play: "the air sound is not sooothing , it is annoying make it good"
- After play: "yeah its good , but the kite is doing uneven movements on twirling make that good , make kite and threads physics good"
- After play: "https://play.google.com/store/apps/details?id=br.pipacombate4.maiworm check this we want something like this realistic simulation but with new and other things"; look chosen: "Realistic 3D"

**Pitch:** Work a charkhi lever to fly a fighter kite on a live string, and out-slide your rival's string until it snaps: Bo-kaata!

**Genre:** one-on-one duel (fighting), kite flying

**Controls:** Phone: right thumb drags the lever; left thumb taps for thumka and swipes for kanni flip. Keyboard: W pulls, S holds, letting go is dheel, Space is thumka, Q is flip, V switches between 3D and flat. Mouse: drag the lever; hold the right button to look around. Phone: a slow drag on the left looks around.

**Question:** Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?

**Hooks:** One lever does everything: slack spins the nose, pull surges along it. The faster-sliding string cuts the slower one.

**Intent:**

## Look and references
- Look: realistic. Photographed skies for noon, sunset and a moonlit night; weathered plaster, brick and concrete on the old-city roofs, with water tanks, aerials and stair rooms; people of natural build; a thin dyed string; smaller kites of sunlit paper (marigold and indigo against teal and magenta). Words are plain white on slim dark glass, lettering in Baloo 2. Strings and kites have the strongest contrast; red means strain. The flat picture on V keeps its paper-cut look. No emoji, no plain circles.
- Time of day: noon in round 1, sunset in round 2, night with lanterns, lit windows and fireworks in round 3 *(guessed)*
- Movement: the kite has weight (it winds up, glides, carves, gets tugged when the line goes tight), the thread hangs in the wind and carries real waves, tails trail behind, the flyer hauls hand over hand while a child holds the spinning charkhi. The kites bend and ripple like paper, strings glow on a long stroke, and there is wind, birds, other people's kite fights, and a crowd that shouts and cheers. Devices that ask for less motion get less shake
- Sound: a live dhol beat and plucked tune that build with the fight, crowd, wind, charkhi and sawing strings *(guessed)*
- References: real Makar Sankranti kite fighting; no other game *(guessed)*
- View: 3D, through your own eyes: you stand on your terrace with the string in your own two hands, which pull hand over hand, let it run, or jerk. A child beside you holds the charkhi, your family is around you, the city below. Camera: turns and zooms to keep both kites in view, and closes in for a fight and the cut; hold the right mouse button, or drag slowly on the left of a phone, to look around. The earlier flat side view is still there: V switches to it, and a computer that cannot draw 3D gets it by itself. Strain is a ring round your kite *(guessed)*

## First minute
Your kite is already up. Prompts teach one thing at a time: let go and the nose spins; pull when it points where you want to go; tap for thumka. The rival drifts in, the strings cross, sparks fly off the losing string, and health bars show who is winning. *(guessed)*

## Challenge
Three rivals, each with a habit: Chintu lets line run, Bunty pulls, Ustad mixes both. The rival starts hunting your string about 8 s in. It reacts with a human delay and can snap its own string. Lose your string and you lose the round; the bot gets sharper each round. *(guessed)*

## Core loop
- Spin and pull to place your kite.
- Cross the rival's string.
- Choose khench, dheel or height while the strings saw. A fresh stroke starts weak and bites harder the longer it runs, so change stroke at the right time.
- Catch a loose kite for a few seconds of sharper string.
- Cut or be cut, then the next round.

## Goal & fail state
- Cut the rival twice, best of three rounds. You lose a round when your string is cut or over-pulled. *(guessed)*

## Features
- [x] Lever flight: spin, surge, thumka, kanni flip
- [x] Kites and thread stay up in the air: the wind carries a loose kite out along its line, dives flatten out above the roofs, loose thread is gathered in, and a cut kite sails off on the wind
- [x] String with slack, strain, warning and snap
- [x] Wind with rolling gusts and lulls
- [x] Pench with khench, dheel and upar-se, named after each cut
- [x] Three named bot rivals that play by the same rules
- [x] Touch, mouse and keyboard
- [x] Living sky and music: three times of day, cloth kites, crowd, slow motion on the cut, dhol beat that follows the fight
- [x] 3D terrace view: your roof, flyers, crowd and city as 3D models, kites of bending paper, real clouds
- [x] Realistic first-person view: your own hands on the string, photographed skies and surfaces, look around
- [x] Weight: momentum, line that stretches and tugs, rough air, a cut kite that swings down like a leaf, cut string that whips back
- [x] Loose kites to catch: fresh manjha, a sharper string for 8 seconds
- [x] Start, pause, results with win streak and kites caught, and mute

## Keep
- Being on the terrace ("the idea of being on the terrace is good")
- The soft breeze ("yeah its good")

## Avoid
- A single winning strategy
- Anything except string play cutting a string

## Out of scope
- Ragad, lapet, manjha loadouts: add it as a feature
- Duel and Party online: needs a server; built instead: a bot rival

## Build order
1. One full match: flight, string, wind, pench, bot, best of three

---
**Kill condition:** the lever still feels random after two tuning rounds *(guessed)*

**Who it's for / what they feel:** phone and browser players at Makar Sankranti who want the skill and the shout of a real cut. *(guessed)*

**Games you love / don't:** none named
