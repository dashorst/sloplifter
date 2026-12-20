# Sloplifter

A clone of the venerable early 80's game: Choplifter, but fully vibe coded.

## Tasks

- [x] cave mission the rocks falling down should use randomized counters to fall at different intervals, now I can just cruise. They should also be almost everywhere, more shakes but don't always drop a rock. Mission length much shorter, make the quakes more intense at the end
- [x] instrumentarium: more central and bigger in view, add altitude measure and add a place for a on-screen map (which only
      shows what you already have seen), also the health situation and the time remaining should be in the instrumentation panel
- [x] Steel skid braces raise horizontal and vertical landing limits by 50% for 300 credits.
- [x] coastal rescue: animate the birds in the sky, make the flight 1.5x longer, the dock where you have to land part of a city scape (to the left) such that it not a drilling island or such, make the landing spot go behind the light tower so you have to fly over it
- [ ] animate the civilians that need rescuing (waving hands?)
- [ ] add shortcut keys for start (s) etc, esc should pause the game, double escape return to main, main menu <enter> or s should start the game
- [x] Start with one passenger seat and sell three additional seats in the hangar.
- [ ] Review mission deadlines for a one-seat helicopter.

- [x] New level: Driving Miss Daisy: fly from a city to an island to pick-up miss Daisy for shopping. Deliver her before 17:30 otherwise the shops will close

- [ ] New level: drilling platform: fly from city to the nearby oil rig to swap out the crew (bring from city to rig, return crew from rig to city), make sure the swap is complete before the storm comes

- [ ] New level: drilling disaster: fly from city to another nearby oil rig that is aflame and about to explode, rescue the whole crew. Make sure you don't catch fire!

## Playing Sloplifter

Run `npm ci` and `npm run dev`, then open the local URL in a WebGL 2 browser.
Use WASD, arrows or touch controls. Lift off and fly right. Release the
controls to slow down and hover. Tap down over the yellow pad to land gently.
P pauses, R restarts and M toggles sound. Standing on the home pad mid-mission,
H or the Hangar button opens the hangar and holds the flight and its clock.

A run plays the missions below in order. Completing a mission unlocks the
next one. Every unlocked mission can be replayed from the briefing and the end
screen. Completing Last Convoy wins the campaign.

You start with three helicopters, shown in the header. A crash destroys one.
A missed deadline, a flooded beach, a sealed cave or losing every civilian
costs none, so you can retry. Losing the last helicopter ends the run.

### Water Rescue

1. **Driving Miss Daisy** — Pick up Daisy on the island and bring her back to the city dock. She must walk to the shop before 17:30. The clock starts at 17:28:30.
2. **Rising Tide** — Fly over the lighthouse and return all three tourists to the city. The tide reaches the beach after 120 seconds for every helicopter.
3. **Crew Change** — Collect two engineers on the near deck, 80 metres above the sea.
4. **Dead in the Water** — Fly two scientists off a disabled ship in crosswinds.
5. **Vanishing Sand** — Rescue four campers before the sandbar floods.
6. **Night Watch** — Transfer three technicians from a ship at night.
7. **Squall Line** — Cross the derrick to reach the far deck and clear it again on the return flight.
8. **Mayday** — Rescue four sailors from a distant ship at night.

### Cave Rescue

1. **Last Light** — Cross the chasm and return three tourists to the lookout before daylight fades in two minutes. Past the chasm the cave is pitch dark and only your light shows the way. The floodlight reaches further.
2. **Below the Rim** — Return at night and descend through the broken bridge to a lower shelf. Bring two more tourists home. Hold V or Face to turn toward the viewer and aim the light down. The standard light reaches 100 metres. The 150-credit floodlight reaches 150 metres.
3. **Organ Pipes** — Climb the limestone ridge, then duck under the far arch.
4. **Low Vault** — Enter low and climb toward the survey team.
5. **The Staircase** — Cross a high chamber with stepped approaches.
6. **Echo Bend** — Descend between two ridges under a hanging shelf.
7. **Black Vein** — Follow the light through two low arches.
8. **High Pass** — Bring three hikers back to the lookout before the cave seals after three minutes.

### Fire Rescue

Fly above the burning trees. Flames grow taller and move toward the cabin as the clock runs down.
Starting with Bucket Run, residents stay inside until all marked fires are out.
Hover below 40 metres above the blue lake for one second to fill the tank.
Press F or tap Water to drop a load. Water carries your horizontal speed.
Return to the lake after each drop, then land at the cabin and evacuate everyone.

| Level | Flight      | Residents | Required drops |
| ----- | ----------- | --------: | -------------: |
| 1     | Pine Hollow |         2 |              0 |
| 2     | Ash Road    |         3 |              0 |
| 3     | Red Sky     |         4 |              0 |
| 4     | Bucket Run  |         2 |              1 |
| 5     | Firebreak   |         3 |              1 |
| 6     | Twin Fronts |         3 |              2 |
| 7     | Ember Lake  |         4 |              2 |
| 8     | Inferno     |         4 |              3 |

