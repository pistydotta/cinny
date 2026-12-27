import { tr } from '../translation/tr';

export type WhatsNewItem = {
  title: string;
  body: string;
  // News about the Windows app means nothing to someone already using it.
  hideInDesktopApp?: boolean;
};

export type WhatsNewEntry = {
  // Saved as the newest entry someone has seen, so never change one once it shipped.
  id: string;
  items: () => WhatsNewItem[];
};

// Newest first. Add an entry when you ship something people should know about: it shows in
// the Novidades card on Visão geral, and Visão geral gets a dot in the Home nav until opened.
export const WHATS_NEW: WhatsNewEntry[] = [
  {
    id: '2026-12-fifuma-attack',
    items: () => [
      {
        title: tr('whats_new.fifuma_attack_title', 'FIFUMA: the computer attacks'),
        body: tr(
          'whats_new.fifuma_attack_body',
          'The computer now passes forward, runs in behind your defenders and shoots from inside the box, so expect more goals against you. Your own teammates make those runs too: look for them with a through ball.'
        ),
      },
    ],
  },
  {
    id: '2026-12-fifuma-keepers',
    items: () => [
      {
        title: tr('whats_new.fifuma_keepers_title', 'FIFUMA: better goalkeepers'),
        body: tr(
          'whats_new.fifuma_keepers_body',
          'Keepers now hold shots straight at them, dive at any ball going in, come out for high balls and take the ball off anyone who runs into them, so aim for the corners. Dribbling the ball over the goal line counts as a goal, over any other line it is out, and shots and long balls go where you aim.'
        ),
      },
    ],
  },
  {
    id: '2026-12-football-touch',
    items: () => [
      {
        title: tr('whats_new.football_touch_title', 'On-screen controls for FIFUMA'),
        body: tr(
          'whats_new.football_touch_body',
          'Play against the CPU or online on your phone. Drag the stick to move and aim. Hold Shoot or Lob for power, then release to kick.'
        ),
      },
    ],
  },
  {
    id: '2026-12-call-kick',
    items: () => [
      {
        title: tr('whats_new.call_kick_title', 'Kick only from the call'),
        body: tr(
          'whats_new.call_kick_body',
          'Whoever moderates can now take someone out of a voice call without removing them from the room, and choose when they can come back: now, or in 1, 5, 15 minutes or 1 hour. Kicking someone from the profile card now takes them out of the whole server, and private rooms have their own Remove from room.'
        ),
      },
    ],
  },
  {
    id: '2026-12-games-on-phones',
    items: () => [
      {
        title: tr('whats_new.games_phone_title', 'Games fit your phone'),
        body: tr(
          'whats_new.games_phone_body',
          'Poker, Truco, Fodinha and chess now fit a phone held sideways: the table is bigger, and your cards and buttons are always on the screen. With the new Android app, games also hide the phone’s bars and the screen stays on while you play.'
        ),
      },
    ],
  },
  {
    id: '2026-12-guests',
    items: () => [
      {
        title: tr('whats_new.guests_title', 'Friends can enter as guests'),
        body: tr(
          'whats_new.guests_body',
          'Anyone can now enter with just a name, no password: with a 4-letter code from an admin, or by asking and waiting for the approval. The name is theirs for 24 hours, counted again at every use, and making a password inside keeps the account for good.'
        ),
      },
    ],
  },
  {
    id: '2026-12-settings-bar',
    items: () => [
      {
        title: tr('whats_new.settings_bar_title', 'New settings screen'),
        body: tr(
          'whats_new.settings_bar_body',
          'On a computer, every section now shows at once in a bar of icons at the top. On a phone, settings open on a list. The search looks through all of them. Notifications went from a long list to four choices (direct messages, rooms, mentions and @room), and devices show the ones you use first.'
        ),
      },
    ],
  },
  {
    id: '2026-12-server-roles',
    items: () => [
      {
        title: tr('whats_new.server_roles_title', 'Roles apply to the whole server'),
        body: tr(
          'whats_new.server_roles_body',
          'Admin and mod are now server roles: they apply in every room of the server, and removing a role removes it everywhere at once. Rooms now belong to the server and still show who created each one. The owner chooses in Server settings > Roles and permissions whether mods can delete rooms and who can create invites.'
        ),
      },
      {
        title: tr('whats_new.room_picker_title', 'Choose who sees the room'),
        body: tr(
          'whats_new.room_picker_body',
          'When creating a text or voice room on a server, choose who can see it. To invite just a few people, search by name and check how many you have selected.'
        ),
      },
    ],
  },
  {
    id: '2026-12-call-deafen-speaking',
    items: () => [
      {
        title: tr('whats_new.call_deafen_title', 'Calls: deafen that really deafens'),
        body: tr(
          'whats_new.call_deafen_body',
          "With your audio off you could still hear someone who joined or reconnected after you turned it off, or everyone if you joined with it off. Now audio off stops all call audio, and turning it back on also brings back the mic it had muted. The green ring of whoever is talking lights up sooner, quieter voices included, and doesn't blink between words or go dark with two people or a share on the big screen."
        ),
      },
    ],
  },
  {
    id: '2026-12-chess',
    items: () => [
      {
        title: tr('whats_new.chess_title', 'New chess: clocks, the computer and game review'),
        body: tr(
          'whats_new.chess_body',
          'Chess is rebuilt: a real board you can drag pieces on, with move sounds and four board colours. Pick a clock from 1+0 bullet to 30+20 or play without one, offer a draw, ask to take a move back and play a rematch with colours swapped. Play Stockfish at eight levels, and after any game the review shows the evaluation and marks your inaccuracies, mistakes and blunders with the better move.'
        ),
      },
    ],
  },
  {
    id: '2026-12-football-penalties',
    items: () => [
      {
        title: tr('whats_new.football_penalties_title', 'FIFUMA: penalties, taker against keeper'),
        body: tr(
          'whats_new.football_penalties_body',
          'At a penalty, whoever plays the defending side takes the keeper: step along the line and pick a side to dive while the taker aims and charges the shot. Choose Penalties under A draw in the menu (championship matches always have them) and a draw at full time goes to a shootout: five kicks each, then sudden death.'
        ),
      },
    ],
  },
  {
    id: '2026-12-football-cup',
    items: () => [
      {
        title: tr('whats_new.football_cup_title', 'FIFUMA: championships and better keepers'),
        body: tr(
          'whats_new.football_cup_body',
          'Pick Championship in FIFUMA to make a knockout bracket for the group: draw it, type the results (a draw goes to penalties) and share the link so everyone follows it. Keepers now face the ball and step along the line, dive toward the ball and hold it in their hands, and nobody teleports to the ball at a restart any more: they run to it.'
        ),
      },
    ],
  },
  {
    id: '2026-11-games-showcase',
    items: () => [
      {
        title: tr('whats_new.games_showcase_title', 'A new Games page'),
        body: tr(
          'whats_new.games_showcase_body',
          "The table you're at is now a big banner at the top, with the button to go back to it, and your friends' other tables sit beside it. Card games have bigger cards that say whether you or your friends are at a table."
        ),
      },
    ],
  },
  {
    id: '2026-11-football-var',
    items: () => [
      {
        title: tr('whats_new.football_var_title', 'FIFUMA: the VAR is in the hands of the stands'),
        body: tr(
          'whats_new.football_var_body',
          "Watching an online match, call the VAR when the referee gives a goal, a foul or an offside. Everyone in the match watches the moment again while the people watching vote: goal or no goal, foul or not, which card, offside or onside. The most voted decision wins (a tie keeps the referee's), and the match changes with it: the score, the cards, even a red taken back."
        ),
      },
    ],
  },
  {
    id: '2026-11-football-replays',
    items: () => [
      {
        title: tr('whats_new.football_replays_title', 'FIFUMA: replays'),
        body: tr(
          'whats_new.football_replays_body',
          'Like on TV, the big moments play again once the ball stops: goals (the build-up, then in slow motion from behind the goal), bookings and penalties, offsides with the line on the grass, saves and shots off the post. Online everyone sees the same replay at the same time. Pass or shoot skips it, and Options choose all replays, goals only or none.'
        ),
      },
    ],
  },
  {
    id: '2026-11-live-player-bar',
    items: () => [
      {
        title: tr('whats_new.live_player_bar_title', 'Live controls in one bar'),
        body: tr(
          'whats_new.live_player_bar_body',
          "Watching someone's screen, every control is now in one bar along the bottom, like a video player: who is live and the sound on the left, the call in the middle, people, fullscreen and Stop watching on the right. The top of the screen stays clear. When a share has no sound, the speaker stays and says so."
        ),
      },
    ],
  },
  {
    id: '2026-11-football-scenes',
    items: () => [
      {
        title: tr(
          'whats_new.football_scenes_title',
          'FIFUMA: cards, substitutions and celebrations'
        ),
        body: tr(
          'whats_new.football_scenes_body',
          'When the ball stops, the match goes on: a fouled player stays down while teammates come over, the referee runs in to show the card, and someone sent off walks to the tunnel. Each team has a bench: pause and open Substitutions to choose who goes off and who comes on (online too), and the change is made when the ball stops, with the fourth official raising the board. Scorers run off to celebrate, and full time has winners and losers.'
        ),
      },
    ],
  },
  {
    id: '2026-11-audio-test',
    items: () => [
      {
        title: tr('whats_new.audio_test_title', 'Test your microphone and sound'),
        body: tr(
          'whats_new.audio_test_body',
          'The arrow beside the mic and headphone buttons now lists every device: one click picks it. "Test mic" plays your voice back with a level meter, and "Play test sound" checks your speaker. Both are also in Settings > Voice & video.'
        ),
      },
    ],
  },
  {
    id: '2026-11-football',
    items: () => [
      {
        title: tr('whats_new.football_title', 'FIFUMA in the Games tab'),
        body: tr(
          'whats_new.football_body',
          'A 3D football match with the 2026 Brasileirão clubs and national teams, with a referee, linesmen, fouls, cards, offside and penalties. Play against the CPU on three levels, with a friend on the same computer, or online up to four a side: create a match, send the link, and anyone can watch from the stands and send cheers.'
        ),
      },
    ],
  },
  {
    id: '2026-11-forge-games-calls',
    items: () => [
      {
        title: tr('whats_new.forge_games_title', 'A new look for the games, calls and home page'),
        body: tr(
          'whats_new.forge_games_body',
          'Poker, Truco, Fodinha and chess share one look: the same top bar and buttons, gold only for coins and chips, and their lobbies follow the light or dark mode. The call screen asks before joining and keeps one control bar while you are in it, and its camera tiles match the app. The Overview shows who is in a call right now, and on phones the encryption banner and the music card take less room.'
        ),
      },
    ],
  },
  {
    id: '2026-11-clock24-translations',
    items: () => [
      {
        title: tr('whats_new.clock24_title', '24-hour clock and translated screens'),
        body: tr(
          'whats_new.clock24_body',
          'Messages now show 15:07 instead of 03:07 PM, and dates from this year leave the year out. If you prefer the 12-hour clock, switch it back in Settings > Appearance. The call join screen and the login footer are in Portuguese too.'
        ),
      },
    ],
  },
  {
    id: '2026-11-poker-preaction-misclicks',
    items: () => [
      {
        title: tr(
          'whats_new.poker_preactions_title',
          'Poker: no more misclicks when your turn comes'
        ),
        body: tr(
          'whats_new.poker_preactions_body',
          'Actions chosen before your turn are now checkboxes in their own row, away from where the Fold, Call and Raise buttons appear. Buttons that just appeared ignore clicks for a moment, so a click meant for something else no longer folds or calls.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-muambas',
    items: () => [
      {
        title: tr(
          'whats_new.horde_muambas_title',
          'BrazilianBonk: Muambas, a bigger map and Treta shrines'
        ),
        body: tr(
          'whats_new.horde_muambas_body',
          'The game now has items: 42 Muambas, from Unlabeled Whey to the Jeitinho Brasileiro. The Camelô sells them for gold (pick 1 of 3, dearer each time) and the Agiota lends a rare one now, paid with health and difficulty until the end of the run. The map is a third bigger, with more chests and shrines, each shrine with its own model, and Treta shrines add difficulty (and experience and gold) for who wants it. The graphics got the PS1 wobble and dithered color.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-weapons-50',
    items: () => [
      {
        title: tr(
          'whats_new.horde_levels_title',
          'BrazilianBonk: weapons to level 50, Boletos to 99 and a new look'
        ),
        body: tr(
          'whats_new.horde_levels_body',
          "Weapons now level up to 50, and each level gives two of the weapon's own stats: damage, crit chance, crit damage, projectiles, attack speed, size and more. Boletos now go up to level 99 (or until their stat is at its limit), levels come faster late in a run, and enemies grow tougher to match. Drops got their own models (crystals, coins, hearts, chests) and the HUD was redrawn in pixel art. The mouse now stays captured while you play, also in the Windows app, until you press Esc."
        ),
      },
    ],
  },
  {
    id: '2026-11-poker-tournaments',
    items: () => [
      {
        title: tr('whats_new.tournament_title', 'Poker tournaments'),
        body: tr(
          'whats_new.tournament_body',
          'In Games > Poker you can play a tournament of 45 to 180 players against bots, alone or with friends at the same table: nine per table, rising blinds and antes, and coins for the top 15%.'
        ),
      },
    ],
  },
  {
    id: '2026-11-call-audio-menu',
    items: () => [
      {
        title: tr('whats_new.call_audio_title', 'Microphone and sound, straight from the call'),
        body: tr(
          'whats_new.call_audio_body',
          'The little arrow beside the mic and headphone buttons picks your microphone and speaker and sets how loud you go out and how loud the call plays. Your choice stays on this device and every call starts with it. Everything is also in Settings > Voice & video.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-map',
    items: () => [
      {
        title: tr(
          'whats_new.horde_map_title',
          'BrazilianBonk: a new, bigger map with real terrain'
        ),
        body: tr(
          'whats_new.horde_map_body',
          'The map is three times bigger and changes every run: mesas with cliffs and ramps, ledges to jump onto, pillars and mountains all around. Blessing totems on the high tops can be rare or epic, chests around the map open for gold (each one dearer) and a minimap in the corner shows where everything is.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-art',
    items: () => [
      {
        title: tr(
          'whats_new.horde_art_title',
          'BrazilianBonk: pixel-art icons and a sky that falls into night'
        ),
        body: tr(
          'whats_new.horde_art_body',
          'Weapons, Boletos, abilities and upgrades have their own pixel-art icons. Each run starts at sunset and ends deep in the night, and the sky turns red while a boss is alive. The game also has its own cover in the Games tab.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-replays',
    items: () => [
      {
        title: tr('whats_new.horde_replays_title', 'BrazilianBonk: replays and a checked ranking'),
        body: tr(
          'whats_new.horde_replays_body',
          "Every run now records its commands, and the server plays it again to check the result: checked runs get a ✓ in the ranking, and the ▶ next to them lets you watch anyone's run. Picked-up runs also rank once their replay checks out. Gold earned per day now has a limit."
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-robust',
    items: () => [
      {
        title: tr('whats_new.horde_robust_title', 'BrazilianBonk: runs are no longer lost'),
        body: tr(
          'whats_new.horde_robust_body',
          'If the page reloads, you click a notification or the phone closes the app, the run is kept and you can continue it from the menu (picked-up runs pay gold as usual but stay out of the ranking). There is also a graphics quality option, automatic by default, vibration when hit on phones, and tips on your first run.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-return',
    items: () => [
      {
        title: tr(
          'whats_new.horde_return_title',
          'BrazilianBonk: achievements, daily challenge and mastery'
        ),
        body: tr(
          'whats_new.horde_return_body',
          "Achievements unlock new weapons and Boletos (your old runs already count). Every day there is a challenge with the same run for everyone and its own ranking. The ranking has tabs for the week, each hero and the day, with everyone's build. Each hero gains mastery as you kill with it, and the end screen shows records, how close you came and the next achievement. Enter plays again."
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-enemies',
    items: () => [
      {
        title: tr(
          'whats_new.horde_enemies_title',
          'BrazilianBonk: new enemies, real bosses and shrines'
        ),
        body: tr(
          'whats_new.horde_enemies_body',
          'New enemies: the charger (marks a line, then rushes), the walking bomb (warns with a circle and blows up), the shield soldier (only hurt from behind or by area damage), the summoner and swarms. Bosses have attacks marked on the ground and get furious at half health. Sieges, stampedes and rains of blasts come at set minutes, elites have twists, barrels blow up, pots hold gold and shrines can curse, pay gold, heal or challenge you. Winners can play harder tiers.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-builds',
    items: () => [
      {
        title: tr(
          'whats_new.horde_builds_title',
          'BrazilianBonk: evolutions, abilities and chests'
        ),
        body: tr(
          'whats_new.horde_builds_body',
          "Each hero has an ability on Q (or the new button on a phone). Maxed weapons evolve with their Boleto into a much stronger form. Offers can be rare or epic, chests open with a draw and give 1, 3 or 5 upgrades, and two new permanent upgrades let you banish or skip offers. The pause has a Build screen with every weapon's numbers."
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-balance',
    items: () => [
      {
        title: tr('whats_new.horde_balance_title', 'BrazilianBonk: weapons rebalanced'),
        body: tr(
          'whats_new.horde_balance_body',
          'After thousands of simulated runs: the Work Card and Lightning hit harder, Fascist Tears grow more per level, the Atomic Bomb and the Fire Trail start a little weaker, and the final boss is tougher.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-feel',
    items: () => [
      {
        title: tr('whats_new.horde_feel_title', 'BrazilianBonk: sound and impact'),
        body: tr(
          'whats_new.horde_feel_body',
          'The game has sound now: hits, explosions, lightning, gems that climb in pitch when you grab many in a row, the boss arriving and victory. If you are in a call it plays quietly. Enemies are flung away when they die, the bomb leaves a little mushroom cloud, the boss arrives with a warning and, when it dies, pulls every gem on the map. Volume, mute and "reduce motion" are in Controls.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-stats',
    items: () => [
      {
        title: tr('whats_new.horde_stats_title', 'BrazilianBonk: stats, Boletos and powerups'),
        body: tr(
          'whats_new.horde_stats_body',
          'Heroes now have 30 stats (armor, evasion, shield, crit, luck, difficulty and more), shown in the new Stats screen. Passives became Boletos, one for each stat, still four per run. Shrines give blessings that take no slot, rare offers give two levels, enemies drop powerups (bomb, rage, freeze, star, gold rain) and there are five new permanent upgrades. Your gold and upgrades are all still there.'
        ),
      },
    ],
  },
  {
    id: '2026-11-truco-table-refresh',
    items: () => [
      {
        title: tr('whats_new.truco_refresh_title', 'A new look for the Truco table'),
        body: tr(
          'whats_new.truco_refresh_body',
          'See whose turn it is and which card won each trick right at the table. Choose a Paulista or Spanish deck, and see your partner’s suggestion when the other team calls Truco.'
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk-movement',
    items: () => [
      {
        title: tr(
          'whats_new.horde_movement_title',
          'BrazilianBonk: jump, free camera and controls'
        ),
        body: tr(
          'whats_new.horde_movement_body',
          "The hero now jumps with Space (over low enemies and their shots) and dodges with Shift. The camera turns with the mouse, and well-timed jumps while strafing and turning build speed. Every key can be changed in Controls. Enéas's weapon is now the Atomic Bomb."
        ),
      },
    ],
  },
  {
    id: '2026-11-brazilianbonk',
    items: () => [
      {
        title: tr('whats_new.horde_title', 'New game: BrazilianBonk'),
        body: tr(
          'whats_new.horde_body',
          'A 3D roguelike in the Games tab: pick Enéas, Lula, Janja or Bolsonaro, survive 10 minutes of horde with weapons that attack by themselves, build your combo on every level and spend the gold on permanent upgrades. Your progress is kept on your account and there is a ranking. It plays with a keyboard and on a phone.'
        ),
      },
    ],
  },
  {
    id: '2026-11-forge-theme',
    items: () => [
      {
        title: tr('whats_new.forge_title', 'New look: Forge'),
        body: tr(
          'whats_new.forge_body',
          'Blazeroom has a new graphite and wine-red look, in light and dark modes. Pick one in Settings > General > Theme. The wallpaper now shows only on the sign-in screen.'
        ),
      },
    ],
  },
  {
    id: '2026-11-truco-time-top-up',
    items: () => [
      {
        title: tr('whats_new.truco_time_title', 'More time in Truco'),
        body: tr(
          'whats_new.truco_time_body',
          'Each Truco turn now lasts 45 seconds. Ran out of coins? Get more coins is now in the Truco and Fodinha lobby too.'
        ),
      },
    ],
  },
  {
    id: '2026-11-truco-bar',
    items: () => [
      {
        title: tr('whats_new.truco_bar_title', 'Truco at the bar'),
        body: tr(
          'whats_new.truco_bar_body',
          'Truco is now played at a bar table: everyone sits on a red plastic chair, the cards land on the table and the vira lies on the deck beside them.'
        ),
      },
    ],
  },
  {
    id: '2026-11-live-buttons',
    items: () => [
      {
        title: tr('whats_new.live_buttons_title', 'Live controls on the edge'),
        body: tr(
          'whats_new.live_buttons_body',
          'The controls of a live you watch are now loose buttons on its right edge: the X to stop watching in the top corner and the sound at the bottom. The eye button fades them until you point at them.'
        ),
      },
    ],
  },
  {
    id: '2026-11-call-stage',
    items: () => [
      {
        title: tr('whats_new.call_stage_title', 'Bigger lives, easier controls'),
        body: tr(
          'whats_new.call_stage_body',
          'A live you watch now fills the call. Its volume and stop button sit on the live itself, and Hide people gives it the whole room without fullscreen. Who is talking gets a green ring in the channel list, and the faces moved next to the room in the call bar.'
        ),
      },
    ],
  },
  {
    id: '2026-11-floating-room-card',
    items: () => [
      {
        title: tr('screen_share.room_card_news_title', 'A clearer call card'),
        body: tr(
          'screen_share.room_card_news_body',
          "Outside the call's room, the floating card shows the room, who is in it (ringed green while they talk) and a Go button. Minimize it and a green dot pulses on the room's speaker next to the call buttons: click there to bring the card back, or the room's name to go there; its waves move when someone talks."
        ),
      },
    ],
  },
  {
    id: '2026-11-truco-rounds',
    items: () => [
      {
        title: tr('whats_new.table_rounds_title', 'Faster Truco and tidier tables'),
        body: tr(
          'whats_new.table_rounds_body',
          'Truco turns now last 15 seconds, and when time runs out the game plays for you instead of forfeiting the match. A finished trick stays on the table for a moment with who took it, and the hand’s three tricks show in the middle. When a game ends, Play again opens the same table with the same people invited. The list shows only open tables, games your friends are in and your own recent games.'
        ),
      },
    ],
  },
  {
    id: '2026-11-room-codes',
    items: () => [
      {
        title: tr('whats_new.room_codes_title', 'Invite codes and finding anyone'),
        body: tr(
          'whats_new.room_codes_body',
          'The invite dialog for rooms and spaces was redesigned and now finds anyone on blazeroom by name, not only friends. You can also make a link or a four-digit code: whoever has it joins through "Join with code" on Home.'
        ),
      },
    ],
  },
  {
    id: '2026-11-fodinha-oval-table',
    items: () => [
      {
        title: tr('whats_new.fodinha_oval_title', 'Fodinha back on the oval table'),
        body: tr(
          'whats_new.fodinha_oval_body',
          'Fodinha is played on the oval table again, like poker, with the bets and penalties on each seat. Bots and invitations stay: invite from the table or fill the empty seats with bots.'
        ),
      },
    ],
  },
  {
    id: '2026-11-truco-fodinha-bots',
    items: () => [
      {
        title: tr('whats_new.table_bots_title', 'Truco and Fodinha with bots'),
        body: tr(
          'whats_new.table_bots_body',
          'The Truco and Fodinha tables were redrawn: the screen is only the table, with the vira in the middle, each card in front of whoever played it and the score kept with tally sticks. Invite friends from the table or fill the empty seats with bots.'
        ),
      },
    ],
  },
  {
    id: '2026-11-poker-invites',
    items: () => [
      {
        title: tr('whats_new.poker_invites_title', 'Better poker invites'),
        body: tr(
          'whats_new.poker_invites_body',
          'When inviting to a table you can search by name, select everyone at once or just who is in your call, and see who is already at the table or invited. The owner can make the table public, so anyone can join from the lobby, and let members invite anyone on the server.'
        ),
      },
    ],
  },
  {
    id: '2026-11-fodinha-table',
    items: () => [
      {
        title: tr('whats_new.fodinha_table_title', 'Fodinha has a real table'),
        body: tr(
          'whats_new.fodinha_table_body',
          'Fodinha now plays on an oval table like poker, with new rules: the Truco deck with vira and manilha, suits breaking ties, the one-card round on your forehead, and rounds that go up to the most cards possible and back down. Running out of time now plays for you instead of knocking you out.'
        ),
      },
    ],
  },
  {
    id: '2026-11-floating-call-drag',
    items: () => [
      {
        title: tr('whats_new.floating_call_title', 'Move the call window'),
        body: tr(
          'whats_new.floating_call_body',
          'The small call window that shows up outside the call can now be dragged by its top bar to anywhere on the screen, and it stays there. Double-click the bar to put it back in the corner, or close it with the X.'
        ),
      },
    ],
  },
  {
    id: '2026-11-live-watch-toolbar',
    items: () => [
      {
        title: tr('screen_share.controls_news_title', 'Live controls together'),
        body: tr(
          'screen_share.controls_news_body',
          'Live volume and the red stop-watching icon now sit in the call toolbar. Available streams have a cleaner card and watch button.'
        ),
      },
    ],
  },
  {
    id: '2026-11-voice-audio-status',
    items: () => [
      {
        title: tr('call_status.news_title', 'Call status at a glance'),
        body: tr(
          'call_status.news_body',
          'Muted microphones and call audio off now show beside voice-room members. Click someone for cleaner controls and a compact volume slider.'
        ),
      },
    ],
  },
  {
    id: '2026-11-owner-room-controls',
    items: () => [
      {
        title: tr('room_delete.news_title', 'Server room controls'),
        body: tr(
          'room_delete.news_body',
          'Server owners can delete rooms for everyone with confirmation. When creating a room, turn encryption off if you need webhooks.'
        ),
      },
    ],
  },
  {
    id: '2026-11-superadmin-webhooks',
    items: () => [
      {
        title: tr('webhooks.news_title', 'Incoming webhooks'),
        body: tr(
          'webhooks.news_body',
          'Superadmins can create webhook URLs in Admin to send text and links from external tools into a server chat.'
        ),
      },
    ],
  },
  {
    id: '2026-11-private-music-dock',
    items: () => [
      {
        title: tr('music_bot.scope_news_title', 'Music in your corner'),
        body: tr(
          'music_bot.scope_news_body',
          'The player is at the bottom of the sidebar. Listen privately or share with your current call. Joining or switching rooms never shares your music automatically.'
        ),
      },
    ],
  },
  {
    id: '2026-11-call-member-card',
    items: () => [
      {
        title: tr('call_member.news_title', 'Volume per person in calls'),
        body: tr(
          'call_member.news_body',
          'Click someone under a voice room to mute them or change their volume just for you, or open their profile.'
        ),
      },
    ],
  },
  {
    id: '2026-11-screen-share-watch',
    items: () => [
      {
        title: tr('screen_share.watch_news_title', 'Screen sharing stays with you'),
        body: tr(
          'screen_share.watch_news_body',
          'Screen-share cards sit beside the participants. A floating viewer follows you while browsing and can be hidden to the bottom bar. Sharers can adjust outgoing PC audio, and the sidebar expands to participant names and audio controls.'
        ),
      },
    ],
  },
  {
    id: '2026-11-truco-fodinha-chess',
    items: () => [
      {
        title: tr('table_games.news_title', 'Truco, Fodinha and chess'),
        body: tr(
          'table_games.news_body',
          'Create Truco and elimination Fodinha tables with a fixed stake from your card-game wallet. Chess has its own free section, with live tables you can watch and comment on.'
        ),
      },
    ],
  },
  {
    id: '2026-11-music-chat',
    items: () => [
      {
        title: tr('music_bot.news_title', 'Music from chat'),
        body: tr(
          'music_bot.news_body',
          'Request music with /play or the controls in the call’s chat. See the queue, pause, skip and adjust your volume. Download failures and blocked audio now show an explanation.'
        ),
      },
    ],
  },
  {
    id: '2026-11-card-game-credits',
    items: () => [
      {
        title: tr('game_categories_news.title', 'Card games and idle RPG, separated'),
        body: tr(
          'game_categories_news.body',
          'The Games tab now separates card games from the idle RPG, with direct access to each game. Credits are shared only between card games; Ember Chronicles keeps its own gold.'
        ),
      },
    ],
  },
  {
    id: '2026-11-poker-controls',
    items: () => [
      {
        title: tr('poker_controls.news.title', 'Poker, easier to follow'),
        body: tr(
          'poker_controls.news.body',
          'Optional poker sounds and volume, queued actions and fold now, betting in chips or BB, and a visual guide to your best five cards and poker hand rankings.'
        ),
      },
    ],
  },
  {
    id: '2026-11-idle-rework',
    items: () => [
      {
        title: tr('whats_new.idle_rework_title', 'Ember Chronicles, rebuilt'),
        body: tr(
          'whats_new.idle_rework_body',
          'Six classes with two specializations each, a talent tree, a forge up to +12, rebirth with an altar of eternal bonuses, a big backpack with categories and comparisons, and new battle effects. Heroes from the first test start over.'
        ),
      },
    ],
  },
  {
    id: '2026-11-screen-share',
    items: () => [
      {
        title: tr('whats_new.screen_share_title', 'Screen share improvements'),
        body: tr(
          'whats_new.screen_share_body',
          "Now a share only opens for whoever clicks Watch, with its own volume, and whoever shares can see they're live and turn off the PC sound."
        ),
      },
    ],
  },
  {
    id: '2026-11-idle-rpg',
    items: () => [
      {
        title: tr('whats_new.idle_title', 'New game: Ember Chronicles'),
        body: tr(
          'whats_new.idle_body',
          'An idle RPG in the Games tab. Pick one of 10 classes, collect gear, arrange your backpack and climb stages, even with the app on another screen. There is an arena for duels too.'
        ),
      },
    ],
  },
  {
    id: '2026-11-music-bot',
    items: () => [
      {
        title: tr('whats_new.music_bot_title', 'A music bot in calls'),
        body: tr(
          'whats_new.music_bot_body',
          "In a call, paste a YouTube, Spotify, SoundCloud or other link (or just the song's name) in the bot's bar, or type /play in the room's chat. Everyone in the call listens together, each at their own volume."
        ),
      },
    ],
  },
  {
    id: '2026-11-always-joined-pins',
    items: () => [
      {
        title: tr('whats_new.always_joined_title', 'Public rooms are always there'),
        body: tr(
          'whats_new.always_joined_body',
          'Everyone in a server is in its public rooms, with nothing to join. Only private rooms can be left.'
        ),
      },
      {
        title: tr('whats_new.pinned_chats_title', 'Pin your chats'),
        body: tr(
          'whats_new.pinned_chats_body',
          "Open a chat's menu in Direct Messages and choose Pin to top to keep it first in the list."
        ),
      },
    ],
  },
  {
    id: '2026-11-self-chat-about',
    items: () => [
      {
        title: tr('whats_new.self_chat_title', 'Chat with yourself'),
        body: tr(
          'whats_new.self_chat_body',
          'Everyone now has a chat with themselves in Direct messages, with their own name and photo, that nobody else can read. And the new i icon in the sidebar says what blazeroom is.'
        ),
      },
    ],
  },
  {
    id: '2026-11-profile-call',
    items: () => [
      {
        title: tr('whats_new.profile_call_title', 'Profile description and visible calls'),
        body: tr(
          'whats_new.profile_call_body',
          'Write a description in Settings > Account: it shows on your profile card. And a sound icon on a server or on Home tells you when a call is going on.'
        ),
      },
    ],
  },
  {
    id: '2026-11-android',
    items: () => [
      {
        title: tr('whats_new.android_title', 'App for Android'),
        body: tr(
          'whats_new.android_body',
          'Blazeroom now has an Android app, with notifications, calls that ring on a locked phone and sharing from other apps. Download it in Available apps, on the phone.'
        ),
      },
    ],
  },
  {
    id: '2026-11-poker-server',
    items: () => [
      {
        title: tr('whats_new.poker_server_title', 'Poker: credits restarted, private tables'),
        body: tr(
          'whats_new.poker_server_body',
          'Everyone’s credits restarted at 5,000. Tables are now private: only the people you invite can join, by friend or by link. Create one in the Games tab.'
        ),
      },
    ],
  },
  {
    id: '2026-11-poker',
    items: () => [
      {
        title: tr('whats_new.poker_title', 'Games: poker with friends'),
        body: tr(
          'whats_new.poker_body',
          'There is a new Games tab in the sidebar. Everyone gets 5,000 coins to play Texas Hold’em with friends, or to practice against bots.'
        ),
      },
    ],
  },
  {
    id: '2026-10-push',
    items: () => [
      {
        title: tr('whats_new.push_title', 'Notifications with the app closed'),
        body: tr(
          'whats_new.push_body',
          'You can now get notified of messages even when blazeroom is closed. Each device turns it on by itself in Settings > Notifications.'
        ),
        hideInDesktopApp: true,
      },
    ],
  },
  {
    id: '2026-10-feedback',
    items: () => [
      {
        title: tr('whats_new.feedback_title', 'Help & feedback'),
        body: tr(
          'whats_new.feedback_body',
          'You can now send bug reports and ideas from the app, with a screenshot if you want. Find it in Settings > Help & feedback.'
        ),
      },
    ],
  },
  {
    id: '2026-10-windows-app',
    items: () => [
      {
        title: tr('whats_new.windows_title', 'blazeroom for Windows'),
        body: tr(
          'whats_new.windows_body',
          'blazeroom now has a Windows app, so you can use it without the browser. On a Windows computer, download it from this page.'
        ),
        hideInDesktopApp: true,
      },
    ],
  },
  {
    id: '2026-10-portuguese',
    items: () => [
      {
        title: tr('whats_new.portuguese_title', 'blazeroom in Portuguese'),
        body: tr(
          'whats_new.portuguese_body',
          'The app is now in Portuguese. To switch to English, open User Settings (your avatar, bottom left) > General > Language.'
        ),
      },
      {
        title: tr('whats_new.fixes_title', 'General fixes'),
        body: tr(
          'whats_new.fixes_body',
          'Bug fixes and small improvements, like the profile card no longer closing when you use the Invite to server menu.'
        ),
      },
    ],
  },
];

// The card shows this many items, so it stays short.
export const MAX_SHOWN = 5;

// The id of the newest entry this browser has seen.
export const SEEN_KEY = 'blazeroom.whatsNewSeen';

const visible = (item: WhatsNewItem, inDesktopApp: boolean): boolean =>
  !(inDesktopApp && item.hideInDesktopApp);

// The newest MAX_SHOWN items the Novidades card shows, leaving out the ones hidden here.
export const shownItems = (entries: WhatsNewEntry[], inDesktopApp: boolean): WhatsNewItem[] =>
  entries
    .flatMap((entry) => entry.items())
    .filter((item) => visible(item, inDesktopApp))
    .slice(0, MAX_SHOWN);

// Whether an entry newer than the last seen one has something to show here.
export const hasUnseen = (
  entries: WhatsNewEntry[],
  lastSeenId: string | null,
  inDesktopApp = false
): boolean => {
  const seenIndex = lastSeenId ? entries.findIndex((entry) => entry.id === lastSeenId) : -1;
  const newer = seenIndex === -1 ? entries : entries.slice(0, seenIndex);
  return newer.some((entry) => entry.items().some((item) => visible(item, inDesktopApp)));
};
