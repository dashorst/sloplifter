# Sloplifter

A side-on rescue helicopter game: each mission flies from the home pad to people waiting along a route and brings them back.

## Missions

**Mission**:
One flight in the campaign, defined by data in the mission table: story, pickups, clock, lighting and its route of sections.
_Avoid_: Level (except in the briefing title), map

**Chapter**:
A group of eight missions sharing a theme: Water Rescue, Cave Rescue, Fire Rescue, Military Service.

**Pickup**:
A place along the route where people wait to be flown home.

**Home pad**:
The helipad at x=0 where the flight starts and passengers are dropped off. In caves the lookout serves as the home pad.

## Route

**Section**:
A stretch of the route along x with one kind of terrain (coast, open sea, rig, ship, woods, cave passage, shaft, gallery). A section answers the ground height, what the helicopter hits at a point, and what happens on touching down off a pad, and it draws its own model, backdrop and route-map chart from the same data.
_Avoid_: Segment, zone, tile

**Layout**:
The concrete shape of a mission's sections, generated from the mission's seed and difficulty settings. The same seed always gives the same layout.
_Avoid_: Map, level geometry

**Formation**:
A fixed rock obstacle inside a cave section, such as a stalactite or stalagmite.

**Dweller**:
A moving creature in a cave section that the pilot has to avoid, such as a bat swarm or a giant spider dropping on its thread. Touching one costs health. Dwellers can't be shot.
_Avoid_: Enemy, mob