### Military Service

Completing Inferno unlocks this chapter.

| Level | Mission       | Troopers | Starting tanks | Jets | Saucers |
| ----- | ------------- | -------: | -------------: | ---: | ------: |
| 1     | Breakwater    |        2 |              1 |    0 |       0 |
| 2     | Ferry Road    |        4 |              1 |    0 |       0 |
| 3     | Long Column   |        6 |              2 |    0 |       0 |
| 4     | Crossfire     |        4 |              2 |    1 |       0 |
| 5     | Double Pass   |        5 |              3 |    2 |       0 |
| 6     | Steel Sky     |        6 |              4 |    3 |       0 |
| 7     | First Contact |        6 |              4 |    3 |       2 |
| 8     | Last Convoy   |       12 |              5 |    4 |       3 |

The military issues a camouflaged transport with 16 seats, 4 HP, a gun and
a bomb bay. Its cabin and armor are fixed. Flight, landing gear and light upgrades
carry over. Weapon feeds are available only in the military hangar.

Troopers patrol in groups behind enemy lines. Fly low and slow near a group
to call them over. Land anywhere clear of trees, troops and tanks to board.
Take off and the remaining troops scatter. You can visit groups in any order.
Only the airbase needs a marked pad. The map shows troops and armor in explored terrain.

The first squads are 910–1,050 metres from base. On the first touchdown near
each squad, one additional tank rushes in. Listen for the alert and check the
direction on the panel. You have about five seconds before its first shell
can hit a stationary helicopter. The next squad draws fire from the opposite side.

Each jet covers a separate stretch of the return flight and attacks when you
have passengers aboard. Change altitude to clear its marked lane. At night
in First Contact, violet lines mark a three-shot volley one second before launch.

Return passengers to the airbase. You can evade enemies or destroy them with guns and bombs. Destroyed enemies stay down for the rest of the mission attempt.

### Equipment and rewards

The 200-credit roof light automatically illuminates overhead rock in dark
caves. Its beam points forward and up, about 40° from vertical, and also records the
ceiling on the route chart.

The 350-credit emergency booster adds 70 m/s in the selected horizontal
direction for one second. Press B or tap Boost while airborne. It recharges
for ten seconds after each use. The extra speed counts toward landing damage.

The civilian helicopter is unarmed and starts with one passenger seat. Seats two, three and four cost 400, 800 and 800 credits respectively. Armor uses one seat but always leaves room for one passenger.

Each mission pays only the increase over your best previous reward. Repairs
cost 100 credits per health point lost. Land on the home pad and open the
hangar to repair and to buy, fit or remove parts for the flight in progress.
Seats taken by passengers cannot be removed, and armor plating adds or removes
a health point together with the maximum. Damage left unrepaired is billed when
the flight ends, crashes or restarts. A crash bills every lost health point.

A mission scores 100 per civilian delivered. A flawless rescue, completing
the mission without losing a civilian, adds 100 and, on a mission with a clock,
10 points per whole second left. Rising Tide counts the tide time left when the
last tourist boarded. Below the Rim has no clock and no time bonus. A completed
mission with casualties scores only the civilians delivered, but still unlocks
the next mission. The run score adds each mission's best score, so replays can
only raise it.

The run saves itself after every flight, purchase and repair. A flight in
progress is not saved, and reloading returns to the title. Damage the
abandoned flight left unrepaired is billed when the saved run loads. Continue resumes at
the furthest unlocked mission. New game asks before erasing the saved run, and
an erased run does not count as a high score. A lost or won run enters the top
10 high scores and deletes the save. The high scores stay in this browser.
A hangar profile from before the campaign becomes the saved run, with three
helicopters and every mission it paid for unlocked.

Run `npm run check` to lint and verify formatting with Biome, and `npm run format`
to apply the formatting. Run `npm test` for the flight simulation. Build with `npm run build` and serve
`dist/` over HTTP with `npm run preview`. With preview running on port 4173,
run `npx playwright install chromium webkit` and `node smoke.mjs` to check
startup, keyboard flight, pause, the saved run, game over and the high scores.
The smoke test skips WebKit when it is not installed. Set `CHROMIUM_PATH` to use
another Chromium build and `SMOKE_SHOTS` to choose the screenshot folder.
Real Safari and iOS touch testing remain open.

### Armored patrols

Hold Space to fire along the helicopter’s pitch. Press F while airborne to
drop a bomb. It carries your velocity at release, so lead the target or hover
for a vertical drop. Touchscreens have Fire and Bomb buttons. Keep the blast
clear of waiting troops. A red dotted line shows the locked trajectory.
Move off it before the tank fires. The health gauge shows remaining armor.
You can also fly past the patrols without engaging them.
