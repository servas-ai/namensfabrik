# Brief: 1000 AccessOne-Namen (Codex-Lane)
1. Lies prompts/NAMEN-SYSTEMPROMPT.md und data/accessone-en.txt.
2. Erzeuge 1000 neue Namen nach dem Prompt (keine Dubletten), schreibe sie nach data/accessone-1000.txt.
3. Prüfe selbst: jede Zeile hat Login- UND Sicher-Bedeutung, ≤9 Zeichen ohne Punkt, nur a–z, Format korrekt. Zähle mit wc -l (≥1000).
4. Hänge sie an data/accessone-en.txt an, commit "feat: 1000 AccessOne-Namen", git push origin HEAD && git push fintaro HEAD.
5. ./deploy.sh ausführen, dann die Namen in 300er-Blöcken an die VM schicken:
   ssh vm-namefab 'curl -s -XPOST -H content-type:application/json --data @- 127.0.0.1:8090/api/brandq' < block.json   (Format {"names":[...]})
6. Fertig-Meldung: Anzahl, 20 beste Beispiele, Commit-Hash. Nichts kaufen, keine Domains registrieren.
