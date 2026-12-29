# 🚀 Adsparo MCP — Competitor Ad Intelligence for AI Agents

[![MCP Standard](https://img.shields.io/badge/MCP-Protocol-blue.svg)](https://modelcontextprotocol.io)
[![Runtime](https://img.shields.io/badge/Node.js-22+-green.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Storefront](https://img.shields.io/badge/Storefront-Wise%20Tools-purple.svg)](https://wisetools.gumroad.com/)
[![Skill BR](https://img.shields.io/badge/Skill%20BR-R%24%2036%20%C2%B7%20Pix%20ou%20cart%C3%A3o-009c3b.svg)](https://pay.cakto.com.br/p7ewzsk_1422223)

> **Open source and free.** Let Claude, Cursor or any MCP agent search the Adsparo ad library and pull back copy, advertisers, landing pages and dates. It drives a dedicated Chromium window through your own Adsparo login.

🇧🇷 [Em português](#-em-português) · ☕ [Support the project](#-support-the-project)

⭐ **Found it useful? [Star this repo](https://github.com/b0r1sOm4g0/adsparo-mcp)**: it's free and helps more people find the project.

🏆 **Liked it? [Vote for it on mamãe virei dev](https://mamaevireidev.com.br/?p=jonashm-2)**, a ranking of projects by Brazilian devs — open the page and hit like, no sign-up.

---

## ⚡ What it does

- **Ad search.** Look up ads by copy, page title or destination URL.
- **Filters.** Filter by country, language, media type (video or image), date range, min/max ad count, category, platform and technology. The available options are read from your account.
- **Grouping.** Loaded ads are grouped by advertiser domain, with the ad counts and dates the site shows.
- **Details, local UI & evidence.** Open an ad's details (destination URL, advertiser, full copy), save local screenshots, or launch the built-in localhost **Spy Workbench** (`adsparo_ui` / `npm run ui`) to visually filter creatives, spot multi-page domain clusters, tag a 5-layer Swipe File, and view Markdown dossiers.
- **Local session.** It uses its own Chromium profile, not your personal browser. Cookies stay on your machine and are never returned to the model.
- **Safe defaults.**
  - Calls run one at a time.
  - A search or "Load More" waits at least 3 seconds after the previous one.
  - CAPTCHA and expired logins are left to you.
  - Scraped text is treated as untrusted data.

This server collects data and gives no advice. The playbook that turns the results into analysis is the paid [Ad Intelligence skill](#-the-ad-intelligence-skill-paid).

---

## 📦 Install

Requires **Node.js 22+**, an **Adsparo account**, and a graphical session so the browser window can open.

```bash
git clone https://github.com/b0r1sOm4g0/adsparo-mcp.git
cd adsparo-mcp
npm ci
npx playwright install chromium
```

### Connect it to your agent

**Claude Code**

```bash
claude mcp add --scope user adsparo node "$(pwd)/server.mjs"
```

**Claude Desktop / Cursor / Windsurf**: add to the MCP config (`claude_desktop_config.json`, `.cursor/mcp.json`…):

```json
{
  "mcpServers": {
    "adsparo": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/adsparo-mcp/server.mjs"]
    }
  }
}
```

On Linux, some stdio clients don't pass the display variables. If the window doesn't open, add `"env": { "DISPLAY": ":1", "WAYLAND_DISPLAY": "wayland-1", "XDG_RUNTIME_DIR": "/run/user/1000" }`, adjusted to your session.

### Optional: prefill the login

```bash
cp .env.example .env   # set ADSPARO_LOGIN and ADSPARO_PASS
```

The server only uses these values to fill in the two login fields on your machine. It never submits the form and never sends them to the model.

---

## 🛠️ Tools

| Tool | Purpose |
| :--- | :--- |
| `adsparo_open` | Opens the dedicated window. Run it again after you log in to save the session. |
| `adsparo_status` | Reports the window, login, pause and last search. Never shows cookies or passwords. |
| `adsparo_filters` | Reads the filter options available in your account. |
| `adsparo_search` | Applies filters and runs a search (`query`, `search_by`, `country`, `language`, `media_type`, `sort_by`, `date_range`, `min_ads`/`max_ads`, `limit` ≤ 100). |
| `adsparo_next` | Clicks "Load More" once. |
| `adsparo_collect` | Re-reads the loaded ads, grouped by domain. |
| `adsparo_details` | Opens an ad's details in a temporary tab. |
| `adsparo_screenshot` | Saves a local screenshot as evidence. |
| `adsparo_pause` / `adsparo_resume` | Hands control to you (for CAPTCHA or manual filtering) and takes it back. |
| `adsparo_window` | Minimizes or restores the window. |
| `adsparo_ui` | Starts and opens the local HTML Spy Workbench (`http://127.0.0.1:47812`) for visual filtering, domain clustering, Swipe File, and dossiers. |
| `adsparo_close` | Closes the browser and keeps the session. |

### Visual Workbench (`localhost`)

Every `adsparo_search`, `adsparo_collect`, `adsparo_next` and `adsparo_details` run is saved locally in `~/.local/share/adsparo-mcp/runs/`. You can explore saved runs anytime without launching the agent:

```bash
npm run ui                 # browse saved runs & import JSONs
node ui.mjs --live         # also run searches / Load More / Details from the UI
```

Example `adsparo_search` input:

```json
{ "query": "receitas", "search_by": "description", "country": "BR", "language": "pt",
  "sort_by": "totalads", "sort_direction": "desc", "date_range": "All time", "limit": 8 }
```

---

## 🔒 Session & privacy

Local data lives in `~/.local/share/adsparo-mcp/` (mode `0700`):

- `browser-profile/` is the automation's own Chromium profile.
- `session.json` (mode `0600`) is your authenticated session. **It's a credential.** Don't commit it or share it with an AI.
- `evidence/` holds screenshots, which may show account data.

Optional variables:

- `ADSPARO_DATA_DIR`: another data directory.
- `ADSPARO_CHROMIUM_PATH`: a custom Chromium.
- `ADSPARO_HEADLESS=1`: run with no window. This needs a valid saved session, and authenticated searches have not been tested in headless mode.

Run only one instance per data directory.

Ad counts and how long an ad has been running are signals, not proof of sales, profit or ROAS.

---

## 🧠 The Ad Intelligence skill (paid)

The **Ad Intelligence Competitor Spy** skill turns the raw results into a media buyer's analysis:

- It classifies hook archetypes and maps funnels and advertisers that run several pages to one domain.
- It rates how scaled each campaign looks, keeping evidence apart from hypothesis.
- It writes swipe-file adaptations for your offer.

It works in Claude Code, Codex and Cursor, and the package includes a setup guide.

👉 **[Get the skill on Gumroad ($9)](https://wisetools.gumroad.com/l/adsparo-mcp-toolkit)** · [Wise Tools storefront](https://wisetools.gumroad.com/)

🇧🇷 **In Brazil:** [buy the Portuguese edition in BRL (R$ 36, Pix or card) on Cakto](https://pay.cakto.com.br/p7ewzsk_1422223). It includes the server and a setup guide in Portuguese.

Buying the skill is optional: the MCP server above stays free.

---

## ☕ Support the project

If this server saved you time, you can chip in any amount.

<table>
  <tr>
    <td align="center"><strong>Pix (Brazil)</strong><br><br><img src="assets/pix-qr.png" alt="Pix QR code" width="180"><br><br><code>pix@jonashm.com</code></td>
    <td align="center"><strong>USDT · Solana network</strong><br><br><img src="assets/usdt-solana-qr.png" alt="QR code of the USDT address on Solana" width="180"><br><br><code>8oxbot…zzFgUe</code></td>
  </tr>
</table>

Pix copy-and-paste code:

```
00020126370014br.gov.bcb.pix0115pix@jonashm.com5204000053039865802BR5910Jonas Melo6009SAO PAULO62070503***630494F8
```

**USDT (Solana network)**

```
8oxbottkuQHwvgp4Jp2KchnwMVVwFXcHLZhL4hzzFgUe
```

Use the Solana network only: funds sent through another network may be lost.

Bug reports and PRs are welcome too: open an issue.

---

## 🇧🇷 Em português

Servidor MCP **aberto e grátis**. Seu agente (Claude Code, Cursor, Codex) pesquisa a biblioteca do Adsparo e recebe a copy completa, o anunciante, o link de destino e as datas de cada anúncio — e agora inclui uma **interface visual HTML no `localhost`** (`adsparo_ui` ou `npm run ui`) pra explorar criativos, clusters de domínio e Swipe File no navegador. Ele usa uma janela própria do Chromium com o **seu** login. Precisa de Node 22+ e de uma conta no Adsparo.

```bash
git clone https://github.com/b0r1sOm4g0/adsparo-mcp.git && cd adsparo-mcp
npm ci && npx playwright install chromium
claude mcp add --scope user adsparo node "$(pwd)/server.mjs"
```

A skill **Ad Intelligence** transforma os resultados em análise de ganchos, funis e swipe file. A edição em português vem com o servidor e um guia de instalação passo a passo.

👉 **[Comprar a skill por R$ 36 (Pix ou cartão)](https://pay.cakto.com.br/p7ewzsk_1422223)**

A skill é opcional: o servidor continua grátis. Se ele te ajudou, também dá pra mandar um Pix de qualquer valor para `pix@jonashm.com` (QR acima) ou USDT pela rede Solana (endereço acima).

⭐ **Te ajudou? [Deixa uma estrela no repositório](https://github.com/b0r1sOm4g0/adsparo-mcp)**: é de graça e faz o projeto chegar em mais gente.

🏆 **Curtiu? [Vota no ranking do mamãe virei dev](https://mamaevireidev.com.br/?p=jonashm-2)** — é só abrir a ficha e curtir, sem cadastro.

---

## ⚖️ Legal

Independent, unofficial tool by **Wise Tools**. It is not affiliated with, endorsed or certified by Adsparo. You are responsible for following Adsparo's Terms of Service and the limits of your account.

Released under the [MIT License](LICENSE).
