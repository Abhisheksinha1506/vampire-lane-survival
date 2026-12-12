# Content Catalog

## Chapters / areas (5 chapters)

| Chapter | Areas recovered |
|---|---|
| Tutorial | MapStatic, MapDestructableSingle |
| Forest | Forest, Hunters_shelter (destructible) |
| Ghost_town | Streets, Gas_station (MapActive + destructible), Theater |
| Church | Church (looped + single destructibles), Graveyard (MapActive), Vampire_master (MapActive) |
| Spooky | Farm (9+ C4DL segments), FrontYard (2x destructible statics), House |

Boss arenas embed `MapActive` triggers — Vampire_master sits inside
the Church chapter; Theater inside Ghost_town.

## Enemies (31 models)

- Bosses: `Enemy_Boss_Theatre`, `Enemy_Boss_Vampire_Master_Bat`,
  `Enemy_Boss_Vampire_Master_Human` (two-form boss)
- Zombies: `Enemy_Zombie_01/02`, `Enemy_Human_Zombie_01/02`,
  `Enemy_Woman_Zombie_01`–`08` (eight variants),
  `Enemy_Zombie_Knife_01/02`
- Others: `Enemy_CloseAtack_01/02`, `Enemy_Ring_01/02`,
  `Enemy_Snake_01/02`, `Enemy_Spider_01/02`, `Enemy_Witch_01/02`,
  `Enemy_Tutorial_01`
- Props/pickups: Bullet, Chair, Dynamite, Knife, Pumpkin,
  Tomahawk, TomahawkGreen, TomahawkRed

## Weapons / items (6+)

Gun (Bullet), Knife, Chair, Dynamite, Pumpkin, Tomahawk — plus
TomahawkRed/TomahawkGreen variants tied to the anaglyph (stereo)
sibling build.

## Map tech

`MapStatic`, `MapDestructableSingle`, `MapDestructableSingle1/2`,
`MapDestructableLooped`, `MapActive` — destructible cover and
triggered map states were core level features. Farm alone has
9+ segment configs.
