# Namensfabrik · Live-Session mit Martin (Dev-Modus)
- Code: dieses Repo. Server läuft auf vmcli-VM `vm-namefab` (~/site, Port 8090, MCP 8091). Deploy: `./deploy.sh` (build.mjs → scp → Neustart).
- Live öffentlich: https://medicine-fax-cooper-sorts.trycloudflare.com (Cloudflare-Quick-Tunnel auf der VM, ~/cf.log). Lokal: `ssh -N -L 18090:127.0.0.1:8090 vm-namefab` → http://127.0.0.1:18090
- Ziel: Mit Martin LIVE Namen durchgehen. Er nennt Namen → per MCP/`/api/check` + `/api/offers?d=` + Vorschau-Tab prüfen, Shortlist pflegen (MCP shortlist_set), Änderungen am UI sofort deployen und in Brave neu laden.
- Regeln: TMview-Sperre NIE umgehen. Keine Secrets committen. Browser-Tests über bcli; Brave nur wenn Martin es will. Antworten kurz, Deutsch, fett, Icons.
- Offene Entscheidungen: Macro-Tickets (Dachmarke/Länge, Markendaten, feste URL, Branding Studio, Landing Page, Offline-Demo).
