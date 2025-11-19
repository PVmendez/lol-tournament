import type { Match, Player, Theme } from "../types/index";

export class TournamentUtils {
  static createInitialPlayers(): Player[] {
    const names = Array.from(
      { length: 8 },
      (_, i: number) => `Jugador ${i + 1}`
    );
    return names.map((name: string, index: number) => ({
      id: `player-${index}`,
      name,
      championUsed: [],
      wins: 0,
      losses: 0,
    }));
  }

  static createInitialMatches(players: Player[]): Match[] {
    const matches: Match[] = [];

    for (let i = 0; i < 4; i++) {
      matches.push({
        id: `match-wb-1-${i}`,
        player1: players[i * 2]?.id || null,
        player2: players[i * 2 + 1]?.id || null,
        winner: null,
        champion1: null,
        champion2: null,
        theme: null,
        status: "pending",
        round: 1,
        bracket: "winner",
        nextMatchId: `match-wb-2-${Math.floor(i / 2)}`,
      });
    }

    for (let i = 0; i < 2; i++) {
      matches.push({
        id: `match-wb-2-${i}`,
        player1: null,
        player2: null,
        winner: null,
        champion1: null,
        champion2: null,
        theme: null,
        status: "pending",
        round: 2,
        bracket: "winner",
        nextMatchId: `match-wb-final`,
      });
    }

    matches.push({
      id: `match-wb-final`,
      player1: null,
      player2: null,
      winner: null,
      champion1: null,
      champion2: null,
      theme: null,
      status: "pending",
      round: 3,
      bracket: "winner",
      nextMatchId: null,
    });

    for (let i = 0; i < 2; i++) {
      matches.push({
        id: `match-lb-1-${i}`,
        player1: null,
        player2: null,
        winner: null,
        champion1: null,
        champion2: null,
        theme: null,
        status: "pending",
        round: 1,
        bracket: "loser",
        nextMatchId: `match-lb-2-${i}`,
      });
    }

    for (let i = 0; i < 2; i++) {
      matches.push({
        id: `match-lb-2-${i}`,
        player1: null,
        player2: null,
        winner: null,
        champion1: null,
        champion2: null,
        theme: null,
        status: "pending",
        round: 2,
        bracket: "loser",
        nextMatchId: `match-lb-final`,
      });
    }

    matches.push({
      id: `match-lb-final`,
      player1: null,
      player2: null,
      winner: null,
      champion1: null,
      champion2: null,
      theme: null,
      status: "pending",
      round: 3,
      bracket: "loser",
      nextMatchId: `match-grand-final-qualifier`,
    });

    matches.push({
      id: `match-grand-final-qualifier`,
      player1: null,
      player2: null,
      winner: null,
      champion1: null,
      champion2: null,
      theme: null,
      status: "pending",
      round: 4,
      bracket: "qualifier",
      nextMatchId: `match-grand-final`,
    });

    matches.push({
      id: `match-grand-final`,
      player1: null,
      player2: null,
      winner: null,
      champion1: null,
      champion2: null,
      theme: null,
      status: "pending",
      round: 4,
      bracket: "winner",
      nextMatchId: null,
    });

    matches.push({
      id: `match-grand-final-bo3-2`,
      player1: null,
      player2: null,
      winner: null,
      champion1: null,
      champion2: null,
      theme: null,
      status: "pending",
      round: 4,
      bracket: "winner",
      nextMatchId: null,
    });

    matches.push({
      id: `match-grand-final-bo3-3`,
      player1: null,
      player2: null,
      winner: null,
      champion1: null,
      champion2: null,
      theme: null,
      status: "pending",
      round: 4,
      bracket: "winner",
      nextMatchId: null,
    });

    return matches;
  }

  static shufflePlayers(players: Player[]): Player[] {
    const shuffled = [...players];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffled[i]!;
      shuffled[i] = shuffled[j]!;
      shuffled[j] = temp;
    }
    return shuffled;
  }

  static assignPlayersToInitialMatches(
    matches: Match[],
    players: Player[]
  ): Match[] {
    const shuffled = this.shufflePlayers(players);
    const updated = [...matches];

    for (let i = 0; i < 4; i++) {
      const match = updated.find((m) => m.id === `match-wb-1-${i}`);
      if (match && shuffled[i * 2] && shuffled[i * 2 + 1]) {
        match.player1 = shuffled[i * 2]!.id;
        match.player2 = shuffled[i * 2 + 1]!.id;
      }
    }

    return updated;
  }

  static getRandomTheme(themes: Theme[]): Theme {
    const theme = themes[Math.floor(Math.random() * themes.length)];
    return theme as Theme;
  }

  static assignThemesToMatches(
    matches: Match[],
    themes: Theme[],
    options?: { force?: boolean }
  ): Match[] {
    const force = options?.force === true;
    return matches.map((match) => {
      if (match.status === "pending" && (force || !match.theme)) {
        return {
          ...match,
          theme: this.getRandomTheme(themes).id,
        };
      }
      return match;
    });
  }

  static getAllUsedChampions(players: Player[]): string[] {
    const used = new Set<string>();
    players.forEach((p) => {
      p.championUsed.forEach((c) => used.add(c));
    });
    return Array.from(used);
  }

  static exportBracket(
    players: Player[],
    matches: Match[],
    timestamp: number
  ): string {
    const data = {
      timestamp: new Date(timestamp).toISOString(),
      players,
      matches,
    };
    return JSON.stringify(data, null, 2);
  }

  static exportBracketAsHTML(
    players: Player[],
    matches: Match[],
    themes: Theme[]
  ): string {
    const matchesByRound = this.groupMatchesByRoundAndBracket(matches);
    const themesMap = new Map(themes.map((t) => [t.id, t.name]));
    const playersMap = new Map(players.map((p) => [p.id, p.name]));

    let html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Torneo LoL 1v1 - Bracket</title>
  <!-- Font Awesome to replace emojis in exported HTML -->
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer" />
  <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: #010a13;
            color: #f0f0f0;
            padding: 20px;
        }
        h1 { color: #0a8fff; text-align: center; }
        .bracket { margin: 30px 0; }
        .round { margin: 20px 0; }
        .round-title { color: #0a8fff; font-weight: bold; margin: 10px 0; }
        .match {
            background: #0a1428;
            border: 1px solid #0a8fff;
            padding: 10px;
            margin: 5px 0;
            border-radius: 4px;
        }
        .player { padding: 5px; }
        .winner { background: #28a745; padding: 3px 6px; border-radius: 3px; }
        .theme { font-size: 0.9em; color: #0a8fff; margin-top: 5px; }
    </style>
</head>
<body>
  <h1><i class="fa-solid fa-gamepad"></i> Torneo League of Legends 1v1 - Doble Eliminación</h1>
    <p style="text-align: center; color: #0a8fff;">
        Generado: ${new Date().toLocaleString("es-ES")}
    </p>
`;

    html +=
      '<div class="bracket"><h2 style="color: #0a8fff;">Winner Bracket</h2>';
    matchesByRound.get("winner")?.forEach((roundMatches, round) => {
      html += `<div class="round"><div class="round-title">Ronda ${round}</div>`;
      roundMatches.forEach((match) => {
        const p1Name = playersMap.get(match.player1 || "") || "TBD";
        const p2Name = playersMap.get(match.player2 || "") || "TBD";
        const themeName = themesMap.get(match.theme || "") || "N/A";
        const isP1Winner =
          match.winner === match.player1 && match.status === "completed";
        const isP2Winner =
          match.winner === match.player2 && match.status === "completed";

        html += `
    <div class="match">
      <div class="player">${
        isP1Winner
          ? '<i class="fa-solid fa-check winner" aria-hidden="true"></i>'
          : ""
      } ${p1Name}</div>
      <div class="player">${
        isP2Winner
          ? '<i class="fa-solid fa-check winner" aria-hidden="true"></i>'
          : ""
      } ${p2Name}</div>
      <div class="theme">${themeName}</div>
      <div style="font-size: 0.85em; color: #666; margin-top: 5px;">
        Estado: ${
          match.status === "completed"
            ? '<i class="fa-solid fa-check" aria-hidden="true"></i> Completado'
            : match.status === "in-progress"
            ? '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> En progreso'
            : '<i class="fa-solid fa-circle" aria-hidden="true"></i> Pendiente'
        }
      </div>
    </div>
        `;
      });
      html += "</div>";
    });
    html += "</div>";

    html +=
      '<div class="bracket"><h2 style="color: #ffa500;">Loser Bracket</h2>';
    matchesByRound.get("loser")?.forEach((roundMatches, round) => {
      html += `<div class="round"><div class="round-title">Ronda ${round}</div>`;
      roundMatches.forEach((match) => {
        const p1Name = playersMap.get(match.player1 || "") || "TBD";
        const p2Name = playersMap.get(match.player2 || "") || "TBD";
        const themeName = themesMap.get(match.theme || "") || "N/A";
        const isP1Winner =
          match.winner === match.player1 && match.status === "completed";
        const isP2Winner =
          match.winner === match.player2 && match.status === "completed";

        html += `
    <div class="match">
      <div class="player">${
        isP1Winner
          ? '<i class="fa-solid fa-check winner" aria-hidden="true"></i>'
          : ""
      } ${p1Name}</div>
      <div class="player">${
        isP2Winner
          ? '<i class="fa-solid fa-check winner" aria-hidden="true"></i>'
          : ""
      } ${p2Name}</div>
      <div class="theme"><i class="fa-solid fa-theater-masks" aria-hidden="true"></i> ${themeName}</div>
      <div style="font-size: 0.85em; color: #666; margin-top: 5px;">
        Estado: ${
          match.status === "completed"
            ? '<i class="fa-solid fa-check" aria-hidden="true"></i> Completado'
            : match.status === "in-progress"
            ? '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> En progreso'
            : '<i class="fa-solid fa-circle" aria-hidden="true"></i> Pendiente'
        }
      </div>
    </div>
        `;
      });
      html += "</div>";
    });
    html += "</div>";

    html +=
      '<div class="bracket"><h2 style="color: #0a8fff;">Estadísticas</h2>';
    players.forEach((player) => {
      html += `
      <div class="match">
          <strong>${player.name}</strong>
          <div style="font-size: 0.9em; margin-top: 5px;">
              Victorias: ${player.wins} | Derrotas: ${player.losses}
          </div>
      </div>
      `;
    });
    html += "</div>";

    html += "</body></html>";
    return html;
  }

  private static groupMatchesByRoundAndBracket(
    matches: Match[]
  ): Map<string, Map<number, Match[]>> {
    const result = new Map<string, Map<number, Match[]>>();

    ["winner", "loser"].forEach((bracket) => {
      const roundMap = new Map<number, Match[]>();
      matches
        .filter((m) => m.bracket === bracket)
        .sort((a, b) => a.round - b.round)
        .forEach((match) => {
          if (!roundMap.has(match.round)) {
            roundMap.set(match.round, []);
          }
          roundMap.get(match.round)!.push(match);
        });
      result.set(bracket, roundMap);
    });

    return result;
  }
}
